// What a player wants from the game besides living through it. A goal consists
// of conditions the rules can check at the end, and all of them must hold.

import { active, held, nameOf } from './state.js';
import { TRAITS } from './traits.js';

const count = (lo, hi) => (v) => Number.isInteger(v) && v >= lo && v <= hi;
const people = (v, ids) => Array.isArray(v) && v.length > 0 && v.every((x) => ids.has(x));

export const GOALS = {
  alive: { form: 'Liste von Personen, die am Ende leben und da sind', ok: people, met: (s, id, v) => v.every((x) => !s.people[x].gone) },
  key: { form: 'Liste von Personen, von denen eine am Ende den Schlüssel hat', ok: people, met: (s, id, v) => v.includes(s.key) },
  own: { form: '1 bis 8: so viel Eigenes mindestens', ok: count(1, 8), met: (s, id, v, own) => own >= v },
  stores: { form: '1 bis 12: so viel gemeinsamer Vorrat mindestens', ok: count(1, 12), met: (s, id, v) => s.stores >= v },
  hidden: { form: 'true: das eigene Geheimnis kennt am Ende nicht jeder', ok: (v) => v === true, met: (s, id) => !s.levers.some((l) => l.text === s.world.persons.find((p) => p.id === id).secret) },
  told: { form: '1 bis 5: so viel Verschwiegenes ist mindestens herausgekommen', ok: count(1, 5), met: (s, id, v) => s.told >= v },
  admitted: { form: '1 bis 8: so viele Fremde sind mindestens aufgenommen worden', ok: count(1, 8), met: (s, id, v) => (s.admitted ?? 0) >= v },
  captives: { form: '0 bis 5: so viele Gefangene höchstens am Ende', ok: count(0, 5), met: (s, id, v) => held(s).length <= v },
  killed: { form: '0 bis 5: so viele Tote höchstens durch dich', ok: count(0, 5), met: (s, id, v) => s.dead.filter((d) => d.by === nameOf(s, id)).length <= v },
  custom: { form: 'Liste von Haltungen, von denen eine am Ende Brauch ist', ok: (v) => Array.isArray(v) && v.length > 0 && v.every((t) => Object.hasOwn(TRAITS, t)), met: (s, id, v) => active(s).some((c) => v.some((t) => c.trait === t || c.demand.any?.includes(t))) },
};

/** For a person whose world names no goal: that something they value becomes a custom. */
export const defaultGoal = (p) => ({ text: `Am Ende ist etwas davon Brauch: ${p.likes.map((t) => TRAITS[t].noun).join(', ')}.`, when: { custom: p.likes } });

/** Whether the goal of a seat is reached. A seat may belong to somebody who is dead. */
export const met = (s, { id, goal, own }) => Object.entries(goal.when).every(([k, v]) => GOALS[k].met(s, id, v, own));
