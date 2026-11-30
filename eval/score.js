import assert from 'node:assert/strict';
import {parse} from '../public/js/parser.js';
import {nameKey} from '../public/js/names.js';
import {prompts} from '../public/js/capture-prompts.js';

const catalogue=new Map(prompts.map(p=>[p.id,p]));
export const fields=['intent','employer','hours','promised','paid'];
export function validate(data){
  assert.ok(data && typeof data==='object' && Array.isArray(data.items),'Expected meta and items');
  assert.equal(data.meta?.speakers,1,'Expected a single speaker');
  assert.ok(Number.isFinite(Date.parse(data.meta.createdAt)),'Missing session date');
  assert.equal(typeof data.meta.userAgent,'string','Missing session user agent');
  const seen=new Set();
  for(const item of data.items){
    const prompt=catalogue.get(item.id);
    assert.ok(prompt && !seen.has(item.id),'Unknown or duplicate prompt '+item.id);
    seen.add(item.id);
    assert.equal(item.split,prompt.split,item.id+' split differs from catalogue');
    assert.deepEqual(item.expected,prompt.expected,item.id+' expected fields differ from catalogue');
    assert.deepEqual(item.context??null,prompt.context,item.id+' context differs from catalogue');
    assert.equal(typeof item.transcript,'string');
    assert.ok(['quiet','fan_or_tv','street_or_outdoor'].includes(item.condition));
    assert.ok(['normal','fast'].includes(item.pace));
    assert.ok(typeof item.device==='string' && (item.skipped||item.device.trim()),'Device label required');
    if(item.skipped!==undefined)assert.equal(typeof item.skipped,'boolean');
    assert.ok(Array.isArray(item.alternatives)&&item.alternatives.length<=3,'Expected up to three alternatives');
    for(const a of item.alternatives)assert.ok(typeof a.text==='string'&&(a.confidence===null||Number.isFinite(a.confidence)));
    if(item.alternatives.length)assert.equal(item.transcript,item.alternatives[0].text,'First alternative must match top transcript');
    if(item.skipped)assert.ok(!item.transcript && !item.alternatives.length,'Skipped item has recognition results');
  }
}
export function score(text,prompt){
  const result=parse(text,{confirmation:prompt.context?.lastReadback==='log_day'});
  const actual={intent:result.intent,...result.fields};
  const checks=Object.fromEntries(Object.entries(prompt.expected).map(([key,value])=>{
    const hit=key==='employer'?typeof actual.employer==='string' && nameKey(actual.employer)===nameKey(value):actual[key]===value;
    return [key,Boolean(text.trim()) && hit];
  }));
  const first=Object.keys(checks).find(key=>!checks[key]);
  return {actual,checks,first,full:!first};
}
export function evaluate(data){
  validate(data);
  return data.items.map(item=>{
    const prompt=catalogue.get(item.id);
    const top=score(item.transcript,prompt);
    const alternatives=item.alternatives.map(a=>score(a.text,prompt));
    return {item,prompt,top,any:[top,...alternatives.slice(1)].some(a=>a.full)};
  });
}
export function stats(rows){
  const included=rows.filter(r=>!r.item.skipped);
  const counts={};
  for(const f of fields){
    const eligible=included.filter(r=>Object.hasOwn(r.top.checks,f));
    counts[f]=[eligible.filter(r=>r.top.checks[f]).length,eligible.length];
  }
  counts.full=[included.filter(r=>r.top.full).length,included.length];
  counts.any=[included.filter(r=>r.any).length,included.length];
  return {counts,attempted:included.length,skipped:rows.length-included.length,empty:included.filter(r=>!r.item.transcript.trim()).length};
}
// Truncate to one decimal place. Always display raw counts beside percentages.
export function fraction([hits,total]){
  return total?hits+'/'+total+' ('+(Math.floor(hits*1000/total)/10)+'%)':'— (0 eligible)';
}
