// Scenes for worlds the players invent. The LLM describes a place or a look in JSON, this file checks it and
// builds the scene for engine.js out of kit.js and looks.js. From the JSON only finite numbers and the position
// of a word in a list of this repository go on. No text of the LLM ever reaches the GLSL.
import { COMMON, KINDS, KIT } from './kit.js';
import { ARMS, DOES, LOOK, cleanLook, extrasOf, lookProblems, isBeast, isGhost, oneHanded, personOf, shadeOf, shineOf, skinOf, tallOf, word } from './looks.js';
import { scene as assembled } from './scene.js';

export const PLACES = ['world', 'inside', 'outside'];

const RAD = Math.PI / 180;
const VIEWS = {
  above: { pitch: 36, yaw: 14, fov: 2.1, span: 12, frame: [-0.68, 0.68, -0.2, 0.38] },
  far: { pitch: 9, yaw: 10, fov: 2.1, span: 12, frame: [-0.68, 0.68, -0.18, 0.38] },
  street: { pitch: 6, yaw: 6, fov: 1.55, frame: [-0.72, 0.72, -0.34, 0.37] },
  room: { pitch: 7, yaw: 0, fov: 1.5, frame: [-0.7, 0.7, -0.4, 0.34] },
};
const GROUNDS = ['earth', 'grass', 'hills', 'sand', 'snow', 'water', 'boards', 'paving', 'metal', 'none'];
const SKIES = ['empty', 'clouds', 'storm', 'night', 'stars', 'sun', 'deep'];
const LIGHTS = ['left', 'right', 'front', 'back', 'above', 'fire'];
const WALLS = ['plain', 'boards', 'stone', 'metal', 'rock', 'cloth', 'ribs', 'glass', 'none'];
const ROOFS = ['flat', 'beams', 'vault', 'none'];
const WINDOWS = ['none', 'square', 'arch', 'round', 'wide'];
const TONES = { light: 1, grey: 3, middle: 8, dark: 6, red: 9, glow: 4 };
const POSES = ['stand', 'sit', 'kneel'];
const REPEATS = ['row', 'ring', 'scatter', 'grid'];
const MOST = { things: 40, bodies: 150, people: 5, repeat: 40 };
export const WORDS = { view: Object.keys(VIEWS), ground: GROUNDS, sky: SKIES, light: LIGHTS, walls: WALLS, roof: ROOFS, window: WINDOWS, tone: Object.keys(TONES), pose: POSES, does: DOES, as: REPEATS };

const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const finite = (v) => typeof v === 'number' && Number.isFinite(v);
const number = (v, low, high, or) => (finite(v) ? Math.min(high, Math.max(low, v)) : or);
const own = (o, k) => (isObject(o) && Object.hasOwn(o, k) ? o[k] : undefined);
const list = (v, most) => (Array.isArray(v) ? v.slice(0, most) : []);
const f = (v) => (Number.isFinite(v) ? Math.min(9999, Math.max(-9999, v)).toFixed(4) : '0.0');
const v3 = (v) => `vec3(${v.map(f).join(', ')})`;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

/** [x, z] or [x, y, z] in metres. */
function spot(v) {
  const n = Array.isArray(v) ? v.slice(0, 3) : isObject(v) ? [own(v, 'x'), own(v, 'y') ?? 0, own(v, 'z')] : [];
  if (n.length < 2 || !n.every(finite)) return null;
  const [x, y, z] = n.length === 2 ? [n[0], 0, n[1]] : n;
  return [number(x, -900, 900), number(y, -300, 600), number(z, -900, 900)];
}

function sizeOf(raw, kit, form) {
  const s = own(raw, 'size'), [w, h, d] = kit.sizes?.[form] ?? kit.size;
  if (Array.isArray(s) && s.some(finite)) {
    const k = finite(s[1]) ? s[1] / h : finite(s[0]) ? s[0] / w : s[2] / d;
    return [w, h, d].map((v, i) => number(finite(s[i]) ? s[i] : v * k, 0.03, 700));
  }
  const k = number(finite(s) ? s / h : 1, 0.01, 200);
  return [w * k, h * k, d * k];
}

function cleanThing(raw) {
  const shape = word(KINDS, own(raw, 'shape')), kit = shape && KIT[shape], at = spot(own(raw, 'at'));
  if (!kit || !at) return null;
  const form = Math.max(0, (kit.forms ?? []).indexOf(own(raw, 'form')));
  const size = sizeOf(raw, kit, form), repeat = own(raw, 'repeat');
  const thing = {
    shape, form, at, size, turn: number(own(raw, 'turn'), -720, 720, 0) * RAD, tilt: number(own(raw, 'tilt'), -90, 90, 0) * RAD,
    tone: TONES[word(Object.keys(TONES), own(raw, 'tone'), kit.tone)], faint: own(raw, 'faint') === true, lift: number(own(raw, 'lift'), -300, 600, 0),
    id: own(raw, 'id'), on: own(raw, 'on'), many: Math.round(number(own(raw, 'many'), 1, 24, number(kit.many?.(size), 1, kit.most ?? 24, 1))),
  };
  if (kit.way) { // `at` and `to` are its two ends
    const to = spot(own(raw, 'to'));
    thing.thick = number(own(raw, 'size'), 0.02, 40, Array.isArray(own(raw, 'size')) ? size[1] : 0.2);
    thing.to = to ?? [at[0] + 3, at[1], at[2]];
    if (Math.hypot(...thing.to.map((v, i) => v - at[i])) < 0.05) return null;
  }
  if (isObject(repeat)) {
    const span = own(repeat, 'spread'), wide = number(Array.isArray(span) ? span[0] : span, 0, 900, size[0] * 3);
    thing.repeat = {
      as: word(REPEATS, own(repeat, 'as'), 'row'), count: Math.round(number(own(repeat, 'count'), 1, MOST.repeat, 5)), to: spot(own(repeat, 'to')),
      radius: number(own(repeat, 'radius'), 0, 900, size[0] * 2), spread: [wide, number(Array.isArray(span) ? span[1] : span, 0, 900, wide)],
    };
  }
  return thing;
}

