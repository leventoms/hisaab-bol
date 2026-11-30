import {test} from 'node:test';
import assert from 'node:assert/strict';
import {detectLanguage} from '../public/js/language.js';
import {parse} from '../public/js/parser.js';

test('a conversation can switch languages in either script without changing a setting', () => {
  let current = 'hi';
  for (const [turn,expected] of [
    ['सबका हिसाब','hi'], ['What is my total balance?', 'en'], ['शर्मा जी','en'],
    ['eight hundred','en'], ['व्हाट इस माय टोटल बैलेंस','en'],
    ['शर्मा जी के यहाँ कितना बैलेंस है','hi-Latn'], ['हाँ','hi-Latn'],
    ['Sharma ji ke yahan kitna balance hai','hi-Latn'], ['450','hi-Latn'],
    ['मुझे बताइए कितना बाकी है','hi'], ['How much does Sharma ji owe me?', 'en'],
  ]) {
    current = detectLanguage(turn,current);
    assert.equal(current,expected,turn);
  }
});

test('English detection carries the named employer and amounts into the ledger parser', () => {
  for (const text of ['How much does Sharma ji owe me?', "What is Sharma ji’s balance?", 'Check my balance with Sharma ji']) {
    assert.equal(parse(text).intent,'query_balance',text);
    assert.equal(parse(text).fields.employer,'Sharma ji',text);
  }
  assert.deepEqual(parse('I worked 8 hours for Sharma ji, was promised 650 rupees and received 400 rupees').fields,
    {employer:'Sharma ji',hours:8,promised:650,paid:400});
  assert.deepEqual(parse('Sharma ji paid me 400').fields,{employer:'Sharma ji',paid:400});
});
