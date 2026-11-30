import {parseNumber} from './numbers.js';

// A Hindi recognition session can spell spoken English in Devanagari.
const englishSpellings = new Map(Object.entries({
  'व्हाट':'what', 'व्हाट्स':"what's", 'वाट':'what', 'इज':'is', 'इज़':'is', 'माय':'my', 'माई':'my',
  'द':'the', 'टोटल':'total', 'बैलेंस':'balance', 'बॅलन्स':'balance', 'बैलन्स':'balance',
  'हाउ':'how', 'मच':'much', 'डज':'does', 'डज़':'does', 'ओव':'owe', 'मी':'me',
  'आई':'i', 'वर्क्ड':'worked', 'फॉर':'for', 'आवर्स':'hours', 'ऑवर्स':'hours',
  'पेड':'paid', 'प्रॉमिस्ड':'promised', 'प्रोमाइज्ड':'promised', 'रिसीव्ड':'received',
  'पेमेंट':'payment', 'रुपीज':'rupees', 'एडवांस':'advance', 'एडवांस्ड':'advance',
  'वीक':'week', 'सेव':'save', 'वर्क':'work', 'टुडे':'today', 'योर':'your',
  'शो':'show', 'चेक':'check'
}));
export function englishSpellingsIn(text) {
  return text.normalize('NFC').replace(/[\p{Script=Devanagari}\p{M}]+/gu, word =>
    englishSpellings.get(word) ?? word);
}
const shortReplies = new Set(['haan','han','हाँ','हां','yes','जी','ji','no','नहीं','nahi','ok','okay']);
const hindiWords = new Set(('aaj kal kaam kam kiya kiye hai hain tha thi mera meri mujhe maine maalik ' +
  'bolun bolna bol rahi samajh chahiye shukriya mere mujhe aap main mein yeh woh kaise boliye bataiye kitna kitne kitni kya batao hisab hisaab baaki baki sabka ghante ghanta ghanton mila mile ' +
  'milne diye diya rupaye rupay yahan yahaan yaha kar karo ne ke ki ka aur nahi nahin sun raha namaste namaskar ' +
  'आज कल काम किया किए है हैं था थी थे मेरा मेरी मुझे मैंने कितना कितने कितनी क्या बताओ बताइए ' +
  'हिसाब बाकी सबका घंटे घंटा मिला मिले मिलने दिए दिये दिया रुपये रुपए यहाँ यहां कर करो ने के की का और बोल बोलिए बोलना चाहिए समझ रही रहे मेरे शुक्रिया नहीं नमस्ते नमस्कार').split(' '));
const englishWords = new Set(('what whats is my i am we are this that who why where total balance how much does owe owes me worked work hours hour ' +
  'promised received paid payment advance employer today yesterday week last days rupees check show ' +
  'hello hey thanks thank speak speaking understand listen listening test testing save can you hear tell please wages salary due remaining many did for from amount eight hundred').split(' '));

export function detectLanguage(text, previous = 'hi') {
  const words = englishSpellingsIn(text.toLowerCase()).match(/[\p{L}\p{M}]+/gu) || [];
  if (!words.length || shortReplies.has(words.join(' ')) || parseNumber(text) !== null) return previous;
  const hindi = words.some(w => hindiWords.has(w));
  const english = words.some(w => englishWords.has(w));
  if (hindi && english) return 'hi-Latn';
  if (english) return 'en';
  if (hindi) return words.some(w => /\p{Script=Devanagari}/u.test(w)) ? 'hi' : 'hi-Latn';
  // Short answers, amounts and employer names carry little language information.
  return previous;
}