function cleanPerson(raw, i) {
  const at = spot(own(raw, 'at'));
  if (!at) return null;
  const look = cleanLook(own(raw, 'look') ?? raw);
  look.cloth ??= ['light', 'middle', 'dark'][i % 3];
  return {
    at, look, on: own(raw, 'on'), turn: number(own(raw, 'turn'), -720, 720, 0) * RAD, pose: word(POSES, own(raw, 'pose'), 'stand'), does: word(DOES, own(raw, 'does'), 'down'),
    size: look.age < 16 ? 0.62 + (look.age - 6) * 0.038 : 1, nod: number(own(raw, 'nod'), -0.4, 0.6, 0.04),
  };
}

function clean(spec) {
  const room = own(spec, 'room'), light = own(spec, 'light');
  const things = list(own(spec, 'things'), MOST.things).map(cleanThing).filter(Boolean);
  const people = list(own(spec, 'people'), 12).map(cleanPerson).filter(Boolean);
  const view = word(Object.keys(VIEWS), own(spec, 'view'), people.length ? 'street' : 'above');
  return {
    view, things, people, main: own(spec, 'main'), yaw: number(own(spec, 'from'), -70, 70, VIEWS[view].yaw) * RAD,
    ground: word(GROUNDS, own(spec, 'ground'), view === 'room' ? 'paving' : 'earth'), sky: word(SKIES, own(spec, 'sky'), 'empty'),
    light: word(LIGHTS, isObject(light) ? own(light, 'from') : light, 'left'),
    room: view === 'room' ? {
      walls: word(WALLS, own(room, 'walls'), 'plain'), roof: word(ROOFS, own(room, 'roof'), 'flat'), window: word(WINDOWS, own(room, 'window'), 'none'),
      size: Array.isArray(own(room, 'size')) ? own(room, 'size').slice(0, 3) : [],
    } : null,
  };
}

/** What is wrong with a place, as sentences for the LLM. An empty list means it can be drawn as it is meant. */
export function checkPlace(spec) {
  if (!isObject(spec)) return ['Die Antwort ist kein Objekt mit view, ground, sky, light und things.'];
  const said = [], raw = own(spec, 'things'), folk = own(spec, 'people');
  const unknown = (where, key, words, value) => { if (value !== undefined && value !== null && word(words, value) === undefined) said.push(`${where}: „${key}“ hat ein Wort, das es nicht gibt. Erlaubt: ${words.join(', ')}.`); };
  for (const [key, words] of [['view', WORDS.view], ['ground', GROUNDS], ['sky', SKIES]]) unknown('Bild', key, words, own(spec, key));
  if (!Array.isArray(raw) || !raw.length) return [...said, 'Es fehlt „things“, eine Liste mit mindestens drei Dingen.'];
  const ids = new Set(raw.filter(isObject).map((t) => own(t, 'id')).filter((x) => typeof x === 'string'));
  raw.slice(0, MOST.things).forEach((t, i) => {
    const where = `Ding ${i + 1}`;
    if (!isObject(t)) return said.push(`${where} ist kein Objekt.`);
    const kit = KIT[word(KINDS, own(t, 'shape'))];
    if (!kit) return said.push(`${where}: Dieses „shape“ gibt es nicht. Nimm eines aus der Liste.`);
    if (!spot(own(t, 'at'))) said.push(`${where}: „at“ muss [x, z] in Metern sein.`);
    if (own(t, 'form') !== undefined) unknown(where, 'form', kit.forms ?? ['kein form angeben'], own(t, 'form'));
    unknown(where, 'tone', WORDS.tone, own(t, 'tone'));
    if (kit.way && !spot(own(t, 'to'))) said.push(`${where}: Ein pipe braucht „to“, das andere Ende als [x, y, z].`);
    const on = own(t, 'on');
    if (on !== undefined && on !== null && !ids.has(on)) said.push(`${where}: „on“ nennt keine „id“ eines anderen Dings.`);
  });
  if (raw.length > MOST.things) said.push(`Es sind zu viele Dinge. Höchstens ${MOST.things}, mehrere gleiche mit „repeat“.`);
  list(folk, 12).forEach((p, i) => { if (!spot(own(p, 'at'))) said.push(`Mensch ${i + 1}: „at“ muss [x, z] in Metern sein.`); });
  return said.slice(0, 12);
}

export function checkLook(look) { return lookProblems(look); }

// Where the things stand

/** The height at which something stands on a thing, and the place moved onto it if it lies beside. */
function support(body, x, z) {
  const kit = KIT[body.shape], [w, h, d] = body.size, c = Math.cos(body.turn), s = Math.sin(body.turn);
  let dx = x - body.at[0], dz = z - body.at[2];
  let a = c * dx + s * dz, b = -s * dx + c * dz, y;
  const inside = (cx, rx, rz, most) => { const u = (a - cx) / rx, v = b / rz, l = Math.hypot(u, v); if (l > most) { a = cx + (a - cx) * most / l; b *= most / l; } return Math.min(l, most); };
  if (kit.top) { const [u, v, top] = kit.top(body.form, a / w, b / d); a = u * w; b = v * d; y = top * h; }
  else if (kit.back) { const [cx, low, up, rx, rz] = kit.back, l = inside(cx * w, rx * w, rz * d, 0.86); y = (low + up * Math.sqrt(1 - l * l)) * h; }
  else if (kit.hill) { const l = inside(0, w / 2, d / 2, 0.92); y = h * (body.form === 2 ? 0.92 * (1 - smooth(0.45, 0.9, l)) : body.form === 3 ? 1 - smooth(0.1, 1.05, l + 0.05) : (1 - l) ** 1.15 * 0.93); }
  else if (kit.plateau) { inside(0, w / 2, d / 2, 0.74); y = kit.plateau * h; }
  else { inside(0, w * 0.44, d * 0.44, 1); y = (kit.ramp ? Math.min(1, Math.max(0, 0.5 - b / d)) : kit.flat ?? 0.95) * h; }
  dx = c * a - s * b; dz = s * a + c * b;
  return [body.at[0] + dx, body.at[1] + y, body.at[2] + dz];
}

