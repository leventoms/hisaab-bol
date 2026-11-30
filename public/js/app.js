import {s,money} from './strings.js';
import {createStore,totalBalance,summary,employers} from './ledger.js';
import {seed} from './seed.js';
import {Flow} from './flow.js';
import {Speech} from './speech.js';
import {profileScreen} from './profile-screen.js';
import {displayProfile,optionLabel} from './profiles.js';
import {spokenText} from './names.js';
const $=id=>document.getElementById(id);
document.querySelectorAll('[data-string]').forEach(e=>e.textContent=s(e.dataset.string));
document.querySelectorAll('[data-english]').forEach(e=>e.textContent=s(e.dataset.english,{},1));
document.querySelectorAll('[data-label]').forEach(e=>e.setAttribute('aria-label',s(e.dataset.label)+' / '+s(e.dataset.label,{},1)));
const store=createStore(()=>localStorage,seed);let voiceTurn=false,epoch=0,silences=0,llm=false;
const flow=new Flow(store,showMessage,enhance);
const speech=new Speech({
  result:text=>{if(nameMic){endNameMic(text);return;}silences=0;receive(text,true);},interim:text=>{if(nameMic)nameMic.feedback.textContent=text;else $('transcript').textContent=text;},
  mode:value=>{$('mic').dataset.mode=value;$('meter').hidden=value!=='listening';if(value==='listening')status('LISTENING');},
  level:value=>$('volume').style.width=`${value*100}%`,voiceMissing:()=>{$('voice-warning').textContent=s('VOICE_MISSING')+' '+s('VOICE_MISSING',{},1);$('voice-warning').hidden=false;},
  error:kind=>{if(nameMic){nameMic.feedback.textContent=s(kind==='not-allowed'?'BLOCKED':kind==='network'?'NETWORK':kind==='unsupported'?'UNSUPPORTED':'UNCLEAR');nameMic=null;return;}if(['not-allowed','service-not-allowed','audio-capture','network','unsupported'].includes(kind)){banner(kind==='network'?'NETWORK':kind==='unsupported'?'UNSUPPORTED':'BLOCKED');voiceTurn=false;flow.fail();}else flow.fail();},
  silence:()=>{if(nameMic){endNameMic();return;}if(flow.state==="ASK_SITE_OPTIONAL"){flow.prepare();return;}silences++;if(silences===1){flow.failures++;flow.say('STILL_LISTENING',{},true);}else{voiceTurn=false;flow.reset();flow.say('STOPPED');}},
});
let nameMic=null;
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
function status(key,values={}){$('status-hi').textContent=s(key,values);$('status-en').textContent=s(key,values,1);}
function banner(key){$('banner').textContent=s(key)+' '+s(key,{},1);$('banner').hidden=false;$('typed').open=true;}
async function showMessage({key,values,listen}){const current=++epoch;status(key,values);render();if(voiceTurn){const ended=await speech.say(spokenText(s(key,values)));if(current!==epoch)return;if(listen&&ended&&voiceTurn)speech.listen();else if(!listen)flow.answerDone();}else flow.answerDone();}
async function receive(text,voice=false){epoch++;speech.cancel();voiceTurn=voice;$('transcript').textContent=text;await flow.receive(text);}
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
  $('recovery').hidden=flow.failures<2;$('choices').replaceChildren();
  const numberStep=flow.state==='ASK_MISSING'&&flow.field!=='employer'||flow.state==='RECOVERY';$('stepper').hidden=!numberStep;
  if(flow.failures>=2){const options=numberStep?(flow.field==='hours'?[4,6,8,9,10,12,14,16]:[100,200,300,400,500,600,700,800]):flow.field==='employer'?store.active.map(p=>p.name):[];for(const value of options){const b=node('button',String(value));b.type='button';b.addEventListener('click',()=>receive(flow.state==='RECOVERY'?`nahi ${value}`:String(value),voiceTurn));$('choices').append(b);}}
  if(flow.state==='WHICH_EMPLOYER'){
    $('recovery').hidden=false;$('stepper').hidden=true;$('choices').replaceChildren();
    for(const p of flow.candidates){
      const work=store.entries.filter(e=>e.employerId===p.id&&e.type==='work').map(e=>e.date).sort().at(-1);
      const button=node('button',optionLabel(p,flow.candidates)+(p.site?'':' · '+s('LAST_WORK')+' '+(work??s('NONE'))));
      button.type='button';
      button.onclick=()=>{epoch++;speech.cancel();flow.chooseProfile(p.id);};
      $('choices').append(button);
    }
  }
  renderHistory();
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
$('mic').addEventListener('click',()=>{epoch++;const wasSpeaking=speech.speaking;speech.cancel();voiceTurn=true;silences=0;showTab('home');if(!speech.supported)return banner('UNSUPPORTED');if(wasSpeaking)speech.listen();else flow.start();});
$('yes').addEventListener('click',()=>receive('haan',voiceTurn));$('no').addEventListener('click',()=>receive('nahi',voiceTurn));
$('type-form').addEventListener('submit',event=>{event.preventDefault();const text=$('typed-input').value.trim();if(!text)return;$('typed-input').value='';receive(text,false);});
$('typed').addEventListener('toggle',()=>{if($('typed').open){epoch++;speech.cancel();voiceTurn=false;}});
$('minus').addEventListener('click',()=>{$('custom-number').value=Math.max(0,+$('custom-number').value-(flow.field==='hours'?1:50));});$('plus').addEventListener('click',()=>{$('custom-number').value=+$('custom-number').value+(flow.field==='hours'?1:50);});
$('use-number').addEventListener('click',()=>receive(flow.state==='RECOVERY'?`nahi ${$('custom-number').value}`:$('custom-number').value,voiceTurn));
function showTab(tab){
  for(const name of ['home','employers','history']){
    $(name).hidden=name!==tab;
    if(name===tab)$(name+'-tab').setAttribute('aria-current','page');else $(name+'-tab').removeAttribute('aria-current');
  }
}
for(const tab of ['home','employers','history']){
  $(tab+'-tab').onclick=()=>{
    epoch++;speech.cancel();endNameMic();voiceTurn=false;
    if(tab!=='home'){flow.reset();status('IDLE');$('transcript').textContent='';render();}
    showTab(tab);
    if(tab==='employers')profilesUI.list();
  };
}
$('reset').addEventListener('click',()=>{if(!confirm(s('RESET_ASK')+'\n'+s('RESET_ASK',{},1)))return;epoch++;speech.cancel();voiceTurn=false;store.reset();flow.reset();status('IDLE');render();});
$('today').textContent=new Intl.DateTimeFormat('hi-IN',{day:'numeric',month:'short'}).format(new Date());status('IDLE');render();if(!speech.supported)banner('UNSUPPORTED');
fetch('/api/health').then(r=>r.json()).then(data=>{llm=Boolean(data.llm);$('llm-status').textContent=`${s('LLM',{},1)}: ${s(llm?'ON':'OFF',{},1)}`;}).catch(()=>{$('llm-status').textContent=`${s('LLM',{},1)}: ${s('OFF',{},1)}`;});
addEventListener('pagehide',()=>speech.cancel());
