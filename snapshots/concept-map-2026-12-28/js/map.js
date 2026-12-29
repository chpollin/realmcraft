// The draft of a game on a map. Provinces, people, plans and orders are the page, words stand at its edge.
// It has no server and no Claude: a round is played with a die and the steps the data name.

import { el, svg } from './dom.js';
import { icon } from './icon.js';
import { wear, colours, readable } from './look.js';
import { land, path, scatter, noise } from './land.js';
import { GLYPH, GROUND } from './glyphs.js';
import { WORLDS } from './worlds.js';

const [W, H] = [2140, 1400], [OX, OY] = [600, 330], $ = (id) => document.getElementById(id), rgb = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
const world = structuredClone(WORLDS[new URLSearchParams(location.search).get('welt')] ?? WORLDS.mars), { places, units, powers, orders, sides } = world;
const place = Object.fromEntries(places.map((p) => [p.id, p])), unit = Object.fromEntries(units.map((u) => [u.id, u]));
const picked = { unit: null, to: null }, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let card = null, running = false;

wear(world.style);
const { paper } = colours(world.style);
for (const s of Object.values(sides)) s.ink = rgb(readable(s.colour, paper, 4.5));

// The land people know lies in the middle. What they have not seen is placed around it by the data.
const ys = places.map((p) => p.y), top = Math.min(...ys), deep = Math.max(...ys) - top;
const xs = places.map((p) => p.x), left = Math.min(...xs), wide = Math.max(...xs) - left;
for (const p of places) { p.y = OY + 158 + (p.y - top) / deep * 402; p.x = OX + 138 + (p.x - left) / wide * 770; p.know = 2; }
for (const p of world.far) places.push(place[p.id] = { ...p, x: p.x + OX, y: p.y + OY, know: p.know ?? 0 });
/** Whether land lies around a point on all sides. Such a point is no sea. */
const enclosed = (q) => { const a = places.filter((p) => Math.hypot(p.x - q.x, p.y - q.y) < 235).map((p) => Math.atan2(p.y - q.y, p.x - q.x)).sort((m, n) => m - n); return a.length > 2 && a.every((v, i) => (i + 1 < a.length ? a[i + 1] : a[0] + 2 * Math.PI) - v < 3.25); };
const around = [];
for (let y = -60; y < H + 90; y += 96) for (let x = -60; x < W + 90; x += 104) { const q = { id: `~${x},${y}`, sea: true, x: x + noise(`${x}a${y}`) * 60, y: y + noise(`${x}b${y}`) * 50 }; if (places.every((p) => Math.hypot(p.x - q.x, (p.y - q.y) * 1.1) > 122) && !enclosed(q)) around.push(q); }
const { cells, borders } = land([...places, ...around], [W, H], world.wild);
// 2: somebody was there. 1: one has heard of it. 0: nobody knows that it exists, and nothing on the page says so.
const level = (id) => place[id]?.know ?? -1, seen = (n) => places.filter((p) => p.know === n).map((p) => cells[p.id]);
let known = seen(2), heard = seen(1);

/** Where somebody stands in a province. Under its name there is a row for all who are there. */
function spot(u, at = u.at) { const here = units.filter((x) => x.at === at || x === u), i = here.indexOf(u), gap = here.length > 2 ? 50 : 66; return { x: place[at].x + (i - (here.length - 1) / 2) * gap, y: place[at].y + 40 }; }
const g = (cls, ...c) => svg('g', { class: cls }, ...c);
const words = (cls, x, y, t, more = {}) => { const n = svg('text', { class: cls, x, y, ...more }); n.textContent = t; return n; };
const markup = (cls, html, at) => { const n = svg('g', { class: cls, transform: at }); n.innerHTML = html; return n; }; // only the drawings of glyphs.js

