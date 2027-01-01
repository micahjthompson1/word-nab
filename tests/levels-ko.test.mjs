import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { pickEdition } from '../js/edition.js';
import { grammarIn, grammarLevels } from '../js/grammar-ko.js';
import { CUTOFFS, rateSong } from '../js/level-ko.js';
import { searchSongs } from '../js/lyrics.js';
import { detectLanguage, hasKorean } from '../js/text.js';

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

/** The connectors and patterns of a line, as "pattern level". */
const graded = (line) => grammarLevels(line).map(({ pattern, level }) => `${pattern} ${level}`);
const has = (line, ...expected) => {
  for (const one of expected) assert.ok(graded(line).includes(one), `${one} in ${line}: ${graded(line)}`);
};

test('patterns and connectors have levels', () => {
  has('집에 가고 싶어', '-고 싶다 1');
  has('비가 올 것 같아', '-(으)ㄹ 것 같다 2');
  has('비가 오는데', '-는데 2');
  has('네가 오면', '-(으)면 1');
  has('노래하면서', '-(으)면서 2');
  has('꿈을 꾸듯이', '-듯(이) 3');
  has('눈을 감은 채', '-(으)ㄴ 채 3');
  has('힘들더라도', '-더라도 3');
  assert.deepEqual(graded('그냥 하늘'), []);
  assert.deepEqual(graded(''), []);
});

test('each connector is found', () => {
  const cases = [
    ['-(으)면 1', '손을 잡으면', '너라면 좋아', '그랬으면 해', '네가 없으면', '울면 안아 줄게'],
    ['-(으)니까 1', '네가 좋으니까', '너니까', '비가 왔으니깐'],
    ['-는데 2', '보고 있는데요', '가는데도'],
    ['-(으)면서 2', '웃으면서', '가면서도'],
    ['-다가 2', '길을 걷다가', '하다가도', '생각에 잠겼다가', '널 기다리다가', '그러다가'],
    ['-다가 2', '너를 만나다가', '떠나다가', '지나다가', '끝나다가', '일어나다가', '지내다가', '보내다가', '흐르다가', '부르다가', '모르다가'],
    ['-다가 2', '술을 마시다가', '밤을 헤매다가', '잠들다가', '춤추다가', '편지를 쓰다가'],
    ['-는데 2', '좋은데', '예쁜데', '난 학생인데', '마음이 아픈데', '외로운데요', '아닌데', '착한데도'],
    ['-던 2', '내가 알던 너', '함께했던 날'],
    ['-자마자 2', '보자마자'],
    ['-듯(이) 3', '바람이 스치듯', '아무 일 없었듯이', '밥 먹듯'],
    ['-(으)ㄴ 채 3', '모른 채로', '난 채', '문을 연 채'],
    ['-더라도 3', '멀리 있더라도'],
    ['-도록 3', '닳도록 불러'],
    ['-(으)ㄹ지라도 3', '세상이 변할지라도'],
    ['-았/었더라면 3', '알았더라면'],
  ];
  for (const [expected, ...lines] of cases) for (const line of lines) has(line, expected);
});

test('words that only look like -는데, -다가 or -(으)면 are not graded', () => {
  for (const line of [
    '가운데', '한가운데', '그런데', '그런데도', '근데', '한데 모여', '몇 군데', '아픈 데', '좋은 데 가자',
    '바다가', '수다가', '다가와', '하나다가', '바나나다가', '마루다가',
    '신라면', '사면',
  ]) assert.deepEqual(graded(line), [], line);
});

test('-(으)면서 is not also -(으)면', () => {
  assert.deepEqual(graded('노래하면서'), ['-(으)면서 2']);
});

test('a longer pattern with -(으)면 in it is listed with it', () => {
  has('가면 안 돼', '-(으)면 안 되다 2');
  has('그러면 안 돼', '-(으)면 안 되다 2', '-(으)면 1');
  has('네가 왔으면 좋겠어', '-(으)면 좋겠다 2', '-(으)면 1');
});

