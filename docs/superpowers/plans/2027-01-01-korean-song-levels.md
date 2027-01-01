# Korean Song Levels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Label each Korean song Beginner, Intermediate or Advanced by how hard its lyrics are to study, with a reason, a manual override and a filter.

**Architecture:** The dictionary build writes a learner level for each word. A new pure module, `js/level-ko.js`, turns lyrics into a score, a level and a reason. `js/app.js` draws it; overrides live in localStorage.

**Tech Stack:** Plain ES modules, `node --test`, no dependencies.

**Spec:** `docs/superpowers/specs/2027-01-01-korean-song-levels-design.md`

## Global Constraints

- No npm packages, server, or paid service. Node 22.13 or newer.
- No regex lookbehind (`(?<=`, `(?<!`): older iPhones cannot load the app with it.
- Korean only. French, Spanish and English pages look and behave exactly as before.
- Saved words, flashcards and the grammar notes learners see do not change.
- Never commit song lyrics. Tests use lines written for the test.
- Levels are the numbers 1, 2, 3 in code; "Beginner", "Intermediate", "Advanced" on screen.
- Too little Korean shows exactly "Not enough Korean to rate".

## Review Focus

1. Ad-libs (우우, 라라라, 워어) are not in the word list: they must not make a song look advanced. (Task 3)
2. One unknown word with different particles (윤슬이, 윤슬을) counts once. (Task 3)
3. A mostly English song with a few Korean lines gets "Not enough Korean to rate", not a level. (Task 3)
4. The word list fails to load or is still loading: songs and lyrics still appear, without levels. (Task 4)
5. Filtering hides a selected song: "Add words" must not add words from songs the learner cannot see. (Task 5)

---

### Task 1: Learner levels in the word list

**Files:** Modify `tools/build-dictionary-ko.mjs`, `js/dictionary.js`, `data/words.ko.json` (generated). Test: `tests/levels-ko.test.mjs` (create).

**Interfaces:** Produces a top-level string `levels` in `data/words.ko.json`, one digit `1`–`3` per word, indexed by `rank - 1`; and `level(key: string): 1|2|3|null` on the object `loadDictionary()` resolves to (null for an unknown word, or a file without `levels`).

- [ ] **Step 1: Write failing tests** reading `data/words.ko.json`:
  - `levels.length === meta.count` and `/^[123]+$/` matches
  - 너, 사랑, 말하다, 공부하다, 기억하다 → 1
  - every word has the same rank and meanings as before (checked in Step 4)
- [ ] **Step 2: Run** `node --test tests/levels-ko.test.mjs`. Expected: FAIL, `levels` is undefined.
- [ ] **Step 3: Add `learnerLevel(word, rank, levels): 1|2|3`** to the build. Take the lower of the word's official level and that of its noun (the word without 하다/되다), as `commonness` does. If both are ungraded (4): rank ≤ 1000 → 1, ≤ 3000 → 2, otherwise 3. Use the official `levels` map, not the level 1 given to hand-written meanings. Document `levels` in `meta.format`. Add `level` to `js/dictionary.js`.
- [ ] **Step 4: Rebuild** with `npm run build:words:ko`, then confirm that `words` is deep-equal to `git show HEAD:data/words.ko.json`'s. Run `npm test`. Expected: all pass.
- [ ] **Step 5: Commit** "Keep the learner level of each Korean word".

### Task 2: Levels for grammar patterns

**Files:** Modify `js/grammar-ko.js`. Test: `tests/levels-ko.test.mjs`.

**Interfaces:** Produces `grammarLevels(line: string): { pattern: string, level: 1|2|3 }[]`, each pattern at most once per line. `grammarIn` keeps its signature and results.

- [ ] **Step 1: Write failing tests** (line → expected pattern and level; 그냥 하늘 → none):
  - 집에 가고 싶어 → -고 싶다, 1
  - 비가 올 것 같아 → -(으)ㄹ 것 같다, 2
  - 비가 오는데 → -는데, 2
  - 네가 오면 → -(으)면, 1
  - 노래하면서 → -(으)면서, 2 (and not -(으)면)
  - 꿈을 꾸듯이 → -듯(이), 3
  - 눈을 감은 채 → -(으)ㄴ 채, 3
  - 힘들더라도 → -더라도, 3
  - `grammarIn` on 비가 오는데 returns `[]`
