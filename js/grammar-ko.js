// Korean grammar patterns that change what a word means in a lyric line:
//   같다 "to be the same", but 돌아올 것 같은데 is "it seems you'll come back"
//   모르다 "not to know",  but 늦었을지도 모르지만 is "it might be too late, but"
// A card shows a note when its word is part of one of these in its line.
//
// To add a pattern, add an entry to PATTERNS and an example to
// tests/grammar-ko.test.mjs. Avoid (?<=…) and (?<!…): older iPhones cannot
// read them, and the whole app would fail to load. Use `unless` instead.

// Every syllable with the given final consonant (its place in the Unicode order).
function endingIn(final) {
  let all = '';
  for (let code = 0xac00 + final; code <= 0xd7a3; code += 28) all += String.fromCharCode(code);
  return `[${all}]`;
}
const N = endingIn(4); // 간, 한, 온 …
const L = endingIn(8); // 갈, 할, 올 …
const SS = endingIn(20); // 갔, 했, 있 …
const X = '[가-힣]*'; // the rest of the word, whatever its ending
const END = '(?![가-힣])';
const THING = '(?:것|거|게|건|걸)[만도은]?';
// The 아/어 form. Before a space only the forms that are hardly ever nouns.
const A = '(?:[아어해돼져려켜겨쳐혀여춰워]|떠나)';
const QUESTION = /어디|어떻|어떡|뭐|뭘|무엇|무얼|누구|누굴|누가|언제|왜|어느|얼마/;

// Verbs often followed by 보다 "to try". 걸어 보고 싶어 is "want to try walking", not "miss".
// 해 is not in the second list: 사랑해 보고 싶어 is "I love you, I miss you".
const TRY = '들어|불러|느껴|믿어|걸어|웃어|잡아|입어|먹어';

/**
 * pattern    — as grammar books write it
 * meaning    — what it means in natural English
 * literally  — what the Korean says word for word, where that helps (flashcards only)
 * find       — the pattern in a line; words it is attached to are included automatically
 * unless     — no match if the text before it, up to the match itself, fits this
 */
