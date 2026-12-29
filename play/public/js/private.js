// One person alone at the screen. Nothing of it may be left when the next one sits down:
// the page is emptied on every cover, the model is emptied at the end, and behind the cover the drawing shows only the person whose turn it is.

import { el } from './dom.js';
import * as stage from './stage.js';
import * as api from './api.js';
import { converse, spoken, scale, sure, forget } from './talk.js';
import { text } from './lines.js';
import { vigour, goods } from './resources.js';
import { list } from './text.js';
import { show } from './picture.js';
import { open as openBook, close as closeBook } from './book.js';

let current = null; // the model of whoever is uncovered, so that Escape and blur reach it from anywhere

function cover() {
  if (!current || current.covered) return;
  current.covered = true;
  current.face();
  current.draft = stage.typed();
  closeBook();
  curtain(current.name, current.others);
  stage.hold('zugedeckt');
  stage.reply({ cover: true });
}
addEventListener('blur', cover);
document.addEventListener('visibilitychange', () => { if (document.hidden) cover(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) { e.preventDefault(); cover(); } });

/** Names the person and shows nothing else. */
function curtain(name, others, before) {
  stage.clear();
  stage.mode('cover');
  stage.where('alle anderen sehen weg');
  stage.title(`Nur ${name}.`);
  stage.lines(before ? text(before) : null, text(others.length ? `${list(others)} ${others.length > 1 ? 'sehen' : 'sieht'} weg, bis ${name} fertig ist.` : 'Alle anderen sehen weg.', 'soft'));
}

/**
 * Leads one person through their private side. early: before the open deed, only to talk.
 * Returns { token, key } or, early, nothing of interest.
 */
export async function aside({ view, id, early = false, before = '', draft = '', notice = '' }) {
  const who = view.players.find((p) => p.id === id), others = view.players.filter((p) => p.id !== id && !p.gone).map((p) => p.name);
  const m = { game: view.game, player: id, name: who.name, others, speaker: 'Du', log: [], draft, notice, early, view, key: view.key?.id, covered: true, deed: null,
    render, ask: prompt, confirm: async (x) => { x.deed = x.weighed; x.weighed = null; x.talk = null; x.log = []; }, enough: (x) => { if (x.deed || x.sure || x.early) return { done: true }; x.sure = true; x.notice = `${x.name} tut heute Nacht nichts heimlich? Enter deckt zu.`; return null; }, undo: (x) => { const had = x.deed; x.deed = null; return had; } };
  m.face = (of = id) => {
    const p = view.people.find((x) => x.id === of) ?? who;
    if (m.seen === p.id) return;
    m.seen = p.id;
    show({ aside: true, world: view.world.id, drawn: view.world.drawn, where: view.scene?.where, situation: view.scene.id, step: 'secret', person: p.id, phase: view.phase, round: view.round, style: view.style, words: `${p.name}, ${p.is}. ` });
  };
  m.face();
  let failure = '';
  for (;;) {
    curtain(who.name, others, before);
    stage.notice(failure); failure = '';
    // The one before has just pressed Enter. A moment passes before the cover can be lifted.
    await stage.go(`Ich bin ${who.name}, und niemand sieht zu`, { guard: 700 });
    if (!m.me) {
      stage.hold('einen Augenblick');
      try { m.me = (await api.alone(view.game, id)).me; } catch (e) { failure = e.message; continue; }
      m.talksLeft = m.me.talksLeft;
    }
    m.covered = false; current = m;
    stage.clear();
    stage.mode('private');
    stage.where('alle anderen sehen weg');
    stage.title(`Nur ${who.name}.`);
    const end = await converse(m);
    if (end.cover) continue;
    m.face();
    const out = { token: m.deed?.token, key: m.key };
    current = null;
    stage.clear();
    forget(m);
    return out;
  }
}

function render(m) {
  const { me } = m;
  m.face(m.talk && !m.weighed ? m.talk.id : undefined);
  stage.lines(m.weighed ? scale(m) : m.talk || m.log.length ? spoken(m) : knows(m));
  stage.strip(m.deed && !m.weighed ? el('span', el('span.soft', 'Heute Nacht: '), m.deed.understood, ' ', stage.quiet('zurücknehmen', () => { m.deed = null; m.draft = stage.typed(); render(m); })) : null, vigour({ name: me.name, ...me.strength }));
  stage.foot(
    m.early ? el('span') : el('span', 'Den Schlüssel soll haben: ', stage.choice('key', 'Wer den Schlüssel haben soll', m.view.players.filter((p) => !p.gone).map((p) => [p.id, p.name]), m.key, (k) => { m.key = k; })),
    el('span', m.talk && !m.weighed ? stage.quiet('Gespräch beenden', { leave: true }) : null, ' ', stage.quiet('Was du weißt', () => openBook(m.view, me)), ' ', stage.quiet('Fertig, zudecken', { done: true })),
  );
}

const fact = (label, t) => (t ? el('p', el('span.label', label), t) : null);

/** The person's own side: what is new, what nobody else knows, what they want and what is theirs. */
function knows({ me }) {
  return [
    ...(me.news ?? []).map((t) => text(t, 'loud')),
    me.wounded ? text('Du bist verletzt. Noch eine Verletzung, und du stirbst.', 'loud') : null,
    fact('Das weißt nur du', me.onlyYouKnow),
    fact('Dein Geheimnis', me.secret),
    fact('Dein Ziel', me.goal),
    fact('Davon weißt du', me.stashes?.join(' ')),
    ...(me.yourSecrets?.length ? [fact('Was du getan hast', me.yourSecrets.join(' '))] : []),
    me.own !== undefined ? el('p.own', el('span.label', 'Dein Eigenes'), me.own ? goods('', me.own, 0, 6) : null, me.own ? `${me.own}` : 'nichts') : null,
  ];
}

function prompt(m) {
  if (m.weighed) return { who: m.name, hint: sure(m) };
  if (m.talk) return { who: m.name, to: m.talk.name, hint: 'Antworte. Enter ohne Worte beendet das Gespräch.' };
  if (m.early || !m.me.canSecret) return { who: m.name, hint: m.talksLeft ? 'Mit wem willst du reden?' : 'Du hast für heute genug geredet.' };
  return { who: m.name, hint: m.deed ? 'Enter deckt zu, und du bist fertig. Oder schreib etwas anderes.' : m.talksLeft ? 'Was tust du heimlich? Oder mit wem willst du reden?' : 'Was tust du heimlich?' };
}
