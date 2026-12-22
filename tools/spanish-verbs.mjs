// Works out which form of a Spanish verb a word is ("quería", querer →
// imperfect) from its ending. The source data says which verb a form belongs
// to but not the tense. Endings are regular even where stems are not, so a
// short list of irregular forms covers the rest.

const plain = (text) => text.normalize('NFD').replace(/\u0301/g, '').normalize('NFC'); // keeps ñ and ü

const PRONOUNS = '(?:(?:me|te|se|nos|os)(?:l[aoe]s?)?|l[aoe]s?)';

const IRREGULAR = {
  // imperatives (tú) that are not simply the he/she form
  ve_ir: 'imperative', di: 'imperative', haz: 'imperative', pon: 'imperative', sal: 'imperative', ten: 'imperative', ven: 'imperative',
  // present
  soy: 'present', eres: 'present', es: 'present', somos: 'present', sois: 'present', son: 'present', sos: 'present',
  estoy: 'present', está: 'present', estás: 'present', están: 'present',
  voy: 'present', vas: 'present', va: 'present', vamos: 'present', vais: 'present', van: 'present',
  doy: 'present', das: 'present', da: 'present', dan: 'present',
  he: 'present', has: 'present', ha: 'present', hay: 'present', hemos: 'present', han: 'present',
  sé: 'present', veo: 'present', ves: 'present', ve: 'present', ven_ver: 'present', vemos: 'present',
  // subjunctive
  sea: 'subjunctive', seas: 'subjunctive', seamos: 'subjunctive', sean: 'subjunctive', seáis: 'subjunctive',
  vaya: 'subjunctive', vayas: 'subjunctive', vayan: 'subjunctive', vayamos: 'subjunctive',
  haya: 'subjunctive', hayas: 'subjunctive', hayan: 'subjunctive', hayamos: 'subjunctive',
  sepa: 'subjunctive', sepas: 'subjunctive', sepan: 'subjunctive', sepamos: 'subjunctive',
  dé: 'subjunctive', des: 'subjunctive', den: 'subjunctive', demos: 'subjunctive',
  vea: 'subjunctive', veas: 'subjunctive', vean: 'subjunctive', veamos: 'subjunctive',
  // preterite
  di_dar: 'preterite', dio: 'preterite', diste: 'preterite', dimos: 'preterite', dieron: 'preterite',
  fui: 'preterite', fuiste: 'preterite', fue: 'preterite', fuimos: 'preterite', fueron: 'preterite',
  vi: 'preterite', vio: 'preterite',
  // imperfect
  era: 'imperfect', eras: 'imperfect', éramos: 'imperfect', eran: 'imperfect',
  iba: 'imperfect', ibas: 'imperfect', íbamos: 'imperfect', iban: 'imperfect',
};

// Stems of the irregular preterites ("tuve", "dijeron"): the same endings for all.
const STRONG = /^(.*)(quis|tuv|estuv|pud|pus|sup|cup|hub|hic|hiz|vin|dij|traj|duj|anduv)(e|iste|o|imos|isteis|ieron|eron)$/;
const STRONG_VERB = /(querer|tener|estar|poder|poner|saber|caber|haber|hacer|venir|decir|traer|ducir|andar)$/;
const FUTURE_STEM = /(podr|tendr|vendr|pondr|saldr|valdr|sabr|cabr|habr|querr|har|dir)$/;
const PARTICIPLE = /(ad|id|íd|hech|dich|vist|puest|muert|vuelt|suelt|rot|abiert|escrit|cubiert)[oa]s?$/;

/**
 * @param {string} form   lower case, as spelled
 * @param {string} lemma  the infinitive ("querer", "ir")
 * @returns {string|null} 'infinitive', 'present', 'preterite', 'imperfect', 'future', 'conditional',
 *   'subjunctive', 'imperfect subjunctive', 'imperative', 'past participle' or 'gerund'; null if unsure.
 *   With pronouns attached ("dime", "besarte"): 'imperative + pronoun' and so on.
 */
