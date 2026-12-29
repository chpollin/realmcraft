// Heads that are not human. Each is a handful of measures for the same few parts: skull, muzzle, nose or
// beak, ears, eyes, and what covers it. The body, the clothes and what somebody holds stay those of a person.
//
// In GLSL e is the head with the eyes of a human at the origin, m the same mirrored. Material 152 is the skin
// of such a head and 151 its eyes: tones 2 and 1 with a surface nobody draws lines on but this file.
const f = (v) => { const s = Number(v).toFixed(5); return s === '-0.00000' ? '0.00000' : s; };
const v3 = (v) => `vec3(${v.map(f).join(', ')})`;

// skull: half width, height, depth, then how high and how far forward its middle is. muzzle: height and radius at
// the face, then how far forward, how high and how thick its end is, and how wide for its height. eye: aside, up,
// radius, how far to the side it looks, pupil. hat: how much larger than on a human, and how much higher.
const HEADS = {
  bear: { skull: [0.132, 0.12, 0.125, 0.035, -0.01], muzzle: [-0.035, 0.06, 0.15, -0.045, 0.044, 1.1], nose: [0.027, 0.019], ears: ['round', 0.098, 0.128, 0.043], eye: [0.048, 0.034, 0.0135, 0.25, 'bead'], neck: 0.095, cover: 'fur', hat: [1.3, 0.02] },
  wolf: { skull: [0.108, 0.103, 0.112, 0.03, -0.01], muzzle: [-0.025, 0.053, 0.19, -0.048, 0.029, 1], nose: [0.02, 0.016], ears: ['pointed', 0.064, 0.112, 0.105, 0.043, 0.2], eye: [0.043, 0.026, 0.015, 0.3, 'round'], neck: 0.085, cover: 'fur', hat: [1.16, 0.015], ruff: 0.11 },
  dog: { skull: [0.1, 0.1, 0.108, 0.035, -0.01], muzzle: [-0.03, 0.052, 0.165, -0.05, 0.038, 1.08], nose: [0.024, 0.018], ears: ['hanging', 0.092, 0.085, 0.13, 0.045], eye: [0.041, 0.028, 0.0165, 0.25, 'round'], neck: 0.078, cover: 'fur', hat: [1.12, 0.015] },
  fox: { skull: [0.104, 0.092, 0.1, 0.025, -0.01], muzzle: [-0.022, 0.045, 0.19, -0.042, 0.016, 1], nose: [0.015, 0.012], ears: ['pointed', 0.062, 0.095, 0.125, 0.048, 0.24], eye: [0.043, 0.02, 0.0145, 0.35, 'slit'], neck: 0.07, cover: 'fur', hat: [1.1, 0.01], ruff: 0.1 },
  cat: { skull: [0.116, 0.1, 0.1, 0.02, -0.01], muzzle: [-0.03, 0.044, 0.088, -0.036, 0.034, 1.35], nose: [0.013, 0.009], ears: ['pointed', 0.068, 0.092, 0.098, 0.05, 0.3], eye: [0.045, 0.02, 0.0215, 0.2, 'slit'], neck: 0.07, cover: 'fur', hat: [1.12, 0.0], whiskers: true },
  mouse: { skull: [0.098, 0.094, 0.1, 0.025, -0.01], muzzle: [-0.022, 0.048, 0.165, -0.046, 0.014, 1], nose: [0.013, 0.011], ears: ['round', 0.098, 0.115, 0.066], eye: [0.05, 0.026, 0.0165, 0.55, 'bead'], neck: 0.066, cover: 'fur', hat: [1.02, 0.01], whiskers: true },
  goat: { skull: [0.08, 0.096, 0.1, 0.035, -0.015], muzzle: [-0.005, 0.057, 0.165, -0.1, 0.036, 0.95], nose: [0.02, 0.011], ears: ['side', 0.075, 0.055, 0.115, 0.03, 0.35], eye: [0.057, 0.034, 0.0165, 0.8, 'bar'], neck: 0.068, cover: 'fur', hat: [1.0, 0.01], horns: 'back', tuft: true },
  sheep: { skull: [0.086, 0.09, 0.095, 0.03, -0.01], muzzle: [-0.008, 0.058, 0.15, -0.085, 0.041, 0.95], nose: [0.019, 0.01], ears: ['side', 0.085, 0.04, 0.105, 0.028, 0.55], eye: [0.058, 0.026, 0.0155, 0.8, 'bar'], neck: 0.075, cover: 'bare', hat: [1.2, 0.02], wool: true },
  deer: { skull: [0.08, 0.094, 0.1, 0.035, -0.015], muzzle: [-0.008, 0.052, 0.185, -0.082, 0.027, 1], nose: [0.021, 0.016], ears: ['side', 0.068, 0.085, 0.15, 0.04, -0.45], eye: [0.058, 0.032, 0.0185, 0.7, 'bead'], neck: 0.063, cover: 'fur', hat: [1.0, 0.01] },
  cow: { skull: [0.1, 0.1, 0.105, 0.035, -0.015], muzzle: [-0.01, 0.066, 0.17, -0.1, 0.05, 1.12], nose: [0.042, 0.022], ears: ['side', 0.1, 0.05, 0.13, 0.036, 0.25], eye: [0.068, 0.036, 0.0175, 0.75, 'bead'], neck: 0.095, cover: 'fur', hat: [1.15, 0.01], horns: 'aside' },
  horse: { skull: [0.082, 0.098, 0.105, 0.035, -0.015], muzzle: [0.0, 0.066, 0.185, -0.12, 0.05, 0.9], nose: null, ears: ['pointed', 0.044, 0.122, 0.082, 0.024, 0.12], eye: [0.062, 0.042, 0.0175, 0.8, 'bead'], neck: 0.09, cover: 'fur', hat: [1.05, 0.01], mane: true },
  pig: { skull: [0.114, 0.108, 0.11, 0.02, -0.01], muzzle: [-0.03, 0.056, 0.15, -0.038, 0.041, 1.05], nose: 'snout', ears: ['pointed', 0.076, 0.092, 0.094, 0.05, 0.5], eye: [0.051, 0.03, 0.0115, 0.3, 'round'], neck: 0.1, cover: 'bare', hat: [1.18, 0.01] },
  bird: { skull: [0.092, 0.094, 0.1, 0.02, -0.01], muzzle: [-0.012, 0.03, 0.225, -0.035, 0.006, 0.85], nose: 'beak', ears: null, eye: [0.058, 0.03, 0.0165, 0.75, 'bead'], neck: 0.066, cover: 'feathers', hat: [1.02, 0.03] },
  raptor: { skull: [0.092, 0.09, 0.105, 0.02, -0.01], muzzle: [0.0, 0.034, 0.135, -0.012, 0.022, 0.8], nose: 'hook', ears: null, eye: [0.05, 0.026, 0.018, 0.5, 'round'], neck: 0.075, cover: 'feathers', hat: [1.02, 0.0] },
  owl: { skull: [0.128, 0.118, 0.105, 0.02, -0.015], muzzle: [-0.018, 0.02, 0.105, -0.03, 0.011, 0.8], nose: 'hook', ears: ['pointed', 0.082, 0.105, 0.07, 0.024, 0.55], eye: [0.048, 0.022, 0.032, 0.15, 'round'], neck: 0.1, cover: 'feathers', hat: [1.25, 0.0], discs: true },
  frog: { skull: [0.128, 0.076, 0.105, -0.02, 0.0], muzzle: [-0.045, 0.058, 0.085, -0.05, 0.05, 1.6], nose: null, ears: null, eye: [0.066, 0.05, 0.034, 0.35, 'bar'], neck: 0.085, cover: 'spots', hat: [1.1, 0.0], gape: 1.9 },
  lizard: { skull: [0.09, 0.08, 0.108, 0.02, -0.02], muzzle: [-0.015, 0.055, 0.19, -0.04, 0.032, 1.25], nose: null, ears: null, eye: [0.06, 0.044, 0.0195, 0.6, 'slit'], neck: 0.078, cover: 'scales', hat: [1.0, 0.0], ridge: true, gape: 1.3 },
  fish: { skull: [0.078, 0.118, 0.115, 0.0, 0.0], muzzle: [-0.025, 0.05, 0.12, -0.03, 0.032, 1], nose: null, ears: null, eye: [0.056, 0.03, 0.026, 0.7, 'round'], neck: 0.085, cover: 'scales', hat: [1.05, 0.02], lips: true, sail: true },
  insect: { skull: [0.082, 0.1, 0.085, 0.01, -0.01], muzzle: [-0.05, 0.036, 0.06, -0.085, 0.022, 1.1], nose: null, ears: null, eye: [0.064, 0.035, 0.05, 0.6, 'facets'], neck: 0.045, cover: 'bare', hat: [1.0, 0.0], jaws: true },
};
// Heads that are built rather than grown.
const BUILT = {
  robot: { hat: [1.15, 0.02], shade: 0.9, body: `
    float s = box(e - vec3(0, .025, -.01), vec3(.1, .112, .098), .03);
    s = max(s, -box(e - vec3(0, .02, .1), vec3(.078, .026, .02), .01));
    d = U(d, vec2(s, 152.)); d = U(d, vec2(box(e - vec3(0, -.095, .005), vec3(.074, .03, .084), .014), 152.));
    d = U(d, vec2(box(e - vec3(0, .02, .078), vec3(.082, .028, .004), .002), 156.));
    d = U(d, vec2(cyl((m - vec3(.036, .02, .084)).xzy, .0165, .01), 9.));
    d = U(d, vec2(cyl((m - vec3(.108, .02, -.01)).yxz, .032, .014) - .003, 156.)); d = U(d, vec2(cap(m, vec3(.112, .03, -.01), vec3(.118, .19, -.02), .004, .003), 156.));
    float c = length(e.xz + vec2(0, .02)); d = U(d, vec2(max(c - .052 - .006 * sin(e.y * 260.), abs(e.y + .19) - .09) * .7, 156.));`,
    lines: 'INK = max(INK, .7 * max(max(ln(abs(e.x) - .012 * floor(abs(e.x) / .012) - .006, .0018) * step(abs(e.y + .098), .015) * step(abs(e.x), .05) * step(.05, e.z), ln(e.y - .085, .0016)), max(ln(length(vec2(abs(e.x) - .082, e.y - .115)) - .005, .0014), ln(e.x, .0012) * step(.085, e.y))));' },
  puppet: { hat: [1.12, 0.01], shade: 1, body: `
    float s = ell(e - vec3(0, .015, -.005), vec3(.09, .128, .1)); s = smin(s, cap(e, vec3(0, .02, .08), vec3(0, -.022, .1), .007, .012), .02);
    s = max(s, -ell(m - vec3(.034, .012, .105), vec3(.017, .013, .04)));
    d = U(d, vec2(s, 152.)); d = U(d, vec2(ell(e - vec3(0, .015, -.01), vec3(.078, .11, .088)), 156.)); d = U(d, vec2(cap(e, vec3(0, -.05, -.02), vec3(0, -.3, -.05), .042, .046), 152.));`,
    lines: 'float x = abs(e.x); INK = max(INK, .75 * max(ln(x - .026, .0014) * step(e.y, -.045) * step(0., e.z), ln(e.y + .053 + 3. * x * x, .0018) * step(x, .026) * step(0., e.z)));' },
  skull: { hat: [1.1, 0.02], shade: 1, body: 'd = U(d, vec2(skull(e / 1.12) * 1.12, 152.)); d = U(d, vec2(ell(e - vec3(0, .0, .02), vec3(.055, .045, .06)), 156.)); d = U(d, vec2(cap(e, vec3(0, -.03, -.04), vec3(0, -.3, -.06), .026, .03) + .005 * sin(e.y * 190.), 152.));', lines: '' },
};
export const HEAD = ['human', ...Object.keys(HEADS), ...Object.keys(BUILT)];
export const EARS = ['none', 'round', 'pointed', 'side', 'hanging', 'long'];
const LENGTH = { short: 0.55, normal: 1, long: 1.45 };
const SHADE = { light: 1, tan: 0.78, brown: 0.56, dark: 0.42 };