function spread(things) {
  const bodies = [];
  things.forEach((t, index) => {
    const r = t.repeat, count = r ? Math.min(r.count, MOST.bodies - bodies.length) : 1;
    for (let i = 0; i < count && bodies.length < MOST.bodies; i++) {
      const n = index * 53 + i, body = { ...t, index, seed: chance(n + 0.5) };
      if (r) {
        const u = count > 1 ? i / (count - 1) : 0;
        let [x, y, z] = t.at;
        if (r.as === 'row') { const to = r.to ?? [x + r.spread[0], y, z]; x += (to[0] - x) * u; y += (to[1] - y) * u; z += (to[2] - z) * u; }
        if (r.as === 'ring') { const a = (i / count) * 2 * Math.PI; x += r.radius * Math.sin(a); z += r.radius * Math.cos(a); body.turn = t.turn - a; }
        if (r.as === 'scatter') { const a = i * 2.39996 + index, l = Math.sqrt((i + 0.6) / count); x += r.spread[0] * l * Math.cos(a) * 0.9; z += r.spread[1] * l * Math.sin(a) * 0.9; body.turn = t.turn + (chance(n + 2) - 0.5) * 1.6; }
        if (r.as === 'grid') { const across = Math.max(1, Math.round(Math.sqrt(count * r.spread[0] / Math.max(r.spread[1], 0.1)))), down = Math.ceil(count / across); x += ((i % across) / Math.max(across - 1, 1) - 0.5) * 2 * r.spread[0]; z += (Math.floor(i / across) / Math.max(down - 1, 1) - 0.5) * 2 * r.spread[1]; }
        const k = r.as === 'scatter' ? 0.8 + 0.4 * chance(n + 5) : 0.94 + 0.12 * chance(n + 5);
        body.at = [x, y, z];
        body.size = t.size.map((v) => v * k);
        if (t.to) body.to = t.to.map((v, j) => v + body.at[j] - t.at[j]);
      }
      bodies.push(body);
    }
  });
  return bodies;
}

/** Corners of the box around a body, for the camera. */
function corners({ at, size: [w, h, d], turn, to }) {
  if (to) return [at, to];
  const c = Math.cos(turn), s = Math.sin(turn), out = [];
  for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) for (const y of [0, 1]) out.push([at[0] + c * a * w - s * b * d, at[1] + y * h, at[2] + s * a * w + c * b * d]);
  return out;
}

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const range = (points, i) => [Math.min(...points.map((p) => p[i])), Math.max(...points.map((p) => p[i]))];

/** Moves the camera until all points fill the frame. Its direction stays. */
function fit(points, { pitch, yaw, fov, frame: [u0, u1, v0, v1] }, nearest) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const forward = [sy * cp * -1, -sp, -cy * cp], right = [cy, 0, -sy], up = [-sy * sp, cp, -cy * sp];
  const target = [0, 1, 2].map((i) => range(points, i).reduce((a, b) => a + b) / 2);
  let far = Math.max(...[0, 1, 2].map((i) => { const [a, b] = range(points, i); return b - a; })) * 1.6 + nearest;
  const seen = () => {
    const cam = target.map((v, i) => v - forward[i] * far);
    return points.map((p) => { const q = sub(p, cam), z = Math.max(dot(q, forward), 0.15 * far); return [fov * dot(q, right) / z, fov * dot(q, up) / z]; });
  };
  for (let i = 0; i < 60; i++) {
    const s = seen(), [a0, a1] = range(s, 0), [b0, b1] = range(s, 1);
    const k = Math.max((a1 - a0) / (u1 - u0), (b1 - b0) / (v1 - v0));
    const du = ((a0 + a1) - (u0 + u1)) / 2 * far / fov, dv = ((b0 + b1) - (v0 + v1)) / 2 * far / fov;
    for (let j = 0; j < 3; j++) target[j] += right[j] * du * 0.8 + up[j] * dv * 0.8;
    far = Math.max(far * (1 + (k - 1) * 0.6), nearest);
  }
  const cam = target.map((v, i) => v - forward[i] * far);
  const project = (p) => { const q = sub(p, cam), z = Math.max(dot(q, forward), 0.01); return [fov * dot(q, right) / z, fov * dot(q, up) / z]; };
  return { cam, target, far, project };
}

// The GLSL around the kit

const SURFACES = `
vec3 LOC, SIZ;
float YAW, KNOWN, SEEN, HAZE;
int WHO;
float drawn(float m, vec3 p, vec3 n) { // how dark the lines of a surface are at a point
  float tex = floor(m / 10. + .001);
  if (tex < .5 || tex > 14.5) return 0.;
  vec3 q = LOC, a = n; a.xz *= rot(YAW); a = abs(a);
  vec2 g = a.y > .72 ? q.zx : a.x > a.z ? q.zy : q.xy;
  float big = max(SIZ.x, max(SIZ.y, SIZ.z));
  if (tex < 1.5) { float u = max(.19 * M, FINE); return .55 * ln(cell(g.x, u), .008 * M) + .25 * smoothstep(.76, .95, vn(vec2(g.x * 40., g.y * 3.) / M)) * step(PX * 60., M); }
  if (tex < 2.5) { float u = max(min(.42 * M, .3 * big), 1.7 * FINE); return .6 * ln(joints(g, vec2(1.7 * u, u)), .012 * M) * step(.3, vn(g * 1.3 / u)); }
  if (tex < 3.5) return .4 * smoothstep(.74, .94, vn(vec2(g.x * 5., g.y * 60.) / M)) * step(PX * 60., M);
  if (tex < 4.5) { float u = max(.34 * M, 1.4 * FINE); return .6 * ln(joints(g, vec2(1.2 * u, u)), .01 * M) * step(.22, vn(g * 1.1 / u + 3.)); }
  if (tex < 5.5) { float u = max(.045 * M, .4 * FINE); return .6 * smoothstep(.6, .84, vn(vec2(g.x / u, g.y * .22 / u + .8 * g.x / u))); }
  if (tex < 6.5) return .5 * smoothstep(.955, 1., sin(q.x * 26. / SIZ.y + 3. * vn(q.xy * 3. / SIZ.y))) * smoothstep(.35, .6, vn(q.xy * 5. / SIZ.y + 4.));
  if (tex < 7.5) { float u = max(min(1.1 * M, .34 * big), 3. * FINE); vec2 c = abs(vec2(cell(g.x, 1.5 * u), cell(g.y, u))); return max(.6 * ln(min(c.x, c.y), .008 * M), .7 * smoothstep(1.4 * PX + .018 * M, .012 * M, length(vec2(abs(cell(g.x, .3 * u)), c.y - .1 * u))) * step(PX * 50., M)); }
  if (tex < 8.5) { float u = max(.3 * M, 1.3 * FINE); return .6 * smoothstep(.07, .02, abs(vn(vec2(q.x + q.z, q.y + .4 * q.z) * 2.4 / u) - .5)); }
  if (tex < 9.5) { // cracks of an even width: the noise over its own slope is a distance
    vec2 w = vec2(q.x + .7 * q.z, q.y - .4 * q.z) * 5. / big + SIZ.xy; w += .5 * vec2(vn(w * 2.3), vn(w * 2.3 + 9.)); float c = vn(w) - .5; vec2 e = vec2(vn(w + vec2(.02, 0)), vn(w + vec2(0, .02))) - .5 - c;
    return .6 * ln(c * .02 / max(length(e), .008) * big / 5., .0022 * big) * smoothstep(.42, .56, vn(w * 1.3 + 4.));
  }
  if (tex < 10.5) { float u = max(.1 * SIZ.y, 3. * PX), id = floor(g.y / u); return .6 * ln(cell(g.y, u), .1 * u) * step(.3, vn(vec2(g.x * 9. / u, id * 7.))) * step(abs(g.x), .4 * SIZ.x); }
  if (tex < 11.5) { float u = max(.035 * big, FINE); vec2 c = vec2(cell(g.x + .5 * u * mod(floor(g.y / u), 2.), u), mod(g.y, u)); return .55 * ln(length(c) - .56 * u, .05 * u); }
  if (tex < 13.5) { vec2 k = fract(q.xy * 7. / SIZ.y); return tex < 12.5 ? 0. : .8 * step(.25, k.y) * step(k.y, .4) * step(.3, vn(vec2(q.x * 20. / SIZ.y, floor(q.y * 7. / SIZ.y) * 5.))); }
  float u = a.y > .6 ? SIZ.x / 11. : SIZ.y / 9.;
  return .5 * ln(cell(a.y > .6 ? q.x : q.y, u), .03 * u);
}`;

