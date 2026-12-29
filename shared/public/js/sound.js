// Everything that can be heard is computed here, without a single file: the place around the people, and a few short sounds for what the die decides.

import { el } from './dom.js';
import { icon } from './icon.js';
import { tr } from './say.js';

const KEPT = 'realmcraft.sound';
const LOUD = .5, ROOM = .3; // the whole, and the place beneath the short sounds
// What is heard: the place and the short sounds, only the short ones, or nothing. There is no music, which the owner does not want.
const STEPS = [['all', 'sound', tr`Alles ist zu hören`], ['short', 'short', tr`Nur Würfel und neue Regeln sind zu hören`], ['off', 'silent', tr`Der Ton ist aus`]];
let step = 0, ctx = null, out = null, hall = null, room = null, here = '', fixed = false;
try { step = Math.max(0, STEPS.findIndex(([k]) => k === localStorage.getItem(KEPT))); } catch { /* everything is heard */ }
const on = () => step < 2;

/** Which layers a place has, read from the words of the scene. The first two that fit are heard.
 *  A shortcut without the LLM: a word that is only a comparison can mislead it. If that disturbs, the telling should name the layers. */
const PLACES = [
  ['hum', /kuppel|raumstation|raumschiff|reaktor|generator|maschine|luftschleuse|schleuse|turbine|serverraum|\bdome|space ?ship|space station|reactor|machine|airlock|server room|engine/i],
  ['water', /moor|sumpf|wasser|meer|fluss|hafen|regen|see\b|ufer|strand|brunnen|zistern|kanal|swamp|\bbog\b|water|\bsea\b|river|harbou?r|\brain|\blake|shore|beach|\bwell\b|cistern|canal/i],
  ['fire', /feuer|ofen|kamin|stube|küche|kerze|herd|schmiede|glut|\bfire|\boven|stove|hearth|kitchen|candle|forge|embers/i],
  ['wood', /wald|wälder|baum|bäume|äste|wurzel|steg|deck|balken|mast|wood|forest|\btrees?\b|branch|\broots?\b|jetty|beam/i],
  ['wind', /wind|sturm|schnee|wüste|sand|gebirge|berg|düne|himmel|turm|frost|feld|dach|storm|snow|desert|mountain|\bhill|dune|\bsky\b|tower|\bfields?\b|roof/i],
];
export const layersFor = (words) => { const found = PLACES.map(([name, is]) => [name, words.match(new RegExp(is.source, 'gi'))?.length ?? 0]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([name]) => name); return found.length ? found : ['wind']; };

/** Six seconds of soft noise, whose end runs into its beginning. */
function noise(c) {
  const long = c.sampleRate * 6, fade = c.sampleRate, raw = new Float32Array(long + fade), buffer = c.createBuffer(1, long, c.sampleRate), data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < raw.length; i++) { last = (last + .04 * (Math.random() * 2 - 1)) / 1.02; raw[i] = last * 5; }
  for (let i = 0; i < long; i++) data[i] = i < fade ? raw[i] * (i / fade) + raw[long + i] * (1 - i / fade) : raw[i];
  return buffer;
}
let grain = null;
const gain = (c, to, v) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
const filter = (c, to, type, f, q = .7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
const hiss = (c, to, rate = 1) => { const s = c.createBufferSource(); s.buffer = grain; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(); return s; };
/** Lets a value rise and fall slowly. */
const sway = (c, param, depth, every) => { const o = c.createOscillator(); o.frequency.value = 1 / every; o.connect(gain(c, param, depth)); o.start(); return o; };
/** One tone or one knock that fades away. */
function strike(c, to, { f = 0, end = f, type = 'sine', at = c.currentTime, loud = .3, long = .3, q = 6 }) {
  const g = gain(c, to, 0), n = f && type !== 'noise' ? c.createOscillator() : c.createBufferSource();
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .004); g.gain.exponentialRampToValueAtTime(.0001, at + long);
  if (type === 'noise') { n.buffer = grain; n.playbackRate.value = 4; n.connect(filter(c, g, 'bandpass', f, q)); n.start(at, Math.random() * 5); } else { n.type = type; n.frequency.setValueAtTime(f, at); n.frequency.exponentialRampToValueAtTime(end, at + long); n.connect(g); n.start(at); }
  n.stop(at + long + .05);
}

