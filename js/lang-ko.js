// Korean spelling rules: how the words in a lyric map to dictionary words.
// Pure functions with no browser APIs (see text.js for how they are used).
//
// Korean glues grammar onto the end of a word, so one word has dozens of
// spellings, and hardly any of them is the one in the dictionary:
//   사랑을, 사랑은, 사랑만          → 사랑     noun + particle
//   사랑해, 사랑했어요, 사랑하는     → 사랑하다  verb + endings
//   아름다운, 몰라, 들었어          → 아름답다, 모르다, 듣다   (the stem changes too)
// Each spelling is taken apart in every way the grammar allows, and the first
// way that ends in a word of the word list is used.

const words = (list) => new Set(list.trim().split(/\s+/));

// ---- Syllables. A written syllable is a first consonant, a vowel and
// possibly a final consonant, and endings can add or change that final.

const FIRST = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const VOWEL = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const FINAL = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

const isSyllable = (char) => char >= '가' && char <= '힣';
function take(char) {
  const code = char.charCodeAt(0) - 0xac00;
  return [FIRST[Math.floor(code / 588)], VOWEL[Math.floor((code % 588) / 28)], FINAL[code % 28]];
}
const put = (first, vowel, final = '') =>
  String.fromCharCode(0xac00 + (FIRST.indexOf(first) * 21 + VOWEL.indexOf(vowel)) * 28 + FINAL.indexOf(final));
const finalOf = (text) => take(text.at(-1))[2];
/** The text with the final consonant of its last syllable replaced. */
function withFinal(text, final) {
  const [first, vowel] = take(text.at(-1));
  return text.slice(0, -1) + put(first, vowel, final);
}

// ---- Words to look up before anything else: contractions, and short
// spellings that could be several words, given here as the one songs mean.

// Grammar on its own, cut off by a space in the lyric: no word at all.
const NOTHING = words('은 는 을 를 의 에 인 인데 입니다 입니까 이라 이라고 라고 라는 이란 이야 이지 이다 텐데 테니 뿐 뿐이야');

const FIXED = new Map(
  `
  나:난,날,내,내가,나를,내게,나는,나도,나의,나만,나에게,나와,나야,내겐,나라면,나라서
  너:넌,널,네,네가,니가,너를,네게,너는,너도,너의,너만,니,너에게,너와,너야,너라는,너란,네겐,너라면,너라서
  저:전,제,제가,절,저는,저를,제게,제겐,저에게
  우리:우린,우릴
  그대:그댄,그댈
  누구:누가,누군가의,누굴,누군,누군지,누구든,누구든지
  무엇:뭐,뭘,뭔,뭐가,뭐야,뭐라고,뭐라,뭔데,무얼,뭔지,뭐지,뭐든,뭐든지,뭐요,뭐예요,뭐라도,뭐하고,뭐하는,뭐해
  이것:이건,이걸,이게
  그것:그건,그걸,그게
  저것:저건,저걸,저게
  것:건,걸,게,거,거야,거예요,거죠,거니까,거라고,거라면,거지,거란,거라,거고,거니,거냐,건가,건가요,건지,건데,건데요,걸까,걸까요,걸요,겁니다,겁니까,거겠지,거잖아,게요,거든
  여기:여긴,여길,여기서
  거기:거긴,거길,거기서
  저기:저길,저기서
  어디:어딜,어딘가,어디서,어딘지,어딨어
  혼자:혼자서
  둘:둘이,둘이서
  이런:이런거,이런게
  그런:그런거,그런게
  때:때면,땐,때론
  모든:모든걸,모든게,모든것
  그리고:그리곤
  돕다:도와,도울
  말:말야
  어떡하다:어떡해,어떡하죠,어떡하지
  입다:입은,입을
  남다:남은,남을
  낮다:낮은
  적다:적은
  참다:참을,참은
  품다:품은,품을
  안다:안은,안을
  녹다:녹은
  속다:속은
  하다:해,한,할,함,하는,하고,하지,해도,해서,해요,하면,하네,했던,해줘,해봐,한다,한다고,하던,하게,해야,해야지,해야만,해야해,해라,해줄게,해주는,해줄,해준,했지만,해봤어
  있다:있어,있는,있을,있던,있지,있네,있고
  없다:없어,없는,없을,없던,없지,없네,없고
  가다:가,간,갈,가는,가고,가지,가도,가면,가네,가자,가요,가서,갔어,갔던,가줘,가던,가게,가야
  오다:와,온,올,오는,오고,오지,와도,오면,오네,와요,와서,왔어,와줘,왔던,오던
  보다:봐,본,볼,보는,보고,보지,봐도,보면,보네,보자,봐요,봤어,봐줘,보던,보니
  보이다:보여,보여줘,보여줄,보이는,보인,보일
  주다:줘,준,줄게,주는,주고,주지,줘도,주면,줘요,줬어,줄래
  되다:돼,된,될,되는,되고,되지,돼도,되면,돼요,됐어
  살다:사는,산다,살아
  알다:아는,안다,알아,알고
  걷다:걸어,걸어가,걸어요,걸었어,걷는,걸으며
  걸어가다:걸어가는
  듣다:들어,들어봐,들어요,들어도,들었어,들은,들을
  울다:우는,운다,울어,울고,울지
  웃다:웃어,웃는,웃고
  자다:자,잔,잘래,자는,자고
  지다:져,지는,진
  크다:커,큰
  쓰다:써,쓴,쓰는
  타다:타,탄,타는,타고
  떠나다:떠나,떠나가,떠나는,떠난
  말다:마,말아,말아요,마요,말고,마라
  싶다:싶어,싶은,싶다고,싶었어
  같다:같아,같은
  어떻다:어때,어떨까
  그렇다:그랬어,그런지
  아니다:아냐,아닌,아니야,아닌데,아니라,아니에요,아닐까
  어제:어젠
  이제:이젠
  다시:다신
  좋다:좋아,좋은,좋을
  좀:쫌
  서로:서롤
  모두:모둔,모둘
  하나:하난,하날
  `
    .trim()
    .split('\n')
    .flatMap((line) => {
      const [word, forms] = line.trim().split(':');
      return forms.split(',').map((form) => [form, word]);
    }),
);