function ground() {
  const defs = svg('defs'), fills = g('fills'), relief = [];
  defs.innerHTML = `<filter id="hand" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter>`;
  Object.entries(sides).forEach(([id, s], i) => { const p = svg('pattern', { id: `h-${id}`, width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: `rotate(${[45, -40, 12, 80, 0][i % 5]})` }, svg('path', { d: 'M0 3.5H7', stroke: s.ink, 'stroke-width': 1.1, opacity: id === 'frei' ? 0 : .5 })); defs.append(p); });
  // One tile of text without a seam, because every line is the same sentence begun at another letter.
  const text = world.beyond, long = text.length * 5.9, rows = 30, tile = svg('pattern', { id: 'words', width: long, height: rows * 14.5, patternUnits: 'userSpaceOnUse' }, ...Array.from({ length: rows }, (_, i) => { const n = (i * 53) % text.length; return words('', 0, 11 + i * 14.5, (text.slice(n) + text.slice(0, n)).replaceAll(' ', '\u00a0'), { textLength: long }); }));
  defs.append(tile);
  const beyond = svg('rect', { class: 'beyond', x: -4000, y: -2000, width: 10000, height: 5400, fill: 'url(#words)' });
  // A soft edge out of wide strokes. A mask with a blur would be computed anew for every step of a movement.
  fills.append(g('halo', ...known.flatMap((c) => [64, 40, 20].map((w) => svg('path', { d: path(c.outline), 'stroke-width': w })))));
  for (const c of heard) fills.append(svg('g', { class: 'province heard', 'data-id': c.id }, svg('path', { class: 'base', d: path(c.outline) })));
  for (const c of known) {
    defs.append(svg('clipPath', { id: `c-${c.id}` }, svg('path', { d: path(c.outline) })));
    fills.append(svg('g', { class: 'province', 'data-id': c.id, 'clip-path': `url(#c-${c.id})` }, svg('path', { class: 'base', d: path(c.outline) }), svg('path', { class: 'hatch', d: path(c.outline) }), svg('path', { class: 'band', d: path(c.outline) })));
    const [kind, gap] = GROUND[c.ground], here = units.filter((u) => u.at === c.id).length, free = [{ x: c.x, y: c.y + 4, w: c.name.length * 4.4 + 8, h: 15 }, ...(here ? [{ x: c.x, y: c.y + 48, w: here * 25 + 8, h: 32 }] : []), ...(c.sits ? [{ x: c.x, y: c.y - 34, w: 34, h: 34 }] : [])];
    for (const p of scatter(c, gap, free, c.ground === 'leer' ? 7 : 60)) relief.push({ y: p.y, node: markup('glyph', GLYPH[kind](p.n), `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(.86)`) });
    if (c.sits) relief.push({ y: c.y - 14, node: markup('glyph sits', GLYPH[c.sits](.8), `translate(${c.x} ${c.y - 14})`) });
  }
  const lines = g('borders', ...borders.filter((b) => Math.max(level(b.a), level(b.b)) > 0).map((b) => { const p = svg('path', { d: path(b.line, false), 'data-a': b.a, 'data-b': b.b }); return p; }));
  return [defs, beyond, fills, svg('g', { filter: 'url(#hand)' }, lines, g('relief', ...relief.sort((a, b) => a.y - b.y).map((r) => r.node))), g('names', ...known.map((c) => words('', c.x, c.y + 8, c.name)), ...heard.map((c) => words('guess', c.x, c.y + 4, `${place[c.id].heard.as}?`)))];
}

/** A curved way through points. */
const curve = (pts) => pts.map((p, i) => { if (!i) return `M${p.x} ${p.y}`; const q = pts[i - 1], dx = p.x - q.x, dy = p.y - q.y; return `Q${(q.x + p.x) / 2 - dy * .14} ${(q.y + p.y) / 2 + dx * .14} ${p.x} ${p.y}`; }).join('');
const head = (p, q, cls, s = 9) => { const a = Math.atan2(p.y - q.y, p.x - q.x) * 180 / Math.PI; return svg('path', { class: cls, d: `M${-s} ${-s * .8}L${s * .6} 0L${-s} ${s * .8}`, transform: `translate(${p.x} ${p.y}) rotate(${a})` }); };

