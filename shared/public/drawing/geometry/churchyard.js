// The churchyard of „Die Glocke unter der Erde“.
import { cast } from './people.js';
import { near, scene } from './scene.js';

const HALF = 1.5708;
const SNOW = 'd = U(d, vec2((p.y - .05 * fbm(p.xz * 1.6)) * .85, 5.));';
const DAY = '.95 * sun(p, n, normalize(vec3(-.62, .42, .66)), 9.) + .22 * ao(p, n) * (.6 + .4 * n.y)';
const lying = (x, y, z) => ({ at: [x, y, z], turn: HALF, pitch: HALF }); // on the back, head to the left, feet at x

const inside = {
  beinhaus: scene({
    cam: [0.12, 1.42, 2.75], target: [0.02, 0.98, 0], fov: 1.42, gain: 1, lightUv: [0.52, 0.45], main: [0.52, 0.42, 0.2, 0.14],
    cert: `float CERT(vec3 p, float m) {
      if (p.z < -1.35) return mix(.75, .16, smoothstep(.3, 1.9, abs(p.x - .15) + .35 * max(p.y - 1.3, 0.)));
      return p.y < .7 && p.z > .6 ? .4 : abs(p.x) > 1.9 || p.y > 2.15 ? .12 : 1.;
    }`,
    people: [
      cast('velten', { at: [-0.86, 0, 0.42], turn: 0.5, lean: 0.12, head: { nod: 0, turn: 0.05 }, face: { look: [0.5, -0.4] },
        left: [[-0.27, 1.02, 0.16], [-0.12, 0.95, 0.5], 'open'], right: [[0.27, 1.02, 0.18], [0.17, 0.95, 0.52], 'open'] }),
      cast('man', { ...lying(1.12, 0.8, -0.46), cloth: 1, hat: 'none', hair: 'short', beard: 0.3, head: { turn: -0.8, nod: -0.15 }, face: { brow: 0.9, lids: 0.8, gaunt: 1.1, look: [-0.3, 0] },
        left: [[-0.27, 1.05, 0.05], [-0.16, 0.92, 0.17], 'open'], right: [[0.27, 1.05, 0.05], [0.14, 0.95, 0.18], 'open'] }),
      cast('kuna', { at: [0.66, 0, -0.02], turn: -0.95, pose: 'sit', lean: 0.18, head: { nod: 0.06, turn: 0.15 }, face: { look: [-0.4, -0.4] },
        left: [[-0.26, 0.75, 0.2], [-0.05, 0.78, 0.44], 'open'], right: [[0.26, 0.72, 0.2], [0.09, 0.78, 0.46], 'open'] }),
      cast('gela', { at: [1.3, 0, -1.3], turn: -0.4, head: { nod: 0.05 }, face: { look: [-0.4, -0.1] }, left: [[-0.26, 1.05, 0.12], [-0.08, 1.2, 0.27], 'fist'] }),
    ],
    parts: `
const vec3 LP = vec3(.1, 1.17, .95);
vec2 bones(vec3 p) {
  if (p.z > -1.27) return vec2(p.z + 1.5, 3.);
  vec2 g = p.xy, c = vec2(.215, .235);
  float row = floor(g.y / c.y);
  g.x += mod(row, 2.) * .107;
  vec2 id = vec2(floor(g.x / c.x), row);
  vec3 q = vec3((fract(g / c) - .5) * c, p.z + 1.62);
  q.xz *= rot((h2(id) - .5) * .9);
  q.xy *= rot((h2(id + 3.) - .5) * .5);
  q.z -= (h2(id + 7.) - .5) * .05;
  return vec2(min(skull(q * .92) / .92 * .75, p.z + 1.68), 2.);
}`,
    things: `
  d = U(d, vec2(p.y - .012 * vn(p.xz * 5.), 5.));
  vec2 w = bones(p);
  float arch = min(box(p - vec3(1.32, .75, -1.6), vec3(.38, .85, .9), 0.), max(length(p.xy - vec2(1.32, 1.6)) - .38, abs(p.z + 1.6) - .9));
  float frame = min(box(p - vec3(1.32, .75, -1.5), vec3(.5, .87, .14), .02), max(length(p.xy - vec2(1.32, 1.6)) - .5, abs(p.z + 1.5) - .14));
  w = U(w, vec2(frame, 3.));
  w.x = max(w.x, -arch);
  d = U(d, w);
  d = U(d, vec2(min(2.35 + p.x, 2.2 - p.x), 3.));
  float vault = length(vec2(p.x * .62, p.y - 1.05));
  d = U(d, vec2(min(1.62 - vault, max(1.54 - vault, abs(abs(p.z + .35) - .55) - .09)) * .8, 3.));
  d = U(d, vec2(box(p - vec3(-.15, .86, 1.), vec3(1.02, .035, .33), .012), 3.));
  q = p - vec3(-.15, .42, 1.); q.xz = abs(q.xz);
  d = U(d, vec2(box(q - vec3(.92, 0, .25), vec3(.04, .42, .04), .008), 3.));
  q = p - vec3(-.3, .985, 1.12); q.xy *= rot(1.35); q.yz *= rot(.35);
  d = U(d, vec2(funnel(q + vec3(0, .12, 0)), 3.));
  d = U(d, vec2(rope(p - vec3(.45, .9, 1.08)), 3.));
  d = U(d, candle(p - vec3(.1, .895, .95), .055));
  d = U(d, vec2(box(p - vec3(.18, .64, -.5), vec3(.95, .03, .3), .01), 3.));
  q = p - vec3(.18, .31, -.5); q.xz = abs(q.xz);
  d = U(d, vec2(box(q - vec3(.8, 0, .22), vec3(.03, .32, .03), .005), 3.));
  q = inPerson(2, p); d = U(d, vec2(bowl(q - vec3(.02, .85, .52), .075), 3.));
  q = inPerson(3, p); d = U(d, vec2(keys(q - vec3(-.07, 1.175, .3)), 3.));`,
    lines: `
  if (m > 2.5 && m < 3.5 && p.y > .8 && p.y < .93 && p.z > .6) INK = max(INK, .35 * smoothstep(.75, .95, vn(vec2(p.x * 3., p.z * 70.))));
  if (m < 1.5) red = smoothstep(.13, .06, length((p - vec3(.42, .95, -.36)) * vec3(.6, 1., 1.)) + .03 * vn(p.xy * 40.));
  if (m > 4.5 && m < 5.5) red = smoothstep(.16, .1, length((p.xz - vec2(.5, -.1)) * vec2(1., 1.4)) + .05 * vn(p.xz * 22.));
  red *= .9;`,
    light: `lamp(p, n, LP, .95, 22.) + (p.z < -.95 && p.x > .75 ? .5 * max(dot(n, normalize(vec3(-.5, .3, .8))), 0.) : 0.)
    + .35 * max(dot(n, normalize(vec3(1.32, 1.5, -3.) - p)), 0.) * shadow(p + n * .004, vec3(1.32, 1.5, -2.6), 12.) + .1 * ao(p, n) * (.5 + .5 * n.y)`,
  }),

  topf: scene({
    cam: [0.05, 1.5, 2.55], target: [0.02, 1.02, 0], fov: 1.55, lightUv: [0.45, 0.3], main: [0.52, 0.66, 0.12, 0.2],
    cert: `float CERT(vec3 p, float m) { return p.z < -1.2 ? .75 * ${near(0.5, 1.2, -1.4, 0.5, 2.1)} : p.y < .35 ? .6 : 1.; }`,
    people: [
      cast('trine', { at: [0.1, 0, -0.42], turn: -0.08, lean: 0.16, head: { nod: 0.02, tilt: 0.09 }, face: { look: [0, 0.05] },
        left: [[-0.3, 1.02, 0.18], [-0.2, 1.08, 0.5], 'fist'], right: [[0.33, 1.02, 0.25], [0.3, 1.1, 0.66], 'open'] }),
      cast('hooded', { at: [-1.02, 0, -0.35], turn: 0.75, pose: 'sit', lean: 0.35, head: { nod: 0.5 }, face: { look: [0, -0.8], lids: 0.45 }, left: [[-0.26, 0.72, 0.2], [-0.05, 0.66, 0.42], 'open'] }),
      cast('youth', { at: [1.12, 0, -0.5], turn: -0.75, pose: 'sit', lean: 0.3, head: { nod: 0.5 }, face: { look: [0, -0.8], lids: 0.45 }, left: [[-0.26, 0.72, 0.2], [-0.05, 0.68, 0.42], 'open'] }),
      cast('ehrn', { at: [0.92, 0, -1.55], turn: -0.3, head: { nod: 0.06 }, face: { look: [-0.4, -0.2] } }),
    ],
    things: `
  d = U(d, vec2(p.y - .012 * vn(p.xz * 5.), 5.));
  float wall = p.z + 1.85 + .015 * smoothstep(.02, 0., joints(p.xy, vec2(.6, .34)));
  float arch = min(box(p - vec3(.95, .85, -1.85), vec3(.42, .95, .5), 0.), max(length(p.xy - vec2(.95, 1.8)) - .42, abs(p.z + 1.85) - .5));
  d = U(d, vec2(max(wall, -arch), 3.));
  d = U(d, vec2(p.z + 3.4, 3.));
  q = p - vec3(-.18, .62, .22);
  float pot = max(abs(ell(q, vec3(.27, .23, .27))) - .012, q.y - .12);
  pot = min(pot, tor(q - vec3(0, .125, 0), .245, .016));
  d = U(d, vec2(pot, 6.));
  d = U(d, vec2(cyl(q - vec3(0, .06, 0), .24, .01), 8.));
  d = U(d, vec2(tor((q - vec3(0, .1, 0)).xzy * vec3(1, 1, .72), .255, .007), 6.));
  d = U(d, vec2(cap(p, vec3(-.18, 1.05, .22), vec3(-.18, 2.6, .22), .008, .008), 6.));
  d = U(d, vec2(cap(inPerson(0, p), vec3(-.2, 1.12, .54), vec3(-.22, .66, .62), .012, .01), 3.));
  for (int i = 0; i < 5; i++) { float a = float(i) * 1.26; vec3 f = vec3(cos(a), 0, sin(a)); d = U(d, vec2(cap(p - vec3(-.18, .1, .22), f * .36, -f * .02 + vec3(0, .09, 0), .038, .03), 3.)); }
  for (int i = 0; i < 5; i++) { float a = float(i) * 1.35 + .4; q = p - vec3(-.18 + .15 * cos(a), .27, .26 + .13 * sin(a)); q.x += .02 * sin(q.y * 25. + a); d = U(d, vec2(ell(q, vec3(.042, .15 - .02 * float(i % 2), .042)), 4.)); }
  q = inPerson(0, p) - vec3(.3, 1.19, .73);
  d = U(d, vec2(bowl(q, .088), 3.));
  d = U(d, vec2(cyl(q + vec3(0, .022, 0), .072, .003), 8.));`,
    lines: 'if (m > 2.5 && m < 3.5 && p.z < -1.6) INK = max(INK, .5 * smoothstep(.02, .006, joints(p.xy, vec2(.6, .34))));',
    light: `lamp(p, n, vec3(-.18, .5, .75), .75, 8.) + lamp(p, n, vec3(-.9, 1.9, 1.7), 1.7, 12.) + .1 * ao(p, n) + .06 * float(p.z < -1.)`,
  }),

  gruft: scene({
    cam: [0.02, 1.62, 3.1], target: [0.02, 0.68, -0.2], fov: 1.5, lightUv: [0.42, 0.5], main: [0.27, 0.5, 0.14, 0.3],
    cert: 'float CERT(vec3 p, float m) { return p.y > 1.45 && m > 2.5 && m < 3.5 ? .2 : abs(p.x) > 1.95 ? .2 : p.z < -1.05 && m > 2.5 ? mix(.8, .3, smoothstep(.4, 1.9, abs(p.x))) : 1.; }',
    people: [cast('gela', { at: [-0.92, 0, -0.1], turn: 0.75, pose: 'kneel', lean: 0.1, head: { nod: 0.14, turn: -0.15 }, face: { look: [0.3, -0.2] },
      right: [[0.2, 0.78, 0.26], [0.0, 0.72, 0.52], 'open'], left: [[-0.26, 0.68, 0.12], [-0.12, 0.62, 0.32], 'open'] })],
    parts: 'const vec3 LP = vec3(-.02, .72, .95);',
    things: `
  d = U(d, vec2(p.y - .015 * vn(p.xz * 5.), 5.));
  float j = joints(p.xy, vec2(.54, .32)), vault = length(vec2(p.x * .72, p.y - .5));
  d = U(d, vec2((p.z + 1.3 + .02 * smoothstep(.02, 0., j) - .02 * vn(p.xy * 6.)) * .8, 3.));
  d = U(d, vec2(min(1.5 - vault, max(1.43 - vault, abs(abs(p.z + .2) - .7) - .08)) * .8, 3.));
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    vec3 o = i < 4 ? vec3(-.42 + .47 * f, 0., -.88 + .08 * h1(f)) : vec3(-.18 + .5 * (f - 4.), .47, -.92);
    q = p - o; q.xz *= rot((h1(f + 3.) - .5) * .7); q.xy *= rot((h1(f + 8.) - .5) * .16);
    d = U(d, vec2(sack(q, f), 1.));
  }
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    q = p - vec3(1.02 + .32 * f - .45 * step(1.5, f), .035 + .012 * f, .25 + .3 * h1(f + 2.) - .1 * f); q.xz *= rot(f * 1.3 + .4);
    float empty = ell(q, vec3(.27, .045, .18)) + .022 * sin(q.x * 16. + f) * sin(q.z * 21.);
    d = U(d, vec2(smin(empty, ell(q - vec3(.27, 0, .02), vec3(.09, .025, .06)), .05) * .6, 1.));
  }
  d = U(d, vec2(box(p - vec3(-.02, .13, .82), vec3(.17, .13, .14), .03) + .012 * vn(p.xy * 9.), 3.));
  d = U(d, candle(p - vec3(-.02, .255, .82), .06));`,
    lines: 'if (m < 1.5 && p.z < -.5 && p.x > -.75) INK = max(INK, .3 * smoothstep(.9, 1., sin(p.y * 70. + 6. * vn(p.xy * 8.))) * smoothstep(.62, .8, vn(p.xy * 7.)));',
    light: 'lamp(p, n, LP, 1.7, 16.) + .1 * ao(p, n) * (.6 + .4 * n.y)',
  }),
};