export function verbForm(form, lemma) {
  if (form === lemma) return 'infinitive';
  const irregular = IRREGULAR[`${form}_${lemma}`] ?? IRREGULAR[form];
  if (irregular) return irregular;

  const cls = plain(lemma).slice(-2); // ar, er, ir
  const stem = plain(lemma).slice(0, -2);
  const bare = plain(form);
  const ending = bare.startsWith(stem) ? form.slice(stem.length) : null;

  // "entiendo" and "mando" are not gerunds: there the -nd- belongs to the verb.
  const ownNd = /nd(ar|er|ir)$/.test(lemma) && !/nd(ando|iendo)$/.test(form);
  if (/(ando|iendo|yendo|endo)$/.test(form) && !ownNd) return 'gerund';
  if (new RegExp(`(ándo|iéndo|yéndo|éndo)${PRONOUNS}$`).test(form)) return 'gerund + pronoun';
  if (new RegExp(`^${plain(lemma)}${PRONOUNS}$`).test(bare)) return 'infinitive + pronoun';

  if (cls === 'ar' && /(aba|abas|ábamos|abais|aban)$/.test(form) && ending !== 'a') return 'imperfect';
  if (cls !== 'ar' && /^ía(s|mos|is|n)?$/.test(ending ?? '')) return 'imperfect';

  const future = /^(.*r)(é|ás|á|emos|éis|án|ía|ías|íamos|íais|ían)$/.exec(form);
  if (future && (plain(future[1]) === plain(lemma) || (FUTURE_STEM.test(future[1]) && future[1][0] === lemma[0]))) {
    return future[2].startsWith('ía') ? 'conditional' : 'future';
  }

  if (STRONG.test(form) && STRONG_VERB.test(lemma)) return 'preterite';
  // Before the past subjunctive: "espera" and "quiera" end like one but are not.
  const vowels = cls === 'ar' ? { own: 'a', other: 'e' } : { own: 'e', other: 'a' };
  const isPastSubjunctive =
    cls === 'ar'
      ? /^(ara|aras|áramos|arais|aran|ase|ases|ásemos|aseis|asen)$/.test(ending ?? '') || /(uviera|uvieras|uviéramos|uvieran|uviese)$/.test(form)
      : /(ie|je|ye|ue|ñe)(ra|ras|ran|rais|se|ses|sen)$|(ié|jé|yé|ué|ñé)(ramos|semos)$/.test(form) && !/(quier|muer)as?n?$/.test(form);
  if (isPastSubjunctive) return 'imperfect subjunctive';

  if (cls === 'ar' && /^(é|aste|ó|asteis|aron)$/.test(ending ?? '')) return 'preterite';
  if (cls === 'ar' && /(qué|gué|cé)$/.test(form)) return 'preterite'; // busqué, llegué, empecé
  if (cls !== 'ar' && /(í|iste|ió|yó|isteis|ieron|yeron|jeron|ñó|ñeron|ístes?|ísteis)$/.test(form)) return 'preterite';

  if (PARTICIPLE.test(form) && !(ending && /^[oa]s?$/.test(ending))) return 'past participle';
  if (new RegExp(`[áéíóú].*${PRONOUNS}$`).test(form) || /^(di|da|haz|pon|sal|ten|ven|ve|de)(me|te|le|les|lo|la|los|las|nos)$/.test(form)) {
    return 'imperative + pronoun';
  }
  if (/(ad|ed|id)$/.test(form) && ending && ending.length === 2) return 'imperative';

  if (/o$/.test(form)) return 'present';
  const last = /([aeáéi])(s|mos|is|n)?$/.exec(form);
  if (!last) return null;
  const vowel = plain(last[1]);
  if (vowel === 'i') return 'present'; // vivimos
  if (vowel === vowels.own) return 'present';
  return 'subjunctive';
}
