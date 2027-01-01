// The list of common words, loaded once from a static JSON file.
// (The old app kept this in a MySQL table and queried it per song.)

import { EDITION } from './edition.js';
import { chooseReading } from './readings.js';

const POS_LABELS = {
  noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb', prep: 'preposition',
  conj: 'conjunction', pron: 'pronoun', det: 'determiner', num: 'number', interj: 'interjection',
};

const loading = new Map(); // word-list file → Promise of its dictionary

/**
 * @param {string} native  the language the meanings are in (one of EDITION.natives)
 * @returns {Promise<{ size: number, hasLevels: boolean, has(key: string): boolean, get(key: string, use?: { line: string, start: number }): WordInfo|null, level(key: string): 1|2|3|null }>}
 *   hasLevels — false for a list without learner levels, such as a Korean one cached before it had them
 *   get — with `use`, the meaning is the one the word has in that lyric line
 *   level — how hard the word is for a learner, 1 to 3; null for an unknown word, or where the list has no levels
 *
 * @typedef {{ rank: number, meaning: string, note: string, also: string, spelling: string|null, readings: Reading[] }} WordInfo
 *   rank     — 1 is the most common word in the language
 *   meaning  — meaning of the reading the line uses, or of the most likely one
 *   note     — grammar hint, e.g. "verb · from être · present"
 *   also     — a second reading when there is one, e.g. "to follow (suivre)"
 *   spelling — how to write the word when it takes a capital ("Monday", "I"), otherwise null
 *   readings — the raw readings, that same one first, for sorting words by what they do
 *
 * @typedef {{ lemma: string, pos: string, form: string|null }} Reading
 */
export function loadDictionary(native = EDITION.natives[0]) {
  const file = EDITION.wordList(native);
  if (loading.has(file)) return loading.get(file);
  const request = fetch(new URL(`../${file}`, import.meta.url))
    .then((response) => {
      if (!response.ok) throw new Error(`Word list failed to load (${response.status})`);
      return response.json();
    })
    .then(({ words, levels }) => ({
      size: Object.keys(words).length,
      hasLevels: Boolean(levels),
      has: (key) => Object.hasOwn(words, key),
      get: (key, use) => (Object.hasOwn(words, key) ? describe(key, words[key], use) : null),
      level: (key) => (levels && Object.hasOwn(words, key) ? Number(levels[words[key][0] - 1]) || null : null),
    }))
    .catch((error) => {
      loading.delete(file); // allow a retry
      throw error;
    });
  loading.set(file, request);
  return request;
}

const toReading = ([lemma, pos, , form]) => ({ lemma, pos, form: form ?? null });

export function describe(key, [rank, ...senses], use) {
  const chosen = use ? chooseReading(EDITION.learn, senses.map(toReading), use.line, use.start) : 0;
  const [main, second] = [senses[chosen], ...senses.filter((_, i) => i !== chosen)];
  const [lemma, pos, meaning, form] = main;
  // Keys are lower case and spelled without the œ ligature ("coeur",
  // "monday"); dictionary words keep both ("cœur", "Monday").
  const isOwnLemma = (word) => word.toLowerCase().replaceAll('œ', 'oe') === key;
  const note = [POS_LABELS[pos], !isOwnLemma(lemma) && `from ${lemma}`, form].filter(Boolean).join(' · ');
  const also = second ? `${second[2]} (${isOwnLemma(second[0]) ? POS_LABELS[second[1]] : second[0]})` : '';
  const spelling = lemma !== key && lemma.toLowerCase() === key ? lemma : null;
  const readings = [main, second].filter(Boolean).map(toReading);
  return { rank, meaning, note, also, spelling, readings };
}