// ---- Nouns

// Particles, by what they may follow: V a vowel, C a consonant, L a vowel or ㄹ.
const PARTICLES = new Map();
const particles = (rule, list) => words(list).forEach((p) => PARTICLES.set(p, rule));
particles('C', '은 을 이 과 이랑 이나 이여 이든 아 으로 으로부터 으론 으로만 으로는 으로도');
particles('V', '는 를 가 와 랑 나 라 라고 라도 라면 라는 란 야 예요 에요 죠 지 지만 니까 고 며 여 였다 였어 였던 였지 였나 네 다 든 잖아');
particles('L', '로 로부터 론 로만 로는 로도');
particles('', `이라 이라고 이라도 이라면 이라는 이란 이야 이에요 이죠 이지 이지만 이니까 이고 이며 이었다 이었어 이었던 이었지 이었나 이네 이다 인 인데 인가 인지 인걸 일 일까 일지 일뿐 입니다 입니까 이잖아 이기에 이네요 네요 이군요 군요 인가요 일까요 이구나 구나 이니 이냐 요
  의 에 에게 에서 에게서 에는 에도 에만 에서는 에서도 에선 에게는 에게도 에겐 엔 한테 한테서 한테는 한텐 께 께서 도 만 만은 만이 만을 만의
  만으로 만큼 만큼은 만큼이나 까지 까지도 까지는 까진 부터 부터는 마저 마저도 조차 조차도 밖에 밖엔 처럼 처럼은 보다 보다도 보다는 보단 같이 같은 같아 같아요 마다
  대로 뿐 뿐이야 뿐인 뿐이고 뿐인데 이라서 들 들이 들은 들을 들의 들도 들과 들에 들에게 들아 들만 들로 들처럼 들까지 하고 하고는 씨 님 님아 속 속에 속에서 속의 속으로 안에 안에서 위에 위로 위에서 앞에 앞에서 뒤에 옆에 곁에 끝에 때 때문에 없이 없는 없어`);

function fits(noun, rule) {
  const final = finalOf(noun);
  return !rule || (rule === 'C' ? final !== '' : rule === 'V' ? final === '' : final === '' || final === 'ㄹ');
}

