// The TV's own Spotify login, for shows started with a keyboard on the Pi: once logged in,
// ufoscene on the TV starts each show's setlist itself, on the Spotify app that plays to the Pi.
//
// It uses ufoscene's own Spotify module (/ufo/spotify.js), so the tokens land in this origin's
// localStorage, where ufoscene in the TV page's iframe reads them, and the redirect URI is the
// one ufoscene derives for /ufo/: http://127.0.0.1/ufo/callback. Spotify's login page refuses
// to open in a frame, so this page takes the whole TV for a moment and goes back to /tv after.
import * as spotify from '/ufo/spotify.js';

/** Back to the TV page, which says `text` (see tv.js). */
function back(text) {
  localStorage.setItem('ufopi.say', text);
  location.replace('/tv');
}

// Alt + ← on Spotify's login page comes back here: that means "never mind", not "log in again"
const backAgain = () => back('Spotify login cancelled');
window.addEventListener('pageshow', (e) => e.persisted && backAgain());
const cameBack = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';

try {
  // back from Spotify (/ufo/callback): finish the login; otherwise start it
  const done = await spotify.handleCallback();
  if (cameBack && !done) backAgain();
  else if (done) back(done === 'Connected to Spotify' ? 'Logged in to Spotify ✓ The shows start their songs by themselves.' : done);
  else {
    const s = await (await fetch('/api/state', { cache: 'no-store' })).json();
    const id = s.spotify?.client_id || '';
    if (!id) back('No Spotify app yet: add its Client ID on the remote first.');
    else {
      spotify.setClientId(id);
      await spotify.login(); // leaves for accounts.spotify.com
    }
  }
} catch (e) {
  back(`Spotify login failed: ${e.message}`);
}
