// What stands at the edge of the map: the state above, the powers at the right, one card at the left and the orders below.

import { el } from './dom.js';
import { KIND, icon } from './icon.js';
import { sentence } from './text.js';
import { priceOf, tally } from './leaf.js';
import { changes, judged, outcome, ruler } from './judge.js';
import { token } from './tokens.js';
import { tr } from './say.js';

export const $ = (id) => document.getElementById(id);
export const placeOf = (view, id) => view.board.places.find((p) => p.id === id);
export const rumourOf = (view, id) => view.board.rumours.find((p) => p.id === id);
export const nameOf = (view, id) => { const r = rumourOf(view, id); return r ? `${r.as}?` : (placeOf(view, id) ?? view.board.units.find((u) => u.id === id) ?? view.things.find((t) => t.id === id))?.name ?? ''; };
const tool = (sign, name, act, more = {}) => el('button.tool', { type: 'button', title: name, 'aria-label': name, onclick: act, ...more }, icon(sign));

/** What the players have and what they want. */
export function head(g, { aim, book }, sound) {
  const { view, board } = g, { store } = board, laws = view.things.filter((t) => t.binds && !t.gone).length;
  $('name').textContent = view.title;
  $('store').replaceChildren(...(store.name ? [el('span.store', { title: tr`${store.name}: höchstens 9. Ihr könnt davon etwas in einen Befehl geben.` }, icon('store'), el('span', store.name), el('b', String(store.n)), store.brings ? el('small', tr`+${store.brings} je Runde`) : null)] : []));
  $('aim').replaceChildren(el('button', { type: 'button', title: tr`Woran ihr erkennt, dass das Ziel erreicht ist`, onclick: aim }, icon('goal', tr`Ziel`), el('span', board.aim.text), tally(board.aim.at, board.aim.of), el('small', board.aim.hold ? tr`halten bis Runde ${board.aim.hold}` : tr`${board.aim.at} von ${board.aim.of}`)));
  const many = view.players.length > 1 && view.players.find((p) => p.id === (view.me?.id ?? view.actor));
  $('tools').replaceChildren(el('b', many ? tr`${many.name}, Runde ${view.round}` : tr`Runde ${view.round}`), el('button.tool.worded', { type: 'button', title: tr`Das Blatt: was hier gilt, eure Taten und das Regelwerk`, onclick: book }, icon('law'), laws === 1 ? tr`1 Regel` : tr`${laws} Regeln`), sound);
}

export function powers(g, map, onPick) {
  $('powers').replaceChildren(...g.board.powers.map((p) => {
    const n = el('button.power', { type: 'button', title: tr`Plan: ${p.plan}`, onmouseenter: () => map.mark(p.id), onmouseleave: () => map.mark(''), onfocus: () => map.mark(p.id), onblur: () => map.mark(''), onclick: () => onPick(p.id, '') }, el('b', p.name), tally(p.at, p.of), p.next ? el('span.next', tr`Plan ${p.at} von ${p.of}, als Nächstes: `, el('b', nameOf({ ...g.view, board: g.board }, p.next))) : null);
    n.style.setProperty('--side', map.side(p.id));
    return n;
  }));
}

const fact = (sign, ...text) => el('p.fact', icon(sign), el('span', ...text));
const face = (g, id, cut, again) => { const src = token(g.view, id, cut, again); return src ? el(`img.${cut}`, { src, alt: '' }) : null; };
const both = (t) => (t ? [el('p.fact.plus', el('b', '+'), el('span', sentence(t.force))), el('p.fact.less', el('b', '−'), el('span', sentence(priceOf(t))))] : []);

/** The signs by which one knows that the aim is reached. */
export const signs = (aim) => el('ol.marks', { role: 'list' }, aim.signs.map((s) => el(`li${s.done ? '.done' : ''}${s.lost ? '.lost' : ''}`, s.done ? icon('yes', tr`erreicht`) : s.lost ? icon('gone', tr`nicht mehr möglich`) : el('span.open', { role: 'img', 'aria-label': tr`fehlt noch` }), el('span', sentence(s.text)))));

