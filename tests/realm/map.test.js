// The forms of a map and the land of a real place. Nothing here asks the network.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { atlas, spread, stack } from '../../realm/public/js/land.js';
import { kindOf, lay, sea, survey, thin } from '../../realm/survey.mjs';
import * as M from '../../realm/core/map.js';

const PLACES = spread([[35, 35], [50, 36], [65, 37], [34, 55], [50, 56], [66, 57], [42, 74], [58, 75], [20, 38], [81, 45], [50, 16], [80, 70], [27, 78]].map(([x, y], i) => ({ id: `p${i}`, x: x * 11.5, y: y * 7.6 })));
/** Latitude and longitude of eight places as close together as in the middle of a town. Invented. */
const TOWN = { a: [40.07654, 10.43761], b: [40.07354, 10.43773], c: [40.06854, 10.44664], d: [40.07182, 10.41855], e: [40.07516, 10.43023], f: [40.06984, 10.44011], g: [40.07279, 10.43303], h: [40.06028, 10.4425] };

test('in every form each place has neighbours, both know of it, and everything can be reached', () => {
  for (const form of M.FORMS) {
    const points = form === 'turm' ? stack(PLACES) : PLACES, { cells } = atlas(points, form), near = (id) => cells[id].near.filter((n) => !n.startsWith('~'));
    for (const { id } of points) for (const n of near(id)) assert.ok(near(n).includes(id), `${form}: ${id} and ${n}`);
    const seen = new Set(['p0']);
    for (const id of seen) for (const n of near(id)) seen.add(n);
    assert.equal(seen.size, points.length, form);
  }
});

test('a place that comes later moves no other room', () => {
  const before = atlas(PLACES, 'bau').cells, { cells } = atlas([...PLACES, { id: 'new', x: PLACES[4].x + 60, y: PLACES[4].y + 20 }], 'bau');
  const changed = PLACES.filter(({ id }) => JSON.stringify(before[id].outline) !== JSON.stringify(cells[id].outline));
  assert.equal(changed.length, 1);
});

test('real places keep their directions to each other and get room for their names', () => {
  const known = Object.entries(TOWN).map(([id, [lat, lon]]) => ({ id, x: (lon - 10.438) * 75_800, y: (40.07 - lat) * 110_540 })), l = lay(known, [[60, 400], [300, 30], [1000, 100], [1100, 400], [900, 700], [300, 720]].map(([x, y], i) => ({ id: `far${i}`, x, y, sheet: true }))), at = Object.fromEntries(l.places.map((p) => [p.id, p]));
  for (const a of known) for (const b of known) {
    if (a.id >= b.id) continue;
    const turn = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(at[b.id].y - at[a.id].y, at[b.id].x - at[a.id].x), off = Math.abs(((turn * 180 / Math.PI) + 540) % 360 - 180);
    assert.ok(off < 45, `${a.id} and ${b.id} are turned by ${Math.round(off)} degrees`);
    assert.ok(Math.hypot(at[a.id].x - at[b.id].x, at[a.id].y - at[b.id].y) > 130, `${a.id} and ${b.id} are too close`);
  }
  const { cells } = atlas(l.places, 'stadt'), seen = new Set(['a']);
  for (const id of seen) for (const n of cells[id].near) if (!n.startsWith('~')) seen.add(n);
  assert.equal(seen.size, l.places.length, 'every place can be reached');
  // What lies at a place in the world lies there on the sheet as well.
  const bent = l.bend(known[1]); assert.ok(Math.hypot(bent.x - at.b.x, bent.y - at.b.y) < 45);
});

test('streets, rivers and parks are told apart, and a straight line needs two points', () => {
  assert.deepEqual([{ waterway: 'river' }, { natural: 'water' }, { highway: 'residential' }, { leisure: 'park' }, { highway: 'constructor' }, {}].map(kindOf), ['river', 'water', 'lane', 'green', '', '']);
  assert.equal(thin([0, 1, 2, 3].map((x) => ({ x, y: 0 }))).length, 2);
  assert.equal(thin([{ x: 0, y: 0 }, { x: 5, y: 9 }, { x: 10, y: 0 }]).length, 3);
});

