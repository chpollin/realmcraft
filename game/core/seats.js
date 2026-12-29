// Several players at one computer. What concerns one player alone lies in
// s.players[id] and is laid open in the state only while the rules act for that
// player. All other code reads the same fields as in a game with one player and
// cannot see anybody else's. At rest the state holds the body of whoever has
// the key and the knowledge everybody shares, so what is said at the table never
// rests on what one player knows alone.

import { played, living, person, nameOf, TALKS } from './state.js';
import { defaultGoal } from './goals.js';

const PARTS = {
  body: { own: ['strain', 'strained', 'fear', 'blood'], people: ['bond', 'broke', 'drift'] },
  mind: { own: ['levers', 'secrets', 'talks', 'spoken', 'said', 'polled'], people: ['seen', 'talked', 'willed', 'secret'] },
};

function lift(s, part) {
  const pick = (from, keys) => { const o = {}; for (const k of keys) { if (from[k] !== undefined) o[k] = from[k]; delete from[k]; } return o; };
  return { ...pick(s, PARTS[part].own), people: Object.fromEntries(s.world.persons.map((p) => [p.id, pick(s.people[p.id], PARTS[part].people)])) };
}

function lay(s, { people, ...own }) {
  Object.assign(s, own);
  for (const [id, q] of Object.entries(people)) Object.assign(s.people[id], q);
}

/** Puts everything back to whom it belongs. */
export function stand(s) {
  if (!s.players || !s.me) return;
  const { me } = s;
  s.players[me].body = lift(s, 'body');
  if (s.alone) s.players[me].mind = lift(s, 'mind'); else s.table = lift(s, 'mind');
  s.people[me].hurt = s.wound;
  if (s.fallen && !s.people[me].gone) {
    s.people[me].gone = 'tot';
    s.mouths = Math.max(1, s.mouths - 1);
    s.dead.push({ id: me, name: nameOf(s, me), how: 'gestorben', round: s.round, by: '' });
  }
  Object.assign(s, { me: '', alone: false, wound: 0, fallen: 0 });
}

/** Lays open one player's side: at the table with what all know, alone with what only this player knows. */
export function sit(s, id = s.key, alone = false) {
  if (!s.players) return;
  stand(s);
  lay(s, s.players[id].body);
  lay(s, alone ? s.players[id].mind : s.table);
  if (alone) delete s.players[id].mind; else delete s.table;
  delete s.players[id].body;
  Object.assign(s, { me: id, alone, wound: s.people[id].hurt, fallen: 0 });
}

/** Does something for each player in turn, or once when there is only one. */
export function each(s, change) {
  if (!s.players) { change(); return; }
  for (const id of living(s)) { sit(s, id, true); change(); }
  sit(s);
}

const mindOf = (s, id) => s.players[id].mind ?? s;
/** How far a person nobody plays trusts a player. */
export const trust = (s, who, id) => (s.players[id].body?.people ?? s.people)[who].bond;

/** Secrets that have not come out, each with the player who keeps it. */
export function kept(s) {
  if (!s.players) return s.secrets.filter((x) => !x.out).map((x) => ({ x }));
  return living(s).flatMap((who) => mindOf(s, who).secrets.filter((x) => !x.out).map((x) => ({ x, who })));
}

const emptyMind = (s, levers = []) => ({ levers, secrets: [], talks: TALKS, people: Object.fromEntries(s.world.persons.map((p) => [p.id, { seen: {}, talked: 0, secret: false }])) });

/** A player's side of the game at the beginning. Whoever has a tie to the person played starts out closer. */
function seat(s, id) {
  const p = person(s, id);
  const people = Object.fromEntries(s.world.persons.map((q) => [q.id, { bond: q.id === id || played(s, q.id) ? 0 : Math.min(3, (q.bond ?? 0) + (q.ties?.[id] ? 1 : 0)), broke: false }]));
  return { body: { strain: 0, strained: false, fear: 0, blood: 0, people }, mind: emptyMind(s), own: 1, goal: p.goal ?? defaultGoal(p), news: [] };
}

/** Turns a new game into one for several players. */
export function seatAll(s, ids, key) {
  for (const part of ['body', 'mind']) lift(s, part);
  s.players = {};
  for (const id of ids) s.players[id] = null;
  for (const id of ids) s.players[id] = seat(s, id);
  Object.assign(s, { table: emptyMind(s), key, me: '', alone: false, step: 'open', seals: {}, past: [], hush: [], told: 0 });
  sit(s);
}

/** What a person keeps to themselves in a scene is known to whoever plays them. */
export function confide(s, { by, text }) {
  const { levers } = mindOf(s, by);
  levers.push({ id: `w${levers.length + 1}`, text, from: by, round: s.round, used: false, until: s.round + 1 });
}

/** Gives a player whose person is dead or gone somebody nobody played so far. */
export function reseat(s, from, to) {
  const old = s.players[from];
  s.past.push({ id: from, goal: old.goal, own: old.own });
  for (const x of old.mind.secrets) if (!x.out) s.hush.push(x);
  delete s.players[from];
  s.players[to] = null;
  s.players[to] = seat(s, to);
  share(s);
  if (s.now?.hidden?.by === to) confide(s, s.now.hidden);
  // Nobody comes for a life any more in whose place somebody now decides.
  s.queue = s.queue.filter((q) => q.cast?.a !== to && q.at !== from);
}

/** What has become known to all is known to each. */
export function share(s) {
  const open = s.table ?? s;
  for (const id of living(s)) {
    const mind = mindOf(s, id);
    if (mind === open) continue;
    for (const l of open.levers) {
      const own = mind.levers.find((x) => x.text === l.text);
      if (own) own.used = l.used; else mind.levers.push({ ...l, id: `w${mind.levers.length + 1}` });
    }
    for (const [who, q] of Object.entries(mind.people)) Object.assign(q.seen, (s.table?.people ?? s.people)[who].seen);
  }
}

/** Makes something known to all. */
export function publish(s, { text, from, round, until, camp, forced, lie }) {
  const { levers } = s.table;
  if (levers.some((l) => l.text === text)) return false;
  levers.push({ id: `w${levers.length + 1}`, text, from, round, used: false, ...(until ? { until } : {}), ...(camp ? { camp } : {}), ...(forced ? { forced } : {}), ...(lie ? { lie } : {}) });
  share(s);
  return true;
}
