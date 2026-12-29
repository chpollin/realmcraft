// Everything that can be heard is computed here, without a single file: the place around the people, and a few short sounds for what the die decides.

import { el } from './dom.js';
import { icon } from './icon.js';
import { tr } from './say.js';

const KEPT = 'realmcraft.sound';
const LOUD = .5, ROOM = .3; // the whole, and the place beneath the short sounds
// What is heard: the place and the short sounds, only the short ones, or nothing. There is no music, which the owner does not want.
const STEPS = [['all', 'sound', tr`Alles ist zu hören`], ['short', 'short', tr`Nur Würfel und neue Regeln sind zu hören`], ['off', 'silent', tr`Der Ton ist aus`]];
let step = 0, ctx = null, out = null, room = null, here = '';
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

/** Starts the layers of a place and lets those of the last one fade. */
function enter(names) {
  room?.leave();
  const all = gain(ctx, out, 0), parts = [];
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
  if (!ctx) { ctx = new AudioContext(); out = gain(ctx, ctx.destination, LOUD); grain = noise(ctx); }
  if (ctx.state === 'suspended') ctx.resume();
  if (!room && step === 0) enter(here.split(' '));
}
for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake);
document.addEventListener('visibilitychange', () => { if (ctx && on()) if (document.hidden) ctx.suspend(); else ctx.resume(); });

/** Where the people are. Only a different place changes what is heard. */
export function place(words) {
  const next = layersFor(words).join(' ');
  if (next === here) return;
  here = next;
  if (ctx && step === 0) enter(next.split(' '));
}
/** Back at the first page it is quiet. */
export function leave() { room?.leave(); room = null; here = ''; }

const short = (play) => (...a) => { if (ctx && on() && ctx.state === 'running') play(...a); };
/** The die rolls from cell to cell. */
export const tick = short(() => strike(ctx, out, { type: 'noise', f: 1700 + Math.random() * 900, loud: 1.6, long: .045, q: 4 }));
/** It lies still, and the tones say how it went before anybody has read it. */
export const landed = short((zone) => {
  const t = ctx.currentTime + .06;
  strike(ctx, out, { type: 'noise', f: 420, loud: 1.5, long: .12, q: 2 });
  if (zone === 'misslingt') { strike(ctx, out, { f: 98, end: 58, type: 'triangle', at: t, loud: .5, long: 1.1 }); return; }
  for (const [i, f] of ({ knapp: [294, 311], gelingt: [294, 440], glänzt: [294, 440, 587, 880] }[zone] ?? []).entries()) strike(ctx, out, { f, end: f, type: 'triangle', at: t + i * .13, loud: .22, long: 1.2 });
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