const GROUND = {
  earth: ['0.', '.4 * smoothstep(.7, .86, vn(p.xz * vec2(1.2, 5.) / (1.4 * FINE)))'],
  grass: ['0.', '.55 * smoothstep(.72, .86, vn(p.xz * vec2(2.4, .8) / FINE)) * step(.35, vn(p.xz * .22 / FINE))'],
  hills: ['HILL', '.4 * smoothstep(.72, .86, vn(p.xz * vec2(2., .8) / FINE))'],
  sand: ['HILL', '.5 * smoothstep(.8, 1., sin((p.z + .35 * p.x + 1.2 * FINE * vn(p.xz * .3 / FINE)) * 1.5 / FINE)) * smoothstep(.4, .65, vn(p.xz * .16 / FINE))'],
  snow: ['.5 * HILL', '0.'],
  water: ['0.', '.75 * smoothstep(.72, .98, sin(p.z * 1.9 / FINE + 5. * vn(p.xz * vec2(.16, .3) / FINE))) * smoothstep(.42, .66, vn(p.xz * vec2(.1, .42) / FINE + 7.))'],
  boards: ['0.', '.6 * ln(cell(p.x, max(.24 * M, 2. * FINE)), .008 * M) + .3 * smoothstep(.76, .95, vn(vec2(p.x * 30., p.z * 2.) / M)) * step(PX * 60., M)'],
  paving: ['0.', '.5 * ln(joints(p.xz, vec2(1.1, .7) * max(.8 * M, 3. * FINE)), .01 * M) * step(.3, vn(p.xz * 1.1 / M))'],
  metal: ['0.', '.5 * ln(min(abs(cell(p.x, max(1.2 * M, 4. * FINE))), abs(cell(p.z, max(1.2 * M, 4. * FINE)))), .01 * M)'],
};
const SKY = { // light and red; how certain it is
  empty: ['1.', '0.', 0],
  clouds: ['1. - .5 * smoothstep(.46, .72, fbm(uv * vec2(2.4, 7.) + 3.)) * smoothstep(-.05, .2, uv.y)', '0.', 0.55],
  storm: ['.3 + .65 * smoothstep(.75, .3, fbm(uv * vec2(1.8, 5.) + 1.7 * fbm(uv * 3.)))', '0.', 0.75],
  night: ['length(uv - MOON) < .05 && length(uv - MOON - vec2(.022, .012)) > .044 ? 1. : max(.26 + .1 * fbm(uv * vec2(2.2, 5.)) + .3 * exp(-length(uv - MOON) * 7.) + .3 * smoothstep(.1, -.2, uv.y), stars(uv, .035))', '0.', 0.6],
  stars: ['max(.1 + .22 * smoothstep(.45, .8, fbm(uv * vec2(1.6, 3.) + uv.x + 5.)), stars(uv, .024))', '0.', 0.8],
  sun: ['1. - .3 * step(.105, length(uv - MOON)) * smoothstep(.86, .97, sin(atan(uv.y - MOON.y, uv.x - MOON.x) * 26.)) * smoothstep(.36, .12, length(uv - MOON))', 'smoothstep(.092, .088, length(uv - MOON))', 0.8],
  deep: ['.34 + .3 * smoothstep(-.3, .5, uv.y) + .42 * smoothstep(.45, .8, vn(vec2((uv.x - .25 * uv.y) * 9., 1.))) * smoothstep(-.2, .5, uv.y)', '0.', 0.5],
};
const STARS = `
float stars(vec2 uv, float c) { vec2 g = uv / c, i = floor(g); float h = h2(i); return h > .82 ? smoothstep(.1 + .16 * fract(h * 77.), .05, length(fract(g) - .3 - .4 * vec2(h2(i + 3.), h2(i + 9.)))) : 0.; }`;

