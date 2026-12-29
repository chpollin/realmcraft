// What an invented person can look like beyond CAST: hats, hair, things in the hands, and what is not human.
// A look comes from the LLM as words. Every word is looked up here, and only numbers and code of this file go on.
//
// In GLSL e is the head with the eyes at the origin, q the person with the feet at the origin. Materials as in
// kit.js: a surface times ten plus a tone. 7 is the hair of this person, 2 the skin.
import { EARS, HEAD, beastLines, beastOf, beastShade, beastTall, crownOf, isBeast } from './heads.js';
import { person } from './people.js';

const mirror = 'vec3 m = vec3(abs(e.x), e.yz);';

// Each entry: what is added to d. `clear` says what of the ordinary head it replaces.
const HATS = {
  turban: 'd = U(d, vec2(max((ell(e - vec3(0, .085, -.02), vec3(.115, .085, .125)) + .007 * abs(sin(e.y * 70. + e.x * 34.))) * .75, .03 + .12 * e.z - e.y), HAT)); d = U(d, vec2(ell(e - vec3(0, .1, .1), vec3(.018, .024, .014)), 9.));',
  straw: 'vec3 h = e - vec3(0, .035, -.01); d = U(d, vec2(max(abs(cone(h, .25, .008, .15)) - .005, -.002 - h.y) * .8, HAT + 50.));',
  peaked: 'd = U(d, vec2(max(ell(e - vec3(0, .06, -.018), vec3(.09, .092, .108)), .035 - e.y), HAT)); d = U(d, vec2(max(max(abs(e.y - .04 + .9 * e.x * e.x + .22 * (e.z - .08)) - .004, length((e.xz - vec2(0, .075)) * vec2(1., .85)) - .085), .06 - e.z) * .8, HAT));',
  helmet: 'float s = ell(e - vec3(0, .052, -.02), vec3(.1, .118, .121)); d = U(d, vec2(max(s, max(.036 - e.y - .6 * max(.03 - e.z, 0.), -.1 - e.y)), 3.)); d = U(d, vec2(max(abs(s) - .006, abs(e.y - .044 + .6 * max(.03 - e.z, 0.)) - .009), 6.)); d = U(d, vec2(max(abs(e.x) - .009, max(abs(s) - .012, .04 - e.y)), 6.));',
  crown: 'float a = atan(e.x, e.z), l = length((e.xz - vec2(0, -.016)) * vec2(1.1, .93)); d = U(d, vec2(max(abs(l - .112) - .005, abs(e.y - .08 - .014 * abs(sin(a * 4.))) - .018 - .012 * abs(sin(a * 4.))) * .7, 1.));',
  band: 'd = U(d, vec2(max(ell(e - vec3(0, .046, -.018), vec3(.091, .104, .109)), abs(e.y - .052 + .1 * e.z) - .012), HAT));',
  wreath: 'float a = atan(e.x, e.z), c = mod(a, .42) - .21, l = length((e.xz - vec2(0, -.016)) * vec2(1.1, .93)); d = U(d, vec2((length(vec3(c * .095, e.y - .072, l - .1)) - .02 + .004 * sin(a * 60.) * sin(e.y * 300.)) * .7, mod(floor(a / .42), 3.) < .5 ? 9. : 1.));',
  beret: 'd = U(d, vec2(ell(e - vec3(.02, .108, -.02), vec3(.128, .055, .125)) * .8, HAT)); d = U(d, vec2(cap(e, vec3(.02, .16, -.02), vec3(.02, .18, -.02), .006, .004), HAT));',
  bubble: 'vec3 h = e - vec3(0, .02, -.01); d = U(d, vec2(min(tor(h.xzy, .19, .004), max(tor(h.xzy, .162, .0025), max(-h.x, .04 - h.y))), 6.)); d = U(d, vec2(tor(e - vec3(0, -.165, -.01), .13, .02), 1.));',
};
const HAIRS = {
  curly: `${mirror} float c = ell(e - vec3(0, .05, -.03), vec3(.135, .13, .13)); c = max(c, -ell(e - vec3(0, -.032, .1), vec3(.078, .105, .1))); c = max(c, -.1 - e.y); d = U(d, vec2((c + .009 * sin(e.x * 130.) * sin(e.y * 120.) * sin(e.z * 125.)) * .7, 7.));`,
  braids: `${mirror} for (int i = 0; i < 9; i++) { float f = float(i); d = U(d, vec2(ell(m - vec3(.088 + .012 * sin(f * .5) + .001 * f, -.03 - .032 * f, -.01 + .026 * f), vec3(.02, .023, .018)) + .002 * sin((m.y + m.x) * 260.), 7.)); }`,
  tail: 'for (int i = 0; i < 7; i++) { float f = float(i); d = U(d, vec2(ell(e - vec3(.05 + .017 * f, .07 - .036 * f + .012 * sin(f), -.12 + .012 * f), vec3(.026, .034, .026)), 7.)); }',
};
const WEARS = {
  glasses: `${mirror} d = U(d, vec2(min(min(tor((m - vec3(.032, 0, .102)).xzy, .0225, .0022), cap(m, vec3(0, .006, .108), vec3(.011, .006, .104), .002, .002)), cap(m, vec3(.054, .004, .1), vec3(.084, .006, -.01), .0022, .0022)), 6.));`,
  goggles: `${mirror} d = U(d, vec2(max(cyl((m - vec3(.032, .002, .09)).xzy, .028, .018) - .003, -cyl((m - vec3(.032, .002, .113)).xzy, .022, .008)), 6.)); d = U(d, vec2(cyl((m - vec3(.032, .002, .1)).xzy, .022, .004), 1.)); d = U(d, vec2(max(ell(e - vec3(0, .034, -.012), vec3(.083, .106, .103)), max(abs(e.y - .004) - .009, e.z - .075)), 6.));`,
  patch: 'd = U(d, vec2(ell(e - vec3(-.032, 0, .083), vec3(.022, .021, .012)), 6.)); d = U(d, vec2(max(ell(e - vec3(0, .034, -.012), vec3(.0805, .1035, .1005)), abs(e.y - .004 - .55 * (e.x + .03)) - .003), 6.));',
  cloth: 'd = U(d, vec2(max(max(head(e, FACE, 0.) - .009 + .003 * sin(e.y * 120. + 9. * abs(e.x)), e.y + .017 + .25 * abs(e.x)), -.03 - e.z) * .8, HAT));',
  filter: `${mirror} d = U(d, vec2(smin(ell(e - vec3(0, -.05, .09), vec3(.037, .036, .036)), max(head(e, FACE, 0.) - .005, max(abs(e.y + .045) - .01, -.05 - e.z)), .01), 6.)); d = U(d, vec2(cyl((m - vec3(.04, -.062, .098)).xzy, .02, .016), 1.));`,
  visor: 'd = U(d, vec2(max(max(ell(e - vec3(0, .0, -.0), vec3(.094, .11, .116)), abs(e.y - .004) - .02), .0 - e.z), 6.)); d = U(d, vec2(max(max(ell(e - vec3(0, .0, -.0), vec3(.0955, .11, .1175)), abs(e.y - .004) - .004), .03 - e.z), 9.));',
  mask: `${mirror} float s = max(ell(e - vec3(0, -.005, .0), vec3(.082, .125, .112)), .035 - e.z); s = max(s, -ell(m - vec3(.032, .004, .11), vec3(.019, .009, .05))); s = max(s, -box(e - vec3(0, -.064, .11), vec3(.016, .0035, .05), 0.)); s = smin(s, cap(e, vec3(0, .03, .108), vec3(0, -.03, .125), .006, .011), .012); d = U(d, vec2(s, 1.)); d = U(d, vec2(max(ell(e - vec3(0, -.005, -.006), vec3(.076, .118, .106)), .05 - e.z), 6.));`,
};
const TRAITS = {
  horns: `${mirror} d = U(d, vec2(smin(cap(m, vec3(.042, .1, .035), vec3(.068, .155, .03), .017, .012), cap(m, vec3(.068, .155, .03), vec3(.075, .215, -.005), .012, .003), .01) + .001 * sin(m.y * 420.), 3.));`,
  ramhorns: `${mirror} float s = 1e3; vec3 a = vec3(.05, .1, .02); for (int i = 0; i < 9; i++) { float t = float(i + 1) * .62; vec3 b = vec3(.055 + .011 * float(i), .045 + .062 * cos(t) * (1. - .035 * float(i)), -.02 - .07 * sin(t) * (1. - .05 * float(i))); float w = .024 - .0022 * float(i); s = smin(s, cap(m, a, b, w + .002, w), .006); a = b; } d = U(d, vec2((s + .0016 * sin(length(m - vec3(.08, .045, -.02)) * 90. + atan(m.y - .045, m.z + .02) * 26.)) * .8, 1.));`,
  antlers: `${mirror} float s = smin(cap(m, vec3(.038, .11, .01), vec3(.1, .2, -.02), .011, .009), cap(m, vec3(.1, .2, -.02), vec3(.125, .33, .0), .009, .004), .01); s = min(s, min(cap(m, vec3(.068, .155, -.005), vec3(.07, .22, .05), .008, .003), min(cap(m, vec3(.1, .2, -.02), vec3(.17, .25, .0), .008, .003), cap(m, vec3(.114, .26, -.01), vec3(.075, .31, .02), .007, .003)))); d = U(d, vec2(s, 3.));`,
  pointedears: `${mirror} vec3 a = m - vec3(.082, .0, -.015); a.xy *= rot(.5); float s = max(ell(a - vec3(.002, .03, 0), vec3(.013, .055, .024)), -1.); d.x = smin(d.x, max(s, -ell(a - vec3(.012, .026, .014), vec3(.007, .034, .012))), .006);`,
  foxears: `${mirror} vec3 a = m - vec3(.052, .1, -.012); a.xy *= rot(.26); float w = .036 * clamp(1. - a.y / .092, 0., 1.); float s = max(length(a.xz * vec2(1., 1.7)) - w, max(-a.y - .01, a.y - .084)) * .7; s = max(s, -max(length((a.xz - vec2(0, .016)) * vec2(1., 1.1)) - w * .72, -a.y)); d = U(d, vec2(s, 7.));`,
  hareears: `${mirror} vec3 a = m - vec3(.036, .115, -.02); a.xy *= rot(.14); a.z += .5 * a.y * a.y; float s = ell(a - vec3(0, .085, 0), vec3(.022, .1, .011)); s = max(s, -ell(a - vec3(0, .088, .011), vec3(.012, .078, .008))); d = U(d, vec2(s, 7.));`,
  antennae: `${mirror} d = U(d, vec2(min(cap(m, vec3(.022, .12, .03), vec3(.055, .2, .045), .004, .003), cap(m, vec3(.055, .2, .045), vec3(.105, .245, .07), .003, .003)), 6.)); d = U(d, vec2(ell(m - vec3(.11, .249, .073), vec3(.013, .011, .011)), 6.));`,
  fins: `${mirror} vec3 a = m - vec3(.078, .0, -.02); float an = atan(a.y, -a.z), l = length(a.yz); d = U(d, vec2(max(max(abs(a.x - .25 * l) - .003, l - .075 - .012 * abs(sin(an * 4.))), abs(an - .2) - 1.2) * .7, 3.));`,
  oneeye: 'd.x = smin(d.x, ell(e - vec3(0, .004, .052), vec3(.058, .03, .036)), .014); d = U(d, vec2(length(e - vec3(0, .006, .092)) - .024, 151.)); d = U(d, vec2(max(length(e - vec3(0, .006, .092)) - .0268, min(.018 - e.y - 14. * e.x * e.x, e.y + .011 - 14. * e.x * e.x)), 2.));',
  drowned: `${mirror} float s = 1e3; for (int i = 0; i < 7; i++) { float f = float(i) - 3., x = .0165 * f + .004 * sin(f * 9.), l = .05 + .045 * abs(sin(f * 2.3 + 1.)); s = min(s, cap(e, vec3(x, .1, .082 - 6. * x * x), vec3(x * 1.12 + .004, .1 - l, .098 - 7. * x * x), .0055, .002)); } d = U(d, vec2(s, 7.)); d = U(d, vec2(min(ell(e - vec3(.004, -.128, .07), vec3(.0048, .009, .0048)), min(ell(e - vec3(-.052, -.092, .048), vec3(.004, .0075, .004)), ell(e - vec3(.002, -.05, .12), vec3(.0036, .007, .0036)))), 1.));`,
};
const GROWN = ['pointedears', 'oneeye']; // runs into the head without a seam
// Lines on the skin.
const SKINS = {
  scales: 'if (length(e) < .3) { vec2 g = vec2(e.x + .5 * mod(floor(e.y / .011), 2.) * .013, e.y); vec2 c = vec2(mod(g.x, .013) - .0065, mod(g.y, .011)); INK = max(INK, .6 * ln(length(c) - .0072, .0007) * smoothstep(.024, .06, length(vec2(abs(e.x) - .031, e.y * 1.3))) * step(c.y, .009) * smoothstep(.018, .04, length(e.xy - vec2(0, -.055)))); }',
  fur: 'if (length(e) < .3) INK = max(INK, .62 * smoothstep(.62, .8, vn(vec2(e.x * 420. + 40. * sign(e.x) * e.y * 9., e.y * 60. - abs(e.x) * 190.))) * smoothstep(.022, .045, length(vec2(abs(e.x) - .031, e.y * 1.2))));',
  stone: 'if (length(e) < .3) INK = max(INK, .75 * smoothstep(.022, .004, abs(fbm(e.xy * 13. + 4.) - .5)) * smoothstep(.02, .035, length(vec2(abs(e.x) - .031, e.y * 1.3))));',
  spots: 'if (length(e) < .3) { vec2 g = e.xy / .021, i = floor(g), c = fract(g) - .5 - .3 * (vec2(h2(i), h2(i + 7.)) - .5); INK = max(INK, .5 * smoothstep(.24, .18, length(c)) * step(.45, h2(i + 3.)) * smoothstep(.03, .055, length(vec2(abs(e.x) - .031, e.y * 1.3))) * smoothstep(.0, .03, max(abs(e.x) - .03, e.y - .02))); }',
  burnt: 'if (length(e) < .3) { float b = fbm(e.xy * 15. + 2.) + 1.6 * e.x; INK = max(INK, .8 * smoothstep(.5, .58, b) * smoothstep(.2, .6, vn(vec2(e.x + e.y, e.y - e.x) * vec2(500., 90.)))); red = max(red, .9 * ln((b - .5) * .05, .0016) * step(.4, vn(e.xy * 60.))); }',
  drowned: 'if (length(e) < .3) { float x = e.x + .003 * sin(e.y * 90.), i = floor(x / .017); INK = max(INK, .55 * ln(fract(x / .017) * .017 - .0085, .0009) * step(.45, h2(vec2(i, 3.))) * step(.35, vn(vec2(i * 5., e.y * 34.)))); INK = max(INK, .4 * smoothstep(1., .5, length(vec2(abs(e.x) - .031, e.y + .012) / vec2(.02, .009))) * step(.4, vn(e.xy * vec2(700., 260.)))); }',
  wood: 'if (length(e) < .3) { float k = length((e.xy - vec2(.036, -.04)) * vec2(1., .55)), w = mix(e.x * 1.1 + .02 * vn(vec2(e.x * 30., e.y * 9.)), k, smoothstep(.034, .012, k)); INK = max(INK, .62 * smoothstep(.72, .96, sin(w * 900.)) * smoothstep(.018, .032, length(vec2(abs(e.x) - .031, e.y * 1.3)))); }',
  seams: 'if (length(e) < .2) { vec2 g = vec2(e.x, e.y); float a = g.y - .046 - .3 * g.x, b = abs(g.x) - .036 - .35 * (g.y + .055), t = .011; INK = max(INK, .9 * max(max(ln(a, .0017), ln(fract(g.x / t) * t - .5 * t, .0013) * step(abs(a), .0065)), step(g.y, -.012) * step(-.09, g.y) * max(ln(b, .0017), ln(fract(g.y / t) * t - .5 * t, .0013) * step(abs(b), .0065))) * step(0., e.z)); }',
  redeyes: 'red = max(red, .95 * smoothstep(1., .8, length(vec2(abs(e.x) - .031, e.y - .003) / vec2(.0135, .0062))) * step(0., e.z));',
  oneeye: 'INK *= 1. - step(abs(e.y - .012), .034) * step(abs(e.x), .066) * step(0., e.z); INK = max(INK, .8 * ln(e.y - .044 + 5. * e.x * e.x, .0034) * step(abs(e.x), .034));',
  signs: 'if (length(e) < .2) { float x = abs(e.x); red = max(red, .95 * max(ln(x - .047 - .1 * (e.y + .03), .0022) * step(e.y, -.012) * step(-.06, e.y), max(ln(x, .0024) * step(.045, e.y) * step(e.y, .085), ln(e.y - .062 - .25 * x, .002) * step(.008, x) * step(x, .034)))); }',
};

