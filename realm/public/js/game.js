// The course of a game on its map. The server says in which phase it is, and each phase has one function here.

import { el } from './dom.js';
import * as api from './api.js';
import { icon } from './icon.js';
import { list, quote } from './text.js';
import { wear, wearLast } from './look.js';
import * as sound from './sound.js';
import * as effects from './effects.js';
import { bandWord, open as openLeaf, priceOf } from './leaf.js';
import { changes, outcome, run as roll } from './judge.js';
import { createMap, ui } from './map.js';
import * as event from './event.js';
import * as panel from './panels.js';
import { tr } from './say.js';

wearLast();
const { $ } = panel, id = decodeURIComponent(location.hash.slice(1));
/** view: what the server said last. board: what lies on the map just now, which runs behind while a round is played. pending: orders that are being weighed. */
const g = { view: null, board: null, who: undefined, picked: { unit: '', to: '' }, about: '', card: { kind: 'scene' }, pending: [], news: [], notice: '', next: '', hold: '', playing: true, answer: null, since: 0 };
const map = createMap($('map'), { onPick: pick, frame: () => { const z = ui(), side = Math.max(14 * z, (innerWidth - 1800 * z) / 2); return innerWidth < 768 ? { l: 10, r: 10, t: 60, b: 10 } : { l: 322 * z + side, r: 262 * z + side, t: 98 * z, b: innerHeight - $('orders').getBoundingClientRect().top + (g.view?.round <= 3 ? 44 : 12) * z }; } });
// The card at the left ends where the orders begin.
new ResizeObserver(() => document.documentElement.style.setProperty('--orders-top', `${$('orders').getBoundingClientRect().top}px`) ?? (innerWidth >= 768 && map.refit())).observe($('orders'));
const speaker = sound.button();
speaker.classList.add('tool');
const send = (more = {}) => ({ game: id, round: g.view?.round, ...(g.who ? { who: g.who } : {}), ...more });
const several = (view) => view.players.length > 1;
/** Whoever acts now. While a round is played with several people it is nobody. */
const acting = (view) => view.me?.id ?? (g.playing && several(view) ? undefined : view.actor);
/** What the server says now, if this page is behind. */
const moved = async () => { const v = (await api.get('view', { game: id, ...(g.who ? { who: g.who } : {}) }).catch(() => null))?.view ?? (g.who ? (await api.get('view', { game: id }).catch(() => null))?.view : null); return v && standOf(v) !== standOf(g.view) ? v : null; };
const standOf = (v) => [v.round, v.phase, v.chapters.length, v.waiting.join(), v.open?.unit ?? '', v.strike?.whom ?? '', Boolean(v.me?.secret)].join('|');
const reported = (view) => (view.told.at(-1)?.news ?? []).map((n) => ({ ...n }));
const does = { render, choose: (x) => { sound.cue('touch'); pick(x, ''); map.see(g.board.units.find((u) => u.id === x)?.at); }, stake, drop, demand, clear, aimless, open: weigh, look, pick: (c) => { g.card = c; if (c.kind === 'scene') { /* A second click must not pay what the first has opened. */ g.opened = performance.now(); clear(); } else render(); }, story: () => openLeaf(g.view, 'story'), aim: () => newAim(), marks: () => marks(true), begin: (to, words) => { pick(to); $('say').value = words; say(); } };

function use(view) { g.view = view; $('source').hidden = !view.land?.lines; g.board = view.board; wear(view.style); sound.world(view); sound.place(`${view.title} ${view.scene?.title ?? ''} ${view.scene?.text ?? ''}`); effects.sky(sound.around()); document.title = `${view.title}, RealmCraft`; }
function render() {
  if (!g.view) return;
  if (g.eye && !g.view.demand) { map.back(g.eye); g.eye = null; }
  const { view } = g, orders = g.playing ? [] : [...panel.standing(g), ...g.pending.filter((p) => p.unit && p.to)];
  map.show({ view, board: g.board, picked: g.picked, card: g.card.id, about: g.about, orders, news: orders.length || g.picked.unit || g.picked.to ? [] : g.news, sends: view.sends, you: acting(view) });
  panel.head(g, { aim: () => { if (!g.playing) { g.card = { kind: 'aim' }; render(); } }, book: () => openLeaf(view, 'sheet') }, speaker);
  panel.powers(g, map, (x) => pick(x, '')); panel.card(g, does); panel.orders(g, does); panel.entry(g, does); panel.runner(g); panel.team(g, does); panel.guide(g, does); panel.legend(g);
}
function clear() { g.picked = { unit: '', to: '' }; g.about = ''; g.card = { kind: 'scene' }; render(); }
function aimless() { g.picked.to = ''; render(); say(); }
const say = () => { const s = $('say'); if (s.disabled || innerWidth < 768) return; s.focus({ preventScroll: true }); s.setSelectionRange(s.value.length, s.value.length); };