// Particles stack: 꿈속-에서-라도, 너-에게-만-은.
const STACKED = /^(에서|에게서|에게|에|한테|까지|부터|처럼|만큼|으로|로)(라도|이라도|도|는|만|만은|만이|만의|조차|까지|부터|의|요|야|이야|인|인지|뿐)$/;

function isParticle(noun, rest) {
  if (PARTICLES.has(rest)) return fits(noun, PARTICLES.get(rest));
  const [, first] = STACKED.exec(rest) ?? [];
  return first !== undefined && fits(noun, PARTICLES.get(first));
}

const isVerb = (word) => word.length > 1 && word.endsWith('다');

/** 사랑을 → 사랑. Longest noun first. Returns the noun and how much of the text it covers. */
function noun(text, known) {
  if (known(text)) return { key: text, length: text.length };
  for (let i = text.length - 1; i > 0; i--) {
    const head = text.slice(0, i);
    const rest = text.slice(i);
    if (!known(head) || !isParticle(head, rest)) continue;
    // "가고" is 가다 (go), not 가 (edge) + 고; "생각하고" is 생각하다, not 생각 + 하고.
    if (VERB_LIKE.has(rest) && known(`${head}다`) && !NOT_VERBS.has(`${head}다`)) continue;
    if (OPEN_VERB_LIKE.has(rest) && !finalOf(head) && known(`${head}다`) && !NOT_VERBS.has(`${head}다`)) continue;
    if (rest.startsWith('하고') && known(`${head}하다`)) continue;
    if (i === 1 && (rest === '아' || rest === '지' || rest === '네')) continue;
    return { key: head, length: i };
  }
  // 어젠 = 어제 + 는, 그댈 = 그대 + 를
  if (text.length > 1 && (finalOf(text) === 'ㄴ' || finalOf(text) === 'ㄹ')) {
    const open = withFinal(text, '');
    if (known(open) && !isVerb(open)) return { key: open, length: text.length, changed: true };
  }
  return null;
}
const VERB_LIKE = words('는 고 나 네 니 지 다 든 며 자 라 라고 던 면 니까 지만 죠 란 라면 라는 잖아');
const OPEN_VERB_LIKE = words('도 서 야 요 인 일');
const NOT_VERBS = words('바다 수다 판다 나이다'); // nouns that happen to end like a verb

// ---- Verbs and adjectives

// What can follow a stem directly (먹-고, 가-지만).
const AFTER_STEM = new RegExp(
  `^(?:${`
  고 고서 고선 고도 고는 고파 고픈 고파요 곤 고만 고요 고싶어 고싶은 고싶다 고있어 고있는
  지 지마 지마요 지만 지는 지도 진 질 지요 죠 지않아 지않는 지않을 지못해 지않고 지말고 지말아 지마라 지못한
  게 게요 게도 거나 거든 거든요 거라 거야 길 기 기에 기만 기도 기는 기가 기를 긴 기로 기까지 기엔 기전에
  네 네요 는 는데 는데도 는지 는가 는걸 는걸요 는게 는거야 는건 는지도 는구나 는다 는다고 는다면 는다는 는대 는다해도 느냐 니 냐 나 나요 나봐
  다 다가 다가도 다간 다고 다고요 다면 다는 다니 다해도 던 던데 던지 던가 더라 더니 더라도 든 든지 듯 듯이 듯한 도록 자 자고 자마자 자면 자는 잖아 잖아요 습니다 습니까 소 소서 구나 군 군요
  `.trim().split(/\s+/).join('|')})$`,
);
// What can follow a stem ending in a vowel or ㄹ, or 으 after any other stem (가-면, 먹-으면).
const AFTER_EU =
  /^(?:면|면서|면서도|며|면요|면은|면은요|니|니까|니까요|러|려|려고|려는|려해|려면|려다|려나|려던|리|리라|리니|리오|세요|셔요|시|신|실|시는|시면|시고|시던|셨|셨어|셨던|소서|십시오|라|라고|라는|오|나|므로|련다|련|렴|려무나)$/;