/** Each layer starts its sources into `to` and returns them, with the time until something single is heard again. */
export const LAYERS = {
  wind: (c, to) => { const f = filter(c, to, 'bandpass', 420, .9); return { nodes: [hiss(c, f, 1.4), sway(c, f.frequency, 180, 11), sway(c, to.gain, .25, 7)] }; },
  water: (c, to) => { const f = filter(c, gain(c, to, .7), 'lowpass', 650); return { nodes: [hiss(c, f, 1), sway(c, f.frequency, 260, 5)], every: [900, 3600], once: () => { const p = 700 + Math.random() * 900; strike(c, to, { f: p, end: p * 1.7, loud: .12, long: .09 }); } }; },
  fire: (c, to) => ({ nodes: [hiss(c, filter(c, gain(c, to, .55), 'lowpass', 260), 1.2)], every: [60, 420], once: () => strike(c, to, { type: 'noise', f: 1400 + Math.random() * 2600, loud: .5 + Math.random() * .9, long: .03 + Math.random() * .05, q: 3 }) }),
  hum: (c, to) => { const g = gain(c, to, .22), f = filter(c, g, 'lowpass', 240), nodes = [55, 55.4, 110.3].map((hz) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(f); o.start(); return o; }); return { nodes: [...nodes, sway(c, f.frequency, 70, 9), hiss(c, filter(c, gain(c, to, .2), 'highpass', 900), 1)] }; },
  wood: (c, to) => { const f = filter(c, gain(c, to, .5), 'bandpass', 900, .5); return { nodes: [hiss(c, f, 1.8), sway(c, f.frequency, 350, 8)], every: [2600, 8000], once: () => { const p = 90 + Math.random() * 60, at = c.currentTime; for (let i = 0; i < 9; i++) strike(c, to, { type: 'noise', f: p * 4 + i * 14, at: at + i * (.05 + Math.random() * .03), loud: .5, long: .05, q: 9 }); } }; },
};

/** Voices of a place that are heard one by one, each from its own side. */
const aside = (c, to) => { const p = c.createStereoPanner(); p.pan.value = Math.random() * 1.6 - .8; p.connect(to); return p; };
Object.assign(LAYERS, {
  rain: (c, to) => ({ nodes: [hiss(c, filter(c, gain(c, to, .5), 'highpass', 2400), 3), hiss(c, filter(c, gain(c, to, .4), 'lowpass', 500), 1)], every: [40, 200], once: () => strike(c, aside(c, to), { type: 'noise', f: 2500 + Math.random() * 3500, loud: .5, long: .02, q: 6 }) }),
  cave: (c, to) => ({ nodes: [hiss(c, filter(c, gain(c, to, .6), 'lowpass', 160), .7)], every: [900, 4200], once: () => { const p = 900 + Math.random() * 1400, side = aside(c, to); side.connect(gain(c, hall, 1.4)); strike(c, side, { f: p, end: p * 1.5, loud: .2, long: .07 }); } }),
  insects: (c, to) => ({ nodes: [hiss(c, filter(c, gain(c, to, .2), 'lowpass', 400), 1)], every: [300, 1900], once: () => { const p = 3600 + Math.random() * 1900, side = aside(c, to), n = 4 + Math.floor(Math.random() * 9); for (let i = 0; i < n; i++) strike(c, side, { f: p, end: p, at: c.currentTime + i * .045, loud: .05, long: .03 }); } }),
  crowd: (c, to) => ({ nodes: [hiss(c, filter(c, gain(c, to, .5), 'bandpass', 380, 1.6), 1), hiss(c, filter(c, gain(c, to, .25), 'bandpass', 950, 2), 1.3)], every: [120, 700], once: () => { const p = 110 + Math.random() * 130; strike(c, filter(c, aside(c, to), 'bandpass', 500 + Math.random() * 900, 4), { f: p, end: p * (.8 + Math.random() * .4), type: 'sawtooth', loud: .22, long: .12 + Math.random() * .2 }); } }),
});