/** A click on the map: who does it, then where or to whom. */
function pick(x, order) {
  if (g.playing) return;
  g.notice = '';
  if (order && !x) return look(order);
  if (!x) return clear();
  const { view } = g, own = view.sends.includes(x);
  if (own && view.orders.some((o) => o.unit === x)) return look(x);
  g.about = ''; g.card = { kind: 'thing', id: x };
  if (own) g.picked = { unit: x, to: '' }; else g.picked = { ...g.picked, to: x };
  render(); say();
}
/** Shows an order. What is said now is still a new one. */
function look(unit) { g.about = ''; g.picked = { unit: '', to: '' }; g.card = { kind: 'order', unit }; render(); say(); }
/** Opens an order. What is said now is about it. */
function weigh(unit) { g.about = unit; g.picked = { unit, to: '' }; g.card = { kind: 'order', unit }; render(); say(); }

/** Words go to the LLM. Others can be said meanwhile, because an order changes nothing until the round is carried out. */
async function speak(text) {
  const { view, picked, about } = g, goal = panel.rumourOf(view, picked.to);
  if (!text && goal) text = tr`Geh hin und sieh nach, was dort ist.`;
  if (!text) return;
  // Without a word about who, whoever is free goes to look.
  const job = { unit: picked.unit, to: picked.to, about: about && !picked.to ? about : '', short: text, pending: true };
  if (g.pending.some((p) => p.unit === job.unit && p.unit)) { g.notice = tr`Diesen Befehl wiegt die Spielleitung gerade noch.`; return render(); }
  g.pending.push(job); g.notice = ''; $('say').value = ''; g.picked = { unit: '', to: '' }; g.about = ''; g.answer = null;
  if (!job.unit || !job.to) g.card = { kind: 'answer', title: tr`Die Spielleitung liest`, words: text, says: '' }; else g.card = { kind: 'scene' };
  const mine = g.card;
  render();
  try {
    const got = await api.stream('hear', send({ words: text, ...(job.about ? { about: job.about } : { ...(job.unit ? { unit: job.unit } : {}), ...(job.to ? { to: job.to } : {}) }) }), (p) => {
      if (p.kind !== 'deed' && p.says) { const c = g.card === mine || g.card.job === job ? { kind: 'answer', title: p.who?.name ?? tr`Du siehst dich um`, words: text, says: p.says, job } : null; if (c) { g.card = c; panel.card(g, does); } }
    });
    g.pending = g.pending.filter((p) => p !== job); use(got.view);
    const d = got.done, idle = g.card === mine || g.card.job === job;
    if (d.kind === 'deed') { if (d.says) g.answer = { unit: d.unit, says: d.says }; // The line stays free for the next order. Whoever wants to change this one says so with the button on its card.
      sound.cue('order'); if (idle && !$('say').value) g.card = { kind: 'order', unit: d.unit }; } else if (d.kind === 'aim') { g.card = { kind: 'scene' }; render(); return newAim(d.aim); } else if (idle) {
      const learned = [...(d.changes ?? []), ...(d.learned ?? []), ...(d.kind === 'claim' ? [{ op: 'learn', says: tr`Neu auf dem Blatt: ${got.view.things.find((t) => t.id === d.id)?.name}. Es hat schon eine Kerbe, weil du es erfunden hast.` }] : [])];
      g.card = { kind: 'answer', title: d.who?.name ?? { claim: tr`Erfunden`, no: tr`Das geht nicht`, pay: tr`Bezahlt`, refuse: tr`Nicht bezahlt` }[d.kind] ?? tr`Was du siehst`, words: text, says: d.says, changes: learned, free: ['talk', 'look'].includes(d.kind), stays: Boolean(job.about) };
      if (d.who?.id) g.picked = { unit: '', to: d.who.id };
    }
  } catch (e) { g.pending = g.pending.filter((p) => p !== job); g.notice = e.message; if (g.card === mine) g.card = { kind: 'scene' }; if (!$('say').value) { $('say').value = text; g.picked = { unit: job.unit, to: job.to }; g.about = job.about; } const v = await moved(); if (v && g.leave) { g.notice = tr`Das Spiel ist inzwischen weitergegangen, vielleicht in einem anderen Fenster.`; g.leave(v); return; } }
  render(); say(); mourn(g.view);
}
const mourn = (view) => { if (view.dead && !g.who) g.leave?.(view); };
/** The same game can be open in two windows. Whoever comes back to this one sees what holds now and nothing that has become a secret since. */
addEventListener('focus', async () => {
  if (!g.leave || g.playing || g.pending.length) return;
  const v = await moved();
  if (v) return g.leave?.(v);
  const now = (await api.get('view', { game: id, ...(g.who ? { who: g.who } : {}) }).catch(() => null))?.view, given = (x) => JSON.stringify([x.orders, x.demand, x.board.store]);
  if (now && g.leave && !g.playing && !g.pending.length && standOf(now) === standOf(g.view) && given(now) !== given(g.view)) { use(now); render(); }
});
/** Asks the server for something that takes no time, one after the other. The round waits for it. */
function quick(command, body) {
  const work = async () => { try { const got = await api.post(command, send(body)); use(got.view); g.notice = ''; render(); return got; } catch (e) { g.notice = e.message; const v = await moved(); if (v) g.leave?.(v); else render(); return null; } };
  return g.busy = (g.busy ?? Promise.resolve()).then(work);
}
function stake(unit, n) { return quick('stake', { unit, n }); }
async function drop(unit) { if (g.about === unit) { g.about = ''; g.picked = { unit: '', to: '' }; g.card = { kind: 'scene' }; } await quick('drop', { unit }); say(); }
async function demand(pays) { if (g.paying || performance.now() - (g.opened ?? 0) < 700) return; g.paying = true; const got = await quick('demand', { pays }); g.paying = false; if (got) { g.card = { kind: 'answer', title: pays ? tr`Bezahlt` : tr`Nicht bezahlt`, words: pays ? tr`Ich bezahle.` : tr`Ich bezahle nicht.`, says: '', changes: got.changes }; render(); mourn(got.view); } }
async function newAim(draft = '') {
  for (let note = ''; ;) {
    const a = await event.ask({ sign: 'goal', title: tr`Was willst du stattdessen?`, lines: [el('p', tr`Bisher: ${g.view.board.aim.text}`), el('p.soft', tr`Zu einem neuen Ziel gehören neue Zeichen. Was du schon erreicht hast, zählt dafür nicht, und die Befehle dieser Runde gibst du neu.`), note ? el('p.less', note) : null], field: { draft, hint: tr`Ein Satz`, label: tr`Dein neues Ziel` }, go: tr`Das will ich`, loose: tr`beim alten bleiben` });
    if (a.back) break;
    writing(a.text);
    try { use((await api.post('aim', send({ aim: a.text }))).view); g.card = { kind: 'scene' }; event.close(); return marks(); } catch (e) { note = e.message; draft = a.text; }
  }
  event.close(); render(); say();
}

