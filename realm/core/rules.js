// The rulebook as far as a program can keep it. rules.md says the same in words.
// The LLM proposes what counts and what is at stake. Here it is checked, rolled and written down.

import { below, seedRng } from '../../shared/rng.js';
import { AIM, KINDS, NOTCHES, PLAN, STORE, alive, applyOps, asSeen, banner, countSigns, counted as counts, hold, holds, hurts, idFor, isPlace, isPower, line, listOf, readOps, readThing, sayOp, seenBy, signsOf } from './things.js';
import { addPlace, farther, isUnit, lead, neighbours, openRumours, ours, places, readRumour, rumoured, settleIn, stationOf, unitsAt, wayTo } from './map.js';
import { bandOf } from '../public/js/bands.js';
import { language, tr } from '../../shared/public/js/say.js';

export const RULES = 5;
export const ORDERS = 3, STAKE = 2, HOLD = 3; // a chapter is won in its third round at the earliest
const EASIEST = 3, HARDEST = 9, COUNTED = 3, MOST = 4, HABIT = 3;
const HELD = 4, GUARD = 2, GRASP = 6, SUREST = 9, MANY = 44, WHOLE = 600; // a truth is told in full
const clone = structuredClone;

/** A sentence for the player. Nothing has happened. */
export class No extends Error {}
const no = (text) => { throw new No(text); };

export const known = (t, who) => t.known || Boolean(who && t.knownBy?.includes(who));
export const things = (s) => Object.values(s.things);
export const powers = (s) => things(s).filter((t) => alive(t) && isPower(t));
/** What has to be paid for next, the oldest first. Nobody decides about the price of somebody else at the table. */
export const dueOf = (s, who = actor(s)) => things(s).filter((t) => alive(t) && t.known && t.notches >= NOTCHES && !(t.player && t.id !== who)).sort((a, b) => (a.due ?? 0) - (b.due ?? 0))[0] ?? null;
/** Who acts before everybody in this round. */
export const actor = (s) => { const here = s.players.filter((id) => alive(s.things[id])); return here[(s.round - 1) % here.length]; };
/** A power that has promised to let its plan rest, as long as the agreement holds. */
const calm = (s, id) => bonds(s, id).some((x) => x.still);
/** The same for the eyes of one of them, who may not know of the agreement. */
export const rests = (s, id, who) => bonds(s, id).some((x) => x.still && known(x, who));
/** Whether an agreement protects what a power is about to touch. */
const shielded = (s, id, at, whom) => bonds(s, id).some((x) => listOf(x.spares).some((y) => (y === 'wir' ? s.things[at].side === 'wir' || ours(s, at).length : y === at || y === whom)));
const strongest = (s) => powers(s).filter((p) => !calm(s, p.id)).sort((a, b) => b.plan.at - a.plan.at)[0];
/** What happens when a stake or a price would cost nothing: the world outside uses the time. */
const worse = (s, who) => { const p = strongest(s); return p ? { do: 'step', id: p.id, by: 1 } : { do: 'crack', id: who }; };

/** Begins a game in a world that was made. people: the ids of those who are played, the first one of the world if none is named. */
export function begin(world, { people = [], seed }) {
  const s = { rules: RULES, title: world.title, about: world.about, stakes: world.stakes ?? '', tone: world.tone ?? '', ...Object.fromEntries(['root', 'voice', 'names', 'sound', 'air', 'form'].filter((k) => world[k]).map((k) => [k, world[k]])), signs: world.signs, chapter: 1, round: 1, phase: 'aim', things: clone(world.things), players: people.length ? [...people] : [world.you], aim: { text: '' }, scene: null, orders: [], open: null, store: clone(world.store), deeds: [], told: [], claimed: [], aside: {}, chapters: [], rng: seedRng(seed) };
  if (!world.map) no(tr`Diese Welt hat noch keine Karte.`);
  for (const id of s.players) { if (s.things[id]?.kind !== 'mensch' || !alive(s.things[id])) no(tr`Diese Person gibt es hier nicht.`); Object.assign(s.things[id], { player: true, side: 'wir', known: true }); delete s.things[id].of; }
  plot(s);
  return s;
}

/** What of a world sounds, names and tells everything in it. A world from before has none of it. */
const SOUNDS = ['glass', 'wood', 'metal', 'stone', 'string', 'skin', 'breath', 'current'], AIRS = ['wind', 'water', 'rain', 'fire', 'wood', 'hum', 'cave', 'insects', 'crowd'];
function handOf(raw) {
  const h = raw?.hand && typeof raw.hand === 'object' ? raw.hand : {}, air = [...new Set(listOf(h.air).filter((x) => AIRS.includes(x)))].slice(0, 2);
  return Object.fromEntries(Object.entries({ root: line(raw?.root, 240), voice: line(h.voice, 400), names: line(h.names, 240), sound: SOUNDS.includes(h.sound) ? h.sound : '', air: air.length ? air : '' }).filter(([, v]) => v));
}
/** How many people, powers and laws a world begins with. The die decides, because an LLM always takes the same number. */
/** worn: techniques of the last worlds, which are not drawn again. */
export function shapeOf(seed, worn = []) { const rng = seedRng(seed), of = (from, to) => from + below(rng, to - from + 1); const one = (list) => list[of(0, list.length - 1)]; return { people: of(4, 9), powers: of(2, 3), laws: of(1, 5), manner: one(MANNERS), media: ((left) => [one(left), one(left)])(MEDIA.filter((m) => !worn.includes(m))) }; }
// Ways of telling, in the words of the prompts. Left alone, an LLM tells every world briefly and drily.
const MANNERS = ['abschweifend, in langen Sätzen mit Einschüben', 'feierlich und in Wiederholungen, wie laut vorgetragen', 'klatschsüchtig, nah am Ohr, voller Vermutungen', 'zornig und parteiisch', 'zärtlich und genau, wie an ein Kind', 'prahlerisch, mit Übertreibungen, die man durchschaut', 'gelehrt und umständlich, mit Begeisterung für Nebensachen', 'gehetzt, mitten im Geschehen, in der Gegenwart', 'als Brief an jemanden, der fort ist', 'im Wir einer Gruppe, die sich ins Wort fällt', 'karg, in kurzen Sätzen', 'fröhlich, auch wo es schlimm wird'];
const MEDIA = ['pencil', 'pen', 'woodcut', 'wash', 'charcoal', 'print', 'glow', 'plan'];

/** Reads a world the LLM has written, as far as everybody there knows it. problems says what is missing, in words for the LLM. */
export function readWorld(raw) {
  const problems = [], all = {};
  for (const r of listOf(raw?.things).slice(0, 34)) {
    const t = readThing(r, { from: { round: 0 } });
    if (!t) { problems.push(`things: „${line(r?.name, 60) || '?'}“ braucht name, text, force und price`); continue; }
    const id = typeof r.id === 'string' && /^[a-z][a-z0-9]{1,19}$/.test(r.id) && !Object.hasOwn(all, r.id) && !Object.hasOwn(Object.prototype, r.id) ? r.id : idFor(t.name, all);
    all[id] = { id, ...t };
  }
  const of = (kind) => Object.values(all).filter((t) => t.kind === kind);
  const world = { title: line(raw?.title, 60), about: line(raw?.about, 900), stakes: line(raw?.stakes, 400), tone: line(raw?.tone, 160), ...handOf(raw), you: typeof raw?.you === 'string' ? raw.you : '', aims: listOf(raw?.aims).map((x) => line(x, 160)).filter(Boolean).slice(0, 3), things: all, signs: { place: line(raw?.signs?.place, 60) || tr`der Ort`, stores: line(raw?.signs?.stores, 60) || tr`der Vorrat`, outsiders: line(raw?.signs?.outsiders, 60) || tr`die draußen` } };
  for (const k of ['title', 'about']) if (!world[k]) problems.push(`${k} fehlt`);
  if (!world.aims.length) problems.push('aims fehlt');
  if (of('mensch').length < 4) problems.push('things: es fehlen Menschen, mindestens vier mit kind mensch');
  if (Object.values(all).filter((t) => t.plan).length < 2) problems.push('things: mindestens zwei Mächte brauchen plan');
  if (all[world.you]?.kind !== 'mensch') world.you = of('mensch')[0]?.id ?? '';
  if (world.you) all[world.you].known = true;
  return { world, problems };
}

