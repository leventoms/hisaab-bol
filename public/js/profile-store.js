import { nameKey } from './names.js';
import { newProfile, profileFields } from './profiles.js';
import { validEntry } from './ledger.js';

export const STORAGE_KEY='hisaabbol.v2';
const legacyKey='hisaabbol.v1';

function migrate(rows) {
  if (!Array.isArray(rows)) throw new Error('Invalid legacy data');
  const profiles=new Map();
  const entries=rows.map(({employer,...entry})=>{
    if(typeof employer!=='string')throw new Error('Missing employer');
    const key=nameKey(employer);
    let profile=profiles.get(key);
    if(!profile){profile=newProfile({name:employer},entry.createdAt);profiles.set(key,profile);}
    if(profile.name!==employer && !profile.aliases.includes(employer))profile.aliases.push(employer);
    return {...entry,employerId:profile.id};
  });
  return {employers:[...profiles.values()],entries};
}

function checked(data) {
  if(!Array.isArray(data?.employers)||!Array.isArray(data.entries))throw new Error('Invalid ledger');
  const ids=new Set();
  for(const p of data.employers){
    profileFields(p);
    if(typeof p.id!=='string'||!p.id||ids.has(p.id)||typeof p.archived!=='boolean'||
       !Array.isArray(p.aliases)||!p.aliases.every(a=>typeof a==='string')) throw new Error('Invalid profile');
    ids.add(p.id);
  }
  if(!data.entries.every(e=>validEntry(e)&&ids.has(e.employerId)))throw new Error('Invalid entry');
  return data;
}

export function createStore(getStorage,seed) {
  let data,storage,warning=false;
  function persist() {
    if(!storage)return;
    try {storage.setItem(STORAGE_KEY,JSON.stringify(data));}
    catch {warning=true;storage=null;}
  }
  try {
    storage=getStorage();
    const current=storage.getItem(STORAGE_KEY);
    if(current===null){
      const previous=storage.getItem(legacyKey);
      data=checked(previous===null ? seed() : migrate(JSON.parse(previous)));
      persist();
    } else data=checked(JSON.parse(current));
  } catch {
    // Never overwrite unreadable existing data with a demo ledger.
    storage=null;warning=true;data=seed();
  }
  function active(id) {
    const profile=data.employers.find(p=>p.id===id&&!p.archived);
    if(!profile)throw new Error('Inactive employer');
    return profile;
  }
  return {
    get entries(){return data.entries.slice();},
    get profiles(){return data.employers.slice();},
    get active(){return data.employers.filter(p=>!p.archived);},
    get warning(){return warning;},
    add(entry){active(entry.employerId);if(!validEntry(entry))throw new Error('Invalid entry');data.entries.push(entry);persist();},
    create(fields){const p=newProfile(fields);data.employers.push(p);persist();return p;},
    edit(id,fields){const p=active(id),next=profileFields({...p,...fields});if(next.name!==p.name)p.aliases=[...new Set([...p.aliases,p.name])];Object.assign(p,next);persist();},
    alias(id,name){const p=active(id);if(name!==p.name&&!p.aliases.includes(name)){p.aliases.push(name);persist();}},
    archive(id){active(id).archived=true;persist();},
    merge(from,to){
      if(from===to)throw new Error('Choose another profile');
      const source=active(from),target=active(to);
      target.aliases=[...new Set([...target.aliases,source.name,...source.aliases])].filter(n=>n!==target.name);
      data.entries=data.entries.map(e=>e.employerId===from?{...e,employerId:to}:e);
      source.archived=true;persist();
    },
    reset(){data=seed();persist();}
  };
}
