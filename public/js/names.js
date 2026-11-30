import {normalize} from './numbers.js';
const letters = Object.fromEntries('क:k ख:kh ग:g घ:gh ङ:n च:ch छ:chh ज:j झ:jh ञ:n ट:t ठ:th ड:d ढ:dh ण:n त:t थ:th द:d ध:dh न:n प:p फ:ph ब:b भ:bh म:m य:y र:r ल:l व:v श:sh ष:sh स:s ह:h ं:n अ:a आ:a इ:i ई:i उ:u ऊ:u ए:e ऐ:e ओ:o औ:o ा:a ि:i ी:i ु:u ू:u े:e ै:e ो:o ौ:o ृ:ri ्: ः:'.split(' ').map(x=>x.split(':')));
// English system voices pronounce Hindi more reliably when given Latin letters.
export function latinSpeechText(text) {
  return text.normalize('NFD').replace(/\u093c/g,'').replace(/[\u0900-\u0963]+/gu, word => {
    let result = '';
    const chars = [...word];
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i], next = chars[i+1];
      result += letters[ch] ?? ({'ँ':'n','ॅ':'e','ॉ':'o','ऍ':'e','ऑ':'o'}[ch] ?? ch);
      if (/[क-ह]/u.test(ch) && next && !/[ािीुूृॅेैॉोौ्]/u.test(next)) result += 'a';
    }
    return result;
  });
}
export function nameKey(name) {
  return normalize(name).split(' ').filter(t=>!['ji','जी','bhai','भाई','seth','सेठ'].includes(t)).join('')
    .split('').map(c=>letters[c]??c).join('').replace(/w/g,'v').replace(/[aeiou]/g,'').replace(/(.)\1+/g,'$1');
}
export function distance(a,b) {
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++) next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next;}return row[b.length];
}
export function matchName(name, existing) {
  const key=nameKey(name), choices=[...new Set(existing)];
  const exact=choices.find(n=>nameKey(n)===key); if(exact) return {kind:'exact',name:exact};
  const ranked=choices.map(n=>({name:n,d:distance(key,nameKey(n))})).sort((a,b)=>a.d-b.d);
  const best=ranked[0], limit=key.length>=7?2:1;
  if(best && best.d<=limit && best.d/Math.max(key.length,nameKey(best.name).length)<=.34 && ranked[1]?.d!==best.d) return {kind:'fuzzy',name:best.name};
  return {kind:'new',name:name.trim()};
}
// Rough phonetic rendering for Hindi TTS; stored/display names are unchanged.
export function spokenText(text){
  const known={sharma:'शर्मा',sarma:'सरमा',verma:'वर्मा',varma:'वर्मा',ji:'जी',bhai:'भाई',seth:'सेठ',malik:'मालिक',ram:'राम',ali:'अली',khan:'खान',singh:'सिंह'};
  const consonants={kh:'ख',gh:'घ',chh:'छ',ch:'च',jh:'झ',th:'थ',dh:'ध',ph:'फ',bh:'भ',sh:'श',k:'क',g:'ग',c:'क',j:'ज',t:'त',d:'द',n:'न',p:'प',f:'फ',b:'ब',m:'म',y:'य',r:'र',l:'ल',v:'व',w:'व',s:'स',h:'ह',z:'ज',q:'क',x:'क्स'};
  const vowels={aa:['आ','ा'],ee:['ई','ी'],ii:['ई','ी'],oo:['ऊ','ू'],uu:['ऊ','ू'],ai:['ऐ','ै'],au:['औ','ौ'],a:['अ',''],i:['इ','ि'],u:['उ','ु'],e:['ए','े'],o:['ओ','ो']};
  return text.replace(/[a-z]+/gi,word=>{
    const w=word.toLowerCase();if(known[w])return known[w];let out='',i=0;
    const match=table=>Object.keys(table).find(k=>w.startsWith(k,i));
    while(i<w.length){const vowel=match(vowels);if(vowel){out+=vowels[vowel][0];i+=vowel.length;continue;}const consonant=match(consonants);if(!consonant){i++;continue;}out+=consonants[consonant];i+=consonant.length;const next=match(vowels);if(next){out+=vowels[next][1];i+=next.length;}else if(i<w.length)out+='्';}return out;
  });
}
