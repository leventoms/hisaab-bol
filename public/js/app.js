import {s,money} from './strings.js';
import {createStore,totalBalance,summary,employers} from './ledger.js';
import {seed} from './seed.js';
import {Flow} from './flow.js';
import {chooseTranscript} from './recognition-turn.js';
import {replyVoices} from './voice-text.js';
import {normalize} from './numbers.js';
import {detectLanguage} from './language.js';
import {Speech} from './speech.js';
import {profileScreen} from './profile-screen.js';
import {displayProfile,optionLabel} from './profiles.js';
import {spokenText} from './names.js';
const $=id=>document.getElementById(id);
document.querySelectorAll('[data-string]').forEach(e=>e.textContent=s(e.dataset.string));
document.querySelectorAll('[data-english]').forEach(e=>e.textContent=s(e.dataset.english,{},1));
document.querySelectorAll('[data-label]').forEach(e=>e.setAttribute('aria-label',s(e.dataset.label)+' / '+s(e.dataset.label,{},1)));
const promptLanguage=()=>({'hi':0,'en':1,'hi-Latn':2})[speech.replyLanguage];
const store=createStore(()=>localStorage,seed);let sessionActive=false,pausedForTyping=false,epoch=0,llm=false;
const stopCommands=new Set(['stop','stop listening','end conversation','i am done',"i'm done",'i am finished',"i'm finished",'that is all',"that's all",'done','bas','bas ho gaya','band karo','mic band karo','बस','बस हो गया','बस इतना ही','बंद करो','माइक बंद करो','स्टॉप','स्टॉप लिसनिंग'].map(normalize));
const flow=new Flow(store,showMessage,enhance);
const debugging = new URLSearchParams(location.search).get('debug') === '1';
$('voice-debug').hidden = !debugging;
const turns = [];
let turnNumber = 0;
function beginTrace(source) {
  if (!debugging) return;
  turns.unshift({turn:++turnNumber, source, flowBefore:flow.state});
  if (turns.length > 8) turns.pop();
  trace({});
}
function trace(update) {
  if (!debugging || !turns.length) return;
  if (update.parsed) {
    const {intent, fields, conflicts} = update.parsed;
    update.parsed = {intent, employer:fields.employer ?? null, hours:fields.hours ?? null,
      promised:fields.promised ?? null, paid:fields.paid ?? null, conflicts};
  }
  Object.assign(turns[0],update);
  $('voice-trace').textContent = turns.map(turn => JSON.stringify(turn,null,2)).join('\n\n');
}
const speech=new Speech({
  keepListening:()=>sessionActive&&!pausedForTyping&&!nameMic,
  beginTrace:()=>beginTrace(nameMic?'Employer name microphone':'Chrome microphone'),
  trace:debugging ? trace : undefined,
  choose:segments=>chooseTranscript(segments,text=>flow.inspect(text),!nameMic && (flow.state==='IDLE' ||
    (flow.state==='ASK_MISSING' && flow.field!=='employer'))),
  result:text=>{if(nameMic){endNameMic(text);return;}if(!sessionActive)return;
    if(stopCommands.has(normalize(text))){trace({command:'End conversation'});endSession();return;}
    receive(text,'Microphone');},interim:text=>{if(nameMic)nameMic.feedback.textContent=text;else $('transcript').textContent=text;},
  mode:updateMic,
  level:value=>$('volume').style.width=`${value*100}%`,voiceMissing:()=>voiceNotice('VOICE_MISSING'),voiceLanguage:lang=>voiceNotice(lang==='en'&&!promptLanguage()?'VOICE_ENGLISH':null),
  error:kind=>{if(nameMic){nameMic.feedback.textContent=s(kind==='not-allowed'?'BLOCKED':kind==='network'?'NETWORK':kind==='unsupported'?'UNSUPPORTED':'UNCLEAR');nameMic=null;return;}if(['not-allowed','service-not-allowed','audio-capture','network','unsupported'].includes(kind)){sessionActive=false;pausedForTyping=false;updateMic('idle');banner(kind==='network'?'NETWORK':kind==='unsupported'?'UNSUPPORTED':'BLOCKED');status(kind==='network'?'NETWORK':kind==='unsupported'?'UNSUPPORTED':'BLOCKED');render();}else flow.fail();},
  silence:()=>{if(nameMic){endNameMic();return;}if(sessionActive&&!pausedForTyping)speech.listen(300);},
});
let nameMic=null;
function updateMic(mode){
  const mic=$('mic');
  mic.dataset.mode=mode;
  mic.setAttribute('aria-pressed',String(sessionActive));
  mic.setAttribute('aria-label',s(sessionActive?'END_SESSION':'MIC',{},promptLanguage()));
  $('meter').hidden=mode!=='listening';
  let key=sessionActive?'SESSION_ON':'HOME';
  if(mode==='speaking')key='SPEAKING';
  if(mode==='listening')key=flow.state.startsWith('CONFIRM')?'SPEAK_CONFIRM':'LISTENING';
  mic.querySelector('.mic-label').textContent=s(key,{},promptLanguage());
  mic.querySelector('.mic-en').textContent=s(sessionActive?'END_HINT':'MIC',{},1);
}
function endSession(){
  epoch++;
  sessionActive=false;
  pausedForTyping=false;
  speech.cancel();
  flow.reset();
  status('STOPPED');
  render();
}
function resumeConversation(current){
  if(current!==epoch)return;
  flow.answerDone();
  if(sessionActive&&!pausedForTyping)speech.listen();
}
function endNameMic(text){
  if(nameMic&&text)nameMic.input.value=text;
  if(nameMic)nameMic.feedback.textContent='';
  nameMic=null;
}
const profilesUI=profileScreen({
  root:$('profiles-view'),store,entryRow,render,
  dictate:(input,feedback)=>{speech.cancel();nameMic={input,feedback};feedback.textContent=s('LISTENING');speech.listen();},
  stop:()=>{endNameMic();speech.cancel();}
});
function voiceNotice(key){
  const warning=$('voice-warning');
  warning.hidden=!key;
  warning.textContent=key?s(key,{},promptLanguage())+((promptLanguage()&&key==='VOICE_MISSING')?'':' '+s(key,{},1)):'';
}
let lastStatus={key:'IDLE',values:{},acknowledge:false};
function replyLine(key,values,acknowledge,lang){
  const parts=[];
  if(acknowledge)parts.push(s('MIC_ACK',{},lang));
  parts.push(s(key,values,lang));
  if(sessionActive && flow.state.startsWith('CONFIRM'))parts.push(s('SPEAK_CONFIRM',{},lang));
  return parts.join(' ');
}
function status(key,values={},acknowledge=false){
  lastStatus={key,values,acknowledge};
  $('replay').hidden=true;
  const line=lang=>replyLine(key,values,acknowledge,lang);
  $('status-hi').lang=speech.replyLanguage;
  $('status-en').hidden=speech.replyLanguage==='en';
  $('status-hi').textContent=line(promptLanguage());
  $('status-en').textContent=line(1);
}
function speakReply(){
  const {key,values,acknowledge}=lastStatus;
  const hindi=replyLine(key,values,acknowledge,0);
  const mixed=replyLine(key,values,acknowledge,2);
  return speech.say(spokenText(hindi),$('status-en').textContent,mixed);
}
function banner(key){$('banner').textContent=s(key)+' '+s(key,{},1);$('banner').hidden=false;$('typed').open=true;}
async function showMessage({key,values,acknowledge}){
  const current=++epoch;
  status(key,values,acknowledge);
  trace({flowAfter:flow.state,reply:$('status-hi').textContent});
  render();
  $('replay').hidden=false;
  if(!sessionActive)flow.answerDone();
  if(pausedForTyping)return;
  await speakReply();
  resumeConversation(current);
}
async function receive(text,source){
  if (source) {
    if (source==='Text field' && debugging) {beginTrace(source);trace({input:text,parsed:flow.inspect(text)});}
    speech.replyLanguage=detectLanguage(text,speech.replyLanguage);
    $('typed-input').placeholder=s('EXAMPLE',{},promptLanguage());
    trace({detectedLanguage:speech.replyLanguage});
  }
  epoch++;speech.cancel();$('transcript').textContent=text;await flow.receive(text);}
