import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {evaluate} from './score.js';
import {report} from './report.js';
import {prompts} from '../public/js/capture-prompts.js';

const root=fileURLToPath(new URL('../',import.meta.url));
async function readOptional(file){
  try{return await readFile(file,'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}
}
async function main(){
  const flags=process.argv.slice(2);
  if(flags.some(flag=>!['--sample','--dev-failures'].includes(flag)))throw new Error('Unknown option');
  const sample=flags.includes('--sample');
  const input=path.join(root,'eval',sample?'sample.json':'transcripts.json');
  const raw=await readOptional(input);
  if(!raw)throw new Error('Capture the author in Chrome at /capture.html and save the download to eval/transcripts.json. For a pipeline check use npm run eval -- --sample.');
  const data=JSON.parse(raw.replace(/^\uFEFF/,'')),rows=evaluate(data);
  const hash=createHash('sha256').update(JSON.stringify(data)).digest('hex');
  const out=path.join(root,sample?'work/eval-sample':'docs');
  await mkdir(out,{recursive:true});
  const complete=rows.length===prompts.length;
  const baselinePath=path.join(out,'ACCURACY_BASELINE.md');
  const prior=sample?null:await readOptional(baselinePath);
  const info=prior?.match(/<!-- baseline (.+?) -->/)?.[1];
  const saved=info?JSON.parse(info):null;
  if(prior && saved?.hash!==hash)throw new Error('This capture differs from the saved baseline. Use the original capture to compare runs.');
  const first=report(data,rows,{sample});
  const comparison=saved?.scores??(complete?first.baseline:null);
  const result=report(data,rows,{sample,baseline:comparison});
  if(!sample && complete && !prior){
    await writeFile(baselinePath,result.all+'\n<!-- baseline '+JSON.stringify({hash,scores:first.baseline})+' -->\n',{flag:'wx'});
  }
  const target=sample?'SAMPLE.md':complete?'ACCURACY.md':'ACCURACY_PARTIAL.md';
  await writeFile(path.join(out,target),result.all);
  console.log(result.tables);
  if(flags.includes('--dev-failures'))console.log(result.dev);
  console.log('Wrote '+path.relative(root,path.join(out,target)));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
