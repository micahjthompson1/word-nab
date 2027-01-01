import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { grammarIn, grammarLevels } from '../js/grammar-ko.js';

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
