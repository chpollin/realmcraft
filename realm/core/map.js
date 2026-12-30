// Where everything is. Places have neighbours, people stand somewhere, and the plan of a power is a way over the land.

import { NEAREST, atlas, noise, room, spread, stack } from '../public/js/land.js';
import { PLAN, alive, banner, hold, idFor, isPlace, isPower, line, listOf, readThing } from './things.js';
import { tr } from '../../shared/public/js/say.js';

const GROUNDS = ['wald', 'tot', 'pilz', 'moor', 'salz', 'knochen', 'dorf', 'wasser', 'sand', 'fels', 'krater', 'haus', 'beet', 'rohr', 'leer'];
const SITS = ['giant', 'hut', 'pyre', 'tent', 'bank', 'lock', 'hall', 'mast'];
const UNITS = ['mensch', 'volk', 'macht'];
const [WIDE, DEEP] = [11.5, 7.6]; // the LLM places on a sheet of 100 by 100
const START = 3;
/** What a map can be made of. Rooms and storeys have other neighbours than open country, so the rules know the form. */
export const FORMS = ['land', 'stadt', 'inseln', 'bau', 'turm', 'netz'];

const all = (s) => Object.values(s.things);
export const places = (s) => all(s).filter(isPlace);
/** A place people have only heard of. What is really there stays with the server. */
export const rumoured = (t) => isPlace(t) && !t.known && Boolean(t.heard?.open);
/** Whoever stands on the map and can do something. */
export const isUnit = (t) => alive(t) && UNITS.includes(t.kind) && Boolean(t.at);
export const unitsAt = (s, id) => all(s).filter((t) => isUnit(t) && t.at === id);
/** Those of the players who stand somewhere. */
export const ours = (s, id) => unitsAt(s, id).filter((t) => t.known && t.side === 'wir');

const lands = new Map(); // the last few maps, because one round asks for the same land many times
export function neighbours(s) {
  const points = places(s).map(({ id, x, y }) => ({ id, x, y })), key = JSON.stringify([s.form, points]);
  if (!lands.has(key)) {
    const { cells } = atlas(points, s.form);
    if (lands.size > 8) lands.delete(lands.keys().next().value);
    lands.set(key, Object.fromEntries(points.map((p) => [p.id, cells[p.id].near.filter((n) => !n.startsWith('~'))])));
  }
  return lands.get(key);
}
/** The way from one place to another over land people know of, without its beginning. Nothing if there is none. */
export function wayTo(s, from, to) {
  const near = neighbours(s), before = new Map([[from, null]]), row = [from];
  while (row.length) {
    const at = row.shift();
    if (at === to) { const out = []; for (let p = at; p !== from; p = before.get(p)) out.unshift(p); return out; }
    for (const n of near[at] ?? []) if (!before.has(n) && (s.things[n].known || rumoured(s.things[n]))) { before.set(n, at); row.push(n); }
  }
  return null;
}
/** How much harder a place is because it is far away. */
export function farther(s, from, to) { if (!from || from === to) return 0; const way = wayTo(s, from, to); return way ? Math.min(2, way.length - 1) : 2; }

/** The place of a step of a plan. A way begins where the power is and can have fewer places than the plan has steps. */
export const stationOf = (s, power, step) => { const all = (power.plan.way ?? []).filter((id) => isPlace(s.things[id])), way = all.length > 1 ? all.slice(1) : all; return way.length ? way[Math.min(way.length - 1, Math.floor((step * way.length) / PLAN))] : undefined; };
/** A way for a plan that has none: to the farthest place of the players. */
export function lead(s, power, wish) {
  const good = listOf(wish).filter((id, i, l) => typeof id === 'string' && isPlace(s.things[id]) && s.things[id].known && l.indexOf(id) === i).slice(0, PLAN);
  if (good.length < 2) {
    const start = s.things[power.at] ? power.at : places(s).find((p) => banner(p) === power.id)?.id ?? places(s).find((p) => p.known)?.id;
    const ways = places(s).filter((p) => p.known && p.id !== start).map((p) => ({ own: p.side === 'wir', way: wayTo(s, start, p.id)?.filter((id) => s.things[id].known) })).filter((w) => w.way?.length);
    ways.sort((a, b) => b.own - a.own || b.way.length - a.way.length);
    good.splice(0, good.length, ...(ways[0]?.way.slice(0, PLAN) ?? (start ? [start] : [])));
  }
  power.plan.way = good;
}

