import {normalize,replaceNumbers,parseNumber} from './numbers.js';
import {detectLanguage,englishSpellingsIn} from './language.js';
export const required=['employer','hours','promised','paid'];
export const yesWords=['haan','haa','han','ha','ji','ji haan','theek hai','thik hai','ok','okay','sahi','kar do','हाँ','हां','हा','हाँ जी','हांजी','haan ji','hanji','यस','येस','जी हाँ','जी','ठीक है','सही','कर दो','yes','haan save karo','haan save kar do','han save kar do','haan ji save kar do','yes save it','हाँ सेव कर दो','हां सेव करो','हां जी सेव कर दो','हां सेव करदो','यस सेव इट'];
export const noWords=['nahi','nahin','na','naa','नो','galat','ruko','mat karo','नहीं','ना','ग़लत','गलत','रुको','मत करो','no'];
const yes=new Set(yesWords.map(normalize)), no=noWords.map(normalize).sort((a,b)=>b.length-a.length);
const units='(?:rupaye|rupay|rupees?|rs|रुपीज|रुपये|रुपए|रुपया|रुपयों)';
const contexts={hours:'(?:ghante|ghanta|ghanton|घंटे|घंटा|घंटों|hours?|hrs|आवर्स|ऑवर्स|हॉर्स(?= काम))',promised:'(?:milne the|milne tha|मिलने थे|मिलने थे|tay tha|तय था|banta tha|बनता था|promise|promised|प्रॉमिस|प्रॉमिस्ड|प्रोमाइज्ड|प्रॉमिज्ड|dihadi|दिहाडी)',paid:'(?:diye|diya|दिए|दिये|दिया|mile|मिले|mila|मिला|liye|लिए|advance|एडवांस(?:्ड)?|ऐडवांस|अडवांस|paid(?: me)?|pay kiye|pay kiya|received|रिसीवड|रिसीव्ड|पे किए|पे किये|रिसीव हुए|पेड)'};
const num='(-?\\d+(?:\\.\\d+)?)';
function fieldsFrom(t) {
  const fields={},conflicts=[];
  for(const [field,word] of Object.entries(contexts)) {
    const before=new RegExp(`(?:^| )${num}(?: ${units})? ${word}(?= |$)`,'gu');
    const after=new RegExp(`(?:^| )${word}(?: ${units})? ${num}(?= |$)`,'gu');
    const preceding=[...t.matchAll(before)];
    const hits=(preceding.length?preceding:[...t.matchAll(after)]).map(m=>+m[1]);
    if(hits.length){fields[field]=hits[0];if(new Set(hits).size>1) conflicts.push(field);}
  }
  return {fields,conflicts};
}
const stop=new Set('aaj आज kal कल kaam काम kiya किया the थे tha था hai है ka का ki की ke के yahan यहां yaha यहाँ se से mein में par पर aur और ne ने milne मिलने mile मिले diye दिए diya दिया rupaye रुपये ghante घंटे hours hrs hour received paid promised aur and rupees malik मालिक thekedar ठेकेदार contractor'.split(' '));
function cleanName(tokens) {
  const out=[];
  for(let i=tokens.length-1;i>=0 && out.length<3;i--){const t=tokens[i];if(stop.has(t)||/\d/.test(t)||t==='अस्पष्टसंख्या')break;out.unshift(t);}
  return out.join(' ');
}
export function extractEmployer(text) {
  const t=normalize(text),tokens=t.split(' ');
  const ne=tokens.findIndex(w=>w==='ne'||w==='ने');
  if(ne>0){const n=cleanName(tokens.slice(0,ne));if(n)return n;}
  const before=t.match(/^(.*?) (?:ke (?:yahaan|yahan|yaha|saath|liye)|के (?:यहां|साथ|लिए))(?= |$)/u);
  if(before){const n=cleanName(before[1].split(' '));if(n)return n;}
  const place=t.match(/(?:ke (?:yahaan|yahan|yaha|saath|liye)|के (?:यहां|साथ|लिए)) (.+)/u);
  if(place){const n=place[1].split(' ').slice(0,3).filter((w,i,a)=>!stop.has(w)&&!a.slice(0,i).some(x=>stop.has(x))&&!/\d/.test(w)).join(' ');if(n)return n;}
  const owing=t.match(/\b(?:how much does|does) ([\p{L}\p{M} ]+?) owe\b/u);
  if(owing)return owing[1];
  const balanceName=t.match(/\bbalance (?:for|of|with) ([\p{L}\p{M} ]+)$/u);
  if(balanceName)return balanceName[1];
  const possessive=t.match(/^(?:(?:what is|what s|show|check) )?([\p{L}\p{M} ]+?) s balance$/u);
  if(possessive)return possessive[1];
  const workedFor=t.match(/\bworked (?:[\d.]+ hours? )?for ([\p{L}\p{M} ]+?)(?= (?:for|i|was|and|today|promised|paid|received)|$)/u);
  if(workedFor)return workedFor[1].trim();
  const payer=t.match(/^([\p{L}\p{M} ]{1,60}?) paid (?:me )?-?\d/u);
  if(payer)return payer[1];
  const label=tokens.findIndex(w=>['malik','मालिक','thekedar','ठेकेदार','seth','सेठ','contractor'].includes(w));
  if(label>=0){const tail=[];for(const w of tokens.slice(label+1,label+4)){if(stop.has(w)||/\d/.test(w))break;tail.push(w);}return tail.join(' ')|| (['malik','मालिक'].includes(tokens[label])?'मालिक':null);}
  const q=t.match(/^(.*?) (?:ka|की|का|ke|के) (?:kitna|kitne|कितना|कितने|baaki|बाकी|balance|बैलेंस|hisaab|hisab|हिसाब)/u);
  if(q)return cleanName(q[1].split(' '))||null;
  return null;
}
export function parse(text,{confirmation=false,field=null}={}) {
  const raw=String(text);
  const wording=detectLanguage(raw)==='en'?englishSpellingsIn(raw):raw;
  const normalized=normalize(wording),t=replaceNumbers(wording);
  const fieldText=t.replace(/\b(promised?|paid|received) (-?\d+(?:\.\d+)?)(?: (rupees?))? (?=(?:promised?|received|paid) -?\d)/g,
    (match,label,amount,unit)=>[label,amount,unit,'aur'].filter(Boolean).join(' ')+' ');
  const {fields,conflicts}=fieldsFrom(fieldText);
  const collective=/(?:^| )(?:sab ?ka|सब ?का)(?: |$)/u.test(t);
  const employer=collective?null:extractEmployer(t);if(employer){const escaped=employer.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');fields.employer=raw.match(new RegExp(escaped,'i'))?.[0]??employer;}
  if(field && required.includes(field)) {
    if(field==='employer') fields.employer=employer||normalized;
    else {const n=parseNumber(raw);if(n!==null) fields[field]=n;}
  }
  let intent='unknown';
  const negative=no.some(w=>normalized===w||normalized.startsWith(w+' '));
  if(yes.has(normalize(raw))||yes.has(normalized)) intent='yes';
  else if(negative){intent='no';if(confirmation && /\d/.test(t)){intent='correction';if(!['hours','promised','paid'].some(k=>k in fields)){const ns=t.match(/-?\d+(?:\.\d+)?/g);if(ns?.length===1) fields.paid=+ns[0];}}}
  else if(/(?:kitne din|कितने दिन)/u.test(t)&&/(hafte|हफ्ते|mahine|महीने|aaj|आज|kal|कल|week)/u.test(t)) intent='query_days';
  else if(collective)intent='query_all';
  else if(/(?:^| )(?:how much|kitna|कितना|baaki|बाकी|balance|बैलेंस|hisaab|hisab|हिसाब)(?: |$)/u.test(t)&&!('paid' in fields)&&!('promised' in fields))intent=employer?'query_balance':'query_all';
  else if('hours' in fields||'promised' in fields||employer&&/(kaam|काम|mazdoori|मजदूरी)/u.test(t))intent='log_day';
  else if('paid' in fields&&employer)intent='payment';
  else if(field||confirmation&&Object.keys(fields).length)intent=confirmation?'correction':'log_day';
  const missing=intent==='log_day'?required.filter(k=>fields[k]===undefined):[];
  return {intent,fields,amount:intent==='payment'?fields.paid:undefined,confidence:conflicts.length?.3:missing.length?.65:intent==='unknown'?.1:1,missing,conflicts,raw};
}
