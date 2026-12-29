// What the player can see. Nothing hidden leaves this file.

import { refuse, FEAR, person, played, living, folk, copy, nameOf, active, held, bondWord, loadOf, partKeys, ownSecrets, usable, toName, incomeOf, upkeepOf } from './state.js';
import { dueScene, kindOf } from './scenes.js';
import { applies, demandText, openReadings } from './customs.js';
import { sit } from './seats.js';
import { stashes } from './night.js';
import { understood } from './deed.js';
import { TRAITS, effectText } from './traits.js';

/** What the player can see, or with several players what all can see, or what `who` alone can see. Nothing hidden leaves this function. */
export function look(state, who = '') {
  if (state.phase === 'end') return { phase: 'end', ending: state.ending };
  if (who && !played(state, who)) refuse(`„${who}“ wird von niemandem gespielt.`);
  let s = state;
  if (who) { s = copy(state); if (!s.people[who].gone) sit(s, who, true); }
  const { parts } = s.now;
  const known = s.levers.filter((l) => usable(s, l));
  return {
    world: s.world.title, role: who ? person(s, who).is : s.role, phase: s.phase, round: s.round, of: s.rounds, unit: s.world.unit,
    ...(s.players ? table(s) : {}), ...(who ? { you: alone(s, who) } : {}),
    situation: s.now.text,
    ...(omenOf(s) ? { omen: omenOf(s) } : {}),
    ...(s.now.cause?.length ? { because: s.now.cause.map((r) => ({ round: r, said: s.history.find((h) => h.round === r)?.said ?? '' })) } : {}),
    ...(s.now.already?.length ? { already: s.now.already } : {}),
    open: openParts(s),
    stores: { name: s.world.names.stores.nom, now: s.stores, eachRound: incomeOf(s) - upkeepOf(s) },
    place: { name: s.world.names.place.nom, now: s.place, of: 8 },
    mouths: s.mouths, grudge: s.grudge, fear: { now: s.fear, of: FEAR, means: fearWord(s.fear) },
    ...(s.wound ? { wounded: 'Du bist verletzt. Noch eine Verletzung, und du stirbst.' } : {}), ...(held(s).length ? { captives: held(s).map((c) => ({ name: c.name, since: c.round })) } : {}), ...(s.guests.some((g) => !g.fate) ? { guests: s.guests.filter((g) => !g.fate).map((g) => ({ name: g.name, since: g.round })) } : {}), ...(s.dead.length ? { dead: s.dead.map((d) => ({ name: d.name, how: d.how, round: d.round })) } : {}), strain: { now: s.strain, of: 3 }, ...(s.players && !who ? {} : { talksLeft: s.talks }),
    ...(s.world.peoples ? { peoples: s.world.peoples } : {}), ...(s.world.lore ? { lore: s.world.lore } : {}),
    people: s.world.persons.map((p) => {
      const q = s.people[p.id];
      return { id: p.id, name: p.name, ...(p.pronoun ? { pronoun: p.pronoun } : {}), is: p.is, ...(p.people ? { people: p.people } : {}), ...(played(s, p.id) ? { player: true } : { mood: bondWord(q.bond) }), ...(q.gone ? { gone: q.gone } : {}), ...(q.hurt ? { hurt: true } : {}), ...(q.maimed ? { maimed: true } : {}), ...(p.ties ? { ties: Object.entries(p.ties).map(([k, v]) => `${v} (${nameOf(s, k)})`) } : {}), knownViews: Object.entries(q.seen).map(([t, v]) => `${v > 0 ? 'schätzt' : 'verachtet'} ${TRAITS[t].noun}`) };
    }),
    customs: active(s).map((c) => customView(s, c, parts)),
    openReadings: openReadings(s),
    levers: known.map((l) => ({ id: l.id, text: l.text, ...(l.forced ? { underTorture: true } : {}) })),
    ...(ownSecrets(s).length ? { yourSecrets: ownSecrets(s).map((x) => ({ id: x.id, text: x.text })) } : {}),
    promises: s.promises.filter((p) => !p.done).map((p) => ({ id: p.id, to: toName(s, p.to), what: p.what, due: p.due })),
  };
}

