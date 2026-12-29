// What the community has, drawn small in the hand of the drawing: stores, mouths, the place, and the strength of one person.

import { el, svg } from './dom.js';
import { bare } from './text.js';

const SACK = [[-3, -14], [3, -14], [4, -19], [-4, -19], [-3, -14], [-10, -6], [-12, 6], [-9, 13], [9, 13], [12, 6], [10, -6], [3, -14]];
const BOTTLE = [[-4, -19], [4, -19], [4, -13], [9, -8], [9, 14], [-9, 14], [-9, -8], [-4, -13], [-4, -19]];
const JAR = [[-7, -15], [7, -15], [7, -10], [10, -6], [10, 13], [-10, 13], [-10, -6], [-7, -10], [-7, -15]];
const BOX = [[-11, -8], [11, -8], [11, 13], [-11, 13], [-11, -8], [-5, -15], [16, -15], [11, -8], [16, -15], [16, 5], [11, 13]];
const SHEET = [[-8, -16], [5, -16], [10, -10], [10, 13], [-8, 13], [-8, -16]];
const DROP = [[0, -18], [7, -4], [9, 5], [5, 12], [-5, 12], [-9, 5], [-7, -4], [0, -18]];
const STONES = [[0, 4, 15], [16, 4, 15], [32, 4, 13], [0, -6, 8], [9, -6, 15], [25, -6, 15], [4, -16, 13], [18, -16, 14]];

const random = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Every stroke is drawn twice and never quite on the same place. */
function stroke(points, r, dx = 0, cls = '') {
  const at = (a, b) => `${(a + dx + (r() - .5) * 1.3).toFixed(1)} ${(b + (r() - .5) * 1.3).toFixed(1)}`;
  const once = () => points.map(([a, b], i) => `${i ? 'L' : 'M'}${at(a, b)}`).join('');
  return svg('path', { d: once() + once(), ...(cls ? { class: cls } : {}) });
}
const picture = (width, ...paths) => { const s = svg('svg', { viewBox: `-14 -22 ${width} 40`, 'aria-hidden': 'true' }); s.append(...paths.flat(9)); return s; };

const inside = (shape, r, dx) => shape === SACK ? [0, 1, 2, 3, 4].map((j) => stroke([[-8 + j * 3.4, 10], [-3 + j * 3, -5]], r, dx, 'fine'))
  : shape === DROP ? [stroke([[-4, 6], [-1, 9]], r, dx, 'fine')] : shape === SHEET ? [-7, -2, 3, 8].map((y) => stroke([[-4, y], [6, y]], r, dx, 'fine')) : shape === BOX ? [stroke([[-11, 2], [11, 2]], r, dx, 'fine')]
  : shape === JAR ? [stroke([[-5, 5], [0, -3], [5, 5]], r, dx, 'fine'), stroke([[0, 8], [0, -6]], r, dx, 'fine')] : [stroke([[-9, 0], [9, 0]], r, dx, 'fine')];

const SHAPES = { sack: SACK, bottle: BOTTLE, jar: JAR, box: BOX, sheet: SHEET, drop: DROP };
const shapeOf = (name, drawn) => SHAPES[drawn] ?? (/luft/i.test(name) ? BOTTLE : /licht/i.test(name) ? JAR : SACK);

/** Full ones, and struck out those that have just gone. More than eight are only a number. */
export function goods(name, now, lost = 0, most = 8, drawn = '') {
  const r = random(31), shape = shapeOf(name, drawn), full = Math.min(now, most), gone = Math.min(lost, Math.max(0, most - full));
  const parts = [];
  for (let i = 0; i < full + gone; i++) {
    const dx = i * 29, left = i >= full;
    parts.push(stroke(shape, r, dx, left ? 'pale' : ''), left ? stroke([[-13, 13], [13, -17]], r, dx, 'lost') : inside(shape, r, dx));
  }
  return full + gone ? picture(Math.max(1, full + gone) * 29, parts) : null;
}

function mouths() {
  const r = random(7);
  return picture(56, [0, 15, 30].map((x) => [svg('circle', { cx: x, cy: -9, r: 5 }), stroke([[-8, 14], [-5, -1], [5, -1], [8, 14]], r, x)]));
}

function place(name, drawn) {
  const r = random(11);
  if (drawn === 'hill') return picture(66, stroke([[-12, 13], [-2, -2], [10, -14], [24, -17], [38, -9], [50, 13], [-12, 13]], r), stroke([[4, 5], [12, -5]], r, 0, 'fine'), stroke([[20, 6], [27, -8]], r, 0, 'fine'), stroke([[34, 7], [36, -2]], r, 0, 'fine'));
  if (drawn === 'hull' || /rumpf/i.test(name)) return picture(66, stroke([[-10, 13], [-10, -10], [-2, -18], [38, -18], [46, -10], [46, 13], [-10, 13]], r), stroke([[18, -18], [18, 13]], r, 0, 'fine'), [[-3, 7], [-3, -8], [11, 7], [11, -11], [25, 7], [25, -11], [39, 7], [39, -8]].map(([a, b]) => stroke([[a - 1, b], [a + 1, b]], r)));
  if (drawn === 'house' || /haus/i.test(name)) return picture(50, stroke([[-10, 14], [-10, -4], [6, -12], [22, -4], [22, 14], [-10, 14]], r), drawn ? [] : [stroke([[6, -12], [6, -21]], r), stroke([[0, -18], [12, -18]], r)], stroke([[2, 14], [2, 4], [10, 4], [10, 14]], r, 0, 'fine'));
  return picture(62, STONES.map(([a, b, w]) => stroke([[a, b], [a + w, b], [a + w, b + 9], [a, b + 9], [a, b]], r, -10)));
}

function force(now, of) {
  const r = random(5);
  return picture(of * 15 + 8, Array.from({ length: of }, (_, i) => { const s = stroke([[-7 + i * 15, 13], [-3 + i * 15, -17]], r, 0, i < now ? '' : 'pale'); if (i < now) s.setAttribute('stroke-width', '3'); return s; }));
}

/** strength: { name, now, of } of the person whose turn it is. lost: how many stores have just gone. */
export function resources({ stores, mouths: n, place: where, world }, strength, lost = 0) {
  const per = stores.eachRound, unit = world?.unit ?? 'Runde';
  return [
    el('div.thing', goods(stores.name, stores.now, lost, 8, stores.sign), el('span', `${bare(stores.name)} ${stores.now}`, per ? el('span.soft', `, ${Math.abs(per)} ${per < 0 ? 'weniger' : 'mehr'} je ${unit}`) : null)),
    el('div.thing', mouths(), el('span', `${n} Münder`)),
    el('div.thing', place(where.name, where.sign), el('span', `${bare(where.name)} ${where.now}`)),
    strength ? vigour(strength) : null,
  ].filter(Boolean);
}

export const vigour = ({ name, now, of }) => el('div.thing.force', el('span', `${name}, Kraft`, el('span.sr', ` ${now} von ${of}`)), force(now, of));
