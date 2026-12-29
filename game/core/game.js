// Rules of the game as pure functions over a plain JSON state. The game master
// (an LLM in the player's harness) translates words into moves and tells what
// comes back; it never sets a value. weigh() and act() share resolve(), so what
// was announced before a deed is what the deed does, apart from what the player
// cannot know, which weigh() names instead of giving it away.

import { ROUNDS, TALKS, refuse, clamp, nameOf, present, folk, living, played, active, held, bond, incomeOf, upkeepOf, copy, wait } from './state.js';
import { checkWorld } from './world.js';
import { nextRound } from './scenes.js';
import { foundingLaws } from './customs.js';
import { look } from './views.js';
import { seatAll, reseat, sit, stand, each, share, trust } from './seats.js';
import { aid, checkNight, night, weighNight } from './night.js';
import { resolve, understood } from './deed.js';
import { fails, conclude } from './ending.js';
import { below, seedRng } from '../../shared/rng.js';
import { TRAITS, EFFECTS } from './traits.js';

export { checkWorld } from './world.js';
export { look, fearWord } from './views.js';
export { talk } from './talk.js';
export { checkReading, propose } from './customs.js';
export { VERBS } from './deed.js';
export { NIGHT } from './night.js';
export { ROUNDS, SIGNS, FLAGS, WHENS, Refusal, present, folk, living, held, mod, bondWord } from './state.js';

export const RULES = 1;

/**
 * Begins a game. With `players`, two to four ids of persons, everybody plays one
 * of them. `key` says who speaks for the community at first and has said the wish,
 * otherwise the lot decides. `rounds` are played before the trial.
 */
export function found(world, { seed = 1, creed = '', creedTraits = [], role = '', rounds = ROUNDS, players, key } = {}) {
  const errors = checkWorld(world);
  if (errors.length) refuse(`Die Welt ist unvollständig: ${errors.join('; ')}`);
  for (const t of creedTraits) if (!TRAITS[t]) refuse(`Unbekannte Haltung ${t}. Möglich: ${Object.keys(TRAITS).join(', ')}`);
  if (!Number.isInteger(rounds) || rounds < 3 || rounds > 12) refuse('rounds liegt zwischen 3 und 12.');
  if (players !== undefined) {
    const ids = world.persons.map((p) => p.id);
    if (!Array.isArray(players) || players.length < 2 || players.length > 4 || new Set(players).size < players.length || players.some((id) => !ids.includes(id))) refuse(`players sind zwei bis vier verschiedene Personen aus: ${ids.join(', ')}`);
    if (key !== undefined && !players.includes(key)) refuse(`Den Schlüssel hat am Anfang jemand von: ${players.join(', ')}`);
  }
  const state = {
    turns: {}, raids: 0, tricked: {}, fear: 0, wound: 0, captives: [], named: 0, calm: 0, bound: 0, dead: [], blood: 0,
    rules: RULES, world, seed, rng: seedRng(seed), round: 0, rounds, phase: 'play', talks: TALKS,
    role: role || world.role, creed: { text: creed, traits: creedTraits.slice(0, 3) },
    stores: world.start?.stores ?? 7, place: world.start?.place ?? 6, mouths: world.start?.mouths ?? 12,
    hands: 0, grudge: 0, strain: 0, hunger: 0,
    people: Object.fromEntries(world.persons.map((p) => [p.id, { bond: p.bond ?? 0, hurt: 0, gone: '', sent: 0, talked: 0, seen: {}, secret: false, broke: false }])),
    guests: [], hoards: Object.fromEntries(world.persons.filter((p) => p.hoard).map((p) => [p.id, p.hoard.n])),
    marks: {}, readings: {}, customs: foundingLaws(world), rights: [], levers: [], secrets: [], promises: [], queue: [], used: [], history: [], now: null,
  };
  if (players) {
    // In the order of the world, so that the seats at the table do not matter.
    const seats = world.persons.map((p) => p.id).filter((id) => players.includes(id));
    seatAll(state, seats, key ?? seats[below(state.rng, seats.length)]);
    state.creed.by = state.key;
  }
  nextRound(state);
  return state;
}

