import {test} from 'node:test';import assert from 'node:assert/strict';import {Speech} from '../public/js/speech.js';
import {chooseTranscript} from '../public/js/recognition-turn.js';
import {parse} from '../public/js/parser.js';
import {spokenNumbers} from '../public/js/voice-text.js';

function setup(t){
  let rec,utterance;const events=[];
  class Recognition {constructor(){rec=this;}start(){this.onstart?.();}stop(){this.onend?.();}abort(){events.push('abort');}}
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>({fn,ms}));t.mock.method(globalThis,'clearTimeout',()=>{});
  const previous={SpeechRecognition:globalThis.SpeechRecognition,SpeechSynthesisUtterance:globalThis.SpeechSynthesisUtterance,speechSynthesis:globalThis.speechSynthesis};
  globalThis.SpeechRecognition=Recognition;globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  globalThis.speechSynthesis={getVoices:()=>[{lang:'hi-IN'}],speak:u=>{utterance=u;events.push('speak');},cancel:()=>events.push('cancel')};
  t.after(()=>{Object.assign(globalThis,previous);});
  const speech=new Speech({result:x=>events.push(['result',x]),interim:()=>{},error:x=>events.push(['error',x]),silence:()=>events.push('silence'),mode:x=>events.push(['mode',x]),level:()=>{},voiceMissing:()=>{}});
  return {speech,events,get rec(){return rec;},get utterance(){return utterance;}};
}
test('speech promise waits for end; listening cannot overlap output',async t=>{const x=setup(t);let ended=false;const p=x.speech.say('पक्का?').then(v=>{ended=v;});x.speech.listen();assert.equal(x.rec,undefined);await Promise.resolve();assert.equal(ended,false);x.utterance.onend();await p;assert.equal(ended,true);x.speech.listen();assert.equal(x.rec,undefined);assert.ok(x.speech.listenTimer.ms > 400 && x.speech.listenTimer.ms <= 450);x.speech.listenTimer.fn();assert.ok(x.rec);x.speech.cancel();});
test('confidence zero is unknown, not rejected',t=>{const x=setup(t);x.speech.listen();x.rec.onresult({resultIndex:0,results:[Object.assign([{transcript:'हाँ',confidence:0}],{isFinal:true})]});x.speech.listenTimer.fn();assert.ok(x.events.some(e=>Array.isArray(e)&&e[0]==='result'));x.speech.cancel();});
test('low nonzero confidence triggers unclear',t=>{const x=setup(t);x.speech.listen();x.rec.onresult({resultIndex:0,results:[Object.assign([{transcript:'हाँ',confidence:.4}],{isFinal:true})]});x.speech.listenTimer.fn();assert.ok(x.events.some(e=>Array.isArray(e)&&e[1]==='unclear'));x.speech.cancel();});
test('silence timer is eight seconds; canceled recognizer cannot callback',t=>{const x=setup(t);x.speech.listen();assert.equal(x.speech.listenTimer.ms,8000);x.speech.listenTimer.fn();assert.ok(x.events.includes('silence'));assert.equal(x.rec.onresult,null);});
test('permission and network errors reach recovery',t=>{const x=setup(t);for(const [error,wanted] of [['not-allowed','not-allowed'],['network','network']]){x.speech.listen();x.rec.onerror({error});assert.ok(x.events.some(e=>Array.isArray(e)&&e[0]==='error'&&e[1]===wanted));}});
test('cancel settles speech wait without reporting a completed utterance',async t=>{const x=setup(t);const p=x.speech.say('सुनिए');x.speech.cancel();assert.equal(await p,false);});