/** Lays a map anew before anything has happened on it. A plan goes on from neighbour to neighbour, as long as it has steps enough for that. */
export function relay(s, spots, form) {
  s.form = FORMS.includes(form) ? form : 'land';
  for (const { id, x, y } of s.form === 'turm' ? stack(places(s)) : spots) if (isPlace(s.things[id])) Object.assign(s.things[id], { x, y });
  for (const t of all(s)) if (t.plan?.way?.length > 1) {
    const [first, ...rest] = t.plan.way, way = rest.reduce((w, id) => [...w, ...(wayTo(s, w.at(-1), id) ?? [id])], [first]).filter((id, i, l) => l.indexOf(id) === i);
    if (way.length <= PLAN && way.every((id) => s.things[id].known)) t.plan.way = way;
  }
}

/** Everybody who can do something stands somewhere, and every plan has its way. */
export function settleIn(s) {
  const land = places(s).filter((p) => p.known);
  if (!land.length) return;
  const some = (t, list) => list[Math.floor(noise(t.id) * list.length)];
  for (const t of all(s)) {
    if (isPlace(t) || ['gesetz', 'kraft', 'wissen'].includes(t.kind)) { delete t.at; continue; }
    if (isPlace(s.things[t.at]) && s.things[t.at].known) continue;
    const home = land.filter((p) => banner(p) === banner(t) && banner(t));
    t.at = some(t, home.length ? home : land.filter((p) => !banner(p)).length ? land.filter((p) => !banner(p)) : land).id;
  }
  for (const t of all(s)) if (alive(t) && t.plan && !(t.plan.way?.length)) lead(s, t);
}

/** A place that comes to the map later lies beside another. */
export function addPlace(s, t, beside) {
  const near = isPlace(s.things[beside]) ? s.things[beside] : places(s).find((p) => p.known);
  if (!near) return;
  Object.assign(t, room(places(s), near), { ground: GROUNDS.includes(t.ground) ? t.ground : near.ground });
  if (t.side === 'sie' && !t.of) t.side = 'offen';
}
/** What lies beyond a place that was found is talked about from now on. */
export function openRumours(s, id) { const out = []; for (const n of neighbours(s)[id] ?? []) { const t = s.things[n]; if (!t.known && t.heard && !t.heard.open) { t.heard.open = true; out.push(n); } } return out; }

const look = (raw) => ({ ground: GROUNDS.includes(raw?.ground) ? raw.ground : 'leer', ...(SITS.includes(raw?.sits) ? { sits: raw.sits } : {}), ...(raw?.store === true ? { yields: true } : {}) });
const readHeard = (raw) => ({ as: line(raw?.as, 40).replace(/^./, (c) => c.toUpperCase()), by: line(raw?.by, 40), text: line(raw?.text, 160) });
/** A rumour, and what is really there. Without a truth of its own it is true. */
export function readRumour(raw) {
  const heard = readHeard(raw), f = raw?.found ?? {};
  if (!heard.as || !heard.text) return null;
  const t = readThing({ name: heard.as, text: heard.text, force: tr`Wer dort steht, sieht weiter.`, price: tr`Der Weg dorthin ist weit.`, ...f, kind: 'ort' }, { known: false, from: { round: 0 } });
  return t && { ...t, ...look(f), heard: { ...heard, right: raw.right !== false } };
}