/** What has come to the world gets its place on the map. */
function arrive(s, id, at) {
  const t = s.things[id];
  if (t.kind === 'ort') { addPlace(s, t, t.at ?? at); delete t.at; } else { if (!isPlace(s.things[t.at])) t.at = at; settleIn(s); }
}
/** Carries out what was decided, on the leaf and on the map. */
function happen(s, ops, from, by, hidden) { const changes = applyOps(s, ops, from, by, hidden); for (const c of changes) if (c.op === 'new') arrive(s, c.id, from.at); restate(s); return changes; }
/** Whatever is written anew about an agreement, it goes on saying whether the plan rests and who is spared. */
function restate(s) { for (const t of things(s)) if (alive(t) && t.still !== undefined && isPower(s.things[t.with])) t.text = `${bare(s, t.text, s.things[t.with], t.spares)} ${clause(s, s.things[t.with], t.still, t.spares)}`; }
/** The first scene and the first of a new chapter show people together. Nothing was ordered yet, so whoever is named there stands there. */
function gather(s, text, at, all) {
  const said = (t) => { const name = t.name.replace(/^(?:der|die|das|the) /i, ''), first = t.kind === 'mensch' ? name.split(' ')[0] : name; return first.length > 2 && new RegExp(`(?<![\\p{L}])${first.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(?![\\p{L}])`, 'u').test(text); };
  const come = !isPlace(s.things[at]) || !s.things[at].known ? [] : things(s).filter((t) => alive(t) && isUnit(t) && !isPower(t) && t.known && t.at !== at && (all || t.side === 'wir' || t.kind === 'mensch') && (said(t) || (s.players.length === 1 && t.player)));
  for (const t of come) t.at = at;
  return come.map((t) => ({ op: 'move', id: t.id, bad: false, says: sayOp(s, { do: 'move', id: t.id, to: at }) }));
}

/** Puts under a world what nobody at the table knows yet. */
export function deepen(world, raw) {
  for (const r of listOf(raw?.things).slice(0, 9)) { const t = readThing(r, { known: false, from: { round: 0 }, ...(r?.kind === 'mensch' ? { kind: 'wissen' } : {}) }); if (t) { const id = idFor(t.name, world.things); world.things[id] = { id, ...t }; } }
  world.deep = true;
}

const WHERE = ['world', 'inside', 'outside'];
function readScene(s, raw) {
  const text = line(raw?.text, 1200);
  if (!text) return null;
  const near = [...new Set(listOf(raw.near))].filter((id) => typeof id === 'string' && alive(s.things[id]) && s.things[id].known).slice(0, 6);
  // Who speaks in a scene has come to its place. The players' own people stay where they were sent.
  if (isPlace(s.things[raw.at]) && s.things[raw.at].known) for (const id of listOf(raw.comes).slice(0, 2)) { const t = s.things[id]; if (t?.kind === 'mensch' && alive(t) && t.known && !t.player && t.side !== 'wir') t.at = raw.at; }
  return { text, title: line(raw.title, 60), near, where: WHERE.includes(raw.where) || ['mensch', 'ort'].includes(s.things[raw.where]?.kind) ? raw.where : 'inside' };
}

export function setAim(s, words) {
  const text = line(words, 300);
  if (!text) no(tr`Was willst du erreichen? Ein Satz genügt.`);
  const before = s.aim.text;
  s.aim = { text };
  if (s.phase === 'aim') s.phase = 'open'; else s.began = s.round;
  return { before };
}
/** Whether the signs can still be changed: before anybody has acted, and afterwards only those that have become impossible. */
export const loose = (s) => signsOf(s).some((g) => g.lost) || !(signsOf(s).some((g) => g.done) || s.deeds.some((d) => d.chapter === s.chapter && d.aim === s.aim.text));
/** Reads the signs of an aim and what lies hidden behind it. reached: how many of them are there already. problems is in words for the LLM. */
const SAYS = { hold: (n) => `nur, dass „${n}“ euch gehört,`, with: (n) => `nur, dass „${n}“ auf eurer Seite steht,`, know: (n) => `nur, dass ihr „${n}“ wisst,`, gone: (n) => `nur, dass es „${n}“ nicht mehr gibt,` };
const NUMBERS = { de: 'zehn|elf|zwölf|(?:drei|vier|fünf|sech|sieb|acht|neun)zehn|(?:\\p{L}+und)?(?:zwan|vier|fünf|sech|sieb|acht|neun)zig|(?:\\p{L}+und)?dreißig|\\p{L}*hundert|\\p{L}*tausend', en: 'ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty|hundred|thousand' };
/** Whether a sentence wants more of the store than it can hold: a number, perhaps its measure, and then the store as a whole word. */
function asksTooMuch(text, name) {
  const word = name.toLowerCase().replace(/^(?:der|die|das|the|le|la|les) /, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), many = NUMBERS[language().tag];
  return new RegExp(`(?<![\\p{L}\\d])(?:[1-9]\\d+${many ? `|${many}` : ''})(?: \\p{L}+)?(?: of)?(?: das| der| die| the)? ${word}(?:e|en|er|n|s)?(?!\\p{L})|(?<!\\p{L})${word}: ?[1-9]\\d`, 'iu').test(text);
}
/** The sentence is held against what is counted in German and English. In another language the LLM is trusted. */
function says(s, { text, when }) {
  const { tag } = language(), english = tag === 'en';
  if (tag !== 'de' && !english) return true;
  const t = text.toLowerCase(), named = s.things[when.id].name.toLowerCase().split(/[^\p{L}]+/u).some((w) => w.length > 3 && t.includes(w.slice(0, Math.max(4, w.length - 2))));
  if (english) return { hold: named && /\b(yours?|you hold|belongs to you|own)\b/.test(t) && !/ and |,/.test(t), with: named && /side|with you|join/.test(t), know: /know|learn/.test(t), gone: named }[when.do];
  return { hold: named && /gehör|euer|eure|euch|habt|haltet/.test(t) && !/ und |,/.test(t), with: named && /seite|zu euch|mit euch|schließ/.test(t), know: /wiss|wisst|weiß|kenn/.test(t), gone: named }[when.do];
}
/** What a sentence like „Das Zollhaus gehört euch.“ counts. */
function plain(s, text) {
  const t = text.toLowerCase().replace(/[.!]$/, '');
  for (const x of things(s)) {
    if (!x.known || !alive(x) || !t.startsWith(`${x.name.toLowerCase()} `)) continue;
    const rest = t.slice(x.name.length + 1);
    if (isPlace(x) && /^(gehört euch|gehört dir|is yours|belongs to you)$/.test(rest)) return { do: 'hold', id: x.id };
    if (!isPlace(x) && /^(steht auf (eurer|deiner) seite|(stands|is) on your side)$/.test(rest)) return { do: 'with', id: x.id };
  }
  return undefined;
}
export function readSigns(game, raw, { reached = 0 } = {}) {
  // Only five whole signs take the place of what was there, together with the truths behind them.
  const s = clone(game);
  const problems = [], before = signsOf(s), some = before.some((g) => g.lost), names = {};
  // What was written for an earlier proposal and nobody has found makes room.
  const written = listOf(raw?.truths).map((r) => r?.id), kept = new Set(listOf(raw?.signs).map((r) => r?.when?.id).filter((id) => !written.includes(id)));
  if (!some) for (const t of things(s)) if (t.truth && !t.known && !t.knownBy && !kept.has(t.id)) delete s.things[t.id];
  for (const r of listOf(raw?.truths).slice(0, 2)) { const t = readThing({ ...r, kind: 'wissen', side: 'offen', plan: undefined }, { known: false, truth: true, from: { round: s.round } }); if (t) { const id = idFor(t.name, s.things); s.things[id] = { id, ...t, text: line(r.text, WHOLE) }; if (typeof r.id === 'string') names[r.id] = id; } }
  const signs = listOf(raw?.signs).slice(0, AIM).map((r, i) => {
    // A sentence that says exactly what the program can count is counted, also where the LLM forgot to say so.
    const w = r?.when ?? plain(s, line(r?.text, 110)), id = Object.hasOwn(names, w?.id) ? names[w.id] : w?.id, t = typeof id === 'string' && Object.hasOwn(s.things, id) ? s.things[id] : null;
    const fits = t && { hold: isPlace(t) && t.known, with: ['mensch', 'volk', 'macht'].includes(t.kind) && t.known && !t.player, know: !t.known, gone: alive(t) && !isPlace(t) && t.known }[w.do];
    const g = { text: line(r?.text, 110), ...(fits ? { when: { do: w.do, id } } : {}) };
    // What the program counts and what the sentence says have to be the same, or a player reaches one and waits for the other.
    if (g.when && !says(s, g)) { problems.push(`signs: „${g.text}“ sagt etwas anderes als sein when, das ${SAYS[w.do](s.things[id].name)} zählt`); delete g.when; }
    if (g.when && holds(s, g.when) && i >= reached && !(some && before[i].done)) { problems.push(`signs: „${g.text}“ ist schon wahr`); }
    if (i < reached) Object.assign(g, { done: true }, g.when && !holds(s, g.when) ? { when: undefined } : {});
    return g;
  }).filter((g) => g.text);
  // The store holds nine at most, so a sign that asks for more could never come true.
  if (s.store) for (const g of signs) if (!g.done && asksTooMuch(g.text, s.store.name)) problems.push(`signs: „${g.text}“ verlangt mehr, als der Vorrat fassen kann, höchstens ${STORE}`);
  if (signs.length < AIM) problems.push(`signs: es müssen genau ${AIM} sein, jedes mit text`);
  if (signs.length === AIM) { s.aim.signs = some ? before.map((g, i) => (g.lost ? signs[i] : g)) : signs; countSigns(s); Object.assign(game, { things: s.things, aim: s.aim }); }
  return problems;
}

