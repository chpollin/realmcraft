// The course of a game after the open rulebook. The LLM proposes and tells, realm/core decides,
// and every answer goes to the page as lines of JSON, so that people read while the LLM still writes.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES } from '../shared/games.mjs';
import { readable } from '../shared/public/js/readable.js';
import { parseAnswer } from '../shared/llm.mjs';
import { checkStrokes, moveStyle, styleFor } from '../shared/style.mjs';
import { createLanguages } from '../shared/languages.mjs';
import { talkOf } from '../shared/talk.mjs';
import * as R from './core/rules.js';
import * as M from './core/map.js';
import { survey } from './survey.mjs';
import { No } from './core/rules.js';
import { AIM, NOTCHES, PLAN, alive, asSeen, banner, brief, counted, follow, hurts, isPlace, isPower, line, listOf, plain, sayOp, seenBy, signsOf, stateWord, unveil } from './core/things.js';
import { language, tr } from '../shared/public/js/say.js';

export const FOLDER = join(GAMES, 'realm');
const EARLIER = join(GAMES, 'worlds');
const ID = /^[a-z0-9][a-z0-9-]{0,45}$/;
const WORDS = 1200, WORLD_WORDS = 4000, TALK = 14, TOLD = 5;
const MAPPED = 2, SIGNED = 4; // the first rules with a map, and with signs of the aim
const PATIENCE = 20_000; // for a power that has not decided when the players have
const no = (text) => { throw new No(text); };
const object = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const words = (v, most = WORDS) => { const t = typeof v === 'string' ? v.trim() : ''; if (t.length > most) no(tr`Das ist zu viel auf einmal. Fang mit dem Wichtigsten an.`); return t; };
/** German typography for what the LLM writes. */
const tidy = (t) => (language().tag !== 'de' ? t.replace(/[*#\x60]+/g, '').replace(/(\p{L})\s+[–—]\s+/gu, '$1, ').trim() : t.replace(/[*#\x60]+/g, '').replace(/\s+[–—]\s+/g, ', ').replace(/(^|[\s(„])"/g, '$1„').replace(/["”]/g, '“').trim());
const neat = (v) => (typeof v === 'string' ? tidy(v) : Array.isArray(v) ? v.map(neat) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, neat(x)])) : v);

