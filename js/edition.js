// Which version of the app a page is.
//
// They share all of the code:
//   fr — the original: French songs, meanings in English   (index.html)
//   es — Spanish songs, meanings in English                (index.html too)
//   ko — Korean songs, meanings in English                 (index.html too)
//   en — for English learners: English songs, meanings in the learner's own
//        language                                          (english/index.html)
// english/index.html picks its version with <html data-edition="en">. On the
// main page the learner picks: "I'm learning" at the top. The choice is kept
// in the browser; with none made (and under `node --test`) it is French.

import { english } from './lang-en.js';
import { spanishFunctions } from './functions-es.js';
import { frenchFunctions } from './functions-fr.js';
import { grammarIn as koreanGrammar } from './grammar-ko.js';
import { spanish } from './lang-es.js';
import { french } from './lang-fr.js';
import { korean } from './lang-ko.js';
import { rateSong } from './level-ko.js';
import { PHRASES as SPANISH_PHRASES } from './phrases-es.js';
import { PHRASES } from './phrases-fr.js';

/**
 * @typedef {object} Edition
 * @property {string} id
 * @property {string} learn     language of the songs and of the words collected
 * @property {object} rules     that language's spelling rules (lang-*.js)
 * @property {string[]} natives languages the meanings can be shown in; the first is the default
 * @property {string} storagePrefix  keeps each version's saved words apart in the browser
 * @property {string} sharedPrefix   where the Spotify sign-in and the found lyrics are kept: the same
 *   for every version on one page, so changing language does not mean signing in again
 * @property {(native: string) => string} wordList  the word-list file, relative to the site root
 * @property {{ list: { id: string, name: string, hint: string }[], classify: Function }|null} functions
 *   sorts words into lists by what they do in a song (expressive, narrate, …); null where not offered
 * @property {object[]|null} phrases  built-in phrases found in songs (phrases-fr.js); null where
 *   phrases are not offered. An empty list means phrases are only picked by hand
 * @property {((word: object) => { pattern: string, meaning: string, literally?: string }[])|null} grammar
 *   finds the grammar patterns a saved word is part of in its line; null where not offered
 * @property {typeof rateSong|null} rate  says how hard a song's lyrics are to study (level-ko.js);
 *   null where songs are not rated
 */

/** @type {Record<string, Edition>} */
const EDITIONS = {
  fr: {
    id: 'fr',
    learn: 'fr',
    rules: french,
    natives: ['en'],
    storagePrefix: 'wordnab.',
    sharedPrefix: 'wordnab.',
    wordList: () => 'data/words.fr.json',
    functions: frenchFunctions,
    phrases: PHRASES,
    grammar: null,
    rate: null,
  },
  es: {
    id: 'es',
    learn: 'es',
    rules: spanish,
    natives: ['en'],
    storagePrefix: 'wordnab.es.',
    sharedPrefix: 'wordnab.',
    wordList: () => 'data/words.es.json',
    functions: spanishFunctions,
    phrases: SPANISH_PHRASES,
    grammar: null,
    rate: null,
  },
  ko: {
    id: 'ko',
    learn: 'ko',
    rules: korean,
    natives: ['en'],
    storagePrefix: 'wordnab.ko.',
    sharedPrefix: 'wordnab.',
    wordList: () => 'data/words.ko.json',
    functions: null,
    phrases: [],
    grammar: koreanGrammar,
    rate: rateSong,
  },
  en: {
    id: 'en',
    learn: 'en',
    rules: english,
    natives: ['es', 'zh', 'ru'],
    storagePrefix: 'wordnab.en.',
    sharedPrefix: 'wordnab.en.',
    wordList: (native) => `data/words.en-${native}.json`,
    functions: null,
    phrases: null,
    grammar: null,
    rate: null,
  },
};

/** The versions offered under "I'm learning" on the main page. */
export const CHOICES = ['fr', 'es', 'ko'];
const CHOICE_KEY = 'wordnab.learning';

/**
 * @param {string|undefined} fixed   the version the page is tied to, if any
 * @param {string|null} chosen       what the learner picked earlier, if anything
 */
export function pickEdition(fixed, chosen) {
  return EDITIONS[fixed] ?? (CHOICES.includes(chosen) ? EDITIONS[chosen] : EDITIONS.fr);
}

function storedChoice() {
  try {
    return globalThis.document ? localStorage.getItem(CHOICE_KEY) : null;
  } catch {
    return null;
  }
}

export const EDITION = pickEdition(globalThis.document?.documentElement.dataset.edition, storedChoice());

/** Learn another language on this page. The page has to be reloaded to show it. */
export function chooseEdition(id) {
  try {
    localStorage.setItem(CHOICE_KEY, id);
    return true;
  } catch {
    return false;
  }
}

/**
 * name    — the language in English, for the interface
 * ownName — as its speakers write it, for the language picker
 * tag     — for HTML lang attributes, so the browser picks the right font
 * speech  — the accent to prefer when reading aloud
 * memory  — the code the MyMemory translation service uses
 */
export const LANGUAGES = {
  en: { name: 'English', ownName: 'English', tag: 'en', speech: 'en-US', memory: 'en' },
  fr: { name: 'French', ownName: 'Français', tag: 'fr', speech: 'fr-FR', memory: 'fr' },
  es: { name: 'Spanish', ownName: 'Español', tag: 'es', speech: 'es-MX', memory: 'es' },
  ko: { name: 'Korean', ownName: '한국어', tag: 'ko', speech: 'ko-KR', memory: 'ko' },
  zh: { name: 'Chinese', ownName: '中文', tag: 'zh-Hans', speech: 'zh-CN', memory: 'zh-CN' },
  ru: { name: 'Russian', ownName: 'Русский', tag: 'ru', speech: 'ru-RU', memory: 'ru' },
};

/** The language being learned on this page. */
export const LEARNING = LANGUAGES[EDITION.learn];
