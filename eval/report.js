import {fields,stats,fraction} from './score.js';
import {prompts} from '../public/js/capture-prompts.js';

function cell(x){return String(x).replaceAll('|','&#124;').replace(/[\r\n]+/g,' ');}
function table(headers,rows){
  return [headers,headers.map(()=> '---'),...rows].map(row=>'| '+row.map(cell).join(' | ')+' |').join('\n');
}
function block(value){
  const content=JSON.stringify(value,null,2);
  const longest=Math.max(0,...(content.match(/`+/g)??[]).map(s=>s.length));
  const fence='`'.repeat(Math.max(3,longest+1));return fence+'json\n'+content+'\n'+fence;
}
export function report(data,rows,{sample=false,baseline=null}={}){
  const splits=['holdout','dev','overall'];
  const groups=splits.map(split=>split==='overall'?rows:rows.filter(r=>r.item.split===split));
  const scores=groups.map(stats);
  const version=data.meta.userAgent.match(/(?:Chrome|CriOS)\/([\d.]+)/)?.[1]??'unreported';
  const devices=(data.meta.devices??[...new Set(data.items.filter(i=>!i.skipped).map(i=>i.device))]).join(', ')||'unreported';
  const caveat='Parsing of real Chrome transcripts: '+scores[2].attempted+' sentences, 1 speaker (the author), Chrome version '+version+', device '+devices+', date '+data.meta.createdAt.slice(0,10)+". This measures our parser on Chrome's output for one voice. It is not a general speech-recognition accuracy figure and says nothing about other speakers, accents or devices.";
  const sections=[sample?'HAND-MADE FIXTURE — pipeline check only.':caveat,'# Parser evaluation',
    '**Holdout full-sentence match, top transcript:** '+fraction(scores[0].counts.full)+'.',
    table(['Split','Baseline full','Current full','Best of up to 3 (full)'],splits.map((split,i)=>[split,baseline?fraction(baseline[i]):'—',fraction(scores[i].counts.full),fraction(scores[i].counts.any)])),
    table(['Split','Reviewed','Scored','Skipped','Empty','Unvisited'],splits.map((split,i)=>[split,groups[i].length,scores[i].attempted,scores[i].skipped,scores[i].empty,prompts.filter(p=>split==='overall'||p.split===split).length-groups[i].length])),
    table(['Top transcript',...fields],splits.map((split,i)=>[split,...fields.map(f=>fraction(scores[i].counts[f]))])),
    'Full match requires the expected intent and every expected field. Names use the production match key. Field denominators include only prompts expecting that field. Skips and unvisited prompts are excluded. Empty attempted transcripts count as misses. An alternative must get the whole sentence right to count.'];
  const breakdown=[];
  for(const [i,split] of splits.entries()){
    for(const key of ['condition','pace']){
      for(const label of [...new Set(groups[i].map(r=>r.item[key]))].sort()){
        const {counts}=stats(groups[i].filter(r=>r.item[key]===label));
        breakdown.push([split,key,label,fraction(counts.full),fraction(counts.any)]);
      }
    }
  }
  sections.push(table(['Split','Group','Value','Top full','Best of 3 full'],breakdown));
  const tables=sections.join('\n\n')+'\n';
  const failures=split=>rows.filter(r=>r.item.split===split && !r.item.skipped && !r.top.full)
    .map(r=>'### '+r.item.id+' · '+r.prompt.line+'\n\n'+block({expected:r.prompt.expected,transcript:r.item.transcript,parsed:r.top.actual,firstMismatch:r.top.first})).join('\n\n')||'No failures.';
  return {tables,dev:failures('dev'),all:tables+'\n## Dev failures\n\n'+failures('dev')+'\n\n## Holdout failures (inspect only after fixes are frozen)\n\n'+failures('holdout')+'\n',baseline:scores.map(s=>s.counts.full)};
}
