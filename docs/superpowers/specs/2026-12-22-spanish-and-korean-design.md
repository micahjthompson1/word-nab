# Learning Spanish and Korean — design

Approved in conversation on 2026-12-22.

**Goal:** English speakers can learn Spanish, and later Korean, on the page that now teaches French.

**Approaches considered**

- *A language picker on the existing page* (chosen): no new Spotify redirect address, one sign-in, and saved
  words stay apart per language.
- *A page per language*, like `english/`: simple, but each page needs its own redirect address and sign-in.

**Rules for both languages**

- "I'm learning" sits top right. Choosing a language reloads the page and is remembered. French is the default.
- Existing French data is not touched: it keeps the `wordnab.` storage prefix. Spanish uses `wordnab.es.`.
- The Spotify sign-in and the lyrics cache are shared between the languages of this page.
- The English page (`english/`) does not change.

**Spanish (this branch)**

1. `data/words.es.json`, in the format of the French list, built by `tools/build-dictionary-es.mjs` from
   doozan/spanish_data (Wiktionary and OpenSubtitles). Tenses are worked out from the endings
   (`tools/spanish-verbs.mjs`). Common grammar words have hand-written meanings.
2. `js/lang-es.js`: *pa'* is *para*, *enamorao* is *enamorado*, *bésame* is *besa* + a pronoun.
3. `js/functions-es.js`: the same five lists as French. *Canta* is a command only at the start of a clause;
   commands with a pronoun attached and *no* + subjunctive are certain.
4. `js/phrases-es.js`: a starter list of about 50 phrases or more.
5. The picker, page text, voice and README.

**Korean (next, separate branch of work)**

Words, flashcards and hand-picked phrases; no five lists and no built-in phrases. Needs: a source of meanings,
stripping of particles and verb endings, recognising Hangul songs (mixed Korean and English counts as Korean),
and making hand-picked phrases work on a version without the five lists. Saved words show the dictionary form.
