// The land of a map: provinces from points, with borders that look drawn. It knows nothing about the game.
// The server asks it who is whose neighbour and the page draws it, so both always mean the same land.

/** A number between 0 and 1 for any text, the same every time. */
export function noise(text) { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32; }

const clip = (poly, a, b) => {
  // Keeps the part that is nearer to a than to b, and remembers who lies beyond each edge.
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, nx = b.x - a.x, ny = b.y - a.y, side = (p) => (p.x - mx) * nx + (p.y - my) * ny, out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q), t = sp / (sp - sq);
    const cut = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
    if (sp <= 0) { out.push(p); if (sq > 0) out.push({ ...cut, to: b.id }); } else if (sq <= 0) out.push({ ...cut, to: p.to });
  }
  return out;
};

/** The edge between two corners, bent the same way from both sides. */
function bend(p, q, wild) {
  const turned = p.x > q.x || (p.x === q.x && p.y > q.y), [a, b] = turned ? [q, p] : [p, q];
  const go = (a, b, depth) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (!depth || d < 7) return [b];
    const k = `${Math.round((a.x + b.x) * 2)},${Math.round((a.y + b.y) * 2)}`, off = (noise(k) - .5) * d * wild;
    const m = { x: (a.x + b.x) / 2 - (b.y - a.y) / d * off, y: (a.y + b.y) / 2 + (b.x - a.x) / d * off };
    return [...go(a, m, depth - 1), ...go(m, b, depth - 1)];
  };
  const line = [a, ...go(a, b, 6)];
  return turned ? line.reverse() : line;
}
export const path = (pts, closed = true) => `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}${closed ? 'Z' : ''}`;

/** Returns the provinces with outline, centre and neighbours, and each border once. */
function land(points, [x0, y0, x1, y1], wild) {
  const cells = {}, borders = new Map(), box = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  for (const a of points) {
    let poly = box.map((p) => ({ ...p, to: '' }));
    for (const b of points) if (b !== a) poly = clip(poly, a, b);
    // The same corner must be the same number in every province that meets there.
    poly = poly.map((p) => ({ ...p, x: Math.round(p.x * 2) / 2, y: Math.round(p.y * 2) / 2 })).filter((p, i, all) => { const q = all[(i + 1) % all.length]; return Math.hypot(p.x - q.x, p.y - q.y) > .4; });
    const outline = [], near = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], line = bend(p, q, wild), key = [a.id, p.to].sort().join('|');
      outline.push(...line.slice(0, -1));
      if (p.to) { near.push(p.to); if (!borders.has(key)) borders.set(key, { a: a.id, b: p.to, line }); }
    });
    cells[a.id] = { ...a, outline, near };
  }
  return { cells, borders: [...borders.values()] };
}