test('words that only look like connectors are not graded', () => {
  for (const line of [
    // -(으)면
    '화면 속의 너', '영화 화면', '라면', '컵라면', '가면을 쓴', '내면의 소리', '외면해', '그 장면', '반대편 정면',
    // -(으)니까, -는데, -(으)면서
    '어머니까지', '아닙니까', '그런데 말이야', '그는 데려가', '화면에서',
    // -다가, -던, -자마자
    '바다가 보여', '다가와', '내게 다가가', '던지다', '돌을 던져', '런던', '모던', '혼자 마자',
    // -듯(이), -(으)ㄴ 채
    '따듯한 손', '따듯이 안아', '반듯이', '뿌듯', '산듯', '알 듯 말 듯', '비가 올듯', '우는 듯', '가득 채우다', '빈칸을 채워', '집 한 채',
    // -더라도, -도록
    '도로 위에', '어느 정도로', '그토록',
  ]) assert.deepEqual(graded(line), [], line);
});

test('each pattern is listed once a line', () => {
  assert.deepEqual(graded('오면 가면 하면'), ['-(으)면 1']);
});

test('connectors add no notes to words', () => {
  assert.deepEqual(grammarIn({ line: '비가 오는데', start: 3, end: 6 }), []);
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
  assert.equal(dictionary.level('설레다'), 2);
  assert.equal(dictionary.level('아련하다'), 3);
  assert.equal(dictionary.level('뷁'), null);
  assert.equal(dictionary.level('constructor'), null);
});

test('a word list without levels gives none', async (t) => {
  const dictionary = await load(json('words.fr.json'), t);
  assert.equal(dictionary.level('amour'), null);
});

test('the dictionary tells a list without levels from a word without one', async (t) => {
  const list = { 사랑: [1, ['사랑', 'noun', 'love']], 하늘: [2, ['하늘', 'noun', 'sky']] };
  const older = await load(JSON.stringify({ words: list }), t); // as cached before levels were added
  assert.equal(older.hasLevels, false);
  assert.equal(older.level('사랑'), null);
});

test('a known word whose level is missing from the list has none', async (t) => {
  const list = { 사랑: [1, ['사랑', 'noun', 'love']], 하늘: [2, ['하늘', 'noun', 'sky']] };
  const dictionary = await load(JSON.stringify({ words: list, levels: '1' }), t);
  assert.equal(dictionary.hasLevels, true);
  assert.equal(dictionary.level('사랑'), 1);
  assert.equal(dictionary.level('하늘'), null); // which rateSong counts as 3
});

// A made-up dictionary for rating songs: two-syllable nouns of each level, and 오다 "to come".
const SYLLABLES = [...'갑곡국밥박복북숙족죽'];
const NOUNS = SYLLABLES.flatMap((a) => SYLLABLES.map((b) => a + b));
const EASY = NOUNS.slice(0, 50);
const MIDDLE = NOUNS.slice(50);
const LEVELS = new Map([...EASY.map((w) => [w, 1]), ...MIDDLE.map((w) => [w, 2]), ['오다', 1], ['뿍뿍', null]]);
const stub = { has: (key) => LEVELS.has(key), level: (key) => LEVELS.get(key) ?? null };

// Words the made-up dictionary does not have, no two starting alike.
const UNKNOWN = [...'퓨쿄튜켜'].flatMap((a) => [...'퓨쿄튜켜툐푸'].map((b) => a + b));

/** The words, four to a line. */
const lines = (words) => Array.from({ length: Math.ceil(words.length / 4) }, (_, i) => words.slice(i * 4, i * 4 + 4).join(' '));
// Fixed cut-offs, so that changing CUTOFFS to match rated songs breaks no test.
const FIXED = { intermediate: 0.35, advanced: 0.75 };
const rate = (text, more, cutoffs = FIXED) => rateSong({ text: text.join('\n'), ...more }, stub, cutoffs);
/** The length that makes a song's syllables come at this speed. */
const at = (perMinute, text) => ({ durationMs: (text.join('').match(/[가-힣]/g).length / perMinute) * 60000 });

test('a song of beginner words is level 1', () => {
  assert.deepEqual(rate(lines(EASY.slice(0, 32))), { level: 1, score: 0, reason: '100% beginner words' });
});

test('half beginner and half intermediate words is level 2', () => {
  assert.deepEqual(rate(lines([...EASY.slice(0, 16), ...MIDDLE.slice(0, 16)])), {
    level: 2, score: 0.5, reason: '50% beginner words',
  });
});