/** The plan of a power lies on the map as a way with six stations. What it has reached is drawn, the rest is still a line of dots. */
function ways() {
  return powers.map((p) => {
    const pts = p.way.map((id) => ({ x: place[id].x + 6, y: place[id].y - 20 })), d = curve(pts), whole = svg('path', { d, class: 'todo' }), layer = g('way', whole), long = whole.getTotalLength(), at = (t) => whole.getPointAtLength(long * t);
    layer.style.setProperty('--side', sides[p.side].ink); layer.dataset.side = p.side;
    if (p.at) { layer.append(svg('path', { d, class: 'done', 'stroke-dasharray': `${long * p.at / p.of} ${long}` }), head(at(p.at / p.of), at(p.at / p.of - .03), 'tip')); }
    for (let i = 1; i <= p.of; i++) if (i !== p.at) { const q = at(i / p.of); layer.append(svg('circle', { cx: q.x, cy: q.y, r: i === p.of ? 7 : 3.6, class: i < p.at ? 'station past' : 'station' })); }
    return layer;
  });
}
let k = 1; // how much larger than the land words are drawn, so that they can be read from far away
const signs = g('orders'), notes = g('notes'), label = () => { signs.replaceChildren(...arrows()); notes.replaceChildren(...reports()); };
/** What a sign on the map must not cover. */
const boxes = () => [...known.map((c) => ({ x: c.x, y: c.y + 2, w: c.name.length * 5.2 * k, h: 11 * k })), ...units.map((u) => ({ ...spot(u), w: 24, h: 30 })), ...known.filter((c) => c.sits).map((c) => ({ x: c.x, y: c.y - 34, w: 22, h: 22 }))];
const covers = (q, w, all, h = 12) => all.reduce((n, o) => n + Math.max(0, w + o.w - Math.abs(q.x - o.x)) * Math.max(0, h + o.h - Math.abs(q.y - o.y)) / 100, 0);
function arrows() {
  const taken = boxes();
  return orders.map((o) => {
    const a = spot(unit[o.unit]), n = orders.filter((x) => x.to === o.to), crowd = units.filter((x) => x.at === o.to).length, c = { x: place[o.to].x, y: place[o.to].y + 40 + (n.indexOf(o) - (n.length - 1) / 2) * 22 }, away = Math.atan2(a.y - c.y, a.x - c.x), b = { x: c.x + Math.cos(away) * (crowd ? 8 + crowd * 25 : 6), y: c.y + Math.sin(away) * (crowd ? 33 : 6) }, len = Math.hypot(b.x - a.x, b.y - a.y), v = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    const from = { x: a.x + v.x * 27, y: a.y + v.y * 27 }, says = o.chance ? `Chance ${o.chance} von 10` : 'wird gewogen', w = says.length * 7.3 + 16;
    // The way bends to the side where its chance covers no name and nobody.
    const best = [.16, -.16, .3, -.3, .5, -.5].flatMap((bow) => [.5, .4, .6].map((t) => { const m = { x: (from.x + b.x) / 2 + v.y * len * bow, y: (from.y + b.y) / 2 - v.x * len * bow }, s = 1 - t, mid = { x: s * s * from.x + 2 * s * t * m.x + t * t * b.x, y: s * s * from.y + 2 * s * t * m.y + t * t * b.y }; return { m, mid, cost: covers(mid, w / 2 * k, taken, 12 * k) + Math.abs(bow) * .1 }; })).sort((x, y) => x.cost - y.cost)[0], { m, mid } = best;
    taken.push({ x: mid.x, y: mid.y, w: w / 2 * k, h: 12 * k });
    return svg('g', { class: 'order', 'data-unit': o.unit }, svg('path', { class: 'under', d: `M${from.x} ${from.y}Q${m.x} ${m.y} ${b.x} ${b.y}` }), svg('path', { class: 'shaft', d: `M${from.x} ${from.y}Q${m.x} ${m.y} ${b.x} ${b.y}` }), head(b, m, 'point', 12), g('label', svg('rect', { x: mid.x - w / 2, y: mid.y - 12, width: w, height: 24, rx: 12 }), words('', mid.x, mid.y + 4.6, says)));
  });
}
function figures() {
  return units.map((u) => {
    const s = spot(u), n = svg('g', { class: `figure${u.you ? ' you' : ''}${picked.unit === u.id ? ' on' : ''}${u.side === 'wir' ? ' ours' : ''}`, 'data-id': u.id, transform: `translate(${s.x} ${s.y})`, tabindex: 0, role: 'button', 'aria-label': `${u.name}, ${sides[u.side].name}, ${place[u.at].name}` });
    n.style.setProperty('--side', sides[u.side].ink);
    if (u.face) n.append(svg('circle', { r: 21, class: 'plate' }), svg('image', { href: `tokens/${u.id}.webp`, x: -20, y: -20, width: 40, height: 40, 'clip-path': 'circle(19px at 20px 20px)' }), svg('circle', { r: 20.5, class: 'ring' }));
    else n.append(svg('rect', { x: -19, y: -15, width: 38, height: 30, rx: 2, class: 'plate ring' }), svg('path', { class: 'cross', d: 'M-19-15L19 5M19-15L-19 5' }), svg('rect', { x: -19, y: 4, width: 38, height: 11, class: 'foot' }), ...Array.from({ length: u.n }, (_, i) => svg('rect', { x: -14 + i * 7.4, y: 6.5, width: 5, height: 6, class: 'pip' })));
    if (u.hurt) n.append(svg('path', { class: 'hurt', d: 'M12-21l-4 7l6 3l-4 8' }));
    n.append(words('tag', 0, u.face ? 34 : 29, u.you ? `${u.name}, du` : u.name));
    return n;
  });
}
const reports = () => { const taken = [...boxes(), ...signs.querySelectorAll('rect')].map((o) => (o.getAttribute ? { x: Number(o.getAttribute('x')) + o.getAttribute('width') / 2, y: Number(o.getAttribute('y')) + 12, w: o.getAttribute('width') / 2 * k, h: 12 * k } : o)); return world.news.map((n) => { const w = n.text.length * 7.1 + 34, p = place[n.at], { x, y } = [[0, -40], [0, -84], [40, -52], [-40, -52], [0, 96], [90, 20], [-90, 20], [0, -110], [150, 40], [-150, 40], [120, 96], [-120, 96], [0, 130], [0, -140], [170, -30], [-170, -30], [190, 80], [-190, 80], [-230, 30], [230, 30]].map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy })).map((q) => ({ ...q, cost: covers(q, w / 2 * k, taken, 13 * k) * 3 + Math.hypot(q.x - p.x, q.y - p.y) / 60 })).sort((a, b) => a.cost - b.cost)[0]; taken.push({ x, y, w: w / 2 * k + 6, h: 14 * k }); return svg('g', { class: `news${n.good ? ' good' : ''}`, transform: `translate(${x} ${y})` }, g('label', svg('rect', { x: -w / 2, y: -12, width: w, height: 24, rx: 2 }), svg('circle', { cx: -w / 2 + 13, r: 4 }), words('', -w / 2 + 24, 4.4, n.text))); }); };

