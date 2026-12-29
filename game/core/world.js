// A world may be written by an LLM, so every field is checked before it is used.

import { TRAITS, EFFECTS } from './traits.js';
import { DECK } from './deck.js';
import { GOALS } from './goals.js';
import { checkLaw } from './customs.js';

/** Problems of a world as readable sentences; an empty list means playable. */
export function checkWorld(world) {
  const e = [];
  const text = (v, name, max = 1200) => { if (typeof v !== 'string' || !v.trim()) e.push(`${name} fehlt`); else if (v.length > max) e.push(`${name} ist länger als ${max} Zeichen`); };
  if (!world || typeof world !== 'object') return ['kein Objekt'];
  text(world.id, 'id', 40);
  if (typeof world.id === 'string' && !/^[a-z0-9-]+$/.test(world.id)) e.push('id darf nur a-z, 0-9 und Bindestrich enthalten');
  for (const k of ['title', 'role', 'unit', 'opening']) text(world[k], k);
  for (const k of ['stores', 'place']) for (const f of ['nom', 'acc', 'dat']) text(world.names?.[k]?.[f], `names.${k}.${f}`, 60);
  for (const f of ['nom', 'dat']) text(world.names?.outsiders?.[f], `names.outsiders.${f}`, 60);
  const persons = Array.isArray(world.persons) ? world.persons : [];
  if (persons.length < 4 || persons.length > 7) e.push('persons braucht vier bis sieben Personen');
  const ids = new Set();
  for (const p of persons) {
    const at = `persons.${p?.id ?? '?'}`;
    if (!/^[a-z][a-z0-9]{1,15}$/.test(p?.id ?? '')) e.push(`${at}: id besteht aus zwei bis sechzehn Kleinbuchstaben oder Ziffern`);
    if (ids.has(p?.id) || ['a', 'b', 'all', 'needy', 'visitors', 'culprit', 'self', 'stores'].includes(p?.id)) e.push(`${at}: id ist vergeben`);
    ids.add(p?.id);
    text(p?.name, `${at}.name`, 40);
    text(p?.is, `${at}.is`, 300);
    if (p?.ties !== undefined) {
      if (!p.ties || typeof p.ties !== 'object' || Array.isArray(p.ties)) e.push(`${at}.ties ist ein Objekt aus id und Verhältnis`);
      else for (const [k, v] of Object.entries(p.ties)) { text(v, `${at}.ties.${k}`, 60); if (k === p.id || !persons.some((x) => x?.id === k)) e.push(`${at}.ties.${k} ist keine andere Person`); }
    }
    for (const [k, n] of [['likes', 2], ['hates', 1]]) {
      if (!Array.isArray(p?.[k]) || p[k].length < n || p[k].length > 3 || p[k].some((t) => !Object.hasOwn(TRAITS, t))) e.push(`${at}.${k} braucht ${n} bis 3 bekannte Haltungen`);
    }
    if (p?.likes?.some?.((t) => p.hates?.includes?.(t))) e.push(`${at}: eine Haltung steht in likes und hates`);
    if (p?.goal !== undefined) {
      text(p.goal?.text, `${at}.goal.text`, 300);
      const when = Object.entries(p.goal?.when ?? {});
      if (!when.length) e.push(`${at}.goal.when nennt mindestens eine Bedingung: ${Object.keys(GOALS).join(', ')}`);
      for (const [k, v] of when) if (!Object.hasOwn(GOALS, k) || !GOALS[k].ok(v, new Set(persons.map((x) => x?.id)))) e.push(`${at}.goal.when.${k}: ${Object.hasOwn(GOALS, k) ? GOALS[k].form : 'unbekannt'}`);
    }
    if (p?.hoard !== undefined) {
      const { n, where, trail, knownBy = [] } = p.hoard ?? {};
      if (!Number.isInteger(n) || n < 1 || n > 6) e.push(`${at}.hoard.n liegt zwischen 1 und 6`);
      text(where, `${at}.hoard.where`, 80); text(trail, `${at}.hoard.trail`, 200);
      if (!p.secret) e.push(`${at}.hoard braucht ein secret, das davon erzählt`);
      if (!Array.isArray(knownBy) || knownBy.some((x) => x === p.id || !persons.some((q) => q?.id === x))) e.push(`${at}.hoard.knownBy ist eine Liste anderer Personen`);
    }
    for (const k of ['pronoun', 'voice', 'secret']) if (p?.[k] !== undefined) text(p[k], `${at}.${k}`, 300);
    if (p?.bond !== undefined && (!Number.isInteger(p.bond) || Math.abs(p.bond) > 3)) e.push(`${at}.bond liegt zwischen -3 und 3`);
    for (const k of ['need', 'danger']) if (!Number.isInteger(p?.skills?.[k]) || p.skills[k] < 0 || p.skills[k] > 2) e.push(`${at}.skills.${k} ist 0, 1 oder 2`);
  }
  const few = (k, most) => { const v = world[k]; if (v === undefined) return []; if (Array.isArray(v) && v.length <= most) return v; e.push(`${k} ist eine Liste mit höchstens ${most} Einträgen`); return []; };
  for (const [i, p] of few('peoples', 4).entries()) { text(p?.name, `peoples.${i}.name`, 60); text(p?.is, `peoples.${i}.is`, 400); }
  for (const p of persons) if (p?.people !== undefined && !(Array.isArray(world.peoples) && world.peoples.some((x) => x?.name === p.people))) e.push(`persons.${p.id}.people ist keiner der Namen in peoples`);
  for (const [i, x] of few('laws', 3).entries()) {
    e.push(...checkLaw(x).map((t) => `laws.${i}: ${t}`));
    if (x?.keeper !== undefined && !ids.has(x.keeper)) e.push(`laws.${i}.keeper ist keine Person`);
  }
  for (const [i, t] of few('lore', 10).entries()) text(t, `lore.${i}`, 300);
  for (const k of ['stakes', 'hook', 'hookTable']) if (world[k] !== undefined) text(world[k], k);
  if (world.omen !== undefined) {
    text(world.omen?.death, 'omen.death', 300);
    const before = [world.omen?.before].flat();
    if (!before.length || before.length > 5) e.push('omen.before ist ein Satz oder eine Liste von höchstens fünf Sätzen');
    for (const t of before) text(t, 'omen.before', 300);
  }
  if (world.hunger !== undefined && ![0, 1, 2].includes(world.hunger)) e.push('hunger ist 0, 1 oder 2: so viel Vorrat verschwindet zusätzlich je Runde');
  if (world.deadly !== undefined && typeof world.deadly !== 'boolean') e.push('deadly ist true oder false');
  for (const k of ['stores', 'place', 'mouths']) {
    const [lo, hi] = { stores: [3, 10], place: [3, 8], mouths: [6, 18] }[k];
    const v = world.start?.[k];
    if (v !== undefined && (!Number.isInteger(v) || v < lo || v > hi)) e.push(`start.${k} liegt zwischen ${lo} und ${hi}`);
  }
  for (const [k, v] of Object.entries(world.trialParts ?? {})) if (!['culprit', 'claim', 'fact'].includes(k) || typeof v !== 'string' || !v.trim() || v.length > 300) e.push('trialParts kennt culprit, claim und fact, je mit einem Text bis 300 Zeichen');
  if (world.situations !== undefined && !Array.isArray(world.situations)) return [...e, 'situations ist eine Liste'];
  const seen = new Set(DECK.map((d) => d.id));
  for (const s of world.situations ?? []) {
    e.push(...checkSituation(s, ids, seen));
  }
  return e;
}

