import { DEFAULT, MEDIA } from './public/drawing/pencil.js';

// The style of the drawing and the signs of the customs.

const MAY_CHANGE = ['paper', 'graphite', 'accent', 'pressure', 'density', 'wild', 'turn', 'smudge', 'stain', 'glow', 'frame', 'tokens', 'steady', 'negative'];
/** What a game begins with. `negative` counts only where the drawing knows how to be light on dark. */
export const START = Object.fromEntries(MAY_CHANGE.filter((k) => k in DEFAULT).map((k) => [k, DEFAULT[k]]));
// Lowest value, highest value and the most a round may change.
const LIMITS = { pressure: [.6, 1.1, .1], density: [.7, 1.5, .15], wild: [0, .8, .15], turn: [-.3, .3, .1], smudge: [.1, .8, .15], stain: [0, .7, .15], glow: [0, .6, .15], frame: [.5, 1, .15], tokens: [.4, 1, .15], steady: [.2, 1, .2], wash: [0, 1, .15] };
const COLOURS = { paper: .05, graphite: .05, accent: .12, tint: .12 };
const light = ([r, g, b]) => .3 * r + .59 * g + .11 * b;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const round3 = (n) => Math.round(n * 1000) / 1000;
const isColour = (c) => Array.isArray(c) && c.length === 3 && c.every((n) => Number.isFinite(n) && n >= 0 && n <= 1);

// What a technique looks like when a world does not say more.
const LOOKS = {
  pencil: { tint: [.86, .66, .52], wash: .55 },
  pen: { paper: [.96, .95, .92], graphite: [.1, .12, .3], accent: [.75, .2, .1], tint: [.72, .78, .86], wash: .5 },
  woodcut: { paper: [.93, .86, .7], graphite: [.1, .06, .05], accent: [.72, .12, .06], tint: [.82, .5, .24], wash: .9 },
  wash: { paper: [.95, .96, .95], graphite: [.06, .16, .2], accent: [.85, .35, .15], tint: [.2, .52, .55], wash: .95 },
  charcoal: { paper: [.83, .81, .79], graphite: [.06, .05, .06], accent: [.7, .1, .05], tint: [.5, .4, .45], wash: .4 },
  print: { paper: [.97, .93, .84], graphite: [.12, .13, .35], accent: [.85, .2, .15], tint: [.95, .5, .35], wash: .9 },
  glow: { paper: [.03, .06, .08], graphite: [.6, .95, .85], accent: [1, .5, .2], tint: [.05, .25, .3], wash: .7 },
  plan: { paper: [.07, .18, .36], graphite: [.9, .95, 1], accent: [1, .75, .3], tint: [.15, .32, .55], wash: .6 },
};
const reads = (st) => { const [paper, ink] = [light(st.paper), light(st.graphite)]; return st.negative ? paper <= .22 && ink >= .65 : paper >= .7 && ink <= .35; };

/** The style a world begins with. What is missing or cannot be read comes from its technique, and a world that names none gets one by its title. */
export function styleFor(wish, title = '') {
  const w = wish && typeof wish === 'object' ? wish : {};
  const medium = MEDIA.includes(w.medium) ? w.medium : MEDIA[[...title].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 7) % MEDIA.length];
  const base = { ...START, negative: medium === 'glow' || medium === 'plan' ? 1 : 0, medium, tint: DEFAULT.tint, wash: 0, ...LOOKS[medium] }, st = { ...base };
  for (const [k, [lo, hi]] of Object.entries(LIMITS)) if (Number.isFinite(w[k])) st[k] = round3(clamp(w[k], lo, hi));
  for (const k of Object.keys(COLOURS)) if (isColour(w[k])) st[k] = w[k].map(round3);
  // A light on a screen and the line of a blueprint need the dark. Everything else may lie on dark paper as well.
  if (!base.negative) st.negative = light(st.paper) < .45 ? 1 : 0;
  if (!reads(st)) Object.assign(st, { paper: base.paper, graphite: base.graphite, negative: base.negative });
  return st;
}

/** Moves the style a step towards what was proposed. Drawing and paper always stay apart in brightness. `stride` makes the step longer. */
export function moveStyle(now, wish, wanted = 0, stride = 1) {
  if (!wish || typeof wish !== 'object') return { style: now, wanted: 0 };
  const next = { ...now };
  for (const [k, [lo, hi, step]] of Object.entries(LIMITS)) if (k in now && Number.isFinite(wish[k])) next[k] = round3(clamp(clamp(wish[k], (now[k] ?? 0) - step * stride, (now[k] ?? 0) + step * stride), lo, hi));
  const flip = (wish.negative === 1 ? 1 : 0) !== (now.negative ?? 0);
  // Light and dark change places only at once, since halfway nothing could be read, and only when asked for twice.
  const flips = flip && wanted > 0 && 'negative' in now;
  // Another technique is as great a change, and only worlds that have one can take another.
  const other = 'medium' in now && MEDIA.includes(wish.medium) && wish.medium !== now.medium;
  if (other && wanted > 0) next.medium = wish.medium;
  for (const [k, step] of Object.entries(COLOURS)) {
    if (!(k in now) || !isColour(wish[k]) || (flip && !flips && k !== 'accent')) continue;
    next[k] = wish[k].map((n, i) => round3(flips ? n : clamp(n, now[k][i] - step * stride, now[k][i] + step * stride)));
  }
  if (flips) next.negative = 1 - now.negative;
  if (!reads(next)) Object.assign(next, { paper: now.paper, graphite: now.graphite, ...('negative' in now ? { negative: now.negative } : {}) });
  return { style: next, wanted: (flip && !flips) || (other && !(wanted > 0)) ? 1 : 0 };
}

/** Strokes of a sign, or null if they are none. */
export function checkStrokes(strokes) {
  if (!Array.isArray(strokes)) return null;
  const good = strokes.slice(0, 10).map((line) => (Array.isArray(line) ? line.slice(0, 24).filter((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)).map((p) => p.map((n) => Math.round(clamp(n, -30, 30) * 10) / 10)) : [])).filter((line) => line.length > 1);
  return good.length ? good : null;
}