// The wall of the churchyard with its gate at x, seen from inside at the depth z.
const wallWithGate = (x, z, half, high = 1.75) => `
  float top = ${high.toFixed(2)} + .16 * vn(vec2(p.x * 2.2, 1.)) + .08 * vn(vec2(p.x * 7., 4.));
  q = p - vec3(${x}, 0, ${z});
  float wall = box(q - vec3(0, top * .5 - .3, 0), vec3(16., top * .5 + .3, .26), .03) + .02 * vn(p.xy * 7.);
  wall = max(wall, -box(q - vec3(0, 1., 0), vec3(${half}, 3., 1.), 0.)) * .85;
  q.x = abs(q.x);
  wall = min(wall, box(q - vec3(${half} + .16, 1.15, 0), vec3(.2, 1.35, .34), .03));
  wall = min(wall, box(q - vec3(0, 2.5, 0), vec3(${half} + .55, .12, .42), .03));
  d = U(d, vec2(wall, 3.));`;
const stones = (z) => `if (m > 2.5 && m < 3.5 && abs(p.z - (${z})) < .4) INK = max(INK, .5 * smoothstep(.018, .005, joints(p.xy, vec2(.52, .3))) * step(.3, vn(p.xy * 3.)));`;
const church = (x, z) => `
  q = p - vec3(${x}, 0, ${z}); q.xz *= rot(.32);
  float c = box(q - vec3(0, 2., 0), vec3(1.9, 2.2, 4.), .02);
  vec3 r = q - vec3(0, 4.1, 0);
  c = min(c, max(dot(vec2(abs(r.x), r.y), normalize(vec2(1.25, 1.))) - 1.62, max(abs(r.z) - 4.25, -r.y - .05)) * .9);
  vec3 to = q - vec3(0, 0, 5.);
  c = min(c, box(to - vec3(0, 3.6, 0), vec3(1.25, 3.8, 1.25), .02));
  vec3 b = abs(to - vec3(0, 6.3, 0)); if (b.x < b.z) b.xz = b.zx;
  c = max(c, -box(b - vec3(1.25, 0, 0), vec3(.5, .6, .32), 0.));
  vec3 sp = to - vec3(0, 7.4, 0);
  c = min(c, max(max(abs(sp.x), abs(sp.z)) * .93 + sp.y * .36 - 1.33, -sp.y) * .9);
  d = U(d, vec2(c, 3.));`;