/** A room without a recording: noise that dies away. The place and the signs share it, so they are heard in one space. */
function echo(c) {
  const n = c.createConvolver(), long = Math.round(c.sampleRate * 2.2), b = c.createBuffer(2, long, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let last = 0; for (let i = 0; i < long; i++) { last += ((Math.random() * 2 - 1) - last) * .45; d[i] = last * (1 - i / long) ** 3.2; } }
  n.buffer = b; n.connect(gain(c, out, .34)); return n;
}

/** Starts the layers of a place and lets those of the last one fade. */
function enter(names) {
  room?.leave();
  const all = gain(ctx, out, 0), parts = [];
  all.connect(gain(ctx, hall, .3));
  all.gain.linearRampToValueAtTime(ROOM, ctx.currentTime + 3);
  let gone = false;
  for (const name of names) {
    const { nodes, every, once } = LAYERS[name](ctx, gain(ctx, all, .75));
    parts.push(...nodes);
    const again = () => { if (gone) return; if (ctx.state === 'running' && !document.hidden) once(); setTimeout(again, every[0] + Math.random() * (every[1] - every[0])); };
    if (once) setTimeout(again, every[0]);
  }
  room = { leave: () => { gone = true; const t = ctx.currentTime; all.gain.cancelScheduledValues(t); all.gain.setValueAtTime(all.gain.value, t); all.gain.linearRampToValueAtTime(0, t + 2.5); for (const n of parts) n.stop(t + 2.7); } };
}

/** A browser lets nothing be heard before somebody has clicked or typed. */
function wake() {
  if (!on() || !here) return;
  if (!ctx) { ctx = new AudioContext(); const last = ctx.createDynamicsCompressor(); last.threshold.value = -14; last.ratio.value = 5; last.connect(ctx.destination); out = gain(ctx, last, LOUD); grain = noise(ctx); hall = echo(ctx); }
  if (ctx.state === 'suspended') ctx.resume();
  if (!room && step === 0) enter(here.split(' '));
}
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake);
document.addEventListener('visibilitychange', () => { if (ctx && on()) if (document.hidden) ctx.suspend(); else ctx.resume(); });

/** Where the people are. Only a different place changes what is heard. */
export function place(words) { if (!fixed) stay(layersFor(words).join(' ')); }
function stay(next) {
  if (!next || next === here) return;
  here = next;
  if (ctx && step === 0) enter(next.split(' '));
}
/** Back at the first page it is quiet. */
/** The kinds that are heard here now. */
export const around = () => here.split(' ').filter(Boolean);
export function leave() { room?.leave(); room = null; here = ''; fixed = false; }

