// The land of a world that lies at a real place: where its places are, its river and streets, and a photograph of what is known.
// Only names of real places leave the computer. Without a network, or when nothing is found, the map stays as it was invented.
//   OpenStreetMap (Nominatim, Overpass), © OpenStreetMap contributors, ODbL
//   Wikidata and Wikimedia Commons, each photograph under its own free licence, which is shown with it

import { NEAREST, spread } from './public/js/land.js';

const AGENT = { 'User-Agent': 'RealmCraft-game' };
const PAUSE = 1100; // Nominatim asks for no more than one request in a second
const WAIT = 25_000, MOST = 24e6, PHOTO = 2e6;
const CITY = 14_000, REGION = 90_000, COAST = 120_000; // metres across. Farther out there is too much to fetch, and only the positions are real.
const SHEET = { x: 575, y: 380, w: 640, h: 420 }, RIM = 330;

const pause = (ms) => new Promise((r) => { setTimeout(r, ms); });
async function bytes(url, most) {
  const res = await fetch(url, { headers: AGENT, signal: AbortSignal.timeout(WAIT) });
  if (!res.ok) throw new Error(`${new URL(url).host} answers ${res.status}`);
  const parts = []; let n = 0;
  for await (const p of res.body) { n += p.length; if (n > most) throw new Error(`${new URL(url).host} sends too much`); parts.push(p); }
  return Buffer.concat(parts);
}
const json = async (url, most = MOST) => JSON.parse(await bytes(url, most));
const address = (base, q) => `${base}?${new URLSearchParams(q)}`;

/** Longitude and latitude as metres to the east and south of a point. */
const metres = (o) => { const k = Math.cos(o.lat * Math.PI / 180) * 111_320; return ({ lat, lon }) => ({ x: (lon - o.lon) * k, y: (o.lat - lat) * 110_540 }); };
const real = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 85 && Math.abs(p.lon) <= 180;

/** A whole quarter or town has a picture of anything in it, which need not be what the world means. */
const AREA = /^(city|town|village|suburb|quarter|neighbourhood|city_district|district|municipality|county|state|region|hamlet)$/;
async function find(name) {
  const [r] = await json(address('https://nominatim.openstreetmap.org/search', { format: 'jsonv2', limit: 1, extratags: 1, q: name.slice(0, 90) }), 1e6);
  return r ? { lat: Number(r.lat), lon: Number(r.lon), item: /^Q\d+$/.test(r.extratags?.wikidata) && !AREA.test(r.addresstype) ? r.extratags.wikidata : '' } : null;
}

/**
 * Puts places of the earth on the sheet. known: [{ id, x, y }] in metres, far: those only heard of, which lie around them.
 * Returns the places, and how any other point in metres comes on the same sheet.
 */