const graves = (count, z0, depth, spread) => `
  for (int i = 0; i < ${count}; i++) {
    float f = float(i);
    vec3 o = vec3((f - ${(count / 2).toFixed(1)}) * ${spread} + .5 * h1(f + 2.), 0, ${z0} - ${depth} * h1(f * 3.1 + 1.));
    q = p - o; q.xz *= rot((h1(f + 9.) - .5) * .9); q.xy *= rot((h1(f * 7.) - .5) * .35);
    d = U(d, vec2(gravestone(q, mod(f, 2.)), 3.));
  }`;

const outside = {
  brunnen: scene({
    cam: [0, 1.5, 2.9], target: [0.02, 1.12, 0], fov: 1.62, far: 40, snow: 0.7, main: [0.57, 0.66, 0.1, 0.2],
    cert: `float CERT(vec3 p, float m) { return m > 4.5 && m < 5.5 ? ${near(0, 0, 0.3, 1.2, 3.4)} : p.z < -2.2 ? .5 : p.z < -.9 ? .75 : 1.; }`,
    people: [
      cast('man', { at: [-0.98, 0, 0.75], turn: 1.0, head: { nod: 0.42, turn: 0.12 }, face: { look: [0, -0.8], lids: 0.6, brow: 0.5 }, right: [[0.24, 1.02, 0.16], [0.08, 1.1, 0.4], 'open'], left: [[-0.27, 1.0, 0.02], [-0.25, 0.78, 0.14], 'open'] }),
      cast('kuna', { at: [0.22, 0, 0.1], turn: -0.2, head: { nod: 0.02, turn: -0.1 }, face: { look: [-0.5, 0] }, left: [[-0.27, 1.02, 0.14], [-0.08, 0.98, 0.26], 'open'], right: [[0.27, 1.02, 0.14], [0.07, 1.0, 0.28], 'open'] }),
      cast('ehrn', { at: [1.22, 0, 0.0], turn: -0.75, head: { nod: 0.05 }, face: { brow: -0.2 }, left: [[-0.24, 1.18, 0.24], [-0.16, 1.32, 0.56], 'open'], right: [[0.25, 1.0, 0.1], [0.16, 0.95, 0.24], 'open'] }),
      cast('hooded', { at: [-0.38, 0, -1.25], turn: 0.2, face: { look: [0.4, 0] } }),
      cast('woman', { at: [0.78, 0, -1.2], turn: -0.3, face: { look: [-0.4, 0] } }),
      cast('oldman', { at: [1.75, 0, -1.0], turn: -0.6 }),
      cast('youth', { at: [-1.7, 0, -0.75], turn: 0.6 }),
    ],
    things: `
  ${SNOW}
  q = p - vec3(-.42, 0, -.3);
  float a = atan(q.x, q.z), round = length(q.xz);
  d = U(d, vec2(max(abs(round - .36) - .08, abs(q.y - .36) - .4) + .012 * vn(vec2(a * 6., q.y * 8.)), 3.));
  q.x = abs(q.x);
  d = U(d, vec2(box(q - vec3(.44, .95, 0), vec3(.035, .95, .035), .006), 3.));
  d = U(d, vec2(cap(p, vec3(-.92, 1.75, -.3), vec3(.08, 1.75, -.3), .045, .045), 3.));
  d = U(d, vec2(cap(p, vec3(-.42, 1.75, -.25), vec3(-.42, .98, -.25), .007, .007), 6.));
  q = p - vec3(-.42, .88, -.25);
  d = U(d, vec2(max(abs(cone(q + vec3(0, .1, 0), .075, .1, .2)) - .006, q.y - .1), 3.));
  q = inPerson(0, p) - vec3(.08, 1.155, .48);
  d = U(d, vec2(ell(q, vec3(.066, .05, .06)) + .01 * vn(q.xy * 40.), 3.));
  float top = 1.7 + .2 * vn(vec2(p.x * 2., 3.));
  d = U(d, vec2(box(p - vec3(0, top * .5, -3.4), vec3(7., top * .5, .25), .03) + .02 * vn(p.xy * 7.), 3.));`,
    lines: `
  if (m > 2.5 && m < 3.5) {
    vec3 v = p - vec3(-.42, 0, -.3);
    if (length(v.xz) < .5 && p.y < .78) INK = max(INK, .6 * smoothstep(.014, .004, joints(vec2(atan(v.x, v.z) * .42, p.y), vec2(.26, .19))));
  }
  ${stones('-3.4')}`,
    light: DAY,
  }),

  abgabe: scene({
    cam: [0, 1.52, 2.7], target: [0.02, 1.2, 0], fov: 1.72, far: 40, snow: 0.7, main: [0.66, 0.68, 0.12, 0.22],
    cert: 'float CERT(vec3 p, float m) { return m > 4.5 && m < 5.5 ? .5 : p.z < -2.6 ? .55 : p.z < -.7 && abs(p.x) > 1.5 ? .4 : 1.; }',
    people: [
      cast('soldier', { at: [0.6, 0, 0.35], turn: -0.62, head: { turn: 0.15, tilt: 0.05 }, face: { look: [-0.3, 0] }, left: [[-0.27, 1.06, 0.18], [-0.13, 1.16, 0.44], 'open'], right: [[0.29, 1.03, 0.1], [0.12, 1.12, 0.36], 'open'] }),
      cast('gela', { at: [-0.72, 0, 0.45], turn: 0.7, head: { turn: 0, nod: -0.03 }, face: { look: [0.35, 0.05] }, right: [[0.24, 1.0, 0.16], [0.02, 1.08, 0.3], 'fist'], left: [[-0.26, 1.0, 0.12], [-0.08, 1.02, 0.3], 'open'] }),
      cast('soldier', { at: [-0.12, 0, -2.0], turn: 0.05, hat: 'broad', beard: 0.6, cloth: 8, right: [[0.28, 1.05, 0.1], [0.27, 1.25, 0.26], 'fist'] }),
      cast('soldier', { at: [0.42, 0, -2.7], turn: -0.1, beard: 0.3, hat: 'cap', cloth: 6, right: [[0.28, 1.05, 0.1], [0.27, 1.25, 0.26], 'fist'] }),
      cast('soldier', { at: [-0.62, 0, -3.0], turn: 0.1, seed: 4, face: { jaw: 0.9, gaunt: 1, brow: -0.5, mouth: -0.2 }, cloth: 6, left: [[-0.28, 1.05, 0.1], [-0.27, 1.25, 0.26], 'fist'] }),
    ],
    things: `
  ${SNOW}
  ${wallWithGate(-0.05, -1.15, '.85')}
  q = inPerson(0, p) - vec3(-.0, 1.21, .46); q.yz *= rot(.62); q.z += .05 * q.x * q.x * 12.;
  d = U(d, vec2(box(q, vec3(.12, .15, .003), .001) * .8, 1.));
  q = inHead(0, inPerson(0, p)); q -= vec3(.1, .14, -.02);
  d = U(d, vec2(min(cap(q, vec3(0, -.05, 0), vec3(.07, .05, -.1), .02, .034), cap(q, vec3(.07, .05, -.1), vec3(.1, -.0, -.2), .034, .012)) + .004 * sin(q.y * 260. + q.z * 160.), 1.));
  d = U(d, vec2(keys(inPerson(1, p) - vec3(.02, 1.055, .33)), 6.));
  d = U(d, vec2(halberd(inPerson(2, p) - vec3(.27, 0, .3)), 3.));
  d = U(d, vec2(halberd(inPerson(3, p) - vec3(.27, 0, .3)), 3.));
  d = U(d, vec2(halberd(inPerson(4, p) - vec3(-.27, 0, .3)), 3.));`,
    lines: `
  vec3 v = inPerson(0, p) - vec3(0., 1.21, .46); v.yz *= rot(.62);
  if (m < 1.5 && abs(v.z) < .03 && abs(v.x) < .1 && abs(v.y) < .125) INK = max(INK, .7 * ln((fract(v.y / .022) - .5) * .022, .0013) * step(.3, vn(vec2(v.x * 90., floor(v.y / .022) * 7.))) * step(v.x, .09 - .04 * h1(floor(v.y / .022))));
  ${stones('-1.15')}`,
    light: DAY,
  }),

  turm: scene({
    cam: [0.05, 1.5, 2.45], target: [0.02, 1.24, 0], fov: 1.72, main: [0.62, 0.68, 0.1, 0.16],
    cert: `float CERT(vec3 p, float m) { return p.z < -.3 ? mix(1., .1, smoothstep(.9, 1.9, abs(p.x - .1))) : p.y < .5 ? .5 : 1.; }`,
    people: [
      cast('velten', { at: [-0.74, 0, 0.35], turn: 0.75, head: { turn: 0.0, nod: -0.02 }, face: { look: [0.4, 0] }, right: [[0.27, 1.02, 0.14], [0.12, 1.12, 0.38], 'fist'], left: [[-0.27, 1.0, 0.1], [-0.16, 0.92, 0.32], 'fist'] }),
      cast('kuna', { at: [0.42, 0.02, -0.88], turn: -0.12, lean: 0.1, head: { nod: -0.05, tilt: -0.1 }, face: { brow: 1, look: [-0.4, 0.1], lids: 0.8 }, right: [[0.2, 1.24, 0.25], [0.03, 1.4, 0.68], 'open'] }),
    ],
    things: `
  d = U(d, vec2(p.y - .02 * vn(p.xz * 5.), 5.));
  float arch = min(box(p - vec3(.35, .8, -.5), vec3(.62, 1.05, .8), 0.), max(length(p.xy - vec2(.35, 1.85)) - .62, abs(p.z + .5) - .8));
  float wall = p.z + .42 + .02 * smoothstep(.02, 0., joints(p.xy, vec2(.55, .32))) - .02 * vn(p.xy * 6.);
  d = U(d, vec2(max(wall, -arch) * .8, 3.));
  float pl = (fract((p.x - .35) / .2) - .5) * .2;
  float door = max(abs(p.z + .52) - .03 + .01 * smoothstep(.088, .096, abs(pl)) - .004 * vn(vec2(p.x * 60., p.y * 3.)), arch);
  door = max(door, -box(p - vec3(.4, 1.55, -.52), vec3(.2, .24, .3), .0));
  d = U(d, vec2(door * .8, 3.));
  d = U(d, vec2(max(abs(box(p.xyz - vec3(.4, 1.55, -.5), vec3(.225, .265, 1.), .01)) - .018, abs(p.z + .5) - .05), 3.));
  d = U(d, vec2(box(p - vec3(.35, .85, -.47), vec3(.6, .035, .02), .006), 6.));
  q = p - vec3(.4, 1.15, -.46); q.xy *= rot(.05);
  d = U(d, vec2(box(q, vec3(.72, .075, .02), .006), 3.));
  q = inPerson(1, p) - vec3(.03, 1.44, .84); q.xy *= rot(-.5);
  d = U(d, vec2(bowl(q, .07), 3.));
  q = inPerson(0, p) - vec3(-.2, .86, .34); q.xy *= rot(.5); q.yz *= rot(-.12);
  d = U(d, vec2(min(box(q, vec3(.075, .5, .014), .004), box(q - vec3(.03, .06, .035), vec3(.07, .5, .014), .004)), 3.));
  q = inPerson(0, p) - vec3(.12, 1.12, .42);
  d = U(d, vec2(min(cap(q, vec3(0, -.12, 0), vec3(0, .2, 0), .012, .012), box(q - vec3(.01, .22, 0), vec3(.065, .024, .024), .006)), 3.));
  d = U(d, vec2(p.z + 1.6, 6.));`,
    lines: `
  if (m > 2.5 && m < 3.5) {
    if (p.z < -.4 && arch2(p) > 0.) INK = max(INK, .5 * smoothstep(.02, .006, joints(p.xy, vec2(.55, .32))));
    INK = max(INK, .35 * smoothstep(.72, .9, vn(vec2(p.x * 90., p.y * 4.))) * step(arch2(p), 0.));
  }`,
    parts: 'float arch2(vec3 p) { return min(box(vec3(p.xy - vec2(.35, .8), 0.), vec3(.62, 1.05, 1.), 0.), length(p.xy - vec2(.35, 1.85)) - .62); }',
    light: 'lamp(p, n, vec3(-.5, 2.1, 1.7), 1.7, 12.) + .1 * ao(p, n) + (p.z < -.56 && p.z > -1.5 ? .55 * max(dot(n, normalize(vec3(-.6, .2, .8))), 0.) : 0.)',
  }),

  auslieferung: scene({
    cam: [0, 1.22, 2.95], target: [0.02, 0.88, 0], fov: 1.6, far: 40, snow: 0.8, main: [0.36, 0.5, 0.14, 0.26],
    cert: 'float CERT(vec3 p, float m) { return m > 4.5 && m < 5.5 ? .5 : p.z < -2.6 ? .6 : p.z < -.7 && abs(p.x - .35) > 1.7 ? .35 : 1.; }',
    people: [
      cast('velten', { at: [-0.5, 0, 0.35], turn: 0.62, pose: 'sit', lean: 0.55, head: { nod: -0.1, turn: -0.3 }, face: { look: [-0.2, 0.1] }, left: [[-0.24, 0.62, 0.42], [0.02, 0.38, 0.58], 'fist'], right: [[0.3, 0.6, 0.42], [0.17, 0.38, 0.6], 'fist'] }),
      cast('trine', { at: [-1.22, 0, -0.1], turn: 0.55, head: { nod: 0.16, tilt: -0.05 }, face: { mouth: -0.8, brow: 0.8, look: [0.4, -0.3] }, right: [[0.32, 1.02, 0.16], [0.4, 0.95, 0.46], 'open'] }),
      cast('soldier', { at: [0.02, 0, -3.1], turn: 0.05, right: [[0.28, 1.05, 0.1], [0.27, 1.25, 0.26], 'fist'] }),
      cast('soldier', { at: [1.55, 0, -2.6], turn: -0.2, hat: 'cap', cloth: 8, beard: 0.6 , left: [[-0.28, 1.05, 0.1], [-0.27, 1.25, 0.26], 'fist'] }),
      cast('soldier', { at: [0.42, 0, -3.8], turn: 0, seed: 3 }),
    ],
    things: `
  ${SNOW}
  ${wallWithGate(0.75, -1.2, '1.05', 1.6)}
  q = p - vec3(.86, .78, -1.9); q.xz *= rot(.32);
  float r = length(q.xy), an = mod(atan(q.y, q.x), .7854) - .3927;
  float wheel = max(abs(r - .68) - .05, abs(q.z) - .045);
  wheel = min(wheel, max(max(abs(r * sin(an)) - .028, r - .66), abs(q.z) - .03));
  wheel = min(wheel, max(r - .12, abs(q.z) - .11));
  d = U(d, vec2(wheel, 3.));
  d = U(d, vec2(halberd(inPerson(2, p) - vec3(.27, 0, .3)), 3.));
  d = U(d, vec2(halberd(inPerson(3, p) - vec3(-.27, 0, .3)), 3.));
  q = p - vec3(-.55, .2, .28);
  d = U(d, vec2(box(q, vec3(.34, .25, .24), .05) + .02 * vn(p.xy * 9.), 3.));
  q = inPerson(0, p);
  d = U(d, vec2(cap(q, vec3(.13, .24, .48), vec3(.02, .38, .6), .004, .004), 3.));
  d = U(d, vec2(cap(q, vec3(.13, .24, .48), vec3(.17, .38, .62), .004, .004), 3.));`,
    lines: stones('-1.2'),
    light: DAY,
  }),

  karren: scene({
    cam: [0, 2.05, 2.6], target: [0.15, 1.45, -1.2], fov: 1.6, far: 60, snow: 0.6, main: [0.26, 0.6, 0.12, 0.26],
    cert: `float CERT(vec3 p, float m) { return p.z < -14. ? .3 : p.z < -1.5 ? max(.3, ${near(0.9, -.4, -5., 2., 6.)}) : 1.; }`,
    parts: 'float hill(vec2 q) { return -1. * smoothstep(-.8, -3.6, q.y) + .3 * fbm(q * .3) + 1.6 * smoothstep(-12., -30., q.y); }',
    people: [
      cast('jost', { at: [-0.92, 0.1, 0.35], turn: 0.8, lean: 0.12, head: { turn: -0.2 }, face: { look: [0.5, 0] }, right: [[0.24, 1.22, 0.32], [0.1, 1.33, 0.68], 'open'], left: [[-0.26, 1.02, 0.14], [-0.12, 1.02, 0.36], 'open'] }),
      cast('gela', { at: [1.25, 0.1, 0.35], turn: -0.75, head: { nod: 0.1, turn: 0.1 }, face: { look: [-0.4, -0.2], mouth: -0.45 }, left: [[-0.25, 1.03, 0.15], [-0.02, 1.1, 0.33], 'fist'], right: [[0.25, 1.0, 0.12], [0.08, 1.02, 0.3], 'open'] }),
      cast('oldman', { at: [0.0, -.85, -4.2], turn: 0.1, left: [[-0.3, 1.45, 0.1], [-0.34, 1.85, 0.12], 'open'] }),
      cast('woman', { at: [2.5, -.85, -4.6], turn: -0.2, right: [[0.3, 1.45, 0.1], [0.34, 1.85, 0.12], 'open'] }),
      cast('youth', { at: [2.1, -.85, -6.2], turn: -0.4 }),
      cast('oldwoman', { at: [-0.75, -.85, -4.9], turn: 0.3 }),
      cast('man', { at: [-0.5, -.85, -5.6], turn: 0.9, lean: 0.4, right: [[0.2, 1.1, 0.4], [0.1, 1.05, 0.75], 'fist'] }),
    ],
    things: `
  d = U(d, vec2((p.y - hill(p.xz)) * .7, 5.));
  float top = .84 + .1 * vn(vec2(p.x * 2.5, 1.));
  d = U(d, vec2((box(p - vec3(0, top * .5 - .5, -.55), vec3(9., top * .5 + .5, .3), .04) + .02 * vn(p.xy * 7.)) * .85, 3.));
  q = p - vec3(1.2, -.12, -5.); q.xy *= rot(.16);
  d = U(d, vec2(max(abs(box(q, vec3(1.05, .25, .55), .02)) - .03, q.y - .22), 3.));
  vec3 w = vec3(q.x, q.y + .22, abs(q.z) - .68);
  float r = length(w.xy), an = mod(atan(w.y, w.x), .7854) - .3927;
  d = U(d, vec2(min(max(abs(r - .5) - .045, abs(w.z) - .04), max(max(abs(r * sin(an)) - .025, r - .5), abs(w.z) - .025)), 3.));
  d = U(d, vec2(cap(q, vec3(-1., .05, .3), vec3(-2.1, -.05, .3), .035, .03), 3.));
  for (int i = 0; i < 6; i++) { float f = float(i); vec3 s = q - vec3(-.62 + .42 * mod(f, 4.) + .2 * step(3.5, f), .02 + .42 * step(3.5, f), .1 - .2 * h1(f)); s.xy *= rot((h1(f + 4.) - .5) * .5); d = U(d, vec2(sack(s, f), 1.)); }
  for (int i = 0; i < 4; i++) { float f = float(i); vec3 o = vec3(-5.5 + 3.4 * f + (f > 1.5 ? 2.5 : 0.), 0., -13. - 3. * h1(f)); q = p - o; q.y -= hill(o.xz); d = U(d, vec2(cap(q, vec3(0), vec3(.1, 2., 0), .12, .05), 6.)); for (int k = 0; k < 4; k++) { float g = float(k); d = U(d, vec2(cap(q, vec3(.05, 1. + .3 * g, 0), vec3((mod(g, 2.) - .5) * 1.8, 2. + .4 * g, .3 * sin(g * 3.)), .05, .012), 6.)); } }`,
    lines: 'if (m > 2.5 && m < 3.5 && p.z > -1. && p.z < -.1) INK = max(INK, .5 * smoothstep(.018, .005, joints(p.xy, vec2(.5, .26))));',
    sky: 'vec4(.93, 0., 0., 0.)',
    light: DAY,
  }),

  alte: scene({
    cam: [0, 1.5, 2.8], target: [0.02, 1.15, 0], fov: 1.62, far: 40, snow: 1, main: [0.5, 0.62, 0.16, 0.24],
    cert: 'float CERT(vec3 p, float m) { return m > 4.5 && m < 5.5 ? .5 : p.z < -.9 && abs(p.x) > 1.3 ? .35 : 1.; }',
    people: [
      cast('jost', { at: [0.03, 0, -0.95], turn: 0, head: { nod: 0.02 }, face: { mouth: -0.7, brow: 0.9, look: [0, 0] }, left: [[-0.42, 1.18, 0.05], [-0.74, 1.3, 0.02], 'open'], right: [[0.42, 1.18, 0.05], [0.74, 1.3, 0.02], 'open'] }),
      cast('oldman', { at: [-0.72, 0, 0.42], turn: 0.85, lean: 0.14, head: { nod: 0.04 }, face: { look: [0.3, 0.1] }, right: [[0.26, 1.0, 0.16], [0.14, 1.02, 0.42], 'fist'] }),
      cast('oldwoman', { at: [0.72, 0, 0.4], turn: -0.85, lean: 0.16, head: { nod: 0.04 }, face: { look: [-0.3, 0.1] }, left: [[-0.25, 1.0, 0.14], [-0.04, 1.0, 0.3], 'open'], right: [[0.25, 1.0, 0.14], [0.05, 0.98, 0.32], 'open'] }),
      cast('oldwoman', { at: [-1.32, 0, -0.12], turn: 0.75, lean: 0.12, hatCloth: 8, neckCloth: 1, seed: 3, face: { jaw: 1.05, full: 0.3, gaunt: 0.6 } }),
      cast('oldman', { at: [1.32, 0, -0.18], turn: -0.7, lean: 0.12, hat: 'cap', hatCloth: 6, beard: 0.55, cloth: 6, neckCloth: 8, seed: 4 }),
    ],
    things: `
  ${SNOW}
  ${wallWithGate(0, -1.45, '.95')}
  float pl = (fract(p.x / .235) - .5) * .235;
  d = U(d, vec2((box(p - vec3(0, 1.15, -1.5), vec3(.96, 1.3, .05), .005) + .012 * smoothstep(.104, .114, abs(pl)) - .005 * vn(vec2(p.x * 50., p.y * 3.))) * .8, 3.));
  d = U(d, vec2(box(p - vec3(0, 1.02, -1.38), vec3(1.05, .06, .05), .01), 3.));
  d = U(d, vec2(cap(inPerson(1, p), vec3(.14, 0, .5), vec3(.14, 1.2, .43), .014, .017), 3.));`,
    lines: `if (m > 2.5 && m < 3.5 && abs(p.x) < .95 && p.z < -1.3) INK = max(INK, .4 * smoothstep(.7, .9, vn(vec2(p.x * 90., p.y * 4.)))); else { ${stones('-1.45')} }`,
    light: DAY,
  }),

  // The ground is cut open. Down there hangs what everybody hears and nobody has seen since autumn.
  glockenstein: scene({
    cam: [0, 0.95, 3.7], target: [0.02, 0.17, 0], fov: 1.27, far: 40, snow: 0.5, main: [0.56, 0.68, 0.1, 0.22],
    cert: `float CERT(vec3 p, float m) { return p.y < -.12 ? (length((p - vec3(.1, -.72, .3)).xy * vec2(1., 1.25)) < .82 ? .95 : .25) : p.z < -1.5 ? .5 : m > 4.5 && m < 5.5 ? ${near(0.1, 0, 0.3, 1.3, 2.8)} : 1.; }`,
    people: [
      cast('hooded', { at: [0.3, 0.03, 0.1], turn: -0.22, pose: 'sit', lean: 0.18, head: { nod: 0.12 }, face: { look: [-0.3, 0] }, left: [[-0.27, 0.66, 0.22], [-0.07, 0.62, 0.42], 'open'], right: [[0.27, 0.66, 0.22], [0.08, 0.63, 0.44], 'open'] }),
      cast('jost', { at: [-0.66, 0, 0.05], turn: 0.42, pose: 'sit', head: { nod: -0.02 }, face: { look: [0.3, -0.2], mouth: -0.4 }, right: [[0.27, 0.78, 0.16], [0.24, 1.04, 0.32], 'open'], left: [[-0.26, 0.74, 0.14], [-0.12, 0.64, 0.36], 'open'] }),
      cast('oldwoman', { at: [1.14, 0, 0.0], turn: -0.5, pose: 'kneel', left: [[-0.26, 0.66, 0.14], [-0.05, 0.62, 0.34], 'open'], right: [[0.26, 0.66, 0.14], [0.05, 0.6, 0.34], 'open'] }),
      cast('man', { at: [-1.5, 0, -0.3], turn: 0.55, pose: 'sit', cloth: 8, left: [[-0.27, 0.72, 0.16], [-0.12, 0.64, 0.36], 'open'], right: [[0.27, 0.72, 0.16], [0.12, 0.64, 0.36], 'open'] }),
    ],
    things: `
  float g = p.y - .05 * fbm(p.xz * 1.6);
  float pit = ell(p - vec3(.1, -.7, .3), vec3(.76, .56, .66));
  float earth = max(max(g, p.z - .62), -pit) * .85;
  d = U(d, vec2(earth, p.z > .59 && g < -.03 ? 3. : 5.));
  d = U(d, vec2(min(box(p - vec3(-.68, .18, -.05), vec3(.27, .2, .2), .05), box(p - vec3(-1.52, .18, -.38), vec3(.27, .2, .2), .05)) + .02 * vn(p.xy * 9.), 3.));
  q = p - vec3(.3, .2, .02);
  d = U(d, vec2(box(q, vec3(.44, .22, .3), .05) + .02 * vn(p.xy * 9.), 3.));
  q = (p - vec3(.1, -1.02, .2)) / 1.45; q.xy *= rot(.1);
  float y = clamp(q.y / .46, 0., 1.), rim = .3 - .16 * smoothstep(0., .5, y) - .05 * y;
  d = U(d, vec2(max(abs(length(q.xz) - rim) - .02, max(-q.y, q.y - .46)) * 1.1, 6.));
  d = U(d, vec2(ell(q - vec3(0, .45, 0), vec3(.105, .05, .105)) * 1.6, 6.));
  d = U(d, vec2(tor((q - vec3(0, .53, 0)).xzy, .045, .016) * 1.6, 6.));
  d = U(d, vec2((length(q - vec3(.05, -.02, .0)) - .05) * 1.6, 6.));
  ${graves(6, -1.3, 1.6, '.85')}`,
    lines: `
  if (p.z > .56 && p.y < -.03 && m > 2.5 && m < 3.5) INK = max(INK, .45 * smoothstep(.66, .8, vn(p.xy * vec2(9., 26.))));
  { vec3 b = (p - vec3(.1, -1.02, .2)) / 1.45; b.xy *= rot(.1); if (m > 5.5 && length(b) < .6) INK = max(INK, .8 * max(ln(b.y - .06, .003), max(ln(b.y - .31, .0025), ln(b.y - .37, .0025)))); }
  if (p.y < -.2 && m < 5.5) for (int i = 0; i < 3; i++) INK = max(INK, .5 * ln(abs(length((p.xy - vec2(.1, -.74)) * vec2(1., 1.25)) - .84 - .1 * float(i)), .003) * step(.45, vn(p.xy * 5. + float(i) * 9.)));`,
    light: '.7 * sun(p, n, normalize(vec3(-.55, .42, .75)), 9.) + .22 * ao(p, n) * (.6 + .4 * n.y) + (p.y < -.1 ? .3 * max(dot(n, normalize(vec3(-.6, .3, .7))), 0.) * (m > 5.5 ? 2.6 : .7) : 0.)',
  }),
};