const short = (play) => (...a) => { if (ctx && on() && ctx.state === 'running') play(...a); };
/** What the signs of the game are made of. Partials of a tone with loudness and length, so that a world of glass never sounds like one of skin. */
const STUFF = {
  glass: { of: [[1, 1, 1], [2.32, .5, .8], [4.25, .3, .5], [6.63, .16, .3]], long: 1.9, up: 2 },
  wood: { of: [[1, 1, 1], [2.57, .5, .5], [4.95, .22, .3]], long: .34, up: 1, knock: [900, .5] },
  metal: { of: [[1, .8, 1], [2, .45, .8], [2.76, .5, .7], [5.4, .26, .45], [8.93, .12, .25]], long: 2.8, up: 1 },
  stone: { of: [[1, .8, 1], [1.52, .5, .7], [3.1, .3, .4]], long: .2, up: 1, knock: [2300, 1.1] },
  string: { of: [1, 2, 3, 4, 5, 6].map((n) => [n * (1 + n * n * .0004), .8 / n, 1 / Math.sqrt(n)]), long: 1.7, up: 1 },
  skin: { of: [[1, 1.3, 1], [1.59, .5, .6], [2.14, .3, .4]], long: .5, up: .5, knock: [500, .7], fall: .62 },
  breath: { of: [[1, .7, 1], [2, .2, .8], [3, .08, .6]], long: 1.1, up: 2, slow: .09, air: 1.6 },
  current: { of: [[1, .5, 1], [1.007, .5, 1]], long: .5, up: 1, type: 'sawtooth', dull: 1500 },
};
// Five tones of a world. Which row and how deep it lies follows from its name, so the same world always sounds alike.
const ROWS = [[0, 3, 5, 7, 10], [0, 2, 5, 7, 9], [0, 1, 5, 7, 8], [0, 2, 4, 7, 9], [0, 2, 3, 7, 8], [0, 4, 5, 7, 11]];
let own = { stuff: 'metal', row: ROWS[0], low: 196 };
/** The world gives the signs their material and their tones. air: what is always heard there, named by the world itself. */
export function world({ title = '', sound = '', air = [] } = {}) {
  const n = [...title].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7), names = Object.keys(STUFF);
  own = { stuff: STUFF[sound] ? sound : names[n % names.length], row: ROWS[(n >>> 3) % ROWS.length], low: 146.8 * 2 ** (((n >>> 6) % 9) / 12) };
  if ((fixed = air.length > 0)) stay(air.filter((a) => LAYERS[a]).slice(0, 2).join(' '));
}
/** One tone in the material of the world. step counts through its row, and 5 is an octave. */
function tone(step, { at = 0, loud = .3, stretch = 1, pan = 0 } = {}) {
  const m = STUFF[own.stuff], t = ctx.currentTime + at, f = own.low * m.up * 2 ** (Math.floor(step / 5) + own.row[((step % 5) + 5) % 5] / 12), side = ctx.createStereoPanner(), long = m.long * stretch;
  side.pan.value = pan; side.connect(out); side.connect(hall);
  const to = m.dull ? filter(ctx, side, 'lowpass', m.dull, 2) : side;
  for (const [k, v, l] of m.of) {
    const o = ctx.createOscillator(), g = gain(ctx, to, 0), end = t + Math.max(.05, long * l);
    o.type = m.type ?? 'sine'; o.frequency.setValueAtTime(f * k, t); if (m.fall) o.frequency.exponentialRampToValueAtTime(f * k * m.fall, end);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * v * .6, t + (m.slow ?? .003)); g.gain.exponentialRampToValueAtTime(.0001, end);
    o.connect(g); o.start(t); o.stop(end + .05);
  }
  if (m.knock) strike(ctx, side, { type: 'noise', f: m.knock[0], at: t, loud: loud * m.knock[1] * 4, long: .05, q: 2 });
  if (m.air) strike(ctx, side, { type: 'noise', f: f * 2, at: t, loud: loud * m.air * 2, long: long * .7, q: 14 });
}
const thud = (loud = .8, at = 0) => strike(ctx, out, { f: 92, end: 34, at: ctx.currentTime + at, loud, long: .5 });
const swell = (long, f = 500, loud = .5, at = 0) => { const t = ctx.currentTime + at, g = gain(ctx, out, 0), n = hiss(ctx, filter(ctx, g, 'bandpass', f, 1), 2); g.connect(hall); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + long * .7); g.gain.linearRampToValueAtTime(0, t + long); n.stop(t + long + .05); };
/** What can be heard when something happens. Each is a gesture, and none is longer than two seconds. */
const CUES = {
  touch: () => tone(5, { loud: .1, stretch: .35 }),
  order: () => { tone(0, { loud: .22 }); tone(2, { at: .09, loud: .26 }); },
  back: () => tone(-3, { loud: .16, stretch: .5 }),
  round: () => { swell(.7, 320, .5); thud(.7, .5); tone(0, { at: .5, loud: .3 }); tone(3, { at: .5, loud: .22 }); tone(5, { at: .5, loud: .18 }); },
  walk: () => { for (let i = 0; i < 5; i++) strike(ctx, out, { type: 'noise', f: 300 + (i % 2) * 90, at: ctx.currentTime + i * .17, loud: .8, long: .07, q: 1.5 }); },
  power: () => { swell(.9, 180, .7); for (const [i, n] of [-5, -4].entries()) tone(n, { at: .2 + i * .22, loud: .34, pan: .5 }); },
  taken: () => { thud(.9); tone(0, { at: .06, loud: .26 }); tone(2, { at: .16, loud: .26 }); tone(5, { at: .26, loud: .3 }); },
  lost: () => { thud(1); tone(1, { at: .08, loud: .26 }); tone(-2, { at: .26, loud: .3 }); },
  hurt: () => { strike(ctx, out, { type: 'noise', f: 1900, loud: 2.4, long: .09, q: 1 }); thud(1, .03); },
  death: () => { thud(1); tone(-5, { at: .1, loud: .4, stretch: 1.6 }); },
  sign: () => { for (const [i, n] of [0, 2, 3, 5].entries()) tone(n, { at: i * .1, loud: .24, pan: i * .2 - .3 }); },
  won: () => { for (const [i, n] of [0, 2, 3, 5, 7, 10].entries()) tone(n, { at: i * .13, loud: .28, stretch: 1.3, pan: i * .2 - .5 }); thud(.7, .65); },
  fallen: () => { for (const [i, n] of [5, 3, 1, -5].entries()) tone(n, { at: i * .24, loud: .3, stretch: 1.4 }); thud(1, .72); },
};
export const cue = short((name) => CUES[name]?.());

