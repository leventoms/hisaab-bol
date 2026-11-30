export { createStore, STORAGE_KEY } from './profile-store.js';
export function localDate(date=new Date()) {return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;}
export const shortfall=entry=>entry.type==='work'?entry.promised-entry.paid:0;
export const balance=(entries,employer)=>entries.filter(e=>e.employerId===employer).reduce((n,e)=>n+(e.type==='work'?shortfall(e):-e.amount),0);
export const employers=entries=>[...new Set(entries.map(e=>e.employerId))];
export const totalBalance=(entries,profiles)=>profiles.filter(p=>!p.archived).map(p=>p.id).reduce((n,e)=>n+Math.max(0,balance(entries,e)),0);
export function summary(entries,employer) {
  let running=0;const dates=new Set();
  for(const e of entries.filter(e=>e.employerId===employer).sort((a,b)=>a.date.localeCompare(b.date)||a.createdAt.localeCompare(b.createdAt))) {
    running+=e.type==='work'?shortfall(e):-e.amount;
    if(e.type==='work'&&shortfall(e)>0)dates.add(e.date);
    if(running<=0)dates.clear();
  }
  return {balance:Math.max(0,running),advance:Math.max(0,-running),days:dates.size};
}
export function daysWorked(entries,today=new Date()) {
  const end=localDate(today),start=new Date(today);start.setDate(start.getDate()-6);
  return new Set(entries.filter(e=>e.type==='work'&&e.date>=localDate(start)&&e.date<=end).map(e=>e.date)).size;
}
export function validEntry(e) {
  return e && typeof e.id==='string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date)&&typeof e.createdAt==='string'&&Number.isFinite(Date.parse(e.createdAt))&&typeof e.employerId==='string'&&e.employerId.length>0&&
    (e.type==='work'?Number.isFinite(e.hours)&&e.hours>0&&e.hours<=24&&[e.promised,e.paid].every(n=>Number.isInteger(n)&&n>=0&&n<=10000000):e.type==='payment'&&Number.isInteger(e.amount)&&e.amount>=0&&e.amount<=10000000);
}
export function makeEntry(fields,type='work',now=new Date()) {
  const base={id:globalThis.crypto.randomUUID(),type,date:localDate(now),employerId:fields.employerId,createdAt:now.toISOString()};
  const e=type==='work'?{...base,hours:fields.hours,promised:fields.promised,paid:fields.paid}:{...base,amount:fields.amount??fields.paid};
  if(!validEntry(e))throw new Error('Invalid ledger entry');return e;
}