/** The one card at the left. It says what was chosen, or where the story stands when nothing is. */
export function card(g, does) {
  const { view, board } = g, now = { ...view, board }, c = g.card, again = () => does.render(), thing = (id) => view.things.find((t) => t.id === id), box = $('card');
  const place = c.kind === 'thing' && placeOf(now, c.id), rumour = c.kind === 'thing' && rumourOf(now, c.id), unit = c.kind === 'thing' && board.units.find((u) => u.id === c.id), order = c.kind === 'order' && view.orders.find((o) => o.unit === c.unit);
  const who = (id) => (id === 'wir' ? tr`gehört euch` : board.powers.some((p) => p.id === id) ? tr`gehört: ${nameOf(now, id)}` : tr`gehört niemandem`);
  let body;
  if (rumour) body = [el('h2', `${rumour.as}?`), el('p', tr`${rumour.by} sagt: „${rumour.text}“`), fact('place', tr`Ob das stimmt, weiß erst, wer dort war. Der Weg kann jemanden verwunden.`)];
  else if (place) {
    const here = board.units.filter((u) => u.at === c.id).map((u) => u.name);
    body = [face(g, c.id, 'land', again), el('h2', place.name), el('p', sentence(thing(c.id)?.text ?? '')), fact('power', who(place.owner), place.waste ? tr`, verwüstet` : '', place.guard > 0 && place.owner === 'wir' ? tr`. Eine Macht braucht hier ${place.guard} oder mehr` : ''),
      place.yields ? fact('store', tr`bringt jede Runde 1 ${board.store.name}${place.owner === 'wir' ? '' : tr`, sobald er euch gehört`}`) : null, ...both(thing(c.id)), here.length ? fact('people', here.join(', ')) : null, place.heard ? fact('knowing', place.heard.right === false ? tr`Das Gerücht war falsch: „${place.heard.text}“` : tr`Das Gerücht stimmte: „${place.heard.text}“`) : null];
  } else if (unit) {
    const t = thing(c.id), said = view.talk.filter((x) => x.id === c.id).at(-1);
    body = [face(g, c.id, 'bust', again), el('h2', unit.name, unit.id === (view.me?.id ?? view.actor) ? el('small', tr` du`) : null), unit.state ? el('p.fact.less', icon('crack'), el('span', unit.state)) : null, said && c.said ? el('p.says', said.says) : el('p', sentence(t?.text ?? '')), ...(said && c.said ? [] : both(t)), t?.plan ? fact('power', tr`Plan: ${t.plan.text}`) : null];
  } else if (order) {
    const price = board.store, free = price.n - view.orders.reduce((n, o) => n + (o === order ? 0 : o.stake), 0);
    body = [el('h2', order.short), el('p', order.understood), order.said && g.answer?.unit === c.unit ? el('p.says', g.answer.says) : null, ...judged(order, order.certain || view.me || !price.name ? null : el('p.stakes', icon('store'), el('span', tr`${price.name} dazugeben: `), [0, 1, 2].filter((n) => n <= view.stake).map((n) => el('button', { type: 'button', 'aria-pressed': String(order.stake === n), disabled: n > free, title: n ? tr`${n} hergeben, dafür ${n} Zahlen mehr` : tr`nichts hergeben`, onclick: () => does.stake(order.unit, n) }, n ? `${n}` : tr`nichts`))))];
  } else if (c.kind === 'aim') body = [el('h2', view.players.length > 1 ? tr`Euer Ziel` : tr`Dein Ziel`), el('p', board.aim.text), signs(board.aim), board.aim.hold ? el('p', tr`Alle Zeichen sind da. Haltet sie bis zum Ende von Runde ${board.aim.hold}.`) : null, g.playing || view.me ? null : el('div.does', board.aim.loose ? el('button.more', { type: 'button', onclick: does.marks }, tr`Zeichen ändern`) : null, el('button.more', { type: 'button', onclick: does.aim }, tr`ein anderes Ziel`))];
  else if (c.kind === 'answer') body = [el('h2', c.title), c.words ? el('p.soft', `„${c.words}“`) : null, el('p.says', c.says), changes(c.changes ?? [])];
  else if (c.kind === 'deed') body = [el('h2', c.deed.who), el('p', c.deed.understood), c.deed.roll ? ruler(c.deed.need, c.rolled ? c.deed.roll : 0) : null, c.rolled || !c.deed.roll ? [outcome(c.deed), el('p', c.deed.text), changes(c.deed.changes)] : null];
  else if (c.kind === 'move') body = [el('h2', c.move.name), c.move.text ? el('p', c.move.text) : null, c.move.need ? el('p.outcome', el('span.number', String(c.move.roll)), el('b', c.move.won ? tr`gelungen, ab ${c.move.need}` : tr`gescheitert, erst ab ${c.move.need}`)) : null, changes(c.move.changes.map((x) => ({ ...x, bad: x.bad ?? true })))];
  else {
    const s = c.part ?? view.scene, last = view.told.at(-1);
    body = [el('h2', s?.title ?? ''), el('p.story', s?.text ?? ''),
      view.me?.secret ? fact('faith', tr`Heimlich: `, view.me.secret) : null, !c.part && last?.happened ? el('button.more', { type: 'button', onclick: does.story }, tr`Was zuletzt geschah`) : null];
  }
  box.dataset.kind = c.kind; box.replaceChildren(...[body].flat(9).filter(Boolean));
  if (c.kind !== 'scene') box.append(el('button.shut', { type: 'button', title: tr`Schließen`, onclick: () => does.pick({ kind: 'scene' }), hidden: ['deed', 'move'].includes(c.kind) }, icon('gone', tr`Schließen`)));
}

