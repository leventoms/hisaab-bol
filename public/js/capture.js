import {prompts} from './capture-prompts.js';
const el=id=>document.getElementById(id);
const Recognition=window.webkitSpeechRecognition||window.SpeechRecognition;
const results=new Map();
const createdAt=new Date().toISOString();
let index=0,active=null;
function notice(message){el('notice').textContent=message;el('notice').hidden=!message;}
function render(){
  const prompt=prompts[index],item=results.get(prompt.id),busy=Boolean(active);
  el('progress').textContent='Prompt '+(index+1)+' / '+prompts.length+' · '+results.size+' reviewed';
  el('prompt').textContent=prompt.line;
  el('context').textContent=prompt.context?'Imagine the app just read back a work entry. Say the reply below.':'';
  el('transcript').textContent=item?.transcript??'';
  el('status').textContent=item?.skipped?'Skipped':item?'Final result saved in this tab.':'Ready to capture.';
  el('mic').disabled=busy||!Recognition||Boolean(item&&!item.skipped);
  el('retake').disabled=busy||!Recognition||!item;
  el('settings').disabled=busy;
  el('next').disabled=busy||!item||index===prompts.length-1;
  el('back').disabled=busy||index===0;
  el('skip').disabled=busy;
}
function conditions(){
  return {condition:el('condition').value,pace:el('pace').value,device:el('device').value.trim(),userAgent:navigator.userAgent};
}
function record(skipped,alternatives,session){
  const {id,split,context,expected}=prompts[index];
  results.set(id,{id,split,context,expected,transcript:alternatives[0]?.text??'',alternatives,
    ...session,timestamp:new Date().toISOString(),skipped});
}
function start(){
  const session=conditions();
  if(!session.device){notice('Enter a device label before recording.');el('device').focus();return;}
  const rec=new Recognition();
  rec.lang='hi-IN';rec.interimResults=true;rec.maxAlternatives=3;rec.continuous=false;
  let received=false,failed=false;
  active=rec;notice('');render();el('status').textContent='Listening…';
  rec.onresult=event=>{
    if(active!==rec)return;
    const result=event.results[event.resultIndex];
    el('transcript').textContent=result[0]?.transcript??'';
    if(result.isFinal){
      const alternatives=Array.from(result).slice(0,3).map(a=>({text:a.transcript,confidence:a.confidence??null}));
      record(false,alternatives,session);received=true;rec.stop();
    }
  };
  rec.onerror=e=>{
    failed=true;
    notice(e.error==='not-allowed'||e.error==='service-not-allowed'?'Microphone access denied. Allow the microphone in Chrome’s site settings and try again.':'Recognition error: '+e.error+'. Retry or skip this prompt.');
  };
  rec.onend=()=>{
    if(active!==rec)return;active=null;render();
    if(!received&&!failed)notice('No final result received. Retry or skip this prompt.');
  };
  try{rec.start();}catch(error){active=null;render();notice(error.message);}
}
el('mic').onclick=start;el('retake').onclick=start;
function move(delta){index=Math.min(prompts.length-1,Math.max(0,index+delta));if(Recognition)notice('');render();}
el('back').onclick=()=>move(-1);el('next').onclick=()=>move(1);
el('skip').onclick=()=>{record(true,[],conditions());move(1);};
el('download').onclick=()=>{
  const items=prompts.flatMap(p=>results.has(p.id)?[results.get(p.id)]:[]);
  const meta={createdAt,userAgent:navigator.userAgent,speakers:1,devices:[...new Set(items.filter(i=>!i.skipped).map(i=>i.device))]};
  const url=URL.createObjectURL(new Blob([JSON.stringify({meta,items},null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='transcripts.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
};
if(!Recognition)notice('Speech recognition is unavailable. Open this page in Chrome on localhost or HTTPS.');
render();
