// Places and moments that fit many situations. Nobody in them is a person of the game.
import { cast } from './people.js';
import { near, scene } from './scene.js';

const HALF = 1.5708;
const FLOOR = 'd = U(d, vec2(p.y - .01 * vn(p.xz * 5.) + .012 * step(.46, abs(fract(p.x * 3.2) - .5)), 5.));';
const grain = 'INK = max(INK, .35 * smoothstep(.75, .95, vn(vec2(p.x * 3., p.z * 70.))));';
// A bed along x with its head on the left: frame, straw sack, pillow.
const bed = (x, y, z) => `
  q = p - vec3(${x}, ${y}, ${z});
  d = U(d, vec2(box(q - vec3(0, -.1, 0), vec3(1.02, .09, .46), .015), 3.));
  vec3 posts = abs(q) - vec3(1., 0., .43);
  d = U(d, vec2(max(box(vec3(posts.x, q.y + .12, posts.z), vec3(.045, .42, .045), .01), q.x > 0. ? q.y - .12 : -1.), 3.));
  d = U(d, vec2(box(q - vec3(-1., .16, 0), vec3(.025, .16, .42), .01), 3.));
  d = U(d, vec2(box(q - vec3(.0, .04, 0), vec3(.96, .08, .41), .06) + .012 * vn(q.xz * 9.), 1.));
  d = U(d, vec2(ell(q - vec3(-.74, .16, 0), vec3(.2, .085, .32)) + .006 * sin(q.z * 23. + q.x * 11.), 1.));`;

