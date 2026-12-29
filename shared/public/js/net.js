// How a page asks its server. A refusal is a sentence of the game for the player, a failure is something that can be repeated.

import { language, tr } from './say.js';

export class Refused extends Error {}
export class Failed extends Error {}
const LOST = tr`Die Verbindung zum Spiel ist weg. Läuft der Server noch?`;
const BROKEN = tr`Die Verbindung ist abgerissen.`;

export const request = (path, body) => fetch(`/api/${path}`, body ? { method: 'POST', headers: { 'content-type': 'application/json', 'x-language': language().id }, body: JSON.stringify(body) } : { headers: { 'x-language': language().id }, cache: 'no-store' });

export async function call(path, body) {
  let answer, data;
  try { answer = await request(path, body); data = await answer.json(); } catch { throw new Failed(LOST); }
  if (data.refused) throw new Refused(data.refused);
  if (!answer.ok || data.error) throw new Failed(data.error || LOST);
  return data;
}
export const get = (command, query = {}) => call(`${command}?${new URLSearchParams(query)}`);

/** Passes on each piece of text as it is written. */
export async function read(asked, onText) {
  let answer;
  try { answer = await asked; } catch { throw new Failed(LOST); }
  if (answer.headers.get('content-type')?.startsWith('application/json')) {
    const data = await answer.json().catch(() => ({}));
    throw data.refused ? new Refused(data.refused) : new Failed(data.error || LOST);
  }
  if (!answer.ok || !answer.body) throw new Failed(BROKEN);
  const reader = answer.body.pipeThrough(new TextDecoderStream()).getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      onText(value);
    }
  } catch { throw new Failed(BROKEN); }
}

/** The next piece of a world that is being thought up. */
export const talk = (body, onText) => read(request('talk', body), onText);
