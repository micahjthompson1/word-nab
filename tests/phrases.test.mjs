import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cardFace, checkAnswer, gapSegments } from '../js/deck.js';
import { french } from '../js/lang-fr.js';
import { absorbedBy, catalogueLines, compileCatalogue, findPhrases, phraseAround, phraseKey, phraseText } from '../js/phrases.js';
import { PHRASES as SPANISH_PHRASES } from '../js/phrases-es.js';
import { PHRASES } from '../js/phrases-fr.js';
import { spanish } from '../js/lang-es.js';
import { extractWords } from '../js/text.js';
import { FUNCTIONS } from '../js/functions-fr.js';

const catalogue = compileCatalogue(PHRASES, french);
const found = (lyrics) => findPhrases(lyrics, catalogue, french);

test('every built-in phrase is well formed and unique', () => {
  const ids = new Set(FUNCTIONS.map((f) => f.id));
  const keys = new Set();
  for (const entry of PHRASES) {
    assert.ok(entry.phrase && entry.meaning, entry.phrase);
    assert.ok(entry.lists.length && entry.lists.every((id) => ids.has(id)), entry.phrase);
    const key = phraseKey(entry.phrase, french);
    assert.ok(!keys.has(key), `listed twice: ${entry.phrase}`);
    keys.add(key);
  }
});

test('phrases match whatever the spelling, spacing and elision', () => {
  const [hit] = found("Oh TU M'MANQUES tellement");
  assert.equal(hit.key, phraseKey('tu me manques', french));
  assert.equal(hit.line.slice(hit.start, hit.end), "TU M'MANQUES");
  assert.equal(found('Tu me manques').length, 1);
  assert.equal(found('Dis moi la vérité')[0]?.key, phraseKey('dis-moi', french));
  assert.equal(found('Non, je ne regrette rien')[0]?.key, phraseKey('je ne regrette rien', french));
  assert.equal(found("J'regrette rien")[0]?.key, phraseKey('je ne regrette rien', french));
  assert.equal(found('Je regrette Rien').length, 1);
});

test('only whole words match, and the longer of two overlapping phrases wins', () => {
  assert.deepEqual(found('Ça vaut le coup'), []);
  const keys = found('Comment ça va ?').map((hit) => hit.key);
  assert.deepEqual(keys, [phraseKey('comment ça va', french)]);
});

test('a phrase is kept once per song, with the first line it is in', () => {
  const hits = found('Je t’aime\nmoi je t’aime aussi');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].line, 'Je t’aime');
  assert.equal(hits[0].count, 2);
});

test('hand-picked text is tidied and keyed like the built-in list', () => {
  const line = '« Ne me quitte pas ! »';
  assert.equal(phraseText(line, 0, line.length), 'ne me quitte pas');
  assert.equal(phraseKey('Ne me quitte pas !', french), phraseKey('ne me quitte pas', french));
  assert.notEqual(phraseKey('je', french), 'je'); // never mixed up with a word
});

test('phrase flashcards blank the whole phrase and accept typing without hyphens', () => {
  const phrase = { kind: 'phrase', key: 'p:dis moi', word: 'dis-moi', line: 'Dis-moi pourquoi', start: 0, end: 7 };
  assert.deepEqual(gapSegments(phrase, french), [
    { text: 'Dis-moi', gap: true },
    { text: ' pourquoi', gap: false },
  ]);
  assert.equal(cardFace(phrase, null, 'gap', french), 'gap');
  assert.equal(cardFace({ ...phrase, line: 'Dis-moi', end: 7 }, null, 'gap', french), 'word');
  assert.equal(checkAnswer('dis moi', 'dis-moi', french), 'right');
  assert.equal(checkAnswer('Tu me manques !', 'tu me manques', french), 'right');
  assert.equal(checkAnswer('je taime', "je t'aime", french), 'wrong');
});

test('hand-picked phrases are written as lines for the built-in list', () => {
  const lines = catalogueLines(
    [
      { key: phraseKey("je t'aime", french), word: "je t'aime", meaning: 'I love you', functions: ['expressive'] },
      { key: phraseKey("l'amour est mort", french), word: "l'amour est mort", meaning: "love's dead", functions: ['expressive', 'describe'] },
      { key: phraseKey('sous le ciel', french), word: 'sous le ciel', meaning: 'under the sky', functions: [] },
      { key: phraseKey('dans la rue', french), word: 'dans la rue', meaning: '', functions: ['describe'] },
      { key: phraseKey('dans la rue', french), word: 'dans la rue', meaning: 'in the street', functions: ['describe'] },
    ],
    { byKey: new Map([[phraseKey("je t'aime", french), {}]]) },
  );
  assert.deepEqual(lines, [
    `  { phrase: "l'amour est mort", meaning: "love's dead", lists: ['expressive', 'describe'] },`,
    `  { phrase: 'sous le ciel', meaning: 'under the sky', lists: [] }, // TODO: add a list`,
    `  { phrase: 'dans la rue', meaning: '', lists: ['describe'] }, // TODO: add a meaning`,
  ]);
});