/** What counts for or against a deed, at most three on a side, each once. */
function counted(s, raw, who, taken, helping) {
  const out = [];
  for (const r of listOf(raw)) {
    const t = typeof r?.id === 'string' && Object.hasOwn(s.things, r.id) ? s.things[r.id] : null;
    if (!alive(t) || taken.has(t.id)) continue;
    const seen = known(t, who);
    if (isPlace(t) && (!seen || t.waste)) continue;
    if (helping && (!seen || t.notches >= NOTCHES || t.id === s.store.id)) continue;
    taken.add(t.id);
    const by = seenBy(t, who).cracks ? 1 : r.by >= 2 ? 2 : 1;
    // What the player does not know may stand in the way. It is not named, but it is said that there is something.
    out.push({ id: t.id, by, why: seen ? line(r.why, 140) : '', ...(seen ? {} : { unseen: true }) });
  }
  return out.sort((a, b) => b.by - a.by).slice(0, COUNTED);
}

/** The deeds of this chapter that were of the same kind. */
const alike = (s, way) => s.deeds.filter((d) => d.way === way && !d.secret && d.chapter === s.chapter && !d.ruled);

/** Whom the players can send, and who of them is not one of the others at the table. */
export const canSend = (s, t, who) => isUnit(t) && t.side === 'wir' && known(t, who) && (!t.player || t.id === who);
/** The number to reach. The way there and what is staked count beside the leaf. */
const weigh = (v) => { v.sum = Math.min(MOST, Math.max(-MOST, v.helps.reduce((n, h) => n + h.by, 0) - v.against.reduce((n, h) => n + h.by, 0))); v.need = Math.min(10, Math.max(2, v.target + v.far - v.sum - v.stake + (v.guard ?? 0))); return v; };

/** Whether a deed becomes a rule. One deed in a chapter can shake everybody at once. After that only habit makes rules. */
function ruleFrom(s, way, shakes) {
  // The telling words one rule, so a second one in the same round would be lost.
  if (s.deeds.some((d) => d.rule && d.round === s.round && d.chapter === s.chapter)) return '';
  if (shakes && !s.deeds.some((d) => d.rule === 'shakes' && d.chapter === s.chapter)) return 'shakes';
  return way && alike(s, way).length >= HABIT - 1 ? 'habit' : '';
}

