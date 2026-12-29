// The ship of „Die zweite Luft“.
import { cast } from './people.js';
import { scene } from './scene.js';

// `open` is the hatch, `grow` how far the thing in the hull has come, from 0 to 1.
const SHIP = (open, grow) => `
const float OPEN = ${open.toFixed(1)}, GROW = ${grow.toFixed(2)};
float veins(vec3 p) {
  float an = atan(p.x, p.y - 1.1), a = an * 2.2 + .5 * sin(p.z * 2.3 + an) + 1.2 * fbm(vec2(an * 2., p.z * 1.5));
  float v = abs(fract(a) - .5) * 2., w = abs(fract(an * 3.1 - .7 * sin(p.z * 3.) + fbm(p.zy * 2.)) - .5) * 2.;
  return max(smoothstep(.8, 1., 1. - v), .7 * smoothstep(.8, 1., 1. - w));
}`;
const HULL = `
  vec3 c = p - vec3(0, 1.1, 0);
  float r = length(c.xy * vec2(.94, 1.));
  float hull = min(1.42 - r, max(1.31 - r, abs(mod(p.z + .45, .95) - .475) - .055));
  if (GROW > 0.) hull -= GROW * .085 * veins(p);
  d = U(d, vec2(hull * .8, 3.));
  d = U(d, vec2(p.y - .02 - .012 * step(.42, abs(fract(p.x * 6.) - .5)) - .012 * step(.42, abs(fract(p.z * 6.) - .5)), 5.));
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    d = U(d, vec2(min(length(vec2(p.x + 1.17 - .05 * f, p.y - 1.55 - .13 * f)) - .038, length(vec2(p.x - 1.2 + .06 * f, p.y - 1.5 - .14 * f)) - .034), 3.));
  }`;
const BULKHEAD = `
  float bh = max(box(p - vec3(0, 1.1, -1.55), vec3(2., 2., .12), 0.), .7 - length(p.xy - vec2(0, 1.12)));
  if (GROW > 0.) bh -= GROW * .07 * veins(vec3(p.xy, length(p.xy - vec2(0, 1.12)) * 1.5));
  d = U(d, vec2(bh * .8, 3.));
  vec3 h = p - vec3(0, 1.12, -1.42);
  d = U(d, vec2(tor(h.xzy, .75, .06), 3.));
  float turn = (fract(atan(h.x, h.y) * 16. / 6.2832) - .5) * 6.2832 / 16. * .86;
  d = U(d, vec2(length(vec3(turn, length(h.xy) - .86, h.z)) - .028, 6.));`;
const GREEN = `
  if (GROW > 0. && m > 2.5 && m < 3.5 && p.y > .05) {
    float g = WALL veins(length(p.xy - vec2(0, 1.1)) < 1.2 && p.z < -1.3 ? vec3(p.xy, length(p.xy - vec2(0, 1.12)) * 1.5) : p);
    red = .9 * GROW * smoothstep(.25, .8, g);
    growth = .25 * g * GROW;
  }`;