const bareTree = (x, z) => `
  q = p - vec3(${x}, 0, ${z});
  float tr = smin(cap(q, vec3(0, -.3, 0), vec3(-.15, 2.2, 0), .2, .13), cap(q, vec3(-.15, 2.2, 0), vec3(-1.35, 3.7, .2), .12, .04), .08);
  tr = smin(tr, cap(q, vec3(-.15, 2.2, 0), vec3(.7, 4.1, -.2), .11, .04), .08);
  tr = min(tr, min(cap(q, vec3(-.8, 3.05, .1), vec3(-1., 4.4, 0), .055, .015), cap(q, vec3(-1.35, 3.7, .2), vec3(-2.3, 4., .3), .04, .012)));
  tr = min(tr, min(cap(q, vec3(-1.35, 3.7, .2), vec3(-1.6, 4.7, .3), .035, .01), cap(q, vec3(.35, 3.25, -.1), vec3(1.5, 4.2, 0), .05, .012)));
  d = U(d, vec2(min(tr, cap(q, vec3(.7, 4.1, -.2), vec3(.6, 5.2, -.2), .04, .01)), 3.));`;
const torch = (i, x, y, z) => `
  q = inPerson(${i}, p) - vec3(${x}, ${y}, ${z});
  d = U(d, vec2(cap(q, vec3(0, -.25, 0), vec3(0, .22, 0), .014, .02), 3.));
  q.y -= .36; q.x += .03 * sin(q.y * 22.); d = U(d, vec2(ell(q, vec3(.05, .15, .05)), 4.));`;