const board = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': `Karte: ${world.title}` }), live = svg('g');
const drawLand = () => { known = seen(2); heard = seen(1); board.replaceChildren(...ground(), live); };
drawLand(); $('map').append(board);

function paint() {
  for (const n of board.querySelectorAll('.province')) { const p = place[n.dataset.id]; n.classList.toggle('on', picked.to === p.id || card === p.id); if (p.know < 2) continue; n.style.setProperty('--side', sides[p.side].ink); n.querySelector('.hatch').setAttribute('fill', `url(#h-${p.side})`); n.classList.toggle('free', p.side === 'frei'); }
  for (const n of board.querySelectorAll('.borders path')) { const [a, b] = [place[n.dataset.a]?.side, place[n.dataset.b]?.side]; const [la, lb] = [level(n.dataset.a), level(n.dataset.b)]; n.setAttribute('class', Math.max(la, lb) < 2 ? 'guess' : Math.min(la, lb) < 2 ? 'coast' : a === b ? 'inner' : 'front'); }
  live.replaceChildren(...ways(), signs, ...figures(), notes); label();
  chrome();
}

const ticks = (at, of, name) => el('span.ticks', { role: 'img', 'aria-label': `${name}: ${at} von ${of}` }, Array.from({ length: of }, (_, i) => el(i < at ? 'i.on' : 'i')));
function chrome() {
  $('title').textContent = world.title;
  $('stores').replaceChildren(...world.stores.map((s) => el('li', { title: s.name }, icon(s.icon), el('span', s.name), el('b', String(s.n)), el(`small${s.by.startsWith('−') ? '.less' : ''}`, s.by === '0' ? '' : s.by))));
  $('aim').replaceChildren(icon('goal', 'Euer Ziel'), el('span', world.aim.text), ticks(world.aim.at, world.aim.of, 'Ziel'), el('button.tool', { type: 'button', title: 'Was hier gilt', onclick: () => { card = card === 'laws' ? null : 'laws'; paint(); } }, icon('law'), `${world.laws.length} Regeln`), el('b.when', world.round));
  $('powers').replaceChildren(el('p.legend', el('i.line'), 'geschafft', el('i.dots'), 'geplant'), ...powers.map((p) => { const n = el('div.power', { onmouseenter: () => mark(p.side), onmouseleave: () => mark('') }, el('h2', el('i.flag'), sides[p.side].name), ticks(p.at, p.of, 'Plan'), el('p', el('b', 'Ziel '), p.plan)); n.style.setProperty('--side', sides[p.side].ink); return n; }), running ? el('p.agent.busy', 'Die Mächte ziehen.') : '');
  $('queue').replaceChildren(...orders.map((o) => el('li', el('b', unit[o.unit].name), icon('play'), el('b', nameOf(o.to)), el('span', o.text), el('button', { type: 'button', title: 'Befehl streichen', onclick: () => { orders.splice(orders.indexOf(o), 1); paint(); } }, icon('gone', `Befehl für ${unit[o.unit].name} streichen`)))));
  $('chips').replaceChildren(...[picked.unit && el('b', unit[picked.unit].name), picked.unit && icon('play'), picked.to && el('b', nameOf(picked.to))].filter(Boolean));
  $('say').placeholder = !picked.unit ? 'Wähle auf der Karte, wer etwas tut, oder schreib es' : !picked.to ? 'Wähle, wo' : level(picked.to) < 2 ? 'Enter plant den Weg. Oder schreib, worauf zu achten ist' : 'Was soll dort geschehen?';
  $('run').replaceChildren(icon('play'), el('span', 'Runde ausführen'), el('small', `${orders.length} von ${units.filter((u) => u.side === 'wir').length} beauftragt`)); $('run').disabled = running;
  const c = $('card'), p = place[card], u = unit[card]; c.hidden = !card;
  if (card === 'laws') c.replaceChildren(el('h2', 'Was hier gilt'), el('ul', world.laws.map((l) => el('li', icon('law'), l))));
  else if (p?.know === 1) c.replaceChildren(el('h2', `${p.heard.as}?`), el('p.told', icon('people'), el('span', `${p.heard.by} sagt: „${p.heard.text}“`)), el('p', icon('place'), 'Ob das stimmt, weiß erst, wer dort war. Der Weg kann jemanden verwunden.'));
  else if (p) c.replaceChildren(el('h2', p.name), p.found ? el('p', icon('knowing'), el('span', p.found)) : '', el('p', icon('power'), p.side === 'frei' ? 'gehört niemandem' : sides[p.side].name), p.gives ? el('p', icon('store'), `bringt ${p.gives}`) : '', el('p', icon('people'), units.filter((x) => x.at === p.id).map((x) => x.name).join(', ') || 'niemand zu sehen'));
  else if (u) c.replaceChildren(el('h2', u.name), el('p', icon('power'), u.side === 'frei' ? 'auf keiner Seite' : sides[u.side].name), el('p', icon('place'), place[u.at].name), u.hurt ? el('p.less', icon('crack'), 'verwundet') : '', u.n ? el('p', icon('people'), `Stärke ${u.n}`) : '');
}
const nameOf = (id) => (level(id) < 2 ? `${place[id].heard.as}?` : place[id].name);
const mark = (side) => { board.classList.toggle('seek', Boolean(side)); for (const w of board.querySelectorAll('.way')) w.classList.toggle('on', w.dataset.side === side); };