test('recognition service no-speech uses the bounded silence path',t=>{
  const x=setup(t);
  x.speech.listen();
  x.rec.onerror({error:'no-speech'});
  assert.ok(x.events.includes('silence'));
});
test('English-only device reads a Hindi reply phonetically and the next listen stays Hindi',async t=>{
  const x=setup(t);
  globalThis.speechSynthesis.getVoices=()=>[{lang:'en-US'}];
  const finished=x.speech.say('कितने घंटे?','How many hours?');
  assert.match(x.utterance.text,/kita?ne ghante/i);
  assert.equal(x.utterance.lang,'en-US');
  x.utterance.onend();
  assert.equal(await finished,true);
  x.speech.listen();
  x.speech.listenTimer.fn();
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
  x.speech.listenTimer.fn();
  assert.ok(x.rec);
  x.speech.cancel();
});

test('Hinglish can use a chosen Indian English voice while recognition stays Hindi',async t=>{
  const x=setup(t);
  globalThis.speechSynthesis.getVoices=()=>[{lang:'en-US'},{lang:'hi-IN'},{lang:'en-IN',voiceURI:'Indian English'}];
  x.speech.replyLanguage='hi-Latn';x.speech.voiceURI='Indian English';
  const done=x.speech.say('कितने घंटे?','How many hours?','Kitne hours kaam kiya?');
  assert.equal(x.utterance.text,'Kitne hours kaam kiya?');
  assert.equal(x.utterance.lang,'en-IN');
  x.utterance.onend();await done;
  x.speech.listen();x.speech.listenTimer.fn();assert.equal(x.rec.lang,'hi-IN');
  x.speech.cancel();x.speech.replyLanguage='hi';
  x.speech.listen();assert.equal(x.rec.lang,'hi-IN');x.speech.cancel();
});

test('a pause joins final phrases once, including a richer second alternative', t => {
  const x = setup(t);
  const traces = [];
  x.speech.trace = value => traces.push(value);
  x.speech.choose = segments => chooseTranscript(segments,parse,true);
  x.speech.listen();
  const {rec} = x;
  assert.equal(rec.continuous,true);
  assert.equal(rec.maxAlternatives,3);
  const result = (...texts) => Object.assign(texts.map((transcript,i) => ({transcript,confidence:.95-i*.1})),{isFinal:true});
  const first = result('Sharma ji ke yahan 8 ghante kaam kiya');
  rec.onresult({results:[first]});
  assert.equal(x.speech.listenTimer.ms,1500);
  assert.equal(x.events.some(e=>e[0]==='result'),false);
  rec.onresult({results:[first,result('650 milne the','650 milne the 400 diye','650 the')]});
  x.speech.listenTimer.fn();
  assert.deepEqual(x.events.filter(e=>e[0]==='result'),[['result','Sharma ji ke yahan 8 ghante kaam kiya 650 milne the 400 diye']]);
  assert.equal(traces.findLast(v=>v.raw).segments[1].alternatives.length,3);
  assert.deepEqual(traces.at(-1).parsed.fields,{employer:'Sharma ji',hours:8,promised:650,paid:400});
});

test('early Chrome end resumes once and carries the earlier phrase into the transcript', t => {
  const x = setup(t);
  x.speech.listen();
  const send = transcript => x.rec.onresult({results:[Object.assign([{transcript,confidence:.9}],{isFinal:true})]});
  send('650 milne the');
  x.rec.onend();
  send('400 diye');
  x.speech.listenTimer.fn();
  assert.deepEqual(x.events.filter(e=>e[0]==='result'),[['result','650 milne the 400 diye']]);
});

test('unfinished interim words prompt a retry and never submit partial ledger data', t => {
  const x = setup(t);
  x.speech.listen();
  x.rec.onresult({results:[Object.assign([{transcript:'haan',confidence:0}],{isFinal:false})]});
  x.speech.listenTimer.fn();
  assert.ok(x.events.some(e=>e[1]==='unclear'));
  assert.equal(x.events.some(e=>e[0]==='result'),false);
});

