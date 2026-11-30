import {localDate} from './ledger.js';
export function seed(today=new Date()) {
  const employerId="demo-sharma";
  const entries = [[8,650,400],[8,600,400],[9,700,400],[8,650,400],[8,600,400]].map(([hours,promised,paid],i)=>{
    const date=new Date(today);date.setDate(date.getDate()-5+i);date.setHours(18,0,0,0);
    return {id:`demo-${localDate(date)}`,type:'work',date:localDate(date),employerId,hours,promised,paid,createdAt:date.toISOString()};
  });
  return {employers:[{id:employerId,name:"शर्मा जी",site:"Gomti Nagar",dailyRate:650,aliases:[],createdAt:entries[0].createdAt,archived:false}],entries};
}