/** Whom of the other players an order is meant to hurt. */
export const victim = (s, v) => (v.guard === undefined ? v.gain.ops.find((o) => o.do === 'crack' && o.id !== v.who && s.things[o.id].player && alive(s.things[o.id]))?.id ?? '' : '');
/** Players can hurt each other and cannot kill each other. */
const spared = (s, op, who) => ['crack', 'end'].includes(op.do) && s.things[op.id].player && op.id !== who;
const SMALL = new Set('eine einen einem einer eines nicht sich dass wenn damit dann oder aber auch noch nach über unter durch ohne heimlich niemand jemand etwas alle that this with from into them they their when then than have will under over nobody somebody someone something secretly night nacht'.split(' '));
/** What the program says of every agreement. */
const clause = (s, partner, rests, spares) => [sparing(s, spares), rests ? tr`Solange die Abmachung gilt, ruht der Plan: ${partner.name}.` : tr`Die Abmachung hält den Plan nicht auf: ${partner.name}.`].filter(Boolean).join(' ');
/** Whether something is done to a power or to what belongs to it. */
const harms = (s, op, id) => (op?.do === 'take' ? op.by !== id && banner(s.things[op.id] ?? {}) === id : ['crack', 'end', 'turn', 'step'].includes(op?.do) && !(op.do === 'step' && op.by > 0) && (op.id === id || (s.things[op.id] && banner(s.things[op.id]) === id)));
/** Where a power goes that has promised to leave a place alone: to the nearest of its own or of nobody. */
const away = (s, p, spares) => places(s).filter((x) => x.known && !x.waste && x.side !== 'wir' && !spares.includes(x.id)).map((x) => ({ id: x.id, n: (wayTo(s, p.at, x.id)?.length ?? 99) - (banner(x) === p.id ? .5 : 0) })).sort((a, b) => a.n - b.n)[0]?.id;
/** An agreement without what the program has added about the plan. */
const sparing = (s, ids) => (listOf(ids).length ? tr`Verschont bleibt: ${ids.map((x) => (x === 'wir' ? tr`alles, was euch gehört` : s.things[x].name)).join(', ')}.` : '');
const bare = (s, text, { name }, ids) => [sparing(s, ids), tr`Solange die Abmachung gilt, ruht der Plan: ${name}.`, tr`Die Abmachung hält den Plan nicht auf: ${name}.`].reduce((t, x) => t.replace(x, ''), text).trim();
/** Whether a power has promised, as far as somebody knows, to leave a place or one of the people there alone. */
export const leavesAlone = (s, id, at, who, whom) => bonds(s, id).some((x) => known(x, who) && listOf(x.spares).some((y) => (y === 'wir' ? s.things[at]?.side === 'wir' : y === at) || (whom && (y === whom || y === 'wir'))));
/** Turns a proposal into a judgement the player can see before anything is rolled. unit: who does it. to: where. */
/** What others find must not name what was changed, or it would be no secret. */
function discreet(s, text, ops, told) {
  const t = text.toLowerCase(), names = [...ops.map((op) => op.thing?.name ?? s.things[op.id]?.name ?? ''), told];
  return names.some((n) => n.toLowerCase().split(/[^\p{L}]+/u).some((w) => w.length > 3 && !SMALL.has(w) && t.includes(w.slice(0, Math.max(4, w.length - 2))))) ? '' : text;
}
export function judge(s, raw, { said, who = actor(s), secret = false, unit = who, to, stake = 0 }) {
  if (!canSend(s, s.things[unit], who)) no(tr`Diese Person nimmt von dir keinen Befehl an.`);
  const goal = isPlace(s.things[to]) && (s.things[to].known || (rumoured(s.things[to]) && !secret)) ? to : s.things[unit].at, unknown = !s.things[goal].known;
  const taken = new Set(), breaks = [];
  for (const id of listOf(raw.breaks)) { const t = Object.hasOwn(s.things, id) ? s.things[id] : null; if (alive(t) && t.binds && known(t, who) && !taken.has(id) && breaks.length < 2) { taken.add(id); breaks.push(id); } }
  // Whoever attacks a power breaks what was agreed with it, whether the LLM thought of it or not.
  for (const t of things(s)) if (alive(t) && t.with && t.with !== raw.pact && known(t, who) && !taken.has(t.id) && breaks.length < 2 && listOf(raw.gain?.ops).some((op) => harms(s, op, t.with))) { taken.add(t.id); breaks.push(t.id); }
  // Whoever is attacked is asked, so an attack on another player is never certain.
  const wounds = [...listOf(raw.gain?.ops), ...listOf(raw.loss?.ops)].some((op) => ['crack', 'end'].includes(op?.do) && op.id !== who && s.things[op.id]?.player);
  const certain = raw.certain === true && !unknown && !wounds;
  const against = [...breaks.map((id) => ({ id, by: 2, why: tr`du handelst gegen diese Regel, und sie ${s.things[id].cracks ? tr`zerbricht daran` : tr`bekommt einen Riss`}`, breaks: true })), ...listOf(raw.snared).filter((id) => Object.hasOwn(s.things, id) && alive(s.things[id])).map((id) => ({ id, by: 2, why: '', unseen: true })), ...counted(s, raw.hurts, who, taken, false)].filter((a, i, all) => i === all.findIndex((x) => x.id === a.id)).slice(0, COUNTED);
  const helps = certain ? [] : counted(s, raw.helps, who, taken, true);
  // What somebody else has changed in secret helps less than it seems. It is said that there is something, and not what.
  for (const h of helps) if (s.things[h.id].veil && !(secret && s.things[h.id].veil.by.includes(who)) && against.length < COUNTED && !against.some((a) => a.id === h.id)) against.push({ id: h.id, by: Math.min(2, h.by), why: '', unseen: true });
  const target = Math.min(HARDEST, Math.max(EASIEST, Math.round(Number(raw.target)) || 6));
  // What the player does not know can be found, but nothing else is said to happen to it.
  const fair = (ops) => readOps(s, ops, { most: 3 + ops.some((op) => op?.do === 'aim') }).filter((op) => !op.id || op.do === 'learn' || known(s.things[op.id], who) || (op.id === goal && op.do === 'take')).map((op) => { if (secret) delete op.as; return op; }); // How it happened would tell who it was.
  // A power that has not begun cannot be thrown back, and nobody can promise what lies behind a rumour.
  // Which sign an order brings is asked for by itself, because it was often forgotten among the consequences.
  const sign = signsOf(s)[raw.sign - 1], brings = sign && !sign.done && !sign.when && !listOf(raw.gain?.ops).some((op) => op?.do === 'aim') ? [{ do: 'aim', sign: raw.sign, by: 1 }] : [];
  // What is agreed with a power has to stand on the leaf, or the power would not know of it in the next round.
  const partner = isPower(s.things[raw.pact]) && alive(s.things[raw.pact]) && known(s.things[raw.pact], who) && s.things[raw.pact].side !== 'wir' ? s.things[raw.pact] : null, wants = listOf(raw.gain?.ops);
  // It takes none of the places of the other consequences. A second one with the same power is written into the first, except when that one is a secret of somebody.
  const promise = line(raw.gain?.text, 240) || line(raw.understood, 240), before = partner && bonds(s, partner.id).find((x) => known(x, who) && Boolean(x.known) !== secret), both = before && `${bare(s, before.text, partner, before.spares)} ${promise}`;
  const bond = !partner || readOps(s, wants.filter((op) => op?.do === 'new')).length || (before && wants.some((op) => op?.do === 'change' && op.id === before.id)) ? []
    : before ? readOps(s, [{ do: 'change', id: before.id, text: both.length <= 260 ? both : promise }])
    : [{ do: 'new', thing: { ...readThing({ kind: 'gesetz', name: tr`Abmachung mit: ${partner.name}`, text: promise, force: tr`Beide Seiten halten sich daran.`, price: tr`Verlangt, dass ihr euren Teil haltet.`, side: 'wir', binds: true }), known: true } }];
  const gain = [...fair([...brings, ...wants]), ...bond].filter((op) => (op.do !== 'step' || op.by > 0 || s.things[op.id].plan.at > 0) && !(unknown && op.do === 'new')), feared = fair(listOf(raw.loss?.ops)).filter((op) => !(spared(s, op, who) && s.things[op.id].cracks) && !(op.do === 'store' && op.by < 0 && s.store.n <= 0));
  // Whether the plan rests is said before the roll and stands on the leaf in the same words, because peace sounds like more than was agreed.
  const rests = Boolean(partner) && (raw.rests === true || Boolean(before?.still)), spares = !partner ? [] : [...new Set([...listOf(before?.spares), ...[raw.spares ?? []].flat().filter((x) => x === 'wir' || (Object.hasOwn(s.things, x) && (isPlace(s.things[x]) || isUnit(s.things[x])) && alive(s.things[x]) && known(s.things[x], who) && banner(s.things[x]) !== partner.id))])].slice(0, 12), rest = partner ? clause(s, partner, rests, spares) : '';
  // It does not stay where it has promised to leave people alone. A secret agreement shows nothing.
  const stands = partner && !secret && (rests || spares.length) && isPlace(s.things[partner.at]) && (spares.includes(partner.at) || (s.things[partner.at].side === 'wir' && (rests || spares.includes('wir')))) ? away(s, partner, spares) : null;
  if (stands) gain.push({ do: 'move', id: partner.id, to: stands });
  const deal = partner && (gain.find((op) => op.do === 'new' && op.thing.kind === 'gesetz') ?? gain.find((op) => op.do === 'new') ?? gain.find((op) => op.do === 'change' && op.id === before?.id));
  if (deal) { const to = deal.do === 'new' ? deal.thing : deal.to; to.text = `${bare(s, to.text ?? before.text, partner, before?.spares)} ${rest}`; }
  // On a near miss both come true, so a loss cannot undo what is won.
  const loss = feared.filter((op) => !['take', 'turn'].includes(op.do) || !gain.some((x) => x.do === op.do && x.id === op.id));
  const hit = gain.find((op) => spared(s, op, who));
  if (hit && s.things[hit.id].cracks) no(tr`${s.things[hit.id].name} ist schon verwundet. Ihr könnt einander verletzen, aber nicht töten.`);
  if (gain.some((op) => spared(s, op, who) && op.id !== hit.id)) no(tr`Ein Befehl kann nur einen von euch angreifen.`);
  const mild = (g, ops) => { const killed = ops.some((op) => op.do === 'end' && spared(s, op, who)), kept = ops.map((op) => (op.do === 'end' && spared(s, op, who) ? { do: 'crack', id: op.id } : op)).filter((op, i, all) => !spared(s, op, who) || all.findIndex((x) => x.do === 'crack' && x.id === op.id) === i); return { text: killed ? kept.map((op) => sayOp(s, op, true)).join(' ') : line(g?.text, 340), ops: kept }; };
  // Nobody helps against themselves.
  if (hit) for (let i = helps.length; i--;) if (helps[i].id === hit.id) helps.splice(i, 1);
  // A stake without a loss would be no stake.
  if (!loss.some((op) => hurts(s, op))) loss.push(worse(s, unit));
  // A deed can settle a price that is asked for. Then success pays it, and failure leaves it unpaid.
  const settles = Boolean(s.demand) && !secret && raw.settles === true;
  const way = line(raw.way, 40).toLowerCase(), shakes = raw.shakes === true;
  const rule = secret ? '' : ruleFrom(s, way, shakes);
  return weigh({
    unit, to: goal, far: farther(s, s.things[unit].at, goal), stake: Math.min(STAKE, Math.max(0, stake)), ...(unknown ? { explores: true } : {}), ...(shakes ? { shakes } : {}),
    said: line(said, 600), who, understood: line(raw.understood, 420), short: line(raw.short, 60) || line(raw.understood, 60), way, certain, target, why: line(raw.why, 200), helps: certain ? [] : helps, against: certain ? against.filter((a) => a.breaks) : against, breaks,
    gain: mild(raw.gain, gain), loss: mild(loss.length < feared.length ? { text: loss.map((op) => sayOp(asSeen(s), op, true)).join(' ') } : raw.loss, loss), whole: [...new Set([...gain, ...loss].filter((op) => op.do === 'crack').map((op) => op.id).concat(breaks))].filter((id) => !s.things[id].cracks), ...(rule ? { rule } : {}), ...(settles ? { settles } : {}), ...(partner ? { pact: partner.id, rests, rest, ...(spares.length ? { spares } : {}) } : {}), times: secret || !way ? 1 : alike(s, way).length + 1, ...(secret ? { secret: true, trace: discreet(s, line(raw.trace, 240), [...gain, ...loss], `${said} ${raw.understood ?? ''}`) || [tr`Am Morgen liegt etwas anders, als es am Abend lag.`, tr`Jemand war in dieser Nacht lange wach.`, tr`Schritte waren zu hören, und niemand will es gewesen sein.`][s.deeds.length % 3] } : {}), ...(hit ? { felt: line(raw.felt, 240) || tr`Jemand will dir etwas tun. Du merkst es im letzten Augenblick.` } : {}),
  });
}

