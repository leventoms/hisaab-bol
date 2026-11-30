import {test} from 'node:test';import assert from 'node:assert/strict';import {Speech} from '../public/js/speech.js';
function setup(t){
  let rec,utterance;const events=[];
  class Recognition {constructor(){rec=this;}start(){this.onstart?.();}abort(){events.push('abort');}}
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>({fn,ms}));t.mock.method(globalThis,'clearTimeout',()=>{});
  const previous={SpeechRecognition:globalThis.SpeechRecognition,SpeechSynthesisUtterance:globalThis.SpeechSynthesisUtterance,speechSynthesis:globalThis.speechSynthesis};
  globalThis.SpeechRecognition=Recognition;globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  globalThis.speechSynthesis={getVoices:()=>[{lang:'hi-IN'}],speak:u=>{utterance=u;events.push('speak');},cancel:()=>events.push('cancel')};
  t.after(()=>{Object.assign(globalThis,previous);});
  const speech=new Speech({result:x=>events.push(['result',x]),interim:()=>{},error:x=>events.push(['error',x]),silence:()=>events.push('silence'),mode:x=>events.push(['mode',x]),level:()=>{},voiceMissing:()=>{}});
  return {speech,events,get rec(){return rec;},get utterance(){return utterance;}};
}
test('speech promise waits for end; listening cannot overlap output',async t=>{const x=setup(t);let ended=false;const p=x.speech.say('पक्का?').then(v=>{ended=v;});x.speech.listen();assert.equal(x.rec,undefined);await Promise.resolve();assert.equal(ended,false);x.utterance.onend();await p;assert.equal(ended,true);x.speech.listen();assert.ok(x.rec);x.speech.cancel();});
test('confidence zero is unknown, not rejected',t=>{const x=setup(t);x.speech.listen();x.rec.onresult({resultIndex:0,results:[Object.assign([{transcript:'हाँ',confidence:0}],{isFinal:true})]});assert.ok(x.events.some(e=>Array.isArray(e)&&e[0]==='result'));x.speech.cancel();});
test('low nonzero confidence triggers unclear',t=>{const x=setup(t);x.speech.listen();x.rec.onresult({resultIndex:0,results:[Object.assign([{transcript:'हाँ',confidence:.4}],{isFinal:true})]});assert.ok(x.events.some(e=>Array.isArray(e)&&e[1]==='unclear'));x.speech.cancel();});
test('silence timer is eight seconds; canceled recognizer cannot callback',t=>{const x=setup(t);x.speech.listen();assert.equal(x.speech.listenTimer.ms,8000);x.speech.listenTimer.fn();assert.ok(x.events.includes('silence'));assert.equal(x.rec.onresult,null);});
test('permission and network errors reach recovery',t=>{const x=setup(t);for(const [error,wanted] of [['not-allowed','not-allowed'],['network','network']]){x.speech.listen();x.rec.onerror({error});assert.ok(x.events.some(e=>Array.isArray(e)&&e[0]==='error'&&e[1]===wanted));}});
test('cancel settles speech wait without reporting a completed utterance',async t=>{const x=setup(t);const p=x.speech.say('सुनिए');x.speech.cancel();assert.equal(await p,false);});

test('recognition service no-speech uses the bounded silence path',t=>{
  const x=setup(t);
  x.speech.listen();
  x.rec.onerror({error:'no-speech'});
  assert.ok(x.events.includes('silence'));
});
test('English voice speaks the translated reply and the next listen stays Hindi',async t=>{
  const x=setup(t);
  globalThis.speechSynthesis.getVoices=()=>[{lang:'en-US'}];
  const finished=x.speech.say('कितने घंटे?','How many hours?');
  assert.equal(x.utterance.text,'How many hours?');
  assert.equal(x.utterance.lang,'en-US');
  x.utterance.onend();
  assert.equal(await finished,true);
  x.speech.listen();
  assert.equal(x.rec.lang,'hi-IN');
  x.speech.cancel();
});
test('failed synthesis releases the mic and late completion cannot restart a turn',async t=>{
  const x=setup(t);
  const first=x.speech.say('सुनिए');
  const lateError=x.utterance.onerror;
  x.speech.cancel();
  assert.equal(await first,false);
  const second=x.speech.say('पक्का?');
  lateError();
  assert.equal(x.speech.speaking,true);
  x.utterance.onerror();
  assert.equal(await second,false);
  x.speech.listen();
  assert.ok(x.rec);
  x.speech.cancel();
});

test('Hinglish selects an Indian English voice and recognizer, then switches back to Hindi',async t=>{
  const x=setup(t);
  globalThis.speechSynthesis.getVoices=()=>[{lang:'en-US'},{lang:'hi-IN'},{lang:'en-IN'}];
  x.speech.locale='en-IN';
  const done=x.speech.say('कितने घंटे?','How many hours?','Kitne hours kaam kiya?');
  assert.equal(x.utterance.text,'Kitne hours kaam kiya?');
  assert.equal(x.utterance.lang,'en-IN');
  x.utterance.onend();await done;
  x.speech.listen();assert.equal(x.rec.lang,'en-IN');
  x.speech.cancel();x.speech.locale='hi-IN';
  x.speech.listen();assert.equal(x.rec.lang,'hi-IN');x.speech.cancel();
});