function pick(id) {
  if (running) return;
  const u = unit[id];
  if (u) { card = id; if (u.side === 'wir') { picked.unit = id; picked.to = null; } else if (picked.unit) picked.to = u.at; } else { card = id; picked.to = picked.unit ? id : null; }
  paint(); $('say').focus({ preventScroll: true });
  // The card must not lie on the land it speaks about.
  const at = board.querySelector(`.province[data-id="${id}"]`)?.getBoundingClientRect(), c = $('card').getBoundingClientRect(), mid = at && [at.x + at.width / 2, at.y + at.height / 2];
  if (at && mid[0] - at.width / 3 < c.right && mid[1] - at.height / 4 < c.bottom) go({ x: eye.x - (c.right + 20 - at.x) / eye.s });
}
board.addEventListener('click', (e) => { const n = e.target.closest('[data-id]'); if (n) pick(n.dataset.id); else { card = picked.unit = picked.to = null; paint(); } });
board.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.id) { e.preventDefault(); pick(e.target.dataset.id); } });
addEventListener('keydown', (e) => { if (e.key === 'Escape') { card = picked.unit = picked.to = null; paint(); } });
$('orders').addEventListener('submit', (e) => {
  e.preventDefault(); let text = $('say').value.trim(); const low = text.toLowerCase();
  // Whoever writes instead of clicking names somebody and a place.
  picked.unit ??= units.find((u) => u.side === 'wir' && low.includes(u.name.toLowerCase()))?.id ?? null; picked.to ??= places.find((p) => p.know && low.includes((p.know > 1 ? p.name : p.heard.as).toLowerCase()))?.id ?? null;
  if (!text && picked.unit && picked.to && level(picked.to) < 2) text = 'Sieh nach, was dort ist.';
  if (!text || !picked.unit || !picked.to) return paint();
  const old = orders.findIndex((o) => o.unit === picked.unit); if (old >= 0) orders.splice(old, 1);
  orders.push({ unit: picked.unit, to: picked.to, text, chance: 3 + Math.floor(noise(text) * 5) }); // stands in for the judgement of Claude
  picked.unit = picked.to = card = null; $('say').value = ''; paint();
});