/** As much of a stake as makes the order easier. At the easiest and far beyond the hardest it would be given away for nothing. */
const worth = (v, n) => { const need = (k) => weigh({ ...v, stake: k }).need; while (n > 0 && need(n) === need(n - 1)) n--; return n; };
/** What an order needs of what is scarce: what is staked on it and what it promises to give. */
const needs = (v) => v.stake + gives(v);
export const gives = (v) => [...v.gain.ops, ...(v.certain ? v.loss.ops : [])].reduce((n, op) => n + (op.do === 'store' && op.by < 0 && op.by > -STORE ? -op.by : 0), 0);
/** Writes an order down. A new one for the same person takes the place of the old. */
export function order(s, list, v, most = ORDERS) {
  const at = list.findIndex((o) => o.unit === v.unit);
  if (at < 0 && list.length >= most) no(most > 1 ? tr`Drei Befehle sind schon gegeben. Streich einen, dann ist Platz.` : tr`Du tust heute Nacht schon etwas anderes. Streich es, dann ist Platz.`);
  // Whoever is alone does not learn from a refusal what somebody before them took.
  const there = v.secret ? counts(s, v.who).store ?? s.store.n : s.store.n, left = there - list.reduce((n, o, i) => n + (i === at ? 0 : needs(o)), 0);
  if (gives(v) > Math.max(0, left)) no(tr`Dafür reicht der Vorrat nicht. ${s.store.name}: ${there}, und nach deinen anderen Befehlen bleibt ${Math.max(0, left)}.`);
  v.stake = v.certain ? 0 : worth(v, Math.min(v.stake, Math.max(0, left - gives(v))));
  weigh(v);
  if (at < 0) list.push(v); else list[at] = v;
  return v;
}
/** Stakes something of what is scarce on an order. */
export function stake(s, unit, n) {
  const v = s.orders.find((o) => o.unit === unit) ?? no(tr`Diesen Befehl gibt es nicht mehr.`);
  const free = s.store.n - s.orders.reduce((sum, o) => sum + (o === v ? gives(o) : needs(o)), 0);
  if (v.certain) no(tr`Das gelingt ohnehin.`);
  const given = Math.min(STAKE, Math.max(0, free), Math.max(0, Math.round(Number(n)) || 0));
  v.stake = worth(v, given);
  if (given && !v.stake) { weigh(v); no(tr`Das macht es nicht leichter. Du behältst es.`); }
  return weigh(v);
}

/** Rolls for a judgement. own: the number of a real die on the table. */
export function roll(s, order, own) {
  const doer = s.things[order.unit];
  // Earlier orders of this round may have changed who is there. What was promised holds as long as nobody is missing.
  if (!alive(doer)) return { deed: { ...order, round: s.round, chapter: s.chapter, band: 'entfallen', take: 'none', stake: 0, changes: [], text: tr`Dafür ist niemand mehr da: ${doer.name}.` } };
  if (doer.side !== 'wir') return { deed: { ...order, round: s.round, chapter: s.chapter, band: 'entfallen', take: 'none', stake: 0, changes: [], text: tr`Nicht mehr auf eurer Seite: ${doer.name}.` } };
  if (gives(order) > s.store.n) return { deed: { ...order, round: s.round, chapter: s.chapter, band: 'entfallen', take: 'none', stake: 0, changes: [], text: tr`Davon ist nicht mehr genug da: ${s.store.name}.` } };
  const verdict = weigh({ ...order, helps: order.helps.filter((h) => alive(s.things[h.id])), against: order.against.filter((h) => alive(s.things[h.id])), stake: Math.min(order.stake, s.store.n - gives(order)) });
  verdict.stake = verdict.certain ? 0 : worth(verdict, verdict.stake);
  s.store.n -= verdict.stake;
  // A first wound was announced. If an earlier order has dealt it already, this one does not turn it into the end.
  const first = (g) => ({ ...g, ops: g.ops.filter((op) => op.do !== 'crack' || !order.whole.includes(op.id) || !s.things[op.id].cracks) });
  if (order.whole) Object.assign(verdict, { gain: first(verdict.gain), loss: first(verdict.loss) });
  if (!verdict.secret) { delete verdict.rule; const rule = ruleFrom(s, verdict.way, verdict.shakes); if (rule) verdict.rule = rule; }
  if (verdict.certain) return settle(s, { ...verdict, band: 'sicher' }, 'both');
  const n = Number.isInteger(own) && own >= 1 && own <= 10 ? own : below(s.rng, 10) + 1;
  const v = { ...verdict, roll: n, band: bandOf(n, verdict.need) };
  // Between players a near miss is none, because whoever was attacked has got away.
  if (v.band === 'knapp') return v.guard === undefined ? { open: v } : settle(s, v, 'none');
  return settle(s, v, v.band === 'misslungen' || v.band === 'eins' ? 'loss' : 'gain');
}

/** Whoever goes to look finds out what is there, whatever happens on the way. */
function find(s, id) {
  const t = s.things[id];
  t.known = true;
  openRumours(s, id);
  return { op: 'found', id, right: t.heard?.right !== false, bad: false, says: tr`${t.heard?.right === false ? tr`Das Gerücht war falsch` : tr`Das Gerücht stimmt`}. Gefunden: ${t.name}. ${t.text}` };
}

/** What whoever is attacked does about it. guard: 0 to 2, by how much it becomes harder. */
export function parry(v, raw) { v.guard = Math.min(STAKE, Math.max(0, Math.round(Number(raw?.by)) || 0)); v.guarded = v.guard ? line(raw.why, 140) : ''; return weigh(v); }

/** The signs an outcome would bring or cost that the program counts by itself. */
export const signsAfter = (s, ops, by) => applyOps(clone(s), ops, { round: s.round, chapter: s.chapter, said: '' }, by).filter((c) => c.counted);
/** Carries out what was announced and nothing else. take: gain, loss, both or none. */
export function settle(s, v, take) {
  const from = { round: s.round, chapter: s.chapter, said: v.said, who: v.unit, at: v.to }, won = take === 'gain' || take === 'both';
  const by = v.secret ? v.who : undefined;
  let ops = [...(take === 'gain' || take === 'both' ? v.gain.ops : []), ...(take === 'loss' || take === 'both' ? v.loss.ops : [])];
  // A step on and a step back of the same thing are no news.
  if (take === 'both') ops = ops.filter((o) => o.do !== 'step' || !ops.some((x) => x.do === o.do && x.id === o.id && x.by === -o.by));
  // The order may be older than a wound, and one order wounds once.
  const struck = new Set();
  ops = ops.filter((o) => !spared(s, o, v.who) || (!s.things[o.id].cracks && !struck.has(o.id) && struck.add(o.id)));
  if (v.band === 'glanz') ops = ops.map((o) => (o.do === 'step' && o.by < 0 ? { ...o, by: Math.max(-2, o.by - 1) } : o));
  // Help is paid with a notch, also when it was in vain. Only a brilliant success is free.
  // A notch on the people of a power would tell with whom somebody has agreed in secret.
  const quiet = (id) => v.secret && v.pact && (id === v.pact || s.things[id].of === v.pact);
  if (v.band !== 'glanz') for (const h of v.helps) if (!quiet(h.id) && !ops.some((o) => o.do === 'settle' && o.id === h.id)) ops.push({ do: 'notch', id: h.id });
  for (const id of v.breaks) if (!v.whole?.includes(id) || !s.things[id].cracks) ops.push({ do: 'crack', id });
  // One order that announced a first wound does not deal two.
  ops = ops.filter((o, i) => o.do !== 'crack' || !v.whole?.includes(o.id) || i === ops.findIndex((x) => x.do === 'crack' && x.id === o.id));
  const p = strongest(s), seen = Boolean(v.secret) && take === 'loss' && v.band !== 'sicher';
  if (p && v.band === 'eins') ops.push({ do: 'step', id: p.id, by: 1 });
  if (v.settles && s.demand && take !== 'loss' && take !== 'none') { ops.push({ do: 'settle', id: s.demand.id }); s.demand = null; }
  const unseen = v.against.filter((a) => a.unseen).map((a) => ({ do: 'learn', id: a.id }));
  const start = s.things[v.unit].at, found = v.explores ? find(s, v.to) : null;
  const changes = [...(found ? [found] : []), ...happen(s, [...ops, ...unseen], from, by, !seen)];
  // A power that has agreed rests in this round, because it had decided before, and from then on it is told what was agreed.
  if (won && v.pact && alive(s.things[v.pact])) {
    const was = s.rests?.round === s.round ? s.rests : { ids: [], open: [] }, made = changes.filter((c) => c.op === 'new').map((c) => s.things[c.id]);
    s.rests = { round: s.round, ids: [...was.ids, v.pact], open: v.secret ? was.open : [...listOf(was.open), v.pact] };
    const bond = made.find((t) => t.kind === 'gesetz') ?? made[0];
    if (bond) bond.with = v.pact;
    const held = bond ?? v.gain.ops.filter((op) => op.do === 'change').map((op) => s.things[op.id]).find((t) => t?.with === v.pact);
    if (held) held.still = Boolean(v.rests);
    if (held && v.spares) held.spares = v.spares;
  }
  // Whoever succeeds stands there afterwards. What is done in secret shows no way.
  if (won && !v.secret && alive(s.things[v.unit]) && s.things[v.unit].at === start) s.things[v.unit].at = v.to;
  const deed = { round: s.round, chapter: s.chapter, aim: s.aim.text, unit: v.unit, start, to: v.to, ...(v.stake ? { stake: v.stake } : {}), ...(found ? { found: v.to, right: found.right } : {}), who: v.who, said: v.said, understood: v.understood, short: v.short, way: v.way, roll: v.roll, need: v.need, band: v.band, take, changes, text: [take === 'gain' || take === 'both' ? v.gain.text : '', take === 'loss' ? v.loss.text : ''].filter(Boolean).join(' ') || tr`Gewinn und Verlust bleiben aus.`, ...(v.rule && take !== 'none' ? { rule: v.rule } : {}), ...(v.secret ? { secret: true, trace: v.trace, seen } : {}), ...(v.felt ? { felt: v.felt } : {}) };
  s.deeds.push(deed);
  return { deed };
}

