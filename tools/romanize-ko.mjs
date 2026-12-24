// Where krdict has no English word for something it spells the Korean one in
// Latin letters ("sipda" for 싶다). That is no meaning, so it is recognised
// here and left out. Rough on purpose: only the consonants are compared, with
// look-alike ones treated as the same.

const FIRST = 'g k n d t r m b p s s  j j c k t p h'.split(' ');
const FINAL = [' ', ...'g g g n n n d l l l l l l l l m b b s s n j c k t p h'.split(' ')];

const skeleton = (latin) =>
  latin
    .toLowerCase()
    .replace(/ng/g, 'n')
    .replace(/ch/g, 'j')
    .replace(/[^a-z]/g, '')
    .replace(/[aeiouwyh]/g, '')
    .replace(/[kc]/g, 'g').replace(/t/g, 'd').replace(/p/g, 'b').replace(/l/g, 'r').replace(/s/g, 'd').replace(/j/g, 'd')
    .replace(/(.)\1+/g, '$1');

const SHORT = new Set(['su', 'uri', 'ga', 'i', 'o', 'a', 'ya', 'yo', 'na', 'nan', 'mal', 'gil', 'ma', 'ja']);

export function isRomanized(text, word) {
  if (/\s/.test(text.trim())) return false;
  let latin = '';
  for (const char of word) {
    const code = char.charCodeAt(0) - 0xac00;
    latin += `${FIRST[Math.floor(code / 588)] ?? ''}a${(FINAL[code % 28] ?? '').trim()}`;
  }
  const own = skeleton(latin);
  if (own === '' ? !SHORT.has(text) : skeleton(text) !== own) return false;
  // The same consonants could be chance ("boat"); Korean vowels are not.
  return SHORT.has(text) || /eo|eu|ae|ui|oe/.test(text) || (word.endsWith('다') && text.endsWith('da'));
}
