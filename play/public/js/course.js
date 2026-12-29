// The course of a game after its beginning: the table, everyone alone, what happened, and again until the end.

import { el } from './dom.js';
import * as stage from './stage.js';
import * as api from './api.js';
import { converse, spoken, scale, sure, forget } from './talk.js';
import { aside } from './private.js';
import { happened, replace } from './happened.js';
import { ending } from './ending.js';
import { text, row } from './lines.js';
import { resources } from './resources.js';
import { callStores, quote } from './text.js';
import { show, sign } from './picture.js';
import { open as openBook } from './book.js';
import { remember } from './memory.js';

let table = null; // the exchange at the table, so that Escape can end a conversation there

export async function play(view) {
  callStores(view.stores.name);
  let lost = 0;
  for (;;) {
    remember(view);
    margin(view);
    if (view.phase === 'end') return ending(view);
    view = await replace(view);
    const over = view.step === 'secret' ? await turns(view) : await atTable(view, lost);
    if (over.result) {
      const next = await happened(over, view);
      lost = Math.max(0, view.stores.now - next.stores.now);
      view = next;
    } else view = over.view;
  }
}

/** The signs of the laws in force stand in the margin of the drawing. */
function margin(view) {
  document.getElementById('signs').replaceChildren(...(view.signs ?? []).map((s) => {
    const law = view.customs.find((c) => c.id === s.custom);
    return law ? el('li', sign(s.strokes, view.style, law.law)) : null;
  }).filter(Boolean));
}

export const picture = (view, more = {}) => show({ world: view.world.id, drawn: view.world.drawn, where: view.scene?.where, situation: view.scene?.id ?? '', step: view.step, person: '', phase: view.phase, round: view.round, style: view.style, words: `${view.scene?.text ?? ''} `, ...more });

/** Everyone sees the scene. Whoever has the key says what happens. Returns the answer of the server to the deed. */
async function atTable(view, lost) {
  stage.clear();
  stage.mode('table');
  const m = table = {
    game: view.game, view, lost, log: [], draft: '', notice: '', speaker: view.solo ? 'Du' : view.key?.name ?? '',
    render: scene, ask: prompt,
    confirm: () => api.act(view.game, m.weighed.token),
    route: (words) => toAside(view, words),
  };
  for (;;) {
    const a = await converse(m);
    if (!a.alone) { table = null; forget(m); return a; }
    // Somebody goes away from the table to talk to a person alone. What stood on the table waits.
    await aside({ view, id: a.alone, early: true, draft: a.words ?? '' });
    stage.clear();
    stage.mode('table');
  }
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && table?.talk && !document.querySelector('dialog[open]')) stage.reply({ leave: true });
});