const writing = (text) => event.show({ sign: 'goal', title: tr`Dein Ziel`, lines: [el('p', text)], hold: tr`Die Spielleitung schreibt auf, woran man es erkennt` });
/** By which signs one will know that the aim is reached. Until the first order they can be changed. now: somebody has asked for it. */
async function marks(now = false) {
  for (let note = '', draft = '', change = now; g.view.board.aim.signs.length;) {
    const { view } = g, { aim } = view.board, lost = aim.signs.some((s) => s.lost), one = view.players.length < 2;
    if (!lost && !change) {
      const a = await event.ask({ sign: 'goal', title: one ? tr`Dein Ziel` : tr`Euer Ziel`, lines: [el('p.text', aim.text), el('p', tr`Es ist erreicht, wenn all das wahr geworden ist, in beliebiger Reihenfolge. Das Spiel hakt es selbst ab.`), panel.signs(aim),
        view.chapter === 1 && view.round === 1 ? el('section', el('h3', tr`So läuft eine Runde`), el('ol.turn', el('li', one ? tr`Du sagst, was geschehen soll, mit bis zu ${view.most} Befehlen, für jeden deiner Leute höchstens einen.` : tr`Einer von euch ist dran und sagt, was geschehen soll, mit bis zu ${view.most} Befehlen, für jeden eurer Leute höchstens einen.`), el('li', one ? tr`Vor jedem Wurf siehst du, wie gut die Chancen stehen und was auf dem Spiel steht.` : tr`Vor jedem Wurf seht ihr, wie gut die Chancen stehen und was auf dem Spiel steht.`), one ? null : el('li', tr`Danach ist jeder andere kurz allein am Bildschirm und kann heimlich etwas tun. Alle übrigen sehen weg.`), el('li', one ? tr`Dann ziehen die Mächte, die gegen dich arbeiten.` : tr`Dann ziehen die Mächte, die gegen euch arbeiten.`))) : null], go: tr`losspielen`, loose: tr`daran etwas ändern`, stay: true });
      if (!a.back) break;
      change = true; continue;
    }
    const field = { draft, hint: lost ? tr`Woran erkennt man es stattdessen?` : tr`Etwa: Statt des dritten etwas, das mit Reden gelingt`, label: tr`Was an den Zeichen anders sein soll` };
    const a = await event.ask({ sign: 'goal', title: lost ? tr`Ein Zeichen ist nicht mehr möglich` : one ? tr`Woran du dein Ziel erkennst` : tr`Woran ihr euer Ziel erkennt`, lines: [el('p', aim.text), panel.signs(aim), el('p.soft', lost ? tr`Sag, was an seine Stelle treten soll.` : tr`Sag, was anders sein soll. Sobald ein Befehl ausgeführt oder ein Zeichen erreicht ist, stehen sie fest.`), note ? el('p.less', note) : null], field, go: tr`so ändern`, loose: tr`zurück` });
    if (a.back) { if (lost || now) break; change = false; note = ''; draft = ''; continue; }
    writing(aim.text); note = ''; draft = '';
    try { use((await api.post('signs', send({ words: a.text }))).view); if (lost) break; change = now; } catch (e) { note = e.message; draft = a.text; change = true; }
  }
  g.marked = g.view.board.aim.text; event.close(); render(); say();
}