/** Whoever goes to look finds the land in any case. What can fail is the way there. The owner decided this for the earlier game. */
async function explore(u, to, won) {
  const p = place[to], from = u.at; await look(to); await walk(u, to);
  p.know = 2; for (const id of cells[to].near) if (place[id]?.know === 0) place[id].know = 1;
  if (!won) { u.hurt = 1; }
  world.news.push({ at: to, good: won, text: `${p.heard.right ? 'Das Gerücht stimmt' : 'Das Gerücht war falsch'}: ${p.name}` });
  if (!won) world.news.push({ at: from, text: `${u.name} kommt verwundet zurück` });
  card = to; drawLand(); board.querySelector(`.province[data-id="${to}"]`)?.classList.add('fresh'); paint(); await wait(1400);
  if (!won) await walk(u, from); paint();
}
const wait = (ms) => new Promise((r) => { setTimeout(r, still ? 0 : ms); });
async function walk(u, to) { const n = board.querySelector(`.figure[data-id="${u.id}"]`), b = spot(u, to); n.style.transition = 'transform .9s ease-in-out'; n.setAttribute('transform', `translate(${b.x} ${b.y})`); n.style.transform = `translate(${b.x}px, ${b.y}px)`; await wait(950); u.at = to; }
$('run').addEventListener('click', async () => {
  running = true; card = picked.unit = picked.to = null; world.news = []; paint();
  for (const o of orders.splice(0)) {
    const u = unit[o.unit], won = Math.ceil(Math.random() * 10) > 10 - o.chance;
    if (level(o.to) < 2) { await explore(u, o.to, won); continue; }
    if (won) { await walk(u, o.to); if (place[o.to].side === 'frei') place[o.to].side = 'wir'; if (u.you) world.aim.at++; } else u.hurt = 1;
    world.news.push({ at: won ? o.to : u.at, good: won, text: won ? `${u.name}: gelungen` : `${u.name}: misslungen` }); paint(); await wait(500);
  }
  await wait(900);
  const p = powers.reduce((a, b) => (b.at > a.at ? b : a)), next = p.way.find((id) => place[id].side !== p.side);
  p.at = Math.min(p.of, p.at + 1); if (next) { place[next].side = p.side; world.news.push({ at: next, text: `${sides[p.side].name} nimmt ${place[next].name}` }); }
  world.round = `Runde ${Number(world.round.split(' ')[1]) + 1}`; running = false; paint(); go(all(), 900);
});

