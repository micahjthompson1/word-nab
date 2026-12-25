import assert from 'node:assert/strict';
import { test } from 'node:test';

import { korean } from '../js/lang-ko.js';
import { pickEdition } from '../js/edition.js';
import { detectLanguage, extractWords, looksForeign, wordsInLine } from '../js/text.js';
import { readFileSync } from 'node:fs';

const LEMMAS = new Set(`사랑 사랑하다 마음 눈 비 밤 별 나 너 우리 그대 누구 것 무엇 다시 이제 어제 하늘 바다 노래 시작 하루 차 여기 생각 도 집 말 길 꿈 꿈꾸다 친구 곁 손 가 해 시간
  하다 가다 오다 보다 보이다 주다 되다 있다 없다 살다 알다 모르다 걷다 듣다 들다 울다 웃다 먹다 잡다 믿다 잊다 떠나다 아프다 슬프다 예쁘다 아름답다 외롭다 춥다 그립다 부르다 흐르다 만들다 쓰다 크다 좋다 싶다 같다
  낫다 짓다 그리다 기다리다 버리다 그렇다 하얗다 파랗다 배우다 마시다 켜다 피다 아니다 말다 내리다 빛나다 돌아오다 지키다 원하다 행복하다 바꾸다 놓다 찾다 싣다 갈다 줄다 싫다 돕다 생각하다 느끼다`.split(/\s+/));
const known = (word) => LEMMAS.has(word);
const keys = (line) => wordsInLine(line, known, korean).map((hit) => hit.key);

function check(cases) {
  for (const pair of cases.trim().split(/\s+/)) {
    const [form, expected] = pair.split('/');
    assert.deepEqual(keys(form), expected.split('+'), form);
  }
}

test('particles are taken off nouns', () => {
  check('사랑을/사랑 사랑은/사랑 마음이/마음 마음속에/마음 눈을/눈 별처럼/별 바다로/바다 길로/길 그대에게/그대 친구들이/친구 하늘에서/하늘 꿈이야/꿈 비가/비 하루만/하루 너까지/너 밤에/밤 차가/차');
});

test('contracted pronouns are opened up', () => {
  check('난/나 널/너 내가/나 네가/너 우린/우리 그댈/그대 누가/누구 뭘/무엇 이젠/이제 다신/다시 어젠/어제');
});

test('regular verb and adjective endings', () => {
  check(`사랑해/사랑하다 사랑했어요/사랑하다 사랑하는/사랑하다 사랑한다고/사랑하다 사랑할게/사랑하다 사랑합니다/사랑하다 사랑하지만/사랑하다 사랑하니까/사랑하다
    먹어/먹다 먹었던/먹다 먹으면/먹다 먹고/먹다 잡아줘/잡다 믿을게/믿다 잊어버려/잊다 잊지마/잊다 떠나지/떠나다 떠났어/떠나다 가줘요/가다 갑니다/가다 갔는데/가다 봤어/보다 와줘/오다
    배워/배우다 마셔/마시다 기다릴게/기다리다 기다려줘/기다리다 기다렸어/기다리다 그려/그리다 켜줘/켜다 됐어/되다 바꿔/바꾸다 피었네/피다 돌아와/돌아오다 빛나는/빛나다 지켜줄게/지키다 원해/원하다 찾아가/찾다 느껴/느끼다 하겠어/하다 놓을/놓다`);
});

test('stems that change before an ending', () => {
  check(`들어/듣다 들었어/듣다 걸어/걷다 걸으며/걷다 아름다운/아름답다 외로워/외롭다 추운/춥다 추우면/춥다 그리워/그립다 그리운/그립다 몰라/모르다 몰랐어/모르다 불러/부르다 흘러/흐르다
    아파/아프다 아팠어/아프다 슬퍼/슬프다 예뻐/예쁘다 예쁜/예쁘다 써줘/쓰다 나아/낫다 지은/짓다 하얀/하얗다 파란/파랗다 그랬어/그렇다
    아는/알다 사는/살다 만드는/만들다 만들어/만들다 만들/만들다 우는/울다 울지마/울다 아세요/알다 모르는/모르다`);
});

test('respectful forms', () => {
  check('가시는/가다 오셨어/오다 기다리세요/기다리다 믿으시나요/믿다');
});

test('look-alikes: a verb form is not taken for a short noun', () => {
  check('가고/가다 가는/가다 해도/하다 가면/가다 말고/말다 말을/말 비는/비 바다는/바다 생각하고/생각하다 줄게요/주다 갈게/가다 싫어서/싫다 싶어서/싶다 도와/돕다 겁니다/것 여기서/여기');
});