test('words the dictionary does not know are level 3', () => {
  assert.deepEqual(rate(lines(UNKNOWN)), { level: 3, score: 2, reason: '0% beginner words' });
});

test('a known word with no level is level 3', () => {
  assert.equal(rate(lines([...EASY.slice(0, 31), '뿍뿍'])).score, 2 / 32);
});

test('the cut-offs in use are in order, and are used when no others are given', () => {
  assert.ok(0 < CUTOFFS.intermediate && CUTOFFS.intermediate < CUTOFFS.advanced);
  const song = { text: lines([...EASY.slice(0, 16), ...MIDDLE.slice(0, 16)]).join('\n') };
  assert.deepEqual(rateSong(song, stub), rateSong(song, stub, CUTOFFS));
});

test('the cut-offs are reached, not only passed', () => {
  const mixed = (middle) => lines([...EASY.slice(0, 40 - middle), ...MIDDLE.slice(0, middle)]);
  assert.equal(rate(mixed(13)).level, 1);
  assert.equal(rate(mixed(14)).level, 2);
  assert.equal(rate(mixed(30)).level, 3);
});

test('other cut-offs can be tried', () => {
  const song = lines([...EASY.slice(0, 16), ...MIDDLE.slice(0, 16)]);
  assert.equal(rate(song, {}, { intermediate: 0.1, advanced: 0.5 }).level, 3);
  assert.equal(rate(song, {}, { intermediate: 0.6, advanced: 0.9 }).level, 1);
});

/** An easy song of 8 lines, the first `count` of them with -는데. */
const withConnector = (count) => lines(EASY.slice(0, 32)).map((line, i) => (i < count ? `${line} 오는데` : line));

test('harder grammar in a quarter of the lines raises the level', () => {
  const song = rate(withConnector(2));
  assert.equal(song.level, 2);
  assert.equal(song.reason, '100% beginner words · some harder grammar');
  assert.equal(rate(withConnector(1)).level, 1);
  // however many lines have it, it raises the level once
  assert.equal(rate(withConnector(8)).level, 2);
});

test('grammar is compared with the level the words give, and never goes past 3', () => {
  const add = (words) => lines(words).map((line) => `${line} 오는데`);
  assert.deepEqual(rate(add([...EASY.slice(0, 16), ...MIDDLE.slice(0, 16)])).level, 2);
  assert.deepEqual(rate(add(UNKNOWN)).level, 3);
  assert.doesNotMatch(rate(add(UNKNOWN)).reason, /grammar/);
});

test('the grammar raise follows the cut-offs tried', () => {
  assert.equal(rate(withConnector(8), {}, { intermediate: 0, advanced: 0.9 }).level, 2);
});

test('a fast song with simple words is still level 1', () => {
  const song = lines(EASY.slice(0, 32));
  assert.deepEqual(rate(song, at(300, song)), { level: 1, score: 0.05, reason: '100% beginner words · fast' });
});

test('speed settles a song close to a cut-off', () => {
  const song = lines([...EASY.slice(0, 28), ...MIDDLE.slice(0, 12)]); // 0.3
  assert.equal(rate(song, at(150, song)).level, 1);
  assert.equal(rate(song, at(201, song)).level, 2);
  const near = lines([...EASY.slice(0, 26), ...MIDDLE.slice(0, 14)]); // 0.35
  assert.equal(rate(near, at(109, near)).level, 1);
  assert.match(rate(near, at(109, near)).reason, / · slow$/);
});

test('speed is unknown without the length', () => {
  assert.doesNotMatch(rate(lines(EASY.slice(0, 32))).reason, /fast|slow/);
  assert.doesNotMatch(rate(lines(EASY.slice(0, 32)), { durationMs: 0 }).reason, /fast|slow/);
});

test('speed is unknown when under 80% of the lines are Korean', () => {
  const song = lines(EASY.slice(0, 32));
  assert.match(rate([...song, 'oh yeah', 'oh yeah'], at(300, song)).reason, /fast/);
  assert.doesNotMatch(rate([...song, 'oh yeah', 'oh yeah', 'oh yeah'], at(300, song)).reason, /fast|slow/);
});