export function lay(known, far) {
  const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], c = { x: mid(known.map((p) => p.x)), y: mid(known.map((p) => p.y)) };
  const off = (p) => Math.hypot(p.x - c.x, p.y - c.y), most = Math.max(1, [...known.map(off)].sort((a, b) => a - b)[Math.floor(known.length * .8)] * 1.35);
  // One place far outside would press all others together. It comes nearer and keeps its direction.
  const held = known.map((p) => { const d = off(p), k = d > most ? (most + (d - most) * .12) / d : 1; return { id: p.id, x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k, true: k === 1 }; });
  const xs = held.map((p) => p.x), ys = held.map((p) => p.y), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(SHEET.w / Math.max(1, x1 - x0), SHEET.h / Math.max(1, y1 - y0)), base = (p) => ({ x: SHEET.x + (p.x - (x0 + x1) / 2) * scale, y: SHEET.y + (p.y - (y0 + y1) / 2) * scale });
  const inner = held.map((p) => ({ ...p, ...base(p) }));
  // Pushed apart little by little, they keep their directions to each other.
  const grown = (l) => { for (let least = 20; least <= NEAREST; least += 10) l = spread(l, least); return l; }, known1 = grown(inner);
  // What is only heard of lies outside, near enough that a way leads there. It keeps about its direction, but the sheet should not grow in height, because then everything on it gets smaller.
  const tops = known1.map((p) => p.y), [high, low] = [Math.min(...tops), Math.max(...tops)], around = [], TURNS = 24;
  for (const p of far) {
    const q = p.sheet ? p : base(p), a = Math.atan2(q.y - SHEET.y, q.x - SHEET.x);
    const spots = Array.from({ length: TURNS }, (_, i) => {
      const turn = (i - TURNS / 2) * 2 * Math.PI / TURNS, on = (r) => ({ id: p.id, x: SHEET.x + Math.cos(a + turn) * r, y: SHEET.y + Math.sin(a + turn) * r });
      let r = SHEET.w;
      while (r > 0 && known1.every((k) => Math.hypot(k.x - on(r).x, k.y - on(r).y) > NEAREST * 1.15)) r -= 6;
      const at = on(r);
      return { at, cost: Math.abs(turn) * 60 + Math.max(0, high - at.y, at.y - low) * 1.5 + around.reduce((n, o) => n + Math.max(0, NEAREST * 1.3 - Math.hypot(o.x - at.x, o.y - at.y)) * 3, 0) };
    });
    around.push(spots.reduce((m, s) => (s.cost < m.cost ? s : m)).at);
  }
  const placed = grown([...known1, ...around]);
  const pins = inner.map((p, i) => ({ x: p.x, y: p.y, dx: placed[i].x - p.x, dy: placed[i].y - p.y, true: p.true })).filter((p) => p.true);
  // Places need room for their names. Streets and rivers give way in the same direction, so that everything stays on its side of the river.
  const bend = (p) => { const q = base(p); let n = 0, dx = 0, dy = 0; for (const a of pins) { const w = 1 / ((q.x - a.x) ** 2 + (q.y - a.y) ** 2 + 900); n += w; dx += a.dx * w; dy += a.dy * w; } return n ? { x: q.x + dx / n, y: q.y + dy / n } : q; };
  return { places: placed.map(({ id, x, y }) => ({ id, x, y })), scale, bend, back: (q) => ({ x: (q.x - SHEET.x) / scale + (x0 + x1) / 2, y: (q.y - SHEET.y) / scale + (y0 + y1) / 2 }) };
}

const ROAD = { motorway: 'main', trunk: 'main', primary: 'main', secondary: 'main', tertiary: 'street', residential: 'lane', living_street: 'lane', unclassified: 'lane', pedestrian: 'street' };
/** Which line of the map something of OpenStreetMap becomes. */
export function kindOf(t = {}) {
  if (t.natural === 'coastline') return 'coast';
  if (t.natural === 'water' || t.waterway === 'riverbank') return 'water';
  if (/^(river|canal)$/.test(t.waterway)) return t.tunnel ? '' : t.waterway;
  if (t.railway === 'rail') return 'rail';
  if (t.leisure === 'park' || /^(forest|cemetery)$/.test(t.landuse) || t.natural === 'wood') return 'green';
  return Object.hasOwn(ROAD, t.highway) ? ROAD[t.highway] : '';
}
const CLOSED = ['water', 'green'];
/** Leaves out the points that nobody would miss. */
export function thin(pts, least = 1.6) {
  if (pts.length < 3) return pts;
  const [a, z] = [pts[0], pts.at(-1)], dx = z.x - a.x, dy = z.y - a.y, len = Math.hypot(dx, dy);
  let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], d = len ? Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / len : Math.hypot(p.x - a.x, p.y - a.y); if (d > far) [far, at] = [d, i]; }
  return far <= least ? [a, z] : [...thin(pts.slice(0, at + 1), least).slice(0, -1), ...thin(pts.slice(at), least)];
}
const FAR = 5000;
/**
 * The water beyond a coast. OpenStreetMap has no surface for the sea, only its coast, with the land on the left of each line.
 * Returns nothing when a coast ends in the middle of the sheet, because then nobody knows on which side the water is.
 */
