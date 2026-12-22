import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { cardFace, checkAnswer } from '../js/deck.js';
import { pickEdition } from '../js/edition.js';
import { FUNCTIONS } from '../js/functions-fr.js';
import { classify, spanishFunctions } from '../js/functions-es.js';
import { spanish } from '../js/lang-es.js';
import { compileCatalogue, findPhrases, phraseKey } from '../js/phrases.js';
import { PHRASES } from '../js/phrases-es.js';
import { detectLanguage, extractWords, wordsInLine } from '../js/text.js';

const { words } = JSON.parse(readFileSync(new URL('../data/words.es.json', import.meta.url)));
const has = (key) => Object.hasOwn(words, key);
const readings = (key) => words[key].slice(1).filter(Boolean).map(([lemma, pos, , form]) => ({ lemma, pos, form }));
const tag = (hit, line) => classify(hit.key, readings(hit.key), line, hit.start, hit.end);
const keys = (line) => wordsInLine(line, has, spanish).map((hit) => hit.key);
const listsOf = (lyrics) => Object.fromEntries(extractWords(lyrics, has, spanish, tag).map((w) => [w.key, w.tags]));

test('the word list has the format the app reads', () => {
  for (const [key, [rank, main, second]] of Object.entries(words)) {
    assert.ok(rank > 0 && key === key.toLowerCase().normalize('NFC'), key);
    for (const sense of [main, second].filter(Boolean)) assert.ok(sense[0] && sense[1] && sense[2], key);
  }
  for (const word of ['te', 'quiero', 'corazón', 'besos', 'bailando', 'ángel', 'ay', 'mañana']) assert.ok(has(word), word);
  assert.equal(words.hija[1][2], 'daughter');
});

test('ordinary lines are split into dictionary words', () => {
  assert.deepEqual(keys('¿Qué será de mí? ¡Corazón!'), ['qué', 'será', 'de', 'mí', 'corazón']);
  assert.deepEqual(keys('Mañana será otro día'), ['mañana', 'será', 'otro', 'día']);
});

test('sung short forms are opened up', () => {
  assert.deepEqual(keys("Pa' bailar"), ['para', 'bailar']);
  assert.deepEqual(keys('pa que sepas'), ['para', 'que', 'sepas']);
  assert.deepEqual(keys("Vamos pa'l barrio"), ['vamos', 'para', 'el', 'barrio']);
  assert.deepEqual(keys("No queda na' de to' eso"), ['no', 'queda', 'nada', 'de', 'todo', 'eso']);
  assert.deepEqual(keys('Estoy enamorao'), ['estoy', 'enamorado']);
});

test('pronouns attached to a verb are taken off when the whole is not in the list', () => {
  const none = new Set(['besar', 'besando', 'besa', 'vamos', 'da']);
  const split = (word) => wordsInLine(word, (key) => none.has(key), spanish);
  for (const [word, key] of [['besarte', 'besar'], ['besándote', 'besando'], ['bésame', 'besa'], ['vámonos', 'vamos'], ['dámelo', 'da']]) {
    const [hit] = split(word);
    assert.deepEqual([hit?.key, hit?.start, hit?.end, hit?.elided], [key, 0, word.length, true], word);
  }
  // "cosas" and "nosotros" only look like it
  assert.deepEqual(split('besos'), []);
  assert.deepEqual(split('besalo'), []); // without its accent it could be anything
});

test('a gap card is offered only where the word is written in full', () => {
  const [hit] = extractWords("Pa' bailar contigo", has, spanish);
  assert.equal(hit.display, 'para');
  assert.equal(cardFace({ ...hit, word: 'para' }, null, 'gap', spanish), 'word');
  assert.equal(checkAnswer('corazon', 'corazón', spanish), 'accents');
});

test('Spanish songs are recognised', () => {
  const lyrics = 'Yo quiero estar contigo\ncuando tú no estás aquí\nlos días son para ti\ny el sol en las noches';
  assert.equal(detectLanguage(lyrics).primary, 'es');
});

test('feelings, past tenses, time words and adjectives', () => {
  const lists = listsOf('Te extraño, mi corazón triste\nAyer me dijiste adiós\nDespués llegaba la noche oscura');
  assert.ok(lists.extraño.includes('expressive'));
  assert.ok(lists.corazón.includes('expressive'));
  assert.ok(lists.triste.includes('expressive') && lists.triste.includes('describe'));
  for (const key of ['ayer', 'dijiste', 'después', 'llegaba']) assert.ok(lists[key].includes('narrate'), key);
  assert.ok(lists.oscura.includes('describe'));
  assert.deepEqual(lists.noche, []);
});