/** What somebody says about the world becomes true, with a price and its first notch. Once in a round for each. */
export function claim(s, raw, { said, who = actor(s) }) {
  if (s.claimed.includes(who)) no(tr`In dieser Runde hast du schon etwas erfunden. In der nächsten geht es wieder.`);
  const t = readThing(raw, { notches: NOTCHES - 1, known: true, from: { round: s.round, chapter: s.chapter, said: line(said, 600), who, claimed: true } });
  if (!t) no(tr`Das ließ sich nicht aufschreiben. Sag es noch einmal, vielleicht mit seinem Preis.`);
  if (t.plan) { delete t.plan; t.side = 'offen'; }
  const id = idFor(t.name, s.things);
  s.things[id] = { id, ...t };
  arrive(s, id, s.things[who].at);
  s.claimed.push(who);
  return s.things[id];
}

/** Something hidden comes to the leaf because somebody asked or looked in the right place. */
export function learn(s, ids, { said, who = actor(s), alone = false }) {
  // What somebody has changed in secret stands on the leaf already, only with its old words.
  const ops = [...new Set(listOf(ids).slice(0, 2))].filter((id) => typeof id === 'string' && Object.hasOwn(s.things, id) && alive(s.things[id]) && (!known(s.things[id], who) || (s.things[id].veil && !s.things[id].veil.by.includes(who)))).map((id) => ({ do: 'learn', id }));
  return applyOps(s, ops, { round: s.round, chapter: s.chapter, said: line(said, 600), who }, alone ? who : undefined);
}

/** What happens to something whose price stays unpaid. Another player is not killed by it. */
export const unpaid = (s, id) => (spared(s, { do: 'crack', id }, actor(s)) && s.things[id].cracks ? worse(s, actor(s) ?? s.players[0]) : { do: 'crack', id });
/** What can count as a price: it hurts, goes to somebody else, or something of the players or a rule is no longer what it was. */
const priceIn = (s, id, raw) => { const cost = readOps(s, raw, { most: 2, fresh: 1 }).filter((op) => op.id !== id && !['learn', 'settle', 'heal'].includes(op.do) && !(s.things[op.id]?.player && op.id !== actor(s))); return cost.some((op) => hurts(s, op) || (op.do === 'change' && (s.things[op.id].side === 'wir' || s.things[op.id].binds)) || (op.do === 'new' && (op.thing.side !== 'wir' || op.thing.binds)) || (op.do === 'turn' && op.side !== 'wir')) ? cost : null; };
/** The price of something that has helped as often as it does for nothing. It never kills a player in passing, only when their life itself is asked for. */
export function readDemand(s, raw, id) {
  const due = dueOf(s) && id && s.things[id]?.notches >= NOTCHES && alive(s.things[id]) ? s.things[id] : dueOf(s);
  if (!due) return null;
  const t = seenBy(due), eyes = asSeen(s), asked = priceIn(s, t.id, raw?.cost)?.filter((op) => !op.id || (known(s.things[op.id]) && !(op.do === 'crack' && s.things[op.id].player && s.things[op.id].cracks))).filter((op) => op.do !== 'store' || op.by > 0 || s.store.n > 0).map((op) => (op.do === 'store' && op.by < 0 ? { ...op, by: Math.max(op.by, -s.store.n) } : op)).filter((op, i, all) => all.length < 2 || !all.some((x) => ['crack', 'end'].includes(x.do)) || i === all.findIndex((x) => ['crack', 'end'].includes(x.do))), safe = asked?.length ? asked : [worse(s, actor(s) ?? s.players[0])];
  // A price that is the same as not paying would be no choice.
  const same = unpaid(s, t.id), cost = safe.length === 1 && safe[0].do === same.do && safe[0].id === same.id && s.store?.n > 0 ? [{ do: 'store', by: -1 }] : safe;
  return { id: t.id, text: line(raw?.text, 400) || t.price, cost, says: cost.map((op) => sayOp(eyes, op, true)) };
}
/** A price that names a sign is asked for anew when the signs are others. */
export function reprice(s) { if (s.demand?.cost.some((op) => op.do === 'aim')) s.demand = readDemand(s, { text: s.demand.text }, s.demand.id); }
/** instead: what was offered in place of the price. If it costs nothing that the rules know, nothing is paid and the price stays open. */
export function answerDemand(s, pays, said, instead) {
  const d = s.demand;
  if (!d) no(tr`Gerade ist kein Preis fällig.`);
  const from = { round: s.round, chapter: s.chapter, said: line(said, 600), who: actor(s) }, cost = instead === undefined ? d.cost : priceIn(s, d.id, instead);
  // What is not there pays nothing.
  if (pays && (!cost || (instead !== undefined && cost.some((op) => op.do === 'store' && op.by < 0 && op.by > -STORE && -op.by > s.store.n)))) return null;
  s.demand = null;
  if (!alive(s.things[d.id])) return [];
  const changes = happen(s, pays ? [...cost, { do: 'settle', id: d.id }] : [unpaid(s, d.id)], { ...from, at: s.things[from.who]?.at });
  s.things[d.id].notches = 0;
  // The orders that are given already can count only on what is left.
  let left = s.store.n;
  for (const o of s.orders) { o.stake = Math.min(o.stake, Math.max(0, left - gives(o))); left -= needs(o); weigh(o); }
  return changes;
}

/** What the powers do in a round is decided before the players act. */
export function plot(s) { s.plot = { round: s.round, moves: {} }; }
/** What stands in the way of a power at a place: 0 for nothing. */
export const guard = (s, id) => { const n = ours(s, id).length; return n || s.things[id].side === 'wir' ? Math.min(SUREST, HELD + GUARD * n) : 0; };
/** The same once an order has brought somebody there. */
export const guardWith = (s, v) => Math.min(SUREST, HELD + GUARD * (ours(s, v.to).filter((t) => t.id !== v.unit).length + 1));
/** What a power can reach from where it stands and from what it holds. */
export const reach = (s, id) => { const near = neighbours(s), from = [...places(s).filter((p) => banner(p) === id).map((p) => p.id), ...Object.values(s.things).filter((t) => isUnit(t) && banner(t) === id).map((t) => t.at)]; return [...new Set([...from, ...from.flatMap((x) => near[x] ?? [])])].filter((x) => s.things[x]?.known && !s.things[x].waste); };

