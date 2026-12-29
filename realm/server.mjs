// RealmCraft after the open rulebook (rules.md).
//   npm run realm

import { pathToFileURL } from 'node:url';
import { open, runServer } from '../shared/http.mjs';
import { FOLDER, KIT, No, createTable } from './table.mjs';

const GAME = {
  kit: KIT, worlds: FOLDER, Refused: No,
  pages: [new URL('./public', import.meta.url), new URL('../shared/public', import.meta.url)],
  text: ['talk', 'hear', 'tell', 'years'],
  post: ['build', 'begin', 'carry', 'run', 'stake', 'choose', 'parry', 'drop', 'pass', 'secret', 'aim', 'signs', 'demand', 'takeover', 'end', 'speak'],
  get: Object.fromEntries(['start', 'made', 'view', 'rules', 'words'].map((c) => [c, (q, table) => table[c](q)])),
};

/** seed: tests roll the same dice each time. die: they say what the players roll. */
export const serve = ({ port = 4322, seed, die } = {}) => open({ ...GAME, table: (llm, more) => createTable(llm, { ...more, ...(seed ? { seed } : {}), die }) }, port);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await runServer(serve, Number(process.env.REALMCRAFT_PLAY_PORT ?? 4322));
