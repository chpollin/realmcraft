// The first version of the game in the browser, after the rules in game/.
//   npm run play

import { pathToFileURL } from 'node:url';
import { Bad, open, runServer } from '../shared/http.mjs';
import { KIT } from './kit.mjs';
import { createTable, Refused } from './table.mjs';
import { FOLDER } from './worlds.mjs';

const GAME = {
  kit: KIT, worlds: FOLDER, table: createTable, Refused,
  pages: [new URL('./public', import.meta.url), new URL('../shared/public', import.meta.url)],
  text: ['talk'],
  post: ['world', 'new', 'alone', 'say', 'do', 'seal', 'takeover'],
  get: {
    start: (q, table) => table.start(),
    world: (q, table) => table.worldNow(q.id),
    game: (q, table) => ({ view: table.view(q.id) }),
    style: (q, table) => table.style(q.game),
    tell(q, table) {
      const text = table.tell(q.id);
      if (!text) throw new Bad(404, 'Diese Erzählung gibt es nicht mehr.');
      return { spoken: text };
    },
  },
};

export const serve = ({ port = 4321 } = {}) => open(GAME, port);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await runServer(serve, Number(process.env.REALMCRAFT_PLAY_PORT ?? 4321));
