// The commands of this version's server.

import { Failed, Refused, call, get, read, request } from './net.js';
import { tr } from './say.js';

export { Failed, Refused, get };
export const post = call;
export const start = () => get('start');

/** An answer that comes line by line: parts to show at once, and at the end what holds. */
export async function stream(command, body, onPart = () => {}) {
  let rest = '', last = null;
  await read(request(command, body), (text) => {
    rest += text;
    const rows = rest.split('\n');
    rest = rows.pop();
    for (const row of rows) { const got = JSON.parse(row); if (got.part) onPart(got.part); else last = got; }
  });
  if (last?.error) throw new Refused(last.error);
  if (!last) throw new Failed(tr`Die Spielleitung hat nicht zu Ende gesprochen. Bitte noch einmal.`);
  return last;
}
