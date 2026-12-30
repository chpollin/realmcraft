// Everything that matters in a world has one form: a sentence, a strength and a price.
// This file knows that form, the few things that can happen to it and how they are told.

import { tr } from '../../shared/public/js/say.js';

export const KINDS = { mensch: 'Menschen', volk: 'Völker', macht: 'Mächte', ort: 'Orte', gesetz: 'Regeln', kraft: 'Kräfte', ding: 'Dinge', vorrat: 'Vorräte', wissen: 'Wissen' };
const SIDES = ['wir', 'sie', 'offen'];
export const NOTCHES = 2;
const CRACKS = 2;
export const PLAN = 6;
export const AIM = 5; // signs of an aim
export const STORE = 9;
const LONG = { name: 48, gives: 40, text: 260, force: 160, price: 160, voice: 160, pronoun: 12 };

const object = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
/** A text of the LLM, shortened at a word if it is far too long. Sometimes it comes as a list of paragraphs. */
export const line = (v, most = 300) => { const t = (Array.isArray(v) ? v.filter((x) => typeof x === 'string').join(' ') : typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim(); return t.length > most ? `${t.slice(0, most).replace(/\s+\S*$/, '')} …` : t; };
export const listOf = (v) => (Array.isArray(v) ? v : []);
const sentence = (t) => (/[.!?…“”"»。！？]$/.test(t) ? t : `${t}.`);

export function idFor(name, taken) {
  const base = name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/^(der|die|das|ein|eine) /, '').replace(/[^a-z0-9]/g, '').slice(0, 20) || 'ding';
  let id = base;
  for (let i = 2; Object.hasOwn(taken, id) || Object.hasOwn(Object.prototype, id); i++) id = `${base}${i}`;
  return id;
}

/** Reads a thing the LLM has written. Without a price it is none. */
export function readThing(raw, extra = {}) {
  if (!object(raw)) return null;
  const t = { kind: Object.hasOwn(KINDS, raw.kind) ? raw.kind : 'ding', name: line(raw.name, LONG.name), text: line(raw.text, LONG.text), force: line(raw.force, LONG.force), price: line(raw.price, LONG.price), side: SIDES.includes(raw.side) ? raw.side : 'offen', notches: 0, cracks: 0, known: raw.known !== false };
  if (!t.name || !t.text || !t.force || !t.price) return null;
  for (const k of ['voice', 'pronoun', 'gives']) if (line(raw[k])) t[k] = line(raw[k], LONG[k]);
  if (raw.binds === true || t.kind === 'gesetz') t.binds = true;
  const plan = line(object(raw.plan) ? raw.plan.text : raw.plan, 200);
  if (plan) { t.plan = { text: plan, at: 0 }; t.side = 'sie'; }
  if (typeof raw.at === 'string') t.at = raw.at;
  return { ...t, ...extra };
}

export const alive = (t) => Boolean(t) && !t.gone;
/** What lies on the map as land. A place of a world without a map is none. */
export const isPlace = (t) => t?.kind === 'ort' && Number.isFinite(t.x);
/** Who follows a plan against the players. A power that has changed sides keeps its plan, but it rests. */
export const isPower = (t) => Boolean(t?.plan) && t.side === 'sie';
/** To whom a place belongs or for whom somebody stands: `wir`, the id of a power, or nobody. */
export const banner = (t) => (isPower(t) ? t.id : t.side === 'wir' ? 'wir' : t.side === 'sie' ? t.of ?? '' : '');
export function hold(s, place, by) { const power = alive(s.things[by]) && isPower(s.things[by]); delete place.of; place.side = by === 'wir' ? 'wir' : power ? 'sie' : 'offen'; if (power) place.of = by; }
/** What belonged to a power that is gone or has changed sides goes with it. */
export function follow(s, power) { const side = alive(power) ? power.side : 'offen'; for (const t of Object.values(s.things)) if (t.of === power.id) { if (isPlace(t)) hold(s, t, side === 'wir' ? 'wir' : ''); else { delete t.of; t.side = side; } } }
const followers = (s, power) => Object.values(s.things).filter((t) => t.of === power.id && alive(t) && t.known).map((t) => t.name);

// The signs by which one knows that an aim is reached.

/** What the program can see for itself. Everything else about a sign is judged by the LLM. */
const SEEN = { hold: (t) => isPlace(t) && t.side === 'wir', with: (t) => alive(t) && t.side === 'wir', know: (t) => t.known, gone: (t) => !alive(t) };
export const holds = (s, when) => Boolean(s.things[when.id]) && SEEN[when.do](s.things[when.id]);
export const signsOf = (s) => s.aim?.signs ?? [];
/** Looks after every change which signs are there. Returns what has changed. */
export function countSigns(s) {
  const out = [];
  for (const [i, g] of signsOf(s).entries()) {
    if (!g.when) continue;
    const now = holds(s, g.when);
    // Whoever is dead cannot come over any more.
    if (!now && ['with', 'know'].includes(g.when.do) && !alive(s.things[g.when.id])) g.lost = true;
    if (now === Boolean(g.done)) continue;
    g.done = now;
    out.push({ op: 'aim', says: sayOp(s, { do: 'aim', sign: i + 1, by: now ? 1 : -1 }), bad: !now, counted: true });
  }
  return out;
}

// What was changed in secret looks to the others as it was, until they need it.
const COVERED = ['ding', 'wissen', 'gesetz', 'kraft', 'vorrat'];
// What shows everybody how a thing really is. Paying its price or being helped by it does not.
const UNVEILS = ['change', 'crack', 'end', 'heal', 'learn'];
/** What is done to a thing in secret stays unnoticed as long as it holds. */
const covers = (t, op) => COVERED.includes(t.kind) && (op.do === 'change' || (op.do === 'crack' && t.cracks + 1 < CRACKS));
/** Whether everybody sees sooner or later what a secret order does. Only things can be changed without anybody noticing. */
export const plain = (s, op) => ['store', 'aim'].includes(op.do) || (Boolean(op.id && s.things[op.id]?.known) && (['turn', 'take', 'step', 'move', 'heal', 'end'].includes(op.do) || (['crack', 'change'].includes(op.do) && !covers(s.things[op.id], op))));
export const seenBy = (t, who) => (t.veil && !t.veil.by.includes(who) ? { ...t, hurt: undefined, ...t.veil.was } : t);
/** The whole leaf in the eyes of one of them, to say beforehand what an order would do. */
export const asSeen = (s, who) => ({ ...s, things: Object.fromEntries(Object.entries(s.things).map(([id, t]) => [id, seenBy(t, who)])) });
function cover(t, by) { if (t.veil) t.veil.by = [...new Set([...t.veil.by, by])]; else t.veil = { by: [by], was: Object.fromEntries(['name', 'text', 'force', 'price', 'cracks', 'hurt'].filter((k) => t[k] !== undefined).map((k) => [k, t[k]])) }; }

// Without a verb, since a name may stand for one or for many.
const hurtWord = (kind) => ({ mensch: tr`verwundet`, volk: tr`angeschlagen`, macht: tr`geschwächt`, ort: tr`beschädigt`, gesetz: tr`einmal gebrochen`, kraft: tr`schwächer als zuvor`, ding: tr`beschädigt`, vorrat: tr`fast aufgebraucht`, wissen: tr`nicht mehr sicher` })[kind];
const goneWord = (kind) => ({ mensch: tr`ist tot`, volk: tr`für immer zerstreut`, macht: tr`zerbrochen`, ort: tr`verwüstet`, gesetz: tr`hier hält sich niemand mehr daran`, kraft: tr`erloschen`, ding: tr`zerstört`, vorrat: tr`aufgebraucht`, wissen: tr`widerlegt` })[kind];
const join = (t, word, own) => sentence(own || t.kind === 'mensch' && word === goneWord('mensch') ? `${t.name} ${word}` : `${t.name}, ${word}`);
export const stateWord = (t) => t.gone || (t.waste ? goneWord('ort') : t.cracks ? t.hurt || hurtWord(t.kind) : '');

/** Whether something of this kind hurts the players. A stake needs at least one of these. */
export function hurts(s, op) {
  const t = s.things[op.id];
  if (op.do === 'aim' || op.do === 'store') return op.by < 0;
  if (op.do === 'take') return t.side === 'wir' || !['', 'wir'].includes(op.by);
  if (op.do === 'move') return false;
  if (op.do === 'step') return op.by > 0;
  if (op.do === 'new') return op.thing.side === 'sie';
  if (op.do === 'turn') return op.side === 'sie';
  if (op.do === 'notch') return true;
  return (op.do === 'crack' || op.do === 'end') && t.side !== 'sie';
}

/** Takes from a proposal what the rules know. What names something that is not there is left out. */
export function readOps(s, raw, { most = 3, fresh = 1 } = {}) {
  const out = [];
  let made = 0;
  for (const r of listOf(raw).filter(object)) {
    if (out.length >= most) break;
    const t = typeof r.id === 'string' && Object.hasOwn(s.things, r.id) ? s.things[r.id] : null;
    const word = line(r.as, 100).replace(/[.!]$/, '');
    if (r.do === 'new') { const thing = readThing(r.thing ?? r); if (thing && !Object.values(s.things).some((x) => alive(x) && x.name === thing.name) && made++ < fresh) out.push({ do: 'new', thing: { ...thing, known: true } }); continue; }
    if (r.do === 'aim') { const g = signsOf(s)[Number(r.sign) - 1]; if (g && !g.when && !g.lost && Boolean(g.done) === r.by < 0 && !out.some((o) => o.do === 'aim')) out.push({ do: 'aim', sign: Number(r.sign), by: r.by < 0 ? -1 : 1 }); continue; }
    // What is scarce is counted. Whatever is said to happen to it is a number.
    if (s.store && (r.do === 'store' || (t && t.id === s.store.id && ['crack', 'end', 'heal'].includes(r.do)))) { const by = r.do === 'store' ? Math.round(Number(r.by)) || 1 : r.do === 'heal' ? 2 : r.do === 'end' ? -STORE : -2; if (!out.some((o) => o.do === 'store')) out.push({ do: 'store', by: r.do === 'end' ? by : Math.min(2, Math.max(-2, by)) }); continue; }
    if (!alive(t) || out.some((o) => o.id === t.id && o.do === r.do) || (t.waste && ['crack', 'end'].includes(r.do))) continue;
    if (r.do === 'take' || (r.do === 'turn' && isPlace(t))) {
      const by = r.do === 'take' ? (['wir', 'niemand', ''].includes(r.by) ? (r.by === 'wir' ? 'wir' : '') : r.by) : r.side === 'wir' ? 'wir' : r.side === 'sie' ? r.by : '';
      if (isPlace(t) && !t.waste && by !== banner(t) && (by === '' || by === 'wir' || (typeof by === 'string' && Object.hasOwn(s.things, by) && alive(s.things[by]) && isPower(s.things[by])))) out.push({ do: 'take', id: t.id, by });
    } else if (r.do === 'move') { const to = typeof r.to === 'string' && Object.hasOwn(s.things, r.to) ? s.things[r.to] : null; if (t.at && isPlace(to) && to.known && to.id !== t.at && !t.player) out.push({ do: 'move', id: t.id, to: to.id }); } else if (r.do === 'crack' || r.do === 'end') out.push({ do: r.do, id: t.id, ...(word ? { as: word } : {}) });
    else if (r.do === 'heal' && (t.cracks || t.notches)) out.push({ do: 'heal', id: t.id });
    else if (r.do === 'settle' && t.notches >= NOTCHES) out.push({ do: 'settle', id: t.id });
    else if (r.do === 'turn' && SIDES.includes(r.side) && r.side !== t.side && !t.player) out.push({ do: 'turn', id: t.id, side: r.side, ...(r.side === 'sie' && !t.plan && alive(s.things[r.by]) && isPower(s.things[r.by]) ? { of: r.by } : {}) });
    else if (r.do === 'step' && isPower(t)) out.push({ do: 'step', id: t.id, by: r.by > 0 ? 1 : r.by <= -2 ? -2 : -1 });
    else if (r.do === 'learn' && !t.known) out.push({ do: 'learn', id: t.id });
    else if (r.do === 'change') { const to = Object.fromEntries(['name', 'text', 'force', 'price'].map((k) => [k, line(r[k], LONG[k])]).filter(([k, v]) => v && v !== t[k])); if (Object.keys(to).length) out.push({ do: 'change', id: t.id, to }); }
  }
  return out;
}

/** What an operation means, in a sentence. before: it has not happened, so what is still hidden stays hidden. */
/** The same in two words, what it happens to and what happens, for a card that is read at a glance. */
export function brief(s, op) {
  const t = s.things[op.id], name = t && !t.known && t.heard ? t.heard.as : t?.name ?? '';
  switch (op.do) {
    case 'new': return [tr`„${op.thing.name}“`, tr`neu auf dem Blatt`];
    case 'take': return [name, op.by === 'wir' ? tr`gehört dann euch` : op.by ? tr`gehört dann: ${s.things[op.by].name}` : tr`gehört dann niemandem`];
    case 'move': return [name, tr`geht nach: ${s.things[op.to].name}`];
    case 'store': return [s.store.name, `${op.by < 0 ? '−' : '+'}${Math.abs(op.by)}`];
    case 'crack': return [name, t.cracks + 1 >= CRACKS ? goneWord(t.kind) : hurtWord(t.kind)];
    case 'end': return [name, goneWord(t.kind)];
    case 'heal': return [name, t.cracks ? tr`geheilt` : tr`ausgeruht`];
    case 'settle': return [name, tr`bezahlt`];
    case 'change': return op.to.text ? null : [name, tr`verändert sich`];
    case 'turn': return [name, op.side === 'wir' ? tr`dann auf eurer Seite` : op.side === 'sie' ? tr`dann gegen euch` : tr`dann auf keiner Seite`];
    case 'step': return [name, op.by > 0 ? t.plan.at + op.by >= PLAN ? tr`Plan vollendet` : tr`Plan rückt 1 vor` : op.by < -1 && t.plan.at > 1 ? tr`Plan 2 zurück` : tr`Plan 1 zurück`];
    case 'aim': return [sentence(signsOf(s)[op.sign - 1].text), op.by < 0 ? tr`geht verloren` : ''];
    case 'learn': return [tr`Etwas Neues erfahren`, ''];
    default: return null;
  }
}
export function sayOp(s, op, before = false) {
  const t = s.things[op.id], place = t && !t.known && t.heard ? `${t.heard.as}` : t?.name;
  switch (op.do) {
    case 'new': return tr`Neu auf dem Blatt: ${op.thing.name}. ${sentence(op.thing.text)}`;
    case 'take': return op.by === 'wir' ? tr`Jetzt euer: ${place}.` : op.by ? tr`${t.side === 'wir' ? tr`„${s.things[op.by].name}“ nimmt euch` : tr`„${s.things[op.by].name}“ nimmt ein`}: ${place}.${t.side === 'wir' && t.yields && s.store ? tr` Von dort kommt nichts mehr: ${s.store.name}.` : ''}` : tr`Ohne Besitzer: ${place}.`;
    case 'move': return tr`${t.name}, jetzt hier: ${s.things[op.to].name}.`;
    case 'store': return op.by <= -STORE ? tr`${s.store.name}: nichts mehr da.` : `${s.store.name}: ${Math.abs(op.by)} ${op.by < 0 ? tr`weniger` : tr`mehr`}.`;
    case 'crack': return t.cracks + 1 >= CRACKS ? join(t, goneWord(t.kind)) : tr`Ein Riss: ${join(t, op.as || hurtWord(t.kind), op.as)}`;
    case 'end': return join(t, op.as || goneWord(t.kind), op.as);
    case 'heal': return t.cracks ? tr`Geheilt: ${t.name}.` : tr`Ausgeruht, ohne Kerben: ${t.name}.`;
    case 'settle': return tr`Bezahlt und wieder frei: ${t.name}.`;
    case 'change': return op.to.text ? `${t.name}: ${sentence(op.to.text)}` : tr`${t.name} ist nicht mehr wie vorher.`;
    case 'turn': { const taken = isPower(t) ? followers(s, t) : []; return `${op.side === 'wir' ? tr`Jetzt auf eurer Seite` : op.side === 'sie' ? tr`Jetzt gegen euch` : tr`Auf keiner Seite mehr`}: ${t.name}.${taken.length ? tr` Dazu gehört: ${taken.join(', ')}.` : ''}`; }
    case 'step': return `${op.by > 0 ? tr`Der Plan kommt einen Schritt voran` : op.by < -1 && t.plan.at > 1 ? tr`Zwei Schritte zurück` : tr`Einen Schritt zurück`}: ${t.name}.${before && op.by > 0 && t.plan.at + op.by >= PLAN ? tr` Damit ist er vollendet.` : ''}`;
    case 'aim': return `${op.by < 0 ? tr`Ein Zeichen geht verloren` : tr`Ein Zeichen`}: ${sentence(signsOf(s)[op.sign - 1].text)}`;
    case 'learn': return before ? tr`Du erfährst etwas, das du noch nicht weißt.` : `${tr`Du erfährst etwas: ${t.name}. ${sentence(t.text)}`}${stateWord(t) ? ` ${sentence(tr`Es steht schlecht darum: ${stateWord(t)}`)}` : ''}`;
    case 'notch': return t.notches + 1 < NOTCHES ? tr`„${t.name}“ hat geholfen und bekommt eine Kerbe. Bei der zweiten wird ein Preis fällig.` : tr`„${t.name}“ hat wieder geholfen. Das ist die zweite Kerbe, und ein Preis wird fällig.`;
    default: return '';
  }
}

/** Lets it happen. Every change keeps where it came from, so that the leaf can always say why something is as it is. by: who did it in secret. hidden: nobody saw it. */
export function applyOps(s, ops, made, by, hidden = false) {
  // The words of a secret order stay with whoever gave it, also when what came of it is known.
  const from = by ? { ...made, by } : made, done = [], was = by ? tallied(s) : null;
  for (const given of ops) {
    // Nobody loses more than there is.
    const op = given.do === 'store' && given.by < 0 && given.by > -STORE ? { ...given, by: Math.max(given.by, -s.store.n) } : given;
    if (op.do === 'store' && !op.by) continue;
    const t = s.things[op.id];
    if (!['new', 'aim', 'store'].includes(op.do) && !alive(t)) continue;
    // Whoever has not begun cannot be thrown back.
    if (op.do === 'step' && (!isPower(t) || (op.by < 0 && !t.plan.at))) continue;
    if (op.do === 'notch' && t.notches >= NOTCHES) continue;
    // Two reasons in one round to learn the same are one piece of news.
    if (op.do === 'learn' && !by && t.known && !t.veil) continue;
    if (op.do === 'aim' && Boolean(signsOf(s)[op.sign - 1].done) === op.by > 0) continue;
    const says = op.do === 'notch' ? sayOp(asSeen(s, by), op) : sayOp(s, op), power = isPower(t);
    const change = { op: op.do, says, bad: hurts(s, op), ...(op.id ? { id: op.id } : {}) };
    // In secret only things are changed without anybody noticing. A wound is seen, and whatever others do with a thing shows how it is.
    if (by && hidden && t?.known && covers(t, op)) cover(t, by); else if (by && t?.veil && op.do === 'learn') t.veil.by.push(by); else if (!by && t?.veil && UNVEILS.includes(op.do)) delete t.veil;
    if (op.do === 'new') { const id = idFor(op.thing.name, s.things); s.things[id] = { id, ...op.thing, ...(op.thing.at ? {} : { at: from.at }), from, ...(by ? { known: false, knownBy: [by], hiddenBy: by } : {}) }; change.id = id; }
    else if (op.do === 'take') hold(s, t, op.by);
    else if (op.do === 'move') t.at = op.to;
    else if (op.do === 'store') s.store.n = Math.min(STORE, Math.max(0, s.store.n + op.by));
    // Land does not vanish. It is laid waste and belongs to nobody.
    else if (isPlace(t) && ['crack', 'end'].includes(op.do)) { t.cracks = op.do === 'end' ? CRACKS : Math.min(CRACKS, t.cracks + 1); if (t.cracks >= CRACKS) { t.waste = true; hold(s, t, ''); } else if (op.as) t.hurt = op.as; }
    else if (op.do === 'crack') { t.cracks++; if (t.cracks >= CRACKS) t.gone = goneWord(t.kind); else if (op.as) t.hurt = op.as; }
    else if (op.do === 'end') t.gone = op.as || goneWord(t.kind);
    else if (op.do === 'heal') { if (t.cracks) { t.cracks--; delete t.hurt; delete t.waste; } else t.notches = 0; }
    else if (op.do === 'settle') t.notches = 0;
    else if (op.do === 'change') Object.assign(t, op.to);
    else if (op.do === 'turn') { t.side = op.side; if (op.of) t.of = op.of; else delete t.of; if (power) follow(s, t); }
    else if (op.do === 'step') t.plan.at = Math.min(PLAN, Math.max(0, t.plan.at + op.by));
    else if (op.do === 'aim') signsOf(s)[op.sign - 1].done = op.by > 0;
    else if (op.do === 'learn') { if (by) t.knownBy = [...new Set([...(t.knownBy ?? []), by])]; else { t.known = true; delete t.knownBy; } }
    else if (op.do === 'notch') { if (t.notches === NOTCHES - 1) t.due = from.round * 1000 + (s.deeds?.length ?? 0); t.notches = Math.min(NOTCHES, t.notches + 1); }
    if (t?.gone) change.gone = true;
    if (power && t.gone) follow(s, t);
    if (op.id && !['learn', 'move'].includes(op.do)) (t.past ??= []).push({ round: from.round, says, ...(by ? { by } : {}) });
    // What only one of several knows is no sign yet.
    if (by && op.do === 'learn' && signsOf(s).some((g) => !g.done && g.when?.do === 'know' && g.when.id === op.id)) change.says += ` ${tr`Als Zeichen zählt es erst, wenn alle es wissen. Sag es ihnen mit einem Befehl.`}`;
    done.push(change);
  }
  const all = [...done, ...countSigns(s)];
  // The others learn what the table counts together only when everybody was alone.
  if (by) for (const [key, now] of Object.entries(tallied(s))) if (now !== was[key] && was[key] !== undefined) { const u = (s.unseen ??= []).find((x) => x.key === key); const x = u ?? { key, was: was[key], by: [], own: {} }; if (!u) s.unseen.push(x); if (!x.by.includes(by)) x.by.push(by); (x.own ??= {})[by] = (x.own[by] ?? 0) + now - was[key]; }
  return all;
}
/** What everybody can count: the signs, the plans and the store. */
const tallied = (s) => ({ ...Object.fromEntries(signsOf(s).map((g, i) => [`sign ${i}`, Boolean(g.done)])), ...Object.fromEntries(Object.values(s.things).filter(isPower).map((t) => [`plan ${t.id}`, t.plan.at])), ...Object.fromEntries(Object.values(s.things).map((t) => [`notch ${t.id}`, t.notches ?? 0])), ...(s.store ? { store: s.store.n } : {}) });
/** The same as one person sees it, or the table without a name. */
export function counted(s, who) {
  const now = tallied(s);
  // Whoever moved a plan in secret sees their own step and not that somebody else had moved it before.
  for (const u of s.unseen ?? []) if (typeof u.was === 'number') now[u.key] = u.was + (u.own?.[who] ?? 0); else if (!u.by.includes(who)) now[u.key] = u.was;
  return now;
}
/** Everybody was alone, and what was counted in secret shows itself. */
export function unveil(s) {
  const now = tallied(s), out = [];
  for (const { key, was } of s.unseen ?? []) {
    const n = now[key], [what, id] = key.split(/ (.*)/);
    // A notch is a trace. It is seen from now on, and nobody is told where it comes from.
    if (n === undefined || n === was || what === 'notch') continue;
    if (what === 'sign') out.push({ op: 'aim', bad: !n, says: sayOp(s, { do: 'aim', sign: Number(id) + 1, by: n ? 1 : -1 }) });
    else if (what === 'plan') out.push({ op: 'step', id, bad: n > was, says: tr`Der Plan steht jetzt bei ${n} von ${PLAN}: ${s.things[id].name}.` });
    else out.push({ op: 'store', bad: n < was, says: tr`${s.store.name}: jetzt ${n}.` });
  }
  delete s.unseen;
  return out;
}