// The view. It moves over the land like a hand over a table: drag, wheel, two fingers, keys or the buttons.

const eye = { x: 0, y: 0, s: 1 }, frame = () => { const k = Number(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1, side = Math.max(0, (innerWidth - 1800 * k) / 2); return { l: ($('card').hidden ? 70 : 246) * k + side, t: 58 * k, r: 262 * k + side, b: 160 * k }; };
const edge = (cs) => { const all = cs.flatMap((c) => c.outline); const xs = all.map((p) => p.x), ys = all.map((p) => p.y); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
// While it moves, the finished picture is only shifted and stretched. It is drawn anew when it rests, because one drawing takes longer than a frame.
let drawn = null, rest = 0;
const MORE = 1.4; // the drawing is larger than the window, so that a short way shows no empty edge
function settle(rests = false) {
  const [x0, y0, x1, y1] = edge([...known, ...heard]);
  eye.s = Math.min(4, Math.max(.35, eye.s)); eye.x = Math.min(x1, Math.max(x0, eye.x)); eye.y = Math.min(y1, Math.max(y0, eye.y));
  clearTimeout(rest); if (drawn && !rests) { board.classList.add('moving'); board.style.transform = `scale(${eye.s / drawn.s}) translate(${(drawn.x - eye.x) * drawn.s}px, ${(drawn.y - eye.y) * drawn.s}px)`; rest = setTimeout(settle, 140, true); return; }
  drawn = { ...eye }; board.style.transform = ''; board.classList.remove('moving');
  const [w, h] = [innerWidth * MORE / eye.s, innerHeight * MORE / eye.s]; board.setAttribute('viewBox', `${eye.x - w / 2} ${eye.y - h / 2} ${w} ${h}`);
  // Names stay readable from far away, and close by they do not grow with the land.
  const ui = Number(getComputedStyle(document.documentElement).getPropertyValue('--ui')) || 1, s = eye.s / ui;
  const was = k; k = Math.min(1.7, Math.max(.62, s < 1 ? 1 / s : 1 / Math.sqrt(s))); board.style.setProperty('--k', k.toFixed(3)); if (Math.abs(k - was) > .02) label(); board.classList.toggle('afar', s < .45);
}
/** The middle of what the panels leave free is not the middle of the page. */
function fit(cs, most = 2.2) { const [x0, y0, x1, y1] = edge(cs), f = frame(), w = innerWidth - f.l - f.r, h = innerHeight - f.t - f.b, s = Math.min(most, w / (x1 - x0), h / (y1 - y0)); return { s, x: (x0 + x1) / 2 + (f.r - f.l) / 2 / s, y: (y0 + y1) / 2 + (f.b - f.t) / 2 / s }; }
let trip = 0;
async function go(to, ms = 450) {
  const from = { ...eye }, mine = ++trip, start = performance.now();
  if (still) ms = 0;
  for (;;) { const t = ms ? Math.min(1, (performance.now() - start) / ms) : 1, e = 1 - (1 - t) ** 3; if (mine !== trip) return; for (const k of ['x', 'y', 's']) eye[k] = from[k] + ((to[k] ?? from[k]) - from[k]) * e; settle(); if (t === 1) return; await new Promise(requestAnimationFrame); }
}
const look = (id) => go({ x: place[id].x, y: place[id].y + 40 / eye.s });
/** Zooms so that the point under the pointer stays where it is. */
function zoom(by, px = innerWidth / 2, py = innerHeight / 2) { trip++; const s = Math.min(4, Math.max(.35, eye.s * by)), dx = px - innerWidth / 2, dy = py - innerHeight / 2; eye.x += dx / eye.s - dx / s; eye.y += dy / eye.s - dy / s; eye.s = s; settle(); }
const all = () => fit([...known, ...heard]);

board.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : e.ctrlKey ? .01 : .0016)), e.clientX, e.clientY); }, { passive: false });
const hands = new Map(); let dragged = false;
board.addEventListener('pointerdown', (e) => { if (e.button) return; if (!hands.size) dragged = false; hands.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); });
addEventListener('pointermove', (e) => {
  const h = hands.get(e.pointerId); if (!h) return;
  const others = [...hands.values()].filter((o) => o !== h), was = others[0] && Math.hypot(h.x - others[0].x, h.y - others[0].y), dx = e.clientX - h.x, dy = e.clientY - h.y;
  if (!dragged && Math.hypot(e.clientX - h.x0, e.clientY - h.y0) < 6) return;
  if (!dragged) { dragged = true; board.setPointerCapture(e.pointerId); }
  h.x = e.clientX; h.y = e.clientY; trip++; const part = 1 / (others.length + 1); eye.x -= dx * part / eye.s; eye.y -= dy * part / eye.s;
  if (was) zoom(Math.hypot(h.x - others[0].x, h.y - others[0].y) / was, (h.x + others[0].x) / 2, (h.y + others[0].y) / 2); else settle();
});
for (const kind of ['pointerup', 'pointercancel']) addEventListener(kind, (e) => { hands.delete(e.pointerId); });
// A drag ends in a click, which must choose nothing.
board.addEventListener('click', (e) => { if (dragged) { e.stopImmediatePropagation(); dragged = false; } }, true);
addEventListener('keydown', (e) => {
  const typing = e.target.id === 'say', way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (e.ctrlKey || e.metaKey || e.altKey || (typing && (e.target.value || !way))) return;
  if (way) { e.preventDefault(); go({ x: eye.x + way[0] * 160 / eye.s, y: eye.y + way[1] * 160 / eye.s }, 180); } else if (e.key === '+') zoom(1.3); else if (e.key === '-') zoom(1 / 1.3); else if (e.key === '0') go(all());
});
board.addEventListener('focusin', (e) => { const u = unit[e.target.dataset?.id]; if (!u || !e.target.matches(':focus-visible')) return; const r = e.target.getBoundingClientRect(), f = frame(); if (r.left < f.l || r.right > innerWidth - f.r || r.top < f.t || r.bottom > innerHeight - f.b) look(u.at); });
$('view').replaceChildren(...[['+', 'Näher', () => zoom(1.4)], ['−', 'Weiter weg', () => zoom(1 / 1.4)], [icon('world'), 'Die ganze Karte', () => go(all())], [icon('you'), 'Zu dir', () => go({ s: Math.max(eye.s, 1.5), x: place[units.find((u) => u.you).at].x, y: place[units.find((u) => u.you).at].y })]].map(([sign, name, act]) => el('button', { type: 'button', title: name, 'aria-label': name, onclick: act }, sign)));
addEventListener('resize', () => settle(true));
paint(); Object.assign(eye, all()); settle(true);