const night = {
  ueberfall: scene({
    cam: [0.05, 1.5, 3.1], target: [0.1, 1.42, -2], fov: 1.42, far: 70, snow: 1, gain: 0.95, skyCert: 0.62, main: [0.5, 0.5, 0.2, 0.25],
    people: [
      cast('hooded', { at: [-1.02, 0, 0.45], turn: 1.75, face: { brow: 0.9 }, right: [[0.26, 1.02, 0.1], [0.12, 1.1, 0.34], 'open'] }),
      cast('youth', { at: [-1.5, 0, -0.3], turn: 1.5, hat: 'cap', cloth: 6, face: { brow: 1 } }),
      cast('woman', { at: [1.5, 0, 0.35], turn: -1.7, hatCloth: 1, neckCloth: 8, face: { brow: 1 }, left: [[-0.26, 1.05, 0.1], [-0.1, 1.22, 0.3], 'open'] }),
      cast('soldier', { at: [0.28, 0, -1.9], turn: -0.12, face: { mouth: -0.4, brow: -0.8 }, beard: 0.6, right: [[0.33, 1.32, 0.12], [0.36, 1.62, 0.2], 'fist'], left: [[-0.27, 1.02, 0.1], [-0.16, 0.95, 0.3], 'fist'] }),
      cast('soldier', { at: [0.95, 0, -2.6], turn: -0.25, hat: 'cap', seed: 3, cloth: 8, face: { gaunt: 1, brow: -0.5, mouth: -0.4 }, right: [[0.33, 1.32, 0.12], [0.36, 1.62, 0.2], 'fist'] }),
      cast('soldier', { at: [-0.12, 0, -3.5], turn: 0.05, seed: 6, left: [[-0.33, 1.32, 0.12], [-0.36, 1.62, 0.2], 'fist'] }),
      cast('soldier', { at: [0.62, 0, -4.3], turn: 0, seed: 7, cloth: 6 }),
    ],
    things: `
  ${SNOW}
  ${wallWithGate(0.4, -2.3, '.98', 1.7)}
  ${torch(3, '.36', '1.68', '.24')} ${torch(4, '.36', '1.68', '.24')} ${torch(5, '-.36', '1.68', '.24')}
  q = p - vec3(1.42, 1.15, -1.75); q.xz *= rot(1.0);
  d = U(d, vec2((box(q, vec3(.03, 1.15, .62), .005) + .01 * smoothstep(.09, .1, abs((fract(q.z / .22) - .5) * .22))) * .85, 3.));
  ${church(-7.6, -15)}
  ${bareTree(4.4, -3.6)}
  q = inPerson(3, p) - vec3(-.16, .95, .34); q.yz *= rot(-.9);
  d = U(d, vec2(max(box(q - vec3(0, .42, 0), vec3(.02, .42, .005), .002), 0.) , 3.));`,
    lines: `if (p.x < .9 || p.x > 1.9) { ${stones('-2.3')} }
  float glow = lamp(p, n, vec3(.75, 2.1, -1.9), 1., 8.);
  if (m > 4.5 && m < 5.5) red = clamp(glow * .5 - .12, 0., .45);`,
    light: `2.2 * lamp(p, n, vec3(.75, 2.1, -1.75), 1., 10.) + .5 * sun(p, n, normalize(vec3(-.55, .62, .35)), 9.) * (p.z < -8. ? .5 : 1.) + .08 * ao(p, n) * (.6 + .4 * n.y) + (p.z > -1. && abs(p.x) > .8 ? .3 * max(dot(n, normalize(vec3(-sign(p.x), .3, .5))), 0.) : 0.)`,
    sky: `nightSky(rd, uv)`,
    parts: `
vec4 nightSky(vec3 r, vec2 u) {
  float f = fbm(u * vec2(2.2, 5.) + 3.), g = .2 + .17 * f, m = length(u - vec2(-.2, .33));
  vec2 k = (u - vec2(.5, .02)) * vec2(1.6, 5.);
  float burn = exp(-dot(k, k) * 2.4);
  g += .12 * exp(-pow((u.y + .02) * 7., 2.)) + .22 * exp(-m * 7.) + burn * .3 - .14 * burn * fbm(vec2(u.x * 3. + u.y * 2., u.y * 3. - 1.));
  return vec4(m < .05 ? 1. : g, m < .06 ? 0. : clamp(burn * 1.25 - .12, 0., .85) * (.55 + .6 * fbm(u * vec2(5., 14.))), 0., 0.);
}`,
  }),

  feuer: scene({
    cam: [0, 2.35, 3.2], target: [0.05, 1.55, -1], fov: 1.42, far: 90, gain: 0.95, skyCert: 0.6, main: [0.3, 0.5, 0.14, 0.28],
    cert: 'float CERT(vec3 p, float m) { return p.y < .6 && p.z > -1. ? .6 : 1.; }',
    parts: `
float plain(vec2 q) { return -.35 * smoothstep(-1.4, -4., q.y) + .25 * fbm(q * .3) + (2.6 + .5 * sin(q.x * .11 + 1.) + .25 * sin(q.x * .29)) * smoothstep(-22., -48., q.y); }
float watcher(vec3 p, float seed) { // cloak, shoulders, hat or hood, some with a pole
  float r = h1(seed + 5.), d = cone(p, .3, .15, 1.15) * .9 + .012 * sin(atan(p.x, p.z) * 7. + seed);
  d = smin(d, ell(p - vec3(0, 1.2, 0), vec3(.27, .17, .16)), .07);
  d = min(d, ell(p - vec3(0, 1.51, .02), vec3(.095, .125, .11)));
  vec3 h = p - vec3(0, 1.58, 0);
  if (r < .55) d = min(d, min(cyl(h, .2, .012), cone(h, .1, .075, .13)));
  else d = smin(d, ell(h - vec3(0, -.04, -.03), vec3(.125, .16, .13)), .08);
  if (r > .35) {
    d = min(d, cap(p, vec3(.36, -.1, .1), vec3(.33, 2.25, .05), .018, .014));
    d = min(d, box(p - vec3(.36, 2.05, .05), vec3(.07, .09, .008), .004));
    d = smin(d, cap(p, vec3(.22, 1.2, .02), vec3(.34, 1.05, .1), .07, .05), .04);
  }
  return d * .85;
}
vec3 fire(int i) { float a = (float(i) - 5.) * .135, r = 11. + 1.6 * h1(float(i)); vec3 o = vec3(sin(a) * r * 1.05, 0., -cos(a) * r * .95 + 1.); o.y = plain(o.xz); return o; }`,
    people: [
      cast('man', { at: [-0.88, 0.3, 0.62], turn: 0.72, head: { turn: 0.1 }, face: { brow: -0.7, mouth: -0.5, look: [0.3, 0] }, cloth: 6, right: [[0.3, 1.02, 0.18], [0.1, 1.1, 0.42], 'fist'], left: [[-0.28, 0.98, 0.14], [-0.02, 0.92, 0.38], 'fist'] }),
      cast('woman', { at: [0.98, 0.3, 0.5], turn: -0.8, face: { brow: 1, mouth: -0.4, look: [-0.3, 0.05] }, left: [[-0.26, 1.08, 0.24], [-0.2, 1.12, 0.6], 'open'] }),
    ],
    things: `
  d = U(d, vec2((p.y - plain(p.xz)) * .7, 5.));
  q = p - vec3(.1, 0, -.9);
  float top = 1.28 + .13 * vn(vec2(p.x * 2.2, 1.)) + .06 * vn(vec2(p.x * 7., 4.)), side = abs(q.x);
  float wall = max(box(q - vec3(0, top * .5 - .3, 0), vec3(16., top * .5 + .3, .26), .03) + .02 * vn(p.xy * 7.), .8 - side) * .85;
  d = U(d, vec2(min(wall, box(vec3(side, q.yz) - vec3(.95, .7, 0), vec3(.17, .85, .32), .03)), 3.));
  float pl = (fract(p.x / .23) - .5) * .23;
  d = U(d, vec2((box(p - vec3(.1, .72, -.95), vec3(.8, .72, .05), .005) + .012 * smoothstep(.1, .11, abs(pl))) * .8, 3.));
  d = U(d, vec2(box(p - vec3(.1, 1.12, -.8), vec3(1., .065, .06), .01), 3.));
  q = inPerson(0, p) - vec3(.1, 1.1, .46); q.xy *= rot(-.42);
  d = U(d, vec2(axe(q + vec3(0, .22, 0)), 3.));
  for (int i = 0; i < 11; i++) {
    vec3 o = fire(i), k = p - o;
    float s = .8 + .5 * h1(float(i) + 4.);
    if (length(k) < 2.5) {
      float fl = 1e3;
      for (int t = 0; t < 3; t++) { // three tongues to a fire
        float g = float(t) - 1., high = s * (t == 1 ? 1. : .55 + .3 * h1(float(i * 3 + t)));
        vec3 f = k - vec3(.13 * g * s, 0, .03 * g); f.x += (.05 * sin(f.y * 8. + float(i + t * 2)) - .1 * g * f.y);
        fl = smin(fl, cone(f, .13 * s, .012, .95 * high) * .7, .04);
      }
      d = U(d, vec2(fl, 4.));
      d = U(d, vec2(min(cap(k, vec3(-.4, .06, .1), vec3(.4, .1, -.1), .05, .04), cap(k, vec3(.35, .06, .2), vec3(-.3, .12, -.2), .05, .04)), 6.));
      vec3 w = k - vec3((h1(float(i) + 7.) - .5) * 2.4, -.05, -.7);
      w.xy *= rot((h1(float(i) + 2.) - .5) * .12);
      w.xz *= rot(3. * h1(float(i) + 9.));
      d = U(d, vec2(watcher(w, float(i)), 6.));
    } else d.x = min(d.x, length(k) - 2.);
  }`,
    lines: `${stones('-0.9')}
  if (m > 2.5 && m < 3.5 && abs(p.x - .1) < .8 && p.y < 1.4) INK = max(INK, .35 * smoothstep(.7, .9, vn(vec2(p.x * 90., p.y * 4.))));
  if (m > 4.5 && m < 5.5) for (int i = 0; i < 11; i++) red = max(red, .55 * smoothstep(1.7, .2, length((p - fire(i)).xz)));`,
    light: `(p.z < -3. ? glowing(p, n) : .75 * lamp(p, n, vec3(-.1, 2.3, 1.9), 1.5, 10.)) + .3 * sun(p, n, normalize(vec3(-.5, .6, .4)), 9.) + .06 * ao(p, n)`,
    sky: 'vec4(.2 + .2 * fbm(uv * vec2(2.2, 5.)) + .2 * exp(-pow((uv.y - .13) * 7., 2.)), .28 * exp(-pow((uv.y - .1) * 8., 2.)) * (.5 + .6 * fbm(uv * vec2(6., 14.))), 0., 0.)',
  }),

  morgen: scene({
    cam: [0, 1.25, 3.2], target: [0.05, 0.95, 0], fov: 1.42, far: 60, snow: 0.5, main: [0.5, 0.5, 0.2, 0.3], centre: [0.5, 0.46],
    cert: `float CERT(vec3 p, float m) { return p.z < -9. ? .5 : p.z < -3. ? .7 : m > 4.5 && m < 5.5 ? ${near(0.1, 0, 0, 1.6, 4)} : 1.; }`,
    things: `
  float tracks = 0.;
  for (int i = 0; i < 9; i++) { float f = float(i); vec2 o = vec2(.95 - .13 * f + .11 * (mod(f, 2.) - .5) * 2. * .8, 1.75 - .42 * f); tracks = max(tracks, smoothstep(1.2, .8, length((p.xz - o) / vec2(.055, .12)))); }
  d = U(d, vec2((p.y - .05 * fbm(p.xz * 1.6) + .035 * tracks) * .8, 5.));
  ${graves(9, -1.6, 2.4, '.95')}
  q = p - vec3(-.62, 0, .35); q.xz *= rot(.2); q.xy *= rot(.05);
  d = U(d, vec2(min(box(q - vec3(0, .55, 0), vec3(.055, .7, .045), .008), box(q - vec3(0, .86, 0), vec3(.34, .055, .045), .008)), 3.));
  vec3 k = q - vec3(.17, .985, 0); k.xz *= rot(.35);
  float crow = smin(ell(k, vec3(.1, .055, .05)), length(k - vec3(.085, .06, 0)) - .037, .03);
  crow = smin(crow, cap(k, vec3(-.06, -.005, 0), vec3(-.2, -.05, 0), .035, .012), .02);
  crow = min(crow, cap(k, vec3(.11, .06, 0), vec3(.17, .05, 0), .013, .002));
  crow = min(crow, cap(k, vec3(.01, -.05, .015), vec3(.015, -.08, .015), .006, .006));
  d = U(d, vec2(crow, 6.));
  q = p - vec3(.55, .12, .2); q.xy *= rot(-.12);
  d = U(d, vec2(spade(q), 3.));
  d = U(d, vec2(ell(p - vec3(.75, -.02, .1), vec3(.62, .2, .3)) + .03 * vn(p.xz * 11.) + .02 * vn(p.xy * 23.), 8.));
  ${wallWithGate(1.4, -5.2, '.95', 1.6)}
  ${church(-4.6, -13)}
  ${bareTree(4.2, -4.)}`,
    lines: stones('-5.2'),
    sky: 'vec4(.92 - .1 * fbm(uv * vec2(2., 7.)), 0., 0., 0.)', skyCert: 0.35,
    light: '.95 * sun(p, n, normalize(vec3(-.8, .3, .35)), 9.) + .24 * ao(p, n) * (.6 + .4 * n.y)',
  }),

  // What a community has carved here differs in every game, so the wood bears only strokes that count.
  tor: scene({
    cam: [-0.45, 1.5, 3.5], target: [0.04, 1.2, 0], fov: 1.42, far: 20, snow: 0.6, main: [0.5, 0.5, 0.2, 0.3],
    cert: 'float CERT(vec3 p, float m) { return abs(p.x) < 1.15 ? 1. : .55; }',
    parts: `
float carved(vec2 q) { // rows of strokes that count, in fives
  float a = 0.;
  for (int i = 0; i < 4; i++) {
    float f = float(i), y = q.y - 1.86 + .235 * f - .01 * sin(q.x * 3. + f), x = q.x + .74, w = .052, five = w * 5.6;
    float group = floor(x / five), k = x - group * five, id = floor(k / w), r = h2(vec2(id + 9. * group, f));
    float strokes = group * 5. + id;
    if (x < 0. || strokes > 24. - 7.5 * f + (i == 2 ? 5. : 0.) || abs(y) > .1) continue;
    if (id < 4.) a = max(a, smoothstep(.0075, .0035, abs(k - (id + .5) * w + (r - .5) * .014 + .12 * (r - .4) * y)) * step(abs(y + .01 * r), .062 + .012 * r));
    if (strokes + 4. < 24. - 7.5 * f + (i == 2 ? 5. : 0.)) a = max(a, smoothstep(.0075, .0035, seg(vec2(k, y), vec2(.0, -.035), vec2(w * 4.2, .035))));
  }
  return a;
}`,
    things: `
  d = U(d, vec2((p.y - .05 * fbm(p.xz * 2.) - .12 * smoothstep(.9, 0., p.z)) * .8, 5.));
  float pl = p.x / .272, id = floor(pl), gx = (fract(pl) - .5) * .272;
  float door = p.z - .004 * vn(vec2(p.x * 46., p.y * 2.4 + id * 9.)) - .006 * h1(id) + .012 * smoothstep(.128, .136, abs(gx)) + .011 * carved(p.xy);
  float arch = min(max(abs(p.x) - 1.06, p.y - 2.), length(p.xy - vec2(0, 2.)) - 1.06);
  d = U(d, vec2(max(door, arch) * .7, 3.));
  float j = joints(p.xy, vec2(.62, .36));
  d = U(d, vec2((max(p.z - .16, -arch) + .02 * smoothstep(.02, 0., j) - .02 * vn(p.xy * 6.)) * .75, 3.));
  q = p; q.y = abs(p.y - 1.3) - 1.;
  d = U(d, vec2(box(q - vec3(0, 0, .012), vec3(1., .042, .014), .004), 6.));
  q.x = mod(p.x + .136, .272) - .136;
  if (abs(p.x) < 1.) d = U(d, vec2(length((q - vec3(0, 0, .024)) * vec3(1, 1, 1.6)) - .02, 6.));
  d = U(d, vec2(cap(p, vec3(.72, 1.5, 0), vec3(.735, 1.54, .13), .009, .011), 6.));
  d = U(d, vec2(ell(p - vec3(.737, 1.545, .135), vec3(.024, .024, .012)), 6.));`,
    lines: 'if (m > 2.5 && m < 3.5) { if (p.z < .08) INK = max(INK, max(.9 * carved(p.xy), .35 * smoothstep(.72, .9, vn(vec2(p.x * 80., p.y * 3.))))); else INK = max(INK, .5 * smoothstep(.016, .005, joints(p.xy, vec2(.62, .36)))); }',
    light: 'lamp(p, n, vec3(-1.9, 2.75, 1.7), 4.6, 14.) + .16 * ao(p, n)',
    sky: 'vec4(.2, 0., 0., 0.)',
  }),
};
night.feuer.glsl = night.feuer.glsl.replace('vec2 light(', `float glowing(vec3 p, vec3 n) {
  float a = 0.;
  for (int i = 0; i < 11; i++) { vec3 l = fire(i) + vec3(0, .7, 0) - p; float D = length(l); a += max(dot(n, l / D) * .8 + .2, 0.) * .9 / (.5 + D * D); }
  return a;
}
vec2 light(`);

export const churchyard = { ...inside, ...outside, ...night };
