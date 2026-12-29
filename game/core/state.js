// What the rules keep count of, and the questions every other part asks about it.

import { fill } from './deck.js';

/** Rounds before the trial unless a game is founded with another number. */
export const ROUNDS = 10;
export const TALKS = 2;
export const MAX_MOVES = 4;
export const MAX_CUSTOMS = 4;
const BOND = 4;
export const FEAR = 5;

// Circumstances of a deed that decide between readings, in words a player can be told.
export const SIGNS = {
  free: 'ohne etwas zu verlangen', demanded: 'gegen eine Leistung', alone: 'ohne die anderen zu fragen', voted: 'nach einer Abstimmung',
  overruled: 'gegen die Mehrheit', ordered: 'auf Befehl', asked: 'auf eine Bitte hin', self: 'mit eigenem Einsatz', from_self: 'aus dem Eigenen',
  from_stores: 'aus dem gemeinsamen Vorrat', from_person: 'auf Kosten einer bestimmten Person', insider: 'unter euch', outsider: 'vor den Augen der Leute von draußen',
  hid: 'im Verborgenen', told: 'vor allen ausgesprochen', worked: 'mit Arbeit als Strafe', shamed: 'mit Bloßstellung', exile: 'mit Verbannung', punished: 'mit einer Strafe',
  killed: 'mit einem Toten', tortured: 'unter Folter', looted: 'mit Beute', bound: 'mit Gefangenen',
  solo: 'du allein bist gegangen', solo_other: 'eine andere Person ging allein', together: 'ihr seid gemeinsam gegangen',
};

export const FLAGS = Object.keys(SIGNS);
export const WHENS = ['need', 'danger', 'visitors', 'culprit', 'fact', 'claim', 'promise', 'send', 'any'];

/** An error the game master can act on: the call was impossible, nothing changed. */
export class Refusal extends Error {}

