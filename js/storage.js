// Small wrapper around localStorage. Everything the app remembers lives in the
// browser — there is no database — so reads and writes must never throw, even
// in private windows or when storage is full.

import { EDITION } from './edition.js';

// Each version of the app keeps its own saved words ("wordnab." for the
// French one, "wordnab.es." and "wordnab.en." for the others). What does not
// depend on the language is kept under SHARED instead.
const PREFIX = EDITION.storagePrefix;
export const SHARED = EDITION.sharedPrefix;

export function load(name, fallback, prefix = PREFIX) {
  try {
    const raw = localStorage.getItem(prefix + name);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(name, value, prefix = PREFIX) {
  try {
    localStorage.setItem(prefix + name, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(name, prefix = PREFIX) {
  try {
    localStorage.removeItem(prefix + name);
  } catch {
    // nothing to do
  }
}

/**
 * A capped key → value cache kept in localStorage. When it is full the
 * entries that were written longest ago are dropped.
 */
export function createCache(name, maxEntries, prefix = PREFIX) {
  let entries = load(name, {}, prefix);
  if (typeof entries !== 'object' || entries === null) entries = {};

  function persist() {
    const keys = Object.keys(entries);
    if (keys.length > maxEntries) {
      keys
        .sort((a, b) => entries[a].at - entries[b].at)
        .slice(0, keys.length - maxEntries)
        .forEach((key) => delete entries[key]);
    }
    if (!save(name, entries, prefix)) {
      // Storage is full: keep the newer half and try once more.
      const byAge = Object.keys(entries).sort((a, b) => entries[a].at - entries[b].at);
      byAge.slice(0, Math.ceil(byAge.length / 2)).forEach((key) => delete entries[key]);
      save(name, entries, prefix);
    }
  }

  return {
    /** @returns the stored value, or undefined if absent or older than maxAgeMs */
    get(key, maxAgeMs = Infinity) {
      const entry = entries[key];
      if (!entry || Date.now() - entry.at > maxAgeMs) return undefined;
      return entry.value;
    },
    set(key, value) {
      entries[key] = { value, at: Date.now() };
      persist();
    },
  };
}
