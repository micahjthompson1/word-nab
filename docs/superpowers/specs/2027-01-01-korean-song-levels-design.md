# Korean song levels — design

Approved in conversation on 2027-01-01.

**Goal:** each Korean song is labelled Beginner, Intermediate or Advanced, so a learner can sort the songs they find on
Spotify into playlists by level. A level means **how hard the lyrics are to study**, not how hard the song is to follow
by ear: a fast song with simple words is still Beginner.

**Approaches considered**

- *Fixed rules over the lyrics, in the browser* (chosen): free, offline, explainable, correctable. Misses poetry and wordplay.
- *Word frequency alone*: simplest, but ignores the official learner levels.
- *Ratings by an AI model*: handles poetry better, but needs a paid service and a server.

**Scoring**

- Vocabulary sets the level. Each different word counts once. The official levels (National Institute of Korean
  Language) go back into `data/words.ko.json`; words without one, such as 너, get a level assigned.
- A Korean word the word list does not know counts as hard. Today such words are skipped.
- Grammar can raise the level by one when harder patterns are frequent. The patterns in `js/grammar-ko.js` get levels;
  common connectors (-는데, -(으)면) are added for scoring only, so the grammar notes learners see do not change.
- Speed and repetition only settle songs close to a cut-off. Speed is left out when the song's length is unknown.
- Only Korean lines are scored. With too few, the song shows "Not enough Korean to rate".
- Cut-offs are set to match 10–15 songs rated by the owner. Until then they are provisional.

**What the learner sees**

- A level badge beside the language badge, and a short reason: "72% beginner words · some linked clauses · slow".
- Any label can be changed. The choice is saved in that browser and always wins over the calculated one.
- The song list can be filtered by level.

**Not included:** other languages, creating Spotify playlists, AI ratings. Saved words and flashcards are untouched.

**Left to the builder:** the exact formula, minimum amount of Korean, wording of reasons, and the control for changing a
label. Songs added by search need their length passed on from LRCLIB.
