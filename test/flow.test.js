import {test} from 'node:test';import assert from 'node:assert/strict';import {Flow} from '../public/js/flow.js';import {seed} from '../public/js/seed.js';import {createStore,balance} from '../public/js/ledger.js';
const demo='Aaj 8 ghante kaam kiya, 650 rupaye milne the, Sharma ji ne 400 diye';
function setup(){const store=createStore(()=>({getItem:()=>null,setItem(){}}),seed);return {store,flow:new Flow(store,()=>{})};}
test('never saves until yes; duplicate yes does not save',async()=>{const {store,flow}=setup();await flow.receive(demo);assert.equal(store.entries.length,5);assert.equal(flow.state,'CONFIRM_ENTRY');await flow.receive('haan');assert.equal(store.entries.length,6);await flow.receive('haan');assert.equal(store.entries.length,6);});
test('correction only changes paid and requires another yes',async()=>{const {store,flow}=setup();await flow.receive(demo);await flow.receive('nahi 450 diye');assert.equal(flow.pending.paid,450);assert.equal(flow.pending.promised,650);assert.equal(store.entries.length,5);await flow.receive('yes');assert.equal(balance(store.entries,'demo-sharma'),1400);});
test('missing fields, new employer confirmation, final confirmation',async()=>{const {store,flow}=setup();await flow.receive('8 ghante kaam kiya');assert.equal(flow.field,'employer');await flow.receive('Verma ji');assert.equal(flow.state,'CONFIRM_NEW_EMPLOYER');await flow.receive('haan');await flow.receive('chhodo');assert.equal(flow.field,'promised');await flow.receive('paanch sau');await flow.receive('400');assert.equal(store.entries.length,5);assert.equal(flow.state,'CONFIRM_ENTRY');await flow.receive('haan');assert.equal(store.entries.length,6);});
test('payment reduces old balance only after yes',async()=>{const {store,flow}=setup();await flow.receive('Sharma ji ne 500 diye');assert.equal(flow.state,'CONFIRM_PAYMENT');assert.equal(store.entries.length,5);await flow.receive('haan');assert.equal(balance(store.entries,'demo-sharma'),700);});
test('odd values require two separate confirmations',async()=>{const {store,flow}=setup();await flow.receive('Sharma ji ne 6000 diye');assert.equal(flow.state,'CONFIRM_ODD_VALUE');await flow.receive('haan');assert.equal(flow.state,'CONFIRM_PAYMENT');assert.equal(store.entries.length,5);await flow.receive('haan');assert.equal(store.entries.length,6);});
test('fuzzy query resolves with yes; queries never write',async()=>{const {store,flow}=setup();await flow.receive('Sarma ka kitna baaki hai');assert.equal(flow.state,'CONFIRM_NEW_EMPLOYER');await flow.receive('haan');assert.equal(flow.message.key,'ANSWER_BALANCE');assert.equal(store.entries.length,5);});
test('two failures remain at same missing step',async()=>{const {flow}=setup();await flow.receive('8 ghante');await flow.receive('Sharma ji');await flow.receive('hmm');await flow.receive('hmm');assert.equal(flow.failures,2);assert.equal(flow.field,'paid');});
test('invalid amounts also accumulate recovery attempts',async()=>{const {flow}=setup();await flow.receive('8 ghante');await flow.receive('Sharma ji');await flow.receive('-100');await flow.receive('-100');assert.equal(flow.failures,2);assert.equal(flow.field,'paid');});
test('advance readback never calls negative shortfall a debt',async()=>{const {flow}=setup();await flow.receive('8 ghante 500 milne the Sharma ji ne 600 diye');await flow.receive('haan');assert.equal(flow.message.key,'READBACK_ADVANCE');assert.equal(flow.message.values.advance,100);});

test('mic checks acknowledge the transcript and return to the current question',async()=>{
  const {flow,store}=setup();
  for(const check of ['क्या मेरी आवाज़ आ रही है?', 'kya meri awaaz aa rahi hai', 'Can you hear me?']){
    await flow.receive(check);
    assert.equal(flow.message.acknowledge,true);
    assert.equal(flow.message.key,'PROMPT_START');
    assert.equal(flow.message.listen,true);
  }
  await flow.receive('8 ghante');
  await flow.receive('क्या मेरी आवाज आ रही है');
  assert.equal(flow.message.key,'ASK_EMPLOYER');
  assert.equal(flow.pending.employer,undefined);
  await flow.receive('Sharma ji');
  await flow.receive('400');
  await flow.receive('mic check');
  assert.equal(flow.message.key,'READBACK');
  assert.equal(store.entries.length,5);
  await flow.receive('haan');
  assert.equal(store.entries.length,6);
});
test('unrelated speech gives guidance and guided entry starts with an employer',async()=>{
  const {flow,store}=setup();
  await flow.receive('hello');
  assert.equal(flow.message.key,'PROMPT_START');
  await flow.receive('weather tomorrow');
  assert.equal(flow.message.key,'VOICE_HELP');
  flow.beginWork();
  assert.equal(flow.message.key,'ASK_EMPLOYER');
  assert.equal(store.entries.length,5);
});