// What hangs around the neck, in the space of the upright body. c is t with the height above the clothes as its depth, so it lies on every garment.
const HANGS = {
  bell: 'd = U(d, vec2(tor((t - vec3(0, 1.425, .015)) * vec3(1., 1., .95), .096, .0125), 6.)); vec3 h = c - vec3(0, 1.325, .03); float y = clamp(h.y / .075, 0., 1.); d = U(d, vec2(max((length(h.xz) - .04 * (.45 + .55 * pow(1. - y, 1.7) + .14 * smoothstep(.14, 0., y))) * .7, abs(h.y - .036) - .038), 1.)); d = U(d, vec2(min(length(h + vec3(0, .008, 0)) - .012, tor((h - vec3(0, .086, 0)).xzy, .013, .0035)), 6.));',
  chain: 'for (int i = -10; i < 11; i++) { float k = float(i) / 10. * 2.5; vec3 h = c - vec3(.094 * sin(k), 1.388 - .088 * cos(k) + .02 * sin(k) * sin(k), .012); h.xy *= rot(-k + 1.57); if (i % 2 == 0) h = h.xzy; h.x *= .68; d = U(d, vec2(tor(h.xzy, .0125, .0042) * .8, 1.)); }',
  collar: 'd = U(d, vec2(max(abs(length((t.xz - vec2(0, .01)) * vec2(1., .96)) - .1) - .006, abs(t.y - 1.43 - .15 * t.z) - .019) * .8, 6.)); d = U(d, vec2(tor((t - vec3(0, 1.415, .115)).xzy, .012, .003), 1.));',
  medal: 'd = U(d, vec2(cap(vec3(abs(c.x), c.yz), vec3(.066, 1.44, .004), vec3(.004, 1.3, .006), .005, .005), 6.)); d = U(d, vec2(cyl((c - vec3(0, 1.272, .008)).xzy, .031, .005), 9.));',
  beads: 'for (int i = -7; i < 8; i++) { float k = float(i) / 7. * 2.5; vec3 h = c - vec3(.094 * sin(k), 1.388 - .088 * cos(k) + .02 * sin(k) * sin(k), .012); d = U(d, vec2(length(h) - .0115, i % 3 == 0 ? 9. : 1.)); }',
  key: 'd = U(d, vec2(cap(vec3(abs(c.x), c.yz), vec3(.066, 1.44, .004), vec3(.004, 1.31, .006), .003, .003), 6.)); vec3 h = c - vec3(0, 1.29, .008); d = U(d, vec2(min(min(tor(h.xzy, .017, .0045), cap(h, vec3(0, -.018, 0), vec3(0, -.09, 0), .0045, .0045)), box(h - vec3(.012, -.08, 0), vec3(.012, .009, .003), .001)), 1.));',
};

