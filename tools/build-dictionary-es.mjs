#!/usr/bin/env node
// Builds data/words.es.json — the common-Spanish-word list, with English
// meanings, in the same format as the French one.
//
//   node tools/build-dictionary-es.mjs                 # cutoff 15 per million (default)
//   node tools/build-dictionary-es.mjs --min-freq 30   # shorter list
//   node tools/build-dictionary-es.mjs --review        # also print every word, to check by eye
//
// Sources (about 95 MB, downloaded once into tools/.cache/, which is git-ignored):
//   github.com/doozan/spanish_data
//     frequency.csv    — film-subtitle counts, grouped by dictionary word (CC BY-SA 3.0)
//     es-en.data       — Spanish–English Wiktionary (CC BY-SA)
//     es_allforms.csv  — every dictionary word a form can belong to (from Wiktionary)
//   github.com/hermitdave/FrequencyWords
//     es_50k.txt       — plain counts, for the few words frequency.csv leaves out ("ay", "ángel")
//
// Requires Node 22.13+. No npm install.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IGNORE, LEMMA_OVERRIDES, MAIN_READING, SONG_WORDS, WORD_OVERRIDES } from './overrides-es.mjs';
import { verbForm } from './spanish-verbs.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SPANISH_DATA = 'https://raw.githubusercontent.com/doozan/spanish_data/master/';
const SOURCES = {
  'frequency.csv': SPANISH_DATA,
  'es-en.data': SPANISH_DATA,
  'es_allforms.csv': SPANISH_DATA,
  'es_50k.txt': 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/es/',
};
const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const MIN_FREQ = Number(option('--min-freq', 15));
const OUT = resolve(option('--out', join(ROOT, 'data', 'words.es.json')));
const CACHE = resolve(option('--cache', join(ROOT, 'tools', '.cache')));

// Film subtitles use fewer words of love and dancing than songs do. So a
// rarer form is kept too when its dictionary word is common as a whole
// ("besa", from besar), and always when it is on the list of song words.
const FAMILY_MIN = 50;
const FAMILY_FORM_MIN = 5;
const SONG_FORM_MIN = 0.4;

const MAX_GLOSSES = 3;
const MAX_MEANING = 44;
// Another dictionary word sharing the spelling ("como": like, also comer) is
// shown when its other forms are at least this common, per million, and this
// common next to the form itself.
const SECOND_MIN = 30;
const SECOND_SHARE = 0.03;

const POS = {
  n: 'noun', v: 'verb', adj: 'adj', adv: 'adv', prep: 'prep', conj: 'conj', pron: 'pron',
  determiner: 'det', art: 'det', num: 'num', interj: 'interj', contraction: 'prep', particle: 'adv',
};
const POOR = /obsolete|archaic|dated|\brare|historical|Mexic|Argentin|Chile|Colombia|Cuba|Peru|Venezuela|America|Caribbean|Dominican|Puerto Rico|Honduras|Guatemala|Salvador|Nicaragua|Costa Rica|Panama|Ecuador|Bolivia|Paraguay|Uruguay|Philippines|Spain|regional|nautical|heraldry|botany|zoology|grammar|sports|soccer|card games/i;
const NOT_A_MEANING = /\b(form|spelling|misspelling|abbreviation|initialism|synonym|clipping|plural|feminine|diminutive|augmentative|superlative|comparative|equivalent) of\b|along with|^used (to|for|as|in|with)\b/i;

await main();