const died = (before, after) => after.dead.length > before.dead.length;

/** The consequences that can be foreseen: of the open deed for the whole table, or of a secret one for `who` alone. */
export function weigh(state, deed, who = '') {
  if (state.phase === 'end') refuse('Die Geschichte ist zu Ende.');
  if (who) { mayAct(state, who); return weighNight(state, who, deed); }
  if (state.players && state.step !== 'open') refuse('Was heute geschieht, ist schon gesagt.');
  const r = resolve(state, deed, true);
  if (r.blocked) return { votedDown: r.blocked, note: 'So würde die Abstimmung verloren gehen. Mit override: true geschähe es trotzdem, gegen den Willen der Mehrheit.' };
  const after = r.customs;
  const strength = { spent: r.s.strain, of: 3 };
  const raisedBy = state.now.parts.load ? active(state).filter((c) => ((c.gift[state.now.parts.load.area] ?? 0) + (c.burden[state.now.parts.load.area] ?? 0)) > 0).map((c) => c.name) : [];
  const atRoundEnd = [];
  if (state.players) r.unsure.push('Was jemand von euch heimlich dazu tut oder dagegen, weiß noch niemand.');
  if (r.s.phase === 'play' && r.s.place > 0 && !r.s.fallen) passTime(r.s, atRoundEnd);
  if (r.s.place <= 0) atRoundEnd.push('Damit ist der Ort verloren, und die Geschichte endet');
  else if (r.s.phase === 'trial' && fails({ relief: r.relief, need: r.need, why: state.now.why })) atRoundEnd.push('Daran zerbricht die Gemeinschaft, und die Geschichte endet');
  else if ((!r.s.fallen || state.players) && present(r.s).length < 2) atRoundEnd.push('Damit ist kaum noch jemand da, und die Geschichte endet');
  if (r.s.fallen) atRoundEnd.push(state.players ? `Damit stirbt ${nameOf(state, state.key)}, und der Schlüssel geht an jemand anderen` : 'Damit stirbst du, und deine Geschichte endet');
  return {
    understood: understood(state, deed),
    shows: r.traits.map((t) => ({ trait: t, says: TRAITS[t].noun, time: active(state).some((c) => c.trait === t) ? 'Brauch' : `${(state.marks[t]?.length ?? 0) + 1}. Mal` })),
    foreseeable: r.changes, atRoundEnd, unsure: r.unsure, vote: r.vote, reactions: r.reactions,
    keeps: after.kept.map((c) => c.name), breaks: after.breached,
    wouldBecomeCustom: after.born, wouldOpenReadings: after.second.map((x) => x.shown),
    effort: r.need ? { needed: r.need, given: r.relief, ...(raisedBy.length ? { raisedBy } : {}) } : null,
    strength,
    ...(died(state, r.s) && state.world.omen ? { omen: state.world.omen.death } : {}),
  };
}

export function act(state, deed, said = '') {
  if (state.phase === 'end') refuse('Die Geschichte ist zu Ende.');
  const r = resolve(state, deed, false);
  if (r.blocked) {
    const s = copy(state);
    s.talks = Math.max(0, s.talks - 1);
    s.polled = s.round;
    return { state: s, out: { done: false, votedDown: r.blocked, note: 'Die Abstimmung ist verloren, es ist nichts geschehen. Etwas anderes tun oder mit override: true darüber hinweggehen.' } };
  }
  if (state.players) {
    // Said aloud, but it happens only when everybody has had a moment alone.
    const s = copy(state);
    Object.assign(s, { step: 'secret', declared: { deed, said: String(said).slice(0, 1000) }, seals: {} });
    return { state: s, out: { declared: understood(s, deed), waitingFor: living(s).map((id) => ({ id, name: nameOf(s, id) })) } };
  }
  return finish(state, r, deed, said);
}