export const isBeast = (look) => HEAD.indexOf(look.head) > 0;
export const beastShade = (look) => (BUILT[look.head]?.shade ?? 1) * SHADE[look.skin ?? 'tan'];
/** How much larger a hat is on this head, and how much higher it sits. */
export const crownOf = (look) => (HEADS[look.head] ?? BUILT[look.head]).hat;
export const beastTall = (look) => {
  const head = HEADS[look.head]; if (!head) return 0.03;
  const kind = look.ears ?? head.ears?.[0];
  return Math.max(0, { pointed: 0.09, long: 0.2, round: 0.04, side: 0.02 }[kind] ?? 0, head.horns === 'back' ? 0.13 : 0, head.skull[1] + head.skull[3] - 0.12);
};

// The same shapes as in shapes.js, to find where an eye touches the head.
const mix = (a, b, t) => a + (b - a) * t, clamp = (x) => Math.min(1, Math.max(0, x));
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); };
const ell = (p, r) => { const a = Math.hypot(...p.map((v, i) => v / r[i])), b = Math.hypot(...p.map((v, i) => v / (r[i] * r[i]))); return a * (a - 1) / Math.max(b, 1e-6); };
function surfaceAt(x, y, { skull: [rx, ry, rz, cy, cz], muzzle: [y0, r0, z1, y1, r1, wide] }) {
  for (let z = 0.25; z > -0.05; z -= 0.002) {
    const p = [x / wide, y - y0, z - 0.03], way = [0, y1 - y0, z1 - 0.03], t = clamp((p[1] * way[1] + p[2] * way[2]) / (way[1] ** 2 + way[2] ** 2));
    const muzzle = Math.hypot(p[0], p[1] - way[1] * t, p[2] - way[2] * t) - mix(r0, r1, t);
    if (smin(ell([x, y - cy, z - cz], [rx, ry, rz]), muzzle, 0.035) < 0) return z;
  }
  return 0.06;
}