const RULES_MD = new URL('./rules.md', import.meta.url), RULEBOOK = readFileSync(RULES_MD, 'utf8');
export const LANGUAGES = createLanguages({ sources: [new URL('.', import.meta.url), new URL('../shared/', import.meta.url)], rules: RULES_MD, own: new URL('./languages/', import.meta.url) });
const prompt = (name) => readFileSync(new URL(`./prompts/${name}.md`, import.meta.url), 'utf8').trim();
/** What the LLM is asked for, and the parts its prompts share. */
export const KIT = {
  folders: [new URL('./prompts/', import.meta.url), new URL('../shared/prompts/', import.meta.url)],
  fakes: new URL('./prompts/fake.mjs', import.meta.url),
  tasks: ['talk', 'build', 'depth', 'chart', 'land', 'power', 'open', 'signs', 'hear', 'snare', 'parry', 'tell', 'close', 'years', 'change', 'place', 'looks', 'translate'],
  large: ['build', 'depth', 'chart', 'signs', 'place', 'looks', 'translate'],
  unhurried: ['land', 'close', 'power', 'change', 'place', 'looks', 'translate'],
  parts: { get RULES() { return RULEBOOK.replace(/^# .*\n/, '').replace(/^## /gm, '### ').trim(); }, get OPS() { return prompt('ops'); }, get THING() { return prompt('ops').split('## Eine gute Setzung')[1].trim(); }, get STYLE() { return prompt('style'); } },
};

// What the LLM sees.

/** A place as the LLM sees it. Of a rumour it hears no more than the players, so that it cannot give away what is there. */
const land = (s, t, near) => (t.known ? { owner: banner(t), near: near[t.id].filter((n) => s.things[n].known || M.rumoured(s.things[n])), here: Object.values(s.things).filter((x) => x.known && alive(x) && x.at === t.id).map((x) => x.id), ...(t.gives ? { gives: t.gives } : {}), ...(t.yields ? { yieldsStore: true } : {}) } : {});
/** open: only what everybody may hear. aloud: the one who speaks is heard by the others. */
const sheet = (s, who, { open = false, aloud = false } = {}) => {
  const mapped = R.things(s).some(isPlace), near = mapped ? M.neighbours(s) : {};
  return R.things(s).filter((t) => alive(t) && !(t.hiddenBy && !R.known(t, who)) && (isPlace(t) ? t.known || M.rumoured(t) : t.known || !open || (s.players.length < 2 && !t.hiddenBy))).map((x) => seenBy(x, open ? undefined : who)).map((t) => (M.rumoured(t) ? { id: t.id, kind: 'ort', name: t.heard.as, rumour: `${t.heard.by}: „${t.heard.text}“`, near: near[t.id].filter((n) => s.things[n].known) } : {
    id: t.id, kind: t.kind, name: t.name, text: t.text, force: t.force, price: t.price, side: t.side,
    ...(isPlace(t) ? land(s, t, near) : t.at ? { at: t.at } : {}), ...(t.of && !isPlace(t) ? { serves: t.of } : {}),
    ...(t.binds ? { binds: true } : {}), ...(isPower(t) ? { plan: `${t.plan.text} (${t.plan.at} von ${PLAN})`, ...(mapped ? { station: M.stationOf(s, t, t.plan.at) } : {}) } : {}), ...(stateWord(t) ? { state: t.waste ? 'verwüstet' : `${stateWord(t)}, der nächste Riss ist das Ende` } : {}), ...(t.notches >= NOTCHES ? { due: true } : {}),
    ...(R.known(t, who) ? (aloud && (!t.known || t.veil?.by.includes(who)) ? { onlyYou: true } : {}) : { unseen: true }), ...(t.pronoun ? { pronoun: t.pronoun } : {}), ...(t.voice ? { voice: t.voice } : {}), ...(t.player ? { played: true } : {}),
  }));
};
/** What others have prepared or changed in secret. The LLM that answers aloud never hears of it. Another call says whether somebody runs into it. */
const snares = (s, me) => R.things(s).filter((t) => alive(t) && ((t.hiddenBy && !R.known(t, me)) || (t.veil && !t.veil.by.includes(me)))).map((t) => ({ id: t.id, name: t.name, text: t.text, force: t.force, ...(t.at ? { at: s.things[t.at].name } : {}) }));
/** The store, the plans and the signs as somebody sees them, before everybody was alone. The LLM reads no more in them than the page shows. */
const shown = (s, who) => { if (s.players.length < 2) return s; const n = counted(s, who); return { ...s, store: { ...s.store, n: n.store }, things: Object.fromEntries(Object.entries(s.things).map(([id, t]) => [id, t.plan && n[`plan ${id}`] !== undefined ? { ...t, plan: { ...t.plan, at: n[`plan ${id}`] } } : t])), aim: { ...s.aim, ...(s.aim.signs ? { signs: s.aim.signs.map((g, i) => ({ ...g, done: n[`sign ${i}`] })) } : {}) } }; };
/** Who stands where, by name, so that a telling does not have to gather it from the leaf. */
const stands = (s) => ({ stands: Object.fromEntries(R.things(s).filter((p) => isPlace(p) && p.known).map((p) => [p.name, M.unitsAt(s, p.id).filter((x) => x.known && alive(x)).map((x) => x.name).join(', ')]).filter(([, who]) => who)) });
const past = (s) => ({ ...(s.chapters.length ? { chapters: s.chapters.map((c) => c.text) } : {}), earlier: s.told.slice(-TOLD).map((t) => [t.happened, t.world, t.scene].filter(Boolean).join(' ')) });
const gone = (s) => R.things(s).filter((t) => t.gone && t.known).map((t) => `${t.name} ${t.gone}`);
const player = (s) => (s.players.length > 1 ? {} : { you: s.things[s.players[0]].name });
/** The aim with its signs, as the LLM sees it. */
const aimFor = (s) => ({ text: s.aim.text, signs: signsOf(s).map((g, i) => ({ sign: i + 1, text: g.text, ...(g.done ? { there: true } : {}), ...(g.when ? { counted: g.when } : {}), ...(g.lost ? { impossible: true } : {}) })), ...(R.holding(s) ? { holding: `Alle Zeichen sind da und müssen bis zum Ende von Runde ${R.lastHold(s)} halten. Noch ist nichts gewonnen.` } : {}) });
const several = (s) => (s.players.length > 1 ? { several: s.players.map((id) => s.things[id].name) } : {});
const about = (s) => ({ title: s.title, about: s.about, tone: s.tone, ...Object.fromEntries(['root', 'voice', 'names'].filter((k) => s[k]).map((k) => [k, s[k]])), ...(s.store ? { store: `${s.store.name}: ${s.store.n} von höchstens ${R.STORE}, ${s.store.n ? (s.store.n < 4 ? 'wenig' : s.store.n < 7 ? 'genug' : 'viel') : 'nichts mehr da'}` } : {}), ...(gone(s).length ? { gone: gone(s) } : {}) });
const bands = (tr) => ({ glanz: tr`glänzend gelungen`, gelungen: tr`gelungen`, knapp: tr`knapp`, misslungen: tr`misslungen`, eins: tr`misslungen, und zwar schlimm`, sicher: tr`geschehen, mit seinem Preis`, entfallen: tr`nicht mehr geschehen` });
/** How a deed ended. The LLM is told in the words of its prompts, people in their own language. */
const resultOf = (d, tr = String.raw) => (d.band === 'knapp' ? (d.take === 'both' ? tr`gelungen, aber der Verlust kam dazu` : tr`knapp, keines von beiden`) : bands(tr)[d.band]);
/** What an order did to something that not everybody at the table knows is not named to the table. */
/** Words about a secret deed that others will hear, without the sentences that name something only its owner knows. */
const shy = (s, text) => { const names = R.things(s).filter((t) => t.hiddenBy && !t.known).map((t) => t.name); return line(text).split(/(?<=[.!?…“”])\s+/u).filter((x) => !names.some((n) => x.includes(n))).join(' '); };
const openTo = (s, c) => !c.id || !s.things[c.id] || s.players.length < 2 || s.things[c.id].known || s.things[c.id].gone;
const told = (s, d, c) => (d.secret || openTo(s, c) ? c : { op: c.op, bad: c.bad, says: tr`Etwas ändert sich, das nicht alle wissen.` });
const deedFor = (s, d) => ({ by: s.things[d.unit].name, to: s.things[d.to].name, said: d.said, understood: d.understood, result: resultOf(d), true: d.text, ...(d.found ? { found: `${s.things[d.found].name}. ${s.things[d.found].text} ${d.right ? 'Das Gerücht stimmte.' : `Das Gerücht war falsch: ${s.things[d.found].heard.text}`}` } : {}), changes: d.changes.filter((c) => c.op !== 'notch').map((c) => told(s, d, c).says), helped: d.changes.filter((c) => c.op === 'notch' && openTo(s, c)).map((c) => s.things[c.id].name) });

/** Whoever the understood order begins with carries it out, "Asta holds the gate", so that the sentence and the deed never name two different people. */
const begun = (s, text, me) => R.things(s).filter((t) => R.canSend(s, t, me) && text.startsWith(`${t.name} `) && !/^(und|and) (du|you)\b/.test(text.slice(t.name.length + 1))).sort((a, b) => b.name.length - a.name.length)[0]?.id;
const MOVES = { step: 'step', take: 'greift nach einem Ort', strike: 'greift jemanden an', move: 'geht dorthin', wait: 'wartet' };
const moveFor = (s, m) => ({ power: m.name, ...(m.who !== m.id ? { by: s.things[m.who].name } : {}), does: MOVES[m.do], to: s.things[m.to].name, seen: m.text, result: m.do === 'wait' ? 'nichts' : m.won ? 'gelungen' : 'gescheitert', ...(m.do === 'step' ? { plan: m.plan, at: `${s.things[m.id].plan?.at ?? 0} von ${PLAN}` } : {}), changes: m.changes.map((c) => c.says) });
const roundOf = (s) => s.deeds.filter((d) => d.round === s.round && !d.secret);

// What the page sees.

/** Where a power goes next and whom it threatens there. What it has promised to spare is not announced as its goal. */
const onWay = (s, t, next, who) => (!next || R.leavesAlone(s, t.id, next, who) ? {} : { next, threatens: R.things(s).filter((x) => (x.player || (x.side === 'wir' && x.kind === 'mensch')) && alive(x) && x.at === next && R.known(x, who) && seenBy(x, who).cracks && !R.rests(s, t.id, who) && !R.leavesAlone(s, t.id, next, who, x.id)).map((x) => x.id) });
/** Everything that lies on the map. What nobody knows is a point without a name, so that the coast does not move when it is found. */
function boardOf(s, who) {
  const all = R.things(s).filter(isPlace), near = M.neighbours(s), n = counted(s, who), done = signsOf(s).map((_, i) => n[`sign ${i}`]);
  return {
    places: all.filter((t) => t.known).map((t) => ({ id: t.id, name: t.name, x: t.x, y: t.y, ground: t.ground, sits: t.sits ?? '', owner: banner(t), gives: t.gives ?? '', yields: Boolean(t.yields), waste: Boolean(t.waste), guard: R.guard(s, t.id), near: near[t.id].filter((n) => s.things[n].known || M.rumoured(s.things[n])), ...(t.heard ? { heard: { ...t.heard } } : {}) })),
    rumours: all.filter(M.rumoured).map((t) => ({ id: t.id, x: t.x, y: t.y, as: t.heard.as, by: t.heard.by, text: t.heard.text, near: near[t.id].filter((n) => s.things[n].known || M.rumoured(s.things[n])) })),
    blank: all.filter((t) => !t.known && !t.hiddenBy && !M.rumoured(t)).map((t) => ({ x: t.x, y: t.y })),
    units: R.things(s).filter((t) => M.isUnit(t) && R.known(t, who)).map((t) => ({ id: t.id, name: t.name, kind: t.kind, at: t.at, side: banner(t), state: stateWord(t), ...(t.player ? { player: true } : {}), ...(isPower(t) ? { power: true } : {}) })),
    powers: R.powers(s).filter((t) => t.known).map((t) => ({ id: t.id, name: t.name, plan: t.plan.text, at: n[`plan ${t.id}`], of: PLAN, way: t.plan.way, ...(R.rests(s, t.id, who) ? { rests: true } : {}), ...onWay(s, t, M.stationOf(s, t, n[`plan ${t.id}`]), who) })),
    store: { ...s.store, n: n.store, brings: R.income(s) }, aim: { text: s.aim.text, at: done.filter(Boolean).length, of: AIM, signs: signsOf(s).map((g, i) => ({ text: g.text, done: done[i], ...(g.lost ? { lost: true } : {}) })), loose: s.phase !== 'alone' && R.loose(s), ...(done.length && done.every(Boolean) && !['years', 'over', 'close'].includes(s.phase) ? { hold: Math.max(s.round, R.lastHold(s)) } : {}) },
  };
}

function forEyes(s, who, thing) {
  const t = seenBy(thing, who);
  return {
    id: t.id, kind: t.kind, name: t.name, text: t.text, force: t.force, price: t.price, side: t.side, notches: counted(s, who)[`notch ${t.id}`] ?? t.notches, cracks: t.cracks, state: stateWord(t), gone: Boolean(t.gone), binds: Boolean(t.binds),
    ...(t.at ? { at: t.at } : {}), ...(isPlace(t) ? { gives: t.gives ?? '' } : {}), ...(isPower(t) ? { plan: { text: t.plan.text, at: counted(s, who)[`plan ${t.id}`] ?? t.plan.at, of: PLAN } } : {}), ...(t.player ? { player: true } : {}), ...(t.known ? {} : { secret: true }),
    from: { round: t.from.round, said: t.from.by && t.from.by !== who ? '' : t.from.said ?? '', ...(t.from.words ? { words: t.from.words } : {}), ...(t.from.claimed ? { claimed: true } : {}) }, past: listOf(t.past).filter((p) => !p.by || p.by === who).slice(-5).map(({ round, says }) => ({ round, says })),
  };
}
/** before: the orders that are carried out earlier in this round. */
function weighedFor(game, v, before = []) {
  const s = asSeen(game, v.secret ? v.who : undefined);
  // An open order is read by the whole table, so what only some of them know is not named there.
  const kept = (id) => !v.secret && game.players.length > 1 && game.things[id] && !isPlace(game.things[id]) && !game.things[id].known;
  // Somebody who changed a thing in secret would give it away by the reason, or by its standing in the way at all.
  const own = (id) => !v.secret && game.players.length > 1 && Boolean(game.things[id]?.veil);
  const row = (x, i, all) => ({ by: x.by, ...(x.unseen ? { name: tr`Etwas, das du noch nicht weißt`, why: '' } : kept(x.id) || (own(x.id) && all === v.against) ? { name: tr`Etwas, das nicht alle wissen`, why: '' } : { id: x.id, name: s.things[x.id].name, why: own(x.id) ? '' : x.why, ...(x.breaks ? { breaks: true } : {}) }) });
  // A sign can be there already when this order is carried out, and the last one needs the others.
  const same = (op) => before.find((o) => o.gain.ops.some((x) => x.do === 'aim' && x.sign === op.sign && x.by > 0));
  const once = (x) => (v.rest && typeof x === 'string' ? x.replace(` ${v.rest}`, '') : x); // it has a line of its own
  const effect = (op) => ({ ...(op.id && !kept(op.id) ? { id: op.id } : {}), ...(op.do !== 'learn' && kept(op.id) ? {} : { brief: once(brief(s, op)) }), says: op.do !== 'learn' && kept(op.id) ? tr`Etwas ändert sich, das nicht alle wissen.` : once(sayOp(s, op, true)), op: op.do, bad: hurts(s, op), ...(op.do === 'crack' && op.id && !kept(op.id) && v.whole?.includes(op.id) && s.things[op.id].cracks ? { idle: true, says: tr`Schon geschehen und zählt nicht noch einmal: ${s.things[op.id].name}.` } : {}), ...(op.do !== 'aim' || op.by < 0 ? {} : same(op) ? { says: tr`${sayOp(s, op, true)} Das zählt nur, wenn es nicht schon vorher gelingt.` } : {}), ...(v.roll && op.do === 'aim' && op.by > 0 && signsOf(s)[op.sign - 1].done ? { idle: true, says: tr`${sayOp(s, op, true)} Das ist schon da und zählt nicht noch einmal.` } : {}) });
  const side = (g) => ({ text: g.text, says: [...g.ops.map(effect), ...R.signsAfter(s, g.ops, v.secret ? v.who : undefined)] });
  // Whoever is asked for a price is never punished without having read it.
  const unpaid = s.demand && !v.secret ? sayOp(s, R.unpaid(s, s.demand.id), true) : '';
  const owed = !unpaid ? '' : !v.settles ? tr`Der Preis ist damit noch nicht bezahlt. Bezahlst du ihn nicht bis zum Ende der Runde: ${unpaid}` : v.certain ? tr`Damit ist auch bezahlt, was man von dir verlangt.` : tr`Gelingt es, ist auch bezahlt, was man von dir verlangt. Misslingt es, bleibt es offen. ${unpaid}`;
  return { unit: v.unit, to: v.to, short: v.short, stake: v.stake, gives: R.gives(v), far: v.far, explores: Boolean(v.explores), chance: v.certain ? 10 : 11 - v.need, said: v.said, understood: v.understood, certain: v.certain, target: v.target, why: v.why, helps: v.helps.map(row), against: v.against.map(row), sum: v.sum, need: v.need, gain: { ...side(v.gain), says: [...side(v.gain).says, ...(v.gain.ops.length || v.rest ? [] : v.explores ? [{ op: 'learn', says: tr`Du weißt danach, was dort ist.` }] : [{ op: 'place', says: v.secret ? tr`Auf dem Blatt ändert sich nichts.` : tr`Auf dem Blatt ändert sich nichts. Eine Macht braucht an diesem Ort dann mindestens eine ${R.guardWith(s, v)}: ${s.things[v.to].name}.` }]), ...(v.secret && v.gain.ops.some((op) => plain(s, op)) ? [{ op: 'people', says: tr`Das bleibt nicht geheim. Alle sehen, was sich ändert, aber nicht, von wem es kommt.`, bad: true }] : []), ...(v.rest ? [{ op: 'step', id: v.pact, says: v.rest, bad: !v.rests }] : [])] }, loss: side(v.loss), ...(v.rule ? { rule: v.rule, way: v.way, ...(before.some((o) => o.rule) ? { second: true } : {}) } : {}), times: v.times, ...(owed ? { owed } : {}), ...(v.guard ? { guard: v.guard, guarded: v.guarded } : {}), ...(v.guard === undefined && R.victim(s, v) ? { hits: s.things[R.victim(s, v)].name } : {}), ...(v.roll ? { roll: v.roll, band: v.band } : {}) };
}
const deedForEyes = (s, d) => ({ who: s.things[d.unit].name, unit: d.unit, start: d.start, to: d.to, short: d.short, ...(d.stake ? { stake: d.stake } : {}), ...(d.found ? { found: d.found, right: d.right } : {}), said: d.said, understood: d.understood, roll: d.roll, need: d.need, band: d.band, take: d.take, text: d.text, changes: d.changes.map((c) => told(s, d, c)), ...(d.rule ? { rule: d.rule } : {}) });

/** A deed as the one it hurt sees it. Nobody is named who was not seen. */
const struckFor = (s, d, whom) => (!d.secret ? deedForEyes(s, d) : d.seen ? { ...deedForEyes(s, d), changes: d.changes.filter((c) => c.op !== 'learn' && (!c.id || !s.things[c.id] || R.known(s.things[c.id], whom))) } : { ...deedForEyes(s, d), who: tr`Jemand`, unit: '', start: s.things[whom].at, to: s.things[whom].at, short: '', said: '', understood: d.felt, text: d.take === 'gain' ? '' : tr`Es geschieht dir nichts.`, changes: d.changes.filter((c) => c.id === whom), rule: undefined });

export function createTable(llm, { artist = null, seed = () => randomInt(2 ** 32), die } = {}) {
  const jobs = new Map(), busy = new Set(), hearing = new Map(), deeps = new Map(), marks = new Map(), charts = new Map(), grounds = new Map(), plots = new Map();
  const path = (id) => join(FOLDER, `${id}.json`);
  function read(id) { if (typeof id !== 'string' || !ID.test(id) || !existsSync(path(id))) no(tr`Dieses Spiel gibt es nicht mehr.`); return JSON.parse(readFileSync(path(id), 'utf8')); }
  function save(id, file) { mkdirSync(FOLDER, { recursive: true }); writeFileSync(`${path(id)}.part`, `${JSON.stringify(file, null, 1)}\n`); renameSync(`${path(id)}.part`, path(id)); }
  /** Changes a game as a whole or not at all. The file is read again, because drawings arrive while people play. */
  function change(id, act) { const file = read(id); const out = act(file.state, file); save(id, file); return out; }
  const stateOf = (id) => read(id).state ?? no(tr`Dieses Spiel hat noch nicht begonnen.`);

  // Drawings of what the world has, also of what comes to it later.

  /** whole: how the place is described when all of it is drawn anew. */
  function draw(id, names, whole) {
    const file = read(id), all = (file.state ?? file.world).things, w = file.world;
    const wanted = names.filter((n) => !file.drawn.includes(n));
    if (!artist || !wanted.length) return;
    const persons = Object.values(all).filter((t) => t.kind === 'mensch').map((t) => ({ id: t.id, name: t.name, pronoun: t.pronoun, is: `${t.text} ${t.force}` }));
    const world = { id, title: w.title, opening: file.state?.about ?? w.about, role: all[w.you]?.text ?? '', names: { place: { nom: w.signs.place }, stores: { nom: w.signs.stores }, outsiders: { nom: w.signs.outsiders } }, peoples: Object.values(all).filter((t) => t.kind === 'volk').map((t) => ({ name: t.name, is: t.text })), persons, named: { ...(whole ? { [names[0]]: whole } : {}), ...Object.fromEntries(Object.values(all).filter((t) => t.kind === 'ort').map((t) => [t.id, { name: t.name, is: t.text }])) } };
    artist.draw(world, { places: wanted.filter((n) => all[n]?.kind !== 'mensch'), people: wanted.filter((n) => all[n]?.kind === 'mensch') }, (name) => { if (existsSync(path(id))) change(id, (_, f) => { if (!f.drawn.includes(name)) f.drawn.push(name); }); }, () => existsSync(path(id)))
      .catch((err) => console.error(`drawings of ${id}: ${err.message}`));
  }
  const drawable = (s, ids) => ids.filter((id) => s.things[id] && s.things[id].known && ['mensch', 'ort'].includes(s.things[id].kind));

  /** After what changes a community the drawing changes as well. It knows only what everybody has seen. */
  async function restyle(id, { years = false } = {}) {
    const s = stateOf(id), look = s.look, d = s.last;
    const bare = R.things(s).filter((t) => t.binds && t.known && alive(t) && !look.signs.some((x) => x.id === t.id)).at(-1);
    const got = await llm.json('change', { world: s.title, ...(s.root ? { root: s.root, voice: s.voice } : {}), said: d?.said ?? '', happened: listOf(d?.changes).map((c) => c.says), ...(years ? { years: s.chapters.at(-1).text } : {}), rules: R.things(s).filter((t) => t.binds && t.known && alive(t)).map((t) => t.text), dead: R.things(s).filter((t) => t.gone && t.kind === 'mensch').length, style: look.style, start: look.start ?? look.style, ...(bare ? { sign: { name: bare.name, law: bare.text } } : {}) });
    change(id, (x) => { Object.assign(x.look, moveStyle(x.look.style, got.style, years ? 1 : x.look.wanted, years ? 5 : 2)); x.look.style = { ...x.look.style, accent: look.style.accent }; /* The colours of the sides follow from it and have to stay. */ const strokes = bare && checkStrokes(got.sign); if (strokes) x.look.signs.push({ id: bare.id, strokes }); });
  }

  // Before a game.

  /** A file that cannot be read is left out and stays where it is, so that one of them does not shut out all the others. */
  const files = (folder, broken = []) => (existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.json')).flatMap((f) => { try { const file = JSON.parse(readFileSync(join(folder, f), 'utf8')); if (!object(file).world) throw new Error('not a world'); if (folder === FOLDER && !(file.world.title && file.world.things && (!file.state || (file.state.things && file.state.aim && file.state.players?.every((p) => file.state.things[p]))))) throw new Error('not a whole game'); return [{ id: f.slice(0, -5), at: statSync(join(folder, f)).mtimeMs, file }]; } catch (err) { console.error(`${f}: ${err.message}`); broken.push(f); return []; } }).sort((a, b) => b.at - a.at) : []);
  function start() {
    llm.warm?.(['talk']);
    const broken = [], mine = files(FOLDER, broken);
    return {
      ...(broken.length ? { broken } : {}),
      games: mine.filter((x) => x.file.state && x.file.state.phase !== 'over' && !mine.some((m) => m.file.from === x.id)).map(({ id, file: { state: s, drawn } }) => ({ id, about: s.about, drawn: listOf(drawn), style: s.look?.style ?? styleFor(null, s.title), ...(s.rules === R.RULES ? {} : s.rules < MAPPED ? { flat: true } : { older: true }), title: s.title, chapter: s.chapter, round: s.round, aim: s.aim.text, players: s.players.map((p) => s.things[p].name) })),
      worlds: mine.map(({ id, file }) => ({ id, title: file.world.title, about: file.world.about, drawn: listOf(file.drawn), style: styleFor(file.look, file.world.title), playing: Boolean(file.state) })),
      earlier: files(EARLIER).filter((x) => x.file.world && !mine.some((m) => m.file.old === x.id)).map(({ id, file }) => ({ id, title: file.world.title, about: file.world.pitch ?? '', style: styleFor(null, file.world.title) })), llm: llm.status(), languages: LANGUAGES.listed(),
    };
  }
  function talk(body) {
    words(listOf(body.turns).at(-1)?.said, WORLD_WORDS);
    const input = talkOf(body);
    if (!input.turns.length) no(tr`Was für eine Welt soll es sein? Ein Satz genügt.`);
    if (input.turns.at(-1).piece) no(tr`Darauf hat die Spielleitung schon geantwortet.`);
    llm.warm?.(['talk', 'build']);
    return llm.stream('talk', input);
  }

  function nameFor(title) {
    const base = title.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z0-9 ]/g, '').trim().split(/\s+/).slice(0, 4).join('-').slice(0, 38).replace(/-$/, '') || 'welt';
    let id = base;
    for (let i = 2; existsSync(path(id)); i++) id = `${base}-${i}`;
    return id;
  }
  const latest = () => files(FOLDER).filter((x) => x.file.world && !x.file.from).sort((a, b) => String(b.file.made).localeCompare(String(a.file.made))).slice(0, 8).map((x) => x.file);
  /** What the last worlds on this computer had, so that the next one is another. */
  function used() {
    const last = latest();
    return last.length ? { used: { names: [...new Set(last.flatMap((f) => Object.values(f.world.things).filter((t) => t.kind === 'mensch').map((t) => t.name)))], laws: last.flatMap((f) => Object.values(f.world.things).filter((t) => t.kind === 'gesetz').map((t) => t.text)), sounds: last.map((f) => f.world.sound).filter(Boolean), roots: last.map((f) => f.world.root ?? f.world.about.split('. ')[0]) } } : {};
  }
  /** Begins to write a world. The page follows it with made(). */
  function build({ words: said, talk: t, old }) {
    const { turns, notes } = talkOf(object(t));
    let input = { words: words(said, WORLD_WORDS), ...(turns.length ? { talk: { turns, notes } } : {}) };
    if (old !== undefined) {
      if (typeof old !== 'string' || !ID.test(old) || !existsSync(join(EARLIER, `${old}.json`))) no(tr`Diese Welt gibt es nicht mehr.`);
      const { world: w, words: before } = JSON.parse(readFileSync(join(EARLIER, `${old}.json`), 'utf8'));
      input = { words: before.join(' '), old: { title: w.title, opening: w.opening, role: w.role, hook: w.hook, peoples: w.peoples, laws: listOf(w.laws).map((x) => x.law), lore: w.lore, scarce: w.names?.stores?.nom, place: w.names?.place?.nom, outsiders: w.names?.outsiders?.nom, persons: w.persons.map(({ id, name, pronoun, is, people, voice, secret, goal }) => ({ id, name, pronoun, is, people, voice, secret, wants: goal?.text })) } };
    }
    if (!input.words && !input.old) no(tr`Was für eine Welt soll es sein? Ein Satz genügt.`);
    input = { ...input, shape: R.shapeOf(seed(), latest().slice(0, 4).map((f) => f.look?.medium)), ...used() };
    const key = `b${randomInt(2 ** 40).toString(36)}`, job = { state: 'writing', draft: {} };
    jobs.set(key, job);
    grow(job, input, old).catch((err) => { console.error(`build: ${err.message}`); job.state = 'failed'; job.error = err.constructor.name === 'LlmError' ? err.message : tr`Daraus ist noch keine Welt geworden. Versuch es noch einmal.`; });
    return { key };
  }
  async function grow(job, input, old) {
    let got = {};
    for (let again = false; ; again = true) {
      let t = '';
      for await (const part of llm.stream('build', input)) { t += part; if (!again) job.draft = readable(t); }
      got = neat({ ...got, ...readable(t) });
      const { world, problems } = R.readWorld(got);
      if (problems.length) console.error(`build: ${problems.join('; ')}`);
      const bad = !world.title || !world.you || Object.values(world.things).filter((x) => x.plan).length < 1;
      if (!Object.keys(got).length && !again) continue; // nothing to correct, so it is simply asked again
      if (problems.length && !again) { input = { ...input, problems, before: got }; continue; }
      if (bad) throw new Error('not playable');
      const id = nameFor(world.title);
      const drawn = [];
      // Drawings of the same world from the earlier version are taken along, as far as the people kept their names.
      if (old && existsSync(join(EARLIER, old))) { cpSync(join(EARLIER, old), join(FOLDER, id), { recursive: true }); for (const f of readdirSync(join(FOLDER, id))) { const n = f.replace(/\.a\.bin(\.gz)?$/, ''); if (['world', 'inside', 'outside'].includes(n) || world.things[n]?.kind === 'mensch') drawn.push(n); } }
      save(id, { id, made: new Date().toISOString(), language: language().id, words: input.words, ...(input.talk ? { talk: input.talk } : {}), ...(old ? { old } : {}), world, look: object(got.look), drawn, state: null });
      Object.assign(job, { state: 'ready', id });
      deepen(id).catch(() => {});
      chart(id).catch((err) => console.error(`chart: ${err.message}`));
      draw(id, ['world', 'inside', 'outside', ...drawable(world, Object.keys(world.things))]);
      return;
    }
  }
  /** Whoever asks for the same thing while it is made gets the same. */
  const once = (map, id, work) => { if (!map.has(id)) map.set(id, work().finally(() => map.delete(id))); return map.get(id); };
  /** What nobody knows yet is written while people read the world and play their first scene. A telling waits for it. */
  function deepen(id) {
    return once(deeps, id, async () => {
      const { world: w, talk: t, words: said, old } = read(id);
      const secrets = old && existsSync(join(EARLIER, `${old}.json`)) ? JSON.parse(readFileSync(join(EARLIER, `${old}.json`), 'utf8')).world : null;
      const got = neat(await llm.json('depth', { world: about(w), you: w.things[w.you].name, things: sheet(w), ...(t ? { talk: t } : { words: said }), ...(secrets ? { old: { lore: secrets.lore, persons: secrets.persons.map((p) => ({ name: p.name, secret: p.secret })) } } : {}) }));
      change(id, (_, f) => { R.deepen(f.world, got); if (f.state) reveal(f.state, f.world); });
    });
  }
  const chartFor = (s, f) => ({ world: about(s), you: s.things[s.players?.[0] ?? s.you].name, things: sheet(s), ...(f.talk ? { talk: f.talk } : { words: f.words }), ...(s.scene && s.aim ? { aim: s.aim.text, scene: s.scene.text, ...past(s) } : {}) });
  /** Asks for the map of a world or of a game. It is tried on a copy, and what is missing is asked for once more. */
  async function drawChart(s, f) {
    let input = chartFor(s, f), got = {};
    for (let again = false; ; again = true) {
      got = { ...got, ...neat(await llm.json('chart', input)) };
      const problems = M.readChart(structuredClone(s), got);
      if (!problems.length || again) { if (problems.length) console.error(`chart: ${problems.join('; ')}`); return got; }
      input = { ...input, problems, before: got };
    }
  }
  /** The map of a world is drawn while people read about it. A game waits for it. */
  function chart(id) {
    return once(charts, id, async () => {
      const f = read(id);
      if (f.world.map) return;
      const got = await drawChart(f.world, f);
      change(id, (_, x) => { if (!x.world.map) M.readChart(x.world, got); });
      await grounded(id);
    });
  }
  /** Whether nobody has done anything on this map yet. Afterwards no place may move. */
  const untouched = ({ state: s }) => !s || (s.round === 1 && s.chapter === 1 && ![s.deeds, s.orders, s.told, Object.keys(s.aside)].some((l) => l.length) && !s.open);
  /** What the map is made of, and where the places really lie if the world is one that exists. Without an answer the map stays plain land. */
  function ground(id) {
    return once(grounds, id, async () => {
      const f = read(id), w = f.state ?? f.world;
      if (f.land || !f.world.map || !untouched(f)) return;
      const spots = M.places(w), got = await llm.json('land', { world: about(w), places: spots.map((t) => ({ id: t.id, name: t.name, text: t.text, x: t.x, y: t.y })) });
      const spot = (v) => ({ find: typeof v?.find === 'string' ? line(v.find, 90) : '', lat: v?.lat, lon: v?.lon }), centre = spot(got.real), where = object(got.where);
      const laid = centre.find && process.env.REALMCRAFT_LOOKUP !== 'off' ? await survey({ centre, places: spots.map((t) => ({ id: t.id, known: t.known, x: t.x, y: t.y, ...spot(where[t.id]) })) }).catch((err) => { console.error(`land: ${err.message}`); return null; }) : null;
      const folder = join(FOLDER, id), lines = Boolean(laid && Object.keys(laid.lines).length);
      if (laid) { mkdirSync(folder, { recursive: true }); if (lines) writeFileSync(join(folder, 'land.json'), JSON.stringify(laid.lines)); for (const [p, { data }] of Object.entries(laid.photos)) writeFileSync(join(folder, `${p}.jpg`), data); }
      change(id, (_, x) => {
        if (x.land || !untouched(x)) return;
        for (const s of [x.world, x.state]) if (s) M.relay(s, laid?.places ?? [], lines ? 'stadt' : got.form);
        x.land = laid ? { real: centre.find, lines, photos: Object.fromEntries(Object.entries(laid.photos).map(([p, { by, from }]) => [p, { by, from }])) } : {};
      });
    });
  }
  const grounded = (id) => ground(id).catch((err) => console.error(`land: ${err.message}`));
  /** What the page needs of it. A photograph of a place nobody has found yet would give it away. */
  const landOf = (s, land) => ({ form: s.form ?? 'land', ...(land?.real ? { real: land.real, lines: land.lines, photos: Object.fromEntries(Object.entries(land.photos).filter(([p]) => s.things[p]?.known)) } : {}) });
  /** A game that began with earlier rules goes on as a copy, on a map if it had none. The old file stays as it is. */
  async function carry({ id }) {
    const f = read(id), old = f.state ?? no(tr`Dieses Spiel hat noch nicht begonnen.`);
    if (old.rules === R.RULES) return { view: view(id) };
    const s = structuredClone(old);
    // Whoever changed sides took nothing along before the third rules.
    if (old.rules >= MAPPED) { for (const t of R.things(s)) if (t.plan && (!alive(t) || !isPower(t))) follow(s, t); } else M.readChart(s, await drawChart(old, f));
    // Orders that were weighed after other rules are given again. What was carried out stays as it is.
    const settled = old.rules >= MAPPED && ['tell', 'close'].includes(s.phase);
    Object.assign(s, { rules: R.RULES, orders: [], open: null, aside: {}, waiting: [], strikes: [], ...(settled ? {} : { moved: null }), talk: [], phase: settled || ['aim', 'open', 'years', 'over'].includes(s.phase) ? s.phase : 'scene' });
    const { at = 0 } = s.aim;
    if (old.rules < SIGNED) { s.aim = { text: s.aim.text }; if (!['years', 'over', 'close'].includes(s.phase)) await askSigns(s, { reached: Math.min(at, AIM - 1) }); else s.aim.signs = Array.from({ length: AIM }, (_, i) => ({ text: s.aim.text, done: i < at })); }
    R.reprice(s);
    if (old.rules >= MAPPED) { if (s.phase === 'scene') R.plot(s); return carried(f, s); }
    for (const k of ['weighed', 'choice', 'last']) delete s[k];
    s.deeds = s.deeds.map((d) => ({ unit: d.who, to: s.things[d.who].at, short: d.understood, ...d }));
    R.plot(s);
    return carried(f, s);
  }
  function carried(f, s) {
    const { id } = f, to = nameFor(f.world.title);
    if (existsSync(join(FOLDER, id))) cpSync(join(FOLDER, id), join(FOLDER, to), { recursive: true });
    save(to, { ...f, id: to, from: id, made: new Date().toISOString(), state: s });
    scheme(to);
    return { view: view(to) };
  }
  function reveal(s, w) { for (const [id, t] of Object.entries(w.things)) s.things[id] ??= structuredClone(t); s.deep = true; }
  /** A game begun before its depths were written, or whose writing failed, gets them now. */
  async function deepened(id) {
    const { world, state } = read(id);
    if (state.deep || state.phase === 'over') return;
    if (world.deep) change(id, (s) => { reveal(s, world); }); else await deepen(id);
  }
  /** Asks by which signs one will know that the aim is reached, and writes them into s. wish: what the player wants to be different. */
  async function askSigns(s, { wish = '', reached = 0 } = {}) {
    let input = { world: about(s), ...player(s), ...several(s), aim: s.aim.text, things: sheet(s, undefined, { open: true }), ...(s.scene ? { scene: s.scene.text } : {}), ...past(s), ...(signsOf(s).length ? { before: signsOf(s).map((g) => ({ text: g.text, ...(g.when ? { when: g.when } : {}), ...(g.done ? { there: true } : {}), ...(g.lost ? { impossible: true } : {}) })) } : {}), ...(wish ? { wish } : {}), ...(reached ? { reached } : {}) };
    const { aim } = s;
    for (let again = false; ; again = true) {
      const got = neat(await llm.json('signs', input)), problems = R.readSigns(structuredClone(s), got, { reached });
      if (problems.length && !again) { input = { ...input, problems, answer: got }; continue; }
      if (problems.length) console.error(`signs: ${problems.join('; ')}`);
      R.readSigns(s, got, { reached });
      if (s.aim === aim) no(tr`Die Spielleitung hat die Zeichen für dein Ziel nicht zu Ende geschrieben. Bitte noch einmal.`);
      return got;
    }
  }
  /** Before anybody acts it is settled how one knows that the aim is reached, and what lies hidden behind it. */
  function signed(id) {
    return once(marks, id, async () => {
      await deepened(id);
      const s = stateOf(id), { text } = s.aim;
      if (signsOf(s).length) return;
      const got = await askSigns(s);
      change(id, (x) => { if (x.aim.text === text && !signsOf(x).length) R.readSigns(x, got); });
    });
  }
  const worldFor = (w, drawn, id, look, land) => ({ id, land: landOf(w, land), title: w.title, style: styleFor(look, w.title), about: w.about, stakes: w.stakes, you: w.you, aims: w.aims, map: Boolean(w.map), drawn, things: Object.values(w.things).filter((t) => t.known).map((t) => ({ id: t.id, kind: t.kind, name: t.name, text: t.text, force: t.force, price: t.price, side: t.side, ...(t.plan ? { plan: t.plan.text } : {}) })) });
  function made({ key, id }) {
    if (id) { const f = read(id); return { state: 'ready', world: worldFor(f.world, f.drawn, id, f.look, f.land) }; }
    const job = jobs.get(key) ?? no(tr`Diese Welt ist nicht mehr in Arbeit.`);
    if (job.state === 'ready') return made({ id: job.id });
    if (job.state === 'failed') return { state: 'failed', error: job.error };
    const d = neat(job.draft), text = (v) => (typeof v === 'string' ? v : '');
    // The last thing is still being written.
    return { state: 'writing', world: { title: text(d.title), ...(d.about ? { style: styleFor(d.look, text(d.title)) } : {}), about: text(d.about), stakes: text(d.stakes), things: listOf(d.things).slice(0, d.aims ? undefined : -1).filter((t) => text(t?.name)).map((t) => ({ id: text(t.id), kind: text(t.kind), name: t.name, text: text(t.text), force: text(t.force), price: text(t.price), side: text(t.side), ...(t.plan ? { plan: text(t.plan.text ?? t.plan) } : {}) })) } };
  }

  /** Begins a game in a world. If somebody already plays in it, the new game is a copy. */
  const entering = new Map();
  function begin(body) {
    // A second click means the same game and not a second one.
    const key = JSON.stringify([body.id, body.people, body.aim]), was = entering.get(key);
    if (was) return was;
    const job = enter(body);
    entering.set(key, job);
    job.catch(() => {}).finally(() => { const t = setTimeout(() => entering.delete(key), 3000); t.unref?.(); });
    return job;
  }
  async function enter({ id, people, aim }) {
    const who = listOf(people);
    words(aim) || no(tr`Was willst du erreichen? Ein Satz genügt.`);
    await chart(id);
    await grounded(id);
    const file = read(id);
    if (who.length > 4 || who.length === 1 || new Set(who).size < who.length) no(tr`Es spielen eine bis vier Personen.`);
    const state = R.begin(file.world, { people: who, seed: seed() });
    Object.assign(state, { look: { style: styleFor(file.look, file.world.title), start: styleFor(file.look, file.world.title), wanted: 0, signs: [] }, secrets: {}, talk: [], phase: 'aim' });
    R.setAim(state, words(aim));
    let to = id;
    if (file.state) { to = nameFor(file.world.title); if (existsSync(join(FOLDER, id))) cpSync(join(FOLDER, id), join(FOLDER, to), { recursive: true }); }
    save(to, { ...file, id: to, made: new Date().toISOString(), state });
    llm.warm?.(['open', 'hear', 'tell']);
    return { view: view(to) };
  }

  // During a game.

  /** What not paying does, and why somebody can die of it. */
  const refusedFor = (s) => { const op = R.unpaid(s, s.demand.id), says = sayOp(asSeen(s), op, true); return op.do === 'crack' && seenBy(s.things[op.id]).cracks ? tr`${says} Es wäre der zweite Riss.` : says; };
  function view(id, who) {
    const f = read(id), { state: s, drawn } = f;
    // A window that has fallen behind must not open what belongs to somebody who is not alone now.
    if (who && s?.players.includes(who) && !(s.phase === 'alone' && s.waiting.includes(who))) who = undefined;
    if (!s) no(tr`Dieses Spiel hat noch nicht begonnen.`);
    if (s.rules !== R.RULES) no(tr`Dieses Spiel hat noch frühere Regeln. Auf der ersten Seite geht es als Kopie weiter.`);
    if (who !== undefined && !s.players.includes(who)) no(tr`Diese Person spielt nicht mit.`);
    // A game that began before maps had a form gets one, as long as nothing has happened in it.
    if (!f.land && untouched(f)) grounded(id);
    const own = who ? s.aside[who] ?? {} : s, left = R.dead(s).filter(() => R.heirs(s).length), me = who ?? R.actor(s) ?? '';
    return {
      id, title: s.title, about: s.about, chapter: s.chapter, round: s.round, phase: s.phase, scene: s.scene, actor: R.actor(s) ?? '', drawn, land: landOf(s, f.land), ...(grounds.has(id) ? { surveying: true } : {}), style: s.look.style, ...(s.sound ? { sound: s.sound } : {}), ...(s.air ? { air: s.air } : {}), notchesDue: NOTCHES, most: who ? 1 : R.ORDERS, stake: R.STAKE,
      board: boardOf(s, who), sends: R.things(s).filter((t) => me && (who ? t.id === who : R.canSend(s, t, me))).map((t) => t.id), orders: listOf(own.orders).map((v, i, all) => weighedFor(s, v, all.slice(0, i))), ...(own.open ? { open: weighedFor(s, own.open) } : {}),
      players: s.players.map((p) => ({ id: p, name: s.things[p].name })), waiting: s.waiting ?? [], ...(s.phase === 'parry' ? { strike: struck(s) } : {}), things: R.things(s).filter((t) => R.known(t, who)).map((t) => forEyes(s, who, t)),
      ...(s.demand && s.phase === 'scene' ? { demand: { ...s.demand, refused: refusedFor(s) } } : {}), ...(listOf(s.benched).length ? { benched: s.benched.map((p) => s.things[p].name) } : {}), done: roundOf(s).map((d) => deedForEyes(s, d)), moved: ['tell', 'close'].includes(s.phase) ? listOf(s.moved) : [], late: ['tell', 'close'].includes(s.phase) ? [...listOf(s.shown), ...listOf(s.missed)] : [],
      claimed: s.claimed.includes(me), chapters: s.chapters.map((c) => ({ won: c.won, aim: c.aim, plan: c.plan, text: c.text, ...(c.secrets ? { secrets: c.secrets } : {}) })), deeds: s.deeds.filter((d) => !d.secret).map((d) => ({ round: d.round, chapter: d.chapter, who: s.things[d.unit].name, said: d.said, band: d.band, take: d.take })), told: s.told.slice(-12),
      ...(left.length && ['scene', 'years'].includes(s.phase) ? { dead: left.map((p) => ({ id: p, name: s.things[p].name })), heirs: R.heirs(s).map((t) => ({ id: t.id, name: t.name, text: t.text })) } : {}), ...(who ? { me: { id: who, name: s.things[who].name, secret: s.secrets[who] ?? '' } } : {}),
    };
  }

  /** Somebody at the table is about to be hurt. If it is done in secret, nobody hears who does it. */
  const struck = (s) => { const { v, open } = s.strikes[0], whom = R.victim(s, v); return { whom, name: s.things[whom].name, felt: v.felt, chance: 11 - v.need, open: Boolean(open), ...(open ? { by: s.things[v.unit].name, said: v.said } : {}) }; };

  // What the powers want. Each is played by a call of its own that knows only what it can see, and it is asked before the players decide.

  function powerFor(s, p) {
    const eyes = (t) => ({ id: t.id, name: t.name, owner: banner(t) || 'niemand', there: M.unitsAt(s, t.id).filter((x) => x.known).map((x) => `${x.name} (${x.id}${x.side === 'wir' ? ', wir' : ''})`) }), own = (t) => alive(t) && t.known && t.id !== p.id && banner(t) === p.id;
    const last = s.told.at(-1), step = M.stationOf(s, p, p.plan.at);
    return { world: { title: s.title, about: s.about }, you: { id: p.id, name: p.name, text: p.text, can: p.force, needs: p.price, plan: p.plan.text, at: `${p.plan.at} von ${PLAN}`, stands: s.things[p.at]?.name }, own: R.things(s).filter(own).map((t) => ({ id: t.id, name: t.name, text: t.text, ...(t.at ? { at: s.things[t.at].name } : {}) })), reach: R.reach(s, p.id).map((id) => eyes(s.things[id])), ...(last ? { last: [last.happened, last.world].filter(Boolean).join(' ') } : {}), rules: R.things(s).filter((t) => alive(t) && (t.known || t.with === p.id) && t.id !== p.id && !isPlace(t) && t.kind !== 'mensch' && (t.binds || t.with === p.id || `${t.name} ${t.text}`.includes(p.name))).map((t) => { const x = seenBy(t); return `${t.with === p.id ? (t.known ? 'Mit dir vereinbart, ' : 'Heimlich mit dir vereinbart, ') : ''}${x.name}: ${x.text}${t.with === p.id && x.cracks ? ' Diese Abmachung hat schon einen Riss.' : ''}`; }), ...(step ? { step: { ...eyes(s.things[step]), needs: R.guard(s, step) } } : {}) };
  }
  function scheme(id) {
    if (plots.has(id)) return plots.get(id);
    const s = stateOf(id), round = s.round, open = s.plot ? R.powers(s).filter((p) => !s.plot.moves[p.id]) : [];
    const job = Promise.all(open.map((p) => llm.json('power', powerFor(s, p)).then((got) => { if (existsSync(path(id))) change(id, (x) => { if (x.plot?.round === round && alive(x.things[p.id]) && x.things[p.id].plan) x.plot.moves[p.id] = R.readPlot(x, p.id, neat(got)); }); }, (err) => console.error(`power ${p.id}: ${err.message}`)))).finally(() => plots.delete(id));
    plots.set(id, job);
    return job;
  }
  /** Nobody waits long for a power. One that has not answered goes the next step of its plan or stays where it is. */
  const schemed = (id) => { let t; return Promise.race([scheme(id), new Promise((r) => { t = setTimeout(r, PATIENCE); t.unref?.(); })]).finally(() => clearTimeout(t)); };

  /** Nothing changes a round while the LLM still weighs one of its orders. */
  function free(id) { if (busy.has(id)) no(tr`Die Spielleitung ist noch mit dem letzten Satz beschäftigt.`); if (hearing.get(id)) no(tr`Die Spielleitung wiegt noch einen Befehl. Einen Augenblick.`); }
  /** One thing at a time in each game, so that no answer meets a state it was not made for. */
  async function locked(id, work) {
    free(id);
    busy.add(id);
    try { return await work(); } finally { busy.delete(id); }
  }
  /** The same for an answer that is streamed. */
  async function* alone(id, work) {
    free(id);
    busy.add(id);
    try { yield* work(); } finally { busy.delete(id); }
  }
  /** Several orders can be weighed at once, because none of them changes what holds. */
  async function* beside(id, work) {
    if (busy.has(id)) no(tr`Die Spielleitung ist noch mit dem letzten Satz beschäftigt.`);
    hearing.set(id, (hearing.get(id) ?? 0) + 1);
    try { yield* work(); } finally { const n = hearing.get(id) - 1; if (n) hearing.set(id, n); else hearing.delete(id); }
  }
  /** Streams an answer: what can be shown of it already, then the whole. */
  async function* written(task, input, show) {
    let t = '', before = '';
    for await (const part of llm.stream(task, input)) {
      t += part;
      const now = show(neat(readable(t))), key = JSON.stringify(now);
      if (key !== before) { before = key; yield { part: now }; }
    }
    try { return neat(parseAnswer(t)); } catch { const got = neat(readable(t)); if (Object.keys(got).length > 1) return got; no(tr`Das war nicht zu verstehen. Bitte noch einmal.`); }
  }
  const lined = async function* (parts) { for await (const p of parts) yield `${JSON.stringify(p)}\n`; };
  /** Once lines are on their way, a failure is one of them. */
  async function* safe(work) { try { yield* work; } catch (err) { if (err instanceof No || err.constructor.name === 'LlmError') yield { error: err.message }; else { console.error(err); yield { error: tr`Im Spiel ist etwas schiefgegangen. Gespeichert ist, was davor geschah. Bitte noch einmal versuchen.` }; } } }

  /** round: what the page shows. A page in another window may be behind, and then it must not decide anything. */
  const present = (s, round) => { if (round !== undefined && round !== s.round) no(tr`Das Spiel ist schon weiter, vielleicht in einem anderen Fenster. Hier siehst du den neuen Stand.`); };
  const mayAct = (s, who, round) => {
    present(s, round);
    if (who === undefined) { if (s.phase !== 'scene') no(tr`Gerade ist etwas anderes dran.`); if (R.dead(s).length && R.heirs(s).length) no(tr`Zuerst wählt ihr, wer weiterspielt.`); return; }
    if (s.phase !== 'alone' || !s.waiting.includes(who)) no(tr`Du bist gerade nicht allein dran.`);
  };

  /** unit: who was chosen on the map. to: the place or the person that was pointed at. about: whose order is spoken about. */
  function hear({ game, words: said, who, unit, to, about: talked, round }) {
    const text = words(said);
    if (!text) no(tr`Was soll geschehen?`);
    let s0 = stateOf(game);
    mayAct(s0, who, round);
    const me = who ?? R.actor(s0), own = who ? s0.aside[who] ?? {} : s0, thing = (id) => (typeof id === 'string' && Object.hasOwn(s0.things, id) && alive(s0.things[id]) && (R.known(s0.things[id], me) || M.rumoured(s0.things[id])) ? s0.things[id] : null);
    const v = listOf(own.orders).find((o) => o.unit === talked), doer = v ? s0.things[v.unit] : thing(unit), aimed = v ? s0.things[v.to] : thing(to);
    if (doer && !R.canSend(s0, doer, me)) no(tr`${doer.name} nimmt von dir keinen Befehl an. Reden kannst du trotzdem.`);
    // What was pointed at can be left over from a talk. The words of an order go first, if they name somebody or a place.
    const goal = aimed && (isPlace(aimed) ? aimed.id : aimed.at), place = (x) => (isPlace(thing(x)) ? x : undefined), called = (t) => ({ id: t.id, name: M.rumoured(t) ? t.heard.as : t.name });
    return lined(safe(beside(game, async function* () {
      await signed(game);
      s0 = stateOf(game);
      const ways = {};
      for (const d of s0.deeds) if (!d.secret && d.way && d.chapter === s0.chapter && !d.ruled) ways[d.way] = (ways[d.way] ?? 0) + 1;
      const input = { words: text, you: { id: me, name: s0.things[me].name }, ...(doer ? { unit: called(doer) } : {}), ...(aimed ? { to: called(aimed) } : {}), world: about(shown(s0, me)), things: sheet(shown(s0, me), me, { aloud: !who && s0.players.length > 1 }), aim: aimFor(shown(s0, me)), ...(who ? { wants: s0.secrets[me] ?? 'nichts gesagt' } : {}), scene: s0.scene.text, ...past(s0), talk: listOf(own.talk).slice(-TALK), ways, orders: listOf(own.orders).filter((o) => o !== v).map((o) => `${s0.things[o.unit].name}: ${o.understood}`), ...(who ? { secret: true, today: roundOf(s0).map((d) => deedFor(s0, d)) } : {}), ...several(s0),
        ...(s0.demand && !who ? { demand: { of: s0.demand.id, text: s0.demand.text, asks: s0.demand.says } } : {}), ...(v ? { weighed: v.raw } : {}) };
      // Both are asked at once, so that the waiting does not tell that there is something.
      const hidden = snares(s0, me), run = hidden.length ? llm.json('snare', { words: text, who: s0.things[v?.unit ?? doer?.id ?? me].name, ...(v ? { before: v.understood } : {}), ...(v ? { to: s0.things[v.to].name } : aimed ? { to: called(aimed).name } : {}), scene: s0.scene.text, snares: hidden }).catch((err) => { console.error(`snare: ${err.message}`); return {}; }) : {};
      const got = yield* written('hear', input, (g) => ({ kind: g.kind, ...(g.who && s0.things[g.who]?.known ? { who: { id: g.who, name: s0.things[g.who].name } } : g.name ? { who: { name: g.name } } : {}), says: g.says ?? g.no ?? '', understood: g.understood ?? '' }));
      const met = await run, among = (id) => hidden.some((x) => x.id === id);
      // Whoever answered did not know of it, so the answer would deny what is found.
      // Of a secret agreement only the two know, so no question finds it. It still stands in the way of a deed.
      if (s0.things[met.finds]?.with) met.finds = '';
      if (among(met.finds) && ['talk', 'look'].includes(got.kind)) Object.assign(got, { kind: 'look', says: tr`Du findest, was jemand verborgen hat.`, learn: undefined });
      const out = change(game, (s) => {
        mayAct(s, who);
        if (s.round !== s0.round) no(tr`Die Runde ist schon weiter. Sag es noch einmal.`);
        const side = who ? s.aside[who] ??= { talk: [], orders: [] } : s;
        const note = (to, says, id) => { side.talk = [...listOf(side.talk), { who: s.things[me].name, words: text, ...(to ? { to } : {}), ...(id ? { id } : {}), says }].slice(-TALK); };
        const says = line(got.says, 900);
        switch (got.kind) {
          case 'deed': {
            const mate = !who && s.players.find((p) => p !== me && line(got.understood).startsWith(`${s.things[p].name} `));
            if (mate) return { kind: 'no', says: tr`${s.things[mate].name} nimmt keinen Befehl von dir an. Bitte darum, am Tisch oder im Spiel.` };
            // Somebody else is told to do something while an order is open. That is an order of its own, and the open one holds.
            const other = v && !who && got.alters === true && got.unit !== v.unit && R.canSend(s, s.things[got.unit], me), w = other ? undefined : v;
            const raw = w ? { ...w.raw, ...(got.alters === true ? { pact: '' } : {}), ...got } : got, sent = w ? w.unit : begun(s, line(got.understood), me) ?? (R.canSend(s, s.things[got.unit], me) ? got.unit : doer?.id ?? me);
            const now = R.judge(s, { ...raw, snared: listOf(met.hurts).filter(among) }, { said: !w ? text : got.alters === true ? `${w.said} ${text}` : w.said, who: me, secret: Boolean(who), unit: who ?? sent, to: w && got.alters !== true ? w.to : place(got.to) ?? (other ? undefined : goal), stake: w?.stake ?? 0 });
            if (other && got.instead === true) side.orders = listOf(side.orders).filter((o) => o.unit !== v.unit);
            const old = !w && listOf(side.orders).find((o) => o.unit === now.unit);
            R.order(s, side.orders ??= [], { ...now, raw: { ...raw, says: undefined } }, who ? 1 : R.ORDERS);
            // What the answer grants and what the numbers say have to be read together.
            const odds = w && (now.certain || w.certain ? '' : now.need === w.need ? tr`Es bleibt bei ${11 - now.need} von 10.` : tr`Vorher ${11 - w.need} von 10, jetzt ${11 - now.need} von 10.`);
            return { kind: 'deed', unit: now.unit, says: other ? (got.instead === true ? tr`Das tut jetzt ${s.things[now.unit].name}.` : old ? tr`Das ersetzt den Befehl „${old.short}“. Jeder bekommt in einer Runde nur einen.` : tr`Das ist ein eigener Befehl. Der andere gilt weiter.`) : w ? [says, odds].filter(Boolean).join(' ') : old ? tr`Das ersetzt den Befehl „${old.short}“. Jeder bekommt in einer Runde nur einen.` : '' };
          }
          case 'claim': {
            if (got.no || !got.thing) { note('', line(got.no, 400)); return { kind: 'no', says: line(got.no, 400) || tr`Das passt nicht zu dem, was schon gilt.` }; }
            const t = R.claim(s, got.thing, { said: text, who: me });
            if (who) { Object.assign(t, { known: false, knownBy: [who], hiddenBy: who }); t.from.by = who; }
            note('', says);
            return { kind: 'claim', says, id: t.id };
          }
          case 'pay': case 'refuse': if (s.demand && !who) {
            // Thanks are an offer that costs nothing. Only a clear no is a refusal.
            const offer = [got.cost ?? []].flat(), asked = s.demand.says.join(' '), changes = got.kind === 'refuse' && got.instead === true ? null : R.answerDemand(s, got.kind === 'pay', text, got.instead === true || offer.length ? offer : undefined);
            if (!changes) return { kind: 'no', says: tr`Das ist noch kein Preis, denn auf dem Blatt kostet es dich nichts. Nenn etwas, das du hast, etwa einen Ort, Vorrat oder jemanden auf deiner Seite. Verlangt ist: ${asked}` };
            return { kind: got.kind, changes, says };
          } return { kind: 'look', says: says || tr`Gerade verlangt niemand etwas von dir.` };
          case 'aim': return { kind: 'aim', aim: line(got.aim ?? text, 300) || text };
          default: {
            const learned = R.learn(s, [among(met.finds) ? met.finds : [], got.learn].flat(2), { said: text, who: me, alone: Boolean(who) });
            const to = s.things[got.who]?.name ?? line(got.name, 48), id = to && got.kind === 'talk' && s.things[got.who] ? got.who : '';
            note(to, says, id);
            return { kind: got.kind === 'talk' ? 'talk' : 'look', says: says || tr`Darauf bekommst du keine Antwort.`, learned, ...(to && got.kind === 'talk' ? { who: { id, name: to } } : {}) };
          }
        }
      });
      if (out.id || out.learned?.length) draw(game, drawable(stateOf(game), [out.id, ...listOf(out.learned).map((c) => c.id)].filter(Boolean)));
      yield { done: out, view: view(game, who) };
    })));
  }

  /** Everybody has acted. What the powers do is decided before it is told, and only once. */
  function finish(s, steps) {
    const asked = s.demand?.id;
    s.shown = unveil(s);
    if (s.shown.length) steps.push({ shown: s.shown, board: boardOf(s) });
    s.missed = asked && s.things[asked].notches >= NOTCHES ? R.answerDemand(s, false, '') : [];
    if (s.missed.length) steps.push({ missed: s.missed, name: s.things[asked].name, at: s.things[asked].at ?? asked, board: boardOf(s) });
    s.demand = null; s.moved = [];
    if (!R.chapterOf(s)) s.moved = R.powersMove(s, (move) => steps.push({ move, board: boardOf(s) }));
    s.phase = R.chapterOf(s) ? 'close' : 'tell';
  }
  /** Whoever is dead or has changed sides attacks nobody any more. */
  const able = (s, v) => alive(s.things[v.unit]) && s.things[v.unit].side === 'wir';
  /** Carries out orders one after the other. A near miss stops it until somebody has decided. */
  function carryOut(s, side, who, steps, settled) {
    const say = (deed) => { if (!who) s.last = deed; steps.push({ deed: deedForEyes(s, deed), board: boardOf(s, who) }); };
    if (settled) say(settled);
    while (side.orders.length) {
      // Whoever is attacked at the table answers before the die falls, in secret only when everybody has had their turn, so that the moment does not tell who it was.
      if (R.victim(s, side.orders[0]) && able(s, side.orders[0])) { (s.strikes ??= []).push({ v: side.orders.shift(), ...(who ? {} : { open: true }) }); if (who) continue; s.phase = 'parry'; return; }
      const { open, deed } = R.roll(s, side.orders.shift(), die?.());
      if (open) { side.open = open; steps.push({ open: weighedFor(s, open), board: boardOf(s, who) }); return; }
      say(deed);
    }
    if (who) s.waiting = s.waiting.filter((x) => x !== who); else s.waiting = s.players.filter((p) => p !== R.actor(s) && alive(s.things[p]));
    if (s.waiting.length) s.phase = 'alone'; else afterAll(s, steps);
  }
  function afterAll(s, steps) {
    s.strikes = listOf(s.strikes).filter(({ v }) => able(s, v) && R.victim(s, v));
    if (s.strikes.length) s.phase = 'parry'; else finish(s, steps);
  }
  /** What somebody does against an attack, in their own words. Without words it only hits or fails. */
  async function parry({ game, words: said }) {
    const text = words(said), s0 = stateOf(game);
    if (s0.phase !== 'parry') no(tr`Gerade greift dich niemand an.`);
    const { whom } = struck(s0), { v } = s0.strikes[0];
    return locked(game, async () => {
      await schemed(game);
      const got = text ? neat(await llm.json('parry', { world: about(shown(s0, whom)), you: { id: whom, name: s0.things[whom].name }, attack: v.understood, noticed: s0.strikes[0].open ? v.understood : v.felt, words: text, things: sheet(shown(s0, whom), whom), scene: s0.scene.text })) : {};
      const steps = [];
      change(game, (s) => {
        const { v: order, open } = s.strikes.shift(), { deed } = R.roll(s, R.parry(order, got), die?.());
        if (open) { s.last = deed; s.phase = 'run'; }
        steps.push({ deed: { ...struckFor(s, deed, whom), ...(order.guard ? { guard: order.guard, guarded: order.guarded } : {}) }, board: boardOf(s, open ? undefined : whom), ...(open ? {} : { private: whom }) });
        if (open) carryOut(s, s, undefined, steps); else afterAll(s, steps);
      });
      llm.warm?.(['tell', 'hear', ...(stateOf(game).players.length > 1 ? ['snare'] : [])]);
      return { steps, view: view(game) };
    });
  }
  function act(id, who, work) {
    return locked(id, async () => {
      await schemed(id);
      const steps = [];
      change(id, (s) => { const side = who ? s.aside[who] ??= { talk: [], orders: [] } : s; work(s, side, steps); });
      draw(id, drawable(stateOf(id), steps.map((x) => x.deed?.found).filter(Boolean)));
      llm.warm?.(['tell', 'hear', ...(stateOf(id).players.length > 1 ? ['snare'] : [])]);
      return { steps, view: view(id, stateOf(id).phase === 'alone' && who && stateOf(id).waiting.includes(who) ? who : undefined) };
    });
  }
  /** All orders of this round, and then the powers. */
  /** units: whose orders the page shows, so that nothing is carried out that nobody saw. */
  const run = ({ game, who, round, units }) => act(game, who, (s, side, steps) => { mayAct(s, who, round); if (Array.isArray(units) && units.join() !== listOf(side.orders).map((o) => o.unit).join()) no(tr`In einem anderen Fenster sind andere Befehle gegeben worden. Hier siehst du sie jetzt. Klick noch einmal, wenn sie so geschehen sollen.`); if (!who) s.phase = 'run'; carryOut(s, side, who, steps); });
  const choose = ({ game, who, take, round }) => act(game, who, (s, side, steps) => { present(s, round); const v = side.open ?? no(tr`Es gibt gerade nichts zu entscheiden.`); side.open = null; carryOut(s, side, who, steps, R.settle(s, v, take === true ? 'both' : 'none').deed); });
  function drop({ game, who, unit, round }) { free(game); change(game, (s) => { mayAct(s, who, round); const side = who ? s.aside[who] ?? {} : s; side.orders = listOf(side.orders).filter((o) => o.unit !== unit); }); return { view: view(game, who) }; }
  function stake({ game, unit, n, round }) { change(game, (s) => { mayAct(s, undefined, round); R.stake(s, unit, n); }); return { view: view(game) }; }
  function secret({ game, who, aim, round }) { if (who === undefined) no(tr`Du bist gerade nicht allein dran.`); change(game, (s) => { mayAct(s, who, round); s.secrets[who] = line(words(aim), 300) || no(tr`Was willst du heimlich? Ein Satz genügt.`); }); return { view: view(game, who) }; }
  async function aim({ game, aim: text, round }) {
    mayAct(stateOf(game), undefined, round);
    return locked(game, async () => {
      await deepened(game);
      // The old aim stays until the new one has its signs.
      const s = stateOf(game);
      R.setAim(s, words(text));
      const got = await askSigns(s);
      change(game, (x) => { R.setAim(x, words(text)); R.readSigns(x, got); R.reprice(x); x.orders = []; });
      return { view: view(game) };
    });
  }
  /** The player says what should be different about the signs. */
  async function signs({ game, words: said, round }) {
    const wish = words(said) || no(tr`Was soll anders sein?`), s = stateOf(game);
    mayAct(s, undefined, round);
    if (!R.loose(s)) no(tr`Die Zeichen stehen fest, sobald ein Befehl ausgeführt oder ein Zeichen erreicht ist. Ein neues Ziel kannst du dir jederzeit setzen.`);
    return locked(game, async () => {
      const got = await askSigns(s, { wish });
      change(game, (x) => { R.readSigns(x, got); x.orders = []; });
      return { view: view(game) };
    });
  }
  function demand({ game, pays, round }) { free(game); const changes = change(game, (s) => { mayAct(s, undefined, round); return R.answerDemand(s, pays === true, ''); }); return { changes, view: view(game) }; }
  function takeover({ game, who, as }) { change(game, (s) => { R.takeOver(s, who, as); }); return { view: view(game) }; }
  function end({ game }) { change(game, (s) => { if (s.phase !== 'years') no(tr`Ein Spiel endet nach einem Kapitel.`); s.phase = 'over'; }); return { view: view(game) }; }

  /** What happened, what the world does and the next scene, or the end of the chapter. Can be asked for again when it failed. */
  function tell({ game }) {
    stateOf(game);
    return lined(safe((async function* () {
      // Another page may be hearing the same telling. This one waits and then reads what was told.
      while (busy.has(game)) await new Promise((r) => { setTimeout(r, 150); });
      const { phase, told } = stateOf(game);
      if (['open', 'close', 'tell'].includes(phase)) yield* alone(game, () => ({ open: opening, close: closing, tell: telling })[phase](game));
      else yield { done: { born: [], told: told.at(-1) }, view: view(game) };
    })()));
  }
  /** One for each deed of the round and then for each move, in this order. */
  const notes = (got) => listOf(got.news).map((n) => line(typeof n === 'string' ? n : n?.text, 70));
  /** Who died and has nobody to go on with waits, and comes back as soon as there is somebody. */
  const leave = (s) => {
    const free = R.heirs(s).length, lost = free ? [] : R.dead(s);
    s.players = s.players.filter((p) => !lost.includes(p));
    s.benched = [...listOf(s.benched), ...lost];
    if (s.players.length) s.players.push(...s.benched.splice(0, Math.max(0, free - R.dead(s).length)));
  };
  async function* telling(game) {
    await deepened(game);
    const s = stateOf(game);
    const night = s.deeds.filter((d) => d.secret && d.round === s.round), done = roundOf(s), of = [...done.map((d) => d.unit), ...s.moved.map((m) => m.id)], owing = R.dueOf(s, R.actor({ ...s, round: s.round + 1 })), due = owing && seenBy(owing), rule = done.map((d) => R.ruleOf(s, d)).find(Boolean) ?? null, at = done.at(-1)?.to ?? s.things[s.players[0]]?.at;
    const input = {
      world: about(s), ...player(s), things: sheet(s, undefined, { open: true }), ...stands(s), aim: aimFor(s), scene: s.scene.text, talk: s.talk, ...past(s), deeds: done.map((d) => deedFor(s, d)), moves: s.moved.map((m) => moveFor(s, m)), brought: R.income(s), ...(s.players.length > 1 ? { next: s.things[R.actor({ ...s, round: s.round + 1 })]?.name } : {}), ...(listOf(s.missed).length ? { unpaid: s.missed.map((c) => c.says) } : {}),
      ...several(s),
      ...(night.length ? { clues: night.filter((x) => !x.seen).map((x) => shy(s, x.trace)).filter(Boolean), caught: night.filter((x) => x.seen).map((x) => ({ who: s.things[x.who].name, tried: shy(s, x.understood) || 'etwas Heimliches, und niemand weiß, was' })) } : {}),
      ...(rule ? { rule: { why: rule.why, deeds: rule.words } } : {}), ...(due ? { due: { id: due.id, name: due.name, price: due.price } } : {}), ...(R.dead(s).length ? { dead: R.dead(s).map((id) => `${s.things[id].name} ${s.things[id].gone}`) } : {}),
    };
    const got = yield* written('tell', input, (g) => ({ news: notes(g).map((text, i) => ({ of: of[i], text })).filter((n) => n.of && n.text), happened: g.happened ?? '', ...(rule && g.rule ? { rule: { name: g.rule.name ?? '', text: g.rule.text ?? '' } } : {}), world: g.world ?? '', scene: g.scene?.text ?? '', title: g.scene?.title ?? '' }));
    if ((!line(got.happened) && done.length) || (!line(got.world) && s.moved.some((m) => m.do !== 'wait')) || !line(got.scene?.text)) no(tr`Die Spielleitung hat nicht zu Ende erzählt. Bitte noch einmal.`);
    const out = change(game, (x) => {
      const r = R.nextRound(x, got, { rule, at });
      const said = notes(got), short = [...done.map((d) => ({ at: d.to, good: !['misslungen', 'eins', 'entfallen'].includes(d.band) && d.take !== 'none', text: d.short })),
        ...x.moved.map((m) => ({ at: m.to, good: !m.won, power: m.id, quiet: m.do === 'wait', text: m.name }))];
      // Whoever loads the page before having seen all of it reads what happened.
      for (const t of x.told) delete t.facts;
      x.told.at(-1).facts = { done: done.map((d) => deedForEyes(s, d)), moved: s.moved, late: [...listOf(s.shown), ...listOf(s.missed)] };
      x.told.at(-1).news = short.map((n, i) => ({ ...n, text: (said.length === short.length && said[i]) || n.text })).filter((n) => !n.quiet);
      x.talk = []; x.waiting = [];
      leave(x);
      if (!x.players.length) x.phase = 'over';
      return r;
    });
    draw(game, drawable(stateOf(game), out.born));
    if (done.length && (rule || s.round % 2 === 0)) restyle(game).catch((err) => console.error(`change: ${err.message}`));
    if (stateOf(game).phase === 'scene') scheme(game).catch(() => {});
    yield { done: { born: out.born, heard: out.heard, brought: out.brought }, view: view(game) };
  }
  async function* opening(game) {
    const s = stateOf(game);
    const ready = signed(game);
    ready.catch(() => {});
    const got = yield* written('open', { world: { ...about(s), stakes: s.stakes }, ...player(s), ...several(s), ...(s.players.length > 1 ? { next: s.things[R.actor(s)].name } : {}), things: sheet(s, undefined, { open: true }), ...stands(s), aim: s.aim.text }, (g) => ({ scene: g.scene?.text ?? '', title: g.scene?.title ?? '' }));
    // The first scene is read while the signs are written. Without them it is told once more.
    yield { part: { scene: line(got.scene?.text, 1200), title: line(got.scene?.title, 60), waits: true } };
    await ready;
    change(game, (x) => R.open(x, got));
    scheme(game).catch(() => {});
    yield { done: {}, view: view(game) };
  }
  async function* closing(game) {
    const s = stateOf(game), won = R.chapterOf(s) === 'won', plan = R.powers(s).find((p) => p.plan.at >= PLAN), mine = s.deeds.filter((d) => d.chapter === s.chapter);
    const secrets = [...Object.entries(s.secrets).map(([id, t]) => tr`${s.things[id].name} wollte heimlich: ${t}`), ...mine.filter((d) => d.secret).map((d) => `${s.things[d.who].name}: ${d.understood} (${resultOf(d, tr)})`)];
    const input = { world: about(s), ...player(s), aim: s.aim.text, ...(won ? { won: true } : { won: false, plan: plan.plan.text, by: plan.name }), ...(s.last ? { last: deedFor(s, s.last) } : {}), moves: listOf(s.moved).map((m) => moveFor(s, m)), deeds: mine.filter((d) => !d.secret).map((d) => `${s.things[d.unit].name}: „${d.said}“ (${resultOf(d)})`), things: R.things(s).filter((t) => t.known && alive(t)).map((t) => `${t.name}: ${t.text}${t.cracks ? ` (${stateWord(t)})` : ''}`), ...stands(s), lost: gone(s), ...(secrets.length ? { secrets } : {}), ...past(s), ...several(s) };
    let t = '';
    for await (const part of llm.stream('close', input)) { t += part; yield { part: { text: tidy(t) } }; }
    if (tidy(t).length < 40 || /^[[{]/.test(tidy(t))) no(tr`Die Spielleitung hat nicht zu Ende erzählt. Bitte noch einmal.`);
    change(game, (x) => {
      x.chapters.push({ won, aim: x.aim.text, plan: won ? '' : plan.plan.text, text: tidy(t), ...(secrets.length ? { secrets } : {}) });
      x.rule = roundOf(x).map((d) => R.ruleOf(x, d)).find(Boolean) ?? null;
      // Nothing between the players stays secret beyond a chapter.
      for (const y of R.things(x)) for (const p of listOf(y.past)) delete p.by;
      for (const y of R.things(x)) { delete y.veil; if (y.from) delete y.from.by; }
      for (const y of R.things(x)) if (y.hiddenBy) { y.known = true; delete y.hiddenBy; delete y.knownBy; }
      x.secrets = {}; x.talk = []; x.waiting = []; x.demand = null;
      leave(x);
      x.phase = x.players.length ? 'years' : 'over';
    });
    // Asked now, so that the next chapter opens in another hand.
    restyle(game, { years: true }).catch((err) => console.error(`change: ${err.message}`));
    yield { done: { won }, view: view(game) };
  }
  function years({ game, words: said, aim: wish }) {
    const s = stateOf(game), text = words(said), next = words(wish);
    if (s.phase !== 'years') no(tr`Das Kapitel ist noch nicht zu Ende.`);
    if (!next) no(tr`Was willst du jetzt erreichen?`);
    return lined(safe(alone(game, async function* () {
      const c = s.chapters.at(-1);
      const got = yield* written('years', { ...(s.rule ? { rule: { why: s.rule.why, deeds: s.rule.words } } : {}), words: text || 'Ein paar Wochen vergehen.', aim: next, ended: c.won ? `Das Ziel ist erreicht: ${c.aim}` : `Wahr geworden ist: ${c.plan}`, world: about(s), ...player(s), ...(s.players.length > 1 ? { next: s.things[R.actor({ ...s, round: s.round + 1 })]?.name } : {}), things: sheet(s), ...past(s), ...several(s) }, (g) => ({ passed: g.passed ?? '', scene: g.scene?.text ?? '' }));
      const changes = change(game, (x) => {
        const heirs = R.heirs(x);
        for (const id of R.dead(x)) if (heirs.length) R.takeOver(x, id, heirs.shift().id);
        const done = R.nextChapter(x, got, { aim: next, said: text, rule: x.rule });
        leave(x);
        delete x.rule;
        x.told.push({ round: x.round, chapter: x.chapter, happened: line(got.passed, 1200), world: '', scene: x.scene.text });
        x.last = null; x.moved = [];
        return done;
      });
      scheme(game).catch(() => {});
      // If this fails, the first order asks for the signs again.
      await signed(game).catch((err) => console.error(`signs: ${err.message}`));
      draw(game, drawable(stateOf(game), changes.map((x) => x.id).filter(Boolean)));
      const now = stateOf(game);
      draw(game, [`world${now.chapter}`], { name: now.title, is: `Der ganze Ort von weitem, wie er jetzt ist, nach dem, was geschah. ${now.about} ${line(got.passed, 600)}` });
      yield { done: { changes, passed: line(got.passed, 1200) }, view: view(game) };
    })));
  }
  const again = ({ game, who }) => { llm.warm?.(['hear', 'tell']); const s = read(game).state; if (s?.rules === R.RULES && s.plot && s.phase === 'scene') scheme(game).catch(() => {}); return { view: view(game, who) }; };
  const rules = () => ({ text: LANGUAGES.find(language().id)?.rules ?? RULEBOOK });

  /** The language a world was thought up in. Its games go on in it, whatever the first page speaks. */
  const languageOf = (id) => (typeof id === 'string' && ID.test(id) && existsSync(path(id)) ? LANGUAGES.find(read(id).language ?? 'de') : null);
  function wordsFor({ language: wish, game }) { const { rules: _, ...book } = languageOf(game) ?? LANGUAGES.find(wish) ?? LANGUAGES.find('en'); return book; }
  /** Chooses a language. One that nobody has used here is written by the LLM first. */
  async function speak({ language: wish }) {
    const book = await LANGUAGES.make(words(wish, 40), llm).catch((err) => { console.error(`translate: ${err.message}`); no(err.constructor.name === 'LlmError' ? err.message : tr`Diese Sprache ist nicht fertig geworden. Bitte noch einmal.`); });
    if (!book) no(tr`Welche Sprache soll es sein?`);
    return { id: book.id, name: book.name };
  }

  return { start, talk, build, made, begin, carry, view: again, hear, run, stake, choose, parry, drop, secret, aim, signs, demand, takeover, end, tell, years, rules, words: wordsFor, speak, bookFor: ({ language: wish, id, game } = {}) => languageOf(game ?? id) ?? LANGUAGES.find(wish) };
}
export { No };
