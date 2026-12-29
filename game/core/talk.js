// Conversations, the only way to what people keep to themselves.

import { refuse, played, person, nameOf, present, skillOf, held, bondWord, obeyScore, captivesWord, visitorsWord, camps, copy } from './state.js';
import { relevantTraits } from './scenes.js';
import { sit } from './seats.js';
import { TRAITS } from './traits.js';
import { VISITORS_SAY, CAPTIVES_SAY, fill } from './deck.js';

/** With several players `by` is the one who is alone at the screen, and nobody else learns of it. */
export function talk(state, who, by = '') {
  const s = copy(state);
  if (s.phase === 'end') refuse('Die Geschichte ist zu Ende.');
  if (s.players) {
    if (!played(s, by) || s.people[by].gone) refuse('Gespräche führt jede Person für sich allein. player fehlt oder spielt nicht mehr mit.');
    if (s.seals[by]) refuse(`${nameOf(s, by)} ist für diese Runde fertig.`);
    if (played(s, who)) refuse(`Mit ${nameOf(s, who)} redest du am Tisch.`);
    sit(s, by, true);
  }
  const out = ['visitors', 'captives'].includes(who) ? talkOutside(s, who) : talkInside(s, who);
  sit(s);
  return { state: s, out };
}

function talkInside(s, who) {
  const p = person(s, who) ?? refuse(`Diese Person gibt es nicht. Anwesend: ${present(s).join(', ')}`);
  const q = s.people[who];
  if (q.gone) refuse(`${p.name} ist nicht mehr da.`);
  if (q.talked === s.round) refuse(`Mit ${p.name} hast du in dieser Runde schon gesprochen.`);
  if (s.talks < 1) refuse('Für weitere Gespräche ist keine Zeit. Jetzt muss etwas geschehen.');
  s.talks--;
  q.talked = s.round;
  const before = Object.keys(q.seen).length;
  const { parts } = s.now;
  const relevant = new Set(relevantTraits(parts));
  const views = [];
  // Fear makes people agree. Only someone who trusts the player still speaks plainly.
  const cowed = s.fear >= 3 && q.bond < 2;
  for (const [ts, v] of [[p.likes, 1], [p.hates, -1]]) {
    for (const t of ts) if (relevant.has(t) && !cowed) { q.seen[t] = v; views.push(`${v > 0 ? 'ist dafür' : 'ist dagegen'}: ${TRAITS[t].noun}`); }
  }
  const out = { person: p.name, is: p.is, voice: p.voice ?? '', mood: bondWord(q.bond), hurt: Boolean(q.hurt), views, talksLeft: s.talks };
  if (parts.load) {
    if (!cowed) q.willed = s.round;
    if (!cowed) out.wouldGo = { ifAsked: obeyScore(s, who, 'ask', parts.load.area) >= 0, ifOrdered: obeyScore(s, who, 'order', parts.load.area) >= 0, skill: ['ungeschickt darin', 'brauchbar darin', 'sehr gut darin'][skillOf(s, who, parts.load.area)] };
  }
  const tell = (text, until) => {
    if (s.levers.some((l) => l.text === text)) return;
    const l = { id: `w${s.levers.length + 1}`, text, from: who, round: s.round, used: false, ...(until ? { until } : {}) };
    s.levers.push(l);
    (out.tells ??= []).push({ lever: l.id, text });
  };
  if (s.now.hidden?.by === who) {
    if (q.bond >= 0 && !cowed) tell(s.now.hidden.text, s.round + 1);
    else out.holdsBack = 'verschweigt etwas zur jetzigen Lage und würde es nur jemandem sagen, dem zu trauen ist';
  }
  if (p.secret && !q.secret && q.bond >= 2) { q.secret = true; tell(p.secret); }
  // Whoever is close to somebody played knows what that person would never say.
  else if (q.secret && q.bond >= 2) { const near = Object.keys(p.ties ?? {}).find((id) => played(s, id) && id !== s.me && person(s, id).secret); if (near) tell(person(s, near).secret); }
  if (cowed) {
    const turn = who.length + s.round;
    out.afraid = ['hat Angst vor dir, stimmt allem zu und sagt nur, was du hören willst', 'lobt dich für etwas, das schiefgegangen ist', 'fragt, ob es etwas falsch gemacht hat, bevor du etwas gesagt hast', 'antwortet mit deinen eigenen Worten und wartet, ob es die richtigen waren'][turn % 4];
    // Chosen without regard to who really hates the player, so it may be true or false.
    const others = present(s).filter((id) => id !== who && !p.ties?.[id]);
    if (others.length && turn % 2) out.denounces = `zeigt dir ${nameOf(s, others[turn % others.length])} an, um selbst sicher zu sein: Da werde schlecht über dich geredet. Ob es stimmt, weiß niemand außer den beiden`;
  }
  const mind = s.dead.filter((d) => d.id && p.ties?.[d.id] && !(d.how === 'heimlich getötet' && s.secrets.some((x) => x.victim === d.id && !x.out) && d.round === s.round)).map((d) => `hat ${d.name} verloren (${p.ties[d.id]}, Runde ${d.round})`);
  if (q.maimed) mind.push('ist verstümmelt und wird es bleiben'); else if (q.hurt) mind.push('hat Schmerzen');
  for (const d of s.dead.filter((x) => x.id && !p.ties?.[x.id] && s.round - x.round <= 2)) mind.push(`denkt an den Tod von ${d.name}`);
  if (mind.length) out.onTheirMind = mind;
  const plot = s.queue.find((x) => x.id === 'q_plot' && (!x.at || x.at === s.me));
  if (plot && q.bond >= 1 && plot.cast.a !== who && !s.people[plot.cast.a].gone) out.warns = `${nameOf(s, plot.cast.a)} trifft sich nachts mit anderen, und es geht um dich`;
  if (!out.tells && !out.holdsBack && !cowed && !out.warns && !parts.load && Object.keys(q.seen).length === before) {
    s.talks++;
    out.talksLeft = s.talks;
    out.nothingNew = 'Hierzu sagt diese Person nichts, was du nicht schon weißt. Das Gespräch zählt nicht.';
  }
  return out;
}

