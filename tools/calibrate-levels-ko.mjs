#!/usr/bin/env node
// Finds the cut-offs of the Korean song levels that best match songs the owner
// has rated. It only suggests them: set CUTOFFS in js/level-ko.js by hand.
//
//   node tools/calibrate-levels-ko.mjs
//
// The ratings are in tools/ratings-ko.json, one entry a song:
//   [{ "title": "…", "artist": "…", "level": 1 }]
// level: 1 Beginner, 2 Intermediate, 3 Advanced. An entry may also give the
// song's length in milliseconds, "durationMs"; without it the lyrics service is asked.
//
// Needs network access to lrclib.net. Lyrics are never written to disk.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUTOFFS, rateSong } from '../js/level-ko.js';
import { fetchLyrics, searchSongs, simplifyTitle } from '../js/lyrics.js';

const RATINGS = new URL('ratings-ko.json', import.meta.url);
const WORDS = new URL('../data/words.ko.json', import.meta.url);
const NAMES = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' };
const LOWEST = 5; // the cut-offs tried, in hundredths
const HIGHEST = 195;
const SHORTEST = 10_000; // milliseconds; a smaller length was probably given in seconds

/**
 * The cut-offs, in steps of 0.01, that disagree with the fewest ratings; of
 * those, the pair nearest the current ones.
 *
 * @param {{ text: string, durationMs?: number, level: 1|2|3 }[]} songs  each with the level it was rated
 * @param {Parameters<typeof rateSong>[1]} dictionary
 * @param {typeof CUTOFFS} [current]
 * @returns {{ cutoffs: typeof CUTOFFS|null, mismatches: typeof songs }}  the songs still rated
 *   differently; cutoffs is null when no song has enough Korean to rate
 */
export function bestCutoffs(songs, dictionary, current = CUTOFFS) {
  const rated = songs
    .map((song) => ({ song, score: rateSong(song, dictionary).score, levels: new Map() }))
    .filter(({ score }) => score !== null);
  if (!rated.length) return { cutoffs: null, mismatches: [] };

  // There are 18,000 pairs, too many to rate every song at each. A song's level
  // depends only on which of the two cut-offs its score reaches, so rateSong is
  // asked once for each of those cases and the answer is kept.
  const levelAt = ({ song, score, levels }, cutoffs) => {
    const reached = (score >= cutoffs.intermediate) + (score >= cutoffs.advanced);
    if (!levels.has(reached)) levels.set(reached, rateSong(song, dictionary, cutoffs).level);
    return levels.get(reached);
  };

  const start = { intermediate: Math.round(100 * current.intermediate), advanced: Math.round(100 * current.advanced) };
  let best = null;
  for (let low = LOWEST; low < HIGHEST; low++) {
    for (let high = low + 1; high <= HIGHEST; high++) {
      const cutoffs = { intermediate: low / 100, advanced: high / 100 };
      const mismatches = rated.filter((one) => levelAt(one, cutoffs) !== one.song.level);
      const distance = Math.abs(low - start.intermediate) + Math.abs(high - start.advanced);
      if (!best || mismatches.length < best.mismatches.length || (mismatches.length === best.mismatches.length && distance < best.distance)) {
        best = { cutoffs, mismatches, distance };
      }
    }
  }
  return { cutoffs: best.cutoffs, mismatches: best.mismatches.map(({ song }) => song) };
}

/** What is wrong with a ratings entry, or null. */
function fault(entry) {
  if (typeof entry !== 'object' || entry === null) return 'not a { title, artist, level } entry';
  for (const field of ['title', 'artist']) {
    if (typeof entry[field] !== 'string' || !entry[field].trim()) return `no ${field}`;
  }
  if (!NAMES[entry.level] || typeof entry.level !== 'number') return 'level must be 1, 2 or 3';
  const { durationMs } = entry;
  if (durationMs !== undefined && !(typeof durationMs === 'number' && durationMs >= SHORTEST)) {
    return `durationMs must be the length in milliseconds, a number of at least ${SHORTEST}`;
  }
  return null;
}