async function main() {
  mkdirSync(CACHE, { recursive: true });
  const rows = readFrequencies(await source('frequency.csv'));
  const glossary = readWiktionary(await source('es-en.data'));
  const allForms = readForms(await source('es_allforms.csv'));

  // Each row is one dictionary word with the counts of its forms.
  const total = rows.reduce((sum, row) => sum + (row.duplicate ? 0 : row.count), 0);
  const perMillion = (count) => (count / total) * 1e6;
  const lemmaCount = new Map();
  const forms = new Map(); // form → { count, reading }
  for (const row of rows) {
    if (row.pos) lemmaCount.set(`${row.lemma}/${row.pos}`, row.count);
    for (const { form, count } of row.usage) {
      const seen = forms.get(form);
      if (!seen) forms.set(form, { count, reading: row.pos && { lemma: row.lemma, pos: row.pos } });
      else {
        seen.count = Math.max(seen.count, count);
        seen.reading ??= row.pos && { lemma: row.lemma, pos: row.pos };
      }
    }
  }

  const plain = (await source('es_50k.txt')).split('\n').map((line) => line.split(' ')).filter(([word, n]) => word && n);
  const scale = total / plain.reduce((sum, [, n]) => sum + Number(n), 0);
  for (const [form, n] of plain) {
    if (!forms.has(form)) forms.set(form, { count: Math.round(Number(n) * scale), reading: null });
  }

  const songWords = new Set(SONG_WORDS);
  const isCommon = ([form, { count, reading }]) => {
    const freq = perMillion(count);
    if (freq >= MIN_FREQ || songWords.has(form)) return true;
    if (!reading) return false;
    const family = perMillion(lemmaCount.get(`${reading.lemma}/${reading.pos}`));
    return (family >= FAMILY_MIN && freq >= FAMILY_FORM_MIN) || (songWords.has(reading.lemma) && freq >= SONG_FORM_MIN);
  };
  for (const word of songWords) if (!forms.has(word)) forms.set(word, { count: 0, reading: null });
  const common = [...forms]
    .filter((entry) => isCommon(entry) && keepWord(entry[0]))
    .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0], 'es'));

  const words = {};
  const dropped = [];
  let rank = 0;
  for (const [form, { count, reading }] of common) {
    const senses = readingsOf(form, count, reading, { allForms, lemmaCount, perMillion })
      .map((r) => toSense(form, r, glossary))
      .filter((sense) => sense[2]);
    if (WORD_OVERRIDES[form]) {
      // A hand-written meaning already covers every reading of the word.
      const [lemma, pos, , label] = senses[0] ?? [form, reading?.pos ?? 'adv', '', null];
      words[form] = [++rank, [lemma, pos, WORD_OVERRIDES[form], label]];
      continue;
    }
    // "besarte" is read as "besar" by the app, so it needs no entry of its own.
    if (!senses.length || /^(infinitive|gerund) \+/.test(senses[0][3] ?? '')) {
      if (!senses.length) dropped.push(form);
      continue;
    }
    const [main, second] = senses;
    words[form] = second && second[2] !== main[2] ? [++rank, main, second] : [++rank, main];
  }

  const meta = {
    language: 'es',
    target: 'en',
    minFrequencyPerMillion: MIN_FREQ,
    count: rank,
    format: 'words[form] = [rank, [lemma, partOfSpeech, meaning, verbForm|null], …second reading]',
    sources: [
      'spanish_data (github.com/doozan/spanish_data): Wiktionary — CC BY-SA; FrequencyWords, from OpenSubtitles — CC BY-SA 3.0',
    ],
    license: 'CC BY-SA 4.0',
  };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ meta, words }) + '\n');
  console.log(`${rank} words written to ${OUT}.`);
  console.log(`Skipped ${dropped.length} with no meaning: ${dropped.slice(0, args.includes('--review') ? Infinity : 40).join(' ')}`);
  if (args.includes('--review')) {
    for (const [form, [n, ...senses]] of Object.entries(words)) {
      console.log(`${n}\t${form}\t${senses.map((s) => `${s[0]}/${s[1]}${s[3] ? `/${s[3]}` : ''}: ${s[2]}`).join('  ||  ')}`);
    }
  }
}

async function source(file) {
  const path = join(CACHE, file);
  if (!existsSync(path)) {
    console.log(`Downloading ${file} …`);
    const response = await fetch(SOURCES[file] + file);
    if (!response.ok) throw new Error(`Download failed (${response.status}) for ${file}`);
    writeFileSync(path, Buffer.from(await response.arrayBuffer()));
  }
  return readFileSync(path, 'utf8');
}

function keepWord(word) {
  if (IGNORE.has(word)) return false;
  if (word.length === 1) return 'aeouy'.includes(word);
  return /^[a-záéíóúüñ]+$/.test(word);
}

function readFrequencies(text) {
  return text.split('\n').slice(1).filter(Boolean).map((line) => {
    const [count, lemma, pos, flags, usage] = line.split(',');
    return {
      count: Number(count),
      lemma,
      pos: POS[pos] ?? null,
      duplicate: flags.includes('DUPLICATE'),
      usage: usage.split('|').map((part) => {
        const [n, form] = part.split(':');
        return { form, count: Number(n) };
      }),
    };
  });
}