test('perfect tenses narrate, compound or not', () => {
  const lists = listsOf('Me has dejado solo\nCansado de esperar');
  assert.ok(lists.dejado.includes('narrate'));
  assert.ok(!lists.cansado.includes('narrate')); // an adjective here
});

test('commands: attached pronouns, "no" + subjunctive, and the start of a clause', () => {
  const lists = listsOf('Bésame mucho\nDime la verdad\nNo me dejes así\nNo llores más\nBaila conmigo\nVen, escucha mi voz\nVámonos');
  for (const key of ['bésame', 'dime', 'dejes', 'llores', 'baila', 'ven', 'escucha', 'vámonos']) {
    assert.ok(lists[key]?.includes('directive'), key);
  }
});

test('statements are not commands', () => {
  const plain = listsOf('Ella baila sola\nMe duele el alma\nQuiere verme\nTiene miedo\nEs mi vida\nSi me dejes\nQue no me llores\n¿Me escucha usted?');
  for (const key of ['baila', 'duele', 'quiere', 'tiene', 'es', 'dejes', 'escucha']) assert.ok(!plain[key].includes('directive'), key);
});

test('an unlisted command with a pronoun is directive under its plain verb', () => {
  const dictionary = (key) => key === 'besa';
  const [besa] = extractWords('Bésame', dictionary, spanish, (hit, line) => classify('besa', [{ lemma: 'besar', pos: 'verb', form: 'present' }], line, hit.start, hit.end));
  assert.ok(besa.tags.includes('directive'));
  const [besar] = extractWords('Besarte', (key) => key === 'besar', spanish, (hit, line) => classify('besar', [{ lemma: 'besar', pos: 'verb', form: 'infinitive' }], line, hit.start, hit.end));
  assert.ok(!besar.tags.includes('directive'));
});

test('greetings are phatic; some only when they stand apart', () => {
  const lists = listsOf('Hola, gracias, oye\nBueno, adiós');
  for (const key of ['hola', 'gracias', 'oye', 'bueno', 'adiós']) assert.ok(lists[key].includes('phatic'), key);
  assert.ok(!listsOf('Un hombre bueno llega').bueno.includes('phatic'));
});

test('the five lists are the same ones as in French', () => {
  assert.deepEqual(spanishFunctions.list.map((f) => [f.id, f.name]), FUNCTIONS.map((f) => [f.id, f.name]));
});

test('every built-in phrase is well formed and unique, and found in a lyric', () => {
  const ids = new Set(FUNCTIONS.map((f) => f.id));
  const catalogue = compileCatalogue(PHRASES, spanish);
  const seen = new Set();
  assert.ok(PHRASES.length >= 50);
  for (const entry of PHRASES) {
    assert.ok(entry.phrase && entry.meaning && entry.lists.length && entry.lists.every((id) => ids.has(id)), entry.phrase);
    for (const form of [entry.phrase, ...(entry.forms ?? [])]) {
      const key = phraseKey(form, spanish);
      assert.ok(!seen.has(key), `listed twice: ${form}`);
      seen.add(key);
    }
  }
  assert.equal(findPhrases('¡TE EXTRAÑO!', catalogue, spanish)[0].key, phraseKey('te extraño', spanish));
  assert.equal(phraseKey("pa' siempre", spanish), phraseKey('para siempre', spanish));
});

test('the page shows the language chosen, and the English page never changes', () => {
  assert.equal(pickEdition(undefined, null).id, 'fr');
  assert.equal(pickEdition(undefined, 'es').id, 'es');
  assert.equal(pickEdition(undefined, 'en').id, 'fr'); // not on offer there
  assert.equal(pickEdition('en', 'es').id, 'en');
  // French words saved before Spanish existed stay where they are, and the sign-in is shared.
  assert.equal(pickEdition(undefined, 'fr').storagePrefix, 'wordnab.');
  assert.equal(pickEdition(undefined, 'es').storagePrefix, 'wordnab.es.');
  assert.equal(pickEdition(undefined, 'es').sharedPrefix, 'wordnab.');
});