- [ ] **Step 2: Run** `node --test tests/levels-ko.test.mjs`. Expected: FAIL, no export `grammarLevels`.
- [ ] **Step 3: Implement.** Give each existing pattern a `level`. Level 1: 보고 싶다, -고 싶다, -(으)ㄹ 수 있다, -(으)ㄹ 수 없다, -지 마(라), -지 않다, -지 못하다, -아/어 주다, -아/어 보다, -(으)ㄹ 때, -아/어야 하다, -고 있다. All others: 2. Add a separate `CONNECTORS` list, read only by `grammarLevels`: -(으)면 and -(으)니까 (1); -는데, -(으)면서, -다가, -던, -자마자 (2); -듯(이), -(으)ㄴ 채, -더라도, -도록, -(으)ㄹ지라도, -았/었더라면 (3). Share the matching code, including `unless`.
- [ ] **Step 4: Run** `npm test`. Expected: all pass, `tests/grammar-ko.test.mjs` unchanged.
- [ ] **Step 5: Commit** "Grade Korean grammar patterns".

### Task 3: The scorer

**Files:** Create `js/level-ko.js`. Modify `js/edition.js`. Test: `tests/levels-ko.test.mjs`.

**Interfaces:**
- Consumes: `dictionary.has`, `dictionary.level` (Task 1), `grammarLevels` (Task 2), `cleanLines`, `wordsInLine`.
- Produces: `rateSong({ text: string, durationMs?: number }, dictionary): { level: 1|2|3|null, score: number|null, reason: string }`, exported `CUTOFFS = { intermediate: 0.35, advanced: 0.75 }` marked provisional, and `EDITION.rate` (`rateSong` for ko, `null` elsewhere).

**Rules:**
- Score lines containing Hangul, and only their Hangul words. Each different word counts once.
- A Hangul word in which `wordsInLine` finds nothing is unknown and counts as level 3; unknown words sharing their first two syllables are one word. Ignore ad-libs: one syllable repeated, or only syllables from 아 오 우 워 어 예 에 야 라 나 음 흠 허 하 후 이 으.
- Fewer than 6 different Korean lines or 20 different words: `{ level: null, score: null, reason: 'Not enough Korean to rate' }`.
- `vocabulary = (count at level 2 + 2 × count at level 3) / all`.
- `nudge`: +0.05 fast, −0.05 slow, −0.05 repetitive, clamped to ±0.05. `score = vocabulary + nudge`.
- Speed is Hangul syllables per minute, every repeat included: fast > 200, slow < 110. It is unknown without `durationMs`, or when under 80% of all lines are Korean.
- Repetitive: at least 40% of Korean lines repeat an earlier one.
- Level from `CUTOFFS` (`>=`). Then raise it by one, never beyond 3, if at least 25% of different Korean lines contain a pattern above that level.
- Reason, joined with " · ": "72% beginner words"; "some harder grammar" if grammar raised the level; "fast" or "slow"; "repetitive".

- [ ] **Step 1: Write failing tests** using a stub dictionary (`has`, `level`) and generated lines:
  - all level 1 words → 1, reason starts "100% beginner words"
  - half level 1, half level 2 → score 0.5, level 2
  - all unknown words → 3
  - a level 1 song with -는데 in 25% of its lines → 2, reason includes "some harder grammar"
  - a clearly level 1 song at 300 syllables a minute stays 1, reason includes "fast"
  - no `durationMs` → no "fast" or "slow"
  - repeating a chorus ten times leaves vocabulary unchanged
  - adding 우우 and 라라라 lines leaves the level unchanged
  - 윤슬이 and 윤슬을 count as one unknown word
  - 30 English lines and 3 Korean → level null, "Not enough Korean to rate"
  - `pickEdition('fr').rate === null`
