// The broadcasting house of „Die Stadt, die mitschreibt“: a hall with a wall that writes down what repeats.
import { cast } from './people.js';
import { scene } from './scene.js';

export const city = {
  halle: scene({
    cam: [0, 1.6, 3.2], target: [0.05, 1.5, -1], fov: 1.42, far: 20, gain: 0.95, lightUv: [0.62, 0.55], main: [0.27, 0.42, 0.12, 0.28],
    cert: 'float CERT(vec3 p, float m) { return p.z < -1.8 ? mix(1., .2, smoothstep(1.2, 2.7, abs(p.x - .15))) * mix(1., .4, smoothstep(2.4, 3.1, p.y)) : p.y < .15 ? .55 : 1.; }',
    parts: `
float pen(float x, float row) { return .02 * sin(x * 74. + 3. * vn(vec2(x * 9., row))) * (.35 + 1.1 * vn(vec2(x * 17., row * 3.))) + .016 * sin(x * 31. + row * 2.) * vn(vec2(x * 13., row * 5.)); }
float written(vec2 q) { // lines of handwriting nobody can read yet, the last one breaks off
  float y = q.y - 2.62, row = floor(-y / .2);
  if (row < 0. || row > 7.) return 0.;
  float width = row > 6.5 ? .1 : 1.35 - .3 * h1(row + 2.), x = q.x + .95;
  if (x < 0. || x > width + .5) return 0.;
  float v = fract(-y / .2) * .2 - .1, word = vn(vec2(x * 5.5, row * 9.));
  if (word < .24) return 0.;
  float a = pen(x, row), slope = (pen(x + .001, row) - a) / .001;
  return smoothstep(.0075, .0025, abs(v - a) / sqrt(1. + slope * slope));
}`,
    people: [
      cast('ilvy', { at: [-0.88, 0, 0.35], turn: 2.0, hatCloth: 8, cloth: 6, head: { turn: -0.75 }, face: { look: [-0.3, 0.1] }, right: [[0.28, 1.12, 0.1], [0.22, 1.36, 0.32], 'fist'], left: [[-0.27, 1.0, 0.08], [-0.2, 0.86, 0.24], 'open'] }),
      cast('rasul', { at: [1.32, 0, -0.35], turn: -0.55, face: { look: [-0.3, 0] }, left: [[-0.27, 1.02, 0.14], [0.05, 1.08, 0.27], 'sleeve'], right: [[0.27, 1.02, 0.14], [-0.03, 1.13, 0.29], 'sleeve'] }),
    ],
    things: `
  d = U(d, vec2(p.y + .008 * smoothstep(.0, .012, min(abs(fract(p.x * 1.6) - .5), abs(fract(p.z * 1.6) - .5)) * .3) - .008, 5.));
  d = U(d, vec2(p.z + 2.2 + .004 * vn(p.xy * 9.), 1.));
  for (int i = 0; i < 2; i++) { q = p - vec3(i == 0 ? -1.75 : 2.05, 0, -1.7); d = U(d, vec2(max(box(q - vec3(0, 2., 0), vec3(.17, 2., .17), .02), -.012 + .0 * q.x), 3.)); d = U(d, vec2(box(q - vec3(0, .1, 0), vec3(.22, .1, .22), .01), 3.)); }
  // the cloth that covered the wall hangs from one nail
  q = p - vec3(1.12, 1.7, -2.08);
  float w = .13 + .3 * smoothstep(1., -.9, q.y);
  float fall = box(q, vec3(w, .92, .03), .02) - .035 * sin(q.x * 34. + q.y * 2.) * smoothstep(1., .2, q.y);
  d = U(d, vec2(fall * .5, 1.));
  d = U(d, vec2(box(p - vec3(1.05, .03, -1.75), vec3(.5, .05, .22), .05) + .03 * sin(p.x * 19. + p.z * 11.), 8.));
  // a glass of light on a stool
  q = p - vec3(.42, 0, .25);
  d = U(d, vec2(cyl(q - vec3(0, .56, 0), .2, .02), 3.));
  for (int i = 0; i < 3; i++) { float a = float(i) * 2.09 + .5; d = U(d, vec2(cap(q, vec3(.12 * cos(a), .55, .12 * sin(a)), vec3(.2 * cos(a), 0., .2 * sin(a)), .017, .014), 3.)); }
  d = U(d, vec2(cyl(q - vec3(0, .69, 0), .062, .095) - .006, 1.));
  d = U(d, vec2(cyl(q - vec3(0, .8, 0), .068, .014), 6.));
  q = inPerson(0, p) - vec3(.22, 1.36, .36);
  d = U(d, vec2(ell(q - vec3(0, -.07, .01), vec3(.05, .13, .028)) + .012 * sin(q.x * 70. + q.y * 20.), 1.));`,
    lines: `
  if (m < 1.5 && p.z < -2.1) INK = max(INK, .95 * written(p.xy));
  if (m < 1.5 && length(p - vec3(.42, .69, .25)) < .15) { INK = 0.; red = .62 * smoothstep(.055, .02, length((p.xy - vec2(.42, .67)) * vec2(1., .7))); }`,
    light: 'lamp(p, n, vec3(.42, 1.0, .72), 1.05, 10.) + .8 * lamp(p, n, vec3(-.3, 2.8, 1.9), 2.6, 10.) + .12 * ao(p, n) + (length(p - vec3(.42, .69, .25)) < .12 ? 1. : 0.)',
    sky: 'vec4(.3, 0., 0., 0.)',
  }),
};
