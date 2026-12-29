// Which situation comes next, who stands in it, and what comes out or comes back.

import { TALKS, FEAR, person, nameOf, present, folk, living, played, skillOf, mourners, active, held, mod, bond, partsOf, at } from './state.js';
import { confide, sit, each, kept, share } from './seats.js';
import { weighCustoms } from './customs.js';
import { below, pickWeighted } from '../../shared/rng.js';
import { OPPOSITE } from './traits.js';
import { DECK, NAMES, fill } from './deck.js';

// Ways in which someone breaks with the player, each at most once before they repeat.
const FAMILIES = {
  q_break: ['q_break', 'q_break_idle', 'q_break_lock'], q_raid: ['q_raid', 'q_raid_fire', 'q_raid_hostage'],
  q_plot: ['q_plot', 'q_plot_cup'], q_revenge: ['q_revenge', 'q_revenge_open'], q_rising: ['q_rising', 'q_rising_door', 'q_rising_still'],
};

function castFor(s, rule, taken) {
  if (s.people[rule] && !s.people[rule].gone && !taken.includes(rule)) return rule;
  // A part goes to somebody the rules may speak for, and to a player only when nobody else is left.
  const free = (all) => all.filter((id) => id !== s.key && !taken.includes(id));
  const ids = [free(folk(s)), free(present(s)), present(s).filter((id) => !taken.includes(id))].find((x) => x.length) ?? [];
  if (!ids.length) return null;
  const [key, arg] = String(rule).split(':');
  const best = (score) => {
    const top = Math.max(...ids.map(score));
    const tied = ids.filter((id) => score(id) === top);
    return tied[below(s.rng, tied.length)];
  };
  if (key === 'low') return best((id) => -s.people[id].bond);
  if (key === 'high') return best((id) => s.people[id].bond);
  if (key === 'hurt') return best((id) => (s.people[id].hurt ? 1 : 0));
  if (key === 'likes') return best((id) => (person(s, id).likes.includes(arg) ? 1 : 0));
  if (key === 'strong') return best((id) => skillOf(s, id, arg));
  return ids[below(s.rng, ids.length)];
}

function fits(s, d) {
  if (d.queued || s.used.includes(d.id) || s.round < at(s, d.min ?? 1) || s.round > at(s, d.max ?? 99)) return false;
  // With several players all read the same scene, and nobody is judge in their own cause.
  if (s.players && (d.alone || [d.culprit?.who, d.claim?.who].some((x) => x && (d.cast?.[x] ?? x) === s.key))) return false;
  // A situation written for certain people needs them to be there.
  if (Object.values(d.cast ?? {}).some((c) => s.people[c]?.gone)) return false;
  const w = d.when ?? {};
  if (w.custom && !active(s).some((c) => c.trait === w.custom)) return false;
  if (w.storesBelow !== undefined && s.stores >= w.storesBelow) return false;
  if (w.grudge !== undefined && s.grudge < w.grudge) return false;
  if (w.mouths !== undefined && s.mouths < w.mouths) return false;
  if (w.fear !== undefined && s.fear < w.fear) return false;
  if (w.captives !== undefined && held(s).length < w.captives) return false;
  return true;
}

/** The director prefers situations that put existing customs to the test. */
function tension(s, d) {
  const parts = partsOf(d);
  const hit = active(s).filter((c) => parts.includes(c.when));
  let t = d.weight ?? 1;
  // What was written for this world goes before what would fit anywhere, or a short game shows nothing of the world.
  if (s.world.situations?.some((x) => x.id === d.id)) t += 4;
  t += 6 * hit.length;
  // Situations in which an open reading can be decided come first, so customs arise early enough to be lived with.
  // Effort is left out, because it would turn every open reading into another danger.
  if (relevantTraits({ ...d, load: undefined }).some((x) => s.readings[x])) t += 3;
  const demands = hit.flatMap((c) => c.demand.any ?? []);
  if (demands.some((x) => (OPPOSITE[x] ?? []).some((o) => demands.includes(o) || hit.some((c) => c.demand.not?.includes(x))))) t += 6;
  return t;
}