export const NEAREST = 150; // how close two places may come to each other
const STEP = [104, 96], EDGE = 330;
/** How far a border wanders from the straight line. */
const WILD = { land: .42, stadt: .1, inseln: .5, netz: 0 };
const STOREY = [280, 146];
/** Puts places into storeys, three beside each other, so that what lay above still lies above. */
export function stack(places) {
  const all = [...places].sort((a, b) => a.y - b.y), rows = Math.ceil(all.length / 3);
  return Array.from({ length: rows }, (_, r) => all.slice(r * 3, r * 3 + 3).sort((a, b) => a.x - b.x).map((p, i, l) => ({ id: p.id, x: Math.round(575 + (i - (l.length - 1) / 2) * STOREY[0]), y: Math.round(380 + (r - (rows - 1) / 2) * STOREY[1]) }))).flat();
}
function storeys(places, bounds) {
  const rows = [];
  for (const p of places) { const row = rows.find((r) => Math.abs(r.y - p.y) < 50); if (row) row.in.push(p); else rows.push({ y: p.y, in: [p] }); }
  rows.sort((a, b) => a.y - b.y);
  return rows.flatMap((r, i) => { const l = r.in.sort((a, b) => a.x - b.x), mid = (a, b) => Math.round((a + b) / 2); return l.map((p, n) => ({ p, x0: n ? mid(l[n - 1].x, p.x) : bounds[0], x1: l[n + 1] ? mid(p.x, l[n + 1].x) : bounds[2], y0: i ? mid(rows[i - 1].y, r.y) : bounds[1], y1: rows[i + 1] ? mid(r.y, rows[i + 1].y) : bounds[3] })); });
}
/** Each place gets a part of the room it is put into, so what was there before stays where it is. */
function parted(places, bounds) {
  const out = [];
  for (const p of places) {
    const host = out.find((r) => p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1);
    if (!host) { out.push({ p, x0: bounds[0], y0: bounds[1], x1: bounds[2], y1: bounds[3] }); continue; }
    const q = host.p, [axis, a, b] = Math.abs(p.x - q.x) * .8 > Math.abs(p.y - q.y) ? ['x', 'x0', 'x1'] : ['y', 'y0', 'y1'], cut = Math.round((p[axis] + q[axis]) / 2), room = { ...host, p };
    if (p[axis] < q[axis]) { room[b] = cut; host[a] = cut; } else { room[a] = cut; host[b] = cut; }
    out.push(room);
  }
  return out;
}
/** Rooms of a house, or the storeys of a tower seen from the side. */
function rooms(places, tall) {
  const xs = places.map((p) => p.x), ys = places.map((p) => p.y), [w, h] = tall ? [STOREY[0] / 2, STOREY[1] / 2] : [88, 88], bounds = [Math.min(...xs) - w, Math.min(...ys) - h, Math.max(...xs) + w, Math.max(...ys) + h], out = (tall ? storeys : parted)(places, bounds);
  const cells = Object.fromEntries(out.map(({ p, x0, y0, x1, y1 }) => [p.id, { ...p, near: [], outline: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }] }])), borders = [];
  out.forEach((a, i) => out.slice(i + 1).forEach((b) => {
    const x = [Math.max(a.x0, b.x0), Math.min(a.x1, b.x1)], y = [Math.max(a.y0, b.y0), Math.min(a.y1, b.y1)], [w, h] = [x[1] - x[0], y[1] - y[0]];
    if (w < 0 || h < 0 || (w < 34 && h < 34)) return;
    borders.push({ a: a.p.id, b: b.p.id, line: [{ x: x[0], y: y[0] }, { x: x[1], y: y[1] }] }); cells[a.p.id].near.push(b.p.id); cells[b.p.id].near.push(a.p.id);
  }));
  return { cells, borders, bounds };
}
/** Islands and stars do not touch. What was a border becomes a way across. */
function afloat({ cells, borders }, form) {
  const round = (c) => Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 2 * Math.PI; return { x: c.x + Math.cos(a) * 64, y: c.y + 12 + Math.sin(a) * 64 }; });
  for (const c of Object.values(cells)) if (!c.sea) c.outline = form === 'netz' ? round(c) : c.outline.map((p) => ({ x: c.x + (p.x - c.x) * .8, y: c.y + (p.y - c.y) * .8 }));
  return { cells, borders: borders.map((b) => { const p = cells[b.a], q = cells[b.b]; return p.sea || q.sea ? b : { ...b, line: [{ x: p.x, y: p.y + 12 }, { x: q.x, y: q.y + 12 }] }; }) };
}
/**
 * The whole map out of places [{ id, x, y }]. Where no place is near, there is open country that belongs to nobody and has no name.
 * bounds: how far it reaches. A place that comes later moves nothing that is there, because open country lies on a fixed grid.
 */