/** The button waits until somebody goes on. failed: what was tried has to be tried again. */
function onward(label, failed = false) { g.next = label; g.failed = failed; g.since = performance.now(); render(); $('run').focus({ preventScroll: true }); return new Promise((ok) => { g.go = () => { g.next = ''; g.failed = false; g.go = null; render(); ok(); }; }); }
/** Repeats what failed when somebody asks for it. */
async function insist(work) { for (;;) try { return await work(); } catch (e) { /* A card over the page would hide what went wrong and the button. */ event.close(); g.hold = ''; g.notice = e.message; await onward(tr`noch einmal`, true); g.notice = ''; } }

$('orders').addEventListener('submit', (e) => { e.preventDefault(); if (!g.playing) speak($('say').value.trim()); });
$('run').addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter') e.preventDefault(); });
// The second click of a double click must neither skip a step nor carry out a round without orders.
$('run').addEventListener('click', () => { if (performance.now() - g.since < 300) return; if (g.go) return g.go(); if (g.playing || g.pending.length) return;
  // Words that were written and not sent are not dropped without a word.
  const left = $('say').value.trim();
  if (left && g.unsent !== left) { Object.assign(g, { unsent: left, since: performance.now(), notice: tr`In der Zeile steht noch etwas, das du nicht abgeschickt hast. Drück dort Enter, oder klick noch einmal, dann verfällt es.` }); return render(); }
  g.leave?.(); });
addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
  const typing = e.target.id === 'say', way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.key === 'Escape' && !g.playing) return clear();
  if (typing && (e.target.value || !way)) return;
  if (way) { e.preventDefault(); map.step(...way); } else if (e.key === '+') map.zoom(1.3); else if (e.key === '-') map.zoom(1 / 1.3); else if (e.key === '0') map.whole(); else if (e.key.length === 1 && e.key !== ' ') say();
});
$('eye').replaceChildren(...[['+', tr`Näher`, () => map.zoom(1.4)], ['−', tr`Weiter weg`, () => map.zoom(1 / 1.4)], [icon('world'), tr`Die ganze Karte`, () => map.whole()], [icon('you'), tr`Zu dir`, () => map.to(g.board.units.find((u) => u.id === (g.view.me?.id ?? g.view.actor))?.at)]].map(([sign, name, act]) => el('button', { type: 'button', title: name, 'aria-label': name, onclick: act }, sign)));

// The phases.