/** The measures of a head after the words of the look have changed them. */
function shaped(look) {
  const head = HEADS[look.head], muzzle = [...head.muzzle], k = LENGTH[look.muzzle ?? 'normal'];
  const start = head.skull[2] * 0.8;
  muzzle[2] = Math.max(start, start + (muzzle[2] - start) * k);
  const ears = look.ears && look.ears !== head.ears?.[0] ? { none: null, round: ['round', head.skull[0] * 0.8, head.skull[1] + 0.012, 0.045], pointed: ['pointed', head.skull[0] * 0.58, head.skull[1] - 0.005, 0.1, 0.042, 0.2], side: ['side', head.skull[0] * 0.92, 0.055, 0.12, 0.032, 0.1], hanging: ['hanging', head.skull[0] * 0.95, 0.08, 0.14, 0.045], long: ['long', head.skull[0] * 0.42, head.skull[1] + 0.012] }[look.ears] : head.ears;
  const [x, y, r, aside] = head.eye;
  return { ...head, muzzle, ears, eyeAt: [x, y, surfaceAt(x, y, { ...head, muzzle }) - r * (r > 0.03 ? 0.55 : 0.35)], look: [aside, 0.05, 1] };
}

const EAR = {
  round: (x, y, r) => `vec3 a = m - ${v3([x, y, -0.015])}; a.xz *= rot(.35); float w = ell(a, ${v3([r, r, 0.42 * r])}); c = smin(c, max(w, -ell(a - ${v3([0, 0.05 * r, 0.42 * r])}, ${v3([0.66 * r, 0.66 * r, 0.36 * r])})), .008);`,
  pointed: (x, y, h, w, tilt) => `vec3 a = m - ${v3([x, y - 0.012, -0.012])}; a.xy *= rot(${f(tilt)}); float w = ${f(w)} * clamp(1. - a.y / ${f(h)}, 0., 1.) * (1. + .5 * max(a.y, 0.) / ${f(h)}), g = max(length(a.xz * vec2(1., 1.7)) - w, max(-a.y - .02, a.y - ${f(h * 0.93)})) * .65; c = smin(c, max(g, -max(length((a.xz - vec2(0, .018)) * vec2(1., 1.1)) - w * .72, -a.y)), .006);`,
  side: (x, y, long, w, drop) => `vec3 a = m - ${v3([x, y, -0.03])}; a.xy *= rot(${f(drop)}); a.y += 1.2 * a.x * a.x; float g = ell(a - ${v3([long * 0.48, 0, 0])}, ${v3([long * 0.56, w, 0.015])}); c = smin(c, max(g, -ell(a - ${v3([long * 0.52, 0, 0.014])}, ${v3([long * 0.42, w * 0.62, 0.011])})) * .8, .006);`,
  hanging: (x, y, long, w) => `vec3 a = m - ${v3([x, y, -0.01])}; a.xy *= rot(-.22); c = smin(c, ell(a + ${v3([0, long * 0.42, 0])}, ${v3([0.017, long * 0.58, w])}) * .8, .008);`,
  long: (x, y) => `vec3 a = m - ${v3([x, y, -0.02])}; a.xy *= rot(.16); a.z += .5 * a.y * a.y; float g = ell(a - vec3(0, .1, 0), vec3(.027, .125, .014)); c = smin(c, max(g, -ell(a - vec3(0, .104, .013), vec3(.015, .098, .01))) * .8, .008);`,
};

