// How repeated deeds become customs, and what a custom does to those who keep or break it.

import { MAX_CUSTOMS, SIGNS, FLAGS, WHENS, refuse, person, nameOf, present, folk, isHere, active, bond, copy, partsOf, ripe } from './state.js';
import { TRAITS, OPPOSITE, EFFECTS, worth, effectText } from './traits.js';
import { readingsOf, EYES } from './readings.js';
import { DECK } from './deck.js';

export function applies(c, keys, sent) {
  if (c.when === 'any') return true;
  if (c.when === 'send') return sent;
  return keys.includes(c.when);
}

export const demandText = (c) => (c.demand.any ? `verlangt: ${c.demand.any.map((t) => TRAITS[t].noun).join(' oder ')}` : `verbietet: ${c.demand.not.map((t) => TRAITS[t].noun).join(' und ')}`);

export function openReadings(s) {
  return Object.entries(s.readings).map(([trait, rs]) => ({
    trait, shown: TRAITS[trait].noun, rounds: s.marks[trait],
    readings: rs.map((x) => ({ id: x.id, voice: x.person ? nameOf(s, x.person) : '', eye: EYES[x.eye], line: x.line, name: x.name, wouldBecome: x.law, leansOn: x.signs })),
  }));
}

export function crack(s, c, say) {
  if (!c || c.broken) return false;
  c.cracks++;
  // A custom that stands above the player's word takes one more breach.
  if (c.cracks < (c.above ? 3 : 2) && s.phase !== 'trial') { say(`„${c.name}“ hat einen Riss`); return false; }
  c.broken = s.round;
  s.marks[c.trait] = [];
  delete s.readings[c.trait];
  for (const id of present(s)) bond(s, id, person(s, id).hates.includes(c.trait) ? 1 : -1);
  say(`„${c.name}“ ist zerbrochen`);
  return true;
}

export function weighCustoms(s, traits, flags, keys, sent, say, { shocks = new Set(), silent = new Set(), from = s.round } = {}) {
  // The dead and those who left voice no new customs.
  for (const rs of Object.values(s.readings)) for (const r of rs) if (r.person && !isHere(s, r.person)) r.person = speaker(s, r);
  const kept = [];
  const breached = [];
  for (const c of active(s)) {
    if (!applies(c, keys, sent)) continue;
    const ok = c.demand.any ? c.demand.any.some((t) => traits.has(t)) : !c.demand.not.some((t) => traits.has(t));
    if (ok) {
      // A prohibition that holds everywhere would root itself by mere passing of time.
      if (c.when !== 'any') c.roots = Math.min(5, c.roots + 1);
      kept.push({ id: c.id, name: c.name });
      if (c.roots >= 3 && !c.keeper) {
        const fans = folk(s).filter((id) => person(s, id).likes.some((t) => t === c.trait || c.demand.any?.includes(t)));
        c.keeper = (fans.length ? fans : folk(s)).sort((x, y) => s.people[y].bond - s.people[x].bond)[0];
        if (c.keeper) say(`${nameOf(s, c.keeper)} achtet von nun an auf „${c.name}“`);
      }
    } else {
      const broke = crack(s, c, say);
      breached.push({ id: c.id, name: c.name, law: c.law, broken: broke });
      const hurt = folk(s).filter((id) => person(s, id).likes.includes(c.trait));
      for (const id of hurt) bond(s, id, -1);
      if (hurt.length && !broke) say(`Wem „${c.name}“ wichtig ist, der nimmt dir das übel`);
      if (c.keeper && isHere(s, c.keeper) && !broke) {
        bond(s, c.keeper, -1);
        s.queue.push({ id: 'q_keeper', due: s.round + 1, cast: { a: c.keeper }, note: c.name, custom: c.id, cause: [s.round], ...(s.players ? { at: s.me } : {}) });
        if (s.phase !== 'trial') say(`${nameOf(s, c.keeper)} wird dich dafür zur Rede stellen`);
      }
    }
  }
  const second = [];
  const ready = [];
  for (const t of traits) {
    if (silent.has(t) || active(s).some((c) => c.trait === t)) continue;
    const marks = (s.marks[t] ??= []);
    marks.push(from);
    if (shocks.has(t)) {
      s.readings[t] ??= readingsOf(t).map((r) => ({ ...r, person: speaker(s, r) }));
      ready.push(...s.readings[t].map((r) => ({ r, score: readingScore(s, r, flags) + 100, shock: true })));
    } else if (marks.length === ripe(s) - 1 && !s.readings[t]) {
      s.readings[t] = readingsOf(t).map((r) => ({ ...r, person: speaker(s, r) }));
      second.push({ trait: t, shown: TRAITS[t].noun, rounds: [...marks], readings: s.readings[t].map((r) => ({ id: r.id, voice: r.person ? nameOf(s, r.person) : '', eye: EYES[r.eye], line: r.line, wouldBecome: r.law })) });
    } else if (marks.length >= ripe(s)) {
      s.readings[t] ??= readingsOf(t).map((r) => ({ ...r, person: speaker(s, r) }));
      ready.push(...s.readings[t].map((r) => ({ r, score: readingScore(s, r, flags) })));
    }
  }
  let born = null;
  if (ready.length) {
    // A world with laws of its own leaves room for one more, or its people could never add any.
    const most = MAX_CUSTOMS + (s.world.laws?.length ? 1 : 0);
    if (active(s).length >= most) say(`${most === 4 ? 'Vier' : 'Fünf'} Bräuche gelten schon. Für einen weiteren ist kein Platz, solange keiner davon zerbricht`);
    else {
      const { r, shock } = ready.reduce((best, x) => (x.score > best.score ? x : best));
      const c = { id: r.id, trait: r.trait, eye: r.eye, name: r.name, law: r.law, line: r.line, by: r.person ?? '', when: r.when, demand: r.demand, gift: r.gift, burden: r.burden, roots: 1, cracks: 0, born: s.round, deeds: [...s.marks[r.trait]], because: r.signs.filter((x) => flags.has(x)).map((x) => SIGNS[x]), broken: 0, keeper: '' };
      if (s.customs.some((x) => x.id === c.id)) c.id = `${c.id}-${s.round}`;
      s.customs.push(c);
      delete s.readings[r.trait];
      born = { id: c.id, name: c.name, law: c.law, line: c.line, voice: c.by ? nameOf(s, c.by) : '', decidedBy: c.because, ...(s.world.names.custom ? { appears: s.world.names.custom } : {}), demands: demandText(c), gives: effectText(c.gift), costs: effectText(c.burden), fromRounds: c.deeds, ...(shock ? { atOnce: 'Danach war nichts mehr wie vorher. Es braucht keine Wiederholung.' } : {}) };
    }
  }
  return { kept, breached, second, born };
}