/** People look, ask, invent and give orders until the round is carried out. */
async function scene(view, who) {
  // What one person wrote and did not send is not for the next at the screen.
  if (g.line !== (who ?? '')) { g.line = who ?? ''; $('say').value = ''; }
  g.who = who; use(view);
  if (!who) await parted(view);
  if (view.dead) return heir(view);
  Object.assign(g, { playing: false, since: performance.now(), hold: '', next: '', pending: [], picked: { unit: '', to: '' }, about: '', card: { kind: 'scene' }, news: who ? [] : reported(view) });
  render(); say();
  if (!who && g.begun !== view.round) { g.begun = view.round; effects.banner(tr`Runde ${view.round}`); sound.cue('round'); }
  // Whoever asks for a price must not stand in front of the one who is asked.
  if (view.demand) { g.eye = map.keep(); map.see(view.board.units.find((u) => u.id === view.actor)?.at); }
  const { aim } = view.board, lost = aim.signs.some((s) => s.lost);
  if (!who && g.recap) await recap(view);
  // Other signs would delete the orders that are given already.
  if (!who && aim.loose && !view.orders.length && (lost || g.marked !== aim.text)) await marks();
  for (;;) {
    // An unpaid price can kill whoever is played, and then somebody else has to go on first. Or the game went on in another window.
    const got = await new Promise((ok) => { g.leave = ok; });
    if (got) return got;
    await g.busy;
    g.leave = null; g.playing = true; g.hold = tr`Es geschieht`; g.notice = g.unsent = $('say').value = ''; g.picked = { unit: '', to: '' }; g.about = ''; g.card = { kind: 'scene' };
    render();
    try { return await after(await api.post('run', send({ units: g.view.orders.map((o) => o.unit) }))); } catch (e) { g.playing = false; g.hold = ''; g.notice = e.message; const v = await moved(); if (v) return v; render(); }
  }
}
/** Whoever opens a running game first reads where it stands. What was still to be shown when the page was left is told here. */
async function recap(view) {
  g.recap = false;
  const last = view.told.at(-1), rules = view.things.filter((t) => t.binds && !t.gone && last && t.from.round === last.round && t.from.words?.length);
  if (!last?.happened && !last?.world && !last?.facts) return;
  await event.ask({ sign: 'leaf', cls: 'long', title: tr`Was zuletzt geschah`, lines: [el('p.prose', [last.happened, last.world].filter(Boolean).join('\n')), last.facts ? factsOf(last.facts) : null, rules.map((t) => el('p', el('b', tr`Neue Regel: ${t.name}. `), t.text))] });
  event.close(); render(); say();
}
/** What was decided in a round, for whoever could not see all of it. */
const factsOf = ({ done, moved: went, late }) => [...done.map((d) => el('section', el('p', el('b', `${d.who}: `), `${d.short || d.understood}, ${bandWord(d)}`), changes(d.changes))), late.length ? el('section', el('p', el('b', tr`Was sich jetzt zeigt`)), changes(late)) : null, ...went.filter((m) => m.do !== 'wait').map((m) => el('section', el('p', el('b', `${m.name}: `), m.won ? tr`gelungen` : tr`gescheitert`), changes(m.changes.map((c) => ({ ...c, bad: c.bad ?? true })))))];
/** The page was loaded anew in the middle of a round. */
async function caughtUp(view) {
  if (!['run', 'alone', 'parry', 'close'].includes(view.phase) || !(view.done.length + view.moved.length + view.late.length)) return;
  use(view); render();
  await event.ask({ sign: 'leaf', cls: 'long', title: tr`Was in dieser Runde schon geschah`, lines: factsOf(view) });
  event.close();
}
let telling = null;
const well = (d) => !['misslungen', 'eins', 'entfallen'].includes(d.band) && d.take !== 'none';
const deedNews = (d) => ({ of: d.unit, at: d.to, good: well(d), text: `${d.short}: ${bandWord(d)}` });
/** The telling is asked for at once, so that it is there when people have seen what happened. */
const tell = () => { const t = { part: {}, heard: null }; t.done = api.stream('tell', { game: id }, (p) => { t.part = p; t.heard?.(); }); t.done.catch(() => {}); return t; };
/** What the server has decided is played step by step, at the pace of whoever looks. closed: only one person looks at the screen until something comes that is for everybody. */
async function after({ steps, view }, closed = Boolean(g.who)) {
  const secret = Boolean(g.who), hits = secret && g.view.orders.some((o) => o.hits), rest = view.phase === 'tell' ? steps.filter((x) => x.move?.do !== 'wait' || x.move.rests) : steps;
  if (view.phase === 'tell') telling = tell();
  g.hold = tr`Es geschieht`; g.view = { ...g.view, things: view.things, drawn: view.drawn }; g.news = [...(g.round === view.round ? g.news : [])]; g.round = view.round;
  // Not every page has shown all deeds of the round, so each report says whose it is.
  const name = () => telling?.part.news?.forEach((n) => { const x = g.news.find((y) => y.of === n.of); if (x) x.text = n.text; });
  if (telling) telling.heard = () => { name(); map.show({ view: g.view, board: g.board, picked: g.picked, card: '', about: '', orders: [], news: g.news, sends: [], you: acting(g.view) }); };
  const together = async () => { if (!closed) return; closed = false; g.view = { ...g.view, me: undefined }; g.card = { kind: 'scene' }; g.next = ''; render(); await event.ask({ sign: 'people', title: tr`Ihr könnt alle wieder hersehen.`, lines: [el('p', view.phase === 'close' ? tr`Jetzt zeigt sich, wie es ausgeht.` : tr`Jetzt zeigt sich, was die Mächte tun und was daraus wird.`)] }); event.close(); };
  let foreign = false;
  for (const x of rest) {
    if (x.open) break;
    // What the world does after the last secret deed is for everybody.
    const hidden = Boolean(x.deed) && (secret || Boolean(x.private));
    if (!hidden) await together();
    if (x.shown) { g.board = x.board; g.card = { kind: 'answer', title: tr`Was sich jetzt zeigt`, words: '', says: tr`Etwas davon geschah, als jemand allein war.`, changes: x.shown }; render(); await onward(tr`weiter`); continue; }
    if (x.missed) { g.board = x.board; g.card = { kind: 'answer', title: x.name, words: '', says: tr`Den Preis hat niemand bezahlt.`, changes: x.missed }; render(); map.see(x.at); await onward(tr`weiter`); continue; }
    const d = x.deed ?? x.move, unit = d.unit ?? d.who, done = x.deed ? well(d) : d.won;
    g.card = x.deed ? { kind: 'deed', deed: d, rolled: d.take !== undefined && d.band === 'knapp' } : { kind: 'move', move: d };
    render(); map.see(d.start, d.to);
    if (x.move) { if (!foreign) { foreign = true; await effects.banner(tr`Die Mächte ziehen`, map.side(d.id)); } sound.cue('power'); }
    if (x.deed && d.roll && !g.card.rolled) { await roll(d.roll); g.card.rolled = true; }
    if (done) { if (d.start !== d.to) sound.cue('walk'); await map.walk(unit, d.to); }
    g.board = x.board; const struck = () => effects.shown(map, d, Boolean(x.move));
    if (!hidden) { g.news.push(x.deed ? deedNews(d) : { of: d.id, at: d.to, good: !d.won, power: d.id, text: d.rests ? tr`Kein Zug: ${d.name}` : d.won ? tr`Es geht weiter: ${d.name}` : tr`Gescheitert: ${d.name}` }); name(); }
    setTimeout(struck, 60);
    // Whoever dies on the players' side is named across the map, because a line in a card is easily missed.
    if (!hidden) for (const t of panel.dead(view, d.changes ?? [])) if (t.side === 'wir') await effects.banner(tr`${t.name} lebt nicht mehr oder ist fort.`, 'var(--loss)');
    await onward(hidden ? tr`weitergeben` : tr`weiter`);
  }
  if (hits && !steps.length) { await event.ask({ sign: 'faith', title: tr`Es ist unterwegs`, lines: [el('p', tr`Was daraus wird, entscheidet sich, wenn alle allein waren. Dann fragt das Spiel, wie sich der andere wehrt, und sagt nicht, von wem es kommt.`)], go: tr`weitergeben` }); event.close(); }
  if (!view.open && !['alone', 'parry'].includes(view.phase)) await together();
  g.hold = view.open ? '' : tr`einen Augenblick`;
  return view;
}
/** A near miss: both or none. */
async function near(view) {
  use(view); g.playing = true;
  if (!g.who && g.round !== view.round) { g.round = view.round; g.news = view.done.map(deedNews); }
  const w = view.open, who = view.board.units.find((u) => u.id === w.unit)?.name ?? '';
  // The die is seen before the choice it leads to.
  g.card = { kind: 'deed', deed: { ...w, who }, rolled: false }; render(); map.see(w.to); await roll(w.roll);
  for (let note = ''; ;) {
    const a = await event.ask({ sign: 'fork', title: tr`${who}: ${w.roll}, knapp`, lines: [el('p', w.understood), el('div.pair', el('section.win', el('h3', icon('yes'), tr`Was du wolltest`), el('p', w.gain.text), changes(w.gain.says)), el('section.lose', el('h3', icon('gone'), tr`Was auf dem Spiel stand`), el('p', w.loss.text), changes(w.loss.says))), note ? el('p.less', note) : null], ways: [{ strong: tr`Beides.`, text: tr`Du bekommst es und zahlst dafür.`, value: true }, { strong: tr`Keines.`, text: w.breaks || w.helps.length || w.stake || w.against.some((x) => x.breaks) ? tr`Du lässt los. Gewinn und Verlust bleiben aus. Kerben und der Riss einer gebrochenen Regel bleiben, und was du dazugegeben hast, ist weg.` : tr`Du lässt los. Gewinn und Verlust bleiben aus.`, value: false }] });
    event.close();
    try { return await after(await api.post('choose', send({ take: a.value }))); } catch (e) { note = e.message; const v = await moved(); if (v) return v; }
  }
}
async function opening(view) {
  use(view); Object.assign(g, { playing: true, card: { kind: 'scene', part: { title: tr`Es beginnt`, text: view.board.aim.text } }, hold: tr`Die Spielleitung erzählt` }); render();
  return insist(async () => { g.hold = tr`Die Spielleitung erzählt`; render(); return (await api.stream('tell', { game: id }, (p) => { g.card.part = { title: p.title || tr`Es beginnt`, text: p.scene || view.board.aim.text }; if (p.waits) { g.hold = tr`Die Spielleitung notiert dein Ziel`; render(); } else panel.card(g, does); })).view; });
}
/** The LLM puts words to what the program has decided. */
async function told(view) {
  use(view); g.playing = true;
  const { next, got } = await insist(async () => {
    const t = telling ?? tell(), look = () => { if (t.part.scene) { g.card = { kind: 'scene', part: { title: t.part.title || '…', text: t.part.scene } }; panel.card(g, does); } };
    telling = null; g.hold = tr`Die Spielleitung erzählt`; g.card = { kind: 'scene', part: { title: tr`Was daraus wird`, text: '' } }; render(); t.heard = look; look();
    const got = await t.done;
    return { got, next: got.view };
  });
  g.hold = ''; g.news = reported(next);
  const rule = got.done.born.map((x) => next.things.find((t) => t.id === x)).find((t) => t?.binds);
  if (rule) { use(next); sound.bell(); render(); await event.ask({ sign: 'law', cls: 'law', title: tr`Eine neue Regel`, lines: [rule.from.words?.length ? el('p.soft', rule.from.words.map((w) => quote(w)).join(' ')) : null, el('p.text', rule.text), el('p', el('b', `${rule.name}. `), tr`Hilft: ${rule.force} Verlangt: ${priceOf(rule)}`), el('p.soft', tr`Sie gilt ab jetzt, auch für dich.`)] }); event.close(); }
  return next;
}
async function closing(view) {
  use(view); g.playing = true; g.hold = tr`Die Spielleitung erzählt`; g.card = { kind: 'scene', part: { title: tr`Das Kapitel endet`, text: '' } }; render();
  const d = view.done.at(-1), facts = d ? [el('p.soft', tr`Die letzte Tat dieser Runde: ${d.short || d.understood}`), outcome(d), changes(d.changes)] : [], shown = (t, hold) => event.show({ sign: 'goal', cls: 'long', title: tr`Das Kapitel endet`, lines: [el('p.prose', t), facts], hold });
  const { view: next } = await insist(async () => { shown('', tr`Die Spielleitung erzählt, wie es ausgeht`); try { return await api.stream('tell', { game: id }, (p) => shown(p.text, tr`Die Spielleitung erzählt`)); } catch (e) { event.close(); throw e; } });
  await ended(next);
  return next;
}
/** How the chapter ended and what was secret in it. Also shown when the page was loaded anew before anybody had read it. */
async function ended(view) {
  const c = view.chapters.at(-1);
  g.ended = view.chapters.length; sound.cue(c.won ? 'won' : 'fallen');
  await event.ask({ sign: 'goal', cls: 'long', title: c.won ? tr`Erreicht` : tr`Nicht erreicht`, lines: [c.won || !c.plan ? null : el('p.text', tr`Eine Macht hat ihren Plan vollendet: ${c.plan}`), el('p.prose', c.text)] });
  if (c.secrets?.length) await event.ask({ sign: 'faith', cls: 'long', title: tr`Was heimlich war`, lines: c.secrets.map((x) => el('p', x)) });
  event.close();
}
/** Between two chapters time passes, and nobody has to go on. */
async function years(view) {
  use(view); g.playing = true; g.hold = tr`Zeit vergeht`; g.news = []; g.card = { kind: 'scene' }; render();
  if (g.ended !== view.chapters.length) await ended(view);
  if (view.dead) return heir(view);
  const c = view.chapters.at(-1), many = view.players.length > 1;
  for (let note = '', time = '', aim = ''; ;) {
    const t = await event.ask({ sign: 'scarce', title: tr`Wie viel Zeit vergeht?`, lines: [el('p', c.won ? tr`Erreicht: ${c.aim}` : tr`Nicht erreicht: ${c.aim}`), el('p', tr`Was gilt, gilt weiter. Orte, Regeln, Risse, Tote und Erfindungen bleiben.`), note ? el('p.less', note) : null], field: { draft: time, rows: 2, hint: tr`Eine Woche. Oder: Zwanzig Jahre, und meine Tochter hält jetzt das Tor.`, label: tr`Wie viel Zeit vergeht` }, loose: tr`hier aufhören` });
    if (t.back) {
      const sure = await event.ask({ sign: 'goal', title: tr`Soll das Spiel hier enden?`, lines: [el('p', tr`Danach geht es nicht mehr weiter. Die Welt bleibt, und du kannst in ihr ein neues Spiel beginnen.`)], go: tr`das Spiel beenden`, loose: tr`weiterspielen`, calm: true });
      if (sure.back) continue;
      event.close(); return insist(async () => { try { return (await api.post('end', { game: id })).view; } catch (e) { const v = await moved(); if (v) return v; throw e; } });
    }
    time = t.text;
    const a = await event.ask({ sign: 'goal', title: many ? tr`Was wollt ihr jetzt?` : tr`Was willst du jetzt?`, lines: [el('p.soft', time)], field: { draft: aim, hint: tr`Ein neues Ziel in einem Satz`, label: tr`Dein neues Ziel` }, loose: tr`zurück` });
    note = '';
    if (a.back) continue;
    aim = a.text;
    try {
      const shown = (x, hold) => event.show({ sign: 'scarce', cls: 'long', title: tr`Zeit vergeht`, lines: el('p.prose', x), hold });
      shown('', tr`Die Spielleitung erzählt`);
      const got = await api.stream('years', { game: id, words: time, aim }, (p) => shown(p.passed, tr`Die Spielleitung erzählt`));
      use(got.view); render();
      await event.ask({ sign: 'scarce', cls: 'long', title: tr`Zeit ist vergangen`, lines: [el('p.prose', got.done.passed), changes(got.done.changes)] });
      event.close();
      return got.view;
    } catch (e) { note = e.message; const v = await moved(); if (v) { event.close(); return v; } }
  }
}
/** Everybody else is alone for a moment and can do something nobody sees. */
async function alone(view) {
  const who = view.waiting[0], name = view.players.find((p) => p.id === who).name;
  g.who = undefined; use(view); g.playing = true; g.hold = tr`Wechsel`; g.card = { kind: 'scene' }; render();
  await event.ask({ sign: 'faith', cls: 'cover', title: tr`${name}, du bist allein.`, lines: [el('p', tr`Alle anderen sehen weg, bis ${name} den Platz weitergibt.`)], go: tr`ich bin ${name}` });
  let mine = (await insist(() => api.get('view', { game: id, who }))).view;
  // In another window they have already gone on.
  if (!mine.me) { event.close(); return mine; }
  for (let note = '', draft = ''; !mine.me.secret;) {
    const a = await event.ask({ sign: 'goal', title: tr`${name}, was willst du heimlich?`, lines: [el('p.soft', tr`Nur du und die Spielleitung wissen davon. Am Ende des Kapitels kommt es heraus.`), note ? el('p.less', note) : null], field: { draft, hint: tr`Ein Satz, und es darf den anderen schaden`, label: tr`Dein heimliches Ziel` } });
    try { mine = (await api.post('secret', { game: id, who, aim: a.text })).view; } catch (e) { note = e.message; draft = a.text; const v = await moved(); if (v) { event.close(); return v; } }
  }
  event.close();
  g.who = who;
  let next = mine.open ? await near(mine) : await scene(mine, who);
  while (next.open) next = await near(next);
  g.who = undefined;
  return next.me ? (await insist(() => api.get('view', { game: id }))).view : next;
}
/** Somebody at the table is attacked and says what they do about it before the die falls. */
async function defend(view) {
  const s = view.strike;
  g.who = undefined; use(view); Object.assign(g, { playing: true, hold: tr`Abwehr`, card: { kind: 'scene' } }); render();
  if (!s.open) await event.ask({ sign: 'faith', cls: 'cover', title: tr`${s.name}, das ist nur für dich.`, lines: [el('p', tr`Alle anderen sehen weg, bis ${s.name} den Platz weitergibt.`)], go: tr`ich bin ${s.name}` });
  map.see(view.board.units.find((u) => u.id === s.whom)?.at);
  for (let note = '', draft = ''; ;) {
    const a = await event.ask({ sign: 'crack', title: s.open ? tr`${s.by} greift ${s.name} an` : tr`Jemand greift dich an`, lines: [s.open ? el('p.soft', `${s.by}: `, quote(s.said)) : null, el('p', s.felt), el('p.soft', tr`${s.open ? tr`${s.name} ist gefragt. ` : ''}Bis jetzt gelingt es mit ${s.chance} von 10. Was du dagegen tust, macht es um 0 bis 2 schwerer. Sterben kannst du daran nicht.`), note ? el('p.less', note) : null], field: { draft, hint: tr`Was tust du?`, label: tr`Wie ${s.name} sich wehrt` }, go: tr`das tue ich`, loose: tr`nichts tun` });
    event.show({ sign: 'crack', title: s.name, lines: [el('p', a.text ?? '')], hold: tr`Die Spielleitung wiegt deine Abwehr` });
    try { const got = await api.post('parry', { game: id, words: a.text ?? '' }); event.close(); return await after(got, !s.open); } catch (e) { note = e.message; draft = a.text ?? ''; const v = await moved(); if (v) { event.close(); return v; } }
  }
}
/** Somebody died and nobody is left whom they could play. Said once. */
async function parted(view) {
  const key = `benched ${id}`, told = JSON.parse(sessionStorage.getItem(key) ?? '[]'), now = view.benched ?? [];
  sessionStorage.setItem(key, JSON.stringify(now));
  for (const name of now.filter((n) => !told.includes(n))) await event.ask({ sign: 'you', title: tr`${name} ist nicht mehr da.`, lines: [el('p', tr`Gerade ist niemand frei, als der ihr weiterspielen könntet. Wer ${name} gespielt hat, setzt aus und berät die anderen. Sobald ihr jemanden findet, der frei ist, geht es mit dieser Person weiter.`)] });
  event.close();
}
async function heir(view) {
  const [gone] = view.dead;
  use(view); g.playing = true; g.hold = tr`Wer spielt weiter?`; g.card = { kind: 'scene' }; render();
  for (let note = ''; ;) {
    const a = await event.ask({ sign: 'you', title: tr`${gone.name} ist nicht mehr da.`, lines: [el('p', tr`Alles, was ${gone.name} getan hat, gilt weiter. Als wer spielst du weiter?`), note ? el('p.less', note) : null], ways: view.heirs.slice(0, 5).map((t) => ({ strong: `${t.name}.`, text: t.text, value: t.id })) });
    event.close();
    try { return (await api.post('takeover', { game: id, who: gone.id, as: a.value })).view; } catch (e) { note = e.message; const v = await moved(); if (v) return v; }
  }
}
async function over(view) {
  use(view); g.playing = true; g.hold = tr`Ende`; g.card = { kind: 'scene' }; render();
  await event.ask({ sign: 'goal', cls: 'long', title: tr`Ende`, lines: [el('p.prose', view.chapters.at(-1)?.text ?? view.told.at(-1)?.happened ?? ''), el('p.soft', view.players.length ? tr`${view.deeds.length} Taten in ${view.round} Runden.` : tr`Niemand ist mehr da, der weiterspielen könnte.`)], go: tr`zurück zum Anfang` });
  location.href = '/';
}