test('Hindi readback uses words and plays each sentence before returning to listening', async t => {
  const x = setup(t);
  globalThis.speechSynthesis.getVoices=()=>[{lang:'en-IN'},{lang:'hi-IN',name:'Hindi'}];
  const done = x.speech.say('₹१,२०० बाकी। 8.5 घंटे।');
  assert.equal(x.utterance.text,'एक हज़ार दो सौ रुपये बाकी।');
  assert.equal(x.utterance.rate,.87);
  x.utterance.onend();
  assert.equal(x.utterance.text,'आठ दशमलव पाँच घंटे।');
  x.speech.listen();
  assert.equal(x.rec,undefined);
  x.utterance.onend();
  assert.equal(await done,true);
  assert.equal(spokenNumbers('₹1,00,000','hi-Latn'),'ek lakh rupaye');
  assert.equal(spokenNumbers('₹0','hi'),'शून्य रुपये');
});

test('both spellings of advance map to the amount paid and equal coverage keeps the first amount', () => {
  for (const word of ['advance','एडवांस','एडवाँस','एडवांस्ड']) {
    assert.deepEqual(parse('Sharma ji ne 400 '+word).fields,{employer:'Sharma ji',paid:400});
  }
  for (const query of ['सबका हिसाब','सब का हिसाब','sab ka hisaab']) {
    assert.equal(parse(query).intent,'query_all');
    assert.equal(parse(query).fields.employer,undefined);
  }
  const clipped = parse('आज 8 हॉर्स काम किया 650 प्रोमाइज्ड थे शर्मा जी नीड 400 पीके');
  assert.deepEqual(clipped.fields,{hours:8,promised:650});
  const alternatives = [[{transcript:'Sharma ji ne 400 advance',confidence:.92},{transcript:'Sharma ji ne 450 advance',confidence:.81}]];
  assert.equal(chooseTranscript(alternatives,parse,true).parsed.fields.paid,400);
});

test('a pinned Hindi speaker reads the English reply and the next recognition hint is English', async t => {
  const x=setup(t);
  globalThis.speechSynthesis.getVoices=()=>[{lang:'hi-IN',voiceURI:'Hindi'},{lang:'en-IN',voiceURI:'English'}];
  x.speech.voiceURI='Hindi';
  x.speech.replyLanguage='en';
  const done=x.speech.say('कितने घंटे?','How many hours?','Kitne hours?');
  assert.equal(x.utterance.text,'How many hours?');
  assert.equal(x.utterance.lang,'hi-IN');
  x.utterance.onend();
  await done;
  x.speech.listen();
  x.speech.listenTimer.fn();
  assert.equal(x.rec.lang,'en-IN');
  x.speech.cancel();
});

test('automatic speaker remains the same across language switches and voice list refreshes', async t => {
  const x=setup(t);
  const hindi={name:'First Hindi',lang:'hi-IN',voiceURI:'A'};
  const english={name:'English',lang:'en-IN',voiceURI:'B'};
  const replacement={name:'Second Hindi',lang:'hi-IN',voiceURI:'C'};
  let voices=[hindi,english];
  globalThis.speechSynthesis.getVoices=()=>voices;
  for(const [lang,expected] of [['hi','बोलिए'],['en','Speak'],['hi-Latn','Boliye']]){
    x.speech.replyLanguage=lang;
    const done=x.speech.say('बोलिए','Speak','Boliye');
    assert.equal(x.utterance.voice,hindi);
    assert.equal(x.utterance.text,expected);
    x.utterance.onend();
    await done;
    voices=[replacement,english,hindi];
  }
});

test('spoken yes and no variants are explicit, and a correction still needs confirmation', () => {
  for(const text of ['haan','haan ji','जी हाँ','हाँ सेव कर दो','yes save it']){
    assert.equal(parse(text,{confirmation:true}).intent,'yes',text);
  }
  for(const text of ['naa','ना','नहीं','naa galat hai','no']){
    assert.equal(parse(text,{confirmation:true}).intent,'no',text);
  }
  assert.equal(parse('naa 450 diye',{confirmation:true}).intent,'correction');
  assert.equal(parse('जिहान',{confirmation:true}).intent,'unknown');
});