- [ ] **Step 2: Run** `node --test tests/levels-ko.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `js/level-ko.js` and `EDITION.rate`.
- [ ] **Step 4: Run** `npm test`. Expected: all pass.
- [ ] **Step 5: Commit** "Work out the level of a Korean song".

### Task 4: Label, reason and override

**Files:** Modify `js/app.js`, `js/lyrics.js`, `css/app.css`. Create `js/song-levels.js`. Test: `tests/levels-ko.test.mjs`.

**Interfaces:**
- Consumes: `EDITION.rate`, `loadDictionary`.
- Produces: `chosenLevel(track): 1|2|3|null` and `chooseLevel(track, level: 1|2|3|null): void` in `js/song-levels.js`, kept under the storage name `levels`, keyed by lower-case `artist|title` (null removes the choice); `track.rating` (result of `rateSong`, or null) and `levelOf(track): 1|2|3|null` in `js/app.js`, where the chosen level wins.

- [ ] **Step 1: Write failing tests:** choose, read back, and clear a level with a stub `localStorage`; the same song with different capitals shares a choice; `searchSongs` with a stub `fetch` returns `durationMs: 215000` for a record whose `duration` is 215.
- [ ] **Step 2: Run** `node --test tests/levels-ko.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Rate songs with Korean lyrics once lyrics and dictionary are both ready; if the dictionary fails, leave `rating` null and the row as it is today. Put the reason under the artist. Put the label outside the row's `<label>`, as a `<select class="badge level">` with an `aria-label` naming the song: first option "Intermediate" (the calculated level, or "Not rated"), then "Set to Beginner", "Set to Intermediate", "Set to Advanced". A chosen level adds "set by you" to the reason. `onTrackToggle` hears every `change` in the list, so it must ignore the select, or changing a label would untick the song. Show none of this when `EDITION.rate` is null.
- [ ] **Step 4: Verify** with `npm test`, then in Chromium at 1280 px and 390 px with stubbed LRCLIB responses: label and reason show, a changed label survives a reload, a blocked `words.ko.json` still lists songs, and the French page is unchanged.
- [ ] **Step 5: Commit** "Show the level of Korean songs".

### Task 5: Filter by level

**Files:** Modify `index.html`, `js/app.js`, `css/app.css`, `README.md`.

**Interfaces:** Consumes `levelOf(track)` (Task 4).

- [ ] **Step 1: Add a "Level" select** to the Songs panel: All levels, Beginner, Intermediate, Advanced, Not rated. Hidden when `EDITION.rate` is null. It resets to All levels on reload.
- [ ] **Step 2: Apply it** in `renderTracks`. `selectedTracks()` and `selectAllTracks()` count only visible songs; a hidden song keeps its tick for when it returns. Changing a label re-applies the filter. An empty result says "No songs at this level."
- [ ] **Step 3: Verify in Chromium:** with one Beginner and one Advanced song ticked, filtering to Beginner makes the button read "Add words from 1 song", and adding saves no word from the other.
- [ ] **Step 4: Document** levels in `README.md`: what they mean, how they are worked out, their limits (poetry, names, missing lyrics), and where to change the cut-offs.
- [ ] **Step 5: Run** `npm test` (all pass) and commit "Filter Korean songs by level".

### Task 6: Match the owner's ratings

**Files:** Create `tools/calibrate-levels-ko.mjs`, `tools/ratings-ko.json`. Modify `js/level-ko.js`.

**Interfaces:** Consumes `rateSong`, `CUTOFFS`, `fetchLyrics`. `ratings-ko.json` is `[{ "title", "artist", "level": 1|2|3 }]`.

- [ ] **Step 1: Write the tool.** It fetches each song's lyrics, prints title, owner's level, calculated level, score and reason, then the cut-off pair (steps of 0.01) with the fewest mismatches, ties going to the pair nearest the current one. It never writes lyrics to disk.
- [ ] **Step 2: Get 10–15 ratings from the owner**, with songs at all three levels. This needs the owner, and network access to `lrclib.net`, which the cloud session does not currently have.
- [ ] **Step 3: Run** `node tools/calibrate-levels-ko.mjs`, set `CUTOFFS`, remove "provisional", and report the songs that still disagree.
- [ ] **Step 4: Run** `npm test` (all pass) and commit "Set the level cut-offs from rated songs".