export function sea(coasts, [x0, y0, x1, y1]) {
  const same = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < .01, rest = coasts.filter((l) => l.length > 1).map((l) => [...l]), chains = [];
  while (rest.length) {
    const c = rest.pop();
    for (let i = 0; i < rest.length && !same(c[0], c.at(-1)); i++) {
      if (same(rest[i][0], c.at(-1))) c.push(...rest[i].slice(1)); else if (same(rest[i].at(-1), c[0])) c.unshift(...rest[i].slice(0, -1)); else continue;
      rest.splice(i, 1); i = -1;
    }
    chains.push(c);
  }
  const within = (p) => p.x > x0 && p.y > y0 && p.x < x1 && p.y < y1, parts = [], rings = [];
  // Where a line leaves the sheet: the point on its edge.
  const cross = (a, b) => { let [lo, hi] = [0, 1]; for (let i = 0; i < 30; i++) { const t = (lo + hi) / 2, p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; if (within(p) === within(a)) lo = t; else hi = t; } return { x: a.x + (b.x - a.x) * lo, y: a.y + (b.y - a.y) * lo }; };
  for (const c of chains) {
    const ring = same(c[0], c.at(-1));
    if (c.every(within)) { if (!ring) return ''; rings.push(c); continue; }
    if (!c.some(within)) continue;
    // A ring is begun outside, so that no part of it is cut in the middle.
    const from = c.findIndex((p) => !within(p)), l = ring ? [...c.slice(from), ...c.slice(1, from + 1)] : c;
    if (within(l[0]) || within(l.at(-1))) return '';
    let part = null;
    for (let i = 1; i < l.length; i++) {
      if (!within(l[i - 1]) && within(l[i])) part = [cross(l[i - 1], l[i])];
      if (within(l[i])) part.push(l[i]); else if (part) { part.push(cross(l[i - 1], l[i])); parts.push(part); part = null; }
    }
  }
  if (!parts.length && !rings.length) return '';
  // Around the edge like a clock, beginning at the upper left. In this direction the sheet lies on the right hand, as the water does.
  const w = x1 - x0, h = y1 - y0, round = 2 * (w + h), near = (a, b) => Math.abs(a - b) < .5;
  const along = (p) => (near(p.y, y0) ? p.x - x0 : near(p.x, x1) ? w + p.y - y0 : near(p.y, y1) ? w + h + x1 - p.x : 2 * w + h + y1 - p.y);
  const out = (p) => ({ x: near(p.x, x0) ? x0 - FAR : near(p.x, x1) ? x1 + FAR : p.x, y: near(p.y, y0) ? y0 - FAR : near(p.y, y1) ? y1 + FAR : p.y });
  const corners = [[x1, y0, w], [x1, y1, w + h], [x0, y1, 2 * w + h], [x0, y0, round]].map(([x, y, at]) => ({ at, p: out({ x, y }) })), write = (l) => `M${l.map((p) => `${Math.round(p.x)} ${Math.round(p.y)}`).join('L')}Z`, d = [];
  const open = new Set(parts);
  for (const first of parts) {
    if (!open.has(first)) continue;
    const l = [];
    for (let part = first; open.has(part);) {
      open.delete(part); l.push(...thin(part));
      const at = along(part.at(-1)), way = (q) => (along(q) - at + round) % round, next = parts.reduce((a, b) => (way(b[0]) < way(a[0]) ? b : a));
      l.push(out(part.at(-1)), ...corners.map((c) => ({ ...c, far: (c.at - at + round) % round })).filter((c) => c.far < way(next[0])).sort((a, b) => a.far - b.far).map((c) => c.p), out(next[0]));
      part = next;
    }
    d.push(write(l));
  }
  // Without a coast that reaches the edge there is either an island with water all around, or an inland water.
  const turn = (l) => l.reduce((n, p, i) => { const q = l[(i + 1) % l.length]; return n + p.x * q.y - q.x * p.y; }, 0);
  if (!parts.length && rings.some((r) => turn(r) < 0)) d.push(write([out({ x: x0, y: y0 }), out({ x: x1, y: y0 }), out({ x: x1, y: y1 }), out({ x: x0, y: y1 })]));
  return [...d, ...rings.map((r) => write(thin(r)))].join('');
}
function drawLines(elements, to, box, far) {
  const out = {}, coasts = [], inside = (b) => (p) => p.x > b[0] && p.y > b[1] && p.x < b[2] && p.y < b[3], near = inside(box), wide = inside(far);
  for (const e of elements) {
    const kind = kindOf(e.tags);
    if (!kind) continue;
    for (const line of e.geometry ? [e.geometry] : (e.members ?? []).map((m) => m.geometry)) {
      const pts = (line ?? []).filter(real).map(to);
      if (kind === 'coast') coasts.push(pts);
      if (!pts.some(kind === 'coast' ? wide : near)) continue;
      const small = thin(pts), xs = small.map((p) => p.x), ys = small.map((p) => p.y);
      if (CLOSED.includes(kind) && (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) < 60) continue;
      const first = small[0], last = small.at(-1), ring = CLOSED.includes(kind) && Math.hypot(first.x - last.x, first.y - last.y) < 2;
      (out[kind] ??= []).push(`M${small.map((p) => `${Math.round(p.x)} ${Math.round(p.y)}`).join('L')}${ring ? 'Z' : ''}`);
    }
  }
  const water = sea(coasts, far);
  if (water) out.sea = [water];
  return Object.fromEntries(Object.entries(out).map(([k, l]) => [k, l.join('')]));
}
async function lines(to, l, centre, box) {
  const corner = [l.back({ x: box[0], y: box[1] }), l.back({ x: box[2], y: box[3] })], k = Math.cos(centre.lat * Math.PI / 180) * 111_320, wide = corner[1].x - corner[0].x;
  if (wide > REGION) return {};
  const around = ([a, b]) => [centre.lat - b.y / 110_540, centre.lon + a.x / k, centre.lat - a.y / 110_540, centre.lon + b.x / k].map((v) => v.toFixed(5)).join(','), area = around(corner);
  // Everything small only where people play, farther out it would be nothing but noise.
  const play = [l.back({ x: box[0] + RIM * 1.4, y: box[1] + RIM * 1.4 }), l.back({ x: box[2] - RIM * 1.4, y: box[3] - RIM * 1.4 })], inner = around(play), city = wide <= CITY, close = play[1].x - play[0].x <= CITY;
  const green = ['way["leisure"="park"]', 'way["landuse"~"^(forest|cemetery)$"]', 'way["natural"="wood"]'], ways = (r) => `way["highway"~"^(${r})$"]`, lanes = Object.keys(ROAD).filter((r) => ROAD[r] === 'lane').join('|'), streets = 'secondary|tertiary|pedestrian';
  const ask = [`way["waterway"~"^(river${city ? '|canal' : ''})$"]`, 'way["natural"="water"]', 'relation["natural"="water"]', ways(`motorway|trunk|primary${city ? `|${streets}` : ''}`), 'way["railway"="rail"][!"service"]', ...(city ? green : [])], here = close ? [ways(lanes), ...(city ? [] : [ways(streets), ...green])] : [];
  const { elements = [] } = await json(address('https://overpass-api.de/api/interpreter', { data: `[out:json][timeout:20];(${ask.map((a) => `${a}(${area});`).join('')}${here.map((a) => `${a}(${inner});`).join('')});out geom;` }));
  // The coast is fetched from farther away, so that the sea does not end where somebody looks.
  const more = Math.min(1700, (COAST - wide) * l.scale / 2), far = [box[0] - more, box[1] - more, box[2] + more, box[3] + more], shore = await json(address('https://overpass-api.de/api/interpreter', { data: `[out:json][timeout:20];way["natural"="coastline"](${around([l.back({ x: far[0], y: far[1] }), l.back({ x: far[2], y: far[3] })])});out geom;` }));
  return drawLines([...elements, ...(shore.elements ?? [])], (p) => l.bend(to(p)), box, far);
}