export function relevantTraits(parts) {
  const by = {
    load: ['feeds_need', 'asks_return', 'looks_away', 'goes_first', 'commands', 'consults', 'spends_people'],
    visitors: ['opens', 'closes', 'asks_return', 'feeds_need', 'harms'], culprit: ['punishes', 'forgives', 'asks_return', 'harms'],
    fact: ['conceals', 'reveals'], claim: ['favours', 'levels', 'consults', 'commands'], promise: ['keeps_word', 'breaks_word'],
  };
  return Object.keys(parts).filter((k) => parts[k]).flatMap((k) => by[k] ?? []);
}

function stage(s, scene, { cast = {}, note = '', custom, cause = [], at: to = s.key } = {}) {
  const bound = held(s);
  // One captive reads differently from several.
  const d = scene.one && bound.length === 1 ? { ...scene, ...scene.one } : scene;
  const who = { ...cast };
  for (const [slot, rule] of Object.entries(d.cast ?? {})) {
    if (!who[slot]) who[slot] = castFor(s, rule, [...Object.values(who), to]) ?? Object.values(who)[0];
  }
  const names = Object.fromEntries(Object.entries(who).map(([k, id]) => [k, nameOf(s, id)]));
  if (bound.length) names.c = bound[(s.turns.q_rising ?? 0) % bound.length].name;
  const say = (t) => fill(t, s.world, names, note);
  // A slot of the cast or, in a world's own situations, a person by id. The one with the key is the one who acts.
  const at = (x) => { const id = who[x] ?? x; return id === 'self' && to !== s.key ? to : id === s.key && s.players ? 'self' : id; };
  const raw = (t) => { const x = say(t); return t[0] === '{' ? x : t[0] + x.slice(1); };
  const now = { id: d.id, text: say(d.text), cast: who, parts: {}, cause, ...(s.players ? { to } : {}) };
  if (d.load) now.parts.load = { ...d.load, who: raw(d.load.who ?? 'alle'), harms: at(d.load.harms) };
  if (d.visitors) now.parts.visitors = { ...d.visitors, brings: raw(d.visitors.brings), names: nameVisitors(s, d.visitors), ...(d.visitors.tells ? { tells: say(d.visitors.tells) } : {}) };
  if (d.culprit) now.parts.culprit = { who: at(d.culprit.who), deed: raw(d.culprit.deed), leaves: Boolean(d.culprit.leaves) };
  if (d.fact) now.parts.fact = { text: say(d.fact.text), sting: at(d.fact.sting ?? 'all') };
  if (d.claim) now.parts.claim = { who: at(d.claim.who), what: raw(d.claim.what), gain: d.claim.gain ?? {}, ...(d.claim.once ? { once: true } : {}), ...(d.claim.frees ? { frees: true } : {}), ...(d.claim.all ? { all: true } : {}), ...(d.claim.custom ? { custom } : {}) };
  // Nobody grants a wish to themselves or passes judgement on themselves.
  if (s.players) for (const k of ['claim', 'culprit']) if (now.parts[k] && !s.people[now.parts[k].who]) delete now.parts[k];
  if (d.hidden) now.hidden = { by: who[d.hidden.by] ?? d.hidden.by, text: say(d.hidden.text) };
  if (s.players) deal(s, now);
  return now;
}

/** With several players a fact belongs to one of them, and no view for all mentions it. */
function deal(s, now) {
  const { fact } = now.parts;
  if (fact) {
    const up = living(s);
    now.fact = { ...fact, who: up.includes(fact.sting) ? fact.sting : up[below(s.rng, up.length)] };
    delete now.parts.fact;
  }
  if (now.hidden && played(s, now.hidden.by)) confide(s, now.hidden);
}