const base = {
  cam: [0.05, 1.45, 2.35], target: [0.02, 1.12, -1.4], fov: 1.22, far: 16, gain: 0.95, lightUv: [0.5, 0.6], main: [0.5, 0.52, 0.14, 0.3],
};
export const ship = {
  schiff: scene({
    ...base,
    parts: `${SHIP(0, 0)}\nconst vec3 LP = vec3(-.5, 1.95, 1.9);`,
    cert: 'float CERT(vec3 p, float m) { return m > 2.5 && m < 3.5 && p.z > -1.1 ? mix(.5, .12, smoothstep(-.8, 1.3, p.z)) : 1.; }',
    people: [
      cast('ansa', { at: [-0.12, 0, 0.1], turn: 0.05, head: { nod: 0.04 }, face: { look: [0, -0.1] }, left: [[-0.3, 1.02, 0.1], [-0.12, 1.12, 0.32], 'open'], right: [[0.3, 1.02, 0.1], [0.12, 1.12, 0.32], 'open'] }),
      cast('lio', { at: [0.74, 0, -0.62], turn: -2.2, head: { turn: 0.75 }, face: { look: [0.4, 0] }, left: [[-0.27, 1.12, 0.22], [-0.17, 1.2, 0.5], 'fist'], right: [[0.27, 1.08, 0.22], [0.1, 1.05, 0.5], 'fist'] }),
      cast('nadir', { at: [-0.98, 0, 0.0], turn: 0.55, face: { look: [0.3, 0] }, right: [[0.27, 1.05, 0.14], [0.18, 1.22, 0.4], 'fist'], left: [[-0.28, 1.0, 0.08], [-0.22, 0.85, 0.24], 'fist'] }),
    ],
    things: `${HULL}${BULKHEAD}
  float disc = min(cyl(h.xzy - vec3(0, .02, 0), .7, .05) - .01, min(box(h - vec3(0, 0, .05), vec3(.05, .66, .03), .01), box(h - vec3(0, 0, .05), vec3(.66, .05, .03), .01)));
  d = U(d, vec2(disc, 3.));
  vec3 w = h - vec3(.12, 0, .26); w.xy *= rot(.35);
  float wheel = min(tor(w.xzy, .27, .024), min(cap(w, vec3(-.26, 0, 0), vec3(.26, 0, 0), .016, .016), cap(w, vec3(0, -.26, 0), vec3(0, .26, 0), .016, .016)));
  d = U(d, vec2(min(wheel, cap(w, vec3(0, 0, -.2), vec3(0, 0, .02), .04, .045)), 6.));
  q = inPerson(0, p) - vec3(0, 1.17, .37); q.yz *= rot(.6);
  d = U(d, vec2(box(q, vec3(.125, .09, .01), .004), 3.));
  q = inPerson(2, p) - vec3(.18, 1.22, .44);
  d = U(d, vec2(min(cap(q, vec3(0, -.09, -.02), vec3(0, .07, 0), .02, .02), cap(q, vec3(0, .07, 0), vec3(-.01, .11, .13), .013, .009)), 6.));
  q -= vec3(-.01, .13, .2); q.yz *= rot(-.25);
  d = U(d, vec2(ell(q, vec3(.018, .018, .085)), 4.));`,
    lines: `
  vec3 t = inPerson(0, p) - vec3(0, 1.17, .37); t.yz *= rot(.6);
  if (m > 2.5 && m < 3.5 && abs(t.z) < .02 && abs(t.x) < .12) INK = max(INK, .7 * ln((fract(t.y / .03) - .5) * .03, .0015) * step(abs(t.x), .09 - .05 * h1(floor(t.y / .03))));`,
    light: 'lamp(p, n, LP, 2.1, 12.) + .17 * ao(p, n)',
    sky: 'vec4(.2, 0., 0., 0.)',
  }),

  rumpf: scene({
    ...base, target: [0.02, 1.08, -1.4], fov: 1.15,
    parts: `${SHIP(1, 1)}\nconst vec3 LP = vec3(-.1, 2.05, .8);\nfloat growth = 0.;`,
    cert: 'float CERT(vec3 p, float m) { return m > 2.5 && m < 3.5 && p.z > -1.1 ? mix(.5, .12, smoothstep(-.8, 1.3, p.z)) + .35 : 1.; }',
    people: [
      cast('ansa', { at: [-0.62, 0, 0.12], turn: 0.5, head: { nod: 0.05 }, face: { look: [0.4, 0.1] }, right: [[0.3, 1.1, 0.16], [0.34, 1.2, 0.46], 'open'], left: [[-0.28, 1.0, 0.1], [-0.12, 1.04, 0.3], 'fist'] }),
      cast('lio', { at: [0.78, 0, -0.25], turn: -0.5, head: { tilt: 0.12 }, face: { lids: 0, brow: 0.5, mouth: 0.35 }, right: [[0.3, 1.24, 0.1], [0.4, 1.5, 0.16], 'open'], left: [[-0.27, 1.0, 0.1], [-0.16, 0.92, 0.3], 'open'] }),
      cast('jun', { at: [0.0, 0, -2.1], turn: 0, face: { look: [0, 0] }, left: [[-0.32, 1.06, 0.06], [-0.4, 0.92, 0.22], 'open'], right: [[0.32, 1.06, 0.06], [0.4, 0.95, 0.22], 'open'] }),
    ],
    things: `${HULL}${BULKHEAD}
  d = U(d, vec2(4.4 + p.z, 3.));
  q = p - vec3(1.02, 1.12, -1.05); q.xz *= rot(1.25);
  d = U(d, vec2(cyl(q.xzy, .68, .045) - .01, 3.));`,
    lines: GREEN.replace('WALL', ''),
    light: 'lamp(p, n, LP, .95, 12.) + 1.9 * max(dot(n, normalize(vec3(.1, 1.5, -3.6) - p)), 0.) * shadow(p + n * .01, vec3(.1, 1.5, -3.6), 10.) / (.5 + .28 * dot(vec3(.1, 1.5, -3.6) - p, vec3(.1, 1.5, -3.6) - p)) + .17 * ao(p, n) + growth',
    sky: 'vec4(.2, 0., 0., 0.)',
  }),

  // The stores of the ship: bottles of air, and the bunk where somebody listens to the wall.
  luft: scene({
    cam: [0, 1.4, 2.5], target: [0.02, 1.0, 0], fov: 1.32, far: 16, gain: 0.95, main: [0.3, 0.52, 0.13, 0.26],
    parts: SHIP(0, 0.45) + '\nfloat growth = 0.;',
    cert: 'float CERT(vec3 p, float m) { return m > 2.5 && m < 3.5 && p.z > -.9 ? .3 : 1.; }',
    people: [cast('bo', { at: [-0.72, 0, 0.05], turn: 0.75, head: { turn: -0.35 }, face: { look: [-0.2, 0] }, right: [[0.32, 1.04, 0.2], [0.2, 1.12, 0.46], 'open'], left: [[-0.3, 1.0, 0.1], [-0.12, 1.02, 0.3], 'fist'] })],
    things: `${HULL}
  float back = p.z + 1.15 - GROW * .06 * veins(vec3(p.x, 1.9, p.y * 1.3));
  d = U(d, vec2(back * .8, 3.));
  for (int i = 0; i < 7; i++) {
    float f = float(i), k = step(3.5, f);
    q = p - vec3(-.12 + .31 * mod(f, 4.) + .15 * k, .1 + .06 * h1(f), -.72 + .5 * k);
    if (i == 6) { q = p - vec3(1.02, .16, .35); q.xy *= rot(1.5); q.yz *= rot(.3); }
    float bottle = smin(cap(q, vec3(0, .08, 0), vec3(0, .62, 0), .115, .115), cap(q, vec3(0, .7, 0), vec3(0, .8, 0), .035, .03), .06);
    d = U(d, vec2(max(bottle, -q.y), i > 4 ? 8. : 1.));
    d = U(d, vec2(min(tor(q - vec3(0, .83, 0), .042, .012), cap(q, vec3(0, .78, 0), vec3(0, .84, 0), .022, .022)), 6.));
  }
  d = U(d, vec2(box(p - vec3(.45, .5, -1.0), vec3(.85, .03, .04), .01), 6.));`,
    lines: `${GREEN.replace('WALL', 'p.z < -1. ? veins(vec3(p.x, 1.9, p.y * 1.3)) :')}
  if (m < 1.5 && p.x > -.35 && p.y < .75 && p.z < .1) INK = max(INK, max(ln(p.y - .52, .003), ln(p.y - .25, .003)) * .7);`,
    light: 'lamp(p, n, vec3(-.5, 2.05, 1.2), 1.7, 12.) + .14 * ao(p, n) + growth',
    sky: 'vec4(.2, 0., 0., 0.)',
  }),
};
