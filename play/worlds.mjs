// Worlds the player makes. A sentence becomes a world, further sentences change it,
// and while people read it, its scenes and drawings are made. What the LLM writes is
// checked field by field, and nothing of it is taken over that the rules cannot play.

import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { GAMES } from '../shared/games.mjs';
import { checkWorld } from '../game/core/world.js';
import { checkLaw, demandText } from '../game/core/customs.js';
import { GOALS } from '../game/core/goals.js';
import { TRAITS, effectText } from '../game/core/traits.js';
import { talkOf } from '../shared/talk.mjs';
import { readable } from '../shared/public/js/readable.js';

export { readable };

const READY = readdirSync(new URL('../game/worlds/', import.meta.url)).map((f) => f.replace('.json', ''));
export const FOLDER = join(GAMES, 'worlds');
export const ID = /^[a-z0-9][a-z0-9-]{0,45}$/;
const REPAIRS = 2;
const WHEN = { need: 'jemand Hilfe braucht', danger: 'es gefährlich wird', visitors: 'Fremde davorstehen', culprit: 'jemand etwas getan hat', fact: 'jemand etwas weiß, das andere nicht wissen', claim: 'jemand ein Recht verlangt', send: 'jemand geschickt wird' };
// A change of one of these leaves the scenes and what they are about as they were.
const QUIET = new Set(['title', 'pitch', 'stakes', 'unit', 'role', 'hook', 'hookTable', 'lore', 'ask', 'start']);
const SEEN = ['title', 'opening', 'names', 'peoples'];
const SIGNS = { stores: ['sack', 'bottle', 'jar', 'box', 'sheet', 'drop'], place: ['wall', 'house', 'hull', 'hill'] };
const PLACES = ['world', 'inside', 'outside'];
const LORE = 10;

const plainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const clamp = (v, lo, hi, or) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or);
const lines = (v) => (Array.isArray(v) ? v : []);

const fair = (goal, ids) => typeof goal?.text === 'string' && goal.text.length <= 300 && plainObject(goal.when) && Object.keys(goal.when).length > 0 && Object.entries(goal.when).every(([k, v]) => Object.hasOwn(GOALS, k) && GOALS[k].ok(v, ids));

/** Puts right what needs no judgement, so that only real gaps go back to the LLM. `told` collects what the player has to know. */
export function mend(raw, id, told = new Set()) {
  const w = structuredClone(raw);
  for (const [k, v] of Object.entries(w)) if (v === null || v === '' || (Array.isArray(v) && !v.length)) delete w[k];
  delete w.ask;
  w.id = id;
  w.start = { stores: clamp(w.start?.stores, 3, 10, 6), place: clamp(w.start?.place, 3, 8, 6), mouths: clamp(w.start?.mouths, 6, 18, 12) };
  w.hunger = clamp(w.hunger, 0, 2, 0);
  w.deadly = w.deadly === true;
  if (w.omen && !(w.omen.before?.length && w.omen.death)) delete w.omen;
  // A law that finds no room still holds in what is told.
  if (Array.isArray(w.laws) && w.laws.length > 3) believed(w, w.laws.splice(3), told);
  for (const [k, most, name] of [['peoples', 4, 'Völker'], ['lore', LORE, 'Sätze darüber, was man glaubt'], ['persons', 7, 'Leute']]) if (Array.isArray(w[k]) && w[k].length > most) { w[k] = w[k].slice(0, most); told.add(`Mehr als ${most} ${name} fasst diese Welt nicht, der Rest fehlt.`); }
  const persons = lines(w.persons).filter(plainObject);
  const ids = new Set(persons.map((p) => p.id));
  for (const k of ['stores', 'place']) if (w.names?.[k] && !SIGNS[k].includes(w.names[k].sign)) delete w.names[k].sign;
  for (const p of persons) {
    for (const k of Object.keys(p)) if (p[k] === null || p[k] === '') delete p[k];
    p.likes = [...new Set(lines(p.likes))].filter((t) => Object.hasOwn(TRAITS, t)).slice(0, 3);
    p.hates = [...new Set(lines(p.hates))].filter((t) => Object.hasOwn(TRAITS, t) && !p.likes.includes(t)).slice(0, 3);
    p.skills = { need: clamp(p.skills?.need, 0, 2, 1), danger: clamp(p.skills?.danger, 0, 2, 1) };
    if (p.ties) { p.ties = Object.fromEntries(Object.entries(p.ties).filter(([k, v]) => k !== p.id && ids.has(k) && typeof v === 'string' && v.trim())); if (!Object.keys(p.ties).length) delete p.ties; }
    if (p.people && !lines(w.peoples).some((x) => x?.name === p.people)) delete p.people;
    // Without a goal of its own a person gets one from the rules.
    if (Array.isArray(p.goal?.when)) p.goal.when = Object.assign({}, ...p.goal.when.filter(plainObject));
    if (p.goal && !fair(p.goal, ids)) { console.error(`goal of ${p.id}: ${JSON.stringify(p.goal)}`); delete p.goal; }
    delete p.hoard;
  }
  for (const x of lines(w.laws)) {
    if (!plainObject(x)) continue;
    if (!ids.has(x.keeper)) delete x.keeper;
    // What a law says is the player's. How much it weighs is arithmetic.
    if (checkLaw(x).length && !checkLaw({ ...x, gift: { bond: 1 }, burden: { need: 1 } }).length) Object.assign(x, x.when === 'need' ? { gift: { bond: 1 }, burden: { need: 1 } } : { gift: { obey: 2 }, burden: { danger: 1 } });
  }
  // A law that eats of the stores and a world that does it too leave nothing to decide about.
  w.hunger = Math.max(0, w.hunger - lines(w.laws).filter((x) => x?.burden?.income < 0).length);
  if (w.hunger) w.start.stores = Math.max(6, w.start.stores);
  return w;
}

