import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roman,devanagari,parseNumber,replaceNumbers} from '../public/js/numbers.js';
test('all 0–100 values in both scripts',()=>{assert.equal(roman.length,101);assert.equal(devanagari.length,101);for(let n=0;n<=100;n++){assert.equal(parseNumber(roman[n]),n,roman[n]);assert.equal(parseNumber(devanagari[n]),n,devanagari[n]);}});
for(const [s,n] of Object.entries({'paanch sau pachas':550,'dedh sau':150,'dhai sau':250,'sava sau':125,'saadhe teen sau':350,'do hazaar paanch sau':2500,'ek hazaar do sau':1200,'पाँच सौ पचास':550,'डेढ़ सौ':150,'१४५०':1450,'1,450':1450,'5 sau':500,'2 hazaar':2000,'dedh hazaar':1500,'saade chaar':4.5,'paune paanch':4.75,'6 50':null}))test(s,()=>assert.equal(parseNumber(s),n));
test('invalid adjacent figures cannot become a paid amount',()=>assert.equal(replaceNumbers('6 50 diye'),'अस्पष्टसंख्या diye'));