// A saved word: the `nth` use of `text` in the line.
function savedWord(line, text, nth = 1) {
  let start = -1;
  for (let i = 0; i < nth; i++) start = line.indexOf(text, start + 1);
  return { key: text, word: text, line, start, end: start + text.length };
}
const around = (...args) => phraseAround(savedWord(...args), catalogue, french);

test('a word inside a built-in phrase is given that phrase, as sung, with its meaning', () => {
  const line = "J'ai beau trimer, sans toi, ma vie n'est qu'un décor qui brille";
  assert.deepEqual(around(line, 'beau'), { text: "j'ai beau", meaning: 'no matter how much, however hard' });
});

test('a word outside the phrase in its line is left alone', () => {
  assert.equal(around("J'ai beau trimer", 'trimer'), null);
  assert.equal(around('Un beau garçon', 'beau'), null);
  assert.equal(around("Tu as beau dire, il est beau", 'beau', 2), null);
});

test('a later use of the same phrase in a line counts too', () => {
  assert.equal(around("Je t'aime, oui je t'aime", 'aime', 2)?.meaning, 'I love you');
});

test('of two phrases around a word, the longer is given', () => {
  assert.equal(around('Comment ça va ?', 'va')?.text, 'comment ça va');
});

test('a saved phrase has no phrase around it', () => {
  assert.equal(phraseAround({ ...savedWord("Je t'aime", "Je t'aime"), kind: 'phrase' }, catalogue, french), null);
});

test('"avoir beau" is found whoever it is about', () => {
  const key = phraseKey("j'ai beau", french);
  for (const line of [
    "J'ai beau crier", 'Tu as beau partir', "T'as beau dire", 'Il a beau pleurer', 'On a beau faire', 'Nous avons beau rire',
    'Vous avez beau chanter', 'Elles ont beau courir', 'Les gens ont beau parler', "J'avais beau chercher", "J'ai eu beau essayer",
  ]) {
    assert.equal(found(line)[0]?.key, key, line);
  }
  assert.deepEqual(found('Il a un beau sourire'), []);
});

const WORDS = new Set(['je', 'te', 'ai', 'as', 'a', 'il', 'beau', 'trimer', 'coup', 'aime', 'un', 'garçon']);
const wordsOf = (lyrics) =>
  extractWords(lyrics, (key) => WORDS.has(key), french, undefined, absorbedBy(catalogue, french));
const keysOf = (lyrics) => wordsOf(lyrics).map((word) => word.key);

test('a word whose meaning is lost in an idiom is not picked up from it', () => {
  assert.deepEqual(keysOf("J'ai beau trimer"), ['je', 'ai', 'trimer']);
  assert.ok(!keysOf("T'as beau trimer").includes('beau'));
  assert.ok(!keysOf('Tout à coup').includes('coup'));
});

test('the same word used normally elsewhere in the song is still picked up, with that line', () => {
  const beau = wordsOf("J'ai beau trimer\nUn beau garçon").find((word) => word.key === 'beau');
  assert.equal(beau.line, 'Un beau garçon');
  assert.equal(beau.count, 1);
});

test('words that keep their meaning in a phrase are still picked up', () => {
  assert.ok(keysOf("Je t'aime").includes('aime'));
});

test('Spanish idioms absorb their words too', () => {
  const skip = absorbedBy(compileCatalogue(SPANISH_PHRASES, spanish), spanish);
  const found = extractWords('Tal vez mañana', (key) => ['tal', 'vez', 'mañana'].includes(key), spanish, undefined, skip);
  assert.deepEqual(found.map((word) => word.key), ['mañana']);
});

test('every absorbed word is part of its phrase', () => {
  for (const [list, rules] of [[PHRASES, french], [SPANISH_PHRASES, spanish]]) {
    for (const { phrase, forms = [], absorbs = [] } of list) {
      const words = [phrase, ...forms].flatMap((form) => phraseKey(form, rules).slice(2).split(' '));
      for (const word of absorbs) assert.ok(words.includes(word), `${word} is not in ${phrase}`);
    }
  }
});
