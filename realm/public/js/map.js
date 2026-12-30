// The map of a game: land, borders, plans, orders and people. It draws what it is given and says what was clicked.

import { svg } from './dom.js';
import { atlas, noise, path, scatter, syllables } from './land.js';
import { GLYPH, GROUND } from './glyphs.js';
import { colours, readable } from './look.js';
import { icon } from './icon.js';
import { token } from './tokens.js';
import { tr } from './say.js';

/** How much larger everything is drawn on a large screen. */
export const ui = () => Number(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rgb = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
const g = (cls, ...c) => svg('g', { class: cls }, ...c);
const words = (cls, x, y, t, more = {}) => { const n = svg('text', { class: cls, x, y, ...more }); n.textContent = t; return n; };
/** Only for the drawings of glyphs.js, never for a text of the game. */
const drawn = (cls, markup, at) => { const n = svg('g', { class: cls, transform: at }); n.innerHTML = markup; return n; };

const POWERS = [[.2, .34, .6], [.6, .43, .08], [.16, .47, .33], [.5, .24, .52], [.1, .45, .52], [.68, .2, .3]];
// A power keeps its colour when another one is gone, also after loading the page.
const kept = `colours ${location.hash}`, given = new Map(JSON.parse(sessionStorage.getItem(kept) ?? '[]'));
/** Where a colour lies on the wheel, in degrees. */
const hue = ([r, g, b]) => (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI;
/** Each side has a colour that can be read on the paper of this world. No power gets one that could be taken for that of the players. */
function sidesOf(view) {
  const { paper, ink } = colours(view.style), own = view.style.accent ?? [.7, .17, .1], away = (c) => 180 - Math.abs(180 - Math.abs(hue(c) - hue(own)) % 360);
  const free = POWERS.filter((c) => away(c) > 38), out = { wir: rgb(readable(own, paper, 4.5)), '': rgb(ink) };
  for (const p of view.board.powers) { if (!given.has(p.id)) { given.set(p.id, given.size); sessionStorage.setItem(kept, JSON.stringify([...given])); } out[p.id] = rgb(readable(free[given.get(p.id) % free.length], paper, 4.5)); }
  return out;
}
const curve = (pts) => pts.map((p, i) => { if (!i) return `M${p.x} ${p.y}`; const q = pts[i - 1], dx = p.x - q.x, dy = p.y - q.y; return `Q${(q.x + p.x) / 2 - dy * .14} ${(q.y + p.y) / 2 + dx * .14} ${p.x} ${p.y}`; }).join('');
const head = (p, q, cls, s = 9) => svg('path', { class: cls, d: `M${-s} ${-s * .8}L${s * .6} 0L${-s} ${s * .8}`, transform: `translate(${p.x} ${p.y}) rotate(${Math.atan2(p.y - q.y, p.x - q.x) * 180 / Math.PI})` });
/** How much a sign at q would cover of what is there already. */
const covers = (q, w, all, h) => all.reduce((n, o) => n + Math.max(0, w + o.w - Math.abs(q.x - o.x)) * Math.max(0, h + o.h - Math.abs(q.y - o.y)) / 100, 0);
/** A report takes a second line before it becomes too wide. */
const broken = (t, most = 27) => { if (t.length < most) return [t]; const cut = [...t.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0]; return cut ? [t.slice(0, cut), t.slice(cut + 1)] : [t]; };

/** A long name stands in two lines over its province. */
const named = (c) => { const t = c.name ?? `${c.as}?`; return t.length < 14 || t.includes(' ') ? broken(t, 14) : halved(t); };
const TAIL = /(?<=\p{L}{3})(?:kirche|kapelle|depot|bahnhof|hof|platz|markt|straße|gasse|brücke|turm|insel|haus|häuser|berg|burg|wald|see|hafen|halle|stadt|dorf|feld|lager|garten|werk|mühle|gitter|schacht|rampe|kammer|bank|hütte|kanal|ufer|graben|keller|tor)$/iu;
/** One long word is parted before the word it ends with, or else near its middle, at its own hyphen or between two syllables. */
function halved(t) {
  const tail = t.includes('-') ? null : TAIL.exec(t);
  if (tail) return [`${t.slice(0, tail.index)}-`, tail[0]];
  const parts = syllables(t.replaceAll('-', '-\u00ad')).split('\u00ad'), mid = t.length / 2;
  if (parts.length < 2) return [t];
  const [at] = parts.slice(1).map((_, i) => [i + 1, Math.abs(parts.slice(0, i + 1).join('').length - mid)]).sort((a, b) => a[1] - b[1])[0], first = parts.slice(0, at).join('');
  return [first.endsWith('-') ? first : `${first}-`, parts.slice(at).join('')];
}

/** Where the names stand. Two that would cover each other move apart, but none leaves its province. */
function apart(cs, k = 1) {
  for (const c of cs) Object.assign(c, { nx: c.x, ny: c.y });
  const wide = (c) => Math.max(...named(c).map((t) => t.length)) * 6.3 * k + 5, high = (c) => named(c).length * 12 * k, held = (v, m, far) => Math.min(m + far, Math.max(m - far, v));
  for (let n = 0; n < 12; n++) for (const a of cs) for (const b of cs) {
    const x = wide(a) + wide(b) - Math.abs(a.nx - b.nx), y = high(a) + high(b) - Math.abs(a.ny - b.ny);
    if (a === b || x <= 0 || y <= 0) continue;
    const [axis, by, far] = x < y * 1.7 ? ['x', x / 2, 32 * k] : ['y', y / 2, 14], way = a[`n${axis}`] <= b[`n${axis}`] ? -1 : 1;
    a[`n${axis}`] = held(a[`n${axis}`] + way * by, a[axis], far); b[`n${axis}`] = held(b[`n${axis}`] - way * by, b[axis], far);
  }
  return cs;
}

/** onPick(id): a place or somebody was chosen, or nothing. frame(): how much of the window the panels cover, as { l, t, r, b }. */
export function createMap(host, { onPick, frame }) {
  const board = svg('svg', { role: 'group' }), under = g('plans'), live = g('live'), signs = g('orders'), notes = g('notes'), marks = g('marks'), titles = g('names');
  let now = null, landKey = '', known = [], heard = [], place = {}, k = 1, sides = {}, roomy = true;
  host.replaceChildren(board);

  // The land. It is drawn anew only when there is another place.

  let streets = null; // of a real town: { id, lines }, fetched once
  function fetchStreets(view) {
    if (!view.land?.lines || streets?.id === view.id) return;
    streets = { id: view.id, lines: null };
    fetch(`/drawings/${encodeURIComponent(view.id)}/land.json`).then((r) => (r.ok ? r.json() : null)).then((lines) => { if (lines) { streets.lines = lines; landKey = ''; const kept = { ...eye }; show(now); Object.assign(eye, kept); settle(true); } }).catch(() => {});
  }
  /** The streets, the river and the parks as they really are. They lie over the colours, so that the blocks between them take the colour of whoever holds them. */
  const town = (lines) => g('town', ...['green', 'sea', 'water', 'river', 'canal', 'coast', 'lane', 'street', 'main', 'rail'].filter((k) => lines[k]).flatMap((k) => (k === 'rail' ? ['rail', 'rail ties'] : ['sea', 'water', 'river'].includes(k) ? [k, `${k} waves`] : [k]).map((c) => svg('path', { class: c, d: lines[k] }))));
  /** Streets of an invented town: in every quarter they run another way. */
  function blocks(c, i) {
    const a = noise(`${c.id}way`) * Math.PI, out = [], gap = 25 + noise(`${c.id}gap`) * 12;
    for (const [turn, wide] of [[0, gap], [Math.PI / 2, gap * 1.6]]) for (let n = -7; n <= 7; n++) { const [u, v] = [Math.cos(a + turn), Math.sin(a + turn)], o = n * wide + (noise(`${c.id}${turn}${n}`) - .5) * 9; out.push(`M${(c.x - v * o - u * 190).toFixed(1)} ${(c.y + u * o - v * 190).toFixed(1)}l${(u * 380).toFixed(1)} ${(v * 380).toFixed(1)}`); }
    return svg('path', { class: 'lane', d: out.join(''), 'clip-path': `url(#cell-${i})` });
  }
  /** A wall with a door in it, or between two storeys an opening with a ladder. */
  function wall({ line: [p, q], ...b }, form) {
    const len = Math.hypot(q.x - p.x, q.y - p.y), u = { x: (q.x - p.x) / len, y: (q.y - p.y) / len }, m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, half = 13, at = (d) => `${(m.x + u.x * d).toFixed(1)} ${(m.y + u.y * d).toFixed(1)}`;
    const n = g('', svg('path', { class: 'wall', d: `M${p.x} ${p.y}L${at(-half)}M${at(half)}L${q.x} ${q.y}` }), form === 'turm' && Math.abs(u.x) > .5 ? svg('path', { class: 'ladder', d: `M${at(-7)}v26M${at(7)}v26${[5, 12, 19].map((y) => `M${(m.x - 7).toFixed(1)} ${(m.y + y).toFixed(1)}h14`).join('')}` }) : svg('path', { class: 'door', d: `M${at(-half)}L${(m.x - u.x * half - u.y * 20).toFixed(1)} ${(m.y - u.y * half + u.x * 20).toFixed(1)}A${2 * half} ${2 * half} 0 0 0 ${at(half)}` }));
    Object.assign(n.dataset, { a: b.a, b: b.b }); return n;
  }

  function land({ board: b, about, title, land: how, id }) {
    const form = how?.form ?? 'land', real = how?.lines && streets?.id === id ? streets.lines : null, inner = form === 'bau' || form === 'turm', loose = form === 'inseln' || form === 'netz';
    roomy = !inner;
    board.dataset.form = form; board.toggleAttribute('data-real', Boolean(real));
    const points = [...b.places.map((p) => ({ ...p, know: 2 })), ...b.rumours.map((p) => ({ ...p, know: 1 })), ...b.blank.map((p, i) => ({ ...p, id: `?${i}`, know: 0 }))];
    const { cells, borders } = atlas(points, form);
    // In a room everything stands in the middle, wherever the point lies that it grew from.
    if (inner) for (const p of points) { const { outline: [a, , c] } = cells[p.id]; for (const o of [p, cells[p.id]]) Object.assign(o, { x: (a.x + c.x) / 2, y: (a.y + c.y) / 2 - 14 }); }
    place = Object.fromEntries(points.filter((p) => p.know).map((p) => [p.id, p]));
    known = b.places.map((p) => cells[p.id]); heard = b.rumours.map((p) => cells[p.id]);
    // Far away the names are large beside the land, and then they need more room.
    apart([...known, ...heard], Math.min(1.7, Math.max(1, ui() / all().s)));
    const defs = svg('defs'), fills = g('fills'), relief = [];
    defs.innerHTML = '<filter id="by-hand" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter>';
    Object.entries(sides).forEach(([id, ink], i) => defs.append(svg('pattern', { id: `hatch-${i}`, 'data-side': id, width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: `rotate(${[45, 0, -40, 12, 80, -65][i % 6]})` }, svg('path', { d: 'M0 3.5H7', stroke: ink, 'stroke-width': 1.1, opacity: id ? .5 : 0 }))));
    // Beyond the land there are only words. Every line of the tile is the same sentence begun at another letter, so it has no seam.
    const text = `${about || title} `.slice(0, 300), long = text.length * 5.9, rows = 30;
    defs.append(svg('pattern', { id: 'beyond', width: long, height: rows * 14.5, patternUnits: 'userSpaceOnUse' }, ...Array.from({ length: rows }, (_, i) => { const n = (i * 53) % text.length; return words('', 0, 11 + i * 14.5, (text.slice(n) + text.slice(0, n)).replaceAll(' ', '\u00a0'), { textLength: long }); })));
    if (!real && !inner) fills.append(g('shade', ...known.map((c) => svg('path', { d: path(c.outline), transform: 'translate(5 15)' }))));
    if (!real && !inner && form !== 'netz') fills.append(g('halo', ...known.flatMap((c) => [64, 40, 20].map((w) => svg('path', { d: path(c.outline), 'stroke-width': w })))));
    const lanes = borders.filter((x) => place[x.a] && place[x.b]);
    if (loose) fills.append(g('lanes', ...lanes.map((x) => svg('path', { d: path(x.line, false) }))));
    for (const c of heard) fills.append(svg('g', { class: 'province heard', 'data-id': c.id, tabindex: 0, role: 'button', 'aria-label': tr`Nur davon gehört: ${c.as}` }, svg('path', { class: 'base', d: path(c.outline) })));
    known.forEach((c, i) => {
      defs.append(svg('clipPath', { id: `cell-${i}` }, svg('path', { d: path(c.outline) })));
      fills.append(svg('g', { class: `province${c.waste ? ' waste' : ''}`, 'data-id': c.id, 'data-ground': c.waste ? 'tot' : c.ground, tabindex: 0, role: 'button', 'aria-label': c.name, 'clip-path': `url(#cell-${i})` }, svg('path', { class: 'base', d: path(c.outline) }), svg('path', { class: 'hatch', d: path(c.outline) }), svg('path', { class: 'band', d: path(c.outline) })));
      const [kind, gap] = GROUND[c.waste ? 'tot' : c.ground] ?? GROUND.leer, free = [{ x: c.nx, y: c.ny + 4, w: Math.max(...named(c).map((t) => t.length)) * 4.9 + 8, h: 15 * named(c).length }, { x: c.x, y: c.y + 48, w: 58, h: 32 }, ...(c.sits ? [{ x: c.x, y: c.y - 38, w: 34, h: 34 }] : [])];
      if (!inner && !(form === 'stadt' && ['haus', 'dorf', 'rohr', 'leer', ...(real ? ['wasser', 'beet'] : [])].includes(c.waste ? '' : c.ground))) for (const p of scatter(c, gap, free, c.ground === 'leer' ? 7 : 60)) relief.push({ y: p.y, node: drawn('glyph', GLYPH[kind](p.n), `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(.86)`) });
      if (GLYPH[c.sits]) relief.push({ y: c.y - 14, node: drawn('glyph sits', GLYPH[c.sits](.8), `translate(${c.x} ${c.y - 14 - (named(c).length - 1) * 11})`) });
    });
    const level = (id) => place[id]?.know ?? 0;
    if (form === 'stadt' && !real) fills.append(g('town', ...known.map((c, i) => (['wald', 'wasser', 'moor'].includes(c.ground) ? '' : blocks(c, i))).filter(Boolean)));
    if (real) fills.append(town(real));
    const lines = inner ? g('walls', ...[...known, ...heard].map((c) => svg('path', { class: 'hull', d: path(c.outline) })), ...borders.filter((x) => level(x.a) || level(x.b)).map((x) => wall(x, form))) : g('borders', ...borders.filter((x) => (level(x.a) || level(x.b)) && !loose).map((x) => svg('path', { d: path(x.line, false), 'data-a': x.a, 'data-b': x.b })));
    board.replaceChildren(defs, svg('rect', { class: 'beyond', x: -4000, y: -4000, width: 10000, height: 9000, fill: 'url(#beyond)' }), ...(real ? [svg('rect', { class: 'blocks', x: -4000, y: -4000, width: 10000, height: 9000 })] : []), fills, svg('g', { filter: 'url(#by-hand)' }, lines, g('relief', ...relief.sort((a, z) => a.y - z.y).map((r) => r.node))), under,
      titles, live, marks);
    titles.replaceChildren(...known.map((c) => name(c, 8)), ...heard.map((c) => name(c, 4, 'guess')));
  }

  /** The name of a place, in one line or two around the point that `clearNames` finds for it. */
  function name(c, low, cls = '') {
    const n = svg('text', { class: cls, y: low });
    n.append(...named(c).map((t, i, all) => { const row = svg('tspan', { x: 0, dy: i ? '.98em' : `${(all.length - 1) * -.55}em` }); row.textContent = t; return row; }));
    Object.assign(c, { ox: c.nx, oy: c.ny - (roomy ? 0 : 14), label: n }); return n;
  }
  const breadth = (c, by) => Math.max(...named(c).map((t) => t.length)) * by * k;
  /** People move and names do not, so a name gives way to whoever stands on it, and to other names. It stays near its place. */
  function clearNames() {
    const all = [...known, ...heard], people = now.board.units.filter((u) => place[u.at]).map((u) => ({ x: spot(u).x, y: spot(u).y, w: 21, h: 21 }));
    const size = (c) => ({ w: breadth(c, known.includes(c) ? 5.2 : 4.6), h: 11 * named(c).length * k });
    for (let turn = 0; turn < 3; turn++) for (const c of all) {
      const { w, h } = size(c), others = [...people, ...all.filter((o) => o !== c).map((o) => ({ x: o.nx, y: o.ny, ...size(o) }))];
      const best = [0, -10, 10, -20, 20, -32, 32, -44, 44, -60, 60, -76, 76].flatMap((dx) => [0, -8, 8, -16, -26, -38, 70, 82].map((dy) => ({ x: c.ox + dx * Math.max(1, k), y: c.oy + dy, far: Math.hypot(dx, dy) }))).map((q) => ({ ...q, cost: covers(q, w, others, h) * 9 + q.far / 9 })).sort((a, b) => a.cost - b.cost)[0];
      c.nx = best.x; c.ny = best.y;
    }
    for (const c of all) c.label.setAttribute('transform', `translate(${c.nx.toFixed(1)} ${c.ny.toFixed(1)})`);
  }

  // What changes in a round.

  // A rumour has no name of its own yet, and somebody can already be on the way there.
  const rows = (id) => (place[id].name ? named(place[id]).length : 1);
  const at = (id) => now.board.units.filter((u) => u.at === id && place[id]);
  /** Where somebody stands in a province: in a row under its name. */
  function spot(u, to = u.at) { const here = at(to), row = here.includes(u) ? here : [...here, u], i = row.indexOf(u), gap = row.length > 3 ? 40 : row.length > 2 ? 48 : 62; return { x: place[to].x + (i - (row.length - 1) / 2) * gap, y: place[to].y + (roomy ? 40 : 28) + (rows(to) - 1) * 9 }; }
  /** The plan of a power as a way over the land. What it has done is a line, the rest are dots. */
  const ways = () => now.board.powers.map((p) => {
    const pts = p.way.map((id) => place[id]).filter(Boolean).map((q) => ({ x: q.x + 6, y: q.y - 20 }));
    if (pts.length < 2) return '';
    const d = curve(pts), whole = svg('path', { d, class: 'todo' }), layer = g('way', whole), long = whole.getTotalLength(), on = (t) => whole.getPointAtLength(long * t);
    layer.style.setProperty('--side', sides[p.id]); layer.dataset.side = p.id;
    if (p.at) layer.append(svg('path', { d, class: 'done', 'stroke-dasharray': `${long * p.at / p.of} ${long}` }), head(on(p.at / p.of), on(p.at / p.of - .03), 'tip'));
    for (let i = 1; i <= p.of; i++) if (i !== p.at) { const q = on(i / p.of); layer.append(svg('circle', { cx: q.x, cy: q.y, r: i === p.of ? 7 : 3.6, class: i < p.at ? 'station past' : 'station' })); }
    return layer;
  }).filter(Boolean);
  const boxes = () => [...known.map((c) => ({ x: c.nx, y: c.ny + 2, w: Math.max(...named(c).map((t) => t.length)) * 5.2 * k, h: 11 * named(c).length * k })), ...heard.map((c) => ({ x: c.nx, y: c.ny, w: Math.max(...named(c).map((t) => t.length)) * 4.4 * k, h: 10 * named(c).length * k })), ...now.board.units.filter((u) => place[u.at]).map((u) => ({ x: spot(u).x, y: spot(u).y + 8, w: 28, h: 38 })), ...known.filter((c) => c.sits).map((c) => ({ x: c.x, y: c.y - 34, w: 22, h: 22 }))];
  function arrows(taken) {
    return now.orders.map((o) => {
      const u = now.board.units.find((x) => x.id === o.unit), goal = place[o.to];
      if (!u || !place[u.at] || !goal) return '';
      const a = spot(u), same = now.orders.filter((x) => x.to === o.to), says = o.pending ? tr`wird gewogen` : o.chance >= 10 ? tr`sicher` : tr`${o.chance} von 10`, w = says.length * 7.6 + 18;
      const label = (x, y) => { taken.push({ x, y, w: w / 2 * k, h: 12 * k }); return svg('g', { class: 'label' }, svg('rect', { x: x - w / 2, y: y - 12, width: w, height: 24, rx: 12 }), words('', x, y + 4.6, says)); };
      // What somebody does where they stand needs no arrow, and its chance stands on their picture below.
      if (u.at === o.to) return svg('g', { class: `order${o.unit === now.about ? ' on' : ''}`, 'data-order': o.unit }, svg('circle', { class: 'here', cx: a.x, cy: a.y, r: 28 }));
      const crowd = at(o.to).length, c = { x: goal.x, y: goal.y + (roomy ? 40 : 28) + (same.indexOf(o) - (same.length - 1) / 2) * 22 }, away = Math.atan2(a.y - c.y, a.x - c.x), b = { x: c.x + Math.cos(away) * (crowd ? 8 + crowd * 25 : 6), y: c.y + Math.sin(away) * (crowd ? 33 : 6) }, len = Math.hypot(b.x - a.x, b.y - a.y) || 1, v = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
      const from = { x: a.x + v.x * 27, y: a.y + v.y * 27 };
      // The way bends to the side where its label covers no name and nobody.
      const { m, mid } = [.16, -.16, .3, -.3, .5, -.5].flatMap((bow) => [.5, .4, .6].flatMap((t) => { const q = { x: (from.x + b.x) / 2 + v.y * len * bow, y: (from.y + b.y) / 2 - v.x * len * bow }, s = 1 - t, z = { x: s * s * from.x + 2 * s * t * q.x + t * t * b.x, y: s * s * from.y + 2 * s * t * q.y + t * t * b.y }; return [0, 24, -24, 46, -46, 76, -76].map((off) => ({ x: z.x + v.y * off, y: z.y - v.x * off, off })).map((l) => ({ m: q, mid: l, cost: covers(l, w / 2 * k, taken, 12 * k) + Math.abs(bow) * .1 + Math.abs(l.off) / 90 })); })).sort((x, y) => x.cost - y.cost)[0];
      const d = `M${from.x} ${from.y}Q${m.x} ${m.y} ${b.x} ${b.y}`;
      return svg('g', { class: `order${o.unit === now.about ? ' on' : ''}`, 'data-order': o.unit }, svg('path', { class: 'under', d }), svg('path', { class: 'shaft', d }), head(b, m, 'point', 12), label(mid.x, mid.y));
    }).filter(Boolean);
  }
  const BESIDE = [[0, -44], [0, -84], [40, -52], [-40, -52], [0, 96], [90, 20], [-90, 20], [0, -110], [150, 40], [-150, 40], [120, 96], [-120, 96], [0, 130], [0, -140], [170, -30], [-170, -30], [190, 80], [-190, 80], [-230, 30], [230, 30], ...[130, 190, 250, 310].flatMap((r) => Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8) * r, Math.sin(i * Math.PI / 8) * r * .7]))];
  /** What the panels leave free, in the measure of the land. */
  const clear = () => { const f = frame(), w = host.clientWidth / 2, h = host.clientHeight / 2; return { left: eye.x + (f.l - w) / eye.s, right: eye.x + (w - f.r) / eye.s, top: eye.y + (f.t - h) / eye.s, low: eye.y + (h - f.b) / eye.s }; };
  const reports = (taken, c = clear()) => now.news.filter((n) => place[n.at]).map((n) => {
    const rows = broken(n.text), w = Math.max(...rows.map((r) => r.length)) * 7.25 + 36, h = rows.length * 16 + 9, p = place[n.at];
    const q = BESIDE.map(([dx, dy]) => ({ x: p.x + dx * Math.max(1, k), y: p.y + dy * Math.max(1, k) })).map((z) => ({ ...z, cost: covers(z, w / 2 * k, taken, (h / 2 + 2) * k) * 3 + (Math.max(0, c.left - z.x + w / 2 * k, z.x + w / 2 * k - c.right) + Math.max(0, c.top - z.y + h / 2 * k, z.y + h / 2 * k - c.low)) / 3 + Math.hypot(z.x - p.x, z.y - p.y) / 60 })).sort((a, b) => a.cost - b.cost)[0];
    taken.push({ x: q.x, y: q.y, w: w / 2 * k + 6, h: (h / 2 + 3) * k });
    const label = g('label', svg('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 2 }), svg('circle', { cx: -w / 2 + 13, r: 4.5 }), ...rows.map((r, i) => words('', -w / 2 + 25, (i - (rows.length - 1) / 2) * 16 + 4.4, r))), node = svg('g', { class: `news${n.good ? ' good' : ''}`, transform: `translate(${q.x} ${q.y})` }, label);
    node.style.setProperty('--side', sides[n.power ?? 'wir'] ?? sides['']);
    return node;
  });
  /** Names of people and groups. One stands below its figure or above it, and one that would hide the name of a place is left out. The players' own people stand with their names at the lower edge. */
  function tags() {
    const taken = [...known, ...heard].map((c) => ({ x: c.nx, y: c.ny + 2, w: breadth(c, 5.4), h: 9.5 * named(c).length * k })), out = {}, own = (u) => now.sends.includes(u.id) || u.id === now.you;
    for (const u of now.board.units.filter((x) => place[x.at]).sort((a, b) => own(b) - own(a))) {
      if (at(u.at).length > 2 && !own(u)) continue;
      const s = spot(u), says = u.id === now.you ? tr`${short(u)}, du` : short(u), low = (u.kind === 'mensch' ? 34 : u.power ? 36 : 29) + (at(u.at).indexOf(u) % 2 ? 13 * k : 0), w = says.length * 3.6 * k;
      const best = [low, low + 13 * k, -27].map((dy, i) => ({ dy, cost: covers({ x: s.x, y: s.y + dy - 4 * k }, w, taken, 6 * k) + i * .1 })).sort((a, b) => a.cost - b.cost)[0];
      if (best.cost > 1) continue;
      taken.push({ x: s.x, y: s.y + best.dy - 4 * k, w, h: 6 * k }); out[u.id] = { dy: best.dy, says };
    }
    return out;
  }
  const figures = (tag = tags()) => now.board.units.filter((u) => place[u.at]).map((u) => {
    const s = spot(u), side = u.power ? u.id : u.side, own = now.sends.includes(u.id), you = u.id === now.you, n = svg('g', { class: `figure${you ? ' you' : ''}${own ? ' ours' : ''}${now.picked.unit === u.id || now.picked.to === u.id ? ' on' : ''}${own && now.orders.some((o) => o.unit === u.id) ? ' sent' : ''}`, 'data-id': u.id, transform: `translate(${s.x} ${s.y})`, tabindex: 0, role: 'button', 'aria-label': `${u.name}, ${place[u.at].name}${u.state ? `, ${u.state}` : ''}` });
    n.style.setProperty('--side', sides[side] ?? sides['']);
    if (u.kind === 'mensch') {
      const face = token(now.view, u.id, 'face', () => paint());
      n.append(svg('circle', { r: 21, class: 'plate' }), face ? svg('image', { href: face, x: -20, y: -20, width: 40, height: 40, 'clip-path': 'circle(19px at 20px 20px)' }) : words('letter', 0, 7, u.name[0]), svg('circle', { r: 20.5, class: 'ring' }));
    } else if (u.power) { const flag = icon('power'); for (const [a, v] of Object.entries({ x: -12, y: -12, width: 24, height: 24 })) flag.setAttribute(a, v); n.append(svg('path', { class: 'plate ring', d: 'M0-23L21-9V13L0 23L-21 13V-9Z' }), flag); } else n.append(svg('rect', { x: -19, y: -15, width: 38, height: 30, rx: 2, class: 'plate ring' }), svg('path', { class: 'cross', d: 'M-19-15L19 5M19-15L-19 5' }), svg('rect', { x: -19, y: 4, width: 38, height: 11, class: 'foot' }));
    if (u.state) n.append(svg('path', { class: 'hurt', d: 'M12-21l-4 7l6 3l-4 8' }));
    if (tag[u.id]) n.append(words('tag', 0, tag[u.id].dy, tag[u.id].says)); else { const t = svg('title'); t.textContent = u.name; n.append(t); }
    return n;
  });
  const short = ({ name, kind }) => { const t = name.replace(/^(?:Der|Die|Das|Dr\.|Frau|Herr|The|Mrs?\.?) /, ''); return kind === 'mensch' ? t.split(/[\s,]/)[0] : t.length <= 14 ? t : alike(t) ? `…${t.split(' ').at(-1).slice(0, 13)}` : `${t.slice(0, 12).replace(/[\s-]\S{0,3}$/, '')}…`; };
  /** Two groups of one name are told apart by its last word. */
  const alike = (t) => t.includes(' ') && now.board.units.filter((u) => u.kind !== 'mensch' && u.name.includes(t.slice(0, 8))).length > 1;

  const label = () => { const taken = boxes(); signs.replaceChildren(...arrows(taken)); notes.replaceChildren(...reports(taken)); };
  function paint() {
    if (!now) return;
    const hatch = Object.fromEntries([...board.querySelectorAll('pattern[data-side]')].map((p) => [p.dataset.side, p.id]));
    const owner = Object.fromEntries(now.board.places.map((p) => [p.id, sides[p.owner] ? p.owner : '']));
    for (const n of board.querySelectorAll('.province')) {
      const { id } = n.dataset;
      n.classList.toggle('on', now.picked.to === id || now.card === id);
      if (place[id].know < 2) continue;
      n.style.setProperty('--side', sides[owner[id]]); n.querySelector('.hatch').setAttribute('fill', `url(#${hatch[owner[id]]})`); n.classList.toggle('free', !owner[id]);
    }
    for (const n of board.querySelectorAll('.borders path')) { const [a, b] = [n.dataset.a, n.dataset.b], la = place[a]?.know ?? 0, lb = place[b]?.know ?? 0; n.setAttribute('class', Math.max(la, lb) < 2 ? 'guess' : Math.min(la, lb) < 2 ? 'coast' : owner[a] === owner[b] ? 'inner' : 'front'); }
    clearNames(); under.replaceChildren(...ways()); live.replaceChildren(signs, ...figures(), notes); label();
  }
  /** state: { view, board, picked: { unit, to }, card, about, orders, news, sends, you } */
  function show(state) {
    now = state;
    const key = JSON.stringify([state.view.style.paper, state.view.style.accent, state.board.places.map((p) => [p.id, p.x, p.y, p.name, p.waste]), state.board.rumours.map((p) => p.id), state.board.blank.length, state.view.board.powers.map((p) => p.id), state.view.land?.form, Boolean(streets?.lines)]);
    fetchStreets(state.view);
    const first = !landKey, before = new Set([...known].map((c) => c.id));
    if (key !== landKey) { landKey = key; sides = { ...sides, ...sidesOf({ ...state.view, board: state.board }) }; board.setAttribute('aria-label', tr`Karte: ${state.view.title}`); land({ ...state.view, board: state.board }); if (!first) for (const n of board.querySelectorAll('.province:not(.heard)')) n.classList.toggle('fresh', !before.has(n.dataset.id)); }
    paint();
    // On a small window the whole land would be too small to read.
    if (first) { Object.assign(eye, all(), host.clientWidth < 768 && place[at0()] ? { s: .8, x: place[at0()].x, y: place[at0()].y } : {}); settle(true); home = host.clientWidth < 768 ? -1 : trip; }
  }
  /** Somebody goes to another place, before the new board is shown. */
  async function walk(id, to) {
    const n = live.querySelector(`.figure[data-id="${CSS.escape(id)}"]`), u = now.board.units.find((x) => x.id === id);
    if (!n || !u || !place[to] || u.at === to || calm) return;
    const b = spot(u, to);
    n.style.transition = 'transform .9s ease-in-out'; n.style.transform = `translate(${b.x}px, ${b.y}px)`;
    walking++; await new Promise((r) => { setTimeout(r, 940); }); walking--;
  }

  // The view moves over the land like a hand over a table: drag, wheel, two fingers, keys or buttons.

  const eye = { x: 0, y: 0, s: 1 }, MORE = 1.4; // the drawing is larger than the window, so that a short way shows no empty edge
  const edge = (cs) => { const pts = cs.flatMap((c) => c.outline), xs = pts.map((p) => p.x), ys = pts.map((p) => p.y); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  let walking = 0, stands = null, rest = 0, trip = 0, home = 0; // home: the trip that showed the whole map, as long as nobody has moved it since
  // While it moves, the finished picture is only shifted and stretched. It is drawn anew when it rests, because one drawing takes longer than a frame.
  function settle(rests = false) {
    if (!known.length) return;
    const [x0, y0, x1, y1] = edge([...known, ...heard]);
    eye.s = Math.min(4, Math.max(.35, eye.s)); eye.x = Math.min(x1, Math.max(x0, eye.x)); eye.y = Math.min(y1, Math.max(y0, eye.y));
    clearTimeout(rest);
    if (stands && !rests) { board.classList.add('moving'); board.style.transform = `scale(${eye.s / stands.s}) translate(${(stands.x - eye.x) * stands.s}px, ${(stands.y - eye.y) * stands.s}px)`; rest = setTimeout(settle, 140, true); return; }
    stands = { ...eye }; board.style.transform = ''; board.classList.remove('moving');
    const [w, h] = [host.clientWidth * MORE / eye.s, host.clientHeight * MORE / eye.s];
    board.setAttribute('viewBox', `${eye.x - w / 2} ${eye.y - h / 2} ${w} ${h}`);
    // Names stay readable from far away, and close by they do not grow with the land.
    const s = eye.s / ui(), was = k;
    k = Math.min(1.7, Math.max(.62, s < 1 ? 1 / s : 1 / Math.sqrt(s))); board.style.setProperty('--k', k.toFixed(3));
    // Everything written has another size now and may need another place. Whoever is walking is left alone.
    if (now && Math.abs(k - was) > .02 && !walking) { const held = document.activeElement?.dataset?.id, inside = live.contains(document.activeElement); paint(); if (inside && held) live.querySelector(`[data-id="${CSS.escape(held)}"]`)?.focus({ preventScroll: true }); } else if (now?.news.length) label();
    board.classList.toggle('afar', s < .45);
  }
  /** The middle of what the panels leave free is not the middle of the page. */
  function fit(cs, most = 2.2, f = frame()) { const [x0, y0, x1, y1] = edge(cs), w = Math.max(200, host.clientWidth - f.l - f.r), h = Math.max(200, host.clientHeight - f.t - f.b), s = Math.min(most, w / (x1 - x0), h / (y1 - y0)); return { s, x: (x0 + x1) / 2 + (f.r - f.l) / 2 / s, y: (y0 + y1) / 2 + (f.b - f.t) / 2 / s }; }
  const at0 = () => now.board.units.find((u) => u.id === now.you)?.at;
  // A name is wider than its land, and none of them may lie below a panel.
  const all = () => fit([...known, ...heard].map((c) => { const w = Math.max(...named(c).map((t) => t.length)) * 5.2, x = c.nx ?? c.x; return { outline: [...c.outline, { x: x - w, y: c.y }, { x: x + w, y: c.y }] }; }));
  const whole = (ms) => { const gone = go(all(), ms); home = trip; return gone; };
  const refit = () => { if (!known.length || home !== trip || edge([...known, ...heard])[3] <= clear().low + 4) return false; whole(); return true; };
  async function go(to, ms = 450) {
    const from = { ...eye }, mine = ++trip, start = performance.now();
    if (calm) ms = 0;
    for (;;) { const t = ms ? Math.min(1, (performance.now() - start) / ms) : 1, e = 1 - (1 - t) ** 3; if (mine !== trip) return; for (const c of ['x', 'y', 's']) eye[c] = from[c] + ((to[c] ?? from[c]) - from[c]) * e; settle(); if (t === 1) return; await new Promise(requestAnimationFrame); }
  }
  /** Moves only as far as is needed for these places to be seen beside the panels. */
  async function see(...ids) {
    const cs = [...known, ...heard].filter((c) => ids.includes(c.id));
    if (!cs.length || refit()) return;
    const [x0, y0, x1, y1] = edge(cs), { left, right, top, low } = clear();
    if (x0 >= left && x1 <= right && y0 >= top && y1 <= low) return;
    if (x1 - x0 > right - left || y1 - y0 > low - top) return go({ ...fit(cs, eye.s) });
    return go({ x: eye.x + (x0 < left ? x0 - left : x1 > right ? x1 - right : 0), y: eye.y + (y0 < top ? y0 - top : y1 > low ? y1 - low : 0) });
  }
  /** Zooms so that the point under the pointer stays where it is. */
  function zoom(by, px = host.clientWidth / 2, py = host.clientHeight / 2) { trip++; const s = Math.min(4, Math.max(.35, eye.s * by)), dx = px - host.clientWidth / 2, dy = py - host.clientHeight / 2; eye.x += dx / eye.s - dx / s; eye.y += dy / eye.s - dy / s; eye.s = s; settle(); }

  board.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : e.ctrlKey ? .01 : .0016)), e.clientX, e.clientY - host.getBoundingClientRect().top); }, { passive: false });
  const hands = new Map();
  let dragged = false;
  board.addEventListener('pointerdown', (e) => { if (e.button) return; if (!hands.size) dragged = false; hands.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); });
  addEventListener('pointermove', (e) => {
    const h = hands.get(e.pointerId);
    if (!h) return;
    const others = [...hands.values()].filter((o) => o !== h), was = others[0] && Math.hypot(h.x - others[0].x, h.y - others[0].y), dx = e.clientX - h.x, dy = e.clientY - h.y;
    if (!dragged && Math.hypot(e.clientX - h.x0, e.clientY - h.y0) < 6) return;
    if (!dragged) { dragged = true; board.setPointerCapture(e.pointerId); }
    h.x = e.clientX; h.y = e.clientY; trip++;
    const part = 1 / (others.length + 1); eye.x -= dx * part / eye.s; eye.y -= dy * part / eye.s;
    if (was) zoom(Math.hypot(h.x - others[0].x, h.y - others[0].y) / was, (h.x + others[0].x) / 2, (h.y + others[0].y) / 2 - host.getBoundingClientRect().top); else settle();
  });
  for (const kind of ['pointerup', 'pointercancel']) addEventListener(kind, (e) => { hands.delete(e.pointerId); });
  // A drag ends in a click, which must choose nothing.
  board.addEventListener('click', (e) => {
    if (dragged) { dragged = false; return; }
    const order = e.target.closest('[data-order]'), n = e.target.closest('[data-id]');
    onPick(n?.dataset.id ?? '', order?.dataset.order ?? '');
  });
  board.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.id) { e.preventDefault(); e.stopPropagation(); onPick(e.target.dataset.id, ''); } });
  board.addEventListener('focusin', (e) => { const u = now?.board.units.find((x) => x.id === e.target.dataset?.id); const to = u?.at ?? e.target.dataset?.id; if (to && e.target.matches(':focus-visible')) see(to); });
  addEventListener('resize', () => settle(true));

  return {
    show, walk, see, zoom, /** Marks a place where something has just happened. */ hit: (id, what) => { const p = place[id]; if (!p || calm) return; const n = svg('g', { class: `hit ${what}`, transform: `translate(${p.x} ${p.y + 20})` }, svg('circle', { r: 30 }), svg('circle', { r: 30 }), svg('circle', { r: 30 })); marks.append(n); setTimeout(() => n.remove(), 1500); }, /** Where the map stands, and back to it unless somebody has moved it since. */ keep: () => ({ to: { ...eye }, trip }), back: (k) => trip === k.trip + 1 && go(k.to), whole, /** The panels have grown over the land that was in full view. */ refit, step: (x, y) => go({ x: eye.x + x * 160 / eye.s, y: eye.y + y * 160 / eye.s }, 180),
    to: (id) => place[id] && go({ s: Math.max(eye.s, 1.5), x: place[id].x, y: place[id].y }), side: (id) => sides[id] ?? sides[''],
    /** Only the plan of one power stays clear. */
    mark: (id) => { board.classList.toggle('seek', Boolean(id)); for (const w of under.querySelectorAll('.way')) w.classList.toggle('on', w.dataset.side === id); },
  };
}