test('repeating a chorus does not change the vocabulary', () => {
  const song = lines([...EASY.slice(0, 16), ...MIDDLE.slice(0, 16)]);
  const chorus = song.slice(-2);
  const repeated = rate([...song, ...Array(10).fill(chorus).flat()]);
  assert.deepEqual(repeated, { level: 2, score: 0.45, reason: '50% beginner words · repetitive' });
});

test('speed and repetition together move the score by 0.05 at most', () => {
  const song = [...lines(EASY.slice(0, 32)), ...lines(EASY.slice(0, 32))];
  assert.equal(rate(song, at(100, song)).score, -0.05);
  assert.equal(rate(song, at(300, song)).score, 0);
});

test('ad-libs are not words', () => {
  const song = lines([...EASY.slice(0, 16), ...MIDDLE.slice(0, 16)]);
  const sung = [...song, '우우 워어어', '라라라', '뚜뚜뚜 음음', '예에 워우 으음'];
  assert.deepEqual(rate(sung), rate(song));
});

test('a known word spelled like an ad-lib still counts', () => {
  const dictionary = { has: (key) => key === '우아' || stub.has(key), level: (key) => (key === '우아' ? 3 : stub.level(key)) };
  const text = lines([...EASY.slice(0, 31), '우아']).join('\n');
  assert.equal(rateSong({ text }, dictionary).score, 2 / 32);
});

/** The score of an easy song of 31 words and these, where the dictionary also has \`extra\` at level 3. */
const scoreWith = (words, extra = []) => {
  const dictionary = { has: (key) => extra.includes(key) || stub.has(key), level: (key) => (extra.includes(key) ? 3 : stub.level(key)) };
  return rateSong({ text: [...lines(EASY.slice(0, 31)), words].join('\n') }, dictionary).score;
};

test('grammar cut off by a space is not a word', () => {
  assert.equal(scoreWith('텐데 을 인데 뿐이야'), 0);
});

test('an ad-lib syllable repeated is an ad-lib even where it is a word', () => {
  assert.equal(scoreWith('아아 오오', ['아아', '오다']), 0);
});

test('one ad-lib syllable, or different ones, can still be a word', () => {
  for (const word of ['아', '나', '나라', '우리']) assert.equal(scoreWith(word, [word]), 2 / 32, word);
});

test('more sung sounds are ad-libs, unless they are words', () => {
  assert.equal(scoreWith('뚜루루 두비두 랄라 따라 빠빠라'), 0);
  for (const word of ['따라', '비두', '두두']) assert.equal(scoreWith(word, [word]), 2 / 32, word);
});

test('particles on an English word are not words', () => {
  const english = 'love처럼 Seoul에서 style로 you에게 you와 baby가 Mr.처럼 lovin\'에 lovin’에';
  assert.equal(scoreWith(english, ['오다', '가다']), 0);
  assert.equal(scoreWith('love 가', ['가다']), 2 / 32);
  // nor do they make a line Korean enough to count
  assert.equal(rate([...lines(EASY.slice(0, 20)), 'love처럼']).level, null);
});

test('ad-lib lines do not thin out the harder grammar', () => {
  assert.equal(rate([...withConnector(2), '우우', '라라라']).level, 2);
});

test('ad-lib lines do not make a song repetitive', () => {
  const song = lines(EASY.slice(0, 32));
  assert.equal(rate([...song, ...Array(8).fill('우우')]).reason, '100% beginner words');
});

test('ad-lib lines do not make up the Korean a song needs', () => {
  for (const line of ['우우 yeah', '아아', '텐데', 'love처럼']) {
    assert.equal(rate([...lines(EASY.slice(0, 20)), line]).level, null, line);
  }
});

test('ad-lib syllables still count towards the speed', () => {
  const song = lines(EASY.slice(0, 32));
  const sung = [...song, ...Array(8).fill('우우우우우우우우')];
  assert.match(rate(sung, at(201, sung)).reason, /fast/);
});

test('lines that differ only in punctuation and spacing are the same line', () => {
  const song = lines(EASY.slice(0, 32));
  const again = song.map((line) => `${line.replace(' ', '')}!`);
  assert.match(rate([...song, ...again]).reason, /repetitive/);
  assert.equal(rate([...lines(EASY.slice(0, 20)), `${lines(EASY.slice(0, 20))[0]}...`]).level, null);
});

