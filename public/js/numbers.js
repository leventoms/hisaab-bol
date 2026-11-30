// Canonical spellings, indexed by value. Aliases below cover common ASR forms.
export const roman = `shunya ek do teen chaar paanch chhe saat aath nau das gyarah barah terah chaudah pandrah solah satrah atharah unnis bees ikkis bais teis chaubis pachis chhabbis sattais atthais untis tees ikattis battis teintis chauntis paintis chhattis saintis adtis untalis chalis iktalis bayalis taintalis chawalis paintalis chhiyalis saintalis adtalis unchas pachas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath saath iksath basath tirsath chaunsath painsath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar satahattar athahattar unasi assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi atthasi navasi nabbe ikyanve banve tiranve chauranve pachanve chhiyanve sattanve atthanve ninyanve sau`.split(' ');
export const devanagari = `शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे सौ`.split(' ');
export function normalize(text) {
  return String(text).normalize('NFD').replace(/\u093c/g, '').replace(/ँ/g, 'ं')
    .replace(/[०-९]/g, x => String(x.charCodeAt(0) - 0x966)).toLowerCase()
    .replace(/(\d),(?=\d{3}(?:\D|$))/g, '$1').replace(/-(?!\d)/g,' ').replace(/[^\p{L}\p{M}\d.\s-]/gu, ' ')
    .replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();
}
const values = new Map();
for (let i = 0; i <= 100; i++) for (const word of [roman[i], devanagari[i]]) values.set(normalize(word), i);
const aliases = {zero:0, sunya:0, char:4, panch:5, che:6, chhah:6, chha:6, 'छः':6, aat:8, gyaarah:11, pandra:15, 'पन्द्रह':15, unnees:19, bis:20, ikkees:21, baais:22, chaubees:24, pachchis:25, pachchees:25, chabbis:26, attees:28, untees:29, tis:30, ikatis:31, taintis:33, adtees:38, chālīs:40, chaalis:40, pachaas:50, pachash:50, saath:60, sath:60, ikasath:61, sao:100};
for (const [k,v] of Object.entries(aliases)) values.set(normalize(k),v);
const smallEnglish='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const englishTens='twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
smallEnglish.forEach((word,n)=>values.set(word,n));
englishTens.forEach((word,i)=>values.set(word,(i+2)*10));
function numberTokens(input){
  const text=normalize(input).replace(/\b(hundred|thousand) and (?=\w)/g,'$1 ');
  const tokens=text.split(' '),out=[];
  for(let i=0;i<tokens.length;i++){
    const unit=smallEnglish.indexOf(tokens[i+1]);
    if(englishTens.includes(tokens[i])&&unit>=1&&unit<=9){
      out.push(String(values.get(tokens[i])+unit));i++;
    }else out.push(tokens[i]);
  }
  return out;
}
const scales = new Map(['sau सौ sao:100','hazaar hajar hazar हजार:1000','lakh laakh लाख:100000','hundred:100','thousand:1000'].flatMap(x => {const [w,n]=x.split(':');return w.split(' ').map(k=>[normalize(k),+n]);}));
const fraction = new Map([['dedh',1.5],['डेढ़',1.5],['dhai',2.5],['ढाई',2.5]].map(([k,v])=>[normalize(k),v]));
const offsets = new Map([['sava',.25],['sawa',.25],['सवा',.25],['paune',-.25],['पौने',-.25],['saadhe',.5],['saade',.5],['sadhe',.5],['साढ़े',.5]].map(([k,v])=>[normalize(k),v]));
const atom = t => /^-?\d+(?:\.\d+)?$/.test(t) ? +t : fraction.get(t) ?? values.get(t);
const numeric = t => atom(t) !== undefined || scales.has(t) || offsets.has(t);
export function parseNumber(input) {
  const tokens=numberTokens(input); if (!tokens.length || tokens.some(t=>!numeric(t))) return null;
  let total=0, group=0, current=null, offset=null, previousScale=Infinity;
  for (const t of tokens) {
    if (offsets.has(t)) { if(current!==null || offset!==null) return null; offset=offsets.get(t); continue; }
    if(scales.has(t)) {
      const scale=scales.get(t); if(scale>=previousScale) return null;
      const n=(current??1)+(offset??0); group+=n*scale; current=null;offset=null;previousScale=scale;
      if(scale>=1000) {total+=group;group=0;}
    } else { if(current!==null) return null;current=atom(t); if(offset!==null){current+=offset;offset=null;} }
  }
  if(offset!==null) return null;
  return total+group+(current??0);
}
export function replaceNumbers(input) {
  const tokens=numberTokens(input), result=[];
  for(let i=0;i<tokens.length;) {
    if(tokens[i]==='saath'&&tokens[i-1]==='ke'){result.push(tokens[i++]);continue;}
    if(!numeric(tokens[i])) {result.push(tokens[i++]);continue;}
    let j=i;while(j<tokens.length && numeric(tokens[j]))j++;
    const phrase=tokens.slice(i,j).join(' '), n=parseNumber(phrase);
    // Invalid adjacent numbers are deliberately not interpreted as a field.
    result.push(n===null?'अस्पष्टसंख्या':String(n)); i=j;
  }
  return result.join(' ');
}