function mayAct(s, who) {
  if (!played(s, who)) refuse(`„${who}“ wird von niemandem gespielt.`);
  if (s.people[who].gone) refuse(`${nameOf(s, who)} ist nicht mehr da. Mit takeover lässt sich jemand anderer spielen: ${folk(s).join(', ') || 'es ist niemand mehr übrig'}`);
  if (s.step !== 'secret') refuse('Zuerst wird am Tisch gesagt, was heute offen geschieht.');
  if (s.seals[who]) refuse(`${nameOf(s, who)} ist für diese Runde fertig.`);
}

/**
 * One player's moment alone ends: with a secret deed or none, and with a name
 * for the key if it should change hands. The last one to finish sets everything off.
 */
export function seal(state, who, { deed = null, key } = {}) {
  if (state.phase === 'end') refuse('Die Geschichte ist zu Ende.');
  mayAct(state, who);
  if (key !== undefined && !living(state).includes(key)) refuse(`Den Schlüssel kann haben: ${living(state).join(', ')}`);
  const s = copy(state);
  if (deed) { sit(s, who, true); checkNight(s, deed); sit(s); }
  s.seals[who] = { deed, key: key ?? s.key };
  const missing = living(s).filter((id) => !s.seals[id]);
  if (missing.length) return { state: s, out: { sealed: true, waitingFor: missing.map((id) => ({ id, name: nameOf(s, id) })) } };
  const { deed: open, said } = s.declared;
  return finish(s, resolve(s, { ...open, override: true }, false, aid(s, s.seals)), open, said);
}

/** A player whose person is dead or gone goes on as somebody nobody played so far. */
export function takeOver(state, from, to) {
  if (state.phase === 'end') refuse('Die Geschichte ist zu Ende.');
  if (!played(state, from) || !state.people[from].gone) refuse('Nur wer nicht mehr da ist, kann jemand anderen spielen.');
  if (!folk(state).includes(to)) refuse(`Zu übernehmen ist: ${folk(state).join(', ') || 'niemand mehr'}`);
  const s = copy(state);
  stand(s);
  reseat(s, from, to);
  sit(s);
  return { state: s, out: { plays: nameOf(s, to), was: nameOf(s, from) } };
}

/**
 * Whoever has the key may hand it on. Otherwise it changes hands when more than
 * half of all want the same other person: players by their ballot, everybody
 * else by whom they trust most, or for the holder if they fear the holder.
 */
function passKey(s, seals) {
  const up = living(s);
  const before = s.key;
  const here = up.includes(before);
  const liking = (who, id) => trust(s, who, id);
  let next = here ? seals[before]?.key ?? before : '';
  if (!up.includes(next)) next = here ? before : '';
  if (here && next === before) {
    const votes = up.filter((id) => id !== before).map((id) => seals[id]?.key ?? before);
    for (const who of folk(s)) {
      const top = Math.max(...up.map((id) => liking(who, id)));
      const best = up.filter((id) => liking(who, id) === top);
      votes.push(s.fear >= 3 || best.length > 1 ? before : best[0]);
    }
    next = up.find((id) => id !== before && votes.filter((v) => v === id).length * 2 > votes.length + 1) ?? before;
  } else if (!here) {
    const sum = (id) => folk(s).reduce((n, who) => n + liking(who, id), 0);
    next = up.reduce((best, id) => (sum(id) > sum(best) ? id : best));
  }
  if (next === before) return '';
  stand(s);
  s.key = next;
  sit(s);
  return `${nameOf(s, next)} hat nun den Schlüssel`;
}

