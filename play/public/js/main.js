// Start of the page: continue a running game or lead into a new one.

import * as stage from './stage.js';
import * as api from './api.js';
import { choose, opening, outline } from './start.js';
import { play, persist } from './course.js';

const keep = (id) => history.replaceState(null, '', id ? `#${encodeURIComponent(id)}` : location.pathname);
const leave = () => { keep(''); location.reload(); };

/** The creed is the first thing said in a game. Nothing is lost when the beginning fails. */
async function begin(setup) {
  const speaker = await opening(setup);
  let draft = '', notice = '';
  for (;;) {
    stage.notice(notice);
    const { text } = await stage.ask({ who: speaker, draft, hint: 'Was soll das hier werden?' });
    draft = text.trim(); notice = '';
    if (!draft) continue;
    stage.busy(); stage.notice();
    outline(setup.world, .15, 'hook');
    // A world that is new may still be waiting for its first scenes.
    const slow = setTimeout(() => stage.where('die erste Szene wird noch geschrieben'), 3500);
    try { return (await api.begin({ world: setup.world.id, players: setup.players, key: setup.key, rounds: setup.rounds, creed: draft })).view; }
    catch (e) { notice = e.message; } finally { clearTimeout(slow); }
  }
}

async function run() {
  stage.hold('einen Augenblick');
  const saved = decodeURIComponent(location.hash.slice(1));
  let view = null;
  if (saved) try { view = (await persist(() => api.game(saved))).view; } catch { keep(''); }
  if (!view) {
    const start = await persist(api.start);
    const chosen = await choose(start);
    if (chosen.game) stage.hold('einen Augenblick');
    view = chosen.game ? (await persist(() => api.game(chosen.game))).view : await begin(chosen);
  }
  keep(view.game);
  await play(view);
  leave();
}

run().catch((e) => {
  console.error(e);
  // The game itself lies on the server. Loading the page again leads back into it.
  stage.clear();
  stage.mode('wait');
  stage.notice('Hier ist etwas gerissen. Das Spiel selbst ist gespeichert.');
  stage.go('weiter, wo wir waren').then(() => location.reload());
});