function readingScore(s, r, flags) {
  const wants = r.demand.any ?? [];
  const fans = folk(s).filter((id) => person(s, id).likes.some((t) => wants.includes(t))).length;
  // Circumstances decide, liking only breaks a tie. A reading made for this story counts half a sign more.
  return 20 * r.signs.filter((x) => flags.has(x)).length + (r.proposed ? 10 : 0) + fans;
}

/** Someone whose view fits the perspective speaks for a reading. */
function speaker(s, r) {
  const wants = r.demand.any ?? [r.trait];
  // Whoever is accused at this moment does not comment on it from outside.
  const others = folk(s).filter((id) => id !== s.now?.parts.culprit?.who);
  const ids = others.length ? others : folk(s);
  const fan = ids.filter((id) => person(s, id).likes.some((t) => wants.includes(t)));
  const foe = ids.filter((id) => person(s, id).hates.includes(r.trait));
  const from = r.eye === 'pay' && foe.length ? foe : fan.length ? fan : ids;
  return from.length ? from[(r.id.length + s.round) % from.length] : '';
}

/**
 * Checks a reading an LLM proposes for an open trait. The budget keeps gift and
 * burden in balance; the last test asks whether the custom can change a deed.
 */
export function checkReading(s, x) {
  const e = [];
  if (!s.readings[x?.trait]) e.push(`Für „${x?.trait}“ steht gerade keine Deutung offen. Offen: ${Object.keys(s.readings).join(', ') || 'nichts'}`);
  if (typeof x?.line !== 'string' || !x.line.trim() || x.line.length > 200) e.push('line fehlt oder ist länger als 200 Zeichen');
  if (!EYES[x?.eye]) e.push(`eye ist ${Object.keys(EYES).join(', ')}`);
  if (!Array.isArray(x?.signs) || x.signs.length < 1 || x.signs.length > 2 || x.signs.some((f) => !FLAGS.includes(f))) e.push(`signs braucht ein oder zwei von: ${FLAGS.join(', ')}`);
  e.push(...checkLaw(x));
  if (e.length) return e;
  if (active(s).some((c) => c.when === x.when && JSON.stringify(c.demand) === JSON.stringify(x.demand))) e.push('Ein bestehender Brauch verlangt schon genau das, also würde niemand anders handeln');
  const reach = [...(s.world.situations ?? []), ...DECK].filter((d) => !d.queued && !s.used.includes(d.id) && partsOf(d).includes(x.when)).length;
  if (x.when !== 'send' && reach < 2) e.push('Der Brauch käme kaum noch zur Anwendung');
  return e;
}