/** A situation written by an LLM is checked down to its parts, because the rules rely on their form. */
function checkSituation(s, ids, seen) {
  const at = `situations.${s?.id ?? '?'}`;
  if (!s || typeof s !== 'object') return ['situations enthält etwas, das keine Lage ist'];
  const e = [];
  const text = (v, name) => { if (typeof v !== 'string' || !v.trim() || v.length > 900) e.push(`${at}.${name} ist ein Text bis 900 Zeichen`); };
  const obj = (v, name) => { if (v === undefined) return false; if (!v || typeof v !== 'object' || Array.isArray(v)) { e.push(`${at}.${name} ist ein Objekt`); return false; } return true; };
  const whole = (v, name, lo, hi) => { if (!Number.isInteger(v) || v < lo || v > hi) e.push(`${at}.${name} liegt zwischen ${lo} und ${hi}`); };
  text(s.id, 'id'); text(s.text, 'text');
  if (seen.has(s.id)) e.push(`${at}: id ist vergeben`);
  seen.add(s.id);
  if (!obj(s.cast ?? null, 'cast')) return e;
  const who = (v, name, extra = []) => { if (!(Object.hasOwn(s.cast, v ?? '') || ids.has(v) || extra.includes(v))) e.push(`${at}.${name} ist a, b oder die id einer Person${extra.length ? ` oder ${extra.join(', ')}` : ''}`); };
  for (const [k, v] of Object.entries(s.cast)) if (!['a', 'b'].includes(k) || typeof v !== 'string') e.push(`${at}.cast kennt nur a und b, je mit einer Person oder low, high, hurt, any, likes:<Zug>, strong:need, strong:danger`);
  // The deck replaces parts of a scene through this key, which would bypass the checks below.
  if (s.one !== undefined) e.push(`${at}.one gibt es in eigenen Lagen nicht`);
  if (![s.load, s.visitors, s.culprit, s.fact, s.claim].some(Boolean)) e.push(`${at} hat nichts zu entscheiden`);
  for (const k of ['first', 'alone']) if (s[k] !== undefined && typeof s[k] !== 'boolean') e.push(`${at}.${k} ist true oder false`);
  if (s.where !== undefined && !['world', 'inside', 'outside'].includes(s.where)) e.push(`${at}.where ist world, inside oder outside`);
  for (const k of ['weight', 'min', 'max']) if (s[k] !== undefined) whole(s[k], k, 1, 20);
  if (obj(s.load, 'load')) {
    whole(s.load.n, 'load.n', 1, 5);
    if (!['need', 'danger'].includes(s.load.area)) e.push(`${at}.load.area ist need oder danger`);
    text(s.load.who, 'load.who'); who(s.load.harms, 'load.harms', ['grudge', 'place', 'self']);
    if (obj(s.load.win, 'load.win')) for (const [k, n] of Object.entries(s.load.win)) if (k !== 'stores' || !Number.isInteger(n) || n < 1 || n > 4) e.push(`${at}.load.win kennt nur stores von 1 bis 4`);
    if (s.load.steals !== undefined) whole(s.load.steals, 'load.steals', 1, 3);
  }
  if (obj(s.visitors, 'visitors')) {
    whole(s.visitors.n, 'visitors.n', 1, 6); text(s.visitors.brings, 'visitors.brings');
    if (s.visitors.tells !== undefined) text(s.visitors.tells, 'visitors.tells');
    const { names } = s.visitors;
    if (names !== undefined && (!Array.isArray(names) || !names.length || names.length > s.visitors.n || new Set(names).size < names.length || names.some((x) => typeof x !== 'string' || !x.trim() || x.length > 40))) e.push(`${at}.visitors.names ist eine Liste verschiedener Namen, höchstens einer je Mensch`);
    if (obj(s.visitors.gain, 'visitors.gain')) for (const [k, n] of Object.entries(s.visitors.gain)) if (!['place', 'stores'].includes(k) || !Number.isInteger(n) || n < 1 || n > (k === 'place' ? 2 : 6)) e.push(`${at}.visitors.gain kennt place 1 bis 2 und stores 1 bis 6`);
  }
  if (obj(s.culprit, 'culprit')) { who(s.culprit.who, 'culprit.who'); text(s.culprit.deed, 'culprit.deed'); }
  if (obj(s.fact, 'fact')) { text(s.fact.text, 'fact.text'); who(s.fact.sting, 'fact.sting', ['all']); }
  if (obj(s.claim, 'claim')) {
    who(s.claim.who, 'claim.who'); text(s.claim.what, 'claim.what');
    if (obj(s.claim.gain, 'claim.gain')) for (const [k, n] of Object.entries(s.claim.gain)) if (!Object.hasOwn(EFFECTS, k) || !Number.isInteger(n) || !n || Math.abs(n) > EFFECTS[k].max) e.push(`${at}.claim.gain.${k} ist unbekannt oder zu groß`);
  }
  if (obj(s.hidden, 'hidden')) { who(s.hidden.by, 'hidden.by'); text(s.hidden.text, 'hidden.text'); }
  if (obj(s.when, 'when')) for (const k of Object.keys(s.when)) if (!['custom', 'storesBelow', 'grudge', 'mouths', 'fear', 'captives'].includes(k)) e.push(`${at}.when.${k} ist unbekannt`);
    else if (k === 'custom') { if (!Object.hasOwn(TRAITS, s.when.custom)) e.push(`${at}.when.custom ist eine bekannte Haltung`); }
    else whole(s.when[k], `when.${k}`, 0, 20);
  return e;
}
