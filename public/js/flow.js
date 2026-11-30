import {parse,required} from './parser.js';
import {resolveProfile,displayProfile,optionLabel,pickSpokenOption} from './profiles.js';
import {normalize} from './numbers.js';
import {balance,summary,totalBalance,daysWorked,makeEntry} from './ledger.js';
import {s} from './strings.js';

// Match a whole conversational turn so a ledger sentence still reaches the parser.
const micChecks=[
  /^(?:क्या )?(?:आपको )?(?:मेरी )?आवाज (?:आ रही|सुनाई दे रही) है(?: क्या)?$/u,
  /^(?:kya )?(?:aapko )?(?:meri )?a[wv]a+[zj] (?:aa? rahi|sunai de rahi) hai(?: kya)?$/,
  /^(?:can you hear me|mic check|माइक चेक)$/u,
];
const greetings=new Set(['hello','hi','hey','हेलो','हैलो','नमस्ते','नमस्कार','namaste']);

export class Flow {
  constructor(store,emit,enhance=async parsed=>parsed){
    Object.assign(this,{store,emit,enhance,revision:0});
    this.reset();
  }
  reset(){
    this.revision++;
    Object.assign(this,{state:'IDLE',prompt:null,pending:null,field:null,failures:0,queryAfterName:false,
      candidates:[],nameChoice:null,rateUsed:false,oddConfirmed:false});
  }
  say(key,values={},listen=false){
    this.message={key,values,listen};
    if(listen && !['UNCLEAR','INVALID','STILL_LISTENING','VOICE_HELP'].includes(key))this.prompt=this.message;
    this.emit(this.message);
  }
  repeatPrompt(acknowledge=false){
    const prompt=this.prompt??{key:'PROMPT_START',values:{},listen:true};
    this.message={...prompt,acknowledge};
    this.emit(this.message);
  }
  beginWork(){
    this.reset();
    this.pending={};
    this.kind='work';
    this.ask('employer');
  }
  start(){this.repeatPrompt();}
  fail(key='UNCLEAR'){this.failures++;this.say(key,{},true);}
  ask(field){if(this.field!==field)this.failures=0;this.field=field;this.state='ASK_MISSING';this.say('ASK_'+field.toUpperCase(),{},true);}
  finish(key,values={}){this.reset();this.state='ANSWERING';this.say(key,values);}
  answerDone(){if(this.state==='ANSWERING')this.state='IDLE';}
  get profile(){return this.store.active.find(p=>p.id===this.pending?.employerId);}
  get label(){return displayProfile(this.profile,this.store.active);}
  selectProfile(profile){
    this.pending.employerId=profile.id;
    this.pending.employer=profile.name;
    if(this.queryAfterName){
      const v=summary(this.store.entries,profile.id);
      return this.finish(v.advance?'ADVANCE':'ANSWER_BALANCE',{employer:this.label,total:v.balance,days:v.days,amount:v.advance});
    }
    return this.prepare();
  }
  resolveName(){
    const {kind,candidates}=resolveProfile(this.pending.employer,this.store.active);
    if(kind==='exact')return this.selectProfile(candidates[0]);
    if(kind==='choose'){
      this.state='WHICH_EMPLOYER';this.candidates=candidates;
      return this.say('WHICH_EMPLOYER',{name:this.pending.employer,options:candidates.map(p=>optionLabel(p,candidates)).join(' या ')},true);
    }
    if(kind==='new'&&this.queryAfterName)return this.finish('NO_RECORD');
    if(kind==='new')this.kind='work';
    this.nameChoice=candidates[0];this.state='CONFIRM_NEW_EMPLOYER';
    this.say(this.nameChoice?'CONFIRM_FUZZY_NAME':'CONFIRM_NEW_EMPLOYER',{name:this.nameChoice?.name??this.pending.employer},true);
  }
  chooseProfile(id){
    const p=this.candidates.find(candidate=>candidate.id===id);
    if(this.state==='WHICH_EMPLOYER'&&p)return this.selectProfile(p);
  }
  confirmName(intent){
    if(intent==='yes'){
      if(this.nameChoice){
        this.store.alias(this.nameChoice.id,this.pending.employer);
        return this.selectProfile(this.nameChoice);
      }
      const profile=this.store.create({name:this.pending.employer});
      this.pending.employerId=profile.id;this.state='ASK_SITE_OPTIONAL';
      return this.say('NEW_SITE_PROMPT',{name:profile.name},true);
    }
    if(intent!=='no')return this.fail();
    if(this.queryAfterName)return this.finish('NO_RECORD');
    if(this.nameChoice){
      this.nameChoice=null;this.kind='work';
      return this.say('CONFIRM_NEW_EMPLOYER',{name:this.pending.employer},true);
    }
    return this.ask('employer');
  }
  save(){
    const payment=this.kind==='payment',entry=makeEntry(this.pending,payment?'payment':'work');
    const employer=this.label;
    this.store.add(entry);
    const totals=summary(this.store.entries,entry.employerId);
    this.reset();
    if(totals.advance)return this.say('ADVANCE',{employer,amount:totals.advance});
    this.say(payment?'PAYMENT_SAVED':'SAVED',{employer,total:totals.balance});
  }
  inspect(text){
    return parse(text,{confirmation:this.state.startsWith('CONFIRM')||this.state==='RECOVERY',
      field:this.state==='ASK_MISSING'?this.field:null});
  }
  async receive(text){
    const phrase=normalize(text);
    if(micChecks.some(pattern=>pattern.test(phrase)) || (this.state==='IDLE' && greetings.has(phrase))){
      this.failures=0;
      return this.repeatPrompt(true);
    }
    const confirmation=this.state.startsWith('CONFIRM')||this.state==='RECOVERY';
    let parsed=this.inspect(text);
    const {intent,fields}=parsed;
    if(this.state==='WHICH_EMPLOYER'){
      const profile=pickSpokenOption(text,this.candidates);
      if(profile)return this.selectProfile(profile);
      return this.resolveName();
    }
    if(this.state==='CONFIRM_NEW_EMPLOYER')return this.confirmName(intent);
    if(this.state==='ASK_SITE_OPTIONAL'){
      if(intent==='no'||['छोड़ो','chhodo','chodo','skip'].some(w=>normalize(w)===normalize(text)))return this.prepare();
      if(!text.trim()||text.length>100)return this.prepare();
      this.proposedSite=text.trim();this.state='CONFIRM_SITE';
      return this.say('CONFIRM_SITE',{site:this.proposedSite},true);
    }
    if(this.state==='CONFIRM_SITE'){
      if(intent==='yes')this.store.edit(this.profile.id,{site:this.proposedSite});
      else if(intent!=='no')return this.fail();
      return this.prepare();
    }
    if(this.state==='CONFIRM_ODD_VALUE'&&intent==='yes'){this.oddConfirmed=true;return this.prepare();}
    if(['CONFIRM_ENTRY','CONFIRM_PAYMENT'].includes(this.state)&&intent==='yes')return this.save();
    if(confirmation&&intent==='no'){this.state='RECOVERY';this.failures=0;return this.say('ASK_WHICH_WRONG',{},true);}
    if(confirmation&&intent==='correction'){
      if(fields.employer&&fields.employer!==this.pending.employer){
        delete this.pending.employerId;if(this.rateUsed)delete this.pending.promised;this.rateUsed=false;
      }
      if(fields.promised!==undefined)this.rateUsed=false;
      Object.assign(this.pending,fields);this.oddConfirmed=false;this.failures=0;
      for(const k of parsed.conflicts)delete this.pending[k];
      return this.prepare();
    }
    if(this.state==='ASK_MISSING'){
      if(intent==='no')return this.finish('CANCELLED');
      const value=fields[this.field];
      if(value===undefined||intent==='yes')return this.fail();
      if(this.field!=='employer'&&!validNumber(this.field,value))return this.fail('INVALID');
      this.pending[this.field]=value;this.failures=0;return this.prepare();
    }
    if(confirmation)return this.fail();
    if(intent==='query_all'){
      const balances=this.store.active.map(profile=>{
        const v=summary(this.store.entries,profile.id);
        return {key:v.advance?'ADVANCE':'BALANCE_ITEM',values:{employer:displayProfile(profile,this.store.active),amount:v.advance||v.balance}};
      });
      const localizedItems=[0,1,2].map(lang=>balances.map(({key,values})=>s(key,values,lang)).join(' '));
      return this.finish('ANSWER_ALL',{items:localizedItems[0],localizedItems,total:totalBalance(this.store.entries,this.store.active)});
    }
    if(intent==='query_days')return this.finish('ANSWER_DAYS',{n:daysWorked(this.store.entries)});
    if(intent==='query_balance'){this.pending={employer:fields.employer};this.queryAfterName=true;return this.resolveName();}
    if(intent!=='log_day'&&intent!=='payment')return this.fail('VOICE_HELP');
    const revision=++this.revision;
    parsed=await this.enhance(parsed);
    if(revision!==this.revision)return;
    this.pending={...parsed.fields};this.kind=intent==='payment'?'payment':'work';
    this.oddConfirmed=false;this.queryAfterName=false;this.rateUsed=false;this.failures=0;
    for(const k of parsed.conflicts)delete this.pending[k];
    return this.prepare();
  }
  prepare(){
    this.field=null;
    const p=this.pending;
    if(!p.employer || p.employer.length>100)return this.ask('employer');
    if(!p.employerId)return this.resolveName();
    if(!this.profile)return this.finish('NO_RECORD');
    if(this.kind==='work'&&this.profile.dailyRate!=null&&p.promised===undefined){
      p.promised=this.profile.dailyRate;this.rateUsed=true;
    }
    const needed=this.kind==='payment'?['paid']:required.filter(k=>k!=='employer');
    for(const field of needed)if(!validNumber(field,p[field]))return this.ask(field);
    const odd=p.hours>16?p.hours+' '+s('HOURS'):p.paid>5000||p.paid>p.promised?'₹'+p.paid:p.promised>5000?'₹'+p.promised:null;
    if(odd&&!this.oddConfirmed){this.state='CONFIRM_ODD_VALUE';return this.say('CONFIRM_ODD',{amount:odd},true);}
    if(this.kind==='payment'){this.state='CONFIRM_PAYMENT';return this.say('CONFIRM_PAYMENT',{employer:this.label,amount:p.paid},true);}
    this.state='CONFIRM_ENTRY';
    const shortfall=p.promised-p.paid,total=Math.max(0,balance(this.store.entries,p.employerId)+shortfall);
    this.say(shortfall<0?'READBACK_ADVANCE':'READBACK',{...p,employer:this.label,rate:this.rateUsed?p.promised:null,shortfall,total,advance:Math.max(0,-shortfall)},true);
  }
}
function validNumber(field,n){
  if(field==='hours')return Number.isFinite(n)&&n>0&&n<=24;
  return Number.isSafeInteger(n)&&n>=0&&n<=10000000;
}