const ARMS = {
  two: { left: [[-0.28, 1.05, 0.14], [-0.12, 1.16, 0.31], 'open'], right: [[0.28, 1.05, 0.14], [0.11, 1.17, 0.31], 'open'] },
  grip: { right: [[0.31, 1.06, 0.12], [0.16, 1.2, 0.32], 'fist'] },
  hang: { right: [[0.27, 1.06, 0.12], [0.1, 1.33, 0.27], 'fist'] },
  // for people without a name in a place
  down: { left: [[-0.29, 1.02, 0.02], [-0.25, 0.8, 0.12], 'open'], right: [[0.29, 1.02, 0.02], [0.25, 0.8, 0.12], 'open'] },
  point: { right: [[0.3, 1.14, 0.14], [0.36, 1.3, 0.46], 'open'], left: [[-0.29, 1.02, 0.02], [-0.25, 0.8, 0.12], 'open'] },
  crossed: { left: [[-0.27, 1.02, 0.14], [0.05, 1.08, 0.27], 'sleeve'], right: [[0.27, 1.02, 0.14], [-0.03, 1.13, 0.29], 'sleeve'] },
  raised: { left: [[-0.33, 1.42, 0.08], [-0.3, 1.72, 0.14], 'open'], right: [[0.33, 1.42, 0.08], [0.3, 1.72, 0.14], 'open'] },
};
const at = (x, y, z, turn = '') => `vec3 h = q - vec3(${x}, ${y}, ${z}); ${turn}`;
const front = at('0.', '1.24', '.37');
const held = at('.155', '1.2', '.37', 'h.xy *= rot(-.12);');
const down = at('.085', '1.3', '.31');
const HOLDS = {
  bowl: ['two', `${front} d = U(d, vec2(bowl(h - vec3(0, .015, -.02), .1), 3.)); d = U(d, vec2(cyl(h + vec3(0, .015, .02), .078, .004), 1.));`],
  book: ['two', `${front} h.yz *= rot(.45); d = U(d, vec2(box(h, vec3(.085, .115, .022), .006), 6.)); d = U(d, vec2(box(h + vec3(-.004, 0, 0), vec3(.085, .108, .015), .002), 1.));`],
  sheet: ['two', `${front} h.yz *= rot(.3); d = U(d, vec2(box(h, vec3(.085, .115, .003), .001), 101.));`],
  screen: ['two', `${front} h.yz *= rot(.35); d = U(d, vec2(box(h, vec3(.11, .075, .008), .006), 6.)); d = U(d, vec2(box(h - vec3(0, 0, .006), vec3(.098, .063, .004), .001), 131.));`],
  box: ['two', `${front} d = U(d, vec2(box(h, vec3(.12, .07, .08), .006), 13.)); d = U(d, vec2(box(h - vec3(0, .035, 0), vec3(.123, .012, .083), .002), 6.));`],
  glass: ['two', `${front} d = U(d, vec2(cyl(h, .05, .075) - .006, 1.)); d = U(d, vec2(cyl(h - vec3(0, .092, 0), .054, .012), 6.)); d = U(d, vec2(ell(h - vec3(0, -.01, .03), vec3(.03, .045, .036)), 9.));`],
  bread: ['two', `${front} d = U(d, vec2(ell(h, vec3(.13, .06, .08)), 98.));`],
  bundle: ['two', `${front} d = U(d, vec2((smin(ell(h, vec3(.14, .075, .09)), ell(h - vec3(.02, .09, 0), vec3(.03, .035, .03)), .04) + .006 * sin(h.x * 60. + h.y * 40.)) * .8, 61.));`],
  fish: ['two', `${front} float x = h.x / .2; d = U(d, vec2(smin(ell(h, vec3(.15, .042, .03)), max(abs(h.z) - .006, max(abs(h.x + .185) - .035, abs(h.y) - .05 - .6 * (-h.x - .185))), .02) * .8, 113.)); d = U(d, vec2(length(h - vec3(.11, .012, .026)) - .007, 6.));`],
  skull: ['two', `${front} d = U(d, vec2(skull(h - vec3(0, .02, 0)), 1.));`],
  crystal: ['two', `${front} h.xz *= rot(.5); float c = max(abs(h.x) * .866 + abs(h.z) * .5, abs(h.z)); d = U(d, vec2(max(c - .045, c * .8 + abs(h.y) * .5 - .07), 9.));`],
  plant: ['two', `${front} float an = atan(h.x, h.z); d = U(d, vec2(max(cone(h + vec3(0, .07, 0), .045, .062, .09), -1.), 3.)); for (int i = 0; i < 5; i++) { float a = float(i) * 1.3 + .3; vec3 l = vec3(.07 * cos(a), .12 + .025 * float(i), .06 * sin(a)); d = U(d, vec2(min(cap(h, vec3(0), l, .005, .003), ell(h - l, vec3(.032, .014, .022))), 6.)); }`],
  comb: ['two', `${front} h.yz *= rot(.25); vec2 g = h.xy / .026; g.x += .5 * mod(floor(g.y), 2.); vec2 c = fract(g) - .5; float w = max(abs(c.x), abs(c.y) * .6 + abs(c.x) * .55); float b = box(h, vec3(.12, .085, .016), .01); d = U(d, vec2(max(b, -max(w * .026 - .0095, .004 - h.z)) * .8, 1.));`],
  device: ['two', `${front} h.x -= .02; h.yz *= rot(.4); d = U(d, vec2(box(h, vec3(.034, .07, .005), .006), 6.)); d = U(d, vec2(box(h - vec3(0, 0, .004), vec3(.029, .06, .003), .001), 1.));`],
  bird: ['two', `${front} h -= vec3(0, .05, 0); d = U(d, vec2(smin(ell(h, vec3(.075, .045, .04)), length(h - vec3(.065, .05, 0)) - .026, .03), 53.)); d = U(d, vec2(cap(h, vec3(.088, .05, 0), vec3(.118, .042, 0), .008, .002), 6.)); d = U(d, vec2(cap(h, vec3(-.05, .0, 0), vec3(-.14, -.01, 0), .022, .01), 6.)); d = U(d, vec2(length(h - vec3(.072, .058, .022)) - .005, 6.));`],
  staff: ['grip', `${held} d = U(d, vec2(cap(h, vec3(0, -1.1, 0), vec3(0, .5, 0), .015, .013), 36.)); d = U(d, vec2(length(h - vec3(0, .5, 0)) - .028, 36.));`],
  spear: ['grip', `${held} d = U(d, vec2(cap(h, vec3(0, -1.1, 0), vec3(0, .4, 0), .013, .012), 36.)); d = U(d, vec2(max(box(h - vec3(0, .48, 0), vec3(.03, .09, .006), .001), abs(h.x) * 2.6 + abs(h.y - .47) - .1), 1.));`],
  torch: ['grip', `${held} d = U(d, vec2(cap(h, vec3(0, -.25, 0), vec3(0, .16, 0), .013, .022), 36.)); for (int i = 0; i < 3; i++) { float f = float(i); d = U(d, vec2(ell(h - vec3(.022 * sin(f * 2.4), .24 - .02 * f, .02 * cos(f * 2.4)), vec3(.028, .085 - .018 * f, .028)) * .8, 4.)); }`],
  hammer: ['grip', `${held} d = U(d, vec2(cap(h, vec3(0, -.18, 0), vec3(0, .16, 0), .013, .012), 36.)); d = U(d, vec2(box(h - vec3(0, .17, 0), vec3(.062, .025, .024), .006), 6.));`],
  wrench: ['grip', `${held} float k = cap(h, vec3(0, -.16, 0), vec3(0, .15, 0), .013, .013); d = U(d, vec2(min(k, max(length(h.xy - vec2(0, .185)) - .042, max(abs(h.z) - .012, -box(h - vec3(0, .215, 0), vec3(.017, .04, .1), 0.)))), 1.));`],
  axe: ['grip', `${held} d = U(d, vec2(axe(h + vec3(0, .32, 0)), 3.));`],
  spade: ['grip', `${held} d = U(d, vec2(spade(-h + vec3(0, .5, 0)), 3.));`],
  hook: ['grip', `${held} float a = atan(h.y - .3, h.x), k = length(h.xy - vec2(0, .3)); d = U(d, vec2(min(cap(h, vec3(0, -1.1, 0), vec3(-.06, .3, 0), .014, .012), max(length(vec2(k - .06, h.z)) - .012, a > -2.6 && a < -.4 ? .05 : 0.)), 36.));`],
  spoon: ['grip', `${held} d = U(d, vec2(min(cap(h, vec3(0, -.14, 0), vec3(0, .16, 0), .011, .009), ell(h - vec3(0, .2, .01), vec3(.032, .045, .014))), 3.));`],
  flower: ['grip', `${held} d = U(d, vec2(cap(h, vec3(0, -.16, 0), vec3(0, .17, 0), .005, .004), 6.)); float a = atan(h.x, h.y - .19); d = U(d, vec2(ell(h - vec3(0, .19, .005), vec3(.042 + .012 * sin(a * 6.), .042 + .012 * sin(a * 6.), .016)) * .7, 9.)); d = U(d, vec2(ell(h - vec3(.03, .05, 0), vec3(.034, .012, .012)), 6.));`],
  blade: ['grip', `${held} d = U(d, vec2(max(box(h - vec3(0, .24, 0), vec3(.017, .2, .004), .001), abs(h.x) + .22 * (h.y - .44) - .017), 1.)); d = U(d, vec2(min(box(h - vec3(0, .045, 0), vec3(.055, .008, .012), .003), cap(h, vec3(0, -.09, 0), vec3(0, .04, 0), .012, .012)), 6.));`],
  brush: ['grip', `${held} d = U(d, vec2(cap(h, vec3(0, -.14, 0), vec3(0, .13, 0), .008, .007), 3.)); d = U(d, vec2(cap(h, vec3(0, .13, 0), vec3(0, .185, 0), .014, .003), 9.));`],
  lantern: ['hang', `${down} h += vec3(0, .12, 0); vec3 c = vec3(.045, .06, .045); float b = max(abs(box(h, c, .005)) - .004, -min(box(h, vec3(.034, .046, .2), 0.), box(h, vec3(.2, .046, .034), 0.))); b = min(b, cone(h - vec3(0, .06, 0), .055, .012, .035)); d = U(d, vec2(min(b, tor((h - vec3(0, .115, 0)).xzy, .024, .004)), 6.)); d = U(d, vec2(ell(h + vec3(0, .01, 0), vec3(.014, .036, .014)), 4.));`],
  keys: ['hang', `${down} d = U(d, vec2(keys(h), 1.));`],
  bell: ['hang', `${down} h += vec3(0, .15, 0); float y = clamp(h.y / .11, 0., 1.); d = U(d, vec2(max((length(h.xz) - .055 * (.4 + .6 * pow(1. - y, 1.8) + .12 * smoothstep(.12, 0., y))) * .7, abs(h.y - .055) - .055), 3.)); d = U(d, vec2(min(length(h) - .014, tor((h - vec3(0, .125, 0)).xzy, .018, .004)), 6.));`],
  bottle: ['hang', `${down} h += vec3(0, .1, 0); d = U(d, vec2(smin(cap(h, vec3(0, -.08, 0), vec3(0, .0, 0), .042, .042), cap(h, vec3(0, .05, 0), vec3(0, .08, 0), .014, .013), .03), 1.));`],
  rope: ['hang', `${down} d = U(d, vec2(rope((h + vec3(0, .13, 0)).xzy * 1.35) / 1.35, 3.));`],
  mask: ['hang', `${down} h += vec3(0, .12, 0); vec3 m = vec3(abs(h.x), h.yz); float s = max(ell(h, vec3(.07, .095, .05)), -.0 - h.z); s = max(s, -ell(m - vec3(.027, .015, .05), vec3(.015, .008, .05))); s = max(s, -box(h - vec3(0, -.045, .04), vec3(.02, .003, .05), 0.)); d = U(d, vec2(s, 1.));`],
};
const SHINES = { lantern: [0.085, 1.2, 0.5], torch: [0.19, 1.45, 0.55] };