/** What was agreed with a power and still holds. */
const bonds = (s, id) => things(s).filter((x) => alive(x) && x.with === id);
/** Reads what a power wants to do. Without anything else that it can do it takes the next step of its plan. */
export function readPlot(s, id, raw) {
  const p = s.things[id], can = reach(s, id), own = (x) => isUnit(s.things[x]) && banner(s.things[x]) === id, who = own(raw?.who) ? raw.who : id, text = line(raw?.text, 240), named = things(s).filter((t) => own(t.id) && t.id !== who && text.includes(t.name)).map((t) => t.id);
  const move = { who, text, ...(named.length ? { named } : {}), ...(line(raw?.as, 80) ? { as: line(raw.as, 80).replace(/[.!]$/, '') } : {}), ...(raw?.breaks === true && bonds(s, id).length ? { breaks: true } : {}) };
  const t = Object.hasOwn(s.things, raw?.to) ? s.things[raw.to] : null;
  if (raw?.do === 'take' && isPlace(t) && can.includes(t.id) && banner(t) !== id) return { ...move, do: 'take', to: t.id };
  if (raw?.do === 'strike' && isUnit(t) && t.known && t.side === 'wir' && can.includes(t.at)) return { ...move, do: 'strike', to: t.at, whom: t.id };
  if (raw?.do === 'move' && isPlace(t) && can.includes(t.id)) return { ...move, do: 'move', to: t.id };
  // Only an agreement lets a power hold still.
  // What was agreed in secret is kept without a word, or everybody would know of it.
  if ((raw?.do === 'wait' && bonds(s, id).length) || (calm(s, id) && !(raw?.do === 'step' && move.breaks))) { const open = bonds(s, id).some((x) => x.known); return { ...move, who: id, named: undefined, do: 'wait', ...(open ? { rests: true } : {}), text: open ? (raw?.do === 'wait' && move.text) || tr`Die Abmachung hält: ${p.name}.` : '', to: p.at }; }
  const to = stationOf(s, p, p.plan.at), other = Boolean(raw?.do) && raw.do !== 'step';
  // What was said about something else does not fit the step.
  return { ...move, ...(other ? { text: '', named: undefined, who: id, breaks: undefined } : {}), do: to ? 'step' : 'wait', to: to ?? s.things[id].at };
}

/** After the orders the powers do what they had decided before. Returns what became of it. */
export function powersMove(s, seen = () => {}) {
  const all = powers(s).sort((a, b) => b.plan.at - a.plan.at), out = [], struck = new Set();
  for (const p of all) {
    if (s.rests?.round === s.round && s.rests.ids.includes(p.id)) { const still = { id: p.id, name: p.name, plan: p.plan.text, who: p.id, do: 'wait', ...(listOf(s.rests.open).includes(p.id) ? { rests: true } : {}), start: p.at, to: p.at, text: listOf(s.rests.open).includes(p.id) ? tr`Ihr habt euch geeinigt. Kein Zug in dieser Runde: ${p.name}.` : '', won: true, changes: [], at: p.plan.at }; out.push(still); seen(still); continue; }
    const m = s.plot.moves[p.id] ?? readPlot(s, p.id, bonds(s, p.id).length ? { do: 'wait' } : {});
    // The orders came first. Whoever is dead or has changed sides since does nothing for this power, and it takes the step of its plan itself.
    if (![m.who, ...listOf(m.named)].every((id) => alive(s.things[id]) && banner(s.things[id]) === p.id)) Object.assign(m, { who: p.id, text: '' }, m.do === 'step' ? {} : { do: 'wait' });
    // Several powers decide without knowing of each other. Nobody is hit twice before they could do something about it.
    if (m.do === 'strike' && struck.has(m.whom)) Object.assign(m, { do: calm(s, p.id) && !m.breaks ? 'wait' : 'step', who: p.id, text: '', whom: undefined });
    // An order can have thrown the plan back, and then its next station is another one.
    if (m.do === 'step') { const to = stationOf(s, p, p.plan.at) ?? m.to; if (to !== m.to) Object.assign(m, { to, text: '' }); }
    // It may have decided before somebody it has promised to spare came there. Whoever breaks a word says so.
    if (!m.breaks && ['step', 'take', 'strike', 'move'].includes(m.do) && shielded(s, p.id, m.to, m.whom)) { const open = bonds(s, p.id).some((x) => x.known); Object.assign(m, { do: 'wait', who: p.id, named: undefined, whom: undefined, to: p.at, text: open ? tr`Die Abmachung hält: ${p.name}.` : '', ...(open ? { rests: true } : {}) }); }
    const from = { round: s.round, chapter: s.chapter, said: '', who: p.id, at: m.to };
    if (!isPlace(s.things[m.to]) || (m.do === 'strike' && !(alive(s.things[m.whom]) && s.things[m.whom].at === m.to))) Object.assign(m, { do: 'wait', text: m.whom ? tr`${s.things[m.whom].name} ist nicht mehr hier, und der Angriff geht ins Leere.` : '' });
    const doer = s.things[m.who];
    const stands = guard(s, m.to), need = m.do === 'step' ? stands : ['take', 'strike'].includes(m.do) ? Math.max(GRASP, stands) : 0, n = need ? below(s.rng, 10) + 1 : 0, won = !need || n === 10 || (n > 1 && n >= need), changes = [];
    const start = doer.at, result = { id: p.id, name: p.name, plan: p.plan.text, who: doer.id, do: m.do, start, to: m.to, text: m.text, won, ...(need ? { need, roll: n } : {}), ...(m.do === 'wait' && m.rests ? { rests: true } : {}), changes };
    // A word that is broken binds nobody any more, whether the move succeeds or not.
    if (m.breaks && m.do !== 'wait') {
      if (bonds(s, p.id).some((x) => x.known)) result.text ||= tr`Die Abmachung ist gebrochen: ${p.name}.`;
      changes.push(...happen(s, bonds(s, p.id).map((x) => ({ do: 'end', id: x.id })), from).filter((c) => !c.id || s.things[c.id].known));
    }
    out.push(result);
    if (m.do === 'wait' || !won) { seen(result); continue; }
    doer.at = m.to;
    if (m.do === 'step') { p.at = m.to; changes.push(...happen(s, [{ do: 'step', id: p.id, by: 1 }], from)); }
    if (['step', 'take'].includes(m.do) && banner(s.things[m.to]) !== p.id && !s.things[m.to].waste) changes.push(...happen(s, [{ do: 'take', id: m.to, by: p.id }], from));
    const there = ours(s, m.to).filter((t) => !struck.has(t.id) && (m.breaks || !shielded(s, p.id, m.to, t.id))), hit = m.do === 'strike' ? s.things[m.whom] : ['step', 'take'].includes(m.do) && there.length ? there[below(s.rng, there.length)] : null;
    if (hit) struck.add(hit.id);
    if (hit) changes.push(...happen(s, [{ do: 'crack', id: hit.id, ...(m.as ? { as: m.as } : {}) }], from));
    result.at = p.plan.at;
    seen(result);
  }
  s.plot = null;
  return out;
}
/** What the places of the players bring at the end of a round. */
export const income = (s) => places(s).filter((p) => p.side === 'wir' && p.yields && !p.waste).length;

/** All signs are there, but the chapter is so young that they have to be held. */
export const holding = (s) => signsOf(s).length > 0 && signsOf(s).every((g) => g.done) && s.round < lastHold(s);
/** The round in which a chapter can be won at the earliest. */
export const lastHold = (s) => (s.began ?? 1) + HOLD - 1;
/** How the chapter stands after a round: won, lost or still open. */
export const chapterOf = (s) => (signsOf(s).length && signsOf(s).every((g) => g.done) && !holding(s) ? 'won' : powers(s).some((p) => p.plan.at >= PLAN) ? 'lost' : '');

/** Who of the players is dead or gone, and whom they could play. */
export const dead = (s) => s.players.filter((id) => !alive(s.things[id]));
export const heirs = (s) => things(s).filter((t) => t.kind === 'mensch' && alive(t) && t.known && !t.player && t.side !== 'sie').sort((a, b) => (b.side === 'wir') - (a.side === 'wir'));
export function takeOver(s, old, id) {
  if (!dead(s).includes(old)) no(tr`Diese Person lebt noch.`);
  if (!heirs(s).some((t) => t.id === id)) no(tr`Diese Person kannst du nicht spielen.`);
  s.players[s.players.indexOf(old)] = id;
  delete s.things[old].player;
  Object.assign(s.things[id], { player: true, side: 'wir' });
  countSigns(s);
  // Somebody else is first now, and nobody decides about the price of another.
  if (s.demand && s.things[s.demand.id].player && s.demand.id !== actor(s)) s.demand = null;
}