/** „Velten: ich rede mit Gela“ leads Velten to their own side when somebody else has the key. */
function toAside(view, words) {
  if (view.solo) return null;
  const [, name, rest] = words.match(/^\s*([^:„“"]{2,24}):\s*(.*)$/s) ?? [];
  const p = name && view.players.find((x) => !x.gone && x.name.toLowerCase() === name.trim().toLowerCase());
  return p && p.id !== view.key?.id ? { alone: p.id, words: rest } : null;
}

const OF_YOU = /\b(du|dich|dir|dein\w*)\b/i;

function scene(m) {
  const { view } = m, { scene: s } = view;
  const last = view.phase === 'trial';
  stage.where(m.talk && !m.weighed ? `${m.speaker === 'Du' ? 'du sprichst' : `${m.speaker} spricht`} mit ${m.talk.name}` : m.weighed ? 'noch ist nichts geschehen' : `${view.world.title}, ${last ? 'die Prüfung' : `Runde ${view.round} von ${view.of}`}`);
  if (m.weighed) stage.lines(scale(m));
  else if (m.talk) stage.lines(spoken(m));
  else stage.lines(
    ...(s.because ?? []).slice(-1).map((b) => text(`Das kommt aus Runde ${b.round}: ${quote(b.said)}`, 'soft')),
    text(s.text),
    s.omen ? text(s.omen, 'loud') : null,
    ...(view.you?.news ?? []).map((t) => text(t)),
    view.you?.onlyYouKnow && !(s.open ?? []).some((o) => o.part === 'fact') ? el('p', el('span.soft', 'Nur du weißt: '), view.you.onlyYouKnow) : null,
    ...(s.open ?? []).map((o) => row({ k: '?', text: o.text })),
    spoken(m, 1),
  );
  const strength = view.strength && { ...view.strength, name: view.solo ? 'Deine' : view.strength.name };
  stage.strip(m.weighed ? resources({ ...view, stores: ahead(view.stores, m.weighed.rows) }, strength, view.stores.now - ahead(view.stores, m.weighed.rows).now) : resources(view, strength, m.lost));
  if (view.solo && strength) document.querySelector('.force span').firstChild.data = 'Deine Kraft';
  stage.foot(
    view.solo ? el('span', m.talk && !m.weighed ? stage.quiet('Gespräch beenden', { leave: true }) : null)
      : el('span', 'Allein mit jemandem reden: ', view.players.filter((p) => !p.gone).map((p) => [stage.quiet(p.name, { alone: p.id }, { 'aria-label': `${p.name} redet allein mit jemandem` }), ' '])),
    el('span', !view.solo && !m.weighed && OF_YOU.test(s.text) ? `„du“ ist ${view.to?.name ?? view.key?.name}   ` : '', stage.quiet('Gesetze, Leute, Bekanntes', () => openBook(view))),
  );
  picture(view, m.talk && !m.weighed ? { person: m.talk.id, step: 'talk' } : {});
}

/** The row of resources shows the loss before it counts. The rules write each loss of stores as „Vorrat −2“. */
function ahead(stores, rows) {
  const loss = rows.reduce((n, r) => n + (r.k === '-' ? Number(r.text.match(/^Vorrat −(\d+)/)?.[1] ?? 0) : 0), 0);
  return { ...stores, now: Math.max(0, stores.now - loss) };
}

function prompt(m) {
  const { view } = m, who = view.solo ? '' : view.key?.name ?? '';
  if (m.weighed) return { who, hint: sure(m) };
  if (m.talk) return { who, to: m.talk.name, hint: 'Antworte. Enter ohne Worte beendet das Gespräch.' };
  return { who, hint: view.solo ? 'Was tust du? Oder mit wem willst du reden? Schreib es, wie du es sagen würdest.' : view.round === 1 ? `Was tut ihr? Schreib es, wie ${who} es sagen würde.` : `${who} hat den Schlüssel. Was geschieht?` };
}

/** Everyone is alone once. The cover for the next one comes at once, and the choice is sent behind it. */
async function turns(view) {
  let notice = '', first = true;
  for (;;) {
    const id = view.waitingFor[0];
    if (!id) return { view: (await persist(() => api.game(view.game))).view };
    const before = first && view.declared ? `${view.key?.name ?? 'Der Schlüssel'} hat gesagt, was geschieht. Jetzt ist jeder kurz allein.` : '';
    const chosen = await aside({ view, id, before, notice });
    first = false; notice = '';
    const others = view.waitingFor.slice(1);
    stage.mode('cover');
    stage.where('');
    stage.title(others.length ? 'Wechselt den Platz.' : 'Alle dürfen schauen.');
    stage.hold(others.length ? 'einen Augenblick' : 'es wird Nacht');
    try {
      const answer = await persist(() => api.seal({ game: view.game, player: id, ...(chosen.token ? { token: chosen.token } : {}), ...(chosen.key ? { key: chosen.key } : {}) }));
      if (answer.result) return answer;
      view = answer.view;
    } catch (e) {
      // The rules refuse the secret deed. Only this person learns why, on their own side.
      if (!(e instanceof api.Refused)) throw e;
      notice = e.message;
    }
  }
}

/** Repeats a command after a failure when somebody asks for it. A refusal goes on to the caller. */
export async function persist(command) {
  for (;;) {
    try { const answer = await command(); stage.notice(); return answer; }
    catch (e) {
      if (!(e instanceof api.Failed)) throw e;
      stage.notice(e.message);
      await stage.go('noch einmal versuchen');
      stage.hold('einen Augenblick');
    }
  }
}