test('a noun with 하다 or 되다 gives the noun when the verb is not listed', () => {
  check('노래하는/노래 시작됐어/시작 노래해/노래');
});

test('missing spaces', () => {
  check('너를사랑해/너+사랑하다 하늘바다/하늘+바다');
});

test('unknown words, letters and English are left alone', () => {
  assert.deepEqual(keys('ㅋㅋㅋ oh yeah 뷁뷁'), []);
});

test('the highlight covers the noun without its particle, or the whole verb form', () => {
  const [noun, verb] = wordsInLine('사랑을 믿었어', known, korean);
  assert.deepEqual([noun.start, noun.end, noun.elided], [0, 2, false]);
  assert.deepEqual([verb.start, verb.end, verb.elided], [4, 7, true]);
});

test('a song in Hangul is Korean, also with English hooks', () => {
  assert.equal(detectLanguage('나는 오늘 밤 너를 생각해 다시 돌아와 내 곁에').primary, 'ko');
  const mixed = detectLanguage('너를 사랑해 baby I love you\n오늘 밤 너와 나 the night is all we need\n다시 돌아와 my love');
  assert.ok(mixed.shares.ko >= 0.3);
  assert.equal(detectLanguage('the night is all we need and you know that I love you').primary, 'en');
  assert.equal(looksForeign('I love you 너를 사랑해', 'ko'), false);
  assert.equal(looksForeign('I love you and you know it', 'ko'), true);
});

test('the Korean edition: words and hand-picked phrases, no lists', () => {
  const edition = pickEdition(undefined, 'ko');
  assert.equal(edition.id, 'ko');
  assert.equal(edition.functions, null);
  assert.deepEqual(edition.phrases, []);
  assert.equal(edition.sharedPrefix, pickEdition(undefined, 'fr').sharedPrefix);
});

const { words } = JSON.parse(readFileSync(new URL('../data/words.ko.json', import.meta.url)));
const has = (word) => Object.hasOwn(words, word);

test('the word list reads made-up lyric lines correctly', () => {
  const read = (line) => extractWords(line, has, korean).map((w) => w.display).join(' ');
  const cases = {
    '나는 오늘도 너를 기다려': '나 오늘 너 기다리다',
    '밤하늘의 별들이 우리를 비추네': '밤하늘 별 우리 비추다',
    '네가 없는 하루가 너무 길어': '너 없다 하루 너무 길다',
    '비가 내리면 생각나는 사람': '비 내리다 생각나다 사람',
    '아무 말도 하지 마 그냥 안아줘': '아무 말 하다 말다 그냥 안다',
    '눈을 감으면 들리는 목소리': '눈 감다 들리다 목소리',
    '다시 태어나도 너만 사랑할 거야': '다시 태어나다 너 사랑하다 것',
    '차가운 바람에 흔들리는 꽃잎처럼': '차갑다 바람 흔들리다 꽃잎',
    '손을 잡고 걸었던 그 길을 기억해': '손 잡다 걷다 그 길 기억하다',
    '울지 마 내가 곁에 있을게': '울다 말다 나 곁 있다',
    '잊으려 해도 자꾸 떠올라': '잊다 하다 자꾸 떠오르다',
    '꿈속에서라도 보고 싶어요': '꿈속 보다 싶다',
  };
  for (const [line, expected] of Object.entries(cases)) assert.equal(read(line), expected, line);
});

test('every meaning is real English, and song words are there', () => {
  for (const [word, [rank, ...readings]] of Object.entries(words)) {
    assert.ok(rank > 0 && readings.length, word);
    for (const [, , meaning] of readings) assert.match(meaning, /^[^가-힣#]*[A-Za-z]/, word);
  }
  for (const word of ['사랑', '이별', '눈물', '설레다', '그립다', '별빛', '첫눈', '운명', '영원히', '입술']) assert.ok(has(word), word);
});

test('daily life ranks above hospital and crime drama, and slang is included', () => {
  const rank = (word) => words[word][0];
  for (const [everyday, screen] of [['배고프다', '환자'], ['지하철', '수술'], ['편의점', '살인'], ['주말', '대통령'], ['밥', '경찰']]) {
    assert.ok(rank(everyday) < rank(screen), `${everyday} before ${screen}`);
  }
  for (const word of ['나', '너', '하다', '있다', '것']) assert.ok(rank(word) <= 20, word);
  for (const word of ['헐', '대박', '카톡', '남친', '알바']) assert.ok(has(word), word);
});