/** Puts a world on the map. problems says what is missing, in words for the LLM. */
export function readChart(s, raw) {
  // The map is asked for in hundredths. A number far beyond them would make the land endless to compute.
  const spot = (v, id) => (Number.isFinite(Number(v)) && Number(v) ? Math.min(110, Math.max(-10, Number(v))) : 50 * noise(id) + 25);
  const problems = [], points = [], put = (id, r) => points.push({ id, x: spot(r?.x, `${id}x`) * WIDE, y: spot(r?.y, `${id}y`) * DEEP });
  const owner = [], ways = Object.entries(raw?.ways ?? {});
  // A place can only belong to somebody with a plan. What belongs to another power belongs to the one whose way leads there.
  const lord = (of, at) => { const t = Object.hasOwn(s.things, of) ? s.things[of] : null; return !t || t.plan || t.side === 'wir' ? of : ways.find(([id, way]) => s.things[id]?.plan && listOf(way).includes(at))?.[0] ?? ''; };
  const add = (t) => { const id = idFor(t.name, s.things); s.things[id] = { id, ...t }; return id; };
  for (const r of listOf(raw?.places).slice(0, 14)) {
    let id = Object.hasOwn(s.things, r?.id) && s.things[r.id].kind === 'ort' ? r.id : '';
    if (!id) { const t = readThing({ ...r, kind: 'ort', side: 'offen' }, { known: true, from: { round: 0 } }); if (!t) { problems.push(`places: „${line(r?.name, 60) || r?.id || '?'}“ braucht name, text, force und price`); continue; } const taken = typeof r.id === 'string' && /^[a-z][a-z0-9]{1,19}$/.test(r.id) && !Object.hasOwn(s.things, r.id) && !Object.hasOwn(Object.prototype, r.id); if (taken) s.things[id = r.id] = { id: r.id, ...t }; else id = add(t); }
    if (points.some((p) => p.id === id)) continue;
    Object.assign(s.things[id], look(r), line(r.gives) ? { gives: line(r.gives, 40) } : {});
    put(id, r); owner.push([id, r.of]);
  }
  for (const t of all(s)) if (t.kind === 'ort' && alive(t) && !points.some((p) => p.id === t.id)) { Object.assign(t, look({})); put(t.id, {}); owner.push([t.id, t.side === 'wir' ? 'wir' : '']); }
  const known = points.length;
  for (const r of listOf(raw?.rumours).slice(0, 9)) { const t = readRumour(r); if (!t) continue; const id = idFor(t.heard.as, s.things); s.things[id] = { id, ...t }; put(id, r); owner.push([id, r.found?.of]); }
  for (const p of spread(points)) Object.assign(s.things[p.id], { x: p.x, y: p.y });
  for (const [id, of] of owner) hold(s, s.things[id], typeof of === 'string' ? lord(of, id) : '');
  for (const r of listOf(raw?.groups).slice(0, 5)) { const t = readThing({ ...r, kind: r?.kind === 'macht' ? 'macht' : 'volk', plan: undefined }, { known: true, from: { round: 0 } }); if (t && !all(s).some((x) => x.name === t.name)) s.things[add(t)].of = lord(r.of, r.at); }
  for (const [id, at] of Object.entries(raw?.at ?? {})) if (Object.hasOwn(s.things, id) && isPlace(s.things[at])) s.things[id].at = at;
  for (const [id, of] of Object.entries(raw?.of ?? {})) if (Object.hasOwn(s.things, id) && !isPlace(s.things[id])) s.things[id].of = lord(of, raw?.at?.[id]);
  for (const t of all(s)) if (!isPlace(t) && 'of' in t) { const p = Object.hasOwn(s.things, t.of) ? s.things[t.of] : null; if (alive(p) && isPower(p) && !t.plan && !t.player && t.side !== 'wir') t.side = 'sie'; else delete t.of; }
  for (const t of all(s)) if (t.plan) { delete t.plan.way; const way = raw?.ways?.[t.id]; if (way) lead(s, t, way); if (alive(t) && listOf(way).filter((id) => isPlace(s.things[id])).length < 3) problems.push(`ways: „${t.id}“ braucht einen Weg aus vier bis sechs Orten`); }
  settleIn(s);
  // Of what lies farther out nobody has heard yet.
  for (const p of places(s).filter((x) => x.known)) openRumours(s, p.id);
  if (points.length > known && !places(s).some(rumoured)) places(s).find((p) => p.heard).heard.open = true;
  const scarce = all(s).find((t) => t.kind === 'vorrat' && alive(t) && t.known);
  s.store = { id: scarce?.id ?? '', name: line(scarce?.name ?? s.signs?.stores, 40), n: START };
  if (known < 8) problems.push('places: es fehlen Orte, mindestens acht');
  if (points.length - known < 5) problems.push('rumours: es fehlen Gerüchte, mindestens sechs');
  if (!places(s).some((p) => p.side === 'wir')) problems.push('places: mindestens zwei Orte gehören „wir“');
  if (!places(s).some((p) => p.known && p.yields)) problems.push('places: mindestens drei Orte brauchen store true');
  if (all(s).filter((t) => isUnit(t) && t.side === 'wir').length < 2) problems.push('groups: es fehlt eine Gruppe mit side wir');
  s.map = true;
  return problems;
}

export { NEAREST };
