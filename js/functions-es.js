// Sorting Spanish words by what they do in a song: the same five lists as in
// French (functions-fr.js explains them), found by Spanish rules.
//
// Commands are the hard part. "Canta" is both "sing!" and "he/she sings", and
// Spanish leaves out "he" and "she", so spelling alone cannot tell. These are
// certain:         bésame, dime, quédate        a pronoun attached to the end
//                  no me dejes, no llores       "no" + subjunctive
//                  ven, haz, di, pon            forms that are only commands
// and this is a good guess:
//                  Baila conmigo                a he/she form that opens its clause
// Pure functions with no browser APIs.

export const FUNCTIONS = [
  {
    id: 'expressive',
    name: 'Expressive',
    hint: 'Feelings — te quiero, te extraño, me duele. Boleros and pop are full of them.',
  },
  {
    id: 'narrate',
    name: 'Narrate',
    hint: 'Telling a story — past tenses (me dijiste, llegaba, has dejado) and time words for putting events in order: ayer, luego, después, entonces.',
  },
  {
    id: 'describe',
    name: 'Describe',
    hint: 'Painting a picture — adjectives. Watch how they agree: bonito, bonita, bonitos, bonitas.',
  },
  {
    id: 'directive',
    name: 'Directive',
    hint: 'Commands and invitations — ven, baila, dime, bésame, no me dejes.',
  },
  {
    id: 'phatic',
    name: 'Phatic',
    hint: 'Greetings and interjections that keep a conversation going — hola, oye, gracias, ay.',
  },
];

const words = (list) => new Set(list.trim().split(/\s+/));

// Dictionary forms (lemmas) whose meaning is a feeling.
const FEELINGS = words(`
  amar querer adorar odiar extrañar llorar sufrir soñar doler olvidar enamorar besar abrazar morir temblar sentir
  desear gustar encantar perdonar consolar sonreír reír gozar suspirar
  amor corazón alma miedo alegría tristeza lágrima llanto dolor pena herida felicidad deseo pasión rabia odio
  soledad ternura beso abrazo recuerdo olvido sueño celos orgullo culpa locura cariño ilusión esperanza vergüenza
  gana placer nostalgia caricia
  triste feliz loco solo celoso enamorado contento orgulloso arrepentido
  ay ojalá
`);

// Words that put events in order or in time.
const TIME_WORDS = words(`
  ayer anoche luego después entonces antes cuando mientras finalmente primero hoy mañana ya todavía aún
  pronto tarde temprano nunca siempre jamás desde hasta
`);

// Adjectives that work more like "the", "some" or "other" than like a description.
const NOT_DESCRIPTIVE = words('otro mismo cierto tal cada san');

// Greetings, thanks, yes/no and interjections — phatic wherever they occur.
const PHATIC = words(`
  hola adiós chao gracias sí ay oh ah eh oye ey uy perdón ojalá amén
`);
// Phatic only when they stand apart from the sentence: "Bueno, adiós", "Mira, …".
const PHATIC_APART = words('bueno claro mira vamos vale anda dale venga escucha pues no bien verdad dime');

const OBJECTS = words('me te se nos os lo la le los las les');
// Words that can start a clause without stopping what follows from being an order.
const OPENERS = words('y pero ay oh ah eh oye ven anda dale vamos mami papi nena bebé amor mejor solo sólo ahora');
const HAVE = words('he has ha hemos habéis han había habías habíamos habían hay haya hayas hubiera hubieras');

// Verbs whose he/she form at the start of a clause is a statement: "Quiere
// verme", "Duele", "Llueve". Hardly ever a command, or with another form for it.
const NO_COMMAND = words(`
  ser estar haber tener querer poder deber saber ir venir hacer decir poner salir parecer gustar doler faltar encantar importar
  llover sonar existir soler valer caber quedar pasar empezar comenzar acabar terminar morir nacer brillar arder amanecer
  sentir costar bastar suceder ocurrir necesitar merecer extrañar significar llegar
`);
const ONLY_COMMAND = words('ven haz di pon sal ten');