export const refuse = (message) => { throw new Refusal(message); };
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} und ${names.at(-1)}`);

export const person = (s, id) => s.world.persons.find((p) => p.id === id);

export const nameOf = (s, id) => person(s, id)?.name ?? id;
export const present = (s) => s.world.persons.filter((p) => !s.people[p.id].gone).map((p) => p.id);
/** Whether one of several players plays this person. With one player nobody does, because that player stands outside the cast. */
export const played = (s, id) => Boolean(s.players) && Object.hasOwn(s.players, id ?? '');
/** Those the rules act and speak for. */
export const folk = (s) => present(s).filter((id) => !played(s, id));
/** Players still in the game, in the order of the world, so that it never matters who sat down first. */
export const living = (s) => present(s).filter((id) => played(s, id));
export const isHere = (s, id) => Boolean(s.people[id]) && !s.people[id].gone;
export const skillOf = (s, id, area) => (s.people[id]?.maimed ? 0 : person(s, id)?.skills[area] ?? 0);

/** People present to whom someone means something, by blood or otherwise. */
export const mourners = (s, id) => folk(s).filter((x) => x !== id && person(s, x).ties?.[id]);

export const active = (s) => s.customs.filter((c) => !c.broken);

/** Captives still bound. Those freed or dead stay in the list, so that the ending can name them. */
export const held = (s) => s.captives.filter((c) => !c.fate);

/** People from outside whom the rules know by name only: taken in, in bonds, or lying there without an answer. */
export const strangers = (s) => [...s.guests.filter((g) => !g.fate), ...held(s), ...(s.waiting ?? [])];

/** Sum of one lasting effect over customs and granted rights. */
export function mod(s, key) {
  let n = 0;
  for (const c of active(s)) n += (c.gift[key] ?? 0) + (c.burden[key] ?? 0);
  for (const r of s.rights) n += r.gain[key] ?? 0;
  return n;
}

export function bond(s, id, d) {
  const p = s.people[id];
  // What a player thinks of another is not for the rules to say.
  if (!p || p.gone || played(s, id)) return;
  p.bond = clamp(p.bond + d, -BOND, BOND);
}

export function bondWord(n) {
  if (n <= -3) return 'feindlich';
  if (n < 0) return 'misstrauisch';
  if (n === 0) return 'abwartend';
  return n < 3 ? 'zugewandt' : 'treu';
}

// A short game gives a debt less time, so that what is done in it still comes back.
/** Rounds until something returns, written for ten rounds. */
export const wait = (s, n) => Math.max(1, Math.ceil(n * Math.min(1, (s.rounds + 2) / 10)));
/** The round that stands where round n stands in a game of ten. */
export const at = (s, n) => Math.ceil(n * s.rounds / 10);
export const inWords = (n) => ['null', 'eine', 'zwei', 'drei', 'vier'][n];

/** How many deeds of one kind make a custom. Several players do more in fewer rounds. */
export const ripe = (s) => (s.players ? 2 : 3);

export const loadOf = (s, load) => {
  if (!load) return 0;
  // Pressure rises over the story: one more from the middle, two more before the end.
  const late = s.round >= at(s, 9) ? 2 : s.round >= at(s, 5) ? 1 : 0;
  return clamp(load.n + late + mod(s, load.area) + (load.steals ? Math.floor(s.grudge / 3) : 0), 1, 8);
};

export function obeyScore(s, id, how, area) {
  const p = s.people[id];
  const who = person(s, id);
  return (how === 'order' ? 2 + Math.floor(s.fear / 2) : 1) + p.bond + mod(s, 'obey')
    - (area === 'danger' ? 1 : 0) - (p.hurt ? 2 : 0)
    - (p.sent && p.sent === s.round - 1 ? 1 : 0)
    - (how === 'order' && who.hates.includes('commands') ? 1 : 0);
}

export const partKeys = (parts) => Object.keys(parts).map((k) => (k === 'load' ? parts.load.area : k));
export const ownSecrets = (s) => s.secrets.filter((x) => !x.out).map((x) => ({ ...x, id: `s${s.secrets.findIndex((y) => y.from === x.from && y.text === x.text) + 1}` }));

// Knowledge about a situation is stale two rounds later, a secret stays useful.
export const usable = (s, l) => !l.used && s.round <= (l.until ?? 99);

/** Captives leave the count together, freed or dead. */
export function unbind(s, fate) {
  const gone = held(s);
  s.hands = Math.max(0, s.hands - s.bound); s.mouths = Math.max(1, s.mouths - gone.length); s.bound = 0;
  for (const c of gone) Object.assign(c, { fate, until: s.round });
  return gone;
}

/** A state to change. The world never changes, so it is shared instead of copied. */
export const copy = ({ world, ...rest }) => ({ ...structuredClone(rest), world });

export const partsOf = (d) => {
  const p = ['visitors', 'culprit', 'fact', 'claim'].filter((k) => d[k]);
  if (d.load) p.push(d.load.area);
  return p;
};

export const captivesWord = (s) => { const c = held(s); return c.length === 1 ? c[0].name : 'die Gefangenen'; };
export const visitorsWord = (v) => (v?.n === 1 ? 'der Mensch vor der Tür' : 'die vor der Tür');
export const toName = (s, to) => ({ all: 'alle', visitors: s.now?.parts.visitors?.n === 1 ? s.now.parts.visitors.names?.[0] ?? 'den Menschen vor der Tür' : 'die draußen', captives: captivesWord(s), needy: 'die in Not' }[to] ?? nameOf(s, to));

/** What people from outside know about their own when nobody wrote it down for them. */
export const campLine = (s, who) => fill('{who} kennt den Weg zu {outsiders.dat} und sagt, wann dort niemand wacht.', s.world, { who });

/** What captives know about the camp outside, one sentence per group that was taken together. */
export const camps = (s) => [...new Set(held(s).map((c) => c.tells))];

export const incomeOf = (s) => Math.max(0, (s.place >= 3 ? 2 : 1) + Math.min(2, s.hands) + mod(s, 'income'));
export const upkeepOf = (s) => Math.floor(s.mouths / 6) + (s.world.hunger ?? 0);

/** Whether someone would die of what was missing. One round never injures twice. In a deadly world a wound kills sooner. */
export function dying(s, id, gap) {
  const before = s.people[id].hurt && s.people[id].hurt !== s.round;
  return Boolean((before && gap >= 2) || (s.world.deadly && (gap >= 3 || (before && gap >= 1))));
}

export function harm(s, id, gap, say) {
  const q = s.people[id];
  if (played(s, id)) s.players[id].body.strain = 3;
  if (dying(s, id, gap)) {
    s.dead.push({ id, name: nameOf(s, id), how: 'gestorben', round: s.round, by: '' }); q.gone = 'tot'; s.mouths = Math.max(1, s.mouths - 1); say(`${nameOf(s, id)} stirbt`); for (const o of present(s)) bond(s, o, -1); return; }
  q.hurt = s.round;
  say(`${nameOf(s, id)} ist verletzt oder krank`);
}
