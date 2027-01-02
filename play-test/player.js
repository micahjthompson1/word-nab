// THROWAWAY: does a full song play inside a phone browser? Delete this folder
// once that is answered. It changes nothing in the app itself.

import { CONFIG } from '../js/config.js';
import { codeChallenge, fetchRecentTracks, isConnected } from '../js/spotify.js';
import { SHARED, load } from '../js/storage.js';

const $ = (id) => document.getElementById(id);
const SCOPES = `${CONFIG.spotifyScope} streaming user-read-email user-read-private user-modify-playback-state`;

let player;
let deviceId;
let track;
let started = false;

function log(text) {
  const item = document.createElement('li');
  item.textContent = text;
  $('log').append(item);
}

document.addEventListener('securitypolicyviolation', (event) => log(`Blocked by this page: ${event.blockedURI}`));

// Only the app's own address is registered with Spotify, so the sign-in
// finishes there. The app picks it up from sessionStorage as if it began it.
$('allow').addEventListener('click', async () => {
  const random = () => crypto.randomUUID().replaceAll('-', '');
  const verifier = random() + random();
  const state = random();
  sessionStorage.setItem(`${SHARED}spotify.pending`, JSON.stringify({ verifier, state }));
  window.location.assign(
    `https://accounts.spotify.com/authorize?${new URLSearchParams({
      client_id: CONFIG.spotifyClientId,
      response_type: 'code',
      redirect_uri: new URL('..', window.location.href).href,
      scope: SCOPES,
      code_challenge_method: 'S256',
      code_challenge: await codeChallenge(verifier),
      state,
    })}`,
  );
});

async function freshToken() {
  const tokens = load('spotify.tokens', null, SHARED);
  // Any request through the app's own code renews a token that has run out.
  if (!tokens || Date.now() > tokens.expiresAt - 60_000) await fetchRecentTracks();
  return load('spotify.tokens', null, SHARED).accessToken;
}

$('play').addEventListener('click', async () => {
  // Phones only allow sound that is switched on directly by a tap.
  player.activateElement();
  try {
    if (started) {
      await player.togglePlay();
      return;
    }
    log('Asking Spotify to play…');
    const response = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${await freshToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ uris: [`spotify:track:${track.id}`] }),
    });
    if (response.ok) {
      started = true;
      log('Spotify accepted.');
    } else {
      const detail = await response.json().catch(() => ({}));
      log(`Spotify refused (${response.status}): ${detail.error?.message ?? 'no reason given'}`);
    }
  } catch (error) {
    log(`Error: ${error.message}`);
  }
});

window.onSpotifyWebPlaybackSDKReady = () => {
  player = new window.Spotify.Player({
    name: 'wordNab play test',
    getOAuthToken: (give) => freshToken().then(give, (error) => log(`Error: ${error.message}`)),
    volume: 1,
  });
  player.addListener('ready', ({ device_id }) => {
    deviceId = device_id;
    log('Player ready.');
    $('play').disabled = false;
  });
  player.addListener('not_ready', () => log('Player went offline.'));
  player.addListener('autoplay_failed', () => log('The browser blocked the sound. Press Play again.'));
  for (const type of ['initialization_error', 'authentication_error', 'account_error', 'playback_error']) {
    player.addListener(type, ({ message }) => log(`${type}: ${message}`));
  }
  let paused;
  player.addListener('player_state_changed', (state) => {
    if (!state || state.paused === paused) return;
    paused = state.paused;
    $('play').textContent = paused ? 'Play' : 'Pause';
    log(paused ? 'Paused.' : 'Playing.');
  });
  player.connect().then((ok) => ok || log('The player could not connect.'));
  setInterval(async () => {
    const state = started && (await player.getCurrentState());
    if (state) $('time').textContent = `${clock(state.position)} of ${clock(state.duration)}`;
  }, 1000);
};

const clock = (ms) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

async function start() {
  if (!isConnected()) return log('Not signed in yet. Press Allow playing.');
  try {
    [track] = await fetchRecentTracks();
  } catch (error) {
    return log(`Error: ${error.message}`);
  }
  if (!track) return log('Spotify has no recent songs for this account.');
  $('song').textContent = `${track.title} – ${track.artist}`;
  const script = document.createElement('script');
  script.src = 'https://sdk.scdn.co/spotify-player.js';
  script.onerror = () => log('Could not load the Spotify player.');
  document.head.append(script);
}

start();
