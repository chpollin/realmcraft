// The exchange in the input line. It is the same at the table and alone: words go to the server, and what they were understood as comes back.

import { el } from './dom.js';
import * as stage from './stage.js';
import * as api from './api.js';
import { said, text, row } from './lines.js';
import { Voice } from './voice.js';
import { agrees, declines } from './text.js';

/**
 * m is what one exchange knows:
 *   game, player (only when that person is alone), speaker (name), log, talk, weighed, draft, notice, covered
 *   render(m)  puts the lines on the page        ask(m)  what the input line shows
 *   confirm(m) carries out the weighed deed and returns something when the exchange is over
 *   enough(m)  what an empty line ends the exchange with, if anything
 *   route(text) may lead somewhere else           undo(m) takes back what was decided before
 * Returns what ended it.
 */
export async function converse(m) {
  for (;;) {
    if (m.covered) return { cover: true };
    m.render(m);
    stage.notice(m.notice);
    const a = await stage.ask({ ...m.ask(m), draft: m.draft, marked: m.refused });
    m.refused = false;
    if (m.covered || a.cover) return { cover: true };
    m.draft = '';
    if (a.leave) { leave(m); continue; }
    if (!('text' in a)) { m.draft = stage.typed(); return a; }
    const words = a.text.trim();
    m.notice = '';
    if (m.weighed && agrees(words, m.weighed.final)) {
      const over = await attempt(m, words, () => m.confirm(m));
      if (over) return over;
      continue;
    }
    if (declines(words) && (m.weighed || m.undo?.(m))) { m.weighed = null; continue; }
    if (!words) { if (m.weighed) m.notice = 'Dafür genügt Enter nicht. Schreib ja, wenn es geschehen soll.'; else if (m.talk) leave(m); else { const over = m.enough?.(m); if (over) return over; } continue; }
    m.sure = false;
    const elsewhere = m.route?.(words);
    if (elsewhere) return elsewhere;
    const answer = await attempt(m, words, () => api.say({ game: m.game, text: words, ...(m.player ? { player: m.player } : {}), ...(m.talk ? { with: m.talk.id } : {}) }));
    if (answer) take(m, words, answer);
  }
}

/** Nothing typed is lost: after a refusal or a failure the words are back in the line, and Enter sends them again. */
async function attempt(m, words, command) {
  stage.notice(); stage.busy();
  try { return await command(); }
  catch (e) {
    if (!(e instanceof api.Refused || e instanceof api.Failed)) throw e;
    m.draft = words; m.refused = e instanceof api.Refused;
    m.notice = e instanceof api.Failed ? `${e.message} Enter versucht es noch einmal.` : e.message;
    return null;
  } finally { stage.busy(false); }
}

function leave(m) { m.talk = null; m.log = []; }

function take(m, words, a) {
  if (a.kind === 'weighed') { m.weighed = { ...a, said: words }; return; }
  m.weighed = null;
  const entry = { said: words };
  if (a.kind === 'unclear') entry.plain = a.text;
  else {
    if (a.kind === 'talk') {
      if (m.talk?.id !== a.who.id) m.log = [];
      m.talk = a.who;
      if (a.talksLeft !== undefined) m.talksLeft = a.talksLeft;
      entry.learned = a.learned ?? [];
    }
    entry.who = a.who?.name ?? '';
    entry.voice = new Voice(a.tell, () => { if (!m.covered && m.log.includes(entry)) m.render(m); }, entry.who);
  }
  m.log = [...m.log, entry].slice(-3);
}

/** What was said so far, as lines. */
export const spoken = (m, last = 3) => m.log.slice(-last).flatMap((e) => [
  said(m.speaker, e.said),
  e.voice ? el('p', e.who ? el('span.who', e.who) : null, e.voice.node()) : text(e.plain, 'loud'),
  ...(e.voice && !e.voice.live ? (e.learned ?? []).map((t, i) => row({ k: '+', text: t, note: i ? '' : 'das weißt du jetzt' })) : []),
]);

/** A deed before it counts. */
export const scale = (m) => [
  said(m.speaker, m.weighed.said),
  text(m.weighed.understood),
  ...m.weighed.rows.map(row),
];

export const sure = (m) => (m.weighed.final ? 'Das ist endgültig. Schreib ja, oder etwas anderes.' : 'Soll es so geschehen? Enter sagt ja. Oder schreib etwas anderes.');
export const forget = (m) => { for (const e of m.log) e.voice?.forget(); for (const k of Object.keys(m)) delete m[k]; };
