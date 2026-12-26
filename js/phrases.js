// Phrases: stretches of a lyric line saved as one item, either found from a
// built-in list of expressions (phrases-fr.js) or picked by hand in the
// lyrics. Pure functions with no browser APIs.
//
// A phrase is matched word by word, not letter by letter, so spacing,
// punctuation, capitals, hyphens and elisions do not matter: "Tu m'manques",
// "tu me manques" and "TU ME MANQUES !" are the same phrase.

import { cleanLines, looksForeign } from './text.js';

// A word, or an elided word with what follows it ("j'ai" is "j'" + "ai").
const TOKEN = /\p{L}+'?/gu;
const fold = (text) => text.toLowerCase().replace(/[’‘ʼ]/g, "'");

/**
 * The words of a line with where each sits in it.
 * @param {string} line
 * @param {{ expand: (token: string) => string }} rules
 * @returns {{ word: string, start: number, end: number }[]}
 */
export function tokens(line, rules) {
  return [...fold(line).matchAll(TOKEN)].map((m) => ({
    word: rules.expand(m[0]),
    start: m.index,
    end: m.index + m[0].length,
  }));
}

/** The key a phrase is saved under. "p:" keeps it apart from single words. */
export function phraseKey(text, rules) {
  return `p:${tokens(text, rules).map((t) => t.word).join(' ')}`;
}

/**
 * Prepare the built-in list for matching.
 * @param {{ phrase: string, forms?: string[] }[]} list
 */
export function compileCatalogue(list, rules) {
  const byKey = new Map();
  const patterns = [];
  for (const entry of list) {
    const key = phraseKey(entry.phrase, rules);
    byKey.set(key, { ...entry, key });
    for (const form of [entry.phrase, ...(entry.forms ?? [])]) {
      const words = tokens(form, rules).map((t) => t.word);
      if (words.length) patterns.push({ key, words });
    }
  }
  return { byKey, patterns };
}

// Every use of a built-in phrase in one line. A phrase inside a longer one is left out.
function hitsInLine(line, catalogue, rules) {
  const words = tokens(line, rules);
  const hits = [];
  for (const { key, words: pattern } of catalogue.patterns) {
    for (let i = 0; i + pattern.length <= words.length; i++) {
      if (pattern.every((word, j) => words[i + j].word === word)) {
        hits.push({ key, start: words[i].start, end: words[i + pattern.length - 1].end });
      }
    }
  }
  return hits.filter(
    (hit) =>
      !hits.some(
        (other) => other.start <= hit.start && other.end >= hit.end && other.end - other.start > hit.end - hit.start,
      ),
  );
}

/**
 * Every built-in phrase in a song, with the first line it appears in. Where
 * two overlap in a line ("ça va" inside "comment ça va"), only the longer counts.
 * @param {string} lyrics
 * @param {ReturnType<typeof compileCatalogue>} catalogue
 * @param {{ code: string, expand: Function }} rules
 * @returns {{ key: string, line: string, start: number, end: number, count: number }[]}
 */
export function findPhrases(lyrics, catalogue, rules) {
  const found = new Map();
  for (const line of cleanLines(lyrics)) {
    if (looksForeign(line, rules.code)) continue;
    for (const hit of hitsInLine(line, catalogue, rules)) {
      const seen = found.get(hit.key);
      if (seen) {
        seen.count++;
        continue;
      }
      found.set(hit.key, { ...hit, line, count: 1 });
    }
  }
  return [...found.values()];
}

/**
 * The built-in phrase a saved word is part of in its lyric line, if any. The
 * word list knows "beau" only as "beautiful"; in "j'ai beau" it is not.
 * @param {import('./words.js').SavedWord} word
 * @param {ReturnType<typeof compileCatalogue>} catalogue
 * @returns {{ text: string, meaning: string }|null}  text — the phrase as sung
 */
export function phraseAround(word, catalogue, rules) {
  if (word.kind === 'phrase') return null;
  const [hit] = hitsInLine(word.line, catalogue, rules)
    .filter(({ start, end }) => start <= word.start && end >= word.end)
    .sort((a, b) => b.end - b.start - (a.end - a.start));
  if (!hit) return null;
  return { text: phraseText(word.line, hit.start, hit.end), meaning: catalogue.byKey.get(hit.key).meaning };
}

/**
 * For extractWords: is this use of a word swallowed by an idiom? "beau" is, in
 * "j'ai beau", so there only the phrase is saved. Which words are is set by
 * `absorbs` in the list; in "je t'aime" every word keeps its meaning.
 * @param {ReturnType<typeof compileCatalogue>} catalogue
 * @returns {(hit: { key: string, start: number, end: number }, line: string) => boolean}
 */
export function absorbedBy(catalogue, rules) {
  return (word, line) =>
    hitsInLine(line, catalogue, rules).some(
      (hit) =>
        hit.start <= word.start && hit.end >= word.end && catalogue.byKey.get(hit.key).absorbs?.includes(word.key),
    );
}

/**
 * How a phrase is written in the list: as sung, in lower case, without the
 * punctuation around it.
 */
export function phraseText(line, start, end) {
  return fold(line.slice(start, end))
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')
    .replace(/\s+/g, ' ');
}

/**
 * Hand-picked phrases written as lines for the built-in list (phrases-fr.js),
 * ready to paste in. Phrases already in the list are left out. A line missing
 * a meaning or a list gets a comment saying so, since the list needs both.
 * @param {{ key: string, word: string, meaning?: string, functions?: string[] }[]} phrases
 * @param {ReturnType<typeof compileCatalogue>} catalogue
 * @returns {string[]}
 */
export function catalogueLines(phrases, catalogue) {
  const seen = new Set();
  const lines = [];
  for (const item of phrases) {
    if (catalogue.byKey.has(item.key) || seen.has(item.key)) continue;
    seen.add(item.key);
    const meaning = (item.meaning ?? '').trim();
    const lists = item.functions ?? [];
    const missing = [!meaning && 'meaning', !lists.length && 'list'].filter(Boolean);
    lines.push(
      `  { phrase: ${quote(item.word)}, meaning: ${quote(meaning)}, lists: [${lists.map(quote).join(', ')}] },` +
        (missing.length ? ` // TODO: add a ${missing.join(' and a ')}` : ''),
    );
  }
  return lines;
}

// Quoted the way phrases-fr.js does it: single quotes, or double quotes when
// the text has an apostrophe in it.
function quote(text) {
  const escaped = text.replace(/\\/g, '\\\\');
  if (!escaped.includes("'")) return `'${escaped}'`;
  return `"${escaped.replace(/"/g, '\\"')}"`;
}