export function atlas(places, form = 'land') {
  if (!places.length) return { cells: {}, borders: [], bounds: [0, 0, 1, 1] };
  if (form === 'bau' || form === 'turm') return rooms(places, form === 'turm');
  const xs = places.map((p) => p.x), ys = places.map((p) => p.y);
  const bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v, i) => { const s = STEP[i % 2]; return i < 2 ? Math.floor((v - EDGE) / s) * s : Math.ceil((v + EDGE) / s) * s; });
  /** Whether land lies around a point on all sides. Such a point is no open country. */
  const enclosed = (q) => { const a = places.filter((p) => Math.hypot(p.x - q.x, p.y - q.y) < 235).map((p) => Math.atan2(p.y - q.y, p.x - q.x)).sort((m, n) => m - n); return a.length > 2 && a.every((v, i) => (i + 1 < a.length ? a[i + 1] : a[0] + 2 * Math.PI) - v < 3.25); };
  const open = [];
  for (let y = bounds[1]; y <= bounds[3]; y += STEP[1]) for (let x = bounds[0]; x <= bounds[2]; x += STEP[0]) {
    const q = { id: `~${x},${y}`, sea: true, x: x + noise(`${x}a${y}`) * 60, y: y + noise(`${x}b${y}`) * 50 };
    if (places.every((p) => Math.hypot(p.x - q.x, (p.y - q.y) * 1.1) > 122) && !enclosed(q)) open.push(q);
  }
  const all = land([...places, ...open], bounds, WILD[form] ?? WILD.land);
  return { ...(form === 'inseln' || form === 'netz' ? afloat(all, form) : all), bounds };
}

/** Moves points apart until each has room for its name and its people. */
export function spread(points, least = NEAREST) {
  const out = points.map((p, i) => ({ ...p, x: p.x + noise(`${i}x`) * 2, y: p.y + noise(`${i}y`) * 2 }));
  for (let turn = 0, moved = true; moved && turn < 200; turn++) {
    moved = false;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const [a, b] = [out[i], out[j]], dx = b.x - a.x, dy = (b.y - a.y) * 1.12, d = Math.hypot(dx, dy) || 1, lack = least - d;
      if (lack <= .5) continue;
      moved = true;
      a.x -= dx / d * lack / 2; b.x += dx / d * lack / 2; a.y -= dy / d * lack / 2; b.y += dy / d * lack / 2;
    }
  }
  return out.map((p) => ({ ...p, x: Math.round(p.x), y: Math.round(p.y) }));
}
/** Room for one more place beside another. */
export function room(places, at) {
  let best = null;
  for (let i = 0; i < 48; i++) {
    const angle = (i / 24) * Math.PI * 2 + noise(`${at.x}${at.y}${places.length}`) * 6, r = i < 24 ? 172 : 215, q = { x: Math.round(at.x + Math.cos(angle) * r), y: Math.round(at.y + Math.sin(angle) * r * .92) };
    const free = Math.min(260, ...places.map((p) => Math.hypot(p.x - q.x, (p.y - q.y) * 1.12))) - (i < 24 ? 0 : 30);
    if (!best || free > best.free) best = { ...q, free };
  }
  return { x: best.x, y: best.y };
}
const inside = (poly, x, y) => { let on = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) on = !on; } return on; };
const far = (poly, x, y) => Math.min(...poly.map((p) => Math.hypot(p.x - x, p.y - y)));

/** Places for the small drawings of a province, not too close to each other and to what is kept free. */
export function scatter(cell, gap, free, most = 60) {
  const xs = cell.outline.map((p) => p.x), ys = cell.outline.map((p) => p.y), out = [], [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (let i = 0; i < 700 && out.length < most; i++) {
    const x = x0 + noise(`${cell.id}x${i}`) * (x1 - x0), y = y0 + noise(`${cell.id}y${i}`) * (y1 - y0);
    if (inside(cell.outline, x, y) && far(cell.outline, x, y) > gap * .55 && out.every((p) => Math.hypot(p.x - x, (p.y - y) * 1.3) > gap) && free.every((f) => Math.abs(f.x - x) > f.w || Math.abs(f.y - y) > f.h)) out.push({ x, y, n: noise(`${cell.id}n${i}`) });
  }
  return out.sort((a, b) => a.y - b.y);
}

/** A soft hyphen between the syllables of long words. */
export const syllables = (name) => name.replace(/\p{L}{9,}/gu, (w) => w.replace(/([aeiouyäöüáéíóú]\p{L}*?)(?=(?:sch[lmnrw]?|ch|ck|ph|th|qu|[bcdfgkpt][rl]|[^aeiouyäöüáéíóú])[aeiouyäöüáéíóú])/giu, '$1\u00ad'));
