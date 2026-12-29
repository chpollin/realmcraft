// Two canvases lie on each other. The next drawing is made on the hidden one and then fades in.

import { wear, inkOf } from './look.js';

const canvases = [...document.querySelectorAll('#drawing canvas')];
let drawing, wanted = null, shown = null, working = false;
const ready = import('../drawing/index.js').then((m) => { drawing = m; }, () => {});

/** what: { world, situation, step, person, phase, round }, with style, words, pale for a world that is only faintly there and aside for a portrait beside a text. Only what everyone may see belongs here. */
export function show(what) {
  // A world of the player brings its own drawings, and more of them arrive while people play.
  if (what.drawn && what.world) ready.then(() => drawing?.adopt(what.world, { names: what.drawn, base: `/drawings/${encodeURIComponent(what.world)}/` }));
  wanted = what;
  wear(what.style);
  work();
}

/** The same drawing in a changed style. */
export function restyle(style) { if (wanted) show({ ...wanted, style }); }

async function work() {
  await ready;
  if (working || !drawing) return;
  working = true;
  while (wanted) {
    const { style = {}, words = '', pale = 0, aside = false, blank = false, drawn, ...where } = wanted, was = wanted;
    try {
      // A world that has no drawing yet is paper with its words.
      const name = blank ? '' : drawing.picture(where);
      // The less is settled, the lighter the hand.
      const look = pale ? { ...style, reach: pale, tokens: .55, pressure: .8 - .55 * pale } : style;
      const key = JSON.stringify([name, look, words, aside, innerWidth, innerHeight]);
      if (key !== shown) {
        const [front, back] = canvases[0].classList.contains('front') ? canvases : [canvases[1], canvases[0]];
        const scale = Math.min(devicePixelRatio || 1, 2560 / innerWidth);
        back.width = Math.round(innerWidth * scale); back.height = Math.round(innerHeight * scale);
        const stands = await drawing.paint(back, name, { style: look, words });
        // A drawing that is not there yet gives way to the world, never a portrait beside a text.
        if (stands === false && !aside && !blank) await drawing.paint(back, drawing.picture({ world: where.world, step: 'world', round: where.round }), { style: look, words });
        shown = key;
        back.classList.toggle('aside', Boolean(aside));
        back.classList.add('front'); front.classList.remove('front');
        await new Promise((r) => { setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700); });
      }
    } catch (e) { shown = null; console.warn('Die Zeichnung fehlt.', e); }
    if (wanted === was) break;
  }
  working = false;
}

let later;
addEventListener('resize', () => { clearTimeout(later); later = setTimeout(() => wanted && work(), 250); });

/** One sign of a law on a canvas of its own. */
export function sign(strokes, style, title = '') {
  const c = document.createElement('canvas'), n = 240;
  c.width = c.height = n;
  if (title) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', title); } else c.setAttribute('aria-hidden', 'true');
  ready.then(() => { if (drawing && strokes?.length) try { drawing.sign(c.getContext('2d'), strokes, { x: n / 2, y: n / 2, size: n * .8, ink: inkOf(style) }); } catch (e) { console.warn('Ein Zeichen fehlt.', e); } });
  return c;
}
