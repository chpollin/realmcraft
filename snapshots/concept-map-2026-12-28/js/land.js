// The land of a map: provinces from points, with borders that look drawn. It knows nothing about the game.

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

/** points: [{ id, x, y, sea }]. Returns the provinces with outline, centre and neighbours, and each border once. */
export function land(points, [w, h], wild = .42) {
  const cells = {}, borders = new Map(), box = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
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
export const inside = (poly, x, y) => { let on = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) on = !on; } return on; };
export const far = (poly, x, y) => Math.min(...poly.map((p) => Math.hypot(p.x - x, p.y - y)));

/** Places for the small drawings of a province, not too close to each other and to what is kept free. */
export function scatter(cell, gap, free, most = 60) {
  const xs = cell.outline.map((p) => p.x), ys = cell.outline.map((p) => p.y), out = [], [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (let i = 0; i < 700 && out.length < most; i++) {
    const x = x0 + noise(`${cell.id}x${i}`) * (x1 - x0), y = y0 + noise(`${cell.id}y${i}`) * (y1 - y0);
    if (inside(cell.outline, x, y) && far(cell.outline, x, y) > gap * .55 && out.every((p) => Math.hypot(p.x - x, (p.y - y) * 1.3) > gap) && free.every((f) => Math.abs(f.x - x) > f.w || Math.abs(f.y - y) > f.h)) out.push({ x, y, n: noise(`${cell.id}n${i}`) });
  }
  return out.sort((a, b) => a.y - b.y);
}
