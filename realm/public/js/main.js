// Start of the page: go on with a game or lead into a new one. The game itself is played on game.html.

import * as stage from './stage.js';
import * as api from './api.js';
import { choose } from './begin.js';
import { button } from './sound.js';
import { tr } from './say.js';

const play = (id) => location.replace(`game.html#${encodeURIComponent(id)}`);

document.querySelector('header').append(button());

async function run() {
  stage.hold(tr`einen Augenblick`);
  const saved = decodeURIComponent(location.hash.slice(1));
  // An address from before the map leads to the game as well, as long as it is there.
  if (saved && await api.get('view', { game: saved }).catch((e) => { if (e instanceof api.Failed) throw e; return null; })) return play(saved);
  const got = await choose();
  history.replaceState(null, '', location.pathname);
  play(got.view?.id ?? got.game);
}

run().catch((e) => {
  console.error(e);
  // The game lies on the server. Loading the page again leads back into it.
  stage.clear(); stage.mode('wait');
  stage.notice(e instanceof api.Failed ? e.message : tr`Hier ist etwas schiefgegangen. Lade die Seite neu und versuch es noch einmal.`);
  stage.go(tr`noch einmal`).then(() => location.reload());
});