/** Names for people from outside. Whoever was taken captive keeps a name nobody else gets. */
function nameVisitors(s, v) {
  const names = [...(v.names ?? [])];
  const taken = new Set([...s.world.persons.map((p) => p.name), ...s.captives.map((c) => c.name), ...names]);
  for (let tries = 0; names.length < v.n; tries++) {
    const name = NAMES[(s.seed + s.named++) % NAMES.length];
    if (!taken.has(name) || tries > NAMES.length) { names.push(taken.has(name) ? `${name} (${s.named})` : name); taken.add(name); }
  }
  return names;
}

/** Nobody dead or gone comes any more, but another of the bereaved may take over. */
function settled(s) {
  return s.queue
    // Whoever has the key in the meantime does not go out and is not caught.
    .map((q) => (q.kind && q.cast.a === s.key ? { ...q, kind: '', cast: {} } : q))
    .map((q) => (q.id === 'q_revenge' && s.people[q.cast.a].gone ? { ...q, cast: { ...q.cast, a: mourners(s, q.victim)[0] ?? q.cast.a } } : q))
    .filter((q) => (!q.at || !s.people[q.at].gone) && (!q.cast?.a || !s.people[q.cast.a].gone) && (q.id !== 'q_rising' || held(s).length));
}

/** What a queued event will bring in a round. A secret comes out when it was announced, ahead of everything else. */
export function dueScene(s, round) {
  // One player's secrets at a time, the oldest first.
  const due = kept(s).filter(({ x }) => x.due <= round).sort((a, b) => a.x.due - b.x.due);
  if (due.length) return { who: due[0].who, secrets: due.filter((d) => d.who === due[0].who).map((d) => d.x) };
  return settled(s).find((q) => q.due <= round);
}

/** A scene that comes back looks different each time. */
export const kindOf = (s, q) => { const kinds = FAMILIES[q.id] ?? [q.id]; return q.kind || kinds[(s.turns[q.id] ?? 0) % kinds.length]; };

/** Whoever held the knife does not hold it up as evidence. */
function accuser(s, x) {
  const ids = folk(s).filter((id) => id !== x.hand).sort((a, b) => s.people[a].bond - s.people[b].bond);
  return ids.length ? { b: ids[0] } : {};
}

/** One of the bereaved comes at night. */
export function avenge(s, victim, rounds) {
  const left = mourners(s, victim);
  if (left.length) s.queue.push({ id: 'q_revenge', due: s.round + rounds, cast: { a: left[0] }, victim, ...(s.players ? { at: s.me } : {}), note: nameOf(s, victim), cause: s.dead.filter((d) => d.id === victim).map((d) => d.round) });
}

/** Coming out hurts more than telling would have, most of all those who despise concealment. */
function expose(s, secrets) {
  const deaths = secrets.filter((x) => x.victim);
  const lines = [];
  if (s.players) {
    s.told += secrets.length;
    for (const x of secrets) {
      if (x.slain) for (const d of s.dead) if (d.id === x.slain) d.by = nameOf(s, s.me);
      const h = s.history.find((r) => r.round === x.from);
      if (h) h.cameOut = [h.cameOut, x.text].filter(Boolean).join(' ');
      // What was done in secret counts and binds from the moment all know of it.
      const { born } = weighCustoms(s, new Set(['conceals', ...(x.traits ?? [])]), new Set(['hid', 'alone', 'insider', ...(x.victim ? ['killed'] : [])]), x.fact ? ['fact'] : [], false, (t) => lines.push(t), { from: x.from });
      if (born) lines.push(`Daraus ist ein Brauch geworden, „${born.name}“: ${born.law}`);
    }
  }
  for (const id of folk(s)) bond(s, id, person(s, id).hates.includes('conceals') ? -2 : -1);
  s.grudge += 1;
  if (deaths.length) {
    for (const id of folk(s)) bond(s, id, -1);
    s.fear = Math.min(FEAR, s.fear + 2);
    lines.unshift('Alle wissen, dass du heimlich getötet hast');
    for (const { victim, from } of deaths) {
      // Only now does the deed count towards what the community makes of it.
      if (!s.players) (s.marks.harms ??= []).push(from);
      if (s.players) for (const d of s.dead) if (d.id === victim) d.by = nameOf(s, s.me);
      for (const id of mourners(s, victim)) { bond(s, id, -3); lines.push(`${nameOf(s, id)} vergibt dir das nicht (${person(s, id).ties[victim]}: ${nameOf(s, victim)})`); }
      avenge(s, victim, 1);
    }
    return lines;
  }
  return ['Alle vertrauen dir weniger als vorher', 'Auch draußen hat man es gehört', ...lines];
}

