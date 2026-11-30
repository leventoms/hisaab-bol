import {summary} from './ledger.js';
import {displayProfile} from './profiles.js';
import {s,money} from './strings.js';

function element(tag,text,className){
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(className)el.className=className;
  return el;
}
function bilingual(key){return s(key)+' / '+s(key,{},1);}
function action(key,onClick,style='secondary'){
  const button=element('button',null,style);
  button.append(element('strong',s(key)),element('small',s(key,{},1)));
  button.type='button';button.onclick=onClick;return button;
}
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('hi',{granularity:'grapheme'}):null;
function initial(name){
  return segmenter?segmenter.segment(name.trim())[Symbol.iterator]().next().value?.segment:Array.from(name.trim())[0];
}
export function profileScreen({root,store,entryRow,render,dictate,stop}){
  const rows=id=>store.entries.filter(e=>e.employerId===id).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt));
  const label=p=>displayProfile(p,store.active);
  function list(){
    stop();
    const bar=element('div',null,'page-title');
    const heading=element('div');
    heading.append(element('h2',s('EMPLOYERS')),element('p',s('EMPLOYERS',{},1)));
    bar.append(heading,action('NEW_PROFILE',()=>form(),'primary'));
    const grid=element('div',null,'profile-grid');
    root.replaceChildren(bar,grid);
    const cards=store.active.map(profile=>({profile,totals:summary(store.entries,profile.id)}));
    cards.sort((a,b)=>b.totals.balance-a.totals.balance);
    for(const {profile,totals} of cards){
      const card=element('button',null,'profile-card'+(totals.balance?'':' settled'));
      card.type='button';card.onclick=()=>detail(profile);
      const title=element('span',null,'profile-identity');
      title.append(element('strong',profile.name));
      if(profile.site || label(profile)!==profile.name)title.append(element('span',profile.site||label(profile)));
      const amount=element('span',null,'profile-money');
      amount.append(element('strong',money(totals.advance||totals.balance)),element('small',s(totals.advance?'ADVANCE_LABEL':'TOTAL')));
      const mark=element('span',initial(profile.name),'monogram');
      mark.setAttribute('aria-hidden','true');
      card.append(mark,title,amount,element('small',s('LAST_ENTRY')+' · '+(rows(profile.id)[0]?.date??s('NONE'))));
      grid.append(card);
    }
    if(!cards.length)root.append(element('p',bilingual('NO_PROFILES')));
  }
  function detail(profile){
    stop();
    const totals=summary(store.entries,profile.id);
    const header=element('div',null,'profile-header');
    header.append(element('h2',profile.site?profile.name:label(profile)));
    if(profile.site)header.append(element('p',profile.site));
    header.append(element('p',bilingual('DAILY_RATE')+' · '+(profile.dailyRate==null?s('NONE'):money(profile.dailyRate))),
      element('strong',money(totals.balance)),element('span',bilingual('TOTAL')),
      element('p',totals.days+' · '+bilingual('DAYS')));
    if(totals.advance)header.append(element('p',bilingual('ADVANCE_LABEL')+' · '+money(totals.advance)));
    root.replaceChildren(action('BACK',list),header);
    const controls=element('div',null,'profile-actions');
    controls.append(action('EDIT',()=>form(profile)));
    if(store.active.length>1)controls.append(action('MERGE',()=>merge(profile)));
    controls.append(action('ARCHIVE',()=>confirmAction('ARCHIVE_ASK',{name:label(profile)},()=>{store.archive(profile.id);render();list();},()=>detail(profile))));
    root.append(controls);
    const entries=rows(profile.id);
    if(entries.length){
      const ledger=element('div',null,'detail-entries');
      ledger.append(...entries.map(entryRow));
      root.append(ledger);
    }else root.append(element('p',bilingual('EMPTY')));
  }
  function confirmAction(key,values,yes,no){
    root.replaceChildren(element('h2',s(key,values)),element('p',s(key,values,1)),action('YES',yes,'primary'),action('NO',no));
  }
  function merge(source){
    const select=element('select');
    for(const p of store.active.filter(p=>p.id!==source.id)){
      const opt=element('option',label(p));opt.value=p.id;select.append(opt);
    }
    const field=element('label',bilingual('MERGE_TARGET'));field.append(select);
    root.replaceChildren(element('h2',label(source)),field,action('MERGE',()=>{
      const target=store.active.find(p=>p.id===select.value);
      confirmAction('MERGE_ASK',{source:label(source),target:label(target)},()=>{
        store.merge(source.id,target.id);render();detail(target);
      },()=>detail(source));
    }),action('BACK',()=>detail(source)));
  }
  function form(profile){
    const editor=element('form');
    function field(key,value,type){
      const label=element('label',bilingual(key)),input=element('input');
      input.type=type;input.value=value??'';
      if(type==='text')input.maxLength=100;
      label.append(input);editor.append(label);return input;
    }
    const name=field('NAME',profile?.name,'text');name.required=true;name.pattern='.*\\S.*';
    const feedback=element('p');feedback.setAttribute('role','status');
    editor.append(action('NAME_MIC',()=>dictate(name,feedback)),feedback);
    const site=field('SITE',profile?.site,'text'),rate=field('DAILY_RATE',profile?.dailyRate,'number');
    Object.assign(rate,{min:'0',max:'10000000',step:'1'});
    const save=element('button',bilingual('SAVE_PROFILE'),'primary');save.type='submit';editor.append(save);
    editor.onsubmit=event=>{
      event.preventDefault();stop();
      const fields={name:name.value,site:site.value,dailyRate:rate.value===''?null:rate.valueAsNumber};
      const saved=profile||store.create(fields);
      if(profile)store.edit(profile.id,fields);
      render();detail(saved);
    };
    root.replaceChildren(action('BACK',()=>profile?detail(profile):list()),element('h2',bilingual(profile?'EDIT':'NEW_PROFILE')),editor);
    name.focus();
  }
  return {list};
}