// What can follow a final ㄴ, ㄹ, ㅂ, ㅁ added to the stem (간, 갈게, 갑니다, 감).
const AFTER_FINAL = {
  ㄴ: /^(?:|다|다고|다면|다는|다며|다해도|다네|다더니|데|데도|데요|지|지도|지요|가|가요|걸|걸요|대|대도|대요|채|채로|듯|들|적|건|게|거|거야|거니|거죠|것|이|날|날의|날에|밤|사람|척|줄|만큼)$/,
  ㄹ: /^(?:|게|게요|까|까요|까봐|래|래요|수록|지|지도|지라도|지는|지언정|거야|거예요|거에요|거라고|거라는|거라|거란|거니까|거니|거면|거죠|걸|건|건데|거|게요|텐데|테니|테니까|테야|테고|때|때면|때까지|때마다|땐|땐가|때가|수|수가|수도|수는|수만|순|뿐|만큼|만한|줄|뻔|듯|듯이|듯한|리|리가|리없어|라|란|려고|겐|껄|께|께요|꺼야|꺼에요)$/,
  ㅂ: /^(?:니다|니까|시다|니다만)$/,
  ㅁ: /^(?:|이|을|은|도|만|의|에|과|으로|속에)$/,
};
// What can follow the form in 아/어 (사랑해-요, 먹어-도, 가-서).
const AFTER_A = /^(?:|요|서|서요|선|서도|서는|서야|도|도요|야|야지|야만|야해|야돼|야하는|야할|야겠어|야겠다|야죠|라|다|다가|다오|만|나|준|줄|줄게|줄게요|줄래|주|주는|주고|주던|주세요|줘|줘요|줘서|줬어|줬던|줬|주면|주지|주네|주길|주오|봐|봐요|봐도|봤어|봤자|볼|볼까|볼게|보자|보고|보는|본|보면|보네|보니|버려|버렸|버렸어|버린|버릴|버리고|버리는|버리면|져|져요|져가|져도|졌|졌어|졌네|졌다|졌던|진|질|지는|지고|지네|지면|진다|간|갈|가|가는|가고|가네|가면|갔|갔어|가자|가도|가요|온|올|와|와요|오는|오고|왔|왔어|왔던|와도|오네|오면|놓|놓고|놓은|놔|둬|두고|둘|둔|있는|있어|있던|있을|있고|있네|내|낸|낼|대는|대|댄|하는|하고|하지|한|할|해|했|했어|했던)$/;
// What can follow a past form (했-어, 먹었-던) or 겠.
const AFTER_PAST = /^(?:|어|어요|어도|어서|어야|어야지|어야만|었어|었던|었는데|었지|었다|었네|었|음|음을|음에도|던|던가|던걸|던건|던데|던거야|던지|다|다고|다가|다면|다는|다네|다며|다해도|네|네요|지|지만|지요|죠|는데|는데도|는지|는가|는지도|는걸|나|나요|나봐|니|냐|냐고|고|을|을까|을까요|을지|을지도|을텐데|을때|을땐|을거야|을걸|으면|으면서|으니|으니까|으며|으나|으리|으리라|습니다|습니까|잖아|잖아요|거든|거든요|구나|군|군요|기에|기를|기|더니|더라면|더라|더라도|었더라면|단|단다|대|대요|소|듯|듯이)$/;

// The few stems whose ㄷ turns into ㄹ (들어 → 듣다) and whose ㅅ drops (지어 → 짓다).
const D_STEMS = words('듣 걷 묻 싣 깨닫 엿듣 일컫');
const S_STEMS = words('낫 짓 붓 잇 긋 젓 퍼붓 뒤잇');
const REU_STEMS = words('따르 들르 치르 다다르 잇따르');
// 갈게 is 가다 far more often than 갈다, though both are possible.
const OPEN_FIRST = words('갈 쓸 필 잘 탈 줄');