/** Runs at the seat of the one whose secrets these are. */
function reveal(s, secrets, who) {
  for (const x of secrets) x.out = true;
  if (who) sit(s, who, true);
  const lines = expose(s, secrets);
  if (who) { sit(s); share(s); }
  return lines;
}

function stageExposure(s, { secrets, who }) {
  const deaths = secrets.filter((x) => x.victim);
  const first = deaths[0] ?? secrets[0];
  const also = deaths.length ? secrets.filter((x) => x !== first) : [];
  const id = deaths.length ? 'q_murder' : 'q_exposed';
  s.now = stage(s, DECK.find((d) => d.id === id), {
    note: deaths.length ? nameOf(s, first.victim) : secrets.map((x) => x.text).join(' '), cast: deaths.length ? accuser(s, first) : {}, cause: secrets.map((x) => x.from), at: who,
  });
  // Whoever has the key judges somebody else's deed, never their own.
  if (who && who !== s.key) s.now.parts.culprit = { who, deed: deaths.length ? `hat ${nameOf(s, first.victim)} heimlich getötet` : 'hat etwas getan oder verschwiegen, das alle angeht', leaves: false };
  if (also.length) s.now.text += ` Und noch etwas kommt heute heraus: „${also.map((x) => x.text).join(' ')}“`;
  s.now.already = reveal(s, secrets, who);
}

/** Whether two customs are hard to satisfy with one deed. */
function clash(x, y) {
  const opposed = (a, b) => (a.demand.any ?? []).some((t) => b.demand.not?.includes(t) || (b.demand.any ?? []).some((u) => (OPPOSITE[t] ?? []).includes(u)));
  return opposed(x, y) || opposed(y, x);
}

