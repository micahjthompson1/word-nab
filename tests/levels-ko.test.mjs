import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const json = (file) => readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8');
const { meta, words, levels } = JSON.parse(json('words.ko.json'));

test('every Korean word has a learner level', () => {
  assert.equal(levels?.length, meta.count);
  assert.match(levels, /^[123]+$/);
});

test('basic words are level 1', () => {
  for (const word of ['너', '사랑', '말하다', '공부하다', '기억하다']) {
    assert.equal(levels?.[words[word][0] - 1], '1', word);
  }
});

/** The dictionary the app gets when the word list it asks for holds `body`. */
async function load(body, t) {
  t.mock.method(globalThis, 'fetch', async () => new Response(body));
  // A fresh copy of the module each time, so no list is left over from another test.
  const fresh = await import(`../js/dictionary.js?${encodeURIComponent(t.name)}`);
  return fresh.loadDictionary();
}

test('the dictionary gives the level of a word', async (t) => {
  const dictionary = await load(json('words.ko.json'), t);
  assert.equal(dictionary.level('사랑'), 1);
  assert.equal(dictionary.level('뷁'), null);
  assert.equal(dictionary.level('constructor'), null);
});

test('a word list without levels gives none', async (t) => {
  const dictionary = await load(json('words.fr.json'), t);
  assert.equal(dictionary.level('amour'), null);
});