/** GLSL that puts such a head into d, which holds nothing else yet. `mood` are the lids and brows of people. */
export function beastOf(look, mood, old) {
  if (BUILT[look.head]) return `vec3 m = vec3(abs(e.x), e.yz); ${BUILT[look.head].body}`;
  const h = shaped(look), [rx, ry, rz, cy, cz] = h.skull, [y0, r0, z1, y1, r1, wide] = h.muzzle, [, , r] = h.eye;
  const beak = h.nose === 'beak' || h.nose === 'hook', at = v3(h.eyeAt), tip = v3([0, y1, z1]);
  const snout = `cap(e * ${v3([1 / wide, 1, 1])}, ${v3([0, y0, 0.03])}, ${tip}, ${f(r0)}, ${f(r1)}) * ${f(Math.min(1, wide))}`;
  const lid = r * (1.15 * (mood.lids - 0.2 * old) - 0.3), slope = -0.9 * mood.brow;
  return [`vec3 m = vec3(abs(e.x), e.yz); float c = ell(e - ${v3([0, cy, cz])}, ${v3([rx, ry, rz])});`,
    `c = smin(c, cap(e, ${v3([0, -0.03, -0.035])}, vec3(0, -.33, -.06), ${f(h.neck)}, ${f(h.neck * 1.2)}), .05);`,
    beak ? '' : `c = smin(c, ${snout}, .035);`,
    h.ruff ? `c = smin(c, ell(m - ${v3([0.065, -0.05, -0.01])}, ${v3([h.ruff * 0.55, 0.07, 0.05])}) + .006 * sin(e.y * 170. + m.x * 60.), .03);` : '',
    h.lips ? `c = smax(c, -ell(e - ${v3([0, y1 - 0.002, z1 + 0.032])}, vec3(.022, .014, .03)), .008);` : '',
    h.gape || h.whiskers ? `c = smin(c, ell(m - ${v3([0.022 * wide, y1 - 0.008, z1 + r1 * 0.35])}, ${v3([r1 * 0.62, r1 * 0.5, r1 * 0.6])}), .015);` : '',
    h.ears ? `{ ${EAR[h.ears[0]](...h.ears.slice(1))} }` : '',
    h.ridge ? 'for (int i = 0; i < 6; i++) { float t = float(i) * .42; c = smin(c, cap(e, vec3(0, .02 + .078 * cos(t), .03 - .1 * sin(t)), vec3(0, .02 + .115 * cos(t), .02 - .14 * sin(t)), .012, .002), .008); }' : '',
    h.sail ? 'c = smin(c, max(abs(e.x) - .007, max(length((e.yz - vec2(.04, -.05)) * vec2(.85, 1.)) - .115, .0 - e.y)) * .6, .012);' : '',
    `d = U(d, vec2(c * .85, 152.));`,
    h.wool ? `d = U(d, vec2((ell(e - vec3(0, .065, -.035), vec3(.118, .095, .115)) + .011 * sin(e.x * 105.) * sin(e.y * 100. + 1.) * sin(e.z * 100.)) * .65, 1.)); d = U(d, vec2((cap(e, vec3(0, -.1, -.07), vec3(0, -.3, -.06), .092, .1) + .011 * sin(e.x * 105.) * sin(e.y * 100.) * sin(e.z * 100.)) * .65, 1.));` : '',
    h.mane ? 'd = U(d, vec2((smin(ell(e - vec3(0, .02, -.115), vec3(.03, .15, .05)), ell(e - vec3(.01, .098, .058), vec3(.036, .068, .056)), .03) + .004 * sin(e.y * 120. + e.x * 200.)) * .7, 7.)); d = U(d, vec2((ell(m - vec3(.062, -.13, -.075), vec3(.04, .17, .055)) + .004 * sin(e.z * 190. + e.y * 40.)) * .7, 7.));' : '',
    h.tuft ? `d = U(d, vec2((ell(e - ${v3([0, y1 - 0.065, z1 - 0.02])}, vec3(.016, .05, .016)) + .002 * sin(e.x * 300. + e.y * 60.)) * .7, 152.));` : '',
    h.horns === 'back' && !['ramhorns', 'antlers', 'horns'].some((t) => look.traits.includes(t)) ? 'd = U(d, vec2((smin(cap(m, vec3(.034, .11, .025), vec3(.056, .195, -.01), .019, .014), cap(m, vec3(.056, .195, -.01), vec3(.082, .25, -.085), .014, .004), .02) + .0014 * sin(m.y * 330. - m.z * 200.)) * .8, 3.));' : '',
    h.horns === 'aside' && !['ramhorns', 'antlers', 'horns'].some((t) => look.traits.includes(t)) ? 'd = U(d, vec2(smin(cap(m, vec3(.07, .115, -.01), vec3(.145, .135, 0.), .019, .015), cap(m, vec3(.145, .135, 0.), vec3(.17, .205, .02), .015, .003), .02), 1.));' : '',
    h.nose === 'beak' ? `d = U(d, vec2(smin(${snout}, ell(e - ${v3([0, y0 + 0.002, 0.075])}, vec3(.026, .026, .03)), .02) * .8, 53.));` : '',
    h.nose === 'hook' ? `float b = smin(${snout}, cap(e, ${tip}, ${v3([0, y1 - r1 * 1.9, z1 + r1 * 0.55])}, ${f(r1 * 0.8)}, .003), .012); d = U(d, vec2(b * .8, 3.));` : '',
    h.nose === 'snout' ? `float b = cyl((e - ${v3([0, y1, z1 + r1 * 0.8])}).xzy * vec3(.88, 1., 1.), ${f(r1 * 1.02)}, .012) - .006; b = max(b, -ell(m - ${v3([0.015, y1, z1 + r1 * 0.8 + 0.018])}, vec3(.007, .012, .014))); d = U(d, vec2(b, 152.));` : '',
    Array.isArray(h.nose) ? `d = U(d, vec2(smin(ell(e - ${v3([0, y1 + r1 * 0.5, z1 + r1 * 0.66])}, ${v3([h.nose[0], h.nose[1], h.nose[1]])}), length(m - ${v3([h.nose[0] * 0.55, y1 + r1 * 0.42, z1 + r1 * 0.66])}) - ${f(h.nose[1] * 0.75)}, .008), 156.));` : '',
    h.whiskers ? `for (int i = 0; i < 3; i++) { float k = float(i) - 1.; d = U(d, vec2(cap(m, ${v3([r1 * 0.9, y1 - 0.004, z1 + r1 * 0.3])} + vec3(0, .008 * k, 0), vec3(.165, ${f(y1)} + .035 * k - .01, .055), .0013, .0008), 6.)); }` : '',
    h.jaws ? 'd = U(d, vec2(cap(m, vec3(.03, -.08, .055), vec3(.012, -.13, .1), .013, .004), 156.)); d = U(d, vec2(min(cap(m, vec3(.02, .1, .05), vec3(.06, .19, .1), .005, .004), cap(m, vec3(.06, .19, .1), vec3(.11, .17, .17), .004, .003)), 156.));' : '',
    `vec3 o = m - ${at}; d = U(d, vec2(length(o) - ${f(r)}, 151.));`,
    h.eye[4] === 'facets' ? '' : `d.x = min(d.x, 1e3); float y = o.y - ${f(slope)} * o.x + ${f(0.5 / r)} * o.x * o.x, l = length(o) - ${f(r * 1.13)}; d = U(d, vec2(max(l, min(${f(lid)} - y, o.y - ${f(0.4 / r)} * o.x * o.x + ${f(r * 0.78)})) * .8, 152.));`,
  ].join('\n    ');
}

