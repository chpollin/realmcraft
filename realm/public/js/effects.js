// What moves over the map: the weather of the world, the die, the name of a phase and the mark of what was hit. Nothing here can be clicked or decides anything.

import { el, svg } from './dom.js';
import * as sound from './sound.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

// The weather. Each kind says how many there are for a screen of a million points, how one moves in a second and how it is drawn.
const any = (from, to) => from + Math.random() * (to - from);
const WEATHER = {
  wind: { many: 26, move: () => ({ vx: any(240, 420), vy: any(-14, 14), size: any(26, 90), glow: .16 }), line: true },
  rain: { many: 120, move: () => ({ vx: -70, vy: any(620, 900), size: any(12, 24), glow: .2 }), line: true },
  water: { many: 22, move: () => ({ vx: any(10, 26), vy: 0, size: any(20, 60), glow: .16, beat: any(.3, .8) }), line: true },
  fire: { many: 40, move: () => ({ vx: any(-16, 16), vy: any(-80, -28), size: any(1, 2.6), glow: .75, beat: any(1, 4) }), warm: true },
  wood: { many: 20, move: () => ({ vx: any(14, 44), vy: any(16, 40), size: any(2, 4), glow: .4, sway: any(20, 60) }) },
  hum: { many: 34, move: () => ({ vx: 0, vy: any(-50, -16), size: any(1, 2), glow: .5, beat: any(.5, 2) }), warm: true },
  cave: { many: 26, move: () => ({ vx: any(-5, 5), vy: any(4, 14), size: any(1, 2.2), glow: .38, beat: any(.2, .6) }) },
  insects: { many: 30, move: () => ({ vx: any(-26, 26), vy: any(-18, 18), size: any(1.2, 2.2), glow: .6, sway: any(40, 110), beat: any(1, 3) }), warm: true },
  crowd: { many: 18, move: () => ({ vx: any(-8, 8), vy: any(-14, -4), size: any(1, 2), glow: .3, beat: any(.3, .9) }) },
};
let blowing = '', stop = null;
/** names: the kinds that are always there in this world, at most two. */
export function sky(names) {
  const key = names.join(' '), c = $('sky');
  if (key === blowing || calm || !c) return;
  blowing = key; stop?.();
  const pen = c.getContext('2d'), kinds = names.filter((n) => WEATHER[n]);
  let bits = [], last = 0, here = true, colours = {};
  const size = () => { c.width = innerWidth; c.height = innerHeight; const area = innerWidth * innerHeight / 1e6; bits = kinds.flatMap((k) => Array.from({ length: Math.round(WEATHER[k].many * area) }, () => ({ k, x: any(0, c.width), y: any(0, c.height), t: any(0, 9), ...WEATHER[k].move() }))); };
  const look = () => { const s = getComputedStyle(document.documentElement); colours = { ink: s.getPropertyValue('--ink'), accent: s.getPropertyValue('--accent') }; };
  const step = (now) => {
    if (!here) return;
    requestAnimationFrame(step);
    // Thirty pictures a second are enough for weather and leave the computer to the drawings.
    if (now - last < 32 || document.hidden) return;
    const dt = Math.min(.1, (now - last) / 1000);
    if (now % 1000 < 40) look();
    last = now; pen.clearRect(0, 0, c.width, c.height);
    for (const b of bits) {
      b.t += dt; b.x += (b.vx + (b.sway ? Math.sin(b.t * 1.7) * b.sway : 0)) * dt; b.y += b.vy * dt;
      if (b.x > c.width + 90) b.x = -90; else if (b.x < -90) b.x = c.width + 90;
      if (b.y > c.height + 30) b.y = -30; else if (b.y < -30) b.y = c.height + 30;
      const w = WEATHER[b.k], a = b.glow * (b.beat ? .5 + .5 * Math.sin(b.t * b.beat * 3) : 1), v = Math.hypot(b.vx, b.vy) || 1;
      pen.globalAlpha = Math.max(0, a); pen.fillStyle = pen.strokeStyle = w.warm ? colours.accent : colours.ink;
      pen.beginPath();
      if (w.line) { pen.lineWidth = 1; pen.moveTo(b.x, b.y); pen.lineTo(b.x - b.vx / v * b.size, b.y - b.vy / v * b.size); pen.stroke(); } else { pen.arc(b.x, b.y, b.size, 0, 7); pen.fill(); }
    }
  };
  addEventListener('resize', size); look(); size(); requestAnimationFrame(step);
  stop = () => { here = false; removeEventListener('resize', size); pen.clearRect(0, 0, c.width, c.height); };
}

/** Says what begins now, across the map, and goes away by itself. Whoever wants the map to be seen waits for it. What it says stands elsewhere as well. */
export function banner(title, side = '') {
  const b = $('banner');
  b.style.setProperty('--side', side || 'var(--accent)');
  b.replaceChildren(el('b', title));
  b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  return wait(calm ? 0 : 1500);
}

const BODY = [['M50 4 92 40 50 62 8 40Z', .16], ['M8 40 50 62 50 97Z', .34], ['M92 40 50 62 50 97Z', .5]];
/** The die over the map. Its owner tells it each number, and at the end how it went. */
export function die() {
  const box = $('die'), number = svg('text', { x: 50, y: 46 });
  box.className = 'on'; box.replaceChildren(svg('svg', { viewBox: '0 0 100 100' }, svg('path', { class: 'body', d: 'M50 4 92 40 50 97 8 40Z' }), ...BODY.map(([d, o]) => svg('path', { class: 'side', d, 'fill-opacity': o })), number));
  let n = 0;
  return {
    turn: (v) => { number.textContent = v; box.style.setProperty('--turn', `${(n++ * 67) % 360}deg`); box.style.setProperty('--hop', `${-Math.abs(Math.sin(n * .8)) * 46}px`); },
    lands: async (v, zone) => { number.textContent = v; box.style.setProperty('--turn', '0deg'); box.style.setProperty('--hop', '0px'); box.classList.add('down', zone); if (zone === 'misslingt') shake(5); await wait(calm ? 0 : 900); box.className = ''; },
  };
}

export function shake(far = 7) { if (!calm) $('map').animate([[0, 0], [-far, 2], [far, -3], [-far * .6, 2], [far * .3, -1], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), { duration: 380 }); }

/** What a deed or a move did, as a sound and a mark on its place. The gravest thing is the one that is heard. */
export function shown(map, { changes = [], to }, foreign) {
  const has = (test) => changes.some(test), what = has((c) => c.gone) ? 'death' : has((c) => c.op === 'crack') ? 'hurt' : has((c) => c.op === 'take') ? (foreign ? 'lost' : 'taken') : has((c) => c.op === 'aim' && !c.bad) ? 'sign' : '';
  if (!what) return;
  sound.cue(what);
  if (['death', 'hurt', 'lost'].includes(what)) shake(what === 'death' ? 10 : 6);
  map.hit(to, what);
}