function readForms(text) {
  const forms = new Map();
  for (const line of text.split('\n')) {
    const [form, tag, ...lemmas] = line.split(',');
    const pos = POS[tag];
    if (!pos) continue;
    if (!forms.has(form)) forms.set(form, []);
    for (const lemma of lemmas) forms.get(form).push({ lemma, pos });
  }
  return forms;
}

// Entries are separated by "_____"; each has a word, then one block per part
// of speech with its glosses, each optionally followed by a "q:" label.
function readWiktionary(text) {
  const glossary = new Map(); // "word/pos" → [{ text, label }]
  for (const entry of text.split('_____\n')) {
    const lines = entry.split('\n');
    const word = lines[0];
    let list = null;
    for (const line of lines.slice(1)) {
      if (line.startsWith('pos: ')) {
        const pos = POS[line.slice(5)];
        const key = `${word}/${pos}`;
        list = pos ? glossary.get(key) ?? [] : null;
        if (list) glossary.set(key, list);
      } else if (list && line.startsWith('  gloss: ')) list.push({ text: line.slice(9), label: '' });
      else if (list?.length && line.startsWith('    q: ')) list.at(-1).label = line.slice(7);
    }
  }
  return glossary;
}

function readingsOf(form, count, reading, { allForms, lemmaCount, perMillion }) {
  const candidates = allForms.get(form) ?? [];
  let main = reading;
  if (MAIN_READING[form]) {
    const [lemma, pos] = MAIN_READING[form].split('/');
    main = { lemma, pos };
  }
  if (!main) {
    // The source could not place it: take its commonest dictionary word.
    main = [...candidates].sort((a, b) => weight(b) - weight(a) || (b.lemma === form) - (a.lemma === form))[0];
    if (!main) return [];
  }
  function weight({ lemma, pos }) {
    return lemmaCount.get(`${lemma}/${pos}`) ?? 0;
  }
  const second = candidates
    // Two verbs sharing a form ("crees": creer, crear) are listed only when the
    // second is not a subjunctive, which is nearly always the rarer reading.
    .filter((c) => !(main.pos === 'verb' && c.pos === 'verb' && verbForm(form, c.lemma) === 'subjunctive'))
    .filter((c) => c.lemma !== main.lemma && perMillion(weight(c)) >= SECOND_MIN && weight(c) >= count * SECOND_SHARE)
    .sort((a, b) => weight(b) - weight(a))[0];
  return second ? [main, second] : [main];
}

function toSense(form, { lemma, pos }, glossary) {
  const meaning = LEMMA_OVERRIDES[`${lemma}/${pos}`] ?? meaningOf(glossary.get(`${lemma}/${pos}`), pos);
  return [lemma, pos, meaning, pos === 'verb' ? verbForm(form, lemma) : null];
}

function meaningOf(glosses, pos) {
  if (!glosses) return null;
  const usable = glosses.filter((g) => !NOT_A_MEANING.test(g.text));
  const good = usable.filter((g) => !POOR.test(g.label) && !/^\((?:obsolete|archaic|dated|rare)/i.test(g.text));
  const parts = [];
  // The later senses of a noun or adjective are mostly rare ("eye, keyhole").
  const senses = pos === 'noun' || pos === 'adj' ? 1 : 2;
  for (const { text } of (good.length ? good : usable).slice(0, senses)) {
    let clean = text;
    while (/\([^()]*\)/.test(clean)) clean = clean.replace(/\s*\([^()]*\)/g, '');
    for (const piece of clean.replace(/["“”.…]+/g, '').split(/[,;:/]/)) {
      let part = piece.trim().replace(/^(or|and|especially|a|an|the) (?=\S)/i, '');
      if (!part) continue;
      if (pos === 'verb' && !/^(to|can|must|should) /.test(part)) part = `to ${part}`;
      if (/[[\]{}]/.test(part)) continue;
      // "to work, to work in, to work on" says no more than "to work".
      if (parts.some((p) => part === p || part.startsWith(`${p} `))) continue;
      if (parts.length && [...parts, part].join(', ').length > MAX_MEANING) continue;
      parts.push(part);
    }
  }
  return parts.slice(0, MAX_GLOSSES).join(', ') || null;
}
