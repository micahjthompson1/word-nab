// Reads the Basic Korean Dictionary (krdict, National Institute of Korean
// Language) from its published archive: a .tar.gz of XML files, about 58 MB
// packed and 360 MB unpacked. Only what the word list needs is kept.

import { gunzipSync } from 'node:zlib';

const POS = {
  명사: 'noun', '의존 명사': 'noun', 대명사: 'pron', 수사: 'num', 동사: 'verb', 형용사: 'adj',
  '보조 동사': 'verb', '보조 형용사': 'adj', 관형사: 'det', 부사: 'adv', 감탄사: 'interj',
}; // particles, endings and affixes are grammar, not words to collect
const LEVELS = { 초급: 1, 중급: 2, 고급: 3 };

/**
 * @param {Buffer} archive
 * @returns {{ word: string, pos: string, level: number, homonym: number, senses: string[] }[]}
 *   level: 1 beginner, 2 intermediate, 3 advanced, 4 not graded; senses: English equivalents
 */
export function readKrdict(archive) {
  const entries = [];
  for (const xml of xmlFiles(gunzipSync(archive))) {
    for (const block of xml.split('<LexicalEntry ').slice(1)) {
      const value = (att, text = block) => new RegExp(`att="${att}" val="([^"]*)"`).exec(text)?.[1] ?? '';
      const pos = POS[value('partOfSpeech')];
      if (!pos || value('lexicalUnit') !== '단어') continue;
      const word = value('writtenForm').replace(/[-^ ]/g, '').normalize('NFC');
      if (!/^[가-힣]+$/.test(word)) continue;
      const senses = [];
      for (const [, equivalent] of block.matchAll(/<Equivalent>([\s\S]*?)<\/Equivalent>/g)) {
        if (value('language', equivalent) !== '영어') continue;
        const text = value('lemma', equivalent).replaceAll('&amp;', '&').replaceAll('&apos;', "'").replaceAll('&#39;', "'").trim();
        if (text) senses.push(text);
      }
      if (!senses.length) continue;
      entries.push({ word, pos, level: LEVELS[value('vocabularyLevel')] ?? 4, homonym: Number(value('homonym_number')) || 0, senses });
    }
  }
  return entries;
}

// A tar file is a row of 512-byte headers, each followed by its file.
function* xmlFiles(tar) {
  for (let at = 0; at + 512 <= tar.length; ) {
    const name = tar.toString('utf8', at, at + 100).replace(/\0.*$/s, '');
    if (!name) break;
    const size = parseInt(tar.toString('ascii', at + 124, at + 136), 8) || 0;
    if (name.endsWith('.xml')) yield tar.toString('utf8', at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
  }
}
