// Spanish spelling rules: how the words in a lyric map to dictionary words.
// Pure functions with no browser APIs (see text.js for how they are used).
//
//   pa' → para          pa'l → para + el      enamorao → enamorado
//   bésame → besa       besarte → besar       besándote → besando
// (a verb with pronouns attached is opened up only when the word list does
// not have it as it stands: common ones such as "dime" are in the list)

// Short forms that are words of their own even without the apostrophe.
const SHORT = { pa: 'para', toy: 'estoy' };
// Short forms only with the apostrophe: "na" and "to" alone are mostly sung noise.
const CLIPPED = { ...SHORT, na: 'nada', to: 'todo', ca: 'cada', mu: 'muy', verda: 'verdad' };

const isApostrophe = (char) => char === "'" || char === '’' || char === '‘' || char === 'ʼ';
const withoutAccents = (text) => text.normalize('NFD').replace(/\u0301/g, '').normalize('NFC'); // keeps ñ and ü

const key = (word) => word;

const PRONOUNS = '(?:me|te|se|nos|os)?(?:l[aoe]s?)?';
const WITH_PRONOUNS = new RegExp(`^(.*?)(${PRONOUNS})$`);

/** The verb inside a word with pronouns attached ("bésame" → "besa"), or null. */
function verbInside(word, known) {
  const [, , longest] = WITH_PRONOUNS.exec(word);
  // "dámelo" ends in one pronoun or two; the longer reading comes first.
  const endings = new Set([longest, ...['me', 'te', 'se', 'nos', 'os', 'lo', 'la', 'le', 'los', 'las', 'les'].filter((p) => word.endsWith(p))]);
  for (const ending of endings) {
    if (!ending) continue;
    const written = word.slice(0, -ending.length);
    const verb = withoutAccents(written);
    // Infinitives keep their stress ("besarte"). Gerunds and commands gain a
    // written accent, which is what tells "bésame" from a word that just
    // happens to end in "me".
    const isInfinitive = /[aeií]r$/.test(written);
    if (!isInfinitive && verb === written) continue;
    if (known(verb)) return verb;
    if (ending.startsWith('nos') && known(`${verb}s`)) return `${verb}s`; // vámonos → vamos
  }
  return null;
}

/**
 * Find the dictionary words in one piece of a lyric (lower case, no hyphens)
 * and add them to `found`.
 * @param {string} part
 * @param {number} start  where `part` begins in the line
 * @param {(word: string) => boolean} known
 * @param {{ key: string, start: number, end: number, elided: boolean }[]} found
 *   `elided` marks a word that is spelled out differently from the lyric
 * @param {string} line   the whole lyric line, to look at the characters around `part`
 */
function resolve(part, start, known, found, line) {
  if (!part) return;
  const end = start + part.length;
  const clipped = isApostrophe(line[end]);
  const full = (clipped && CLIPPED[part]) || SHORT[part];
  if (full && known(full)) {
    found.push({ key: full, start, end: clipped ? end + 1 : end, elided: true });
    return;
  }
  if (known(part)) {
    found.push({ key: part, start, end, elided: false });
    return;
  }

  const apostrophe = part.indexOf("'");
  if (apostrophe !== -1) {
    const tail = part.slice(apostrophe + 1);
    resolve(part.slice(0, apostrophe), start, known, found, line);
    // pa'l, pa'lante: the "e" of "el" is gone
    if (tail === 'l' && known('el')) found.push({ key: 'el', start: start + apostrophe + 1, end, elided: true });
    else resolve(tail, start + apostrophe + 1, known, found, line);
    return;
  }

  // enamorao, cansá'o is rare; -ao for -ado is everywhere in reggaeton
  const participle = part.endsWith('ao') && `${part.slice(0, -1)}do`;
  const word = participle && known(participle) ? participle : verbInside(part, known);
  if (word) found.push({ key: word, start, end, elided: true });
}

// One token of a phrase as it is matched: "pa'" and "para" are the same word.
function expand(token) {
  return token.endsWith("'") ? CLIPPED[token.slice(0, -1)] ?? token.slice(0, -1) : SHORT[token] ?? token;
}

export const spanish = { code: 'es', key, resolve, expand };