/** The first scene of a game follows from what the player wants. */
export function open(s, raw) {
  s.scene = readScene(s, raw.scene) ?? no(tr`Die Spielleitung hat die erste Szene nicht zu Ende erzählt. Bitte noch einmal.`);
  gather(s, s.scene.text, raw.scene.at, true);
  s.phase = 'scene';
}
/** People talk about more land than there was. */
function hearSay(s, raw) {
  const out = [];
  for (const r of listOf(raw).slice(0, 2)) {
    const t = places(s).length < MANY && readRumour(r);
    if (!t || things(s).some((x) => x.name === t.name || x.heard?.as === t.heard.as)) continue;
    const id = idFor(t.heard.as, s.things), of = r.found?.of; // the name would tell what is there
    s.things[id] = { id, ...t, heard: { ...t.heard, open: true } };
    addPlace(s, s.things[id], r.near);
    hold(s, s.things[id], typeof of === 'string' ? of : '');
    out.push(id);
  }
  return out;
}

/** What the people made of a deed becomes a law that binds everybody. Returns its id in a list. */
function writeRule(s, raw, rule, from) {
  const t = readThing({ kind: 'gesetz', force: tr`Wer sich darauf beruft, hat die Leute hinter sich.`, price: tr`Es bindet auch den, der es begonnen hat.`, ...raw, plan: undefined, side: 'offen' }, { known: true, from: { ...from, rule: rule.why, words: rule.words } });
  if (!t) return [];
  const id = idFor(t.name, s.things);
  s.things[id] = { id, ...t, binds: true };
  for (const d of s.deeds) if (d.way && d.way === rule.way) d.ruled = true;
  return [id];
}
/** The rule that came of the last deed, or nothing. */
export function ruleOf(s, d) {
  if (!d?.rule) return null;
  const same = s.deeds.filter((x) => !x.secret && x.way === d.way && x.chapter === d.chapter && !x.ruled);
  return { way: d.way, why: d.rule === 'habit' ? tr`Es ist zum dritten Mal auf dieselbe Art geschehen.` : tr`Es hat alle erschüttert.`, words: same.map((x) => x.said) };
}

/** Writes down what was told after a round and leads into the next one. */
export function nextRound(s, raw, { rule, at } = {}) {
  // What is told comes from what everybody saw. The words of a secret order stay with whoever gave it.
  const open = s.deeds.filter((d) => !d.secret).at(-1), from = { round: s.round, chapter: s.chapter, said: open?.said ?? '', who: open?.who };
  const born = [], owed = dueOf(s, actor({ ...s, round: s.round + 1 }))?.id;
  const write = (r) => { const t = readThing(r, { known: true, from }); if (t) { const id = idFor(t.name, s.things); s.things[id] = { id, ...t }; arrive(s, id, at); born.push(id); } };
  if (rule) born.push(...writeRule(s, raw.rule, rule, from));
  for (const r of listOf(raw.new).slice(0, 2)) if (!things(s).some((t) => t.name === line(r?.name, 48))) write(r);
  // What everybody can see is no longer as the leaf says it.
  applyOps(s, readOps(s, listOf(raw.now).slice(0, 2).map((r) => ({ do: 'change', id: r?.id, text: r?.text })), { most: 2 }).filter((op) => s.things[op.id].known && !s.things[op.id].binds), from);
  // What the program cannot count, the LLM has to say when it can never come true any more.
  for (const n of listOf(raw.impossible).slice(0, 1)) { const g = signsOf(s)[n - 1]; if (g && !g.when && !g.done) g.lost = true; }
  // A sign that was true can stop being so, and nobody but the LLM sees it. It is said aloud.
  const lapsed = applyOps(s, readOps(s, listOf(raw.lapsed).slice(0, 1).filter((n) => signsOf(s)[n - 1]?.done && !signsOf(s)[n - 1].when).map((sign) => ({ do: 'aim', sign, by: -1 })), { most: 1 }), from).filter((c) => c.op === 'aim' && c.bad);
  const heard = hearSay(s, raw.rumours), brought = income(s);
  s.store.n = Math.min(STORE, s.store.n + brought);
  s.told.push({ round: s.round, chapter: s.chapter, happened: [line(raw.happened, 1600), ...lapsed.map((c) => c.says)].filter(Boolean).join(' '), world: line(raw.world, 900), scene: '' });
  s.round++; s.orders = []; s.shown = [];
  s.claimed = []; s.aside = {};
  const was = s.scene?.where;
  s.scene = readScene(s, raw.scene) ?? { text: s.told.at(-1).world || tr`Der nächste Morgen kommt. Alle sehen dich an.`, title: '', near: [], where: 'inside' };
  // The same room twice in a row is no new picture, a face is.
  if (s.scene.where === was) s.scene.where = s.scene.near.find((id) => id !== was && s.things[id].kind === 'mensch' && !s.things[id].player) ?? was;
  s.told.at(-1).scene = s.scene.text;
  s.demand = readDemand(s, raw.demand, owed);
  s.phase = 'scene';
  plot(s);
  return { born, heard, brought };
}

/** Years pass. What stands on the leaf stays, only the notches are forgotten. */
export function nextChapter(s, raw, { aim, said, rule }) {
  const text = line(aim, 300) || no(tr`Was willst du jetzt erreichen?`);
  const from = { round: s.round, chapter: s.chapter, said: line(said, 600), who: s.players[0] };
  for (const t of things(s)) t.notches = 0;
  const ops = readOps(s, raw.ops, { most: 7, fresh: 3 }).filter((op) => op.do !== 'aim' && op.do !== 'step' && !(op.id && s.things[op.id].player && ['crack', 'end'].includes(op.do)));
  const changes = happen(s, ops, { ...from, at: s.things[s.players[0]]?.at });
  // The last deed of a chapter can have made a rule as well.
  if (rule) for (const id of writeRule(s, raw.rule, rule, from)) changes.push({ op: 'new', id, says: tr`Eine neue Regel: ${s.things[id].name}. ${s.things[id].text}` });
  const fresh = new Set();
  for (const p of listOf(raw.plans)) { const t = Object.hasOwn(s.things, p?.id) ? s.things[p.id] : null; if (alive(t) && t.known && !t.player && line(p.plan)) { t.plan = { text: line(p.plan, 200), at: 0 }; fresh.add(t.id); t.side = 'sie'; delete t.of; settleIn(s); lead(s, t, p.way); } }
  // A plan that came true and got no successor is over. The others keep half their way.
  for (const t of powers(s)) { if (t.plan.at >= PLAN) { delete t.plan; t.side = 'offen'; changes.push({ op: 'step', id: t.id, says: tr`Der Plan ist vollendet und vorbei: ${t.name}. Was dazugehörte, gehört niemandem mehr.` }); for (const x of things(s)) if (x.of === t.id) { if (isPlace(x)) hold(s, x, ''); else delete x.of; } } else { const at = t.plan.at; t.plan.at = Math.floor(at / 2); if (fresh.has(t.id) || at) changes.push({ op: 'step', id: t.id, says: fresh.has(t.id) ? tr`Ein neuer Plan, er beginnt von vorn: ${t.name}.` : tr`Der Plan fällt auf die Hälfte zurück: ${t.name}.` }); } }
  for (const t of things(s)) if (t.plan && !isPower(t)) t.plan.at = Math.floor(t.plan.at / 2);
  s.chapter++;
  Object.assign(s, { aim: { text }, about: line(raw.about, 900) || s.about, ...(line(raw.voice) ? { voice: line(raw.voice, 400) } : {}), claimed: [], aside: {}, orders: [], demand: null, phase: 'scene' });
  hearSay(s, raw.rumours);
  // In the time between, the own people have gone where the first scene shows them.
  for (const [id, at] of Object.entries(raw.stand ?? {})) { const t = Object.hasOwn(s.things, id) ? s.things[id] : null, p = Object.hasOwn(s.things, at) ? s.things[at] : null; if (alive(t) && isUnit(t) && t.known && t.side === 'wir' && isPlace(p) && p.known && t.at !== p.id) { t.at = p.id; changes.push({ op: 'move', id, bad: false, says: sayOp(s, { do: 'move', id, to: p.id }) }); } }
  s.scene = readScene(s, raw.scene) ?? no(tr`Die Spielleitung hat die Jahre nicht zu Ende erzählt. Bitte noch einmal.`);
  s.began = ++s.round;
  for (const c of gather(s, s.scene.text, isPlace(s.things[raw.scene.at]) ? raw.scene.at : s.things[actor(s)]?.at)) if (s.things[c.id].side === 'wir') changes.push(c);
  plot(s);
  // What is still hidden stays unnamed, and the signs of the old aim are over.
  return changes.filter((c) => c.op !== 'aim' && (!c.id || s.things[c.id].known));
}

export { AIM, KINDS, NOTCHES, PLAN, STORE, signsOf, unitsAt };