/** What every law needs, whether it grows from deeds or a world begins with it. */
export function checkLaw(x) {
  const e = [];
  for (const [k, max] of [['name', 40], ['law', 160]]) if (typeof x?.[k] !== 'string' || !x[k].trim() || x[k].length > max) e.push(`${k} fehlt oder ist länger als ${max} Zeichen`);
  if (!WHENS.includes(x?.when) || ['any', 'promise'].includes(x.when)) e.push(`when ist ${WHENS.filter((w) => !['any', 'promise'].includes(w)).join(', ')}`);
  const dem = x?.demand?.any ?? x?.demand?.not;
  if (!Array.isArray(dem) || dem.length < 1 || dem.length > 2 || dem.some((t) => !Object.hasOwn(TRAITS, t)) || (x.demand.any && x.demand.not)) e.push('demand ist { any: [ein oder zwei Haltungen, z. B. reveals] } oder { not: [...] }');
  for (const side of ['gift', 'burden']) {
    const f = x?.[side];
    if (!f || typeof f !== 'object' || !Object.keys(f).length || Object.keys(f).length > 2) { e.push(`${side} braucht ein oder zwei Wirkungen aus: ${Object.keys(EFFECTS).join(', ')}`); continue; }
    for (const [k, n] of Object.entries(f)) {
      if (!Object.hasOwn(EFFECTS, k) || !Number.isInteger(n) || n === 0 || Math.abs(n) > EFFECTS[k].max) { e.push(`${side}.${k} ist unbekannt oder zu groß`); continue; }
      if (Math.sign(n) !== EFFECTS[k].good * (side === 'gift' ? 1 : -1)) e.push(`${side}.${k} zeigt in die falsche Richtung`);
    }
  }
  if (e.length) return e;
  const gain = worth(x.gift);
  const price = worth(x.burden, -1);
  if (gain - price > 1) e.push(`Der Vorteil (${gain}) wiegt den Preis (${price}) zu weit auf`);
  if (price - gain > 1) e.push(`Der Preis (${price}) übersteigt den Vorteil (${gain}) zu weit`);
  return e;
}

/** The laws a world begins with. They are rooted, and they bind and break like any other. */
export const foundingLaws = (world) => (world.laws ?? []).map((x, i) => ({
  id: `gesetz-${i + 1}`, trait: x.demand.any?.[0] ?? OPPOSITE[x.demand.not[0]][0], eye: 'say', name: x.name, law: x.law, line: '', by: '', when: x.when, demand: x.demand, gift: x.gift, burden: x.burden,
  roots: 2, cracks: 0, born: 0, deeds: [], because: [], broken: 0, keeper: x.keeper ?? '',
}));

export function propose(state, x) {
  const s = copy(state);
  const errors = checkReading(s, x);
  if (errors.length) refuse(`Die Deutung ist nicht spielbar: ${errors.join('; ')}`);
  if (s.readings[x.trait].some((r) => r.proposed)) refuse('Zu dieser Haltung gibt es schon eine eigene Deutung.');
  const r = { id: `eigen-${x.trait.replace('_', '-')}-${s.round}`, trait: x.trait, eye: x.eye, name: x.name.trim(), law: x.law.trim(), line: x.line.trim(), signs: x.signs, when: x.when, demand: x.demand, gift: x.gift, burden: x.burden, proposed: true };
  r.person = folk(s).includes(x.person) ? x.person : speaker(s, r);
  s.readings[x.trait].push(r);
  return { state: s, out: { accepted: r.name, voice: nameOf(s, r.person), readings: openReadings(s).find((o) => o.trait === x.trait) } };
}
