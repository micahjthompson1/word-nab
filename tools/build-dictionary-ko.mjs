#!/usr/bin/env node
// Builds data/words.ko.json — the common-Korean-word list, with English
// meanings, in the same format as the French one. The keys are dictionary
// forms (사랑하다); js/lang-ko.js takes the words of a lyric back to them.
//
//   node tools/build-dictionary-ko.mjs                  # 6,000 words (default)
//   node tools/build-dictionary-ko.mjs --words 4000     # shorter list
//   node tools/build-dictionary-ko.mjs --review         # also print every word, to check by eye
//
// Sources (about 70 MB, downloaded once into tools/.cache/, which is git-ignored):
//   Basic Korean Dictionary (krdict), National Institute of Korean Language —
//     words, learner levels and English equivalents, CC BY-SA 2.0 KR
//   FrequencyWords ko_full — word counts from film subtitles, CC BY-SA 4.0
//
// The subtitles count spellings (사랑해, 사랑을 …), not dictionary words, so
// they are counted by running the app's own rules over all of them. The counts
// are then corrected towards everyday talk (see `commonness`).
//
// Requires Node 22.13+. No npm install.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { korean } from '../js/lang-ko.js';
import { wordsInLine } from '../js/text.js';
import { readKrdict } from './krdict.mjs';
import { ALWAYS, EVERYDAY, IGNORE, MEANINGS, SCREEN, SLANG } from './overrides-ko.mjs';
import { isRomanized } from './romanize-ko.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES = {
  'krdict.tgz': 'https://codeload.github.com/spellcheck-ko/korean-dict-nikl-krdict/tar.gz/refs/heads/master',
  'ko_full.txt': 'https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/ko/ko_full.txt',
};
const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const WORDS = Number(option('--words', 6000));
const OUT = resolve(option('--out', join(ROOT, 'data', 'words.ko.json')));
const CACHE = resolve(option('--cache', join(ROOT, 'tools', '.cache')));

const MIN_SPELLING_COUNT = 3; // rarer spellings are mostly typing errors
const MAX_MEANING = 44;

// How a word's subtitle count is weighted to rank it by everyday talk.
const LEVEL_WEIGHT = { 1: 3, 2: 1, 3: 0.5, 4: 0.5 };
const EVERYDAY_WEIGHT = 4;
const EVERYDAY_MAX_BONUS = 3000; // words at the very top need no help
const UNGRADED_BUT_BASIC = 2000; // 너 (you) has no level, but is this frequent
const EVERYDAY_MIN_COUNT = 40; // slang barely appears in subtitles
const SCREEN_WEIGHT = 0.1;

// A word the dictionary does not grade gets its learner level from how common it is.
const LEVEL_1_RANK = 1000;
const LEVEL_2_RANK = 3000;

const everyday = new Set([...EVERYDAY, ...Object.keys(SLANG)]);
const screen = new Set(SCREEN);

await main();

async function main() {
  mkdirSync(CACHE, { recursive: true });
  const byWord = new Map(); // word → its entries, likeliest first
  for (const entry of readKrdict(await source('krdict.tgz'))) {
    if (IGNORE.has(entry.word)) continue;
    const meaning = meaningOf(entry);
    if (!meaning) continue;
    if (!byWord.has(entry.word)) byWord.set(entry.word, []);
    byWord.get(entry.word).push({ ...entry, meaning });
  }
  for (const entries of byWord.values()) entries.sort((a, b) => a.level - b.level || a.homonym - b.homonym);
  const levels = new Map([...byWord].map(([word, [first]]) => [word, first.level]));
  for (const [word, [pos, meaning]] of Object.entries({ ...SLANG, ...MEANINGS })) {
    byWord.set(word, [{ word, pos, meaning, level: 1 }]);
  }

  const spellings = (await source('ko_full.txt'))
    .toString('utf8')
    .split('\n')
    .map((line) => line.split(' '))
    .filter(([word, n]) => Number(n) >= MIN_SPELLING_COUNT && /^[가-힣]+$/.test(word));

  // One-syllable words outside the graded vocabulary would match the ends
  // and beginnings of everything, so only the learner's ones stay.
  const candidates = new Set([...byWord].filter(([word, [first]]) => word.length > 1 || first.level <= 2).map(([word]) => word));
  // A rare noun spelled like a form of a common word is noise: 입고 is "wearing"
  // (입다), not "warehousing".
  const common = new Set([...byWord].filter(([, [first]]) => first.level <= 2).map(([word]) => word));
  const wanted = new Set([...ALWAYS, ...EVERYDAY, ...Object.keys(SLANG), ...Object.keys(MEANINGS)]);
  for (const word of [...candidates]) {
    const [{ level, pos }] = byWord.get(word);
    if (level > 2 && pos === 'noun' && word.length <= 3 && !wanted.has(word)) {
      const [hit, more] = hits(word, common);
      if (hit?.start === 0 && !more && (hit.elided || hit.end < word.length)) candidates.delete(word);
    }
  }
  // Counted twice: with every word first, then with only the words kept, since
  // leaving out a rare word changes how some spellings are read.
  let kept = select(count(spellings, candidates), byWord);
  const counts = count(spellings, kept);
  kept = select(counts, byWord, kept);

  const score = new Map([...kept].map((word) => [word, commonness(word, counts.get(word) ?? 0, levels)]));

  const words = {};
  let learner = ''; // one level per word, in order of rank
  let rank = 0;
  for (const word of [...kept].sort((a, b) => score.get(b) - score.get(a) || a.localeCompare(b, 'ko'))) {
    const [main, ...others] = byWord.get(word);
    const second = others.find((e) => e.level <= 2 && e.meaning !== main.meaning);
    const sense = (e) => [word, e.pos, e.meaning, null];
    words[word] = second ? [++rank, sense(main), sense(second)] : [++rank, sense(main)];
    learner += learnerLevel(word, rank, levels);
  }

  const meta = {
    language: 'ko',
    target: 'en',
    count: rank,
    format: 'words[dictionaryForm] = [rank, [dictionaryForm, partOfSpeech, meaning, null], …second meaning]; levels[rank - 1] = learner level, 1 (beginner) to 3',
    sources: [
      'Basic Korean Dictionary (krdict.korean.go.kr), National Institute of Korean Language — CC BY-SA 2.0 KR',
      'FrequencyWords ko_full, from OpenSubtitles 2018 (github.com/hermitdave/FrequencyWords) — CC BY-SA 4.0',
    ],
    license: 'CC BY-SA 4.0',
  };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ meta, words, levels: learner }) + '\n');
  const total = spellings.reduce((sum, [, n]) => sum + Number(n), 0);
  const read = spellings.reduce((sum, [word, n]) => sum + (hits(word, kept).length ? Number(n) : 0), 0);
  console.log(`${rank} words written to ${OUT}. They cover ${((100 * read) / total).toFixed(1)}% of the subtitle text.`);
  if (args.includes('--review')) {
    for (const [word, [n, ...senses]] of Object.entries(words)) {
      console.log(`${n}\t${word}\t${counts.get(word) ?? 0}\tL${byWord.get(word)[0].level}\t${senses.map((s) => `${s[1]}: ${s[2]}`).join(' || ')}`);
    }
  }
}

