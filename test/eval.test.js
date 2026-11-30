import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {evaluate,stats,validate} from '../eval/score.js';
import {report} from '../eval/report.js';
import {prompts} from '../public/js/capture-prompts.js';
const real=new URL('../eval/transcripts.json',import.meta.url);
test('capture schema (when author export exists)',{skip:!existsSync(real)&&'awaiting author capture'},()=>{
  validate(JSON.parse(readFileSync(real,'utf8')));
});
test('prompt manifest has frozen category counts, 15 per split, and immutable reference IDs',()=>{
  assert.equal(prompts.length,30);
  const counts={};
  for(const [i,p] of prompts.entries()){
    counts[p.category]=(counts[p.category]??0)+1;
    assert.equal(p.id,'p'+String(i+1).padStart(2,'0'));
    assert.equal(p.split,i%2===0?'dev':'holdout');
  }
  assert.deepEqual(counts,{log_day:12,payment:4,query_balance:3,query_all:2,query_days:2,correction:3,no_with_number:2,yes_no:2});
});
const sample=JSON.parse(readFileSync(new URL('../eval/sample.json',import.meta.url),'utf8'));
test('top, alternative, skipped and empty denominators stay distinct',()=>{
  const rows=evaluate(sample);
  const {counts,skipped,empty}=stats(rows);
  assert.equal(skipped,1);assert.equal(empty,1);
  assert.deepEqual(counts.full,[1,3]);assert.deepEqual(counts.any,[2,3]);
  assert.deepEqual(counts.hours,[1,1]);assert.deepEqual(counts.paid,[1,3]);
  assert.equal(rows.find(r=>r.item.id==='p11').top.first,'paid');
  const output=report(sample,rows,{sample:true});
  assert.match(output.all,/HAND-MADE FIXTURE/);
  assert.match(output.all,/firstMismatch/);
});
test('schema rejects duplicate IDs and modified expectations',()=>{
  const copy=structuredClone(sample);copy.items.push(copy.items[0]);assert.throws(()=>validate(copy));
  copy.items.pop();copy.items[0].expected.hours=20;assert.throws(()=>validate(copy));
});
