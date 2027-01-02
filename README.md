# wordNab

Pick up common words of a new language from the songs you play on Spotify.

wordNab lists your recently played songs, finds their lyrics, and pulls out the
common words. For each word it shows the meaning, the lyric line it was sung
in, and (on request) that line translated. You can hear each word and each
lyric line spoken, and practise the words with flashcards. Your word list is
saved in the browser and can be downloaded as a CSV. Each song has a link that
opens it in Spotify; a song added with the search box opens a Spotify search.

## Two versions

| | For | Songs | Meanings in | Page |
| --- | --- | --- | --- | --- |
| **wordNab** | English speakers learning French, Spanish or Korean | French, Spanish or Korean — the learner chooses | English | [`index.html`](index.html) |
| **wordNab English** | Multilingual learners of English | English | Spanish, Chinese (Mandarin, simplified) or Russian — the learner chooses | [`english/index.html`](english/index.html) |

They are two pages of the same site and share all of the code. Each keeps its
own word list, flashcard progress and Spotify sign-in, so using one never
changes the other. The differences between them are in
[`js/edition.js`](js/edition.js).

On the main page, **I'm learning** (top right) switches between French,
Spanish and Korean. Each has its own word list, flashcards and phrases; the
Spotify sign-in is shared. The choice is remembered, and French is the default.

On the English page, **My language** (top right) sets the language of the
meanings and of the lyric translations. It can be changed at any time: the
saved words stay, and their meanings switch to the new language.

## How it works

The app is a static site: HTML, CSS and JavaScript files and one data file.
There is no server, database, queue or API key, so it costs nothing to host.

| Job | Old version (Flask on Render) | Now |
| --- | --- | --- |
| Hosting | Paid web service running Gunicorn | Any free static host |
| Spotify sign-in | Implicit grant (switched off by Spotify in Nov 2025) | Authorization Code with PKCE, in the browser |
| Lyrics | lyrics.ovh through a `/proxy` route | LRCLIB directly from the browser, lyrics.ovh as fallback |
| Common-word lookup | MySQL table, one query per song | `data/words.fr.json` (100 KB gzipped), loaded once |
| Language detection | Google Cloud Translation API | Counted locally from the lyrics |
| Line translation | Google Cloud Translation + Celery worker + Redis | On-device browser translator, or the free MyMemory API |
| Saved words | CSV download only | Kept in the browser, plus CSV download |
| Pronunciation | — | The browser's built-in voice |
| Flashcards | — | Spaced repetition in the browser |

## Song levels (Korean)

Each Korean song is labelled **Beginner**, **Intermediate** or **Advanced**, and
the list can be filtered by level. A level says how hard the lyrics are to
study, not how hard the song is to follow by ear: a fast song with simple words
is still Beginner.

The words set the level, going by the learner levels of the National Institute
of Korean Language; a word that is not in the word list counts as hard. Frequent
harder grammar can raise it by one, and speed and repetition only settle a song
close to a cut-off. The cut-offs are provisional: change `CUTOFFS` in
[`js/level-ko.js`](js/level-ko.js).

To set them from your own judgement, rate some songs in
[`tools/ratings-ko.json`](tools/ratings-ko.json) and run
`node tools/calibrate-levels-ko.mjs` (needs access to lrclib.net). It prints each
song's calculated level and the cut-offs that match your ratings best, without
changing anything. Cut-offs cannot undo the one-level raise for harder grammar,
so some ratings may never match.

Names can make a song look harder than it is, and poetry easier, since simple
words can carry difficult meanings. A song without lyrics, or with too little
Korean, is not rated. Any label can be changed; your choice is saved in that
browser only.

## Run it on your computer