const TONE = { light: 1, middle: 8, dark: 6 };
const HAIR = { dark: 7, grey: 8, white: 1 };
const CUT = { none: 'none', short: 'short', long: 'long', knot: 'knot', cropped: 'cropped', wild: 'wild', fringe: 'fringe', curly: 'none', braids: 'long', tail: 'cropped' };
const BEARD = { none: 0, stubble: 0.3, short: 0.55, full: 0.8, long: 0.95, goatee: 1.6 };
const SKIN = { light: 1, tan: 0.88, brown: 0.74, dark: 0.6 };
const MOOD = {
  calm: { brow: 0, mouth: 0, lids: 0.75 }, kind: { brow: 0.1, mouth: 0.6, lids: 0.75 }, stern: { brow: -0.5, mouth: -0.2, lids: 0.65 }, sad: { brow: 0.8, mouth: -0.35, lids: 0.6 },
  tired: { brow: 0.3, mouth: -0.15, lids: 0.5 }, afraid: { brow: 0.7, mouth: -0.15, lids: 1.05 }, defiant: { brow: -0.35, mouth: 0.1, lids: 0.85 }, curious: { brow: 0.25, mouth: 0.25, lids: 1.05 }, sly: { brow: -0.2, mouth: 0.5, lids: 0.55 },
};