/** A word's subtitle count, corrected towards everyday talk. */
function commonness(word, n, levels) {
  const noun = nounOf(word);
  const level = officialLevel(word, levels);
  const weight = level === 4 && n >= UNGRADED_BUT_BASIC ? LEVEL_WEIGHT[1] : LEVEL_WEIGHT[level];
  if (everyday.has(word)) {
    const count = Math.max(n, EVERYDAY_MIN_COUNT);
    return Math.min(count * EVERYDAY_WEIGHT, count + EVERYDAY_MAX_BONUS) * weight;
  }
  return n * weight * (screen.has(word) || screen.has(noun) ? SCREEN_WEIGHT : 1);
}

/** How hard a word is for a learner: 1 (beginner), 2 (intermediate) or 3 (advanced). */
function learnerLevel(word, rank, levels) {
  const level = officialLevel(word, levels);
  if (level < 4) return level;
  return rank <= LEVEL_1_RANK ? 1 : rank <= LEVEL_2_RANK ? 2 : 3;
}

/** The dictionary's grade for a word, 1 to 3, or 4 if it has none. */
function officialLevel(word, levels) {
  // The dictionary grades 공부 but not 공부하다, which is just as basic.
  return Math.min(levels.get(word) ?? 4, levels.get(nounOf(word)) ?? 4);
}

function nounOf(word) {
  return word.replace(/(하다|되다)$/, '');
}

function hits(spelling, list) {
  return wordsInLine(spelling, (word) => list.has(word), korean);
}

function count(spellings, list) {
  const counts = new Map();
  for (const [spelling, n] of spellings) {
    for (const { key } of hits(spelling, list)) counts.set(key, (counts.get(key) ?? 0) + Number(n));
  }
  return counts;
}

/** The learner vocabulary (beginner, intermediate) and the hand-picked words, then the commonest of the rest. */
function select(counts, byWord, from = null) {
  const kept = new Set([...ALWAYS, ...EVERYDAY].filter((word) => byWord.has(word)));
  for (const word of Object.keys({ ...SLANG, ...MEANINGS })) kept.add(word);
  const ranked = [...counts].filter(([word]) => !from || from.has(word)).sort((a, b) => b[1] - a[1]);
  const graded = ranked.filter(([word]) => byWord.get(word)[0].level <= 2);
  for (const [word] of [...graded, ...ranked]) {
    if (kept.size >= WORDS) break;
    kept.add(word);
  }
  return kept;
}

function meaningOf({ word, pos, senses }) {
  const parts = [];
  for (const sense of senses.slice(0, 2)) {
    for (const piece of sense.split(/[;,]/)) {
      let part = piece.replace(/\([^()]*\)|#/g, '').trim();
      if (!part || isRomanized(part, word)) continue;
      if (pos === 'verb' && !/^(to|be able) /.test(part)) part = `to ${part}`;
      if (parts.includes(part)) continue;
      if (parts.length && [...parts, part].join(', ').length > MAX_MEANING) continue;
      parts.push(part);
    }
  }
  return parts.slice(0, 3).join(', ') || null;
}

async function source(file) {
  const path = join(CACHE, file);
  if (!existsSync(path)) {
    console.log(`Downloading ${file} …`);
    const response = await fetch(SOURCES[file]);
    if (!response.ok) throw new Error(`Download failed (${response.status}) for ${file}`);
    writeFileSync(path, Buffer.from(await response.arrayBuffer()));
  }
  return readFileSync(path);
}
