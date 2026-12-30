// The style of the drawing gives the page its colours. Text keeps enough contrast whatever a game does to its paper.

// What is lost is red in every world, because an accent can be green.
const LOSS = [.76, .2, .13];
const DEFAULT = { paper: [.957, .943, .91], graphite: [.17, .17, .185], accent: [.70, .17, .10] };

const lin = (v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const light = ([r, g, b]) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c) => `rgb(${c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)).join(' ')})`;

/** Moves a colour towards black or white until it can be read on the paper. */
export function readable(colour, paper, least) {
  const end = light(paper) > .18 ? [0, 0, 0] : [1, 1, 1];
  for (let t = 0; t < 1; t += .05) { const c = mix(colour, end, t); if (contrast(c, paper) >= least) return c; }
  return end;
}

/** Values as the page needs them, also used for the signs in the margin. */
export function colours(style = {}) {
  const { paper, graphite, accent } = { ...DEFAULT, ...style };
  return { paper, ink: readable(graphite, paper, 9), accent: readable(accent, mix(paper, graphite, .1), 4.8), loss: readable(LOSS, mix(paper, LOSS, .16), 4.8) };
}

const WORN = 'realmcraft.style';
/** The next page begins in the colours of the last one. */
export function wearLast() { try { const s = JSON.parse(sessionStorage.getItem(WORN)); if (s) { document.documentElement.style.transition = 'none'; wear(s); requestAnimationFrame(() => { document.documentElement.style.transition = ''; }); } } catch { /* it begins on plain paper */ } }
export function wear(style) {
  try { sessionStorage.setItem(WORN, JSON.stringify(style)); } catch { /* the next page begins on plain paper */ }
  const c = colours(style), root = document.documentElement;
  for (const k of ['paper', 'ink', 'accent', 'loss']) root.style.setProperty(`--${k}`, css(c[k]));
  root.dataset.medium = style?.medium ?? 'pencil'; // the hand the headings are written in
  root.style.colorScheme = light(c.paper) > .18 ? 'light' : 'dark';
}
export const inkOf = (style) => css(colours(style).ink);