/** Laws the rules cannot play become part of what people believe, so that nothing the player said is lost. */
function believed(w, laws, told) {
  for (const x of laws) {
    if (typeof x?.law !== 'string' || !x.law.trim()) continue;
    w.lore = [...lines(w.lore), x.law.slice(0, 300)];
    told.add(`„${x.law}“ kann das Spiel nicht als Gesetz berechnen. Es steht jetzt unter dem, was man glaubt.`);
  }
}

const problemsOf = (w) => [...checkWorld({ ...w, situations: undefined, trial: undefined, trialParts: undefined }), ...(w.hook ? [] : ['hook fehlt'])];

/** What could not be repaired is left out one by one before the whole world is lost. */
function without(w, id, told) {
  const wrong = (k) => new Set(problemsOf(w).map((p) => p.match(new RegExp(`^${k}\\.(\\d+)`))?.[1]).filter(Boolean).map(Number));
  for (const k of ['laws', 'peoples', 'lore']) {
    const bad = wrong(k);
    if (!bad.size) continue;
    const out = w[k].filter((x, i) => bad.has(i));
    w[k] = w[k].filter((x, i) => !bad.has(i));
    if (k === 'laws') believed(w, out, told);
    else told.add(k === 'peoples' ? `Ein Volk ließ sich nicht aufschreiben${out[0]?.name ? `: ${out[0].name}` : ''}. Sag es noch einmal.` : 'Ein Satz darüber, was man glaubt, ließ sich nicht aufschreiben. Sag ihn noch einmal.');
  }
  for (const k of ['omen', 'stakes', 'hookTable', 'hook']) if (problemsOf(w).some((p) => p.startsWith(k))) delete w[k];
  w.hook ??= `Am Abend davor sitzen alle beisammen. ${lines(w.persons)[0]?.name ?? 'Jemand'} sieht dich an. „Was soll das hier werden?“`;
  return mend(w, id, told);
}
const ofScene = (w, x) => checkWorld({ ...w, situations: [x] }).filter((t) => t.startsWith('situations'));

function mendScene(raw) {
  const x = structuredClone(raw);
  for (const k of Object.keys(x)) if (x[k] === null || x[k] === '' || x[k] === false) delete x[k];
  // The scenes of the world come before the general ones.
  x.weight = 12;
  if (x.min > 4) x.min = 4;
  if (x.where && !PLACES.includes(x.where)) delete x.where;
  if (x.visitors) for (const k of ['names', 'tells', 'gain']) if (!x.visitors[k] || !Object.keys(x.visitors[k]).length) delete x.visitors[k];
  if (x.load?.win && !x.load.win.stores) delete x.load.win;
  return x;
}

/** A world for the eyes of everybody. The secrets of its people are not among it. */
export function shown(w) {
  const text = (v) => (typeof v === 'string' ? v : '');
  return {
    ...Object.fromEntries(['id', 'title', 'pitch', 'opening', 'stakes', 'unit', 'role', 'hook', 'hookTable'].filter((k) => text(w[k])).map((k) => [k, w[k]])),
    peoples: lines(w.peoples).filter((p) => text(p?.name)).map((p) => ({ name: p.name, is: text(p.is) })),
    laws: lines(w.laws).filter((x) => text(x?.law)).map((x) => ({ name: text(x.name), law: x.law, ...(checkLaw(x).length ? {} : { how: `Wenn ${WHEN[x.when]}, ${demandText(x).replace(/^verlangt:?/i, 'zählt nur:').replace(/^verbietet:?/i, 'ist verboten:')}.`, gives: effectText(x.gift), costs: effectText(x.burden) }) })),
    lore: lines(w.lore).filter(text), scarce: text(w.names?.stores?.nom), place: text(w.names?.place?.nom), ...(text(w.names?.stores?.acc) && text(w.names?.place?.acc) ? { needs: { stores: w.names.stores.acc, place: w.names.place.acc } } : {}), outsiders: text(w.names?.outsiders?.nom), mouths: w.start?.mouths ?? 0,
    persons: lines(w.persons).filter((p) => text(p?.name)).map((p) => ({ id: text(p.id), name: p.name, is: text(p.is), ...(text(p.people) ? { people: p.people } : {}) })),
  };
}