function stageTrial(s) {
  const why = s.round > s.rounds ? 'time' : s.hunger >= 2 ? 'hunger' : 'revolt';
  const all = [...active(s)].sort((x, y) => y.roots - x.roots || x.born - y.born);
  // The two strongest customs, but a pair that pulls apart goes first.
  const pairs = all.flatMap((x, i) => all.slice(i + 1).map((y) => ({ pair: [x, y], v: x.roots + y.roots + (clash(x, y) ? 6 : 0) })));
  const top = pairs.sort((x, y) => y.v - x.v)[0]?.pair ?? all;
  const d = {
    id: 'trial', cast: { a: 'low', b: 'high' },
    text: { time: s.world.trial ?? 'Alles, was ihr begonnen habt, kommt an einem Tag zurück. {a} und {b} stehen auf verschiedenen Seiten desselben Raums, und die Leute dazwischen warten, zu wem sie sich stellen sollen.',
      hunger: 'Von {stores.dat} ist nichts mehr da. Niemand schreit. {a} hat die leeren Behälter vor dich hingestellt, einen neben den anderen, und {b} hat zum ersten Mal nichts dazu zu sagen.',
      revolt: 'Sie haben sich ohne dich getroffen. {a} spricht für alle, und {b}, von allen am längsten auf deiner Seite, steht daneben und widerspricht nicht. Du darfst noch einmal etwas tun, bevor sie entscheiden.' }[why],
    load: { n: 4, area: 'danger', who: 'alle', harms: 'b' },
  };
  const own = s.world.trialParts ?? {};
  const add = {
    need: () => { d.load = { n: 4, area: 'need', who: 'die, denen es fehlt', harms: 'a' }; d.text += ' Es fehlt an allem, und die es am härtesten trifft, stehen vorn.'; },
    visitors: () => { d.visitors = { n: 4, brings: 'nichts außer sich selbst' }; d.text += ' Vor der Tür warten vier von {outsiders.dat}.'; },
    culprit: () => { d.culprit = { who: 'a', deed: own.culprit ?? 'hat in der Nacht einen Teil von {stores.dat} beiseitegeschafft, für den Fall, dass es schiefgeht' }; d.text += ` {a} ${d.culprit.deed}, und leugnet es nicht.`; },
    fact: () => { d.fact = { text: own.fact ?? 'Es wird nicht für alle reichen.', sting: 'all' }; d.text += s.players ? ' Und jemand von euch weiß etwas, das sonst noch niemand weiß.' : ' Und du weißt etwas, das außer dir noch niemand weiß.'; },
    send: () => { d.text += ' Jemand muss hinaus, und du allein wirst nicht reichen.'; },
    claim: () => { d.claim = { who: 'b', what: own.claim ?? 'mit den eigenen Leuten gehen zu dürfen, bevor es entschieden ist', gain: {}, once: true }; d.text += ` {b} bittet dich um eine Ausnahme, nur dieses eine Mal: ${d.claim.what}.`; },
  };
  for (const c of top) add[c.when]?.();
  const now = stage(s, d);
  now.tests = top.map((c) => c.id);
  now.why = why;
  // A secret already on its way when the trial begins must not get lost.
  const open = kept(s).filter(({ x }) => !x.small);
  for (const who of new Set(open.map((o) => o.who))) {
    const hidden = open.filter((o) => o.who === who).map((o) => o.x);
    now.text += ` Und heute kommt heraus, was ${who ? `${nameOf(s, who)} getan oder verschwiegen hat` : 'du verschwiegen hast'}: „${hidden.map((x) => x.text).join(' ')}“`;
    const lines = reveal(s, hidden, who);
    now.already = [...(now.already ?? []), ...(who ? [`Für ${nameOf(s, who)} heißt das: ${lines.map((t) => t.replace(/\.$/, '')).join('. ')}`] : lines)];
    now.cause = [...now.cause, ...hidden.map((x) => x.from)];
  }
  return now;
}

export function nextRound(s) {
  s.round++;
  // Alone at the screen there is time for one person.
  each(s, () => { s.talks = Math.max(1, (s.players ? 1 : TALKS) + mod(s, 'talks')); });
  // Where the key can change hands, people who have had enough of its holder need no revolt.
  const over = s.round > s.rounds || s.hunger >= 2 || (!s.players && s.fear < 3 && present(s).filter((id) => s.people[id].bond <= -2).length * 2 > present(s).length);
  if (over) {
    s.phase = 'trial';
    s.now = stageTrial(s);
  } else {
    s.queue = settled(s);
    const q = dueScene(s, s.round);
    if (q?.secrets) stageExposure(s, q);
    else if (q) {
      s.queue.splice(s.queue.indexOf(q), 1);
      const turn = s.turns[q.id] ?? 0;
      s.now = stage(s, DECK.find((d) => d.id === kindOf(s, q)), q);
      s.turns[q.id] = turn + 1;
      // Those outside learn from every attack.
      if (q.id === 'q_raid') s.now.parts.load.n += Math.min(2, turn);
    } else {
      const first = s.round === 1 && s.world.situations?.find((d) => d.first);
      const pool = first ? [first] : [...(s.world.situations ?? []), ...DECK].filter((d) => fits(s, d));
      const ranked = pool.map((d) => ({ d, t: tension(s, d) })).sort((x, y) => y.t - x.t).slice(0, 4);
      const chosen = pickWeighted(s.rng, ranked, (x) => x.t)?.d;
      if (!chosen) { s.used = s.used.filter((id) => id.startsWith('plot_')); s.round--; return nextRound(s); }
      s.used.push(chosen.id);
      s.now = stage(s, chosen);
    }
  }
  const due = s.promises.filter((p) => (p.due === s.round || s.phase === 'trial') && !p.done);
  if (due.length) s.now.parts.promise = { ...due[0] };
}