/** The walls around a room: W half width, B the wall at the back, H the height. */
function walls({ walls: kind, roof, window }) {
  if (kind === 'none') return '';
  const rough = { rock: '.26 * fbm(vec2(p.x + p.z, p.y) * 1.1) - .1', cloth: '.05 * sin((p.x + p.z) * 9. + p.y) * smoothstep(H, .3, p.y)', stone: '.015 * smoothstep(.02, 0., joints(vec2(p.x, p.y), vec2(.6, .34)))' }[kind] ?? '0.';
  const surface = { boards: 13, stone: 23, metal: 73, rock: 93, cloth: 61, ribs: 73, glass: 1, plain: 3 }[kind];
  const hole = {
    none: '1e3', square: 'box(p - vec3(WX, 1.65, B), vec3(.5, .55, 1.), 0.)', wide: 'box(p - vec3(0, 1.75, B), vec3(.62 * W, .75, 1.), .1)', round: 'max(length(p.xy - vec2(WX, 1.75)) - .58, abs(p.z - B) - 1.)',
    arch: 'min(box(p - vec3(WX, 1.35, B), vec3(.42, .7, 1.), 0.), max(length(p.xy - vec2(WX, 2.05)) - .42, abs(p.z - B) - 1.))',
  }[window];
  const bars = {
    none: '1e3', wide: 'max(min(abs(cell(p.x, .62 * W)) - .03, 1e3), HOLE)', round: 'max(min(abs(p.x - WX), abs(p.y - 1.75)) - .022, HOLE)', square: 'max(min(abs(p.x - WX), abs(p.y - 1.8)) - .022, HOLE)', arch: 'max(min(abs(p.x - WX), abs(p.y - 1.7)) - .02, HOLE)',
  }[window];
  const vaulted = roof === 'vault' || kind === 'ribs';
  return `
  float hole = ${hole}, wave = ${rough};
  float room = min(max(p.z - B, -hole), W - abs(p.x)) - wave;
  ${vaulted ? 'float arc = length(vec2(p.x / W, max(p.y - .42 * H, 0.) / (.58 * H))); room = min(room, (1. - arc) * min(W, .58 * H) * .8 - wave); room = min(room, max((.94 - arc) * min(W, .58 * H) * .8, abs(cell(p.z - B - .5, 1.5)) - .11));' : ''}
  ${roof === 'flat' || roof === 'beams' ? 'room = min(room, H - p.y);' : ''}
  if (room * .85 < d.x) { d = vec2(room * .85, ${surface}.); LOC = p; SIZ = vec3(2.4); YAW = 0.; KNOWN = 2.; }
  ${roof === 'beams' ? 'float beam = max(abs(cell(p.z - B - .4, 1.1)) - .09, abs(p.y - H + .12) - .12); if (beam < d.x) { d = vec2(beam, 36.); LOC = p; SIZ = vec3(2.4); KNOWN = 2.; }' : ''}
  float bars = ${bars.replace('HOLE', 'max(hole, abs(p.z - B + .04) - .03)')};
  if (bars < d.x) { d = vec2(bars, 6.); KNOWN = 1.; }`;
}

function kitCode(bodies) {
  const kinds = [...new Set(bodies.map((b) => b.shape))];
  const parts = kinds.map((k) => `vec2 k_${k}(vec3 q, vec3 s, float v, vec4 k) {${KIT[k].glsl}\n}`).join('\n');
  const data = kinds.map((k) => {
    const rows = bodies.filter((b) => b.shape === k).map((b) => b.row);
    return `const int N_${k} = ${rows.length};\nconst vec4 D_${k}[${rows.length * 4}] = vec4[${rows.length * 4}](${rows.flat().map((v) => `vec4(${v.map(f).join(',')})`).join(', ')});`;
  }).join('\n');
  // A body is looked at only where the sphere around it is nearer than everything before it.
  const calls = kinds.map((k) => `
  for (int i = 0; i < N_${k}; i++) {
    vec4 o = D_${k}[4 * i];
    if (length(p - o.xyz) - o.w < d.x) {
      vec4 a = D_${k}[4 * i + 1], b = D_${k}[4 * i + 2], c = D_${k}[4 * i + 3];
      q = p - a.xyz; q.xz *= rot(-a.w); q.xy *= rot(-c.w);
      vec2 t = k_${k}(q, b.xyz, b.w, c);
      if (t.x < d.x) { d = t; if (mod(t.y, 10.) < .5) d.y += mod(c.y, 100.); LOC = q; SIZ = ${KIT[k].way ? 'vec3(c.z)' : 'b.xyz'}; YAW = -a.w; KNOWN = c.y > 99. ? .22 : 1.; WHO = -1; }
    }
  }`).join('');
  return { parts: `${data}\n${parts}`, calls };
}