/** People without a name in the world still have something to say. */
function talkOutside(s, who) {
  const v = s.now.parts.visitors;
  const captives = who === 'captives';
  if (captives ? !held(s).length : !v) refuse(captives ? 'Es gibt keine Gefangenen.' : 'Vor der Tür ist niemand.');
  if (s.spoken === `${who}${s.round}`) refuse('Mit ihnen hast du in dieser Runde schon gesprochen.');
  if (s.talks < 1) refuse('Für weitere Gespräche ist keine Zeit. Jetzt muss etwas geschehen.');
  s.talks--;
  s.spoken = `${who}${s.round}`;
  const names = captives ? held(s).map((c) => c.name) : v.names;
  const one = names.length === 1;
  const text = captives ? camps(s).find((t) => !s.levers.some((l) => l.text === t)) : v.tells;
  const out = { person: captives ? captivesWord(s) : visitorsWord(v), names, mood: captives ? `${one ? 'ein Blick' : 'Blicke'} auf deine Hände, vor jeder Antwort` : s.grudge >= 3 ? 'misstrauisch' : 'vorsichtig', talksLeft: s.talks };
  if (captives && s.queue.some((q) => q.id === 'q_rising' && q.due <= s.round + 1)) out.noticed = one ? 'Die Fessel ist an einer Stelle blank gescheuert' : 'Die Fesseln sind an einer Stelle blank gescheuert, bei allen an derselben';
  if (!text || s.levers.some((l) => l.text === text)) {
    // Not a lever, only what somebody in this place says. Captives say each sentence once.
    const said = s.said ??= [];
    const pool = captives ? CAPTIVES_SAY : VISITORS_SAY;
    const fresh = pool.filter((t) => !said.includes(t));
    const line = fresh[(s.seed + s.round) % fresh.length];
    if (line) { said.push(line); out.says = fill(line, s.world, { who: names[s.round % names.length] }); }
  } else {
    const l = { id: `w${s.levers.length + 1}`, text, from: who, round: s.round, used: false, camp: true };
    s.levers.push(l);
    out.tells = [{ lever: l.id, text }];
  }
  return out;
}