Needs [Node.js](https://nodejs.org) 22.13 or newer. Nothing to install.

```bash
node tools/serve.mjs
```

Then open <http://127.0.0.1:8000/> for the French, Spanish and Korean version or
<http://127.0.0.1:8000/english/> for the English one. Use `127.0.0.1`, not
`localhost`: Spotify only accepts that form for local testing.

Run the tests with `npm test`.

## Spotify setup

Spotify sends people back to the app after sign-in, and only to addresses you
have registered.

1. Open the [Spotify developer dashboard](https://developer.spotify.com/dashboard) and select the app.
2. Under **Redirect URIs**, add the address of each page you use, with the trailing slash:
   - `http://127.0.0.1:8000/` and `http://127.0.0.1:8000/english/` for local testing
   - your live addresses, for example `https://micahjthompson1.github.io/word-nab/`
     and `https://micahjthompson1.github.io/word-nab/english/`
3. Save.

Both pages use the same Spotify app and client ID; each just needs its own
redirect address.

The client ID lives in [`js/config.js`](js/config.js). It is a public
identifier, not a secret; this sign-in flow has no client secret.

Two Spotify rules to know about (both from 2026):

- While the app is in **development mode**, the account that owns it needs
  Spotify Premium, and only accounts listed under **User Management** can sign in.
- If sign-in is not possible, the **find any song** box works without Spotify.

## Put it online for free

**GitHub Pages**

1. Merge this branch into `main` and push.
2. In the repository on GitHub: **Settings → Pages → Deploy from a branch → `main` / root**.
3. Add `https://<your-username>.github.io/word-nab/` and
   `https://<your-username>.github.io/word-nab/english/` to the Spotify redirect URIs.

**Render static site** (keeps the `wordnab.onrender.com` address)

1. Delete the old web service first so the name is free.
2. **New → Static Site**, pick this repository, leave the build command empty and set the publish directory to `.`.
3. Name it `wordnab`. The redirect URI `https://wordnab.onrender.com/` is the one the old app used;
   the English page is then at `https://wordnab.onrender.com/english/`.

## Things to switch off

The old version needed these; the new one uses none of them:

- Render web service and Celery background worker
- Redis instance
- MySQL database (`DB_CONNECTION_STRING`)
- Google Cloud Translation API and its service-account key

## The word lists

### French

`data/words.fr.json` holds about 4,850 French word forms with English meanings:
those used at least 10 times per million words in film subtitles, and a
hand-made list of words that songs use more than films do (*ombres*, *lueur*).
Subtitles are the closest free source to everyday speech; the book frequencies
in the same database are not used for this, because they bring in literary
words (*jadis*, *demanda*).

Many words have two readings (*cours*: "class" or "run"). The card shows the one
its lyric line uses, decided by the word before it (*je cours*, *le cours*); see
[`js/readings.js`](js/readings.js). Spanish works the same way.

It is generated by [`tools/build-dictionary.mjs`](tools/build-dictionary.mjs)
and committed, so you only need to rebuild it to change the cutoff:

```bash
node tools/build-dictionary.mjs --keep-meanings --min-freq 20
```

`--keep-meanings` leaves the words already in the file as they are, apart from
their rank: WikDict changes between releases.

The first run downloads the two source datasets (about 50 MB) into
`tools/.cache/`. Meanings for the commonest grammar words are hand-written in
[`tools/overrides.mjs`](tools/overrides.mjs); add to that file if a meaning
looks wrong.

### Spanish

`data/words.es.json` holds about 7,400 Spanish word forms with English
meanings: those used at least 15 times per million words in film subtitles,
rarer forms of common words, and a hand-made list of words that songs use more
than films do (*besos*, *caderas*, *bachata*).

Sung spellings are opened up before looking words up: *pa'* → *para*,
*enamorao* → *enamorado*, *bésame* → *besa*
([`js/lang-es.js`](js/lang-es.js)).

It is generated by [`tools/build-dictionary-es.mjs`](tools/build-dictionary-es.mjs)
(`npm run build:words:es`; the first run downloads about 95 MB). The tense of
each verb form is worked out from its ending, in
[`tools/spanish-verbs.mjs`](tools/spanish-verbs.mjs). Hand-written meanings and
the song words are in [`tools/overrides-es.mjs`](tools/overrides-es.mjs); edit
that file when a meaning looks wrong, then rebuild.

### Korean

`data/words.ko.json` holds 6,000 Korean dictionary words with English meanings:
the beginner and intermediate vocabulary of the National Institute of Korean
Language that film subtitles use, the commonest of the rest, and a hand-made
list of song words (*설레다*, *별빛*, *첫눈*).

Korean attaches grammar to the end of a word, so lyrics rarely show the form in
the dictionary. [`js/lang-ko.js`](js/lang-ko.js) takes it off: *사랑을* → *사랑*,
*사랑했어요* → *사랑하다*, *아름다운* → *아름답다*, *몰라* → *모르다*. The list and
the flashcards show the dictionary form; the lyric line shows the form that was
sung. This is done by rule, so a spelling that fits two words can end up as the
wrong one; common ones are settled by the table at the top of that file.

The order (used by **Hide basics** and sorting) aims at everyday talk. It starts
from subtitle counts, but many of those subtitles are of foreign hospital, crime
and war series, so beginner words count for more, a hand-made list of daily-life
words and slang (*배고프다*, *지하철*, *대박*) is moved up, and a list of screen
words (*환자* "patient", *살인* "murder") is moved down.

It is generated by [`tools/build-dictionary-ko.mjs`](tools/build-dictionary-ko.mjs)
(`npm run build:words:ko`; the first run downloads about 70 MB). Hand-written
meanings, song words and words to leave out are in
[`tools/overrides-ko.mjs`](tools/overrides-ko.mjs); edit that file when a meaning
looks wrong, then rebuild.

Some words mean something else inside a grammar pattern: *모르다* is "not to
know", but *-(으)ㄹ지도 모르다* is "might". When a word's lyric line uses such a
pattern, the word list and the back of the flashcard say so. The patterns are a
hand-written list in [`js/grammar-ko.js`](js/grammar-ko.js); add to it there.

Korean has no lists by language function and no built-in phrases yet. Phrases
can be picked by hand.

### English

`data/words.en-es.json`, `words.en-zh.json` and `words.en-ru.json` hold the same
4,242 English word forms — those used at least 10 times per million words in
film subtitles — with meanings in Spanish, Chinese and Russian. Each form
points at its dictionary word (*went* → *go*, *children* → *child*) and says
which form it is. Only the list for the chosen language is downloaded (about
100 KB).

Lyrics are full of contractions and clipped spellings, so the app opens them
up before looking words up: *don't* → *do* + *not*, *I'm* → *I* + *am*,
*lovin'* → *loving*, *'cause* → *because* ([`js/lang-en.js`](js/lang-en.js)).

The lists are generated by
[`tools/build-dictionary-en.mjs`](tools/build-dictionary-en.mjs) and committed:

```bash
node tools/build-dictionary-en.mjs --min-freq 20
```

The first run downloads its sources (about 110 MB) into `tools/.cache/`. Add
`--review` to print the words worth checking by hand.

Meanings come from Wiktionary (Spanish, Russian) and ECDICT (Chinese), picked
automatically. The commonest words — the small grammar words, and words with
many senses such as *get* and *run* — are written by hand in
[`tools/overrides-en.mjs`](tools/overrides-en.mjs): about 670 entries, which
cover nearly 1,000 of the 4,242 forms. That is the file to edit when a meaning
looks wrong; then rebuild.

To add another language for the meanings, give the builder a source for it,
list it under `natives` in [`js/edition.js`](js/edition.js), and add a column to
the overrides.

## Word lists by language function (French and Spanish)

Above the word list, the French page sorts your words by what they do in the
songs they came from. Pick a list to show only its words; the flashcards and
the CSV download then use that list too.

| List | What it collects | Found by |
| --- | --- | --- |
| **Expressive** | feelings: *aime*, *regrette*, *cœur*, *triste* | the word's dictionary form is on a hand-made list of feeling words |
| **Narrate** | telling a story: *était*, *parti*, *d'abord*, *puis*, *ensuite*, *enfin* | an imperfect, simple past or past participle (also after *avoir*/*être*: *il m'a dit*), or a time word |
| **Describe** | adjectives: *belle*, *rouge*, *seul* | the word is an adjective |
| **Directive** | commands and invitations: *viens*, *reste*, *dis-moi*, *ne me quitte pas* | a present-tense form that can be an imperative, with no subject before it (*Viens avec moi*, not *Tu viens ?*) |
| **Phatic** | greetings and interjections: *salut*, *merci*, *ah*, *allez*, *ah bon* | always for greetings and interjections; *allez*, *bon*, *tiens*, *écoute* only when they stand apart (*Allez, viens*, not *Vous allez partir*) |

A word can be in several lists, and **Other words** holds the rest (mostly
nouns and small grammar words). Every use of a word in a song is checked, and
the lyric line kept as its example is the one that shows the most of its jobs.
The rules are in [`js/functions-fr.js`](js/functions-fr.js); edit the word
lists at the top of that file to move a word. Words saved before the lists
existed are sorted from their saved line when the page opens.

Spanish has the same five lists, with its own rules in
[`js/functions-es.js`](js/functions-es.js). Commands are harder to tell there:
*canta* is both "sing!" and "he/she sings". *Dime*, *bésame* and *no me dejes*
are certain; *Baila conmigo* counts because the verb opens its clause.

The sorting is by rule, not by understanding, so expect some misses: a line
that carries on a sentence from the line before can make a verb look like an
order (*Et le soleil / brille*), and a word only gets the jobs it does in the
songs you added.

## Phrases (French, Spanish and Korean)

Besides single words, the main page saves phrases (for Korean, only those you
pick yourself):

- **A built-in list** of about 130 set expressions that mean more than their
  words — *tu me manques* ("I miss you"), *il était une fois*, *ne me quitte
  pas*, *ah bon*, *s'il te plaît*. When you add a song, any of these it contains
  are saved with its words, already sorted into the lists above and with a
  hand-written meaning. The list is in [`js/phrases-fr.js`](js/phrases-fr.js);
  add a line there to add a phrase. Matching ignores capitals, punctuation,
  hyphens and elisions, so *Tu m'manques* and *tu me manques* are the same;
  other spellings (feminine forms, dropped *ne*) are listed as `forms`.
  Spanish has its own list of about 80 in [`js/phrases-es.js`](js/phrases-es.js).
- **Picked by hand.** Press **Lyrics** next to a song, then tap the first and
  last word of a phrase. The lists it belongs to are suggested from its words
  (or taken from the built-in list) and can be changed before saving. Type a
  meaning, or leave it empty and it is translated for you.
- **From a saved word.** Every word in your list has **Save lyric as phrase**
  under its lyric. It opens that line with the whole of it picked: save it as
  it is, or tap the first and last word of a shorter phrase. This works after
  the song has left the Songs list.

Phrases sit in the same list as words, marked "phrase", and work the same way:
lists, flashcards (the gap card blanks the whole phrase; typed answers ignore
hyphens and punctuation), removing, line translation and the CSV.
**Show → Phrases only** lists just them. A phrase counts as being as common as
its rarest word, for "Hide basics" and sorting.

A phrase is one stretch of one lyric line; it cannot run across two lines.

## Pronunciation

The speaker button next to a word or a lyric line reads it aloud with the
browser's built-in speech synthesis. That keeps it free: there are no audio
files to host and no text-to-speech service to pay for, and with a voice
installed on the device it works offline.

The app picks the best voice it finds for the language being learned (French,
Mexican Spanish, Korean or American English); you can choose another under
**Flashcards → Options and help → Voice**.

## Flashcards

**Flashcards** opens a practice session on the words in your list (minus any
hidden by "Hide basics"). It combines the methods with the best evidence
behind them:

- **Recall before you look.** Each card asks a question and waits. Trying to
  remember, even when you fail, fixes a word far better than re-reading it.
- **Spaced repetition.** After each card you say how it went — Again, Hard,
  Good or Easy — and the word is scheduled to return just before you are
  likely to forget it: in a day or two at first, then weeks, then months. The
  scheduler is [FSRS-6](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm),
  from the open FSRS family built into Anki, with its default settings and a
  90% recall target. It is in [`js/srs.js`](js/srs.js).
- **A few new words a day** (5, 10 or 20), commonest first, mixed in with the
  reviews. A word you miss comes back a few cards later in the same session.
- **Both directions, in context.** A word is first shown on its own for you to
  recall the meaning. Once you know it, it also appears as a gap in its lyric
  line, to be recalled (and typed, if you like) from its meaning.
  Producing a word is harder than recognising it and makes the memory stronger.
- **Sound.** The word is read aloud when its card appears, and the lyric
  line when a gap card is answered.

Progress is saved in the browser with the word list. "Clear list" resets it.

## Limits

- **Meanings are for the dictionary form.** *yeux* is listed under *œil*,
  *suis* under *être*. A word with two readings shows the likelier one first.
- **English meanings beyond the commonest words are picked automatically** and
  have not all been read by a person. Expect the occasional odd choice — a
  rare synonym, or the wrong sense of a word with several. The interface and
  the grammar notes ("verb · from go · past") are in English in both versions.
- **Line translation** uses the browser's built-in translator where there is
  one (Chrome on a computer). Elsewhere it uses MyMemory, which allows roughly
  5,000 characters a day per visitor — a few hundred lyric lines.
- **Your word list and flashcard progress stay in one browser.** Clearing site
  data deletes them, and they do not sync between devices. Download the CSV to
  keep a copy of the words.
- **Voices depend on the device.** Phones, Macs, Chrome and Edge usually come
  with French and English voices. Where one is missing (for example a French
  voice in Firefox on a Windows PC set up in English) the app says so; add the
  voice in the system's speech settings. A word read on its own can also be ambiguous — *est* is "is" or
  "east" — so the lyric line is the better guide to how it sounds in use.
- **Lyrics are crowd-sourced.** Some songs are missing, and some transcriptions
  have typos.

## Credits

- Lyrics: [LRCLIB](https://lrclib.net) and [lyrics.ovh](https://lyrics.ovh)
- Line translation fallback: [MyMemory](https://mymemory.translated.net)
- French word list: frequencies from [Lexique 3.83](https://www.lexique.org)
  (CC BY-SA 4.0); meanings from [WikDict](https://www.wikdict.com), from
  Wiktionary (CC BY-SA 3.0)
- Spanish word list: [spanish_data](https://github.com/doozan/spanish_data), from
  Wiktionary (CC BY-SA) and [FrequencyWords](https://github.com/hermitdave/FrequencyWords)
  (CC BY-SA)
- Korean word list: [Basic Korean Dictionary](https://krdict.korean.go.kr) of the
  National Institute of Korean Language (CC BY-SA 2.0 KR), from
  [this copy](https://github.com/spellcheck-ko/korean-dict-nikl-krdict) of its data,
  and [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (CC BY-SA 4.0)
- English word lists:
  - frequencies from [FrequencyWords](https://github.com/hermitdave/FrequencyWords),
    counted from OpenSubtitles 2018 (CC BY-SA 4.0)
  - word forms from the AGID inflection list in
    [SCOWL](https://github.com/en-wl/wordlist) (© Kevin Atkinson, free to use
    and distribute)
  - Spanish and Russian meanings from [WikDict](https://www.wikdict.com), from
    Wiktionary (CC BY-SA 3.0)
  - Chinese meanings from [ECDICT](https://github.com/skywind3000/ECDICT) (MIT)

The code is MIT licensed (see `LICENSE`). The files in `data/` are derived
from the datasets above and are shared under CC BY-SA 4.0.
The Sora font in `fonts/` is under the SIL Open Font License 1.1
(see `fonts/Sora-OFL.txt`).
