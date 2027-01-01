import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bestCutoffs, calibrate } from '../tools/calibrate-levels-ko.mjs';

// A made-up dictionary: two-syllable nouns of levels 1 and 2, and 오다 "to come".
const SYLLABLES = [...'갑곡국밥박복북숙족죽'];
const NOUNS = SYLLABLES.flatMap((a) => SYLLABLES.map((b) => a + b));
const LEVELS = new Map([...NOUNS.map((word, i) => [word, i < 50 ? 1 : 2]), ['오다', 1]]);
const stub = { has: (key) => LEVELS.has(key), level: (key) => LEVELS.get(key) ?? null };

/** Lyrics of 40 words, four to a line, `middle` of them level 2: the score is middle / 40. */
const text = (middle, ending = '') => {
  const words = [...NOUNS.slice(0, 40 - middle), ...NOUNS.slice(50, 50 + middle)];
  return Array.from({ length: 10 }, (_, i) => `${words.slice(i * 4, i * 4 + 4).join(' ')}${ending}`).join('\n');
};
const song = (middle, level, ending) => ({ text: text(middle, ending), level });
// Fixed, so that changing CUTOFFS to match rated songs breaks no test.
const CURRENT = { intermediate: 0.35, advanced: 0.75 };
const best = (...songs) => bestCutoffs(songs, stub, CURRENT);

test('the current cut-offs are kept when they fit', () => {
  assert.deepEqual(best(song(0, 1), song(20, 2), song(32, 3)), { cutoffs: CURRENT, mismatches: [] });
});

test('a cut-off moves only as far as it must', () => {
  assert.deepEqual(best(song(12, 2)).cutoffs, { intermediate: 0.3, advanced: 0.75 }); // score 0.3
  assert.deepEqual(best(song(20, 1)).cutoffs, { intermediate: 0.51, advanced: 0.75 }); // score 0.5
  assert.deepEqual(best(song(20, 3)).cutoffs, { intermediate: 0.35, advanced: 0.5 });
});

test('of the cut-offs that fit, the pair nearest the current ones is suggested', () => {
  const current = { intermediate: 0.45, advanced: 1 };
  assert.deepEqual(bestCutoffs([song(0, 1)], stub, current).cutoffs, current);
});

test('intermediate stays below advanced', () => {
  assert.deepEqual(best(song(12, 3)), { cutoffs: { intermediate: 0.29, advanced: 0.3 }, mismatches: [] });
});

test('songs no cut-offs can fit are the mismatches', () => {
  const beginner = song(20, 2);
  const advanced = song(20, 3);
  const { mismatches } = best(beginner, { ...beginner }, advanced);
  assert.deepEqual(mismatches, [advanced]);
  // cut-offs start at 0.05, so a score of 0 is always Beginner
  assert.equal(best(song(0, 2)).mismatches.length, 1);
});

test('the grammar raise is taken into account', () => {
  // score 10/41 says Beginner, and the connector raises it: already Intermediate, never Beginner
  assert.deepEqual(best(song(10, 2, ' 오는데')), { cutoffs: CURRENT, mismatches: [] });
  assert.equal(best(song(10, 1, ' 오는데')).mismatches.length, 1);
});

test('a song with too little Korean does not count', () => {
  const short = { text: 'oh yeah', level: 3 };
  assert.deepEqual(best(short, song(0, 1)), { cutoffs: CURRENT, mismatches: [] });
  assert.deepEqual(best(short), { cutoffs: null, mismatches: [] });
  assert.deepEqual(best(), { cutoffs: null, mismatches: [] });
});

/** Runs the tool on these ratings with a made-up lyrics service, and gives what it prints. */
async function run(t, entries, records) {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const { hostname, pathname, searchParams } = new URL(url);
    const wanted = searchParams.get('track_name') ?? searchParams.get('q') ?? decodeURIComponent(pathname);
    if (wanted.includes('Offline')) throw new Error('unreachable');
    const found = hostname === 'lrclib.net' ? records.filter((record) => wanted.includes(record.trackName)) : [];
    if (pathname.endsWith('/search')) return Response.json(found);
    return found.length ? Response.json(found[0]) : new Response('', { status: 404 });
  });
  const printed = [];
  await calibrate(entries, stub, (line) => printed.push(line));
  return printed.join('\n');
}

const entry = (title, level = 1) => ({ title, artist: 'Nobody', level });
const record = (trackName, plainLyrics, duration) => ({ id: trackName, trackName, artistName: 'Nobody', plainLyrics, duration });

test('an empty list says how to fill it in', async (t) => {
  const out = await run(t, [], []);
  assert.match(out, /tools\/ratings-ko\.json/);
  assert.match(out, /"title".*"artist".*"level"/);
});

test('ratings that are not a list are reported as such', async (t) => {
  for (const ratings of [{}, entry('Good One'), null, 'Good One', '']) {
    const out = await run(t, ratings, []);
    assert.match(out, /tools\/ratings-ko\.json is not a list/);
    assert.match(out, /"title".*"artist".*"level"/);
    assert.doesNotMatch(out, /No songs are rated yet/);
  }
});

test('each song is printed with both levels, and no lyrics', async (t) => {
  const out = await run(t, [entry('Slow One', 2)], [record('Slow One', text(0), 600)]);
  // below 0, so Beginner whatever CUTOFFS is
  assert.match(out, /Slow One.*Intermediate.*Beginner.*-0\.05.*100% beginner words · slow/);
  assert.doesNotMatch(out, /갑/);
});

test('the length in the ratings file wins over the service', async (t) => {
  const out = await run(t, [{ ...entry('Quick One'), durationMs: 600_000 }], [record('Quick One', text(0), 20)]);
  assert.match(out, /slow/);
});

test('a length that cannot be in milliseconds is reported', async (t) => {
  for (const durationMs of [215, 9999, 0, -1, '215000', null]) {
    const out = await run(t, [{ ...entry('Good One'), durationMs }], [record('Good One', text(0), 200)]);
    assert.match(out, /Skipped entry 1 \(Good One - Nobody\): durationMs .*milliseconds/, String(durationMs));
    assert.match(out, /No song could be rated/);
  }
  const shortest = await run(t, [{ ...entry('Good One'), durationMs: 10_000 }], [record('Good One', text(0), 200)]);
  assert.match(shortest, /0 of 1 songs disagree/);
});

test('songs that cannot be rated are named, skipped and not counted', async (t) => {
  const out = await run(
    t,
    [entry('Good One'), entry('Absent'), entry('Offline'), entry('Short'), entry('Wrong Level', 4), { artist: 'Nobody', level: 1 }, null],
    [record('Good One', text(0)), record('Short', 'oh yeah')],
  );
  assert.match(out, /Absent.*no lyrics/);
  assert.match(out, /Offline.*could not be reached/);
  assert.match(out, /Short.*Not enough Korean to rate/);
  assert.match(out, /entry 5 \(Wrong Level - Nobody\): level/);
  assert.match(out, /entry 6 \(Nobody\): no title/);
  assert.match(out, /Skipped entry 7: not a/);
  assert.match(out, /0 of 1 songs disagree/);
});

test('no cut-offs are suggested when every song is skipped', async (t) => {
  const out = await run(t, [entry('Absent')], []);
  assert.match(out, /No song could be rated/);
  assert.doesNotMatch(out, /intermediate:/);
});
