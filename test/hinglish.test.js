import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parse} from '../public/js/parser.js';
import {Flow} from '../public/js/flow.js';
import {s} from '../public/js/strings.js';
import {createStore,balance} from '../public/js/ledger.js';
import {seed} from '../public/js/seed.js';

const work='Aaj eight hours kaam kiya, six hundred fifty rupees promised the, Sharma ji ne four hundred pay kiye';
for(const [phrase,employer] of [
  [work,'Sharma ji'],
  ['आज 8 hours काम किया, 650 promised थे, शर्मा जी ने 400 received','शर्मा जी'],
  ['Aaj eight hours Sharma ji ne promised 650 paid 400','Sharma ji'],
  ['आज 8 आवर्स काम किया, 650 प्रॉमिस थे, शर्मा जी ने 400 पे किए','शर्मा जी'],
]){
  test(phrase,()=>{
    const result=parse(phrase);
    assert.equal(result.intent,'log_day');
    assert.deepEqual(result.fields,{employer,hours:8,promised:650,paid:400});
  });
}
test('mixed correction and confirmation keep the original balance until save',async()=>{
  const store=createStore(()=>({getItem:()=>null,setItem(){}}),seed);
  const flow=new Flow(store,()=>{});
  await flow.receive(work);
  assert.equal(flow.state,'CONFIRM_ENTRY');
  await flow.receive('no, four hundred fifty received');
  assert.equal(flow.pending.paid,450);
  assert.equal(balance(store.entries,'demo-sharma'),1200);
  assert.match(s(flow.message.key,flow.message.values,2),/450 mile.*200 baaki/);
  await flow.receive('haan save kar do');
  assert.equal(balance(store.entries,'demo-sharma'),1400);
  await flow.receive('Sharma ji ka balance kitna hai');
  assert.equal(flow.message.key,'ANSWER_BALANCE');
  assert.equal(flow.message.values.total,1400);
});
test('Hinglish amounts recognize compound tens and reject ambiguous adjacent numbers',()=>{
  assert.equal(parse('seven hundred and twenty five',{field:'paid'}).fields.paid,725);
  assert.equal(parse('four five',{field:'paid'}).fields.paid,undefined);
});
