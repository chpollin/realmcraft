// The land of a world that lies at a real place: where its places are, its river and streets, and a photograph of what is known.
// Only names of real places leave the computer. Without a network, or when nothing is found, the map stays as it was invented.
//   OpenStreetMap (Nominatim, Overpass), © OpenStreetMap contributors, ODbL
//   Wikidata and Wikimedia Commons, each photograph under its own free licence, which is shown with it

import { NEAREST, spread } from './public/js/land.js';

const AGENT = { 'User-Agent': 'RealmCraft-game' };
const PAUSE = 1100; // Nominatim asks for no more than one request in a second
const WAIT = 25_000, MOST = 24e6, PHOTO = 2e6;
const CITY = 14_000, REGION = 90_000; // metres across. Farther out there is too much to fetch, and only the positions are real.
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

async function find(name) {
  const [r] = await json(address('https://nominatim.openstreetmap.org/search', { format: 'jsonv2', limit: 1, extratags: 1, q: name.slice(0, 90) }), 1e6);
  return r ? { lat: Number(r.lat), lon: Number(r.lon), item: /^Q\d+$/.test(r.extratags?.wikidata) ? r.extratags.wikidata : '' } : null;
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
  // What is only heard of lies outside in its direction, but near enough that a way leads there.
  const around = far.map((p) => {
    const q = p.sheet ? p : base(p), a = Math.atan2(q.y - SHEET.y, q.x - SHEET.x), on = (r) => ({ id: p.id, x: SHEET.x + Math.cos(a) * r, y: SHEET.y + Math.sin(a) * r });
    let r = SHEET.w;
    while (r > 0 && known1.every((k) => Math.hypot(k.x - on(r).x, k.y - on(r).y) > NEAREST * 1.15)) r -= 6;
    return on(r);
  });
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
function drawLines(elements, to, box) {
  const out = {}, within = (p) => p.x > box[0] && p.y > box[1] && p.x < box[2] && p.y < box[3];
  for (const e of elements) {
    const kind = kindOf(e.tags);
    if (!kind) continue;
    for (const line of e.geometry ? [e.geometry] : (e.members ?? []).map((m) => m.geometry)) {
      const pts = (line ?? []).filter(real).map(to);
      if (!pts.some(within)) continue;
      const small = thin(pts), xs = small.map((p) => p.x), ys = small.map((p) => p.y);
      if (CLOSED.includes(kind) && (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) < 60) continue;
      const first = small[0], last = small.at(-1), ring = CLOSED.includes(kind) && Math.hypot(first.x - last.x, first.y - last.y) < 2;
      (out[kind] ??= []).push(`M${small.map((p) => `${Math.round(p.x)} ${Math.round(p.y)}`).join('L')}${ring ? 'Z' : ''}`);
    }
  }
  return Object.fromEntries(Object.entries(out).map(([k, l]) => [k, l.join('')]));
}
async function lines(to, l, centre, box) {
  const corner = [l.back({ x: box[0], y: box[1] }), l.back({ x: box[2], y: box[3] })], k = Math.cos(centre.lat * Math.PI / 180) * 111_320, wide = corner[1].x - corner[0].x;
  if (wide > REGION) return {};
  const around = ([a, b]) => [centre.lat - b.y / 110_540, centre.lon + a.x / k, centre.lat - a.y / 110_540, centre.lon + b.x / k].map((v) => v.toFixed(5)).join(','), area = around(corner);
  // Small streets only where people play, farther out they would be nothing but noise.
  const inner = around([l.back({ x: box[0] + RIM * 1.4, y: box[1] + RIM * 1.4 }), l.back({ x: box[2] - RIM * 1.4, y: box[3] - RIM * 1.4 })]), small = Object.keys(ROAD).filter((r) => ROAD[r] === 'lane').join('|');
  const roads = `motorway|trunk|primary${wide > CITY ? '' : '|secondary|tertiary|pedestrian'}`;
  const ask = [`way["waterway"~"^(river${wide > CITY ? '' : '|canal'})$"]`, 'way["natural"="coastline"]', 'way["natural"="water"]', 'relation["natural"="water"]', `way["highway"~"^(${roads})$"]`, 'way["railway"="rail"][!"service"]', ...(wide > CITY ? [] : ['way["leisure"="park"]', 'way["landuse"~"^(forest|cemetery)$"]', 'way["natural"="wood"]'])];
  const { elements = [] } = await json(address('https://overpass-api.de/api/interpreter', { data: `[out:json][timeout:20];(${ask.map((a) => `${a}(${area});`).join('')}${wide > CITY ? '' : `way["highway"~"^(${small})$"](${inner});`});out geom;` }));
  return drawLines(elements, (p) => l.bend(to(p)), box);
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