function finish(state, r, deed, said) {
  const { s } = r;
  if (deed.moves.some((m) => m.do === 'vote')) s.polled = 0;
  let clues;
  if (s.players) {
    for (const l of s.levers.slice(state.levers.length)) if (!l.lie) s.told += 1;
    // How the people took the open deed was plain to see.
    for (const id of living(s)) for (const x of folk(s)) for (const t of r.noticed) if (s.people[x].seen[t] !== undefined && s.players[id].mind) s.players[id].mind.people[x].seen[t] = s.people[x].seen[t];
    share(s);
    clues = night(s, s.seals, living(state), (t) => r.changes.push(t));
  }
  const record = { round: s.round, ...(s.players ? { by: nameOf(s, state.key), clues } : {}), situation: s.now.text, id: s.now.id, said: String(said).slice(0, 1000), moves: deed.moves, traits: r.traits, flags: r.flags, changes: r.changes, customs: r.customs, grudge: s.grudge - state.grudge, told: '' };
  s.history.push(record);
  const wasTrial = s.phase === 'trial';
  const alive = s.players ? living(s).length > 0 : !s.fallen;
  if (!wasTrial && s.place > 0 && alive) {
    passTime(s, r.changes);
    const passed = s.players && passKey(s, s.seals);
    if (passed) r.changes.push(passed);
  }
  if (s.players) Object.assign(s, { step: 'open', declared: null, seals: {} });
  const out = { done: true, ...(clues ? { by: record.by, clues } : {}), round: record.round, happened: r.changes, shows: r.traits.map((t) => TRAITS[t].noun), vote: r.vote, reactions: r.reactions, customs: r.customs, ...(died(state, s) && s.world.omen ? { omen: s.world.omen.death } : {}) };
  if (wasTrial || !alive || s.place <= 0 || present(s).length < 2) {
    s.phase = 'end';
    if (!alive) s.fallen = s.round;
    s.ending = conclude(s, record, wasTrial ? { relief: r.relief, need: r.need, why: state.now.why } : null);
    s.now = null;
    out.ending = s.ending;
  } else {
    nextRound(s);
    out.next = look(s);
  }
  return { state: s, out };
}

