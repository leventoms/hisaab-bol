import {devanagari, roman} from './numbers.js';

function numberWords(digits, latin) {
  const words = latin ? roman : devanagari;
  const scales = latin
    ? [[10000000,'crore'],[100000,'lakh'],[1000,'hazaar'],[100,'sau']]
    : [[10000000,'करोड़'],[100000,'लाख'],[1000,'हज़ार'],[100,'सौ']];
  function integer(n) {
    if (n < 100) return words[n];
    const [scale, label] = scales.find(([value]) => n >= value);
    const rest = n % scale;
    return integer(Math.floor(n / scale)) + ' ' + label + (rest ? ' ' + integer(rest) : '');
  }
  const [whole, fraction] = digits.split('.');
  if (!Number.isSafeInteger(Number(whole))) return digits;
  const decimal = fraction ? (latin ? ' dashamlav ' : ' दशमलव ') +
    [...fraction].map(d => words[Number(d)]).join(' ') : '';
  return integer(Number(whole)) + decimal;
}

export function spokenNumbers(text, language) {
  return text.replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966))
    .replace(/(₹\s*)?(-?)(\d+(?:,\d{2,3})*(?:\.\d+)?)/g, (_, currency, sign, digits) => {
      digits = digits.replaceAll(',', '');
      if (language === 'en') return sign + digits + (currency ? ' rupees' : '');
      const latin = language === 'hi-Latn';
      return (sign ? (latin ? 'minus ' : 'माइनस ') : '') +
        numberWords(digits, latin) + (currency ? (latin ? ' rupaye' : ' रुपये') : '');
    });
}

export function replyVoices(voices) {
  const rank = v => /^hi[-_]IN$/i.test(v.lang) ? 0 : /^hi/i.test(v.lang) ? 1 :
    /^en[-_]IN$/i.test(v.lang) ? 2 : 3;
  return voices.filter(v => /^(hi|en)(?:[-_]|$)/i.test(v.lang)).sort((a,b) =>
    rank(a) - rank(b) || Number(Boolean(b.localService)) - Number(Boolean(a.localService)) ||
    Number(Boolean(b.default)) - Number(Boolean(a.default)));
}
