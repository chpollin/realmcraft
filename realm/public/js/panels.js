// What stands at the edge of the map: the state above, the powers at the right, one card at the left and the orders below.

import { syllables } from './land.js';
import { el, svg } from './dom.js';
import { KIND, icon } from './icon.js';
import { quote, sentence } from './text.js';
import { credit, priceOf, tally } from './leaf.js';
import { changes, judged, outcome, ruler } from './judge.js';
import { token } from './tokens.js';
import { steps } from './lines.js';
import { tr } from './say.js';

export const $ = (id) => document.getElementById(id);
export const placeOf = (view, id) => view.board.places.find((p) => p.id === id);
export const rumourOf = (view, id) => view.board.rumours.find((p) => p.id === id);
export const nameOf = (view, id) => { const r = rumourOf(view, id); return r ? `${r.as}?` : (placeOf(view, id) ?? view.board.units.find((u) => u.id === id) ?? view.things.find((t) => t.id === id))?.name ?? ''; };
const tool = (sign, name, act, more = {}) => el('button.tool', { type: 'button', title: name, 'aria-label': name, onclick: act, ...more }, icon(sign));

/** What the players have and what they want. */
export function head(g, { aim, book }, sound) {
  const { view, board } = g, { store } = board;
  $('name').replaceChildren(el('a', { href: '/', title: tr`Zur ersten Seite. Das Spiel ist gespeichert.` }, view.title));
  $('store').replaceChildren(...(store.name ? [el('span.store', { title: tr`${store.name}: höchstens 9. Ihr könnt davon etwas in einen Befehl geben.` }, icon('store'), el('span', store.name), el('b', String(store.n)), store.brings ? el('small', tr`+${store.brings} je Runde`) : null)] : []));
  $('aim').replaceChildren(el('button', { type: 'button', title: tr`Woran ihr erkennt, dass das Ziel erreicht ist`, onclick: aim }, icon('goal'), el('b', tr`Ziel`), el('span', board.aim.text), tally(board.aim.at, board.aim.of), el('small', board.aim.hold ? tr`alle da, noch halten` : tr`${board.aim.at} von ${board.aim.of}`)));
  const many = view.players.length > 1 && (view.me || !g.playing) && view.players.find((p) => p.id === (view.me?.id ?? view.actor));
  $('tools').replaceChildren(el('b', many ? tr`${many.name}, Runde ${view.round}` : tr`Runde ${view.round}`), el('button.tool.worded', { type: 'button', title: tr`Das Blatt: was hier gilt, eure Taten und das Regelwerk`, onclick: book }, icon('leaf'), tr`Das Blatt`), sound);
}

