// The small drawings a map is made of. Each stands on its point (0, 0) and covers what is behind it with paper.
// n is a number between 0 and 1 that makes each one a little different.

const f = (v) => v.toFixed(1);
const body = (d) => `<path class="body" d="${d}"/>`, line = (d) => `<path d="${d}"/>`, thin = (d) => `<path class="thin" d="${d}"/>`;
const crown = (y, r, n) => { let d = ''; for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI * 2 - 1.57, k = r * (.9 + .24 * Math.sin(i * 2.4 + n * 9)); d += `${i ? `Q${f(Math.cos(a - .35) * r * 1.28)} ${f(y + Math.sin(a - .35) * r * 1.12)} ` : 'M'}${f(Math.cos(a) * k)} ${f(y + Math.sin(a) * k * .9)}`; } return `${d}Z`; };
const hatch = (x0, y0, w, h, count, lean = 3) => Array.from({ length: count }, (_, i) => `M${f(x0 + w * i / count)} ${f(y0)}l${lean} ${f(h * (.7 + .3 * Math.sin(i * 3)))}`).join('');

export const GLYPH = {
  // the wood
  tree: (n) => { const r = 9 + n * 4; return line(`M-1.6 0C-1-6-1-8-1.5-14M1.8 0C1-6 1-8 1.5-14`) + body(crown(-19 - n * 4, r, n)) + thin(hatch(0, -24 - n * 4, r * .8, 10, 5, -3)); },
  yoke: (n) => GLYPH.tree(n) + `<path class="strong" d="M-9-9.5C-5-12 5-12 9-9.5M-7-10.4v4M7-10.4v4"/>`,
  dead: (n) => line(`M-1.5 0C-1-9-2-14-1-22M1.5 0C1-8 2-12 0-22M-1-12L-8-19M0-15L7-23M-5-16l-1-5M4-20l5 0`) + (n > .6 ? thin('M-9 0h18') : ''),
  giant: () => line('M-17 0C-9-14-10-30-14-44M17 0C9-14 10-30 14-44') + line('M-17 0C-24 2-30 1-36 5M17 0C24 3 31 1 37 4M-6 0C-8 5-14 6-17 9M7 0C9 5 14 7 18 8') + body(crown(-62, 33, .3)) + thin(hatch(2, -84, 26, 34, 11, -7) + hatch(-7, -38, 14, 32, 6, 1)) + '<path class="strong" d="M-34-31C-18-41 18-41 34-31M-27-34v13M27-34v13M-13-38v9M13-38v9"/><path class="mark" d="M-6-27q3-4 6 0q3-4 6 0M-4-18q4 3 8 0"/>',
  mushroom: (n) => body(`M-1.6 0C-1-4-1-6-1.6-9h3.2C1-6 1-4 1.6 0Z`) + body(`M-7-8C-6-15 6-15 7-8C3-6.6-3-6.6-7-8Z`) + (n > .4 ? body('M7 1C7-1 7-3 7-5h2C9-3 9-1 9 1ZM3-4C4-9 12-9 13-4Z') : ''),
  hut: (n) => body('M-9 0V-8L0-17L9-8V0Z') + line('M-12-6L0-18L12-6') + body('M-2.5 0V-6h5V0') + thin('M3-14l6 6M5-14l5 5') + (n > .5 ? thin('M5-14v-5M5-19q3-3 1-6') : ''),
  pyre: () => body('M-15 0C-14-6 14-6 15 0C14 4-14 4-15 0Z') + thin('M-11-1h22M-8 1.6h16') + '<path class="strong" d="M-9-4L-4-22M9-4L4-22M-8-20h16"/><path class="mark" d="M-3-6c-3-4 2-6 1-11c4 3 6 7 2 11"/>',
  salt: (n) => body('M-11 0L-2-13L3-9L11 0Z') + thin('M-2-13L0 0M3-9L4 0M-6-6l2 6') + (n > .5 ? body('M7 1L12-6L17 1Z') : ''),
  tent: () => body('M-12 0L0-16L12 0Z') + line('M0-16L-2 0M0-16l2-3M0-16l-2-3') + thin('M4-10L7 0M3-12L11 0'),
  bone: () => line('M-8-2L7-9M-9-4a2 2 0 1 0 1 4M7-11a2 2 0 1 1 2 3') + thin('M-3 2l9 1'),
  reed: (n) => line(`M-5 0C-5-7-6-10-7-14M0 0C0-8 0-12 1-17M5 0C5-6 6-9 8-12`) + thin(`M-10 1h20M-6 3.5h${f(8 + n * 6)}`),
  wave: (n) => thin(`M-9 0q4-4 8 0t8 0${n > .5 ? 'M-3 5q4-4 8 0' : ''}`),
  // the dome
  dune: (n) => thin(`M-16 0C-8-${f(6 + n * 5)} 0-${f(7 + n * 5)} 4-2C8 1 12 0 17 0M-6-${f(2 + n * 2)}l3 4M0-${f(3 + n * 2)}l2 4`),
  rock: (n) => body(`M-9 0L-6-${f(8 + n * 5)}L1-${f(10 + n * 5)}L8-4L10 0Z`) + thin('M1-10L3-1M5-6L6-1'),
  crater: (n) => line(`M-13 0C-13-7 13-7 13 0C13 6-13 6-13 0Z`) + thin('M-9 1C-8-3 8-3 9 1M-11 3l-3 3M11 3l3 3'),
  block: (n) => { const h = 11 + n * 12; return body(`M-8 0V-${f(h)}L1-${f(h + 4)}L9-${f(h - 1)}V0L1 4Z`) + line(`M1-${f(h + 4)}V4`) + thin(`M-5-${f(h - 3)}v3M-5-${f(h - 9)}v3M-2-${f(h - 4)}v3M4-${f(h - 2)}l3-1M4-${f(h - 6)}l3-1M4-${f(h - 10)}l3-1`); },
  bank: () => body('M-26 0V-24L0-38L26-24V0Z') + line('M-30-23L0-40L30-23M-28 0h56') + thin('M-18 0v-21M-9 0v-21M9 0v-21M18 0v-21') + '<path class="mark" d="M-5-12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M0-15v6"/>',
  green: (n) => body('M-15 0C-15-15 15-15 15 0Z') + thin('M-8 0C-8-10-5-11-4-11.5M0 0V-11.5M8 0C8-10 5-11 4-11.5') + '<path class="mark" d="M-6 0c0-3 1-5 3-6M5 0c0-3-1-5-3-6"/>',
  lock: () => body('M-15 0V-22H15V0Z') + body('M0-20a9 9 0 1 0 .1 0') + line('M0-20v18M-9-11h18M-6-17L6-5M6-17L-6-5'),
  pump: (n) => body('M-7 0V-26C-7-31 7-31 7-26V0Z') + thin('M-7-20H7M-7-12H7M-7-5H7') + line('M7-9H15V0'),
  hall: () => body('M-20 0V-11C-20-27 20-27 20-11V0Z') + line('M0-23v-9M0-32l7 2.5L0-27') + thin('M-13 0v-12M-5 0v-14M5 0v-14M13 0v-12'),
  mast: () => line('M-6 0L0-30L6 0M-4-9H4M-3-17H3') + thin('M-4-9L3-17M4-9L-3-17M-5-32a7 7 0 0 1 10 0'),
};
/** What grows and stands in which kind of province, and how close together. */
export const GROUND = { joch: ['yoke', 25], wald: ['tree', 23], tot: ['dead', 26], pilz: ['mushroom', 25], moor: ['reed', 26], salz: ['salt', 34], knochen: ['bone', 27], dorf: ['tree', 27], wasser: ['wave', 26], sand: ['dune', 36], fels: ['rock', 33], krater: ['crater', 44], haus: ['block', 25], beet: ['green', 38], rohr: ['pump', 34], leer: ['dune', 60] };