function passTime(s, changes) {
  const say = (t) => changes.push(t);
  const net = incomeOf(s) - upkeepOf(s);
  s.stores += net;
  if (net) say(`Vorrat ${net > 0 ? '+' : '−'}${Math.abs(net)}: was hereinkommt und was alle verbrauchen`);
  if (s.stores <= 0) {
    s.hunger = s.stores < 0 ? s.hunger + 1 : s.hunger;
    if (s.stores < 0) { say('Es reicht nicht für alle'); for (const id of folk(s)) bond(s, id, -1); if (s.world.deadly) { s.mouths = Math.max(1, s.mouths - 2); s.dead.push({ name: 'zwei, die nichts mehr bekamen', how: 'gestorben, weil es nicht reichte', round: s.round, by: '' }); say('Zwei sterben daran'); } }
    s.stores = 0;
  } else s.hunger = 0;
  s.stores = Math.min(12, s.stores);
  if (s.round % wait(s, 3) === 0) { s.place -= 1; say('Der Ort nutzt sich ab (−1)'); }
  s.rights = s.rights.filter((x) => x.free || !s.people[x.who]?.gone);
  for (const x of s.rights) if (!x.free && s.round > x.round && (s.round - x.round) % wait(s, 3) === 0 && s.stores > 0) { s.stores -= 1; say(`Vorrat −1: das Recht von ${nameOf(s, x.who)}`); }
  const lasting = [...active(s), ...s.rights.map((x) => ({ name: x.what, born: x.round, gift: x.gain, burden: {} }))];
  for (const c of lasting) {
    if (c.born === s.round || (s.round - c.born) % wait(s, 3)) continue;
    for (const side of [c.gift, c.burden]) for (const [k, n] of Object.entries(side)) {
      if (!EFFECTS[k].slow) continue;
      if (k === 'bond') each(s, () => { for (const id of folk(s)) bond(s, id, n); });
      else if (k === 'place') s.place = clamp(s.place + n, 0, 8);
      else if (k === 'grudge') s.grudge = Math.max(0, s.grudge + n);
      else s.mouths = Math.max(1, s.mouths + n);
      say(`Durch „${c.name}“: ${EFFECTS[k].text(n)}`);
    }
  }
  const aimed = () => (s.players ? { at: s.me } : {});
  for (const id of folk(s)) if (s.people[id].hurt && s.round - s.people[id].hurt >= wait(s, 3)) s.people[id].hurt = 0;
  each(s, () => {
    for (const id of folk(s)) {
      const q = s.people[id];
      if (q.bond <= -3 && !q.broke) { q.broke = true; s.queue.push({ id: 'q_break', due: s.round + 1, cast: { a: id }, cause: q.drift ?? [], ...aimed() }); }
    }
  });
  for (const p of s.promises) if (!p.done && s.people[p.to]?.gone) p.done = 'verfallen';
  each(s, () => {
    if (s.wound && s.round - s.wound >= wait(s, 3)) { s.wound = 0; say(s.players ? `Die Wunde von ${nameOf(s, s.me)} ist verheilt` : 'Deine Wunde ist verheilt'); }
    // Fear fades without blood, but not altogether while people are held in bonds.
    if (s.fear > (held(s).length ? 1 : 0) && s.round - s.blood >= wait(s, 2)) s.fear -= 1;
  });
  if (held(s).length && !s.queue.some((q) => q.id === 'q_rising')) s.queue.push({ id: 'q_rising', due: s.round + wait(s, 3) + s.calm, cause: [...new Set(held(s).map((c) => c.round))] });
  s.calm = 0;
  // Loyalty that rests on fear is hollow. Someone who hates the player waits for the night.
  each(s, () => {
    if (s.fear < 2 || s.queue.some((q) => ['q_plot', 'q_revenge'].includes(q.id) && q.at === aimed().at)) return;
    const mark = (id) => `plot_${id}${s.players ? `_${s.me}` : ''}`;
    const foe = folk(s).filter((id) => s.people[id].bond <= -2 && !s.used.includes(mark(id))).sort((x, y) => s.people[x].bond - s.people[y].bond)[0];
    // Everyone who hates the player tries it once, so enemies kept close stay dangerous.
    if (foe) { s.used.push(mark(foe)); s.queue.push({ id: 'q_plot', due: s.round + wait(s, 2), cast: { a: foe }, ...aimed(), cause: s.history.filter((h) => h.traits.includes('harms')).map((h) => h.round) }); }
  });
  each(s, () => {
    if (!s.strained) s.strain = Math.max(0, s.strain - 1);
    s.strained = false;
  });
  if (s.grudge >= 5 && !s.queue.some((q) => q.id === 'q_raid')) { s.queue.push({ id: 'q_raid', due: s.round + 1, cause: s.history.filter((h) => h.grudge > 0).map((h) => h.round) }); s.grudge = 2; say('Der Groll draußen ist so groß, dass sie wiederkommen werden'); }
}

/** The deeds behind a custom, in the player's own words. */
export function trace(s, id) {
  const c = s.customs.find((x) => x.id === id) ?? refuse(`Diesen Brauch gibt es nicht. Vorhanden: ${s.customs.map((x) => x.id).join(', ') || 'keiner'}`);
  return {
    name: c.name, law: c.law, born: c.born, broken: c.broken, firstSaidBy: c.by ? nameOf(s, c.by) : '', line: c.line,
    decidedBy: c.because, deeds: c.deeds.map((r) => { const h = s.history.find((x) => x.round === r); return { round: r, situation: h?.situation, ...(h?.by ? { by: h.by } : {}), said: h?.traits.includes(c.trait) || !h?.cameOut ? h?.said : h.cameOut, moves: h?.moves.map((m) => m.do) }; }),
    since: s.history.filter((h) => h.round > c.born && [...h.customs.kept, ...h.customs.breached].some((x) => x.id === c.id)).map((h) => ({ round: h.round, kept: h.customs.kept.some((x) => x.id === c.id) })),
  };
}

/** Keeps the game master's telling of a finished round for the chronicle. */
export function record(state, round, text) {
  const s = copy(state);
  if (round === 0) { s.opening = String(text).slice(0, 4000); return { state: s, out: { recorded: 0 } }; }
  const h = s.history.find((x) => x.round === round) ?? refuse(`Runde ${round} ist noch nicht gespielt.`);
  h.told = String(text).slice(0, 4000);
  return { state: s, out: { recorded: round } };
}
