// Choosing which reading of a word a lyric line uses. "cours" is a class in
// "le cours" and "run" in "je cours"; the word list holds both, likeliest
// first. The word just before is nearly always enough to tell a verb from a
// noun or adjective: "je" and "me" go with verbs, "le" and "mon" with nouns.
// Where it does not settle the matter, the likeliest reading stands.
// Pure functions with no browser APIs.

const words = (list) => new Set(list.trim().split(/\s+/));

const GRAMMAR = {
  fr: {
    subjects: words("je j' tu il elle on ils elles ça qui"),
    // Stand between a subject and its verb, and never before a noun.
    beforeVerb: words("ne n' me m' te t' se s' y nous vous"),
    // Pronouns before a verb ("je le porte"), but articles before a noun ("le cours").
    either: words("le la les l' leur en lui"),
    determiners: words(`
      un une le la les l' du des au aux de d' mon ton son ma ta sa mes tes ses notre votre nos vos leur leurs
      ce cet cette ces quel quelle quels quelles chaque plusieurs quelques aucun aucune
      dans sans avec sur sous par en
    `),
  },
  es: {
    subjects: words('yo tú él ella ellos ellas usted ustedes nosotros quien'),
    beforeVerb: words('no me te se nos os le les'),
    either: words('lo la los las'),
    determiners: words(`
      un una unos unas el la los las del al de mi tu su mis tus sus nuestro nuestra nuestros nuestras
      este esta estos estas ese esa esos esas aquel aquella cada qué cuánto cuánta cuántos cuántas mucho mucha
      en con sin por entre
    `),
  },
};
// "je te suis": with someone in between it is suivre, not être.
const FOLLOWED = words('te vous');

const TOKEN = /\p{L}+'?/gu;

/** The words before `start`, back to the last pause. */
function wordsBefore(line, start) {
  const before = line.slice(0, start).toLowerCase().replace(/[’‘ʼ]/g, "'");
  return before.split(/[.,;:!?…—–«»¡¿"()]/).at(-1).match(TOKEN) ?? [];
}

const FINITE = (reading) => reading.pos === 'verb' && !['infinitive', 'past participle', 'present participle', 'gerund'].includes(reading.form);

/**
 * @param {string} language   the language of the lyric
 * @param {{ lemma: string, pos: string, form: string|null }[]} readings  likeliest first
 * @param {string} line
 * @param {number} start  where the word sits in `line`
 * @returns {number}  the index of the reading this line uses
 */
export function chooseReading(language, readings, line, start) {
  const grammar = GRAMMAR[language];
  if (!grammar || readings.length < 2 || !line) return 0;
  const before = wordsBefore(line, start);
  const last = before.at(-1);
  if (!last) return 0;

  const following = readings.findIndex((reading) => reading.lemma === 'suivre');
  if (language === 'fr' && following !== -1 && readings.some((r) => r.lemma === 'être')) {
    return FOLLOWED.has(last) && before.at(-2) === 'je' ? following : readings.findIndex((r) => r.lemma === 'être');
  }

  const verb = readings.findIndex(FINITE);
  const other = readings.findIndex((reading) => reading.pos !== 'verb');
  if (verb === -1 || other === -1) return 0;

  let i = before.length - 1;
  while (i >= 0 && (grammar.beforeVerb.has(before[i]) || grammar.either.has(before[i]))) i--;
  if (grammar.subjects.has(before[i]) || grammar.beforeVerb.has(last)) return verb;
  if (grammar.determiners.has(last)) return other;
  return 0;
}
