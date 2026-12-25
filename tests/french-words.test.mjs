import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const { words } = JSON.parse(readFileSync(new URL('../data/words.fr.json', import.meta.url)));
const has = (word) => Object.hasOwn(words, word);

test('the French list follows spoken French, not books', () => {
  for (const word of ['voila', 'ordinateur', 'moche', 'bosser', 'salut', 'mec']) assert.ok(has(word), word);
  for (const word of ['demanda', 'eût', 'répondit', 'murmura']) assert.ok(!has(word), word);
  assert.ok(words.salut[0] < words.jadis[0]);
});

test('words songs need are there even when films rarely use them', () => {
  for (const word of ['ombres', 'lueur', 'tristesse', 'orage', 'âmes', 'frissons', 'automne']) assert.ok(has(word), word);
});