const plain = (name) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** The length of the song from the lyrics service, or undefined where it does not say. */
async function lengthOf({ title, artist }, text) {
  const results = await searchSongs(`${title} ${artist}`).catch(() => []);
  const sameName = (song) =>
    plain(simplifyTitle(song.title)) === plain(simplifyTitle(title)) && plain(song.artist) === plain(artist);
  return (results.find((song) => song.lyrics.text === text) ?? results.find(sameName))?.durationMs;
}

/**
 * Rates the listed songs and suggests cut-offs.
 * @param {unknown} entries  the ratings file, which should be a list
 * @param {Parameters<typeof rateSong>[1]} dictionary
 * @param {(line: string) => void} print
 */
export async function calibrate(entries, dictionary, print) {
  if (!Array.isArray(entries) || !entries.length) {
    print(
      Array.isArray(entries)
        ? 'No songs are rated yet. Add 10 to 15, with some at each level, to tools/ratings-ko.json:'
        : 'tools/ratings-ko.json is not a list. Put the songs in square brackets:',
    );
    print('  [{ "title": "Song title", "artist": "Artist", "level": 1 }]');
    print('level: 1 Beginner, 2 Intermediate, 3 Advanced.');
    return;
  }

  const songs = [];
  for (const [i, entry] of entries.entries()) {
    const name = [entry?.title, entry?.artist].filter(Boolean).join(' - ') || `entry ${i + 1}`;
    const skip = (why) => print(`Skipped ${name}: ${why}`);
    const wrong = fault(entry);
    if (wrong) {
      const named = name === `entry ${i + 1}` ? name : `entry ${i + 1} (${name})`;
      print(`Skipped ${named}: ${wrong}`);
      continue;
    }
    const { status, text } = await fetchLyrics(entry);
    if (status !== 'found') {
      skip(status === 'unavailable' ? 'the lyrics service could not be reached' : `no lyrics (${status})`);
      continue;
    }
    const durationMs = entry.durationMs ?? (await lengthOf(entry, text));
    const { level, score, reason } = rateSong({ text, durationMs }, dictionary);
    if (level === null) {
      skip(reason);
      continue;
    }
    songs.push({ name, text, durationMs, level: entry.level });
    const length = durationMs ? '' : ' (length unknown, so speed is not judged)';
    print(`${name} | owner: ${NAMES[entry.level]} | calculated: ${NAMES[level]} | score ${score.toFixed(2)} | ${reason}${length}`);
  }

  const { cutoffs, mismatches } = bestCutoffs(songs, dictionary);
  print('');
  if (!cutoffs) {
    print('No song could be rated, so there are no cut-offs to suggest.');
    return;
  }
  print(`Suggested cut-offs: intermediate: ${cutoffs.intermediate}, advanced: ${cutoffs.advanced}`);
  print(`(now intermediate: ${CUTOFFS.intermediate}, advanced: ${CUTOFFS.advanced})`);
  print(`With them ${mismatches.length} of ${songs.length} songs disagree${mismatches.length ? ':' : '.'}`);
  for (const song of mismatches) {
    const { level } = rateSong(song, dictionary, cutoffs);
    print(`  ${song.name} | owner: ${NAMES[song.level]} | calculated: ${NAMES[level]}`);
  }
}

/** The app's word list, read from disk. */
function readDictionary() {
  const { words, levels } = JSON.parse(readFileSync(WORDS, 'utf8'));
  return {
    has: (key) => Object.hasOwn(words, key),
    level: (key) => (Object.hasOwn(words, key) ? Number(levels[words[key][0] - 1]) : null),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await calibrate(JSON.parse(readFileSync(RATINGS, 'utf8')), readDictionary(), (line) => console.log(line));
}