/** The words a look may use, by field. */
export const LOOK = {
  head: HEAD, muzzle: ['short', 'normal', 'long'], ears: EARS, hangs: ['none', ...Object.keys(HANGS)],
  body: ['gown', 'coat', 'skirt', 'suit'], cloth: Object.keys(TONE), sleeve: Object.keys(TONE), build: ['slight', 'normal', 'broad'],
  skin: Object.keys(SKIN), hair: Object.keys(CUT), hairTone: Object.keys(HAIR), beard: Object.keys(BEARD),
  hat: ['none', 'broad', 'cap', 'hood', 'scarf', 'kerchief', ...Object.keys(HATS)], hatTone: Object.keys(TONE),
  neck: ['none', 'collar', 'scarf', 'ring', 'shawl'], neckTone: Object.keys(TONE), wears: ['none', ...Object.keys(WEARS)],
  jaw: ['narrow', 'normal', 'broad'], cheeks: ['hollow', 'normal', 'full'], nose: ['small', 'normal', 'strong'], brows: ['thin', 'normal', 'thick'],
  mood: Object.keys(MOOD), traits: [...new Set([...Object.keys(TRAITS), ...Object.keys(SKINS), 'ghost'])], holds: ['none', ...Object.keys(HOLDS)], turn: ['left', 'right'],
};
export const DOES = ['down', 'point', 'crossed', 'raised'];