const plain = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
/** Photographs of what has an entry in Wikidata. items: { id: 'Q…' } */
async function photos(items) {
  const ids = Object.entries(items), out = {};
  if (!ids.length) return out;
  const { entities = {} } = await json(address('https://www.wikidata.org/w/api.php', { action: 'wbgetentities', props: 'claims', format: 'json', ids: [...new Set(Object.values(items))].slice(0, 40).join('|') }));
  const file = (q) => entities[q]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value, names = [...new Set(ids.map(([, q]) => file(q)).filter(Boolean))];
  if (!names.length) return out;
  const { query } = await json(address('https://commons.wikimedia.org/w/api.php', { action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: 960, titles: names.map((n) => `File:${n}`).join('|') }));
  for (const [id, q] of ids) {
    const page = file(q) && Object.values(query?.pages ?? {}).find((p) => p.title === `File:${file(q).replaceAll('_', ' ')}`), i = page?.imageinfo?.[0], licence = plain(i?.extmetadata?.LicenseShortName?.value), url = i?.thumburl;
    // The photograph is redrawn in the pencil of the world, so its licence has to allow changes.
    if (!url || !/^(CC0|CC BY|Public domain)/i.test(licence) || /ND/.test(licence) || !/\.wikimedia\.org$/.test(new URL(url).host)) continue;
    try { const data = await bytes(url, PHOTO); if (data[0] === 0xff && data[1] === 0xd8) out[id] = { data, by: `${plain(i.extmetadata.Artist?.value).slice(0, 70) || 'Wikimedia Commons'}, ${licence}`, from: i.descriptionurl }; } catch (err) { console.error(`photograph: ${err.message}`); }
  }
  return out;
}