/** A place as a scene for engine.js. Works with everything that has at least one usable thing in it. */
export function placeScene(spec) {
  const place = clean(spec), view = VIEWS[place.view], tiny = view.span !== undefined;
  if (!place.things.length) throw new Error('nothing to draw');
  if (tiny) { // from far away people are small figures
    for (const p of place.people) place.things.push({ ...cleanThing({ shape: 'figure', at: p.at, size: 1.7 * p.size }), on: p.on });
    place.people = [];
  }
  place.people = place.people.slice(0, MOST.people);
  for (const p of place.people) { // nobody sits on air
    const seat = place.things.some((t) => ['bench', 'bed', 'crate', 'rock', 'sack'].includes(t.shape) && !t.repeat && Math.hypot(t.at[0] - p.at[0], t.at[2] - p.at[2]) < 0.5 * Math.hypot(t.size[0], t.size[2]) + 0.1);
    if (p.pose === 'sit' && !seat) place.things.push({ ...cleanThing({ shape: 'bench', form: 'stool', at: p.at, size: [0.42, 0.44, 0.38] }), turn: p.turn, on: p.on });
  }

  // From metres to the scale of the picture
  let bodies = spread(place.things);
  const solid = bodies.filter((b) => !b.faint).length ? bodies.filter((b) => !b.faint) : bodies;
  const ground0 = solid.flatMap(corners), wide = Math.max(...[0, 2].map((i) => { const [a, b] = range(ground0, i); return b - a; }), range(ground0, 1)[1] * 1.2);
  const S = tiny ? view.span / Math.max(wide, 0.5) : 1;
  const scaled = (b) => ({ ...b, at: b.at.map((v) => v * S), size: b.size.map((v) => v * S), lift: b.lift * S, ...(b.to ? { to: b.to.map((v) => v * S), thick: b.thick * S } : {}) });
  bodies = bodies.map(scaled);
  if (tiny) for (const b of bodies) if (b.shape === 'figure') { const k = Math.max(1, 0.034 * view.span / b.size[1]); b.size = b.size.map((v) => v * k); }
  const flat = solid.map(scaled).flatMap(corners), [[x0, x1], [z0, z1]] = [range(flat, 0), range(flat, 2)];
  const middle = [(x0 + x1) / 2, (z0 + z1) / 2], reach = [Math.max((x1 - x0) / 2, 1.2), Math.max((z1 - z0) / 2, 1.2)], E = Math.max(...reach);
  const wave = tiny ? E : Math.min(E, 9); // in the street the ground is never higher than a person
  const wavy = ['hills', 'sand', 'snow'].includes(place.ground), bent = place.ground === 'snow' ? 0.5 : 1;
  const hill = (x, z) => 0.09 * wave * (Math.sin(x * 2.6 / wave + 1.3) * Math.sin(z * 2.2 / wave + 0.7) + 0.5 * Math.sin(x * 5.1 / wave + 2) * Math.sin(z * 4.3 / wave + 4));
  const height = (x, z) => (wavy ? bent * hill(x, z) : 0);

  // Everything stands on the ground or on what it names
  const byId = new Map();
  for (const b of bodies) if (typeof b.id === 'string' && !byId.has(b.id)) byId.set(b.id, b);
  const settle = (b, depth = 0) => {
    if (b.settled) return b;
    b.settled = true;
    const under = typeof b.on === 'string' ? byId.get(b.on) : undefined, y = b.at[1];
    if (under && under !== b && depth < 6 && !under.to) {
      settle(under, depth + 1);
      const [x, top, z] = support(under, b.at[0], b.at[2]), dx = x - b.at[0], dz = z - b.at[2];
      const r = 0.36 * Math.max(b.size[0], b.size[2]), lowest = Math.min(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([i, j]) => support(under, x + i, z + j)[1]));
      b.at = [x, Math.max(lowest, top - 0.4 * b.size[1]) + b.lift, z];
      if (b.to) b.to = [b.to[0] + dx, b.to[1] + top, b.to[2] + dz];
    } else {
      const g = height(b.at[0], b.at[2]), sink = place.ground === 'water' ? (KIT[b.shape]?.sink ?? 0) * b.size[1] : wavy ? 0.03 * b.size[1] : 0;
      b.at = [b.at[0], g + y + b.lift - sink, b.at[2]];
      if (b.to) b.to = [b.to[0], b.to[1] + g, b.to[2]];
    }
    return b;
  };
  bodies.forEach((b) => settle(b));
  const people = place.people.map((p) => { const b = settle({ at: [...p.at], size: [0.5, 1.7, 0.5], lift: 0, on: p.on }); return { ...p, at: b.at }; });

  // The camera
  const shownBodies = bodies.filter((b) => !b.faint), folk = people.map((p) => ({ at: p.at, size: [0.8, (p.pose === 'stand' ? 1.75 : 1.35) * p.size, 0.6], turn: 0 }));
  let points = [...(shownBodies.length ? shownBodies : bodies), ...folk].flatMap(corners);
  if (place.view === 'street' && folk.length) { // people stay large, and what is higher or further aside runs out of the picture. What is far behind counts as large as it looks from there
    const [a, b] = range(folk.map((p) => p.at), 0), [back, front] = range(folk.map((p) => p.at), 2), floor = Math.min(...folk.map((p) => p.at[1])), mid = (a + b) / 2;
    points = points.map(([x, y, z]) => { const k = Math.min(1, 17 / Math.max(1, front + 9 - z)); return [mid + (x - mid) * k, floor + (y - floor) * k, Math.max(z, back - 8)]; });
    points = points.map(([x, y, z]) => [Math.min(b + 4.6, Math.max(a - 4.6, x)), Math.min(floor + 6, y), z]);
  }
  let room = null;
  if (place.room) {
    const n = place.room.size, tall = range(points, 1)[1];
    room = { W: number(n[0], 2.4, 16, 0) / 2, H: number(n[1], 2.2, 14, 2.9), B: 0 };
    room.W = Math.max(room.W, Math.max(...range(points, 0).map(Math.abs)) + 0.15, 1.7); room.H = Math.max(room.H, tall + 0.15); room.B = Math.min(range(points, 2)[0] - 0.12, -0.8);
  }
  let pitch = view.pitch * RAD, camera;
  for (let i = 0; i < 4; i++) {
    camera = fit(points, { ...view, pitch, yaw: place.yaw }, tiny ? 6 : 2.3);
    const low = (place.ground === 'none' ? -1e9 : height(camera.cam[0], camera.cam[2])) + (tiny ? 0.5 : 0.7);
    if (camera.cam[1] > low) break;
    pitch += 0.06;
  }
  if (room) room.B = Math.min(room.B, range(points, 2)[0] - 0.12);
  const FINE = 9 * camera.far / (view.fov * 900), far = Math.max(camera.far * 3 + 6, 24);

  // Lamps stand a little in front of their flame, or the flame would be in their way
  const night = ['night', 'stars', 'deep', 'storm'].includes(place.sky), toCam = sub(camera.cam, camera.target).map((v) => v / camera.far);
  const lamps = bodies.filter((b) => KIT[b.shape].lamp && !b.faint).sort((a, b) => b.size[1] - a.size[1]).map((b) => {
    const [, y] = KIT[b.shape].lamp(b.size, b.form), h = b.size[1], off = 0.55 * Math.max(b.size[0], b.size[2]) + 0.05 * S;
    return { at: [b.at[0] + toCam[0] * off, b.at[1] + y * h + (toCam[1] + 0.2) * off, b.at[2] + toCam[2] * off], range: Math.max(1.1 * h, tiny ? 0.8 : 0.55), strong: b.shape === 'fire' ? 1.1 : 0.8 };
  });
  people.forEach((p) => { const s = shineOf(p.look); if (s) lamps.push({ at: [p.at[0] + Math.sin(p.turn) * s[2] + s[0], p.at[1] + s[1], p.at[2] + Math.cos(p.turn) * s[2]], range: 0.6, strong: 0.8 }); });
  const lit = lamps.slice(0, 4), byFire = place.light === 'fire' && lit.length > 0;
  const sunFrom = { left: [-0.62, 0.55, 0.5], right: [0.62, 0.55, 0.5], front: [-0.2, 0.5, 0.85], back: [-0.35, 0.5, -0.75], above: [-0.15, 0.95, 0.3], fire: [-0.5, 0.6, 0.5] }[place.light];
  const L = Math.hypot(...sunFrom), sun = sunFrom.map((v) => v / L);
  const key = room ? (byFire ? 0.95 : 1.6) : byFire ? 0.4 : night ? 0.62 : 0.95;
  const keyAt = room ? [room.W * 0.62 * Math.sign(sun[0] || -1), Math.min(room.H - 0.3, 2.5), Math.min(range(points, 2)[1] + 1.1, camera.cam[2] - 0.1)] : null;
  if (keyAt && place.light === 'back') keyAt[2] = room.B + 0.5;

  for (const b of bodies) {
    const kit = KIT[b.shape], c = Math.cos(b.turn), s = Math.sin(b.turn), tilt = b.tilt;
    const tone = b.tone + (b.faint ? 100 : 0);
    if (b.to) {
      const way = sub(b.to, b.at), long = Math.hypot(...way);
      b.row = [[...b.at.map((v, i) => v + way[i] / 2), long / 2 + b.thick * 3 + 0.1 * long * (b.form === 1)], [...b.at, 0], [...way, b.form], [b.seed, tone, b.thick, 0]];
      continue;
    }
    const h = b.size[1] / 2, x = -Math.sin(tilt) * h, y = Math.cos(tilt) * h;
    b.row = [[b.at[0] + c * x, b.at[1] + y, b.at[2] + s * x, 0.5 * Math.hypot(...b.size) * (kit.reach?.(b.form) ?? 1.16) + 0.02 * S], [...b.at, b.turn], [...b.size, b.form], [b.seed, tone, b.many, tilt]];
  }
  const main = byId.get(place.main) ?? [...(shownBodies.length ? shownBodies : bodies)].sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  if (main.row[3][1] === TONES.dark) main.row[3][1] = TONES.middle; // the largest thing is never a black area
  const kit = kitCode(bodies), [groundHeight, groundInk] = GROUND[place.ground] ?? [], sky = SKY[place.sky];
  const outsideSky = room && place.sky === 'empty' ? ['1.', '0.', 0.3] : sky;

  // What the eraser takes when somebody or something is lost
  const seen = corners(main).map(camera.project), [a0, a1] = range(seen, 0), [b0, b1] = range(seen, 1), uv = (u, v) => [u * 9 / 16 + 0.5, v + 0.5].map((x) => Math.min(0.95, Math.max(0.05, x)));
  const looks = people.map((p) => p.look);

  return {
    cam: camera.cam, target: camera.target, fov: view.fov, far, steps: 260, gain: tiny ? 0.95 : 1, snow: place.ground === 'snow' ? 0.45 : 0, skyCert: outsideSky[2],
    main: [...uv((a0 + a1) / 2, (b0 + b1) / 2), Math.min(0.4, Math.max(0.06, (a1 - a0) * 9 / 32)), Math.min(0.4, Math.max(0.08, (b1 - b0) / 2))],
    lightUv: lit.length ? uv(...camera.project(lit[0].at)) : [place.light === 'right' ? 0.72 : 0.28, 0.75],
    people: people.map((p) => personOf(p.look, {
      at: p.at, turn: p.turn, size: p.size, pose: p.pose, head: { nod: p.nod, turn: 0 }, face: { look: [0, 0] },
      ...(p.look.holds && p.look.holds !== 'none' ? {} : p.pose === 'stand' ? ARMS[p.does] : p.pose === 'sit' ? { left: [[-0.26, 0.74, 0.18], [-0.12, 0.62, 0.4], 'open'], right: [[0.26, 0.74, 0.18], [0.12, 0.62, 0.4], 'open'] } : { left: [[-0.26, 0.68, 0.16], [-0.08, 0.6, 0.36], 'open'], right: [[0.26, 0.68, 0.16], [0.08, 0.6, 0.36], 'open'] }),
    })),
    cert: `float CERT(vec3 p, float m) { // the ground is only there around what stands on it
  float v = gl_FragCoord.y / R.y, c = SEEN;
  if (SEEN < .1) c = .95 * (1. - smoothstep(${tiny ? '1.02, 1.75' : '1.05, 2.1'}, AWAY(p))) * ${tiny ? 'smoothstep(.0, .3, v)' : 'mix(.35, 1., smoothstep(.0, .25, v))'};
  ${night && !room ? `if (SEEN < .1) c = max(c, ${f(sky[2])} * smoothstep(.22, .5, v));` : ''}
  ${room ? `if (SEEN > 1.5) c = mix(.95, .16, smoothstep(.35, 1., max(abs(p.x) / ${f(room.W)}, max(p.y - 1.5, 0.) / ${f(Math.max(room.H - 1.2, 1))}))) * (p.z < ${f(room.B + 0.3)} ? 1. : .5);` : ''}
  return min(c, 1.) * (1. - .55 * HAZE);
}`,
    glsl: `
const float M = ${f(S)}, FINE = ${f(FINE)};
const vec2 MOON = vec2(.5, .25);
${COMMON}${SURFACES}${STARS}
float AWAY(vec3 p) { return length((p.xz - vec2(${f(middle[0])}, ${f(middle[1])})) / vec2(${f(reach[0] + 0.12 * E)}, ${f(reach[1] + 0.3 * E)})); }
float HILLS(vec2 q) { return ${f(0.09 * wave)} * (sin(q.x * ${f(2.6 / wave)} + 1.3) * sin(q.y * ${f(2.2 / wave)} + .7) + .5 * sin(q.x * ${f(5.1 / wave)} + 2.) * sin(q.y * ${f(4.3 / wave)} + 4.)); }
${kit.parts}
vec2 folk(vec3 p) {
  vec2 d = vec2(1e3, 1.); vec3 q;
  ${people.length ? 'for (int i = 0; i < NP; i++) { vec2 t = onePerson(i, p); if (t.x < d.x) { d = t; WHO = i; } }' : ''}
  ${looks.map(extrasOf).join('\n')}
  LOC = p; SIZ = vec3(1.7); YAW = 0.; KNOWN = 1.;
  return d;
}
vec2 map(vec3 p) {
  vec2 d = folk(p); vec3 q;
  ${groundHeight === undefined ? '' : `float g = (p.y - ${groundHeight.replace('HILL', 'HILLS(p.xz)')}) * ${wavy ? '.8' : '1.'}; if (g < d.x) { d = vec2(g, 5.); KNOWN = 0.; WHO = -1; }`}
  ${room ? walls(place.room).replaceAll('WX', f(room.W * 0.42)).replace(/\bW\b/g, f(room.W)).replace(/\bB\b/g, `(${f(room.B)})`).replace(/\bH\b/g, f(room.H)) : ''}
  ${kit.calls}
  return d;
}
const vec3 LAMPS[${Math.max(lit.length, 1)}] = vec3[${Math.max(lit.length, 1)}](${(lit.length ? lit : [{ at: [0, 0, 0] }]).map((l) => v3(l.at)).join(', ')});
const vec2 POWER[${Math.max(lit.length, 1)}] = vec2[${Math.max(lit.length, 1)}](${(lit.length ? lit : [{ range: 1, strong: 0 }]).map((l) => `vec2(${f(l.range)}, ${f(l.strong)})`).join(', ')});
vec2 light(vec3 p, vec3 n, vec3 rd, float m) {
  map(p);
  float tone = mod(m, 10.), red = 0.; int who = WHO; SEEN = KNOWN; HAZE = ${looks.map((l, i) => (isGhost(l) ? `who == ${i} ? 1. : ` : '')).join('')}0.;
  if (tone > 3.5 && tone < 4.5) { INK = drawn(m, p, n); return vec2(1.); }
  if (m < 9.5 && who >= 0) peopleLines(p, m);
  ${looks.map(skinOf).join('\n')}
  if (SEEN < .1) INK = max(INK, ${groundInk ?? '0.'});
  INK = max(INK, drawn(m, p, n));
  if (tone > 8.5) red = .95;
  ${night && !room ? 'if (SEEN < .1) INK *= 1. - smoothstep(.8, 1.6, AWAY(p));' : ''}
  float a = who >= 0 ? ${room || night ? '.32' : place.light === 'back' ? '.25' : '.12'} * max(dot(n, normalize(vec3(${f(-0.5 * Math.sign(-sun[0] || 1))}, .5, .8))), 0.) : 0.; // nobody is only a dark shape
  ${keyAt ? `a += ${f(key)} * lamp(p, n, ${v3(keyAt)}, ${f(1.5 + 0.35 * room.W * room.W)}, 12.);` : `a += ${f(key)} * sun(p, n, ${v3(sun)}, 9.);`}
  ${lit.length ? `for (int i = 0; i < ${lit.length}; i++) { vec3 l = LAMPS[i] - p; float D = length(l), r = D / POWER[i].x; if (r < 7.) a += max(dot(n, l / D) * .82 + .18, 0.) * shadow(p + n * .008, LAMPS[i], 10.) * POWER[i].y * 1.35 / (.35 + r * r); }` : ''}
  a += ${room ? (byFire ? '.26' : '.32') : night ? (tiny ? '.17' : '.27') : '.2'} * ao(p, n) * (.65 + .35 * n.y);
  float albedo = tone < 1.5 ? 1. : tone < 2.5 ? ${looks.length ? looks.map((l, i) => (shadeOf(l) === 1 ? '' : `who == ${i} ? ${f(1.1 * shadeOf(l))} : `)).join('') : ''}1.1 : tone < 3.5 ? .7 : tone < 5.5 ? 1.05 : tone < 6.5 ? .3 : tone < 7.5 ? .36 : .56;
  ${night && !room ? 'if (SEEN < .1) a *= mix(1., .3, smoothstep(.8, 2., AWAY(p)));' : ''}
  if (abs(m - 151.) < .5) a = max(a, .7); // eyes are never lost in the dark
  return vec2(pow(clamp(a * albedo, 0., 1.), .68), red);
}
vec4 sky(vec3 rd, vec2 uv) { return vec4(clamp(${outsideSky[0]}, 0., 1.), ${outsideSky[1]}, 0., 0.); }`,
  };
}

