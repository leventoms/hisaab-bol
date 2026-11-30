import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seed} from '../public/js/seed.js';
import {createStore,makeEntry,summary,totalBalance} from '../public/js/ledger.js';
import {Flow} from '../public/js/flow.js';
import {resolveProfile,optionLabel,pickSpokenOption} from '../public/js/profiles.js';
import {s} from '../public/js/strings.js';

function setup(initial={}){
  const saved=new Map(Object.entries(initial));
  const storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
  const open=()=>createStore(()=>storage,seed);
  const store=open();
  return {store,saved,open,flow:new Flow(store,()=>{})};
}
function work(store,profile,promised,date){
  store.add(makeEntry({employerId:profile.id,hours:8,promised,paid:0},'work',date));
}
test('migration links all three rows, deduplicates script variants and preserves exact backup',()=>{
  const legacy=seed().entries.slice(0,3).map(({employerId,...row},i)=>({...row,employer:['शर्मा जी','Sharma ji','Verma'][i]}));
  const backup=JSON.stringify(legacy);
  const {store,saved,open}=setup({'hisaabbol.v1':backup});
  assert.equal(saved.get('hisaabbol.v1'),backup);
  assert.equal(store.active.length,2);
  assert.deepEqual(store.active[0].aliases,['Sharma ji']);
  assert.deepEqual(store.entries,legacy.map(({employer,...rest},i)=>({...rest,employerId:store.active[i===2?1:0].id})));
  assert.deepEqual(open().entries,store.entries);
});
test('failed migration write retains the migrated ledger in memory',()=>{
  const legacy=JSON.stringify(seed().entries.map(({employerId,...row})=>({...row,employer:'Verma'})));
  const store=createStore(()=>({getItem:k=>k.endsWith('v1')?legacy:null,setItem(){throw Error('quota');}}),seed);
  assert.equal(store.warning,true);
  assert.equal(store.active[0].name,'Verma');
});
test('spoken and tapped site selection post only to the chosen profile',async()=>{
  const {store,flow}=setup();
  const first=store.active[0],second=store.create({name:first.name,site:'Aliganj'});
  for(const p of [first,second]){
    await flow.receive('Sharma ji ne 400 diye');
    assert.equal(flow.message.key,'WHICH_EMPLOYER');
    if(p===first)await flow.receive('गोमती नगर वाले');else flow.chooseProfile(p.id);
    assert.equal(flow.state,'CONFIRM_PAYMENT');
    assert.equal(flow.pending.employerId,p.id);
    await flow.receive('haan');
    assert.equal(store.entries.at(-1).employerId,p.id);
  }
  assert.equal(summary(store.entries,first.id).balance,800);
  assert.equal(summary(store.entries,second.id).advance,400);
});
test('ordinal site choices also work for unlabeled employers',()=>{
  const {store}=setup();
  const profiles=[store.create({name:'Om'}),store.create({name:'Om'})];
  assert.equal(optionLabel(profiles[0],profiles),'पहले वाले');
  assert.equal(pickSpokenOption('दूसरे वाले',profiles).id,profiles[1].id);
});
test('a fuzzy alias is persisted only on yes and resolves exactly next time',async()=>{
  const {store,flow,open}=setup();
  await flow.receive('Sarma ne 500 diye');
  assert.equal(flow.message.key,'CONFIRM_FUZZY_NAME');assert.deepEqual(store.active[0].aliases,[]);
  await flow.receive('haan');assert.ok(open().active[0].aliases.includes('Sarma'));
  flow.reset();await flow.receive('Sarma ne 500 diye');assert.equal(flow.state,'CONFIRM_PAYMENT');
});
test('new profile and optional site need separate confirmations from entry save',async()=>{
  const {flow,store}=setup();
  await flow.receive('8 ghante 500 milne the Verma ne 400 diye');
  assert.equal(store.active.length,1);await flow.receive('haan');
  assert.equal(store.active.length,2);assert.equal(store.active[1].dailyRate,null);
  await flow.receive('Aliganj');assert.equal(store.active[1].site,'');
  await flow.receive('haan');assert.equal(store.active[1].site,'Aliganj');assert.equal(store.entries.length,5);
  await flow.receive('haan');assert.equal(store.entries.length,6);
});
test('daily rate read-back is explicit and can be corrected; explicit zero is preserved',async()=>{
  const {flow}=setup();await flow.receive('8 ghante Sharma ji ne 400 diye');
  assert.match(s(flow.message.key,flow.message.values),/तय दिहाड़ी 650/);
  await flow.receive('nahi 700 milne the');assert.equal(flow.pending.promised,700);
  assert.doesNotMatch(s(flow.message.key,flow.message.values),/तय दिहाड़ी/);
  flow.reset();await flow.receive('8 ghante 0 milne the Sharma ji ne 0 diye');
  assert.equal(flow.pending.promised,0);
});
test('same-name balances and days stay separate; all balances includes empty active profiles',async()=>{
  const {store,flow}=setup(),first=store.active[0],second=store.create({name:first.name,site:'Aliganj'});
  store.create({name:'Verma'});work(store,second,200,new Date());
  assert.equal(summary(store.entries,first.id).days,5);assert.equal(summary(store.entries,second.id).days,1);
  await flow.receive('sabka hisaab');
  for(const label of ['Gomti Nagar','Aliganj','Verma'])assert.ok(flow.message.values.items.includes(label));
  assert.equal(flow.message.values.total,1400);
  store.archive(first.id);
  assert.equal(totalBalance(store.entries,store.active),200);
  assert.equal(resolveProfile('Sharma',store.profiles).candidates[0].id,second.id);
  assert.equal(store.entries.length,6);
});
test('merge combines aliases and balances, keeps entry IDs and persists after reload',()=>{
  const {store,open}=setup(),target=store.active[0],source=store.create({name:'Sarma'});
  store.alias(source.id,'Sarama');store.alias(target.id,'Sharma Bhai');
  work(store,source,350,new Date());const ids=store.entries.map(e=>e.id);
  store.merge(source.id,target.id);const reopened=open();
  assert.deepEqual(reopened.entries.map(e=>e.id),ids);
  assert.equal(reopened.active.length,1);assert.equal(summary(reopened.entries,target.id).balance,1550);
  assert.deepEqual(new Set(reopened.active[0].aliases),new Set(['Sarma','Sarama','Sharma Bhai']));
});
