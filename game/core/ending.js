// What has become of the community, and why.

import { list, nameOf, person, present, folk, played, living, active, bondWord, ripe } from './state.js';
import { kept, trust } from './seats.js';
import { met } from './goals.js';
import { TRAITS, OPPOSITE } from './traits.js';

/** How far a trial may be missed: not at all once the stores are gone, by two otherwise. */
export const fails = ({ relief, need, why }) => need - relief > (why === 'hunger' ? 0 : 2);

export function conclude(s, last, trial) {
  const start = s.world.persons.length;
  // Whoever would have left stays when leaving is more frightening.
  const ruled = s.fear >= 3 && !s.fallen;
  const holder = s.players ? nameOf(s, s.key) : 'du';
  // Whoever trusts one of the players has a reason to stay.
  if (s.players && living(s).length) for (const id of folk(s)) s.people[id].bond = Math.max(...living(s).map((p) => trust(s, id, p)));
  const fates = s.world.persons.map((p) => {
    const q = s.people[p.id];
    if (played(s, p.id)) return { person: p.name, fate: q.gone || 'bleibt', player: true };
    return { person: p.name, fate: q.gone || (q.bond >= 3 ? 'bleibt und würde es wieder tun' : q.bond >= -1 ? 'bleibt' : ruled ? 'bleibt aus Angst' : 'geht'), mood: bondWord(q.bond) };
  });
  const stay = fates.filter((f) => f.fate.startsWith('bleibt')).length;
  const cowed = fates.filter((f) => f.fate === 'bleibt aus Angst').length;
  const lost = last.customs.breached.filter((c) => c.broken);
  const customs = s.customs.map((c) => ({ id: c.id, name: c.name, law: c.law, fromRounds: c.deeds, roots: c.roots, broken: c.broken }));
  const standing = active(s);
  const lived = s.creed.traits.filter((t) => standing.some((c) => c.trait === t || c.demand.any?.includes(t)));
  // A wish that became custom is not also its own opposite, even if another custom pulls the other way.
  const against = s.creed.traits.filter((t) => !lived.includes(t) && standing.some((c) => (OPPOSITE[t] ?? []).some((o) => c.trait === o || c.demand.any?.includes(o))));
  const shown = s.creed.traits.map((t) => ({ trait: TRAITS[t].noun, rounds: s.history.filter((h) => h.traits.includes(t)).map((h) => h.round) })).filter((x) => x.rounds.length);
  let kind = 'hält';
  let why = 'Die Bräuche haben die Prüfung überstanden, und genug Menschen bleiben.';
  if (s.fallen) {
    const lost = trial && fails(trial);
    const lasts = !lost && standing.length > 0 && present(s).length * 2 >= start && s.place > 0;
    kind = lasts ? 'überlebt dich' : 'zerbricht';
    if (lasts && s.players) kind = 'überlebt euch';
    const dead = s.players ? 'Von denen, die ihr wart, ist niemand mehr da' : 'Du bist tot';
    why = lasts ? `${dead}. ${list(standing.map((c) => `„${c.name}“`))} ${standing.length > 1 ? 'gelten' : 'gilt'} weiter, nun ohne ${s.players ? 'euch' : 'dich'}.` : lost ? `${dead}, und die Gemeinschaft hat die Prüfung nicht überstanden.` : `${dead}, und was ${s.players ? 'ihr aufgebaut habt' : 'du aufgebaut hast'}, hält ${s.players ? 'allein' : 'ohne dich'} nicht.`;
  } else if (s.place <= 0) { kind = 'zerbricht'; why = 'Der Ort ist verloren.'; }
  else if (trial && fails(trial) && trial.why === 'hunger') { kind = 'zerbricht'; why = 'Der Vorrat war aus, und es hat nicht gereicht.'; }
  else if (trial && fails(trial)) { kind = 'zerbricht'; why = `Als es darauf ankam, hat es nicht gereicht: ${trial.relief} von ${trial.need}.`; }
  // Two who still obey are enough for a rule by fear.
  else if (stay * 2 < start && !(ruled && stay >= 2)) { kind = 'zerbricht'; why = 'Zu viele sind gegangen, tot oder wollen gehen.'; }
  else if (ruled && (stay - cowed) * 2 < start) { kind = 'gehorcht'; why = `Es steht noch, und ${s.players ? `${holder} hat` : 'du hast'} das Sagen.${stay * 2 < start ? ` Von ${start}, die am Anfang beim Namen bekannt waren, sind ${stay} übrig.` : ''} ${!cowed ? 'Niemand wagt es zu widersprechen.' : cowed === 1 ? 'Ein Mensch bleibt' : `${cowed} Menschen bleiben`} nur, weil Gehen gefährlicher wäre. ${s.players ? 'Der Tag, an dem diese Angst nachlässt' : 'Der Tag, an dem du schwach bist'}, ist noch nicht gekommen.`; }
  else if (!standing.length && !lost.length) { kind = 'zerbricht'; why = 'Sie haben überlebt, aber nichts hält sie zusammen. Kein Brauch ist geblieben.'; }
  else if (lost.length && stay * 3 >= start * 2) { kind = 'ist anders geworden'; why = `In der Prüfung ist „${lost[0].name}“ zerbrochen. Die Ordnung ist dahin, die Menschen sind geblieben.`; }
  else if (lost.length) { kind = 'zerbricht'; why = `In der Prüfung ist „${lost[0].name}“ zerbrochen, und damit die Ordnung.`; }
  else if (against.length) { kind = 'ist anders geworden'; why = `${s.players ? 'Gewünscht war' : 'Du wolltest'} ${list(against.map((t) => TRAITS[t].noun))}. Zum Brauch geworden ist das Gegenteil.`; }
  else if (s.creed.traits.length && !lived.length && !shown.some((x) => x.rounds.length >= ripe(s))) { kind = 'ist anders geworden'; why = 'Die Gemeinschaft hält, aber was am Anfang gewünscht war, ist selten geschehen und kein Brauch geworden.'; }
  const comesOut = [...kept(s).map(({ x }) => x), ...(s.hush ?? [])].map((x) => x.text);
  for (const x of s.players ? [...kept(s).map((o) => o.x), ...s.hush] : []) if (x.victim || x.slain) for (const d of s.dead) if (d.id === (x.victim ?? x.slain)) d.by = nameOf(s, x.who);
  const seats = s.players ? [...s.past, ...s.world.persons.filter((p) => played(s, p.id)).map((p) => ({ id: p.id, ...s.players[p.id] }))].map((x) => {
    const reached = met(s, x);
    // Where the community breaks nobody has won, but it is still said who got what they wanted.
    return { person: nameOf(s, x.id), fate: s.people[x.id].gone || 'lebt', goal: x.goal.text, reached, won: reached && kind !== 'zerbricht' };
  }) : null;
  return { kind, why, ...(seats ? { players: seats, key: holder } : {}), ...(comesOut.length ? { comesOut } : {}), creed: s.creed.text, ...(s.creed.by ? { creedBy: nameOf(s, s.creed.by) } : {}), creedLived: lived.map((t) => TRAITS[t].noun), creedShown: shown, creedReversed: against.map((t) => TRAITS[t].noun), stay, of: start, fates, dead: s.dead.map(({ name, how, round, by }) => ({ name, how, round, ...(by ? { by } : {}) })), ...(s.captives.length ? { captives: s.captives.map((c) => ({ name: c.name, taken: c.round, fate: c.fate ? `${c.fate} in Runde ${c.until}` : 'am Ende noch gefangen' })) } : {}), customs, path: s.history.map((h) => ({ round: h.round, ...(h.by ? { by: h.by } : {}), said: h.said, shows: h.traits.map((t) => TRAITS[t].noun) })) };
}