const COVER = {
  fur: '.5 * smoothstep(.6, .82, vn(vec2(atan(e.x, e.z + .06) * 34. + e.y * 26. * sign(e.x), length(e.yz + vec2(.02, 0.)) * 60.))) * smoothstep(.55, .3, vn(e.xy * 24. + 3.))',
  feathers: '.5 * (1. - smoothstep(.0, .0016, abs(length(vec2(mod(atan(e.x, e.z + .02) + .13 * mod(floor((e.y - .3) / .02), 2.), .26) - .13, 0.) * .085 + vec2(0, mod(e.y - .3, .02))) - .0125))) * step(mod(e.y - .3, .02), .0125)',
  scales: '.55 * ln(length(vec2(mod(atan(e.x, e.z + .02) * .1 + .0075 * mod(floor((e.y - .3) / .012), 2.), .015) - .0075, mod(e.y - .3, .012))) - .0085, .0007)',
  spots: '.45 * smoothstep(.62, .68, vn(e.xz * 42. + e.y * 9.)) * step(-.01, e.y)',
  bare: '0.',
};
const PUPIL = {
  round: 'max(.45 * step(s, .8), smoothstep(.46, .4, s))', slit: 'max(.35 * step(s, .9), smoothstep(1., .85, length(vec2(a / .2, b / .72))))',
  bar: 'max(.3 * step(s, .9), smoothstep(1., .85, length(vec2(a / .68, b / .26))))', bead: '.94',
  facets: '.35 + .55 * smoothstep(.3, .05, min(abs(fract(a * 7. + 3.5 * b) - .5), abs(fract(7. * b) - .5)))',
};