/** Stems that the 아/어 form `text` can come from: 해 → 하, 들어 → 들, 듣. */
function* stemsOfA(text) {
  const last = text.at(-1);
  const head = text.slice(0, -1);
  const [first, vowel, final] = take(last);
  if (final) return;
  const before = head && take(head.at(-1));

  if (first === 'ㅇ' && (vowel === 'ㅏ' || vowel === 'ㅓ') && head) {
    if (before[2] === 'ㄹ' && D_STEMS.has(withFinal(head, 'ㄷ'))) yield withFinal(head, 'ㄷ'); // 들어 → 듣다
    if (before[2]) yield head; // 먹어, 잡아
    else {
      if (S_STEMS.has(withFinal(head, 'ㅅ'))) yield withFinal(head, 'ㅅ'); // 나아 → 낫다, 지어 → 짓다
      yield head; // 되어, 피어
    }
  }
  if (first === 'ㅇ' && head && !before[2] && (vowel === 'ㅝ' || vowel === 'ㅘ')) yield withFinal(head, 'ㅂ'); // 추워 → 춥다
  if (first === 'ㅇ' && vowel === 'ㅕ' && before?.[1] === 'ㅏ' && head.endsWith('하')) yield head; // 하여

  const back = { ㅘ: ['ㅗ'], ㅝ: ['ㅜ'], ㅕ: ['ㅣ', 'ㅕ'], ㅙ: ['ㅚ', 'ㅙ'], ㅞ: ['ㅞ'], ㅐ: ['ㅐ'], ㅔ: ['ㅔ'], ㅏ: ['ㅏ'], ㅓ: ['ㅓ'] }[vowel] ?? [];
  if (first === 'ㅎ' && vowel === 'ㅐ') yield `${head}하`;
  if (vowel === 'ㅏ' || vowel === 'ㅓ') {
    if (first === 'ㄹ' && before?.[2] === 'ㄹ') {
      yield `${withFinal(head, '')}르`; // 몰라 → 모르다, 불러 → 부르다
    }
    yield head + put(first, vowel); // 가, 서, 떠나
    // 르 doubles its ㄹ (잘라, not 자라), except in these few
    if (first !== 'ㄹ' || !head || REU_STEMS.has(`${head}르`)) yield head + put(first, 'ㅡ'); // 아파 → 아프다, 써 → 쓰다
  } else for (const v of back) yield head + put(first, v);
  if (head && (vowel === 'ㅐ' || vowel === 'ㅒ')) {
    yield head + put(first, 'ㅓ', 'ㅎ'); // 그래 → 그렇다
    yield head + put(first, 'ㅏ', 'ㅎ'); // 파래 → 파랗다
  }
}

/** Stems written `text` before an ending that starts with ㄴ, ㄹ, ㅂ or ㅅ, where a stem's own ㄹ or ㅎ drops. */
function* openStems(text) {
  yield text; // 가-는
  if (finalOf(text)) return;
  yield withFinal(text, 'ㄹ'); // 아-는 → 알다
  const [first, vowel] = take(text.at(-1));
  if (text.length > 1 && (vowel === 'ㅓ' || vowel === 'ㅏ' || vowel === 'ㅑ')) yield text.slice(0, -1) + put(first, vowel, 'ㅎ'); // 하야-ㄴ → 하얗다
}

/** Stems before 으: 먹-으면, and the ones that change there: 걸-으면 → 걷다, 지-으면 → 짓다. */
function* euStems(text) {
  if (finalOf(text) === 'ㄹ') { // a stem in ㄹ itself takes no 으: 살-면
    if (D_STEMS.has(withFinal(text, 'ㄷ'))) yield withFinal(text, 'ㄷ');
  } else if (finalOf(text)) yield text;
  else if (S_STEMS.has(withFinal(text, 'ㅅ'))) yield withFinal(text, 'ㅅ');
}