test('one unknown word with different particles counts once', () => {
  assert.equal(rate(lines([...EASY.slice(0, 30), '윤슬이', '윤슬을'])).score, 2 / 31);
});

test('too little Korean gives no level', () => {
  const none = { level: null, score: null, reason: 'Not enough Korean to rate' };
  const english = Array.from({ length: 30 }, (_, i) => `I keep on walking home tonight ${i}`);
  assert.deepEqual(rate([...english, ...lines(EASY.slice(0, 12))]), none);
  assert.deepEqual(rate([]), none);
  assert.deepEqual(rate(lines(EASY.slice(0, 20))), none); // 5 lines
  assert.deepEqual(rate([...lines(EASY.slice(0, 19)), EASY[0], EASY[1]]), none); // 19 words
  assert.equal(rate([...lines(EASY.slice(0, 20)), EASY[0]]).level, 1); // 6 lines, 20 words
});

test('only the Korean edition rates songs', () => {
  assert.equal(pickEdition('ko').rate, rateSong);
  for (const id of ['fr', 'es', 'en']) assert.equal(pickEdition(id).rate, null, id);
});

/** A localStorage that lasts for one test. */
function stubStorage(t) {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const items = new Map();
  const value = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, text) => items.set(key, text),
    removeItem: (key) => items.delete(key),
  };
  Object.defineProperty(globalThis, 'localStorage', { value, configurable: true, writable: true });
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  });
  return items;
}

let visits = 0;
/** song-levels.js as the next visit loads it, with only what was stored. */
const nextVisit = () => import(`../js/song-levels.js?visit=${++visits}`);

test('a level chosen by hand is kept until it is cleared', async (t) => {
  const items = stubStorage(t);
  const song = { artist: 'Nobody', title: 'Test Song' };
  const first = await nextVisit();
  assert.equal(first.chosenLevel(song), null);
  first.chooseLevel(song, 3);
  assert.equal(first.chosenLevel(song), 3);
  assert.deepEqual([...items.keys()], ['wordnab.levels']);

  const second = await nextVisit();
  assert.equal(second.chosenLevel(song), 3);
  assert.equal(second.chosenLevel({ artist: 'Nobody', title: 'Another' }), null);
  second.chooseLevel(song, null);
  assert.equal(second.chosenLevel(song), null);
  assert.equal((await nextVisit()).chosenLevel(song), null);
});

test('capitals do not make it a different song', async (t) => {
  stubStorage(t);
  const { chosenLevel, chooseLevel } = await nextVisit();
  chooseLevel({ artist: 'NOBODY', title: 'Test Song' }, 1);
  assert.equal(chosenLevel({ artist: 'Nobody', title: 'test song' }), 1);
});

test('stored levels that make no sense are ignored', async (t) => {
  const items = stubStorage(t);
  const song = { artist: 'Nobody', title: 'Test Song' };
  (await nextVisit()).chooseLevel(song, 2);
  const [name] = items.keys();
  for (const stored of ['null', '[]', '"2"', '{"nobody|test song":7}']) {
    items.set(name, stored);
    assert.equal((await nextVisit()).chosenLevel(song), null, stored);
  }
});

test('a song found by search has its length', async (t) => {
  const record = { id: 1, trackName: 'Test Song', artistName: 'Nobody', plainLyrics: 'a line for the test' };
  const records = [{ ...record, duration: 215 }, { ...record, id: 2, plainLyrics: 'another line for it' }];
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(records)));
  const songs = await searchSongs('test song');
  assert.deepEqual(songs.map((song) => song.durationMs), [215000, undefined]);
});

test('a song has Korean in it however little there is', () => {
  const sparse = 'oh oh\n나는 너를 봐\nyeah';
  assert.deepEqual(detectLanguage(sparse).shares, {}); // too little to name its language
  for (let i = 0; i < 3; i++) assert.equal(hasKorean(sparse), true); // the same answer every time
  assert.equal(hasKorean('I keep on walking home\nand you are not there'), false);
  assert.equal(hasKorean('[후렴]\nI keep on walking home'), false);
  assert.equal(hasKorean(''), false);
});