/**
 * centre: { find, lat, lon }, places: [{ id, known, x, y, find, lat, lon }] with the names under which they are looked up.
 * Returns nothing when too little of it is real, otherwise { places, lines, photos }.
 */
export async function survey({ centre, places }) {
  const town = await find(centre.find) ?? (real(centre) ? centre : null);
  if (!town) return null;
  const to = metres(town), near = (p) => { const q = to(p); return Math.hypot(q.x, q.y); }, spots = new Map(), items = {};
  const looked = places.filter((p) => p.find), guesses = looked.filter(real).map(near).sort((a, b) => a - b), reach = Math.max(12_000, (guesses[Math.floor(guesses.length * .8)] ?? 0) * 3);
  for (const p of looked) {
    await pause(PAUSE);
    const got = await find(p.find).catch(() => null), at = got && near(got) < reach ? got : real(p) && near(p) < reach ? p : null;
    if (at) { spots.set(p.id, to(at)); if (at === got && got.item) items[p.id] = got.item; }
  }
  const known = places.filter((p) => p.known), sure = known.filter((p) => spots.has(p.id));
  if (sure.length < Math.max(4, known.length / 2)) return null;
  // What nobody can find lies beside those that were found, in the direction in which it was invented.
  const xs = sure.map((p) => spots.get(p.id).x), ys = sure.map((p) => spots.get(p.id).y), box0 = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const guess = (p) => ({ x: box0[0] + (p.x - 230) / 690 * (box0[1] - box0[0]), y: box0[2] + (p.y - 150) / 460 * (box0[3] - box0[2]) });
  const l = lay(known.map((p) => ({ id: p.id, ...(spots.get(p.id) ?? guess(p)) })), places.filter((p) => !p.known).map((p) => (spots.has(p.id) ? { id: p.id, ...spots.get(p.id) } : { id: p.id, x: p.x, y: p.y, sheet: true })));
  const px = l.places.map((p) => p.x), py = l.places.map((p) => p.y), box = [Math.min(...px) - RIM, Math.min(...py) - RIM, Math.max(...px) + RIM, Math.max(...py) + RIM];
  const [drawn, pictures] = await Promise.all([lines(to, l, town, box).catch((err) => { console.error(`map: ${err.message}`); return {}; }), photos(items).catch((err) => { console.error(`photographs: ${err.message}`); return {}; })]);
  return { places: l.places, lines: drawn, photos: pictures };
}