/** The die rolls from cell to cell. */
export const tick = short(() => strike(ctx, out, { type: 'noise', f: 1700 + Math.random() * 900, loud: 1.6, long: .045, q: 4 }));
/** It lies still, and the tones say how it went before anybody has read it. */
export const landed = short((zone) => {
  const t = ctx.currentTime + .06;
  strike(ctx, out, { type: 'noise', f: 420, loud: 1.5, long: .12, q: 2 });
  thud(.6);
  if (zone === 'misslingt') { strike(ctx, out, { f: 98, end: 58, type: 'triangle', at: t, loud: .5, long: 1.1 }); tone(-4, { at: .1, loud: .26 }); return; }
  for (const [i, n] of ({ knapp: [2, 1], gelingt: [0, 3, 5], glänzt: [0, 3, 5, 8, 10] }[zone] ?? []).entries()) tone(n, { at: .08 + i * .11, loud: .27 });
});
/** A new rule is rung in like by a bell. */
export const bell = short(() => { for (const [k, loud, long] of [[1, .3, 4], [2, .14, 2.6], [2.76, .1, 1.8], [5.4, .04, .9]]) strike(ctx, out, { f: 196 * k, end: 196 * k, loud, long }); });

/** The one switch, at the top of every page. */
export function button() {
  const b = el('button.sound', { type: 'button' });
  const draw = () => { const [, sign, says] = STEPS[step]; b.replaceChildren(icon(sign)); b.title = tr`${says}. Klick ändert es.`; b.setAttribute('aria-label', b.title); };
  b.addEventListener('click', () => {
    step = (step + 1) % STEPS.length;
    try { localStorage.setItem(KEPT, STEPS[step][0]); } catch { /* it lives as long as the page */ }
    if (step) { room?.leave(); room = null; }
    if (on()) wake(); else ctx?.suspend();
    draw();
    document.querySelector('#line textarea, #line button')?.focus();
  });
  draw();
  return b;
}
