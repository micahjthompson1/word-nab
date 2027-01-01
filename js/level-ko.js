// How hard a Korean song's lyrics are to study: Beginner (1), Intermediate (2)
// or Advanced (3). The words set the level; speed and repetition only settle a
// song close to a cut-off, and frequent harder grammar raises it by one.
// Pure functions with no browser APIs (see text.js).
//
// edition.js imports this file, so it must not import edition.js, even through
// another module.

import { grammarLevels } from './grammar-ko.js';
import { korean } from './lang-ko.js';
import { cleanLines, wordsInLine } from './text.js';

/** The lowest score of each level. Provisional until they are set to match songs the owner has rated. */
export const CUTOFFS = { intermediate: 0.35, advanced: 0.75 };

const MIN_LINES = 6; // different Korean lines
const MIN_WORDS = 20; // different words
const NUDGE = 0.05;
const FAST = 200; // Hangul syllables a minute
const SLOW = 110;
const KOREAN_SHARE = 0.8; // of all lines, for the speed to mean anything
const REPETITIVE = 0.4; // share of Korean lines that repeat an earlier one
const GRAMMAR_SHARE = 0.25; // of different Korean lines, for grammar to raise the level

const HANGUL = /[가-힣]+/g;
const SUNG = '아오우워어예에야라나음흠허하후이으';
// 아아, 오오: a sung syllable repeated is no word, though the word list or the parser may read one.
const REPEATED_SOUND = new RegExp(`^([${SUNG}])\\1+$`);
// Where no word is found: any syllable repeated, or nothing but sung sounds (워어, 뚜루루).
const AD_LIB = new RegExp(`^(?:([가-힣])\\1+|[${SUNG}랄루뚜두비따빠]+)$`);

/**
 * Every different word of the lines, with its level.
 * @returns {Map<string, 1|2|3>}
 */
function levelsOfWords(lines, dictionary) {
  const levels = new Map();
  for (const line of lines) {
    for (const [word] of line.matchAll(HANGUL)) {
      // 텐데, 을: grammar standing on its own is not vocabulary.
      if (korean.nothing.has(word) || REPEATED_SOUND.test(word)) continue;
      const hits = wordsInLine(word, dictionary.has, korean);
      for (const { key } of hits) levels.set(key, dictionary.level(key) ?? 3);
      // An unknown word is a hard one. Its first two syllables stand for it,
      // so that 윤슬이 and 윤슬을 are one word.
      if (!hits.length && !AD_LIB.test(word)) levels.set(`?${word.slice(0, 2)}`, 3);
    }
  }
  return levels;
}

/** 'fast', 'slow' or null: neither, or it cannot be told. */
function speed(koreanLines, lineCount, durationMs) {
  if (!durationMs || koreanLines.length < KOREAN_SHARE * lineCount) return null;
  const syllables = koreanLines.join('').match(HANGUL).join('').length;
  const perMinute = syllables / (durationMs / 60000);
  return perMinute > FAST ? 'fast' : perMinute < SLOW ? 'slow' : null;
}

/**
 * @param {{ text: string, durationMs?: number }} song  its lyrics, and its length where known
 * @param {{ has(key: string): boolean, level(key: string): 1|2|3|null }} dictionary  the Korean word list
 * @param {typeof CUTOFFS} [cutoffs]
 * @returns {{ level: 1|2|3|null, score: number|null, reason: string }}  level and score are null with too little Korean
 */
export function rateSong({ text, durationMs }, dictionary, cutoffs = CUTOFFS) {
  const lines = cleanLines(text);
  const koreanLines = lines.filter((line) => line.match(HANGUL));
  const different = [...new Set(koreanLines)];
  const words = levelsOfWords(different, dictionary);
  if (different.length < MIN_LINES || words.size < MIN_WORDS) {
    return { level: null, score: null, reason: 'Not enough Korean to rate' };
  }

  const count = [0, 0, 0, 0]; // words at each level
  for (const level of words.values()) count[level]++;
  const vocabulary = (count[2] + 2 * count[3]) / words.size;

  const pace = speed(koreanLines, lines.length, durationMs);
  const repetitive = koreanLines.length - different.length >= REPETITIVE * koreanLines.length;
  const nudge = (pace === 'fast' ? NUDGE : pace === 'slow' ? -NUDGE : 0) - (repetitive ? NUDGE : 0);
  const score = vocabulary + Math.max(-NUDGE, Math.min(NUDGE, nudge));

  let level = score >= cutoffs.advanced ? 3 : score >= cutoffs.intermediate ? 2 : 1;
  const harder = different.filter((line) => grammarLevels(line).some((found) => found.level > level));
  const raised = level < 3 && harder.length >= GRAMMAR_SHARE * different.length;
  if (raised) level++;

  const reason = [
    `${Math.round((100 * count[1]) / words.size)}% beginner words`,
    raised && 'some harder grammar',
    pace,
    repetitive && 'repetitive',
  ].filter(Boolean).join(' · ');
  return { level, score, reason };
}