/** A person close to the viewer, in the frame of the other portraits. */
export function portraitScene(raw) {
  const look = cleanLook(raw), side = look.turn === 'left' && !oneHanded(look) ? -1 : 1, // what the right hand holds must not cross the face
     shine = shineOf(look);
  const lampAt = shine ? [shine[0] + side * 0.05 + 0.02, shine[1] + 0.05, shine[2] + 0.12] : [side * -0.75, 1.75, 1.15];
  const code = extrasOf(look, 0), tall = tallOf(look);
  return assembled({
    cam: [0, 1.47 + tall * 0.62, 1.72 + tall * 1.3], target: [0, 1.42 + tall * 0.62, 0], fov: 2.3, far: 6, gain: 1.12, lightUv: shine ? [0.6, 0.4] : [0.35, 0.6], main: [0.5, 0.66, 0.13, 0.24],
    cert: 'float CERT(vec3 p, float m) { return smoothstep(.98, 1.2, p.y + .05 * vn(p.xy * 9.))' + (isGhost(look) ? ' * (.3 + .45 * smoothstep(1.25, 1.6, p.y) * vn(p.xy * 13.))' : '') + '; }',
    people: [personOf(look, { turn: side * 0.24, head: { turn: side * (isBeast(look) ? 0.2 : -0.06), nod: 0.03, tilt: side * -0.03 }, face: { look: [side * -0.2, 0] } })],
    parts: `const float M = 1., FINE = .009;\n${COMMON}${SURFACES}`,
    things: `WHO = 0; LOC = p; SIZ = vec3(.4); YAW = 0.;\n${code}`,
    lines: `WHO = 0; float eye = step(abs(m - 151.), .5); ${skinOf(look, 0)}
  vec3 h = inPerson(0, p) - vec3(0., 1.24, .37); if (m > 9.5) { LOC = h; SIZ = vec3(.2, .16, .2); INK = max(INK, drawn(m, p, n)); }
  float tone = mod(m, 10.); if (tone > 3.5 && tone < 4.5) return vec2(1.); if (tone > 8.5) red = .95; if (m > 9.5) m = tone;`,
    light: `.7 * eye + (m > 1.5 && m < 2.5 ? ${f(shadeOf(look))} : 1.) * (lamp(p, n, ${v3(lampAt)}, ${shine ? '.5' : '.95'}, 14.) ${shine ? `+ .45 * lamp(p, n, ${v3([side * -0.75, 1.75, 1.15])}, .95, 14.)` : ''} + .09 * ao(p, n) * (.6 + .4 * n.y) + .07 * max(n.x, 0.) * (1. - max(n.z, 0.)))`,
  });
}

export { KINDS, KIT, LOOK };
