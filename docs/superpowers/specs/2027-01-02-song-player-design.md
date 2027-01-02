# Song player — design

Status: **not built** (2027-01-02). Spotify's developer policy does not allow combining its content with song lyrics, and
playing songs beside them would add to that. Each song links to Spotify instead. Its branding rules also forbid playback
controls on top of cover pictures, as proposed below.

**Goal:** play a song inside wordNab while studying its words, without switching to Spotify. The owner mostly uses the
app on an iPhone and has Spotify Premium.

**Approaches considered**

- *Spotify's Web Playback SDK* (chosen): full songs and our own controls. Needs Premium and extra permission. A test page
  on the owner's iPhone played past 0:30, and kept playing with the screen locked and after switching apps.
- *Remote control of the Spotify app*: steadier in the background, but Spotify has to be open already.
- *Spotify's embedded player*: no new permission, but may only play 30-second clips on phones.

**What the learner sees**

- A play button on each song's cover picture. It becomes a pause button while that song plays. Songs without lyrics can
  be played too. Playing a song does not select it.
- Once a song is played, a slim bar at the bottom of the screen: title and artist, play/pause, back 5 seconds, a slider
  with the time, and close. Close stops the music.
- The bar also shows at the bottom of the lyrics and flashcards windows, so a line can be replayed while reading it.
- One song at a time. It stops at the end; the next song does not start by itself.
- Hearing a word or line spoken pauses the music. Play carries on from there.
- The same on the main page and on wordNab English.

**Permission**

- *Connect Spotify* asks for everything at once. Anyone already connected without it is asked when they first press
  play, after a short explanation. Until then the rest of the app works as before. If refused, only playing is missing.
- After approving, the learner lands back on wordNab and presses play again.
- The sign-in must record which permissions it has. Spotify's player requires access to the account's email and
  subscription details; wordNab does not read or store them.
- The two pages have separate sign-ins, so each asks once.

**Songs from the search box**

- Looked up on Spotify by title and artist when first played. Title, artist and length must agree closely; otherwise
  the app says the song was not found on Spotify rather than play a wrong one.
- They can be played only when Spotify is connected.

**When it does not work:** a plain message in the bar for no Premium, a song not available, no connection, a blocked
player, or playing having moved to another device.

**Constraints**

- Phones allow sound only straight after a tap, so Spotify's player is loaded when the page opens if permission is
  already there, not on the first press. Without permission it is not loaded at all.
- Both pages' security rules must allow Spotify's player script (`sdk.scdn.co`), and no more than it needs.
- The bar must not cover the end of the page, the undo message, or the iPhone's home bar.

**Not included:** highlighting lyrics in time with the music, jumping to a line, playlists or a queue, volume (the phone's
buttons do that), and playing without Premium.

**Left to the builder:** exact look, wording of messages, and how closely a searched song must match.