/** The orders of this round, those that are being weighed, and a demand that waits for an answer. */
export function orders(g, does) {
  const { view } = g, now = { ...view, board: g.board }, row = (o) => el(`li${g.about === o.unit ? '.on' : ''}`, el('button.what', { type: 'button', disabled: o.pending, onclick: () => does.open(o.unit) }, el('b', o.unit ? nameOf(now, o.unit) : tr`Du`), o.to ? [icon('play'), el('b', nameOf(now, o.to))] : null, el('span', o.short), o.pending ? el('em', tr`Die Spielleitung wiegt`) : el('b.odds', o.certain ? tr`sicher` : tr`${o.chance} von 10`)), o.pending ? null : el('button.cut', { type: 'button', title: tr`Befehl streichen`, onclick: () => does.drop(o.unit) }, icon('gone', tr`Befehl für ${nameOf(now, o.unit)} streichen`)));
  $('queue').replaceChildren(...(g.playing ? [] : [...view.orders.filter((o) => !g.pending.some((p) => p.about === o.unit)), ...g.pending].map(row)));
  const d = !g.playing && !view.me && view.demand, waits = d && g.card.kind !== 'scene';
  // While something else is read, the demand only says that it waits. Otherwise it would cover the card.
  $('demand').replaceChildren(...(waits ? [el('button.waits', { type: 'button', onclick: () => does.pick({ kind: 'scene' }) }, icon(KIND[view.things.find((t) => t.id === d.id)?.kind] ?? 'store'), el('span', tr`${nameOf(now, d.id)}: ein Preis ist offen`))] : d ? [el('p', icon(KIND[view.things.find((t) => t.id === d.id)?.kind] ?? 'store'), el('span', d.text)), el('div', el('button', { type: 'button', onclick: () => does.demand(true) }, el('b', tr`Bezahlen. `), d.says.join(' ')), el('button', { type: 'button', onclick: () => does.demand(false) }, el('b', tr`Nicht bezahlen. `), d.refused))] : []));
  $('demand').hidden = !d; $('demand').classList.toggle('small', Boolean(waits));
}

/** The line in which everything is said. */
export function entry(g, does) {
  const { view, picked, about } = g, now = { ...view, board: g.board }, chip = (id, off) => el('button', { type: 'button', title: tr`Nicht mehr gewählt`, onclick: off }, nameOf(now, id)), o = about && view.orders.find((x) => x.unit === about), goal = view.board.units.find((u) => u.id === picked.to);
  $('chips').replaceChildren(...(o ? [el('span', tr`zu`), chip(about, does.clear)] : [picked.unit && chip(picked.unit, does.clear), picked.to && icon('play'), picked.to && chip(picked.to, does.aimless)]).filter(Boolean));
  $('say').disabled = g.playing;
  $('say').placeholder = g.playing ? '' : o ? tr`Widersprich, ergänze, oder sag, was noch zählen soll` : !picked.unit && !picked.to ? tr`Klick an, wer etwas tun soll. Oder schreib einfach, frag jemanden, erfinde etwas` : rumourOf(now, picked.to) ? tr`Enter schickt jemanden hin. Oder schreib, worauf zu achten ist` : goal ? tr`Sag ${goal.name.split(' ')[0]} etwas oder befiehl, was geschehen soll` : !picked.to ? tr`Klick an, wo. Oder schreib, was geschehen soll` : tr`Was soll dort geschehen?`;
  $('notice').textContent = g.notice; $('notice').hidden = !g.notice;
}

/** The button leads on: it carries out the round, and while the round runs it goes from step to step. */
export function runner(g) {
  const { view } = g, n = view.orders.length, b = $('run'), held = g.pending.length > 0;
  const [title, note] = g.next ? [g.next, g.note ?? 'Enter'] : g.hold ? [g.hold, ''] : held ? [tr`Die Spielleitung wiegt`, tr`einen Augenblick`] : n ? [tr`Runde ausführen`, n === 1 ? tr`1 Befehl von höchstens ${view.most}` : tr`${n} Befehle${n >= view.most ? '' : tr` von höchstens ${view.most}`}`] : [view.me ? tr`Nichts tun` : tr`Runde abwarten`, view.me ? tr`und weitergeben` : tr`noch kein Befehl`];
  b.replaceChildren(icon(g.hold ? 'again' : 'play'), el('span', title), note ? el('small', note) : '');
  b.disabled = Boolean(!g.next && (g.hold || held)); b.classList.toggle('plain', !g.next && !n); b.classList.toggle('working', Boolean(g.hold));
}