/** Every stem this spelling can come from, likeliest first. */
function* stems(text) {
  for (let i = text.length; i > 0; i--) {
    const head = text.slice(0, i);
    const rest = text.slice(i);
    const last = text[i - 1];
    const final = finalOf(head);

    if (OPEN_FIRST.has(head) && AFTER_FINAL.ㄹ.test(rest)) yield withFinal(head, '');
    // 했어, 갔던; 하겠어
    if (final === 'ㅆ' && AFTER_PAST.test(rest)) {
      if (last === '겠') {
        if (i > 1) yield* openStems(head.slice(0, -1));
      } else if (last !== '있') yield* stemsOfA(withFinal(head, ''));
    }
    // 사랑해요, 잊어버려
    if (!final && AFTER_A.test(rest)) yield* stemsOfA(head);
    // 먹고; 아는 (알다): a stem's ㄹ drops before ㄴ and ㅅ
    if (rest && AFTER_STEM.test(rest)) {
      if (/^[나-닣사-싷]/.test(rest)) yield* openStems(head);
      else yield head;
    }
    // 가면, 만들면
    if (rest && AFTER_EU.test(rest) && (!final || final === 'ㄹ')) yield* openStems(head);
    // 먹으면; 추우면 (춥다)
    if (last === '으' && i > 1 && AFTER_EU.test(rest)) yield* euStems(head.slice(0, -1));
    if (last === '우' && i > 1 && !finalOf(text.slice(0, i - 1)) && AFTER_EU.test(rest)) yield withFinal(text.slice(0, i - 1), 'ㅂ');
    // 간, 갈게, 갑니다
    if (AFTER_FINAL[final]?.test(rest)) {
      const open = withFinal(head, '');
      if (i > 1 && last === { ㄴ: '은', ㄹ: '을', ㅁ: '음', ㅂ: '읍' }[final]) yield* euStems(head.slice(0, -1)); // 먹은, 들을
      if (i > 1 && last === { ㄴ: '운', ㄹ: '울', ㅁ: '움' }[final] && !finalOf(head.slice(0, -1))) {
        yield withFinal(head.slice(0, -1), 'ㅂ'); // 아름다운 → 아름답다
      }
      if (final === 'ㄹ') yield head; // 만들 → 만들다
      yield* openStems(open);
    }
  }
}

/** 사랑했어요 → 사랑하다. */
function verb(text, known) {
  for (const stem of stems(text)) {
    if (known(`${stem}다`) && !NOT_VERBS.has(`${stem}다`)) return `${stem}다`;
    // The respectful 시: 가시는 → 가다, 믿으시나요 → 믿다
    const polite = /^(.+?)(으?)(?:시|셔)$/.exec(stem);
    if (polite && known(`${polite[1]}다`)) return `${polite[1]}다`;
  }
  return null;
}

/** 노래하는, 시작됐어: a verb made from a noun, where only the noun is in the list. */
function nounVerb(text, known) {
  for (let i = text.length - 1; i > 1; i--) {
    const head = text.slice(0, i);
    if (known(head) && !isVerb(head) && verb(text.slice(i), (word) => word === '하다' || word === '되다')) return { key: head, length: i };
  }
  return null;
}

function analyse(text, known) {
  if (NOTHING.has(text)) return null;
  const fixed = FIXED.get(text);
  if (fixed && known(fixed)) return { key: fixed, length: text.length, changed: fixed !== text };
  const asNoun = noun(text, known);
  if (asNoun && asNoun.length === text.length && !asNoun.changed) return asNoun;
  // A long noun with a particle is safer than a verb; a short one is not.
  if (asNoun && !asNoun.changed && asNoun.length > 1) return asNoun;
  const asVerb = verb(text, known);
  if (asNoun && !asNoun.changed && !(asVerb && asVerb.length > 2)) return asNoun;
  if (asVerb) return { key: asVerb, length: text.length, changed: true };
  return asNoun ?? nounVerb(text, known);
}

/**
 * Find the dictionary words in one piece of a lyric and add them to `found`.
 * @param {string} part
 * @param {number} start  where `part` begins in the line
 * @param {(word: string) => boolean} known
 * @param {{ key: string, start: number, end: number, elided: boolean }[]} found
 *   `elided` marks a word whose spelling differs from the dictionary's (사랑해 for 사랑하다)
 */
function resolve(part, start, known, found) {
  if (![...part].every(isSyllable) || !part) return;
  const add = ({ key, length, changed = false }, at) =>
    found.push({ key, start: start + at, end: start + at + length, elided: changed });
  const whole = analyse(part, known);
  if (whole) {
    add(whole, 0);
    return;
  }
  // Lyrics often leave out spaces: 너를사랑해, 사랑노래.
  for (let i = part.length - 2; i > 1; i--) {
    const head = analyse(part.slice(0, i), known);
    const tail = head && analyse(part.slice(i), known);
    if (tail) {
      add(head, 0);
      add(tail, i);
      return;
    }
  }
}

const key = (word) => word;

export const korean = { code: 'ko', key, resolve, expand: key, nothing: NOTHING };
