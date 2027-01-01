import assert from 'node:assert/strict';
import { test } from 'node:test';

import { pickEdition } from '../js/edition.js';
import { grammarIn } from '../js/grammar-ko.js';

/** The patterns noted for `part`, where it sits in `line`. */
function patterns(line, part) {
  const start = line.indexOf(part);
  assert.notEqual(start, -1, `${part} is not in ${line}`);
  return grammarIn({ line, start, end: start + part.length }).map((note) => note.pattern);
}
const check = (cases) => {
  for (const [line, part, ...expected] of cases) assert.deepEqual(patterns(line, part), expected, `${part} in ${line}`);
};

const SEEMS = '-(으)ㄹ 것 같다';
const MIGHT = '-(으)ㄹ지도 모르다';

test('the lines that prompted the notes', () => {
  check([
    ['너가 돌아올 것 같은데', '같은데', SEEMS],
    ['너가 돌아올 것 같은데', '돌아올', SEEMS],
    ['늦었을지도 모르지만, let you know (yeah)', '모르지만', MIGHT],
  ]);
  const line = '늦었을지도 모르지만';
  assert.match(grammarIn({ line, start: 6, end: 10 })[0].meaning, /might/);
});

test('a word outside the pattern gets no note', () => {
  check([['너가 돌아올 것 같은데', '너'], ['늦었을지도 모르지만, let you know', 'know']]);
});

test('spoken spellings and missing spaces', () => {
  check([['비가 올 거 같아', '같아', SEEMS], ['비가 올것같아', '올것같아', SEEMS], ['미친 것 같아', '미친', '-(으)ㄴ/는 것 같다']]);
});

test('other patterns', () => {
  check([
    ['네가 보고 싶어', '보고', '보고 싶다'],
    ['너와 걸어 보고 싶어', '보고', '-고 싶다', '-아/어 보다'],
    ['집에 가고 싶어', '가고', '-고 싶다'],
    ['노래하고 싶어', '노래', '-고 싶다'],
    ['널 잊을 수 없어', '잊을', '-(으)ㄹ 수 없다'],
    ['날 수 있어', '있어', '-(으)ㄹ 수 있다'],
    ['사랑할 수밖에 없어', '사랑할', '-(으)ㄹ 수밖에 없다'],
    ['제발 가지 마', '가지', '-지 마(라)'],
    ['울지마요', '울지마요', '-지 마(라)'],
    ['날 버리지 말아 줘', '버리지', '-지 마(라)'],
    ['돌아오지 않아', '돌아오지', '-지 않다'],
    ['잊지 못해', '잊지', '-지 못하다'],
    ['다 잊어버렸어', '잊어버렸어', '-아/어 버리다'],
    ['떠나 버린 너', '떠나', '-아/어 버리다'],
    ['나를 안아줘', '안아줘', '-아/어 주다'],
    ['한번 말해봐', '말해봐', '-아/어 보다'],
    ['사랑인가 봐', '사랑', '-나/(으)ㄴ가 보다'],
    ['떠날까 봐 두려워', '떠날까', '-(으)ㄹ까 봐'],
    ['네가 웃을 때', '웃을', '-(으)ㄹ 때'],
    ['이제 가야 해', '가야', '-아/어야 하다'],
    ['네가 왔으면 좋겠어', '왔으면', '-(으)면 좋겠다'],
    ['울고 있어', '울고', '-고 있다'],
    ['사랑하게 됐어', '사랑하게', '-게 되다'],
    ['본 적 없는', '본', '-(으)ㄴ 적 없다'],
    ['사랑할 줄 몰라', '몰라', '-(으)ㄹ 줄 모르다'],
    ['네가 올 줄 알았어', '알았어', '-(으)ㄹ 줄 알았다'],
    ['시간이 갈수록', '갈수록', '-(으)ㄹ수록'],
  ]);
});

test('two patterns in one line are both given to the word they share', () => {
  check([['잊을 수 없을 것 같아', '없을', '-(으)ㄹ 것 같다', '-(으)ㄹ 수 없다'], ['잊을 수 없을 것 같아', '같아', '-(으)ㄹ 것 같다']]);
});

test('look-alikes get no note', () => {
  check([
    ['천사 같아', '같아'],
    ['난 몰라', '몰라'],
    ['어디로 갈지도 모르고', '모르고'],
    ['누구를 만날지도 몰라', '몰라'],
    ['별 때문에', '별'],
    ['네가 버린 사랑', '버린'],
    ['내버려 둬', '내버려'],
    ['잃어버린 꿈', '잃어버린'],
    ['누군가 봐', '봐'],
    ['바라봐', '바라봐'],
    ['아버지 말고', '아버지'],
    ['너 아니면 안 돼', '돼'],
    ['사랑해 보고 싶어', '사랑해'],
    ['사랑해 주말에', '사랑해'],
    ['나야 하고 말해', '나야'],
    ['창고 있던 자리', '창고'],
    ['영어 주세요', '영어'],
  ]);
});

test('odd input gives no notes', () => {
  assert.deepEqual(grammarIn({ line: '', start: 0, end: 0 }), []);
  assert.deepEqual(grammarIn({}), []);
});

test('only Korean has notes', () => {
  assert.equal(pickEdition(undefined, 'ko').grammar, grammarIn);
  for (const id of ['fr', 'es', 'en']) assert.equal(pickEdition(id, null).grammar, null);
});
