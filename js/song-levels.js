// Levels the learner chose by hand for songs. Kept in the browser; they win
// over the calculated ones (level-ko.js).

import { load, save } from './storage.js';
import { songKey } from './words.js';

const LEVELS = 'levels';

/** @type {Record<string, 1|2|3>} song → level */
let levels = {};

{
  const stored = load(LEVELS, {});
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) levels = stored;
}

/**
 * @param {{ artist: string, title: string }} track
 * @returns {1|2|3|null}  null when none was chosen
 */
export function chosenLevel(track) {
  const level = levels[songKey(track)];
  return [1, 2, 3].includes(level) ? level : null;
}

/**
 * @param {{ artist: string, title: string }} track
 * @param {1|2|3|null} level  null goes back to the calculated level
 */
export function chooseLevel(track, level) {
  if (level) levels[songKey(track)] = level;
  else delete levels[songKey(track)];
  save(LEVELS, levels);
}