/** GLSL for the lines on such a head and for its pupils. e, M, INK and red exist. */
export function beastLines(look, mood) {
  const built = BUILT[look.head];
  if (built) return `if (M > 151.5 && M < 152.5) { ${built.lines} }`;
  const h = shaped(look), [y0, r0, z1, y1, r1, wide] = h.muzzle, [, , r, , pupil] = h.eye, beak = h.nose === 'beak' || h.nose === 'hook';
  const drop = 0.4 * (h.gape ?? 1) ** 0.3, from = h.gape ? 0.02 : 0.075;
  const mouth = beak ? '' : `float t = clamp((e.z - .03) / ${f(z1 - 0.03)}, 0., 1.4), low = mix(${f(y0)}, ${f(y1)}, t) - ${f(drop)} * mix(${f(r0)}, ${f(r1)}, min(t, 1.)) + ${f(0.03 * mood.mouth + (h.gape ? 0.006 : 0))} * smoothstep(${f(from + 0.05)}, ${f(from)}, e.z);
    INK = max(INK, .95 * ln(e.y - low, .0021) * step(${f(h.mane ? 0.11 : from)}, e.z)); ${h.nose && h.nose !== 'snout' ? `INK = max(INK, .8 * ln(e.x, .0014) * step(${f(z1)}, e.z) * step(low, e.y));` : ''}
    ${h.nose ? '' : `INK = max(INK, .9 * smoothstep(1., .7, length((vec2(abs(e.x), e.y) - ${`vec2(${f(r1 * wide * 0.45)}, ${f(y1 + r1 * 0.45)})`}) / ${h.mane ? 'vec2(.009, .0075)' : 'vec2(.006, .0045)'})) * step(${f(z1 - 0.02)}, e.z));`}`;
  return `if (M > 151.5 && M < 152.5) {
    float far = smoothstep(${f(r * 1.25)}, ${f(r * 1.8)}, length(vec3(abs(e.x), e.yz) - ${v3(h.eyeAt)}));
    INK = max(INK, far * ${COVER[h.cover]});
    ${h.discs ? 'float g = length((vec2(abs(e.x), e.y) - vec2(.05, .02)) * vec2(1., .92)); INK = max(INK, step(0., e.z) * max(.8 * ln(g - .072, .002), .4 * step(.036, g) * step(g, .068) * smoothstep(.5, .9, sin(atan(e.y - .02, abs(e.x) - .05) * 26.))));' : ''}
    ${mouth}
  }
  if (M > 150.5 && M < 151.5) { // where the eye looks
    vec3 v = normalize(vec3(abs(e.x), e.yz) - ${v3(h.eyeAt)}), w = normalize(${v3(h.look)}), u = normalize(cross(vec3(0, 1, 0), w));
    float a = dot(v, u), b = dot(v, cross(w, u)), s = dot(v, w) > 0. ? length(vec2(a, b)) : 1.;
    INK = max(INK, ${PUPIL[pupil]} * (1. - step(length(vec2(a * sign(e.x) + .3, b - .4)), .24)));
  }`;
}
