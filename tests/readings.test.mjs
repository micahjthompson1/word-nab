import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { describe } from '../js/dictionary.js';
import { chooseReading } from '../js/readings.js';

const load = (id) => JSON.parse(readFileSync(new URL(`../data/words.${id}.json`, import.meta.url))).words;
const LISTS = { fr: load('fr'), es: load('es') };

/** The dictionary form and class a word has in a line; the word is marked with *. */
function read(language, marked) {
  const start = marked.indexOf('*');
  const [, word] = marked.split('*');
  const readings = LISTS[language][word.toLowerCase()].slice(1).map(([lemma, pos, , form]) => ({ lemma, pos, form }));
  const { lemma, pos } = readings[chooseReading(language, readings, marked.replaceAll('*', ''), start)];
  return `${lemma} ${pos}`;
}

test('French: the word before tells a verb from a noun', () => {
  const cases = {
    "Et dans le bruit, je *cours* et j'ai peur": 'courir verb',
    'Je sèche tous les *cours*': 'cours noun',
    'Il *court* dans la rue': 'courir verb',
    "J'en *rêve* encore": 'rêver verb',
    'Mon *rêve* est fini': 'rêve noun',
    'Je *danse* sous la pluie': 'danser verb',
    'Une dernière *danse*': 'danse noun',
    'Une *danse* avec toi': 'danse noun',
    'Il *neige* sur la ville': 'neiger verb',
    'Sous la *neige*': 'neige noun',
    'Je la *porte* sur moi': 'porter verb',
    'Ouvre la *porte*': 'porte noun',
    'Tu me *manques*': 'manquer verb',
    'La *marche* est longue': 'marche noun',
    'Le *reste* du monde': 'reste noun',
    'Je *vis* pour toi': 'vivre verb',
    'Je te *suis* partout': 'suivre verb',
    'Je *suis* là': 'être verb',
    'Le bruit, *cours* !': 'cours noun', // nothing to go by: the likeliest
  };
  for (const [line, expected] of Object.entries(cases)) assert.equal(read('fr', line), expected, line);
});

test('Spanish: the word before tells a verb from a noun', () => {
  const cases = {
    'Yo te *amo*': 'amar verb',
    'Te *sueño* cada noche': 'soñar verb',
    'Mi *sueño* eres tú': 'sueño noun',
    'Una copa de *vino*': 'vino noun',
    'Ella *vino* sola': 'venir verb',
    'En la *calle*': 'calle noun',
    'Se *casa* mañana': 'casar verb',
    'Vuelve a *casa*': 'casa noun',
  };
  for (const [line, expected] of Object.entries(cases)) assert.equal(read('es', line), expected, line);
});

test('a card shows the meaning its line uses, and the other one as "also"', () => {
  const line = "Et dans le bruit, je cours et j'ai peur";
  const info = describe('cours', LISTS.fr.cours, { line, start: line.indexOf('cours') });
  assert.equal(info.meaning, 'to run');
  assert.match(info.note, /^verb · from courir/);
  assert.match(info.also, /course, class/);
  assert.equal(describe('cours', LISTS.fr.cours).meaning, 'course, class');
});