const TOKEN = /\p{L}+'?/gu;
const fold = (text) => text.toLowerCase().replace(/[’‘ʼ]/g, "'");
const ATTACHED = /[áéíóú].*(?:me|te|se|nos|os|l[aoe]s?)$/;

/** The words between the start of the clause and `start`, in order. */
function clauseBefore(line, start) {
  const before = fold(line.slice(0, start));
  const clause = before.slice(Math.max(...[...'.,;:!?¡¿…—–«»"()'].map((mark) => before.lastIndexOf(mark))) + 1);
  return clause.match(TOKEN) ?? [];
}

const opensClause = (before) => before.every((word) => OPENERS.has(word));

function isDirective(word, key, readings, line, start, end, before) {
  const verb = readings.find((reading) => reading.pos === 'verb');
  if (!verb) return false;
  if (verb.form === 'imperative + pronoun') return true; // dime, bésame
  // "bésame" found under "besa": the lyric has the pronoun, the key does not.
  if (word !== key && ATTACHED.test(word)) return !/ndo$/.test(key);

  // no llores, no me dejes — but not "que no me dejes" (a wish) or "si no …"
  if (verb.form === 'subjunctive') {
    let i = before.length;
    while (i > 0 && OBJECTS.has(before[i - 1])) i--;
    return i > 0 && before[i - 1] === 'no' && opensClause(before.slice(0, i - 1));
  }
  if (!opensClause(before)) return false;
  if (/¿[^?]*$/.test(line.slice(0, start))) return false; // a question
  if (verb.form === 'imperative' || ONLY_COMMAND.has(word)) return true;
  if (verb.form !== 'present' || NO_COMMAND.has(verb.lemma) || !/[ae]$/.test(word)) return false;
  // "Baila ella", "Canta el viento": a subject after the verb.
  return !/^\s+(él|ella|el|ellos|ellas|usted)(?!\p{L})/u.test(fold(line.slice(end)));
}

// Stands on its own: at the start of a clause and before a pause or the end of the line.
function standsApart(line, end, before) {
  const after = line.slice(end).trimStart();
  return (after === '' || /^[,!?.…;:—–)»"]/.test(after)) && before.every((word) => OPENERS.has(word) || PHATIC.has(word));
}

/**
 * The jobs one use of a word does in its lyric line.
 * @param {string} key  the word's dictionary key
 * @param {{ lemma: string, pos: string, form: string|null }[]} readings
 *   its readings from the word list, likeliest first
 * @param {string} line
 * @param {number} start  where the word sits in `line`
 * @param {number} end
 * @returns {string[]}  ids from FUNCTIONS, in that order
 */
export function classify(key, readings, line, start, end) {
  const [main] = readings;
  if (!main) return [];
  const word = fold(line.slice(start, end));
  const before = clauseBefore(line, start);
  const found = new Set();

  if (readings.some((reading) => FEELINGS.has(reading.lemma)) || FEELINGS.has(key)) found.add('expressive');

  const participle = readings.some((reading) => reading.form === 'past participle');
  if (
    TIME_WORDS.has(key) ||
    (main.pos === 'verb' && ['preterite', 'imperfect'].includes(main.form)) ||
    (participle && HAVE.has(before.at(-1))) // has dejado
  ) {
    found.add('narrate');
  }

  if (isDirective(word, key, readings, line, start, end, before)) found.add('directive');

  const apart = PHATIC_APART.has(key) && standsApart(line, end, before);
  if (PHATIC.has(key) || apart || (main.pos === 'interj' && !FEELINGS.has(key) && !PHATIC_APART.has(key))) found.add('phatic');

  // "Bueno, …" is a filler, not a description.
  if (main.pos === 'adj' && !apart && !NOT_DESCRIPTIVE.has(main.lemma)) found.add('describe');

  return FUNCTIONS.map((f) => f.id).filter((id) => found.has(id));
}

export const spanishFunctions = { list: FUNCTIONS, classify };