async function enhance(parsed){
  if(!llm||parsed.intent!=='log_day'||(!parsed.missing.length&&!parsed.conflicts.length&&parsed.confidence>=.8))return parsed;
  try{const r=await fetch('/api/parse',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:parsed.raw}),signal:AbortSignal.timeout(9000)});if(!r.ok)return parsed;const data=await r.json();if(!data.result)return parsed;const fields={...parsed.fields};for(const k of ['employer','hours','promised','paid'])if(fields[k]===undefined&&data.result[k]!==null&&data.result[k]!==undefined)fields[k]=data.result[k];return {...parsed,fields};}catch{return parsed;}
}
function node(tag,text,className){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e;}
function facts(entry){const wrap=node('div',undefined,'facts');for(const key of ['hours','promised','paid']){const fact=node('div',undefined,'fact');fact.append(node('span',s(key.toUpperCase())),node('strong',key==='hours'?entry[key]:money(entry[key])));wrap.append(fact);}return wrap;}
function pending(){const p=flow.pending;$('confirmation').hidden=!p||flow.queryAfterName;if(!p)return;$('entry-details').replaceChildren(node('p',flow.profile?flow.label:(p.employer??s('ASK_EMPLOYER')),'employer-name'));if(flow.kind==='payment')$('entry-details').append(node('p',money(p.paid??0),'payment-row'));else if(['hours','promised','paid'].every(k=>p[k]!==undefined)){$('entry-details').append(facts(p));const row=node('p',undefined,'shortfall');row.append(node('span',s(p.paid>p.promised?'ADVANCE_LABEL':'SHORTFALL')),node('strong',money(Math.abs(p.promised-p.paid))));$('entry-details').append(row);}}
function render(){
  $('total').textContent=money(totalBalance(store.entries,store.active));$('storage-warning').hidden=!store.warning;$('storage-warning').textContent=s('STORAGE')+' '+s('STORAGE',{},1);pending();
  $('yes-no').hidden=!flow.state.startsWith('CONFIRM')&&!(flow.state==='RECOVERY'&&flow.failures>=2);
  $('choices').replaceChildren();
  const numberStep=flow.state==='ASK_MISSING'&&flow.field!=='employer'||flow.state==='RECOVERY';
  $('stepper').hidden=flow.failures<2||!numberStep;
  if(flow.failures>=2&&flow.state==='IDLE'){
    for(const [key,run] of [['LOG_WORK',()=>flow.beginWork()],['ASK_TOTAL',()=>receive('सबका हिसाब')]]){
      const button=node('button',s(key)+' / '+s(key,{},1));
      button.type='button';button.onclick=run;$('choices').append(button);
    }
  }
  if(flow.failures>=2){const options=numberStep?(flow.field==='hours'?[4,6,8,9,10,12,14,16]:[100,200,300,400,500,600,700,800]):flow.field==='employer'?store.active.map(p=>p.name):[];for(const value of options){const b=node('button',String(value));b.type='button';b.addEventListener('click',()=>receive(flow.state==='RECOVERY'?`nahi ${value}`:String(value)));$('choices').append(b);}}
  if(flow.state==='WHICH_EMPLOYER'){
    $('stepper').hidden=true;$('choices').replaceChildren();
    for(const p of flow.candidates){
      const work=store.entries.filter(e=>e.employerId===p.id&&e.type==='work').map(e=>e.date).sort().at(-1);
      const button=node('button',optionLabel(p,flow.candidates)+(p.site?'':' · '+s('LAST_WORK')+' '+(work??s('NONE'))));
      button.type='button';
      button.onclick=()=>{epoch++;speech.cancel();flow.chooseProfile(p.id);};
      $('choices').append(button);
    }
  }
  $('recovery').hidden=$('choices').childElementCount===0&&$('stepper').hidden;
  renderLatest();
  renderHistory();
}
function renderLatest(){
  const active=store.active;
  $('active-count').textContent=s('ACTIVE_COUNT',{count:active.length});
  const profiles=new Map(active.map(p=>[p.id,p]));
  const latest=store.entries.filter(e=>profiles.has(e.employerId))
    .sort((a,b)=>b.createdAt.localeCompare(a.createdAt))[0];
  $('latest').hidden=!latest;
  if(!latest)return;
  const profile=profiles.get(latest.employerId);
  const identity=node('div',undefined,'latest-identity');
  identity.append(node('strong',profile.name));
  if(profile.site)identity.append(node('small',profile.site));
  $('latest-entry').replaceChildren(identity,entryRow(latest));
}
function entryRow(e){const row=node('div',undefined,'history-entry'),time=node('time',new Intl.DateTimeFormat('hi-IN',{day:'numeric',month:'short',year:'numeric'}).format(new Date(e.date+'T12:00:00')));time.dateTime=e.date;row.append(time);if(e.type==='work'){row.append(facts(e));const amount=node('p',undefined,'shortfall');amount.append(node('span',s(e.paid>e.promised?'ADVANCE_LABEL':'SHORTFALL')),node('strong',money(Math.abs(e.promised-e.paid))));row.append(amount);}else row.append(node('p',`${s('PAYMENT')} · ${money(e.amount)}`,'payment-row'));return row;}
function renderHistory(){
  const list=$('history-list');list.replaceChildren();
  const entries=store.entries.sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt));
  for(const id of employers(entries)){
    const profile=store.profiles.find(p=>p.id===id);
    const group=node('article',undefined,'employer-group'),v=summary(entries,id);
    const head=node('div',undefined,'group-header'),title=node('div');
    title.append(node('h3',displayProfile(profile,store.profiles)),node('small',s(v.advance?'ADVANCE_LABEL':'TOTAL')));
    head.append(title,node('strong',money(v.advance||v.balance)));group.append(head);
    for(const e of entries.filter(x=>x.employerId===id))group.append(entryRow(e));
    list.append(group);
  }
  if(!entries.length)list.append(node('p',s('EMPTY')));
}
$('mic').addEventListener('click',()=>{
  if(sessionActive){endSession();return;}
  epoch++;speech.cancel();showTab('home');
  if(!speech.supported){beginTrace('Microphone');trace({recognition:'Unsupported'});return banner('UNSUPPORTED');}
  sessionActive=true;
  pausedForTyping=false;
  updateMic('idle');
  $('banner').hidden=true;
  $('typed').open=false;
  const prompt=flow.prompt??{key:'PROMPT_START',values:{}};
  status(prompt.key,prompt.values);
  speech.listen();
});
$('replay').addEventListener('click',async()=>{
  const current=++epoch;
  await speakReply();
  resumeConversation(current);
});
$('yes').addEventListener('click',()=>receive('haan'));$('no').addEventListener('click',()=>receive('nahi'));
$('type-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const text=$('typed-input').value.trim();
  if(!text)return;
  $('typed-input').value='';
  pausedForTyping=false;
  $('typed').open=false;
  await receive(text,'Text field');
  if(!$('home').hidden && !$('typed').open){
    $('status').focus({preventScroll:true});
    $('status').scrollIntoView({block:'center'});
  }
});
$('typed').addEventListener('toggle',()=>{
  if($('typed').open){epoch++;pausedForTyping=sessionActive;speech.cancel();flow.answerDone();}
  else if(pausedForTyping){pausedForTyping=false;if(sessionActive)speech.listen();}
});
$('minus').addEventListener('click',()=>{$('custom-number').value=Math.max(0,+$('custom-number').value-(flow.field==='hours'?1:50));});$('plus').addEventListener('click',()=>{$('custom-number').value=+$('custom-number').value+(flow.field==='hours'?1:50);});
$('use-number').addEventListener('click',()=>receive(flow.state==='RECOVERY'?`nahi ${$('custom-number').value}`:$('custom-number').value));
function showTab(tab){
  for(const name of ['home','employers','history']){
    $(name).hidden=name!==tab;
    if(name===tab)$(name+'-tab').setAttribute('aria-current','page');else $(name+'-tab').removeAttribute('aria-current');
  }
}
for(const tab of ['home','employers','history']){
  $(tab+'-tab').onclick=()=>{
    if(tab==='home'&&!$('home').hidden)return;
    epoch++;sessionActive=false;pausedForTyping=false;speech.cancel();endNameMic();
    if(tab!=='home'){flow.reset();status('IDLE');$('transcript').textContent='';render();}
    showTab(tab);
    window.scrollTo(0,0);
    if(tab==='employers')profilesUI.list();
  };
}
$('reset').addEventListener('click',()=>{if(!confirm(s('RESET_ASK')+'\n'+s('RESET_ASK',{},1)))return;epoch++;sessionActive=false;pausedForTyping=false;speech.cancel();store.reset();flow.reset();status('IDLE');render();});
const picker = $('reply-voice');
try { speech.voiceURI = localStorage.getItem('hisaab.replyVoice') || ''; } catch {}
function refreshVoices() {
  const options = replyVoices(globalThis.speechSynthesis?.getVoices() || [])
    .map(v => new Option(v.name + ' (' + v.lang + ')', v.voiceURI));
  picker.replaceChildren(new Option('अपने आप / Automatic', ''), ...options);
  picker.value = options.some(option => option.value === speech.voiceURI) ? speech.voiceURI : '';
}
refreshVoices();
globalThis.speechSynthesis?.addEventListener('voiceschanged', refreshVoices);
picker.addEventListener('change', () => {
  speech.voiceURI = picker.value;
  speech.speaker = null;
  speech.defaultVoiceLang = null;
  try { localStorage.setItem('hisaab.replyVoice', picker.value); } catch {}
});
updateMic('idle');
$('typed-input').placeholder=s('EXAMPLE');
$('today').textContent=new Intl.DateTimeFormat('hi-IN',{weekday:'short',day:'numeric',month:'short'}).format(new Date());status('IDLE');render();if(!speech.supported)banner('UNSUPPORTED');
fetch('/api/health').then(r=>r.json()).then(data=>{llm=Boolean(data.llm);$('llm-status').textContent=`${s('LLM',{},1)}: ${s(llm?'ON':'OFF',{},1)}`;}).catch(()=>{$('llm-status').textContent=`${s('LLM',{},1)}: ${s('OFF',{},1)}`;});
addEventListener('pagehide',()=>{if(sessionActive)endSession();else{epoch++;speech.cancel();}});