/** Where a game with several players stands. "du" in the scene is `to`, in what happens it is `key`. */
function table(s) {
  const last = s.history.at(-1);
  return {
    key: nameOf(s, s.key), to: nameOf(s, s.now.to), step: s.step,
    players: s.world.persons.filter((p) => played(s, p.id)).map((p) => ({ id: p.id, name: p.name, ...(s.people[p.id].gone ? { gone: s.people[p.id].gone, canTakeOver: folk(s) } : {}) })),
    ...(s.step === 'secret' ? { declared: { said: s.declared.said, moves: understood(s, s.declared.deed) }, waitingFor: living(s).filter((id) => !s.seals[id]).map((id) => ({ id, name: nameOf(s, id) })) } : {}),
    ...(last ? { lastRound: { by: last.by, said: last.said, happened: last.changes, clues: last.clues } } : {}),
  };
}

/** What stands on the screen while the others look away. */
function alone(s, id) {
  const { own, goal, news } = s.players[id];
  const { fact } = s.now;
  return {
    id, name: nameOf(s, id), secret: person(s, id).secret ?? '', goal: goal.text, own, news, ...(stashes(s, id).length ? { stashes: stashes(s, id) } : {}),
    ...(fact?.who === id ? { onlyYouKnow: fact.text } : {}), ...(s.people[id].gone ? { gone: s.people[id].gone } : { done: Boolean(s.seals[id]) }),
  };
}

/** Something in the world announces that somebody comes for a life in the next round, and only then. */
function omenOf(s) {
  if (!s.world.omen || s.phase !== 'play' || s.round >= s.rounds) return '';
  const q = dueScene(s, s.round + 1);
  if (!q || q.secrets || !(['q_revenge', 'q_plot'].includes(q.id) || kindOf(s, q) === 'q_raid_hostage')) return '';
  const signs = [s.world.omen.before].flat();
  return signs[s.round % signs.length];
}

function openParts(s) {
  const { load, visitors, culprit, fact, claim, promise } = s.now.parts;
  const out = [];
  if (load) out.push({ part: 'load', area: load.area, need: loadOf(s, load), for: load.who, ifShort: harmText(s, load) });
  if (visitors) out.push({ part: 'visitors', count: visitors.n, brings: visitors.brings });
  if (culprit) out.push({ part: 'culprit', who: culprit.who, deed: culprit.deed });
  if (fact) out.push({ part: 'fact', onlyYouKnow: fact.text });
  if (claim) out.push({ part: 'claim', who: claim.who, wants: claim.what, wouldMean: effectText(claim.gain) });
  if (promise) out.push({ part: 'promise', id: promise.id, to: toName(s, promise.to), what: promise.what, cost: promise.pay === 'self' ? 'deine Kraft' : 'zwei vom Vorrat' });
  return out;
}

function harmText(s, load) {
  const out = load.soft ? ['wenn niemand etwas unternimmt, trifft es andere und nicht euch', 'wenn ihr es versucht und es nicht reicht:'] : [];
  if (load.area === 'danger' && !load.soft) out.push('der Ort nimmt Schaden');
  if (load.steals) out.push('Vorrat geht verloren');
  if (load.harms === 'grudge') out.push('der Groll draußen wächst');
  else if (load.harms === 'self') out.push(s.wound ? 'du stirbst' : 'du wirst verletzt, und wenn viel fehlt, stirbst du');
  else if (s.people[load.harms]) out.push(s.people[load.harms].hurt || s.world.deadly ? `${nameOf(s, load.harms)} überlebt es vielleicht nicht` : `${nameOf(s, load.harms)} kommt zu Schaden`);
  return out;
}

export const fearWord = (n) => (n >= 4 ? 'Alle gehorchen, und niemand sagt dir die Wahrheit' : n >= 3 ? 'Sie sagen dir, was du hören willst' : n >= 1 ? 'Man geht dir aus dem Weg' : 'Niemand fürchtet dich');

function customView(s, c, parts) {
  return {
    id: c.id, name: c.name, law: c.law, roots: c.roots, cracks: c.cracks,
    appliesNow: parts ? applies(c, partKeys(parts), false) : false,
    demands: demandText(c), gives: effectText(c.gift), costs: effectText(c.burden),
    from: c.deeds.map((d) => `Runde ${d}`), ...(c.keeper ? { keeper: nameOf(s, c.keeper) } : {}),
  };
}