test('the sea lies on the right of its coast, around islands, and nowhere when a coast breaks off', () => {
  const line = (...l) => l.map(([x, y]) => ({ x, y })), box = [0, 0, 100, 100], east = line([-20, 50], [50, 50], [120, 50]);
  const wet = (d, x, y) => d.split('M').filter(Boolean).reduce((n, ring) => { const p = ring.replace('Z', '').split('L').map((s) => s.split(' ').map(Number)); return n + p.filter(([ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length]; return (ay > y) !== (by > y) && x < ax + ((y - ay) / (by - ay)) * (bx - ax); }).length; }, 0) % 2 === 1;
  const isle = line([40, 70], [40, 80], [60, 80], [60, 70], [40, 70]);
  const at = (coasts, ...points) => { const d = sea(coasts, box); return points.map(([x, y]) => wet(d, x, y)); };
  assert.deepEqual(at([east], [50, 90], [50, 10], [50, 3000], [50, -3000]), [true, false, true, false]);
  assert.deepEqual(at([[...east].reverse()], [50, 90], [50, 10]), [false, true]);
  assert.deepEqual(at([east.slice(1), east.slice(0, 2)], [50, 90], [50, 10]), [true, false], 'a coast in two pieces');
  assert.deepEqual(at([east, isle], [50, 75], [20, 75], [50, 10]), [false, true, false]);
  assert.deepEqual(at([isle], [50, 75], [20, 20], [3000, 50]), [false, true, true]);
  assert.equal(sea([east.slice(0, 2)], box), '');
});

test('a world is laid from what the lookup finds, and without a network from what the LLM knows', async (t) => {
  const places = Object.entries(TOWN).map(([id, [lat, lon]], i) => ({ id, known: true, x: 100 + i * 80, y: 300, find: `${id}, Town`, lat, lon })), asked = [];
  const reply = (v) => new Response(JSON.stringify(v));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const run = async (work) => { let done = false; const p = work.finally(() => { done = true; }); p.catch(() => {}); while (!done) { t.mock.timers.tick(1100); await new Promise(setImmediate); } return p; };
  t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', async (url) => {
    asked.push(url);
    const u = new URL(url), q = u.searchParams.get('q')?.split(',')[0];
    if (u.host.startsWith('nominatim')) { const [lat, lon] = TOWN[q] ?? [40.07, 10.438]; return reply([{ lat, lon, extratags: q === 'b' ? { wikidata: 'Q1' } : {} }]); }
    if (u.host.startsWith('overpass')) return reply({ elements: [{ tags: { waterway: 'river' }, geometry: [{ lat: 40.09, lon: 10.43 }, { lat: 40.05, lon: 10.435 }] }] });
    if (u.host.startsWith('www.wikidata')) return reply({ entities: { Q1: { claims: { P18: [{ mainsnak: { datavalue: { value: 'A_b.jpg' } } }] } } } });
    if (u.host.startsWith('commons')) return reply({ query: { pages: { 1: { title: 'File:A b.jpg', imageinfo: [{ thumburl: 'https://upload.wikimedia.org/a.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:A_b.jpg', extmetadata: { LicenseShortName: { value: 'CC BY 3.0' }, Artist: { value: '<b>Somebody</b>' } } }] } } } });
    return new Response(new Uint8Array([0xff, 0xd8, 1]));
  });
  const got = await run(survey({ centre: { find: 'Town' }, places }));
  assert.match(got.lines.river, /^M-?\d+ -?\d+L/); assert.equal(got.photos.b.by, 'Somebody, CC BY 3.0');
  const at = Object.fromEntries(got.places.map((p) => [p.id, p])); assert.ok(at.d.x < at.g.x && at.g.x < at.c.x && at.a.y < at.h.y);
  const names = asked.filter((u) => u.includes('nominatim')).map((u) => new URL(u).searchParams.get('q')); assert.ok(names.every((q) => q === 'Town' || q.endsWith(', Town')), 'nothing but names of places is sent');
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
  await assert.rejects(run(survey({ centre: { find: 'Town' }, places })), /offline/);
});