export const general = {
  tisch: scene({
    cam: [0.02, 1.52, 2.6], target: [0.02, 1.02, 0], fov: 1.52, lightUv: [0.5, 0.45], main: [0.5, 0.6, 0.3, 0.2],
    cert: 'float CERT(vec3 p, float m) { return p.z < -1. ? .35 : p.y < .6 ? .55 : 1.; }',
    people: [
      cast('man', { at: [-0.98, 0, 0.5], turn: 0.95, pose: 'sit', lean: 0.12, hat: 'none', hair: 'short', head: { nod: 0.05 }, face: { look: [0.3, 0], brow: -0.4 }, right: [[0.25, 0.78, 0.22], [0.1, 0.83, 0.5], 'fist'], left: [[-0.26, 0.78, 0.2], [-0.16, 0.83, 0.46], 'open'] }),
      cast('woman', { at: [-0.34, 0, -0.42], turn: 0.2, pose: 'sit', lean: 0.1, face: { look: [0.4, 0] }, left: [[-0.25, 0.78, 0.2], [-0.08, 0.83, 0.46], 'open'], right: [[0.25, 0.78, 0.2], [0.06, 0.83, 0.46], 'open'] }),
      cast('youth', { at: [0.42, 0, -0.42], turn: -0.15, pose: 'sit', lean: 0.16, head: { nod: 0.25 }, face: { look: [0, -0.6], lids: 0.6 }, left: [[-0.25, 0.78, 0.2], [-0.1, 0.83, 0.46], 'open'], right: [[0.26, 0.76, 0.2], [0.14, 0.83, 0.42], 'open'] }),
      cast('oldman', { at: [1.02, 0, 0.42], turn: -0.95, pose: 'sit', lean: 0.14, face: { look: [-0.3, 0] }, left: [[-0.25, 0.8, 0.22], [-0.14, 0.95, 0.5], 'open'], right: [[0.25, 0.78, 0.2], [0.12, 0.83, 0.46], 'open'] }),
    ],
    things: `
  ${FLOOR}
  d = U(d, vec2(p.z + 2.2, 3.));
  d = U(d, vec2(box(p - vec3(.02, .77, .42), vec3(.86, .03, .42), .012), 3.));
  q = p - vec3(.02, .37, .42); q.xz = abs(q.xz);
  d = U(d, vec2(box(q - vec3(.76, 0, .34), vec3(.04, .38, .04), .008), 3.));
  d = U(d, candle(p - vec3(.06, .8, .32), .06));
  d = U(d, vec2(ell(p - vec3(-.12, .84, .56), vec3(.13, .055, .085)) + .004 * vn(p.xz * 60.), 8.));
  d = U(d, vec2(bowl(p - vec3(-.44, .865, .5), .072), 3.));
  d = U(d, vec2(bowl(p - vec3(.44, .865, .4), .072), 3.));
  d = U(d, vec2(bowl(p - vec3(.22, .865, .66), .072), 3.));
  d = U(d, vec2(bowl(p - vec3(-.2, .865, .22), .066), 3.));
  d = U(d, vec2(min(box(p - vec3(.02, .815, .6), vec3(.1, .004, .011), .002), cap(p, vec3(.1, .817, .6), vec3(.19, .817, .6), .012, .01)), 3.));`,
    lines: `if (m > 2.5 && m < 3.5 && p.y > .7 && p.y < .82) { ${grain} } if (m > 7.5 && p.y < .92 && p.y > .8) INK = max(INK, .5 * smoothstep(.02, .0, abs(fract(p.x * 14. + p.z * 8.) - .5) * .1));`,
    light: `lamp(p, n, vec3(.06, 1.12, .34), .62, 14.) + .5 * lamp(p, n, vec3(-.6, 2.2, 2.), 1.4, 10.) + .08 * ao(p, n)`,
  }),

  tuer: scene({
    cam: [0, 1.5, 2.5], target: [0.02, 1.2, 0], fov: 1.6, far: 40, snow: 0.45, main: [0.3, 0.62, 0.12, 0.26],
    cert: 'float CERT(vec3 p, float m) { return p.z < -.8 ? .72 : p.z < -.2 ? (abs(p.x - .2) < 1.3 ? 1. : .4) : p.y < .4 ? .55 : 1.; }',
    people: [
      cast('man', { at: [-0.62, 0, 0.3], turn: 0.5, hat: 'none', hair: 'long', head: { turn: -0.45 }, face: { look: [-0.2, 0], brow: -0.2 }, right: [[0.32, 1.1, 0.06], [0.44, 1.2, 0.22], 'open'], left: [[-0.27, 1.0, 0.12], [-0.12, 0.92, 0.3], 'fist'] }),
      cast('youth', { at: [0.5, 0, -1.4], turn: -0.12, hat: 'hood', hatCloth: 8, face: { brow: 0.5, look: [-0.3, 0] }, left: [[-0.26, 1.0, 0.14], [-0.08, 1.0, 0.28], 'open'], right: [[0.26, 1.0, 0.14], [0.07, 0.98, 0.3], 'open'] }),
      cast('oldman', { at: [1.02, 0, -1.75], turn: -0.3 }),
      cast('woman', { at: [0.12, 0, -1.95], turn: 0.1, size: 0.96 }),
    ],
    things: `
  d = U(d, vec2(p.z < -.55 ? p.y - .05 * fbm(p.xz * 1.6) : p.y - .01 * vn(p.xz * 5.), 5.));
  float hole = box(p - vec3(.58, .95, -.5), vec3(.62, 1.05, 1.), 0.);
  float wall = max(max(p.z + .42, -.68 - p.z), -hole) + .012 * vn(p.xy * 7.);
  d = U(d, vec2(wall * .85, 3.));
  d = U(d, vec2(max(max(box(p - vec3(.58, .98, -.42), vec3(.74, 1.16, .07), .01), -hole) , 0.), 3.));
  q = p - vec3(-.02, 1., -.46); q.xz *= rot(-1.62);
  vec3 leaf = q - vec3(.42, 0, 0);
  d = U(d, vec2((box(leaf, vec3(.42, 1., .035), .006) + .008 * smoothstep(.088, .096, abs((fract(leaf.x / .19) - .5) * .19))) * .85, 3.));
  d = U(d, vec2(box(leaf - vec3(.24, .22, .055), vec3(.2, .028, .022), .005), 6.));
  d = U(d, vec2(tor((leaf - vec3(.3, .05, .05)).xzy, .05, .009), 6.));`,
    lines: `if (m > 2.5 && m < 3.5) INK = max(INK, .35 * smoothstep(.72, .9, vn(vec2((p.x + p.z) * 80., p.y * 3.))) * step(-.5, p.z));`,
    light: `lamp(p, n, vec3(-1.3, 1.9, 1.7), 2.1, 12.) + (p.z < -.55 ? .75 * max(dot(n, normalize(vec3(-.5, .4, .75))), 0.) + .12 : 0.) + .12 * ao(p, n)`,
  }),

  tote: scene({
    cam: [0, 1.5, 2.6], target: [0.02, 1.0, 0], fov: 1.5, lightUv: [0.3, 0.5], main: [0.55, 0.45, 0.3, 0.14],
    cert: `float CERT(vec3 p, float m) { return p.z < -1.2 ? .55 * ${near(0, 1, -1.5, 0.8, 2.2)} : p.y < .35 ? .5 : 1.; }`,
    people: [
      cast('hooded', { at: [-0.98, 0, -0.32], turn: 0.55, head: { nod: 0.3 }, face: { look: [0.2, -0.7], lids: 0.55, brow: 0.5 }, left: [[-0.25, 1.02, 0.14], [-0.05, 1.06, 0.3], 'open'], right: [[0.25, 1.02, 0.14], [0.05, 1.05, 0.31], 'open'] }),
      cast('woman', { at: [0.98, 0, -0.3], turn: -0.7, pose: 'kneel', lean: 0.2, head: { nod: 0.35 }, face: { look: [-0.2, -0.7], lids: 0.5, brow: 0.9 }, left: [[-0.25, 0.7, 0.22], [-0.05, 0.72, 0.42], 'open'], right: [[0.25, 0.7, 0.22], [0.08, 0.72, 0.42], 'open'] }),
    ],
    things: `
  ${FLOOR}
  d = U(d, vec2(p.z + 1.7 + .012 * smoothstep(.02, 0., joints(p.xy, vec2(.6, .34))), 3.));
  d = U(d, vec2(box(p - vec3(0, .56, .35), vec3(1.05, .035, .36), .01), 3.));
  q = p - vec3(0, .28, .35); q.x = abs(q.x) - .8; q.xy *= rot(.0); q.z = abs(q.z) - .26;
  d = U(d, vec2(box(q, vec3(.035, .28, .035), .006), 3.));
  // the cloth lies on head, chest, knees and feet and hangs down at the side
  q = p - vec3(0, .62, .35);
  float lies = smin(ell(q - vec3(-.76, .08, 0), vec3(.13, .15, .12)), ell(q - vec3(-.34, .06, 0), vec3(.34, .15, .24)), .12);
  lies = smin(lies, cap(q, vec3(-.1, .04, 0), vec3(.62, .03, 0), .13, .1), .12);
  lies = smin(lies, ell(q - vec3(.8, .1, 0), vec3(.075, .15, .11)), .1);
  float hang = max(box(q - vec3(0, -.09, 0), vec3(1.0, .13, .375), .02), -box(q - vec3(0, -.2, 0), vec3(2., .2, .355), 0.));
  float cloth = smin(lies, hang, .1) + .006 * sin(q.x * 17. + 4. * vn(q.xz * 5.)) + .009 * sin(q.x * 31.) * smoothstep(.0, -.15, q.y);
  d = U(d, vec2(max(cloth, -.215 - q.y - .02 * sin(q.x * 9.)) * .75, 1.));
  d = U(d, vec2(handAt(q, vec3(-.12, .0, .3), vec3(-.1, -.12, .41), 1., 1.), 2.));
  d = U(d, candle(p - vec3(-.62, 0., .95), .1));
  d = U(d, vec2(box(p - vec3(-.62, -.02, .95), vec3(.1, .03, .1), .01), 3.));
  d = U(d, candle(p - vec3(-1.16, .595, .35) + vec3(-.16, 0, -.22), .06));`,
    lines: 'if (m < 1.5 && p.y > .4 && p.y < .85 && abs(p.x) < 1.) INK = max(INK, .4 * smoothstep(.93, 1., sin(p.x * 26. + 5. * vn(p.xz * 4.) + p.y * 6.)) * smoothstep(.45, .7, vn(p.xy * 6.)));',
    light: 'lamp(p, n, vec3(-.95, 1.05, .75), 1.25, 12.) + .4 * lamp(p, n, vec3(.8, 2.2, 2.), 1.4, 10.) + .08 * ao(p, n)',
  }),

  wache: scene({
    cam: [0, 1.25, 2.6], target: [0.06, 0.86, 0], fov: 1.6, far: 40, snow: 0.5, gain: 1.05, skyCert: 0.5, main: [0.42, 0.55, 0.12, 0.2],
    cert: 'float CERT(vec3 p, float m) { return p.y < .1 ? .55 : abs(p.x) > 1.5 ? .45 : 1.; }',
    people: [cast('man', { at: [-0.28, 0, -0.1], turn: 0.28, pose: 'sit', lean: 0.02, hatCloth: 8, cloth: 6, neck: 'scarf', neckCloth: 1, head: { nod: 0.42, tilt: 0.2, turn: -0.1 }, face: { lids: 0, brow: 0.1, mouth: -0.1 },
      right: [[0.29, 0.72, 0.12], [0.16, 0.6, 0.36], 'open'], left: [[-0.29, 0.72, 0.12], [-0.14, 0.62, 0.36], 'open'] })],
    things: `
  ${'d = U(d, vec2((p.y - .05 * fbm(p.xz * 1.6)) * .85, 5.));'}
  float top = 1.55 + .15 * vn(vec2(p.x * 2.2, 1.)), j = joints(p.xy, vec2(.5, .28));
  float wall = box(p - vec3(-1.4, top * .5, -.62), vec3(2.1, top * .5, .24), .03) + .015 * vn(p.xy * 7.) + .012 * smoothstep(.02, 0., j);
  d = U(d, vec2(wall * .85, 3.));
  d = U(d, vec2(box(p - vec3(.86, 1.15, -.62), vec3(.2, 1.35, .32), .03), 3.));
  d = U(d, vec2(box(p - vec3(-.3, .22, -.15), vec3(.42, .2, .2), .04) + .02 * vn(p.xy * 9.), 3.));
  q = p - vec3(.34, -.35, .22); q.xy *= rot(.1); q.yz *= rot(.14);
  d = U(d, vec2(halberd(q), 3.));
  q = p - vec3(.66, .36, .02);
  d = U(d, vec2(box(p - vec3(.66, .18, .02), vec3(.2, .18, .17), .03) + .02 * vn(p.xy * 9.), 3.));
  float lantern = max(abs(box(q - vec3(0, .11, 0), vec3(.07, .11, .07), .006)) - .006, -min(box(q - vec3(0, .11, 0), vec3(.052, .085, .2), 0.), box(q - vec3(0, .11, 0), vec3(.2, .085, .052), 0.)));
  lantern = min(lantern, cone(q - vec3(0, .22, 0), .085, .02, .06));
  d = U(d, vec2(min(lantern, tor((q - vec3(0, .32, 0)).xzy, .035, .006)), 6.));
  d = U(d, vec2(ell(q - vec3(0, .09, 0), vec3(.018, .05, .018)), 4.));
  q = p - vec3(1.6, 1.25, -.75); q.xz *= rot(-.5);
  d = U(d, vec2((box(q, vec3(.6, 1.2, .03), .005) + .01 * smoothstep(.09, .1, abs((fract(q.x / .22) - .5) * .22))) * .85, 3.));`,
    lines: 'if (m > 2.5 && m < 3.5 && p.z < -.3 && p.x < 1.) INK = max(INK, .5 * smoothstep(.018, .005, joints(p.xy, vec2(.5, .28))) * step(.3, vn(p.xy * 3.)));',
    light: '.75 * sun(p, n, normalize(vec3(-.5, .55, .7)), 9.) + .8 * lamp(p, n, vec3(.66, .5, .3), .5, 10.) + .1 * ao(p, n)',
    sky: 'vec4(length(uv - vec2(.58, .3)) < .05 ? 1. : .22 + .16 * fbm(uv * vec2(2.2, 5.)) + .25 * exp(-length(uv - vec2(.58, .3)) * 7.), 0., 0., 0.)',
  }),

  gefangene: scene({
    cam: [0, 1.2, 2.7], target: [0.02, 0.66, 0], fov: 1.6, main: [0.48, 0.5, 0.2, 0.24],
    cert: `float CERT(vec3 p, float m) { return p.z < -.8 ? .8 * ${near(0, 0.9, -1, 0.9, 2.2)} : 1.; }`,
    people: [
      cast('youth', { at: [-0.05, -0.36, 0.25], turn: 0.05, pose: 'sit', lean: 0.18, head: { nod: -0.05 }, face: { look: [0, 0.1], brow: 0.2, mouth: -0.35, lids: 0.75, gaunt: 1.1 }, left: [[-0.26, 0.76, 0.2], [-0.045, 0.72, 0.46], 'fist'], right: [[0.26, 0.76, 0.2], [0.045, 0.72, 0.46], 'fist'] }),
      cast('man', { at: [-0.92, -0.36, -0.2], turn: 0.5, pose: 'sit', lean: 0.32, hat: 'none', hair: 'wild', head: { nod: 0.4 }, face: { lids: 0.4, look: [0, -0.7] }, left: [[-0.26, 0.74, 0.22], [-0.045, 0.7, 0.44], 'fist'], right: [[0.26, 0.74, 0.22], [0.045, 0.7, 0.44], 'fist'] }),
      cast('woman', { at: [0.88, -0.36, -0.15], turn: -0.5, pose: 'sit', lean: 0.12, neck: 'none', cloth: 8, face: { look: [-0.4, 0], lids: 0.8, brow: 0.2 }, left: [[-0.26, 0.76, 0.2], [-0.045, 0.72, 0.42], 'fist'], right: [[0.26, 0.76, 0.2], [0.045, 0.72, 0.42], 'fist'] }),
    ],
    things: `
  d = U(d, vec2(p.y - .02 * vn(p.xz * 5.) - .012 * vn(vec2(p.x * 40. + p.z * 13., p.z * 9.)), 5.));
  float j = joints(p.xy, vec2(.56, .32));
  d = U(d, vec2((p.z + 1.1 + .02 * smoothstep(.02, 0., j) - .02 * vn(p.xy * 6.)) * .8, 3.));
  for (int i = 0; i < 3; i++) {
    float y = i == 1 ? .69 : .71, z = i == 0 ? .4 : i == 1 ? .38 : .36;
    q = inPerson(i, p) - vec3(0, y, z);
    float bonds = 1e3;
    for (int k = 0; k < 3; k++) bonds = min(bonds, length(vec2(length(vec2(max(abs(q.x) - .07, 0.), q.y)) - .07, q.z + .055 - .034 * float(k) - .1 * q.x)) - .015);
    d = U(d, vec2(bonds * .9, 6.));
  }
  vec3 a = vec3(-.02, .3, .66), b = vec3(.45, .03, .55), c = vec3(1.55, .55, -1.05);
  d = U(d, vec2(min(cap(p, a, b, .012, .012), cap(p, b, c, .012, .012)) + .002 * sin(p.x * 90.), 6.));
  d = U(d, vec2(tor((p - vec3(1.55, .55, -1.04)).xzy, .06, .012), 6.));
  d = U(d, vec2(bowl(p - vec3(-.62, .09, .72), .08), 3.));`,
    lines: `for (int i = 0; i < 3; i++) if (m > 5.5 && m < 6.5) { vec3 r = inPerson(i, p) - vec3(0, i == 1 ? .69 : .71, i == 0 ? .4 : i == 1 ? .38 : .36); if (abs(r.z + .02) < .075 && length(r.xy) < .16 && length(r.xy) > .06) INK = max(INK, .85 * smoothstep(.3, .5, fract((r.x + r.y) * 38. + r.z * 20.))); }
  if (m > 2.5 && m < 3.5 && p.z < -1.) INK = max(INK, .5 * smoothstep(.02, .006, joints(p.xy, vec2(.56, .32)))); if (m > 4.5 && m < 5.5) INK = max(INK, .5 * smoothstep(.72, .85, vn(vec2(p.x * 26. + p.z * 22., p.z * 26. - p.x * 5.))));`,
    light: 'lamp(p, n, vec3(-1.1, 1.9, 1.4), 1.8, 12.) + .1 * ao(p, n)',
  }),

  bett: scene({
    cam: [0.3, 1.55, 2.45], target: [0.02, 0.72, 0], fov: 1.3, lightUv: [0.25, 0.6], main: [0.5, 0.42, 0.3, 0.16],
    cert: `float CERT(vec3 p, float m) { return p.z < -.7 ? .8 * ${near(0.1, 1.1, -1, 0.8, 1.9)} : p.y < .2 ? .5 : 1.; }`,
    things: `
  ${FLOOR}
  float hole = box(p - vec3(1.0, .9, -1.), vec3(.4, 1.0, .5), 0.);
  d = U(d, vec2(max(p.z + .95, -hole) + .008 * vn(p.xy * 7.), 3.));
  d = U(d, vec2(p.z + 2.6, 6.));
  ${bed('-.12', '.5', '.1')}
  // the blanket is thrown back, the pillow keeps the hollow of a head
  q = p - vec3(.42, .62, .14);
  float fold = .5 + .5 * sin(q.x * 9. + 2. * sin(q.z * 6.));
  float blanket = smin(box(q, vec3(.42, .05, .47), .045), cap(q, vec3(-.4, .05, -.4), vec3(-.3, .09, .42), .075, .095), .06);
  blanket = smin(blanket, box(q - vec3(.05, -.2, .47), vec3(.34, .22, .03), .02), .06) - .016 * fold - .01 * vn(q.xy * 14.);
  d = U(d, vec2(blanket * .7, 8.));
  d.x = max(d.x, -ell(p - vec3(-.86, .79, .12), vec3(.12, .07, .13)));
  q = p - vec3(-.95, .3, .78);
  d = U(d, vec2(min(cyl(q - vec3(0, .02, 0), .17, .02), min(cap(q, vec3(.08, 0, .08), vec3(.13, -.3, .13), .018, .015), min(cap(q, vec3(-.1, 0, .05), vec3(-.15, -.3, .08), .018, .015), cap(q, vec3(0, 0, -.1), vec3(0, -.3, -.15), .018, .015)))), 3.));
  d = U(d, candle(q - vec3(-.04, .04, 0), .065));
  d = U(d, vec2(bowl(q - vec3(.09, .1, .04), .06), 3.));
  for (int i = 0; i < 2; i++) {
    vec3 k = p - vec3(.12 + .17 * float(i), .05, .86 + .06 * float(i)); k.xz *= rot(.5 - .4 * float(i));
    float shoe = smin(ell(k - vec3(0, 0, .05), vec3(.05, .04, .115)), ell(k - vec3(0, .035, -.045), vec3(.045, .06, .06)), .03);
    d = U(d, vec2(max(shoe, -ell(k - vec3(0, .075, -.04), vec3(.032, .07, .045))), 6.));
  }
  q = p - vec3(1.42, .95, -1.0); q.xz *= rot(-.75);
  d = U(d, vec2(box(q - vec3(.36, 0, 0), vec3(.38, .98, .03), .006), 3.));`,
    lines: 'if (m > 2.5 && m < 3.5 && p.y > .3 && p.z > -.5) INK = max(INK, .3 * smoothstep(.75, .95, vn(vec2(p.x * 4., p.y * 70.)))); if (m > 7.5) INK = max(INK, .4 * smoothstep(.95, 1., sin(p.x * 34. + 6. * vn(p.xz * 5.))));',
    light: 'lamp(p, n, vec3(-1.0, .7, .95), .9, 12.) + 1.1 * lamp(p, n, vec3(-.4, 2.1, 1.9), 1.6, 10.) + .08 * ao(p, n)',
  }),

  kranke: scene({
    cam: [0.1, 1.5, 2.45], target: [0.02, 1.0, 0], fov: 1.4, lightUv: [0.3, 0.55], main: [0.36, 0.38, 0.16, 0.12],
    cert: `float CERT(vec3 p, float m) { return p.z < -.9 ? .5 * ${near(0, 1.1, -1, 0.8, 1.9)} : p.y < .2 ? .5 : 1.; }`,
    people: [
      cast('youth', { at: [0.92, 0.66, 0.18], turn: HALF, pitch: HALF, neck: 'none', head: { turn: -0.75, nod: 0.1 }, face: { lids: 0.5, brow: 0.9, gaunt: 1.2, look: [-0.2, 0] }, right: [[0.29, 1.05, 0.06], [0.14, 0.9, 0.2], 'open'] }),
      cast('woman', { at: [0.22, 0, -0.62], turn: -0.35, pose: 'sit', lean: 0.4, sleeve: 1, head: { nod: 0.1 }, face: { look: [-0.4, -0.5], brow: 0.8, lids: 0.65 }, left: [[-0.3, 0.86, 0.36], [-0.2, 0.86, 0.72], 'open'], right: [[0.26, 0.8, 0.3], [0.1, 0.84, 0.62], 'open'] }),
      cast('hooded', { at: [1.05, 0, -0.75], turn: -0.5, head: { nod: 0.15 }, face: { look: [-0.3, -0.5] }, left: [[-0.25, 1.02, 0.14], [-0.03, 1.04, 0.3], 'open'], right: [[0.25, 1.02, 0.14], [0.04, 1.02, 0.31], 'open'] }),
    ],
    things: `
  ${FLOOR}
  d = U(d, vec2(p.z + 1.3 + .008 * vn(p.xy * 7.), 3.));
  ${bed('-.05', '.5', '.18')}
  q = p - vec3(.3, .64, .2);
  float blanket = smin(box(q, vec3(.66, .09, .47), .07), ell(q - vec3(-.1, .07, 0), vec3(.6, .13, .24)), .08);
  blanket = smin(blanket, box(q - vec3(0, -.2, .47), vec3(.62, .24, .03), .02), .06) - .014 * sin(q.x * 13. + 2. * sin(q.z * 6.)) - .01 * vn(q.xy * 14.);
  d = U(d, vec2(blanket * .7, 8.));
  q = p - vec3(-1.02, .3, .82);
  d = U(d, vec2(min(cyl(q - vec3(0, .02, 0), .17, .02), min(cap(q, vec3(.08, 0, .08), vec3(.13, -.3, .13), .018, .015), cap(q, vec3(-.1, 0, .05), vec3(-.15, -.3, .08), .018, .015))), 3.));
  d = U(d, candle(q - vec3(-.04, .04, 0), .065));
  d = U(d, vec2(bowl(q - vec3(.09, .1, .04), .06), 3.));`,
    lines: 'if (m > 2.5 && m < 3.5 && p.y > .3 && p.z > -.5) INK = max(INK, .3 * smoothstep(.75, .95, vn(vec2(p.x * 4., p.y * 70.)))); if (m > 7.5 && p.y < .85 && p.z > -.4) INK = max(INK, .4 * smoothstep(.95, 1., sin(p.x * 30. + 6. * vn(p.xz * 5.))));',
    light: 'lamp(p, n, vec3(-1.05, .7, .9), .8, 12.) + .7 * lamp(p, n, vec3(-.6, 2.1, 1.9), 1.7, 10.) + .08 * ao(p, n)',
  }),
};
