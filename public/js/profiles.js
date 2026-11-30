import { nameKey, matchName } from './names.js';
import { normalize } from './numbers.js';

export function profileFields({name,site='',dailyRate=null}) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100)
    throw new Error('INVALID_PROFILE');
  if (typeof site !== 'string' || site.trim().length > 100 ||
      (dailyRate !== null && (!Number.isSafeInteger(dailyRate) || dailyRate < 0 || dailyRate > 10000000)))
    throw new Error('INVALID_PROFILE');
  return {name:name.trim(), site:site.trim(), dailyRate};
}

export function newProfile(fields, createdAt=new Date().toISOString()) {
  return {id:crypto.randomUUID(), ...profileFields(fields), aliases:[], createdAt, archived:false};
}

export function resolveProfile(heard, profiles) {
  const active = profiles.filter(profile => !profile.archived);
  const spellings = profile => [profile.name, ...profile.aliases];
  const exact = active.filter(profile => spellings(profile).some(name => nameKey(name) === nameKey(heard)));
  if (exact.length) return {kind:exact.length === 1 ? 'exact' : 'choose', candidates:exact};
  const close = active.filter(profile => spellings(profile).some(name => matchName(heard,[name]).kind === 'fuzzy'));
  if (close.length) return {kind:close.length === 1 ? 'fuzzy' : 'choose', candidates:close};
  return {kind:'new',candidates:[]};
}

const ordinals = [
  ['पहले','पहला','pehle','pehla','first'], ['दूसरे','दूसरा','dusre','doosre','second'],
  ['तीसरे','तीसरा','teesre','third'], ['चौथे','chauthe','fourth']
];
export function optionLabel(profile, candidates) {
  const index=candidates.findIndex(p=>p.id===profile.id);
  const ordinal=ordinals[index]?.[0] ?? String(index+1);
  if (!profile.site) return ordinal+' वाले';
  if (candidates.filter(p=>p.site && nameKey(p.site)===nameKey(profile.site)).length>1)
    return profile.site+' · '+ordinal+' वाले';
  return profile.site;
}
export function pickSpokenOption(text,candidates) {
  const answer=normalize(text).replace(/ (वाले|वाला|wale|wala)$/u,'').trim();
  const sites=candidates.filter(p=>p.site && nameKey(p.site)===nameKey(answer));
  if(sites.length===1)return sites[0];
  const index=candidates.findIndex((p,i)=>answer===String(i+1)||ordinals[i]?.includes(answer)||normalize(optionLabel(p,candidates))===normalize(text));
  return candidates[index];
}
export function displayProfile(profile,profiles) {
  const peers=profiles.filter(p=>nameKey(p.name)===nameKey(profile.name));
  return peers.length>1 ? profile.name+' · '+optionLabel(profile,peers) : profile.name;
}