async function play() {
  if (!id) { location.replace('/'); return; }
  let view;
  try { ({ view } = await api.get('view', { game: id })); g.recap = ['scene', 'tell'].includes(view.phase) && view.round > 1; } catch (e) { if (e instanceof api.Failed) throw e; location.replace('/'); return; }
  if (view.surveying) surveyed();
  const pages = { open: opening, parry: defend, scene, run: near, alone, tell: told, close: closing, years };
  await caughtUp(view);
  while (view.phase !== 'over') view = await pages[view.phase](view);
  await over(view);
}
/** The land of a game nobody has played yet is looked up while its page is open. When it is there, the map is drawn anew. */
async function surveyed() {
  for (let i = 0; i < 80; i++) {
    await new Promise((r) => { setTimeout(r, 3000); });
    const v = (await api.get('view', { game: id }).catch(() => null))?.view;
    // It waits until nobody is telling or weighing anything.
    if (!v || v.surveying || g.playing || g.pending.length || g.who || standOf(v) !== standOf(g.view)) continue;
    use(v); render(); map.whole(0);
    return;
  }
}
play().catch(async (e) => {
  console.error(e);
  // The game lies on the server. Loading the page again leads back into it.
  await event.ask({ sign: 'gone', title: tr`Etwas ist gerissen`, lines: [el('p', e instanceof api.Failed ? e.message : tr`Das Spiel selbst ist gespeichert.`)], go: tr`noch einmal` });
  location.reload();
});
