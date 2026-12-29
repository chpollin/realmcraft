// One person close to the viewer, each with the thing that belongs to them.
import { cast } from './people.js';
import { scene } from './scene.js';

const v3 = (v) => `vec3(${v.map((n) => n.toFixed(3)).join(', ')})`;

function portrait(name, { pose = {}, light = [-0.75, 1.75, 1.15], strong = 0.95, x = 0, things = '', lines = '', parts = '', ...rest }) {
  return scene({
    cam: [x, 1.47, 1.72], target: [x, 1.42, 0], fov: 2.3, far: 6, gain: 1.12, lightUv: [0.35, 0.6], main: [0.5 - x / 1.45, 0.66, 0.13, 0.24],
    cert: 'float CERT(vec3 p, float m) { return smoothstep(.98, 1.2, p.y + .05 * vn(p.xy * 9.)); }',
    people: [cast(name, pose)], things, lines, parts,
    light: `lamp(p, n, ${v3(light)}, ${strong.toFixed(2)}, 14.) + .09 * ao(p, n) * (.6 + .4 * n.y) + .07 * max(n.x, 0.) * (1. - max(n.z, 0.))`,
    ...rest,
  });
}
const held = 'q = inPerson(0, p);';

export const portraits = {
  gela: portrait('gela', {
    pose: { turn: -0.25, head: { turn: -0.05, nod: 0.04, tilt: 0.05 }, face: { look: [-0.2, 0] }, right: [[0.27, 1.06, 0.12], [0.1, 1.33, 0.27], 'fist'] },
    things: `${held} d = U(d, vec2(keys(q - vec3(.085, 1.305, .3)), 6.)); d = U(d, candle(p - vec3(-.42, 1.05, .25), .09));`,
    light: [-0.42, 1.36, 0.45], strong: 0.5,
  }),
  velten: portrait('velten', {
    pose: { turn: 0.32, head: { turn: 0.06, nod: -0.09 }, face: { look: [-0.35, 0] }, left: [[-0.27, 1.05, 0.12], [-0.13, 1.24, 0.3], 'fist'] },
    things: `${held} d = U(d, vec2(rope((q - vec3(-.13, 1.17, .33)).xzy * vec3(1., 1., 1.) * 1.35) / 1.35, 3.));`,
    light: [0.75, 1.42, 1.15], strong: 1.0, target: [0, 1.45, 0], fov: 2.2,
  }),
  kuna: portrait('kuna', {
    pose: { turn: 0.22, head: { turn: 0.05, nod: 0.1, tilt: -0.06 }, face: { look: [0, 0.1] }, left: [[-0.27, 1.04, 0.14], [-0.11, 1.16, 0.3], 'open'], right: [[0.27, 1.04, 0.14], [0.1, 1.17, 0.3], 'open'] },
    things: `${held} d = U(d, vec2(bowl(q - vec3(0, 1.255, .35), .1), 3.)); d = U(d, vec2(cyl(q - vec3(0, 1.225, .35), .078, .004), 1.));`,
  }),
  jost: portrait('jost', {
    pose: { turn: -0.2, head: { turn: 0.12, tilt: -0.07 }, face: { look: [0.25, 0.1] }, right: [[0.3, 1.08, 0.1], [0.2, 1.25, 0.27], 'fist'] },
    things: `${held} vec3 h = q - vec3(.195, 1.25, .31); h.xy *= rot(-.12); d = U(d, vec2(spade(-h + vec3(0, .72, 0)), 3.));`,
  }),
  trine: portrait('trine', {
    pose: { turn: 0.18, head: { turn: -0.1, tilt: 0.1, nod: -0.03 }, face: { look: [0.1, 0] }, left: [[-0.32, 1.06, 0.06], [-0.16, 1.02, 0.24], 'open'], right: [[0.31, 1.08, 0.08], [0.16, 1.2, 0.3], 'fist'] },
    things: `${held} vec3 h = q - vec3(.15, 1.2, .335); h.xy *= rot(.25); d = U(d, vec2(min(cap(h, vec3(0, -.14, 0), vec3(0, .16, 0), .011, .009), ell(h - vec3(0, .2, .01), vec3(.032, .045, .014))), 3.));`,
    light: [-0.6, 1.3, 0.9],
  }),
  ehrn: portrait('ehrn', {
    pose: { turn: -0.3, head: { turn: 0.05, nod: 0.08 }, face: { look: [-0.1, 0.35] }, left: [[-0.24, 1.05, 0.14], [-0.1, 1.13, 0.27], 'open'], right: [[0.24, 1.05, 0.14], [0.09, 1.16, 0.3], 'open'] },
    things: `${held} vec3 h = q - vec3(-.0, 1.2, .3); h.yz *= rot(.5); d = U(d, vec2(box(h, vec3(.085, .115, .022), .006), 6.)); d = U(d, vec2(box(h + vec3(-.004, 0, 0), vec3(.085, .108, .015), .002), 1.));`,
  }),

  // the ship
  ansa: portrait('ansa', {
    pose: { turn: 0.2, head: { turn: -0.05, nod: 0.06 }, face: { look: [0, 0] }, left: [[-0.28, 1.05, 0.14], [-0.12, 1.16, 0.31], 'open'], right: [[0.28, 1.05, 0.14], [0.11, 1.17, 0.31], 'open'] },
    things: `${held} vec3 h = q - vec3(0, 1.24, .36); h.yz *= rot(.35); d = U(d, vec2(box(h, vec3(.12, .085, .01), .004), 3.));`,
    lines: 'vec3 t = inPerson(0, p) - vec3(0, 1.24, .36); t.yz *= rot(.35); if (m > 2.5 && m < 3.5 && abs(t.z) < .02 && abs(t.x) < .1 && abs(t.y) < .075) INK = max(INK, .7 * ln(t.y - .035 * sin(t.x * 60.) * smoothstep(.1, .0, abs(t.x)) , .0016));',
  }),
  lio: portrait('lio', {
    pose: { turn: 0.35, head: { turn: 0.1, tilt: 0.16 }, face: { look: [-0.4, 0.25] }, right: [[0.32, 1.12, 0.06], [0.17, 1.4, 0.1], 'open'] },
    light: [-0.8, 1.7, 1.1],
  }),
  halvard: portrait('halvard', {
    pose: { turn: -0.28, head: { turn: 0.08, nod: 0.05 }, face: { look: [0.2, 0] }, right: [[0.31, 1.06, 0.12], [0.16, 1.2, 0.32], 'fist'] },
    things: `${held} vec3 h = q - vec3(.155, 1.2, .37); h.xy *= rot(-.2); float key = cap(h, vec3(0, -.16, 0), vec3(0, .15, 0), .013, .013); key = min(key, max(length(h.xy - vec2(0, .185)) - .042, max(abs(h.z) - .012, -box(h - vec3(0, .215, 0), vec3(.017, .04, .1), 0.)))); d = U(d, vec2(key, 3.));`,
  }),
  bo: portrait('bo', {
    pose: { turn: 0.25, head: { turn: -0.15, tilt: 0.05 }, face: { look: [0.1, 0] }, left: [[-0.31, 1.05, 0.12], [-0.14, 1.12, 0.31], 'open'], right: [[0.31, 1.05, 0.12], [0.09, 1.24, 0.31], 'open'] },
    things: `${held} vec3 h = q - vec3(-.02, 1.18, .4); float b = smin(cap(h, vec3(0, -.12, 0), vec3(0, .09, 0), .062, .062), cap(h, vec3(0, .15, 0), vec3(0, .18, 0), .02, .018), .04); d = U(d, vec2(b, 3.)); d = U(d, vec2(tor(h - vec3(0, .2, 0), .026, .008), 6.));`,
  }),
  nadir: portrait('nadir', { pose: { turn: -0.35, head: { turn: 0.12 }, face: { look: [0.3, 0] } }, light: [0.8, 1.7, 1.1] }),
  jun: portrait('jun', {
    pose: { turn: 0.15, head: { turn: -0.2, tilt: -0.1 }, face: { look: [0.35, 0.1] }, left: [[-0.27, 1.05, 0.12], [-0.1, 1.2, 0.3], 'open'] },
    things: `${held} vec3 h = q - vec3(-.09, 1.24, .35); float an = atan(h.x, h.z); for (int i = 0; i < 4; i++) { float a = float(i) * 1.6 + .3; vec3 e = vec3(.06 * cos(a), .1 + .02 * float(i), .06 * sin(a)); d = U(d, vec2(min(cap(h, vec3(0), e, .008, .005), ell(h - e * 1.12, vec3(.022, .012, .018))), 6.)); }`,
    lines: 'vec3 t = inPerson(0, p) - vec3(-.09, 1.24, .35); if (m > 5.5 && m < 6.5 && length(t - vec3(0, .08, 0)) < .13 && t.y > .01) red = .75;',
  }),

  // the city
  ilvy: portrait('ilvy', {
    pose: { turn: -0.22, head: { turn: 0.12 }, face: { look: [-0.35, 0.1] }, right: [[0.29, 1.06, 0.1], [0.14, 1.24, 0.3], 'fist'] },
    things: `${held} vec3 h = q - vec3(.13, 1.17, .34); d = U(d, vec2((ell(h, vec3(.055, .13, .03)) + .01 * sin(h.x * 80. + h.y * 24.)) * .7, 1.));`,
  }),
  corvin: portrait('corvin', {
    pose: { turn: 0.25, head: { nod: 0.05 }, face: { look: [-0.2, 0] }, left: [[-0.3, 1.06, 0.12], [-0.12, 1.2, 0.3], 'open'], right: [[0.3, 1.06, 0.12], [0.12, 1.24, 0.3], 'fist'] },
    things: `${held} float wire = 1e3; for (int i = 0; i < 3; i++) wire = min(wire, tor((q - vec3(.12, 1.19 - .012 * float(i), .34 + .012 * float(i))).xzy, .085 + .008 * float(i), .005)); d = U(d, vec2(wire, 6.));`,
  }),
  menga: portrait('menga', {
    pose: { turn: 0.2, head: { turn: -0.05 }, face: { look: [0, 0] }, left: [[-0.27, 1.05, 0.13], [-0.1, 1.14, 0.3], 'open'], right: [[0.27, 1.05, 0.13], [0.09, 1.2, 0.33], 'open'] },
    things: `${held} vec3 h = q - vec3(-.01, 1.24, .37); d = U(d, vec2(cyl(h, .05, .08) - .006, 1.)); d = U(d, vec2(cyl(h - vec3(0, .095, 0), .054, .012), 6.));`,
    lines: 'vec3 t = inPerson(0, p) - vec3(-.01, 1.24, .37); if (m < 1.5 && length(t) < .12) red = .6 * smoothstep(.06, .02, length(t.xy * vec2(1., .7)));',
  }),
  tove: portrait('tove', { pose: { turn: -0.3, head: { turn: 0.15, tilt: -0.06 }, face: { look: [0.2, 0] } } }),
  rasul: portrait('rasul', { pose: { turn: 0.3, head: { turn: -0.05 }, face: { look: [-0.3, 0] } }, light: [0.8, 1.65, 1.1] }),
  ondine: portrait('ondine', {
    pose: { turn: -0.2, head: { turn: 0.1, nod: -0.04 }, face: { look: [0, 0.1] }, right: [[0.27, 1.05, 0.13], [0.09, 1.16, 0.3], 'open'], left: [[-0.27, 1.05, 0.13], [-0.09, 1.16, 0.3], 'open'] },
    things: `${held} vec3 h = q - vec3(0, 1.26, .35); h.yz *= rot(.3); d = U(d, vec2(box(h, vec3(.085, .115, .003), .001), 1.));`,
    lines: 'vec3 t = inPerson(0, p) - vec3(0, 1.26, .35); t.yz *= rot(.3); if (m < 1.5 && abs(t.z) < .01 && abs(t.x) < .07 && abs(t.y) < .1) INK = max(INK, .6 * ln((fract(t.y / .02) - .5) * .02, .0012) * step(.3, vn(vec2(t.x * 90., floor(t.y / .02) * 7.))));',
  }),
};