export function createWorlds(llm, { artist = null } = {}) {
  /** What is being made at the moment. A later change makes the work of an earlier one void. */
  const jobs = new Map();
  const path = (id) => join(FOLDER, `${id}.json`);

  function read(id) {
    if (typeof id !== 'string' || !ID.test(id) || !existsSync(path(id))) return null;
    return JSON.parse(readFileSync(path(id), 'utf8'));
  }
  function save(id, file) {
    mkdirSync(FOLDER, { recursive: true });
    writeFileSync(`${path(id)}.part`, `${JSON.stringify(file, null, 1)}\n`);
    renameSync(`${path(id)}.part`, path(id));
  }
  function update(id, change) { const file = read(id); if (file) { change(file); save(id, file); } return file; }

  function nameFor(words) {
    const parts = words.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter((x) => x.length > 3 && !/^(eine[rmns]?|welt|soll|spielt?|haben|nicht|oder|dass|über|ueber|wird|wo)$/.test(x));
    const base = parts.slice(0, 3).join('-').slice(0, 38).replace(/-$/, '') || 'welt';
    let id = base;
    for (let i = 2; existsSync(path(id)) || jobs.has(id) || READY.includes(id); i++) id = `${base}-${i}`;
    return id;
  }

  async function write(job, input) {
    let t = '';
    for await (const part of llm.stream('world', input)) { t += part; job.draft = { ...job.world, ...readable(t) }; }
    const got = readable(t);
    if (!Object.keys(got).length) throw new Error('nothing readable');
    return got;
  }

  async function grow(id, job, words, talk) {
    const old = job.world;
    try {
      let got = await write(job, { words, ...(talk ? { talk } : {}), ...(old ? { world: old, ask: job.ask } : {}) });
      const ask = typeof got.ask === 'string' ? got.ask.slice(0, 300) : '';
      let told = new Set();
      let next = mend({ ...old, ...got }, id, told);
      for (let i = 0; i < REPAIRS; i++) {
        const problems = problemsOf(next);
        if (!problems.length) break;
        console.error(`world ${id}: ${problems.join('; ')}`);
        got = { ...got, ...await llm.json('world', { words, ...(talk ? { talk } : {}), problems, before: next }) };
        told = new Set();
        next = mend({ ...old, ...got }, id, told);
      }
      if (problemsOf(next).length) next = without(next, id, told);
      const left = problemsOf(next);
      if (left.length) throw new Error(left.join('; '));
      const same = (k) => JSON.stringify(old?.[k]) === JSON.stringify(next[k]);
      const stale = !old || Object.keys({ ...old, ...next }).some((k) => !QUIET.has(k) && !['situations', 'trial', 'trialParts'].includes(k) && !same(k));
      const file = read(id) ?? { made: new Date().toISOString(), words: [], drawn: [] };
      if (stale) for (const k of ['situations', 'trial', 'trialParts']) delete next[k];
      save(id, { ...file, words: [...file.words, words], ...(talk ? { talk } : {}), ask, world: next });
      Object.assign(job, { world: next, draft: null, ask, note: [...told].join(' '), state: 'ready' });
      if (stale || !next.situations) job.scenes = scenes(id, next, job).catch((err) => console.error(`scenes ${id}: ${err.message}`));
      goals(id, next, job).catch((err) => console.error(`goals ${id}: ${err.message}`));
      if (artist) {
        const places = SEEN.every(same) ? [] : PLACES;
        const people = next.persons.filter((p) => { const q = old?.persons.find((x) => x.id === p.id); return !q || ['is', 'pronoun', 'people'].some((k) => p[k] !== q[k]); }).map((p) => p.id);
        const known = file.drawn.filter((x) => !places.includes(x) && !people.includes(x));
        if (places.length || people.length) { update(id, (f) => { f.drawn = known; }); artist.draw(next, { places, people }, (name) => { if (job.world === next) update(id, (f) => { if (!f.drawn.includes(name)) f.drawn.push(name); }); }, () => job.world === next); }
      }
    } catch (err) {
      console.error(`world ${id}: ${err.message}`);
      job.draft = null;
      job.state = old ? 'ready' : 'failed';
      job.error = err.constructor.name === 'LlmError' ? err.message : 'Daraus ist noch keine Welt geworden. Sag es noch einmal, vielleicht etwas anders.';
    }
  }

  /** A person whose goal the rules could not check gets another one, while people already read. */
  async function goals(id, world, job) {
    const without = world.persons.filter((p) => !p.goal);
    if (!without.length) return;
    const got = await llm.json('world', { words: '', problems: without.map((p) => `persons: ${p.id} braucht goal mit text und when, Formen siehe oben`), before: world });
    if (job.world !== world) return;
    const ids = new Set(world.persons.map((p) => p.id));
    for (const p of without) { const goal = lines(got.persons).find((x) => x?.id === p.id)?.goal; if (fair(goal, ids)) p.goal = goal; }
    update(id, (f) => { for (const p of f.world.persons) p.goal ??= world.persons.find((x) => x.id === p.id)?.goal; });
  }

  async function scenes(id, world, job) {
    let input = { world };
    for (let i = 0; i <= 1; i++) {
      const got = await llm.json('scenes', input);
      const found = lines(got.situations).filter(plainObject).map(mendScene);
      const seen = new Set();
      const good = found.filter((x) => !ofScene(world, x).length && !seen.has(x.id) && seen.add(x.id));
      if (good.length < 3 && i === 0) { input = { world, problems: found.flatMap((x) => ofScene(world, x)), before: got }; continue; }
      if (good.length && !good.some((x) => x.first)) (good.find((x) => (x.min ?? 1) === 1) ?? good[0]).first = true;
      good.filter((x) => x.first).forEach((x, n) => { if (n) delete x.first; else { delete x.min; x.max = 1; } });
      const parts = Object.fromEntries(Object.entries(got.trialParts ?? {}).map(([k, v]) => [k, k === 'culprit' && typeof v === 'string' && !/^hat /.test(v) ? `hat ${v}` : v]).filter(([k, v]) => ['culprit', 'claim', 'fact'].includes(k) && typeof v === 'string' && v.trim() && v.length <= 300));
      const more = { situations: good, ...(typeof got.trial === 'string' && got.trial.trim() ? { trial: got.trial.slice(0, 900) } : {}), ...(Object.keys(parts).length ? { trialParts: parts } : {}) };
      if (job.world !== world || checkWorld({ ...world, ...more }).length) return;
      update(id, (f) => { Object.assign(f.world, more); });
      Object.assign(world, more);
      return;
    }
  }

  /** Begins a world from words and the talk about it, or changes one. */
  function make({ words, talk, id }) {
    const file = id ? read(id) : null;
    const key = file ? id : nameFor(words);
    const job = jobs.get(key) ?? { world: file?.world ?? null, ask: file?.ask ?? '' };
    if (job.state === 'writing') return { id: key };
    Object.assign(job, { state: 'writing', error: '', note: '', words, draft: null });
    jobs.set(key, job);
    grow(key, job, words, talk);
    return { id: key };
  }

  /** The next piece of a world, as it is written. */
  function talk(input) { llm.warm?.(['talk', 'world']); return llm.stream('talk', input); }

  function look(id) {
    const job = jobs.get(id);
    const file = read(id);
    if (!job && !file) return null;
    const w = job?.draft ?? job?.world ?? file?.world ?? {};
    return { id, state: job?.state ?? 'ready', world: { ...shown(w), id }, ask: job?.state === 'writing' ? '' : job?.ask ?? file?.ask ?? '', drawn: file?.drawn ?? [], ...(job?.error ? { error: job.error } : {}), ...(job?.note ? { note: job.note } : {}) };
  }

  const all = () => (existsSync(FOLDER) ? readdirSync(FOLDER).filter((f) => f.endsWith('.json')).map((f) => ({ id: f.slice(0, -5), at: statSync(join(FOLDER, f)).mtimeMs })).sort((a, b) => b.at - a.at).map(({ id }) => { const { world } = read(id); return { id, title: world.title, pitch: world.pitch ?? '' }; }) : []);
  /** The whole world for a game. Its scenes may still be on their way. */
  async function whole(id, wait = 60_000) {
    const job = jobs.get(id);
    if (job?.scenes) { let timer; await Promise.race([job.scenes, new Promise((ok) => { timer = setTimeout(ok, wait); })]); clearTimeout(timer); }
    return read(id)?.world ?? null;
  }

  return { make, talk, talkOf, look, all, whole, has: (id) => Boolean(read(id)), drawn: (id) => read(id)?.drawn ?? [] };
}
