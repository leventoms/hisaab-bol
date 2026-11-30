import {test} from 'node:test';import assert from 'node:assert/strict';import {nameKey,matchName,spokenText} from '../public/js/names.js';
test('cross-script exact name',()=>assert.equal(nameKey('शर्मा जी'),nameKey('Sharma ji')));
test('fuzzy Sarma',()=>assert.equal(matchName('Sarma',['Sharma']).kind,'fuzzy'));
test('Verma is new',()=>assert.equal(matchName('Verma',['Sharma']).kind,'new'));
test('display spelling preserved',()=>assert.equal(matchName('Sharma ji',['शर्मा जी']).name,'शर्मा जी'));
test('spoken names use Devanagari without changing stored spelling',()=>{assert.equal(spokenText('Sharma ji का 500 बाकी है।'),'शर्मा जी का 500 बाकी है।');assert.equal(spokenText('Verma ji'),'वर्मा जी');assert.doesNotMatch(spokenText('Rakesh Kumar'),/[a-z]/i);});