const PATTERNS = [
  { pattern: '-(으)ㄹ 것 같다', meaning: 'it seems, I think (it will)', literally: 'it is like it will', find: `${L}\\s*${THING}\\s*같(?!이)${X}` },
  { pattern: '-(으)ㄴ/는 것 같다', meaning: 'it seems, I think', literally: 'it is like', find: `${N}\\s*${THING}\\s*같(?!이)${X}` },
  // 어디로 갈지도 모르고 really is "not even knowing where to go"
  { pattern: '-(으)ㄹ지도 모르다', meaning: 'might, may', literally: 'don’t even know whether', find: `${L}지도\\s*(?!모르고|모르면서|모른\\s*채)(?:모[르른를릅]|몰)${X}`, unless: QUESTION },
  { pattern: '보고 싶다', meaning: 'to miss (someone), to want to see', literally: 'to want to see', find: `보고\\s*싶${X}`, unless: new RegExp(`(?:[가-힣]|(?:${TRY})\\s+)$`) },
  { pattern: '-고 싶다', meaning: 'to want to', find: `고\\s*싶${X}`, unless: new RegExp(`^(?!.*(?:${TRY})\\s+보$)(?:.*[^가-힣])?보$`) },
  { pattern: '-(으)ㄹ 수밖에 없다', meaning: 'can’t help but, have no choice but to', literally: 'there is no way except to', find: `${L}\\s*수\\s*밖에\\s*없${X}` },
  { pattern: '-(으)ㄹ 수 있다', meaning: 'can, to be able to', literally: 'there is a way to', find: `${L}\\s*수[가는도만]?\\s*있${X}` },
  { pattern: '-(으)ㄹ 수 없다', meaning: 'cannot', literally: 'there is no way to', find: `(?!별)${L}\\s*수[가는도]?\\s*없${X}` },
  { pattern: '-지 마(라)', meaning: 'don’t (do it)', find: `지\\s*(?:마(?:요|세요|라|라고|라는)?|말(?:아${X}|고|자|라|라고|았${X}))${END}`, unless: /(아버|편|반|바|먼|까|이미|메시|강아)$/ },
  { pattern: '-지 않다', meaning: 'not', find: `지[를는도가]?\\s*않${X}` },
  { pattern: '-지 못하다', meaning: 'cannot, to be unable to', find: `지[를는도]?\\s*못[하해한할했합]${X}` },
  { pattern: '-아/어 버리다', meaning: 'to end up doing, to do completely', literally: 'to do and throw away', find: `(?:${A}\\s*|[가나라])버[리려렸린릴립]${X}`, unless: /(잃|(^|[^가-힣])(네|내|니|누))$/ },
  { pattern: '-아/어 주다', meaning: 'to do for someone', literally: 'to do and give', find: `${A}\\s*(?:[줘준줄줬]|주[는고면지던세네길기겠시자었오니])${X}`, unless: /(돌|영|단|언|용)$/ },
  { pattern: '-아/어 보다', meaning: 'to try (doing)', literally: 'to do and see', find: `(?:해|${TRY})(?:보고|\\s*(?:[봐볼본봤]|보[자면니려]))${X}|(?:${TRY})\\s+보고${X}` },
  { pattern: '-나/(으)ㄴ가 보다', meaning: 'I guess, it looks like', find: `(?:[${SS.slice(1, -1)}없]나|${N}가)\\s*봐요?${END}`, unless: /(^|[^가-힣])(누|언|무|어디|어)$/ },
  { pattern: '-(으)ㄹ까 봐', meaning: 'afraid that, in case', find: `${L}까\\s*봐${X}` },
  { pattern: '-(으)ㄹ 때', meaning: 'when', literally: 'at the time of', find: `${L}\\s*때(?!문)${X}` },
  { pattern: '-(으)ㄴ 적 있다', meaning: 'to have (done) before', literally: 'there is a time of', find: `${N}\\s*적[이도은]?\\s*있${X}` },
  { pattern: '-(으)ㄴ 적 없다', meaning: 'to have never (done)', literally: 'there is no time of', find: `${N}\\s*적[이도은]?\\s*없${X}` },
  { pattern: '-아/어야 하다', meaning: 'must, have to', find: `(?:[아어해가와봐라서져워려켜]|떠나|만나)야만?\\s*(?:하(?!루|나|늘|얀)|[해한할했합돼되된될됐됩])${X}` },
  { pattern: '-(으)면 안 되다', meaning: 'must not', literally: 'if you do, it won’t do', find: `면\\s*안\\s*[되돼된될됩]${X}`, unless: /아니$/ },
  { pattern: '-(으)면 좋겠다', meaning: 'I wish, I hope', literally: 'it would be good if', find: `면\\s*좋겠${X}` },
  { pattern: '-고 있다', meaning: 'to be doing (right now)', find: `고\\s*있${X}`, unless: /(창|최)$/ },
  { pattern: '-게 되다', meaning: 'to come to, to end up', find: `게\\s*[되된될돼됐됩]${X}` },
  { pattern: '-(으)ㄹ 줄 알았다', meaning: 'thought that (it would)', find: `${L}\\s*줄[은만]?\\s*알았${X}` },
  { pattern: '-(으)ㄹ 줄 몰랐다', meaning: 'never thought that (it would)', find: `${L}\\s*줄[은도]?\\s*몰랐${X}` },
  { pattern: '-(으)ㄹ 줄 모르다', meaning: 'not to know how to', find: `${L}\\s*줄[은도]?\\s*(?:모[르른를릅]|몰라)${X}` },
  { pattern: '-(으)ㄹ수록', meaning: 'the more …, the more', find: `${L}수록` },
].map((entry) => ({ ...entry, find: new RegExp(entry.find, 'g') }));

/**
 * The patterns a word is part of in its lyric line.
 * @param {{ line?: string, start?: number, end?: number }} word  a saved word: its line and where it sits there
 * @returns {{ pattern: string, meaning: string, literally?: string }[]}
 */
export function grammarIn({ line, start, end }) {
  if (!line) return [];
  return PATTERNS.filter(({ find, unless }) =>
    [...line.matchAll(find)].some((match) => {
      const before = line.slice(0, match.index);
      if (unless?.test(before)) return false;
      const from = before.length - /[가-힣]*$/.exec(before)[0].length; // the start of the word it is attached to
      return start < match.index + match[0].length && end > from;
    }),
  ).map(({ pattern, meaning, literally }) => ({ pattern, meaning, literally }));
}