export const word = (list, value, or) => (typeof value === 'string' && list.includes(value) ? value : or);
const bounded = (value, low, high, or) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : or);

/** A number between 0 and 1 that is always the same for the same look. */
function chance(look, salt) {
  let h = 2166136261 ^ salt;
  for (const c of JSON.stringify(look)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/** Reduces whatever the LLM wrote to known words and a number of years. */
export function cleanLook(raw) {
  const look = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = { age: bounded({ child: 9, young: 20, old: 74 }[look.age] ?? look.age, 6, 100, 40) };
  for (const [field, words] of Object.entries(LOOK)) if (field !== 'traits') out[field] = word(words, Object.hasOwn(look, field) ? look[field] : undefined, undefined);
  const traits = (Array.isArray(look.traits) ? look.traits : [look.traits]).slice(0, 12);
  out.traits = LOOK.traits.filter((t) => traits.includes(t)).slice(0, 4);
  if (out.traits.some((t) => ['foxears', 'hareears', 'antlers', 'horns', 'ramhorns', 'antennae'].includes(t)) && !['none', 'band', 'wreath'].includes(out.hat)) out.hat = undefined; // they would come through the hat
  if (out.traits.includes('drowned')) out.hat = undefined; // wet hair lies on the forehead
  return out;
}

/** What is wrong with a look, as sentences for the LLM. */
export function lookProblems(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return ['Das Aussehen ist kein Objekt.'];
  const said = [];
  for (const [field, words] of Object.entries(LOOK)) {
    if (!Object.hasOwn(raw, field) || raw[field] === null) continue;
    const values = field === 'traits' ? (Array.isArray(raw.traits) ? raw.traits.slice(0, 12) : [raw.traits]) : [raw[field]];
    if (values.some((v) => word(words, v) === undefined)) said.push(`„${field}“ hat ein Wort, das es nicht gibt. Erlaubt: ${words.join(', ')}.`);
  }
  if (!['head', 'body', 'hair', 'mood'].some((f) => Object.hasOwn(raw, f))) said.push('Es fehlt fast alles, mindestens body, hair und mood müssen dastehen.');
  return said;
}

/** The person of shapes.js for a cleaned look. `scene` adds place and pose. */
export function personOf(look, scene = {}) {
  const years = look.age, old = Math.min(Math.max((years - 22) / 48, 0), 1), young = years < 16 ? (16 - years) / 10 : 0;
  const c = (salt, width) => (chance(look, salt) - 0.5) * width;
  const cloth = TONE[look.cloth ?? 'dark'], mood = MOOD[look.mood ?? 'calm'];
  const holds = HOLDS[look.holds];
  const hatIsOwn = HATS[look.hat] !== undefined;
  const cheeks = { hollow: 1.1, normal: 0.45, full: 0.05 }[look.cheeks ?? 'normal'];
  return person({
    body: look.body ?? 'coat', cloth, sleeve: TONE[look.sleeve] ?? cloth, seed: 1 + Math.floor(chance(look, 9) * 8),
    wide: { slight: 0.88, normal: 1, broad: 1.17 }[look.build ?? 'normal'] * (1 - 0.12 * Math.min(young, 1)),
    hat: hatIsOwn || isBeast(look) ? 'none' : look.hat ?? 'none', hatCloth: TONE[look.hatTone] ?? (cloth === 6 ? 8 : 6),
    hair: isBeast(look) ? 'none' : CUT[look.hair ?? 'short'], hairCloth: HAIR[look.hairTone ?? (years > 62 ? 'grey' : 'dark')], beard: look.wears === 'mask' || isBeast(look) ? 0 : BEARD[look.beard ?? 'none'],
    neck: look.neck ?? 'none', neckCloth: TONE[look.neckTone] ?? (cloth === 1 ? 6 : 1),
    ...ARMS[holds?.[0]], ...scene,
    face: {
      jaw: { narrow: 0.86, normal: 0.97, broad: 1.13 }[look.jaw ?? 'normal'] + c(1, 0.06), gaunt: Math.max(cheeks + 0.4 * old * cheeks - 0.3 * young, 0), full: { hollow: 0, normal: 0, full: 0.9 }[look.cheeks ?? 'normal'] + 0.4 * Math.min(young, 1),
      nose: { small: 0.2, normal: 0.5, strong: 0.95 }[look.nose ?? 'normal'] + c(2, 0.1), age: old * 0.95, brows: { thin: 0.45, normal: 0.75, thick: 1 }[look.brows ?? 'normal'],
      brow: mood.brow + c(3, 0.15), mouth: mood.mouth + c(4, 0.1), lids: mood.lids + c(5, 0.08), ...scene.face,
    },
  });
}

/** GLSL that adds to d what is drawn on or beside the person number i. d, p and q must exist. */
export function extrasOf(look, i) {
  const at = Math.trunc(i), hat = TONE[look.hatTone] ?? (TONE[look.cloth ?? 'dark'] === 6 ? 8 : 6);
  const grown = (t) => `vec2 kept = d; d = vec2(head(e, FACE, P(${at}, 10).y), 2.); ${TRAITS[t]} d = U(kept, d);`;
  const beast = isBeast(look), [large, higher] = beast ? crownOf(look) : [1, 0], old = Math.min(Math.max((look.age - 40) / 45, 0), 1);
  const plain = { broad: 1, cap: 2, hood: 3, scarf: 4, kerchief: 5 }[look.hat], hood = look.hat === 'hood' || look.hat === 'scarf' || look.hat === 'bubble' ? 1.12 : 1;
  const hung = HANGS[look.hangs] ? `{ vec3 t = upright(${at}, q); vec2 bare = d; vec3 c = vec3(t.xy, min(keep.x / size, d.x)); d = vec2(1e3, 1.); ${HANGS[look.hangs]} d.x = ${look.hangs === 'collar' ? 'd.x' : 'max(d.x * .75, -.03 - t.z)'}; d = U(bare, d); }` : '';
  if (beast) { // the human head is cut away, and what sits on a head grows with this one
    const worn = [plain ? `d = U(d, vec2(hat(e, ${plain}.), HAT));` : HATS[look.hat], ...look.traits.filter((t) => !GROWN.includes(t) && t !== 'drowned').map((t) => TRAITS[t])].filter(Boolean);
    return `{ q = inPerson(${at}, p); float size = P(${at}, 1).x; vec3 e = inHead(${at}, q);
    d.x = max(d.x, -ell(e - vec3(0, .02, 0), vec3(.12, .165, .15)) * size * .7); vec2 keep = d; d = vec2(1e3, 1.);
    if (length(e) < .55) { { ${beastOf(look, MOOD[look.mood ?? 'calm'], old)} }
    ${worn.length ? `{ vec2 kept = d; d = vec2(1e3, 1.); e = (e - vec3(0, ${higher.toFixed(3)}, 0)) / ${(large * hood).toFixed(3)}; ${worn.map((x) => `{ ${x} }`).join('\n')} d.x *= ${(large * hood).toFixed(3)}; d = U(kept, d); }` : ''} } else d.x = length(e) - .45;
    ${HOLDS[look.holds] ? `{ ${HOLDS[look.holds][1]} }` : ''} ${hung}
    d.x *= size * .9; if (d.x < keep.x) WHO = ${at}; d = U(keep, d); }`.replaceAll('HAT', `${hat}.`);
  }
  const code = [HATS[look.hat], HAIRS[look.hair], WEARS[look.wears], ...look.traits.map((t) => (GROWN.includes(t) ? grown(t) : TRAITS[t]))].filter(Boolean);
  if (!code.length && !HOLDS[look.holds] && !hung) return '';
  const inHeadSpace = code.length ? `vec3 e = inHead(${at}, q); if (length(e) < .55) { ${code.map((x) => `{ ${x} }`).join('\n')} } else d.x = min(d.x, length(e) - .45);` : '';
  return `{ q = inPerson(${at}, p); float size = P(${at}, 1).x; vec2 keep = d; d = vec2(1e3, 1.);
    ${HOLDS[look.holds] ? `{ ${HOLDS[look.holds][1]} }` : ''}
    ${hung}
    ${inHeadSpace}
    d.x *= size * .92; d = U(keep, d); }`.replaceAll('HAT', `${hat}.`).replaceAll('FACE', `P(${at}, 8)`);
}

/** GLSL for the lines on the skin of person number i. INK, red, p and m must exist. */
export function skinOf(look, i) {
  const at = Math.trunc(i), code = look.traits.map((t) => (isBeast(look) && ['oneeye', 'redeyes'].includes(t) ? '' : SKINS[t])).filter(Boolean);
  if (isBeast(look)) return `if (WHO == ${at}) { float M = m; vec3 e = inHead(${at}, inPerson(${at}, p)); ${beastLines(look, MOOD[look.mood ?? 'calm'])} ${look.traits.includes('redeyes') ? 'if (M > 150.5 && M < 151.5) red = .95;' : ''} ${code.length ? `if (M > 151.5 && M < 152.5) { ${code.join('\n')} }` : ''} }`;
  const single = look.traits.includes('oneeye') ? `if (WHO == ${at} && abs(m - 151.) < .5) { vec2 o = (inHead(${at}, inPerson(${at}, p)).xy - vec2(0, .006)) / .024; float s = length(o); INK = max(INK, max(.5 * step(s, .62), step(s, .34)) * (1. - step(length(o - vec2(-.2, .22)), .13))); }` : '';
  return code.length ? `${single} if (WHO == ${at} && m > 1.5 && m < 2.5) { vec3 e = inHead(${at}, inPerson(${at}, p)); ${code.join('\n')} }` : '';
}

// How far something rises above the head. The portrait moves back for it.
const TALL = { antlers: 0.27, hareears: 0.19, horns: 0.11, foxears: 0.07, antennae: 0.12, bubble: 0.1, crown: 0.05, broad: 0.08, straw: 0.08, turban: 0.04, beret: 0.03, knot: 0.05, curly: 0.05 };
export const tallOf = (look) => Math.max(0, isBeast(look) ? 0.04 + beastTall(look) : 0, ...[look.hat, look.hair, ...look.traits].map((w) => TALL[w] ?? 0));

export const oneHanded = (look) => ['grip', 'hang'].includes(HOLDS[look.holds]?.[0]);
export const shadeOf = (look) => (isBeast(look) ? beastShade(look) : SKIN[look.skin ?? 'light']);
export const isGhost = (look) => look.traits.includes('ghost');
export { isBeast };
export const shineOf = (look) => SHINES[look.holds];
export { ARMS };