/** The clock of a power: six parts around its sign, and when they are full its plan comes true. */
function clock(p, sign) {
  const n = svg('svg', { viewBox: '-32 -32 64 64', class: 'clock', role: 'img', 'aria-label': tr`${p.at} von ${p.of}` }), point = (a, r) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
  for (let i = 0; i < p.of; i++) { const a = (i + .06) / p.of * 2 * Math.PI, b = (i + .94) / p.of * 2 * Math.PI; n.append(svg('path', { class: i < p.at ? 'on' : i === p.at ? 'next' : '', d: `M${point(a, 27)}A27 27 0 0 1 ${point(b, 27)}` })); }
  const mark = icon(sign); for (const [k, v] of Object.entries({ x: -13, y: -13, width: 26, height: 26 })) mark.setAttribute(k, v);
  n.append(svg('circle', { r: 20, class: 'plate' }), mark); return el('span.dial', n, el('b', { 'aria-hidden': 'true' }, `${p.at}/${p.of}`));
}
export function powers(g, map, onPick) {
  $('powers').replaceChildren(...(g.board.powers.length ? [el('h2', g.view.players.length > 1 ? tr`Gegen euch arbeiten` : tr`Gegen dich arbeiten`), g.view.round <= 3 ? el('p', tr`Ist ein Ring am Ende einer Runde voll, wird wahr, was daneben steht. Statt voranzukommen, kann eine Macht auch jemanden in ihrer Nähe angreifen.`) : null].filter(Boolean) : []), ...[...g.board.powers].sort((a, b) => (g.view.demand ? b.at - a.at : 0)).map((p) => {
    const n = el(`button.power${p.at >= p.of - 1 ? '.near' : ''}`, { type: 'button', title: tr`Plan: ${p.plan}`, onmouseenter: () => map.mark(p.id), onmouseleave: () => map.mark(''), onfocus: () => map.mark(p.id), onblur: () => map.mark(''), onclick: () => onPick(p.id, '') }, clock(p, KIND[g.view.things.find((t) => t.id === p.id)?.kind] ?? 'power'), el('span.what', el('b', p.name), el('span', sentence(p.plan)), p.rests ? el('span.next', icon('settle'), el('b', tr`Ruht, solange die Abmachung gilt`)) : p.next && !g.playing ? el('span.next', { title: tr`Nächster Schritt des Plans` }, icon('play'), el('b', tr`Plan führt nach ${nameOf({ ...g.view, board: g.board }, p.next)}`)) : null, ...(!g.playing ? g.view.things.filter((t) => p.threatens?.includes(t.id)).map((t) => el('span.danger', icon('crack'), tr`Dort schon verwundet und in Lebensgefahr: ${t.name}.`)) : [])));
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
    body = [face(g, c.id, 'land', again), credit(view, c.id), el('h2', place.name), el('p', sentence(thing(c.id)?.text ?? '')), fact('power', who(place.owner), place.waste ? tr`, verwüstet` : '', place.guard > 0 && place.owner === 'wir' ? tr`. Eine Macht braucht hier ${place.guard} oder mehr` : ''),
      place.yields ? fact('store', tr`bringt jede Runde 1 ${board.store.name}${place.owner === 'wir' ? '' : tr`, sobald er euch gehört`}`) : null, ...both(thing(c.id)), here.length ? fact('people', here.join(', ')) : null, place.heard ? fact('knowing', place.heard.right === false ? tr`Das Gerücht war falsch: „${place.heard.text}“` : tr`Das Gerücht stimmte: „${place.heard.text}“`) : null];
  } else if (unit) {
    const t = thing(c.id);
    body = [face(g, c.id, 'bust', again), el('h2', unit.name, unit.id === (view.me?.id ?? view.actor) ? el('small', tr` du`) : null), unit.state ? el('p.fact.less', icon('crack'), el('span', unit.state)) : null, el('p', sentence(t?.text ?? '')), ...both(t), t?.plan ? fact('power', tr`Plan: ${t.plan.text}`) : null];
  } else if (order) {
    const price = board.store, free = price.n - view.orders.reduce((n, o) => n + o.gives + (o === order ? 0 : o.stake), 0);
    body = [el('h2', order.short), order.loss.says.some((x) => x.id === order.unit && ['crack', 'end'].includes(x.op)) ? frail(view, order.unit) : null, order.said && g.answer?.unit === c.unit ? el('p.says', g.answer.says) : null, ...judged(order, order.certain || view.me || !price.name ? null : el('p.stakes', icon('store'), el('span', tr`${price.name} dazugeben`), [0, 1, 2].filter((n) => n <= view.stake).map((n) => el('button', { type: 'button', 'aria-pressed': String(order.stake === n), disabled: n > free, title: n ? tr`${n} hergeben, dafür ${n} Zahlen mehr` : tr`nichts hergeben`, onclick: () => does.stake(order.unit, n) }, n ? `+${n}` : '0'))), { open: g.wide, toggle: (open) => { g.wide = open; } }), g.about === c.unit ? null : el('button.edit', { type: 'button', onclick: () => does.open(c.unit) }, icon('fork'), tr`ändern oder widersprechen`)];
  } else if (c.kind === 'aim') body = [el('h2', view.players.length > 1 ? tr`Euer Ziel` : tr`Dein Ziel`), el('p', board.aim.text), signs(board.aim), board.aim.hold ? el('p', tr`Alle Zeichen sind da. Haltet sie, bis eure Befehle in Runde ${board.aim.hold} ausgeführt sind.`) : null, g.playing || view.me ? null : el('div.does', board.aim.loose && !view.orders.length ? el('button.more', { type: 'button', onclick: does.marks }, tr`Zeichen ändern`) : null, el('button.more', { type: 'button', onclick: does.aim }, tr`ein anderes Ziel`))];
  else if (c.kind === 'answer') body = [el('h2', c.title), c.words ? el('p.soft', quote(c.words)) : null, el('p.says', c.says), changes(c.changes ?? [])];
  else if (c.kind === 'deed') body = [el('h2', c.deed.who), el('p', c.deed.understood), c.deed.roll ? ruler(c.deed.need, c.rolled ? c.deed.roll : 0) : null, c.rolled || !c.deed.roll ? [outcome(c.deed), c.deed.unit === '' ? el('p.loud', c.deed.changes.some((x) => x.op === 'crack') ? tr`Der Angriff trifft dich.` : tr`Der Angriff trifft dich nicht.`, c.deed.guard ? tr` Deine Abwehr machte ihn um ${c.deed.guard} schwerer.` : '') : null, fallen(view, c.deed.changes), c.deed.band === 'eins' && board.powers.length ? el('p.soft', tr`Bei einer 1 kommt die Macht, die am weitesten ist, einen Schritt voran.`) : null, el('p', c.deed.text), changes(c.deed.changes), c.deed.stake && board.store.name ? fact('store', tr`Dazugegeben: ${c.deed.stake} ${board.store.name}`) : null] : null];
  else if (c.kind === 'move') body = [el('h2', c.move.name), c.move.to && c.move.do !== 'wait' ? el('p.soft', tr`Ziel: ${nameOf({ ...view, board }, c.move.to)}`) : null, c.move.text ? el('p', c.move.need && !c.move.won ? el('b', tr`Der Versuch: `) : null, c.move.text) : null, c.move.need ? el('p.outcome', el('span.number', String(c.move.roll)), el('b', c.move.won ? tr`gelungen, ab ${c.move.need}` : tr`gescheitert, erst ab ${c.move.need}`)) : null, fallen(view, c.move.changes), changes(c.move.changes.map((x) => ({ ...x, bad: x.bad ?? true })))];
  else {
    const s = c.part ?? view.scene, last = view.told.at(-1);
    body = [el('h2', s?.title ?? ''), el('p.story', s?.text ?? ''),
      view.me?.secret ? fact('faith', tr`Heimlich: `, view.me.secret) : null, !c.part && last?.happened ? el('button.more', { type: 'button', onclick: does.story }, tr`Was zuletzt geschah`) : null];
  }
  // Another card is read from its beginning.
  const which = `${c.kind} ${c.id ?? c.unit ?? ''}`; if (box.dataset.which !== which) { box.dataset.which = which; box.scrollTop = 0; }
  box.dataset.kind = c.kind; box.replaceChildren(...[body].flat(9).filter(Boolean));
  if (c.kind !== 'scene') box.append(el('button.shut', { type: 'button', title: tr`Schließen`, onclick: () => does.pick({ kind: 'scene' }), hidden: ['deed', 'move'].includes(c.kind) }, icon('gone', tr`Schließen`)));
}

/** Example sentences for the first rounds. They only begin what is said, and whoever plays changes and sends them. */
function examples({ view, board }) {
  const met = [...(view.scene?.near ?? []), ...board.units.map((u) => u.id)].map((id) => view.things.find((t) => t.id === id)).find((t) => t?.kind === 'mensch' && !t.player && !view.sends.includes(t.id)), [heard] = board.rumours, power = board.powers.find((p) => placeOf({ board }, p.next)?.owner === 'wir');
  return [met && [met.id, tr`Ich frage ${met.name}, was hier los ist.`], heard && [heard.id, tr`Ich sehe nach, was es mit „${heard.as}“ auf sich hat.`], power?.next && [power.next, tr`Wir halten „${placeOf({ board }, power.next).name}“ gegen „${power.name}“.`]].filter(Boolean).slice(0, 2);
}

/** The one place that says what goes on and what can be done now. */
export function guide(g, does) {
  const { view, picked, about, card: c } = g, now = { ...view, board: g.board }, n = view.orders.length, name = (id) => nameOf(now, id), o = view.orders.find((x) => x.unit === (about || (c.kind === 'order' && !picked.unit && !picked.to && c.unit))), many = view.players.length > 1 && view.players.find((p) => p.id === (view.me?.id ?? view.actor))?.name;
  const at = !g.playing ? 0 : c.kind === 'move' ? 2 : ['alone', 'parry'].includes(view.phase) ? 1 : c.kind === 'deed' || view.open ? 1 : 3;
  const [title, text] = g.playing ? (g.failed ? [tr`Das hat nicht geklappt.`, tr`Dein Spiel ist gespeichert. Versuch es noch einmal.`] : g.next ? [c.kind === 'move' ? tr`Eine Macht hat gezogen.` : tr`Es ist geschehen.`, tr`Lies, was daraus wurde, und geh dann weiter.`] : [(g.hold || tr`Einen Augenblick`).replace(/[^.?!…]$/, '$&.'), view.phase === 'open' ? tr`Gleich bist du dran.` : ''])
    : view.demand && !view.me ? [many ? tr`${many}, jemand fordert einen Preis.` : tr`Jemand fordert einen Preis.`, tr`Bezahl ihn bis zum Ende der Runde, weigere dich oder biete in deinen Worten etwas anderes an.`]
    : g.pending.length ? [tr`Die Spielleitung wiegt deinen Befehl.`, n + g.pending.length < view.most ? tr`Du kannst inzwischen den nächsten geben.` : '']
    : o ? [tr`Dein Befehl ist vorgemerkt.`, about ? tr`Schreib, was daran anders sein soll.` : n < view.most ? tr`Schreib den nächsten oder führ die Runde aus.` : view.me ? tr`Führ ihn jetzt heimlich aus.` : tr`Führ jetzt die Runde aus.`]
    : c.stays && !picked.unit ? [tr`Dein Befehl steht noch wie vorher.`, tr`Sag, was du stattdessen tun willst, oder nimm ihn mit dem Kreuz zurück.`]
    : c.free && !picked.unit ? [tr`Fragen und Reden kosten nichts.`, n >= view.most ? tr`Führ jetzt die Runde aus.` : n ? tr`Gib noch einen Befehl oder führ die Runde aus.` : tr`Ein Befehl fehlt noch. Schreib, was geschehen soll.`]
    : picked.unit && picked.to ? [tr`Gewählt: ${name(picked.unit)} und ${name(picked.to)}.`, tr`Schreib, was geschehen soll.`]
    : picked.unit ? [tr`Gewählt: ${name(picked.unit)}.`, tr`Klick an, wohin, oder schreib, was geschehen soll.`]
    : picked.to ? [tr`Gewählt: ${name(picked.to)}.`, rumourOf(now, picked.to) ? tr`Mit Enter geht jemand hin und sieht nach.` : placeOf(now, picked.to) ? tr`Schreib, was du dort tun willst.` : tr`Schreib, was du sagen oder tun willst.`]
    : n >= view.most ? [tr`Alle Befehle sind gegeben.`, tr`Führ jetzt die Runde aus.`]
    : n ? [many ? tr`${many}, du bist dran.` : tr`Du bist dran.`, tr`Gib noch einen Befehl oder führ die Runde aus.`]
    : [many ? tr`${many}, du bist dran.` : tr`Du bist dran.`, view.me ? tr`Schreib, was du heimlich tust, oder tu nichts.` : tr`Schreib, was geschehen soll. Bis zu ${view.most} Befehle gehen in einer Runde.`];
  const free = !g.playing && !n && !g.pending.length && !picked.unit && !picked.to && !view.demand && !view.me && view.round <= 3 ? examples(g) : [];
  $('phase').replaceChildren(...[view.phase === 'open' ? null : steps(tr`So läuft eine Runde`, [[tr`Befehle`, 'people'], [tr`Würfel`, 'die'], [tr`Mächte`, 'power'], [tr`Erzählung`, 'knowing']].map(([w, sign]) => [icon(sign), w]), at)].filter(Boolean));
  $('now').replaceChildren(...[el('p', el('b', title), ' ', text), free.length ? el('div.examples', el('span', tr`Zum Beispiel`), free.map(([id, words]) => el('button', { type: 'button', onclick: () => does.begin(id, words) }, words))) : null].filter(Boolean));
}

/** What the signs on the map mean, as long as they are new. */
export function legend(g) {
  $('key').hidden = g.playing || Boolean(g.view.demand) || g.view.round > 3 || g.card.kind !== 'scene';
  $('key').replaceChildren(...[['land', tr`gehört euch`], ['face', tr`eure Leute`], ['band', tr`eine Gruppe`], ['force', tr`eine fremde Macht`], ['guess', tr`nur davon gehört`]].map(([k, name]) => el('span', el(`i.${k}`), name)));
}

/** A name below a picture. A long word gets smaller, and one that still does not fit is parted between two syllables. */
function called(name) {
  const parted = syllables(name);
  const n = el('span.name', parted);
  n.style.setProperty('--long', Math.max(...name.split(/\s/).map((w) => Math.min(12, w.length))));
  return n;
}

/** The own people as pictures. Whoever has an order shows its chance, and a click chooses them. */
export function team(g, does) {
  const { view, board } = g, now = { ...view, board }, own = view.sends.map((id) => board.units.find((u) => u.id === id)).filter(Boolean);
  $('team').hidden = !own.length;
  $('team').replaceChildren(...own.map((u) => {
    const o = !g.playing && view.orders.find((x) => x.unit === u.id), waits = g.pending.some((p) => p.unit === u.id), src = u.kind === 'mensch' ? token(view, u.id, 'face', () => does.render()) : '', you = u.id === (view.me?.id ?? view.actor);
    return el('li', el(`button.mate${you ? '.you' : ''}${g.picked.unit === u.id ? '.on' : ''}${o ? '.sent' : ''}`, { type: 'button', disabled: g.playing, title: tr`${u.name}, jetzt: ${nameOf(now, u.at)}`, onclick: () => does.choose(u.id) }, src ? el('img', { src, alt: '' }) : el('span.sign', icon(KIND[u.kind] ?? 'people')), waits ? el('b.odds.waits', '…') : o ? el('b.odds', o.certain ? icon('yes', tr`sicher`) : [icon('die', tr`${o.chance} von 10`), String(o.chance)]) : null, u.state ? el('span.hurt', icon('crack', u.state)) : null, called(you ? tr`${u.name.split(/[\s,]/)[0]}, du` : own.length > 6 && u.kind === 'mensch' ? u.name.replace(/^(?:Der|Die|Das|The|Dr\.|Frau|Herr|Mrs?\.?) /, '').split(/[\s,]/)[0] : u.name.replace(/^(?:Der|Die|Das|The) /, ''))));
  }));
}

/** The orders that hold, without the one that is being weighed anew. */
export const standing = (g) => g.view.orders.filter((o) => !g.pending.some((p) => p.about === o.unit));

/** Whoever has one wound does not survive a second. */
const frail = (view, unit) => { const t = view.things.find((x) => x.id === unit); return t?.kind === 'mensch' && t.cracks ? el('p.loud', icon('crack'), ' ', tr`Schon verwundet: ${t.name}. Eine zweite Wunde ist der Tod.`) : null; };
/** The death of a person is said first. */
export const dead = (view, list) => list.filter((x) => x.gone && ['crack', 'end'].includes(x.op)).map((x) => view.things.find((t) => t.id === x.id)).filter((t) => t?.kind === 'mensch');
const fallen = (view, list) => dead(view, list).map((t) => el('p.loud', el('b', tr`${t.name} lebt nicht mehr oder ist fort.`)));
/** The orders of this round, those that are being weighed, and a demand that waits for an answer. */
export function orders(g, does) {
  const { view } = g, now = { ...view, board: g.board }, row = (o) => el(`li${g.about === o.unit ? '.on' : ''}`, el('button.what', { type: 'button', disabled: o.pending, onclick: () => does.look(o.unit) }, el('b', o.unit ? nameOf(now, o.unit) : tr`Du`), o.to ? [icon('play'), el('b', nameOf(now, o.to))] : null, el('span', o.short), o.pending ? el('em', tr`Die Spielleitung wiegt`) : el('b.odds', o.certain ? tr`sicher` : tr`${o.chance} von 10`)), o.pending ? null : el('button.cut', { type: 'button', title: tr`Befehl streichen`, onclick: () => does.drop(o.unit) }, icon('gone', tr`Befehl für ${nameOf(now, o.unit)} streichen`)));
  $('queue').replaceChildren(...(g.playing ? [] : [...standing(g), ...g.pending].map(row)));
  const d = !g.playing && !view.me && view.demand, waits = d && g.card.kind !== 'scene';
  // While something else is read, the demand only says that it waits. Otherwise it would cover the card.
  $('demand').replaceChildren(...(waits ? [el('button.waits', { type: 'button', onclick: () => does.pick({ kind: 'scene' }) }, icon(KIND[view.things.find((t) => t.id === d.id)?.kind] ?? 'store'), el('span', tr`${nameOf(now, d.id)}: ein Preis ist offen. Bezahlst du ihn nicht bis zum Ende der Runde: ${d.refused}`), el('b.more', tr`Antworten`))] : d ? [el('p', icon(KIND[view.things.find((t) => t.id === d.id)?.kind] ?? 'store'), el('span', el('b', `${nameOf(now, d.id)}: `), d.text)), el('div', el('button', { type: 'button', onclick: () => does.demand(true) }, el('b', tr`Bezahlen. `), d.says.join(' ')), el('button', { type: 'button', onclick: () => does.demand(false) }, el('b', tr`Nicht bezahlen. `), d.refused))] : []));
  $('demand').hidden = !d; $('demand').classList.toggle('small', Boolean(waits));
}

/** The line in which everything is said. */
export function entry(g, does) {
  const { view, picked, about } = g, now = { ...view, board: g.board }, chip = (id, off) => el('button', { type: 'button', title: tr`Nicht mehr gewählt`, onclick: off }, nameOf(now, id)), o = about && view.orders.find((x) => x.unit === about), goal = view.board.units.find((u) => u.id === picked.to);
  $('chips').replaceChildren(...(o ? [el('span', tr`Befehl für`), chip(about, does.clear)] : [picked.unit && chip(picked.unit, does.clear), picked.to && icon('play'), picked.to && chip(picked.to, does.aimless)]).filter(Boolean));
  $('say').disabled = g.playing; $('entry').hidden = g.playing;
  $('say').placeholder = o ? tr`Ändere ihn, oder sag, was an der Chance nicht stimmt` : goal && view.players.some((p) => p.id === goal.id) ? tr`Sag ${goal.name} etwas` : goal ? tr`Sag ${goal.name} etwas oder befiehl, was geschehen soll` : tr`Schreib hier und drück Enter`;
  $('notice').textContent = g.notice; $('notice').hidden = !g.notice;
}

/** The button leads on: it carries out the round, and while the round runs it goes from step to step. */
export function runner(g) {
  const { view } = g, n = view.orders.length, b = $('run'), held = g.pending.length > 0;
  const [title, note] = g.next ? [g.next, g.failed ? tr`versuchen` : 'Enter'] : g.hold ? [g.hold, ''] : held ? [tr`Die Spielleitung wiegt`, tr`einen Augenblick`] : n && view.me ? [tr`Heimlich ausführen`, tr`und weitergeben`] : n ? [tr`Runde ausführen`, n === 1 ? tr`1 Befehl von höchstens ${view.most}` : tr`${n} Befehle${n >= view.most ? '' : tr` von höchstens ${view.most}`}`] : [view.me ? tr`Nichts tun` : tr`Runde beenden`, view.me ? tr`und weitergeben` : tr`ohne einen Befehl`];
  const free = !g.next && !g.hold && !held;
  b.title = note; b.replaceChildren(icon(g.hold && !g.next ? 'again' : 'play'), el('span', title), free ? el('span.pips', { role: 'img', 'aria-label': note }, Array.from({ length: view.most }, (_, i) => el(i < n ? 'i.on' : 'i'))) : note ? el('small', note) : '');
  b.disabled = Boolean(!g.next && (g.hold || held)); b.classList.toggle('plain', !g.next && !n); b.classList.toggle('working', Boolean(g.hold && !g.next));
}
