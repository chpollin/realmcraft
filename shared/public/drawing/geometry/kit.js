// Ready-made things an invented world is put together from. Each is a distance function in GLSL:
//   vec2 k_name(vec3 q, vec3 s, float v, vec4 k)
// with q from the middle of its foot, s its width, height and depth, v the number of its form and
// k = seed, tone, how many (storeys, legs, steps), unused. It returns distance and material. `sizes` has one
// size per form, `reach` says how far something sticks out of its box, `flat`, `back`, `plateau`, `hill` and
// `ramp` say where something can stand on it, `lamp` where its flame is.
//
// A material is a surface times ten plus a tone. Tones: 0 as the thing asks, 1 light, 3 grey, 4 flame, 6 dark,
// 8 between, 9 the second colour. Surfaces: 1 boards, 2 stones, 3 grain, 4 shingles, 5 fur and straw, 6 folds,
// 7 plates, 8 leaves, 9 cracks, 10 writing, 11 scales, 12 waves, 13 a screen, 14 bands
//
// A length without a unit is a metre times M, because distant views are computed on a smaller scale.

export const COMMON = `
const float TAU = 6.2832;
vec3 onFoot(vec3 q, float h) { return q - vec3(0, .5 * h, 0); }
float block(vec3 q, vec3 s, float r) { return box(onFoot(q, s.y), .5 * s, r); }
float gable(vec3 q, float w, float h, float l) { // ridge along x
  vec2 n = normalize(vec2(h, .5 * w));
  return max(dot(vec2(abs(q.z), q.y - h), n), max(abs(q.x) - .5 * l, -q.y));
}
float pyramid(vec3 q, float w, float h, float l) { return max(max(dot(vec2(abs(q.x), q.y - h), normalize(vec2(h, .5 * l))), dot(vec2(abs(q.z), q.y - h), normalize(vec2(h, .5 * w)))), -q.y); }
float half_(vec3 q, vec3 r) { return max(ell(q, r), -q.y); }
vec3 sector(vec3 q, float n) { // one of n equal parts around the y axis, turned to +x
  float a = TAU / n, b = mod(atan(q.z, q.x) + .5 * a, a) - .5 * a, l = length(q.xz);
  return vec3(l * cos(b), q.y, l * sin(b));
}
float sectorId(vec3 q, float n) { return floor(atan(q.z, q.x) / TAU * n + .5); }
float cell(float x, float c) { return mod(x + .5 * c, c) - .5 * c; }
// Openings in the walls of a box: how deep the point lies in one. Below zero it is inside.
float openings(vec3 q, vec3 h, float b, float rows, float wide, float tall) {
  float c = b / rows, nx = max(floor(2. * h.x / (c * .95)), 1.), nz = max(floor(2. * h.z / (c * .95)), 1.);
  float wx = 2. * h.x / nx, wz = 2. * h.z / nz, y = abs(mod(q.y, c) - .56 * c) - tall * c;
  float front = max(abs(mod(q.x + h.x, wx) - .5 * wx) - wide * wx, abs(abs(q.z) - h.z) - .05 * c);
  float side = max(abs(mod(q.z + h.z, wz) - .5 * wz) - wide * wz, abs(abs(q.x) - h.x) - .05 * c);
  return max(min(front, side), max(y, q.y - b));
}
float wheel(vec3 q, float r, float w, float spokes) { // stands in the xy plane, axis along z
  float l = length(q.xy), a = cell(atan(q.y, q.x), TAU / spokes);
  float d = max(abs(l - r * .92) - .08 * r, abs(q.z) - w);
  return min(d, max(max(abs(l * sin(a)) - .04 * r, l - r * .9), abs(q.z) - .5 * w)) * .9;
}
float hull(vec3 q, vec3 s) { // a boat along x, open at the top
  float x = 2. * q.x / s.x, y = clamp(q.y / s.y, 0., 1.), w = .5 * s.z * (1. - .85 * x * x * x * x - .15 * x * x) * (.45 + .55 * sqrt(y));
  float rim = s.y * (1. + .3 * x * x);
  float d = max(abs(q.z) - w, max(-q.y, max(q.y - rim, abs(q.x) - .5 * s.x)));
  return max(d, -max(abs(q.z) - w + .09 * s.z, .35 * s.y - q.y)) * .6;
}
float sail(vec3 q, float w, float h) { // hangs from a yard, blown towards +z
  float b = .22 * w * (1. - pow(2. * q.y / h, 2.));
  return max(box(q - vec3(0, 0, b), vec3(.5 * w * (1. - .12 * q.y / h), .5 * h, .012 * w), .004), -1e3) * .6;
}
`;

// Where the terraces of the giant tree are: x, y, z and radius, as parts of its size
const TERRACES = [[-0.33, 0.5, 0.08, 0.17], [0.34, 0.42, 0.06, 0.16], [-0.17, 0.74, -0.02, 0.17], [0.21, 0.68, 0.02, 0.18], [0.01, 0.95, 0, 0.16]];

export const KIT = {
  // buildings
  house: {
    size: [9, 7, 7], tone: 'light', forms: ['gable', 'flat', 'hip', 'shed', 'dome', 'ruin'], many: (s) => Math.round(s[1] / 4.5), flat: 0.95,
    glsl: `
  float roof = v < .5 ? .44 : v < 1.5 ? .05 : v < 2.5 ? .42 : v < 3.5 ? .22 : v < 4.5 ? .4 : 0.;
  float b = s.y * (1. - roof), h = s.y * roof, e = .05 * s.z;
  vec3 o = vec3(.5 * s.x - e, .5 * b, .5 * s.z - e);
  float d = box(onFoot(q, b), o, .006 * s.y), c = b / k.z;
  if (v > 4.5) {
    d = max(d, -box(q - vec3(0, .5 * b + .1 * s.y, 0), o - vec3(.09 * s.z, 0, .09 * s.z), 0.));
    d = max(d, (q.y - s.y * (.42 + .6 * vn(q.xz * 4. / s.z + k.x))) * .5);
  }
  float open = openings(q, o, b, k.z, .19, .2);
  open = min(open, box(q - vec3(-.12 * s.x, .32 * c, o.z), vec3(.13 * c + .02 * s.x, .32 * c, .05 * c), 0.));
  d = max(d, -open);
  vec2 r = vec2(d, open < .02 * c ? 6. : 0.);
  vec3 t = q - vec3(0, b, 0);
  if (v < .5) r = U(r, vec2(gable(t + vec3(0, .02 * s.y, 0), s.z * 1.06, h, s.x), 48.));
  else if (v < 1.5) r = U(r, vec2(block(t, vec3(s.x, h, s.z), .01), 0.));
  else if (v < 2.5) r = U(r, vec2(pyramid(t + vec3(0, .02 * s.y, 0), s.z * 1.05, h, s.x * 1.05), 48.));
  else if (v < 3.5) r = U(r, vec2(max(max(dot(vec2(t.z, t.y), normalize(vec2(h, s.z))) - .5 * h * .95, -t.y), max(abs(t.x) - .5 * s.x, abs(t.z) - .52 * s.z)), 48.));
  else if (v < 4.5) r = U(r, vec2(half_(t, vec3(o.x, h, o.z)), 0.));
  if (v < 3.5 && k.x > .35) r = U(r, vec2(block(q - vec3(.24 * s.x, .6 * s.y, -.1 * s.z), vec3(.07 * s.x, .42 * s.y, .07 * s.x), .005), 23.));
  return r;`,
  },
  tower: {
    size: [6, 20, 6], tone: 'grey', forms: ['battlements', 'cone', 'dome', 'broken', 'square'], many: (s) => Math.round(s[1] / 5),
    glsl: `
  float roof = v < .5 ? 0. : v < 1.5 ? .3 : v < 2.5 ? .16 : v < 3.5 ? 0. : .34, b = s.y * (1. - roof), R = .5 * s.x, l = length(q.xz), a = atan(q.x, q.z);
  bool square = v > 3.5;
  float d = square ? block(q, vec3(s.x * .84, b, s.z * .84), .01) : cone(q, R * .92, R * .78, b);
  float c = b / k.z, y = abs(mod(q.y, c) - .55 * c) - .2 * c;
  float open = square ? openings(q, vec3(.42 * s.x, 0, .42 * s.z), b, k.z, .11, .2) : max(max(abs(cell(a, TAU / 5.)) * l - .1 * R, abs(l - .84 * R) - .12 * R), max(y, q.y - b));
  open = min(open, max(abs(q.x) - .22 * R, max(q.y - .1 * b - .02 * s.y, .5 * R - q.z)));
  if (v < .5) {
    float crown = max(max(l - R, .74 * R - l), abs(q.y - .965 * s.y) - .055 * s.y);
    crown = max(crown, -max(abs(cell(a, TAU / 9.)) * l - .15 * R, .97 * s.y - q.y));
    d = min(d, crown);
  }
  if (v > 2.5 && v < 3.5) d = max(max(d, (q.y - s.y * (.62 + .38 * sin(a * 1.5 + k.x * 6.) + .1 * sin(a * 7.))) * .4), -max(l - .6 * R, .5 * s.y - q.y));
  d = max(d, -open);
  vec2 r = vec2(d, open < .02 * R ? 6. : 20.);
  vec3 t = q - vec3(0, b, 0);
  if (v > .5 && v < 1.5) r = U(r, vec2(cone(t, R * 1.08, .01 * R, s.y * roof), 48.));
  if (v > 1.5 && v < 2.5) { r = U(r, vec2(half_(t, vec3(.92 * R, s.y * roof * .85, .92 * R)), 3.)); r = U(r, vec2(cap(t, vec3(0, s.y * roof * .8, 0), vec3(0, s.y * roof * 1.2, 0), .05 * R, .02 * R), 6.)); }
  if (square) r = U(r, vec2(pyramid(t, s.z * .92, s.y * roof, s.x * .92), 48.));
  return r;`,
  },
  block: {
    reach: () => 1.45, size: [16, 22, 12], tone: 'light', forms: ['plain', 'balconies', 'glass'], many: (s) => Math.round(s[1] / 3), flat: 0.97,
    glsl: `
  vec3 h = .5 * s; float b = .96 * s.y, c = b / k.z;
  float d = block(q, vec3(s.x, b, s.z), .004 * s.x);
  float open = openings(q, h, b, k.z, v > 1.5 ? .4 : .26, v > 1.5 ? .36 : .27);
  open = min(open, box(q - vec3(0, .4 * c, h.z), vec3(.3 * c, .4 * c, .12 * c), 0.));
  d = max(d, -open);
  vec2 r = vec2(d, open < .02 * c ? (h1(floor(q.x * 1.3 / c) + 7. * floor(q.y / c) + k.x) > .8 ? 1. : 6.) : 0.);
  if (v > .5 && v < 1.5) { // balconies with rails
    float n = max(floor(s.x / (c * 1.9)), 1.), w = s.x / n, x = abs(mod(q.x + h.x, w) - .5 * w) - .36 * w, y = mod(q.y, c);
    float slab = max(max(x, abs(q.z - h.z - .25 * c) - .25 * c), max(max(y - .4 * c, -(y - .04 * c)), max(max(q.y - b, .9 * c - q.y), abs(q.x) - h.x)));
    slab = max(slab, -max(max(x + .04 * c, abs(q.z - h.z - .2 * c) - .25 * c), .1 * c - y));
    r = U(r, vec2(slab, 13.));
  }
  r = U(r, vec2(block(q - vec3(.2 * s.x, b, 0), vec3(.2 * s.x, .05 * s.y + .3 * c, .3 * s.z), .01), 3.));
  r = U(r, vec2(cap(q, vec3(-.3 * s.x, b, 0), vec3(-.3 * s.x, b + 1.1 * c, 0), .03 * c, .02 * c), 6.));
  return r;`,
  },
  hut: {
    size: [5, 4.5, 5], tone: 'light', forms: ['straw', 'stilts', 'earth'],
    glsl: `
  float R = .5 * s.x, l = length(q.xz), low = v > .5 && v < 1.5 ? .32 * s.y : 0.;
  vec3 t = q - vec3(0, low, 0); float h = s.y - low;
  float d = v > 1.5 ? half_(t, vec3(R, h * .96, .5 * s.z)) : cyl(onFoot(t, .5 * h), .76 * R, .25 * h);
  float open = max(abs(t.x) - .2 * R, max(t.y - .34 * h, .3 * R - t.z));
  d = max(d, -open);
  vec2 r = vec2(d, open < .03 * R ? 6. : v > 1.5 ? 50. : 10.);
  if (v < 1.5) r = U(r, vec2(cone(t - vec3(0, .42 * h, 0), 1.06 * R, .03 * R, .58 * h) + .03 * R * sin(12. * t.y / h), 58.));
  if (low > 0.) { r = U(r, vec2(cyl(t, .9 * R, .02 * s.y), 3.)); vec3 w = sector(q, 6.); r = U(r, vec2(cap(w, vec3(.72 * R, 0, 0), vec3(.7 * R, low, 0), .05 * R, .05 * R), 6.)); r = U(r, vec2(max(abs(abs(q.x) - .12 * R) - .025 * R, max(abs(q.z - .95 * R - .2 * (low - q.y)) - .03 * R, q.y - low)), 3.)); }
  return r;`,
  },
  tent: {
    size: [5, 3, 4], tone: 'light', forms: ['ridge', 'cone', 'yurt', 'stall'],
    glsl: `
  if (v < .5) { q = vec3(q.z, q.y, -q.x); s = s.zyx; } // its opening is in front
  vec3 h = .5 * s; float R = min(h.x, h.z);
  if (v < .5) {
    float sag = .05 * s.y * cos(q.x / s.x * 9.), d = gable(q + vec3(0, 0, 0), s.z, s.y + sag, s.x);
    d = max(d, -max(gable(q, s.z * .5, s.y * .86, s.x * 2.), h.x * .1 - q.x));
    return U(vec2(d * .85, 60.), vec2(min(cap(q, vec3(h.x, 0, 0), vec3(h.x, s.y * 1.08, 0), .012 * s.y, .012 * s.y), cap(q, vec3(-h.x, 0, 0), vec3(-h.x, s.y * 1.08, 0), .012 * s.y, .012 * s.y)), 6.));
  }
  if (v < 1.5) {
    float d = cone(q, R, .05 * R, .92 * s.y) + .02 * R * sin(8. * atan(q.x, q.z));
    d = max(d, -max(abs(q.x) - .3 * R * (1. - q.y / (.55 * s.y)), .2 * R - q.z));
    vec3 w = sector(q, 5.);
    return U(vec2(d * .8, 60.), vec2(cap(w, vec3(.12 * R, .86 * s.y, 0), vec3(-.12 * R, s.y * 1.06, 0), .02 * R, .015 * R), 6.));
  }
  if (v < 2.5) {
    float d = cyl(onFoot(q, .52 * s.y), .95 * R, .26 * s.y), door = box(q - vec3(0, .24 * s.y, .95 * R), vec3(.18 * R, .22 * s.y, .06 * R), .01);
    vec2 r = vec2(max(d, -door), door < .02 * R ? 6. : 0.);
    r = U(r, vec2(min(tor(q - vec3(0, .36 * s.y, 0), .95 * R, .02 * R), tor(q - vec3(0, .16 * s.y, 0), .95 * R, .02 * R)), 6.));
    r = U(r, vec2(cone(q - vec3(0, .5 * s.y, 0), 1.04 * R, .16 * R, .42 * s.y), 60.));
    return U(r, vec2(cyl(q - vec3(0, .93 * s.y, 0), .17 * R, .03 * s.y), 6.));
  }
  vec3 a = vec3(abs(q.x), q.yz);
  float roof = max(abs(q.y - .92 * s.y + .16 * (q.z + h.z) * s.y / s.z + .015 * s.y * sin(q.x / s.x * 40.)) - .015 * s.y, max(a.x - h.x, abs(q.z) - h.z));
  vec2 r = vec2(roof * .8, 140.);
  r = U(r, vec2(min(cap(a, vec3(.92 * h.x, 0, .85 * h.z), vec3(.92 * h.x, .74 * s.y, .85 * h.z), .015 * s.y, .015 * s.y), cap(a, vec3(.92 * h.x, 0, -.85 * h.z), vec3(.92 * h.x, .9 * s.y, -.85 * h.z), .015 * s.y, .015 * s.y)), 6.));
  r = U(r, vec2(box(q - vec3(0, .3 * s.y, .45 * h.z), vec3(.86 * h.x, .02 * s.y, .4 * h.z), .005), 33.));
  r = U(r, vec2(box(q - vec3(0, .15 * s.y, .8 * h.z), vec3(.86 * h.x, .15 * s.y, .02 * h.z), .005), 13.));
  float g = cell(q.x, .3 * h.x), id = floor(q.x / (.3 * h.x) + .5);
  return U(r, vec2(max(ell(vec3(g, q.y - .35 * s.y, q.z - .45 * h.z), vec3(.11 * h.x, (.05 + .05 * h1(id + k.x)) * s.y, .2 * h.z)), a.x - .8 * h.x) * .8, h1(id * 3. + k.x) > .5 ? 6. : 1.));`,
  },
  hall: {
    size: [18, 11, 12], tone: 'light', forms: ['gable', 'flat', 'ruin'],
    glsl: `
  vec3 h = .5 * s; float b = .68 * s.y, n = max(floor(s.x / (.22 * s.y)), 3.), w = s.x * .9 / n, r0 = .045 * s.y;
  float base = min(block(q, vec3(s.x, .05 * s.y, s.z), .004), block(q, vec3(s.x * .95, .1 * s.y, s.z * .93), .004));
  vec3 c = vec3(mod(q.x + .45 * s.x, w) - .5 * w, q.y - .1 * s.y, abs(q.z) - .4 * s.z);
  float id = floor((q.x + .45 * s.x) / w) + 9. * step(0., q.z), tall = v > 1.5 ? (b - .1 * s.y) * (.25 + .75 * step(.45, h1(id + k.x))) : b - .1 * s.y;
  float col = max(cone(c, r0, r0 * .85, tall) + .08 * r0 * sin(atan(c.x, c.z) * 12.), abs(q.x) - .45 * s.x);
  col = min(col, max(min(box(c, vec3(1.3 * r0, .012 * s.y, 1.3 * r0), 0.), box(c - vec3(0, tall, 0), vec3(1.4 * r0, .014 * s.y, 1.4 * r0), 0.)), abs(q.x) - .45 * s.x));
  vec2 r = vec2(min(base, col), 0.);
  if (v > 1.5) return r;
  r = U(r, vec2(block(q - vec3(0, .1 * s.y, 0), vec3(s.x * .7, b - .1 * s.y, s.z * .5), .01), 3.));
  r = U(r, vec2(block(q - vec3(0, b, 0), vec3(s.x * .96, .09 * s.y, s.z * .94), .004), 0.));
  if (v < .5) r = U(r, vec2(gable(q - vec3(0, b + .09 * s.y, 0), s.z, .23 * s.y, s.x), 48.));
  return r;`,
  },
  mill: {
    reach: () => 1.35, size: [9, 13, 7], tone: 'light', forms: ['wind', 'water'],
    glsl: `
  if (v > .5) {
    vec3 w = q - vec3(-.3 * s.x, .32 * s.y, .42 * s.z); float R = .32 * s.y;
    vec3 a = w; float an = cell(atan(w.y, w.x), TAU / 12.), l = length(w.xy);
    vec2 r = vec2(min(wheel(w, R, .06 * s.z, 6.), max(max(abs(l * sin(an)) - .02 * R, abs(l - R) - .09 * R), abs(w.z) - .09 * s.z)), 6.);
    vec3 b = q - vec3(.08 * s.x, 0, -.08 * s.z);
    float d = block(b, vec3(.62 * s.x, .56 * s.y, .7 * s.z), .01), open = openings(b, vec3(.31 * s.x, 0, .35 * s.z), .56 * s.y, 2., .14, .17);
    r = U(r, vec2(max(d, -open), open < .01 * s.x ? 6. : 0.));
    return U(r, vec2(gable(b - vec3(0, .55 * s.y, 0), .78 * s.z, .42 * s.y, .7 * s.x), 48.));
  }
  float R = .3 * s.z, h = .68 * s.y, l = length(q.xz);
  float door = max(abs(q.x) - .22 * R, max(q.y - .16 * s.y, .3 * R - q.z)), win = max(max(abs(q.x) - .14 * R, abs(q.y - .4 * h) - .04 * s.y), -q.z);
  door = min(door, win);
  vec2 r = vec2(max(cone(q, R * 1.25, R * .8, h), -max(door, .72 * R - l)), door < .01 * R ? 6. : 0.);
  r = U(r, vec2(cone(q - vec3(0, h, 0), R * .95, .05 * R, .17 * s.y), 48.));
  vec3 w = q - vec3(0, .74 * s.y, 1.02 * R); w.xy *= rot(.4 + k.x);
  float an = cell(atan(w.y, w.x), TAU / 4.), rr = length(w.xy); vec2 g = rr * vec2(cos(an), sin(an));
  float arm = box(vec3(g.x - .24 * s.y, g.y, w.z), vec3(.24 * s.y, .008 * s.y, .01 * s.y), 0.);
  float blade = max(box(vec3(g.x - .28 * s.y, g.y - .045 * s.y, w.z), vec3(.18 * s.y, .042 * s.y, .006 * s.y), 0.), -max(abs(cell(g.x, .045 * s.y)) - .016 * s.y, abs(abs(g.y - .045 * s.y) - .02 * s.y) - .015 * s.y));
  r = U(r, vec2(min(arm, blade) * .8, 6.));
  return U(r, vec2(cap(q, vec3(0, .74 * s.y, 0), vec3(0, .74 * s.y, 1.1 * R), .05 * R, .05 * R), 6.));`,
  },
  wall: {
    size: [10, 3, 0.6], tone: 'grey', forms: ['stone', 'battlements', 'palisade', 'fence', 'ruin', 'planks', 'sandbags', 'wire'],
    glsl: `
  vec3 h = .5 * s;
  if (v > 6.5) {
    float w = .8 * s.y, x = cell(q.x, w), d = max(cap(vec3(x, q.yz), vec3(0), vec3(0, s.y, 0), .02 * s.y, .02 * s.y), abs(q.x) - h.x);
    float y = cell(q.y - .14 * s.y, .24 * s.y);
    return vec2(min(d, max(length(vec2(y + .02 * s.y * cos(x / w * TAU), q.z)) - .006 * s.y, max(abs(q.x) - h.x, q.y - s.y))), 6.);
  }
  if (v > 5.5) {
    float c = .22 * s.y, row = floor(q.y / c), w = 2.2 * c, x = q.x + .5 * w * mod(row, 2.);
    return vec2(max(ell(vec3(cell(x, w), q.y - (row + .5) * c, q.z), vec3(.54 * w, .6 * c, .9 * c)), max(abs(q.x) - h.x, q.y - s.y)) * .8, 0.);
  }
  if (v > 1.5 && v < 3.5) {
    bool open = v > 2.5; float w = open ? .28 * s.y : .11 * s.y, id = floor(q.x / w + .5), x = cell(q.x, w), t = s.y * (.93 + .07 * h1(id + k.x)), r0 = open ? .035 * s.y : .052 * s.y;
    float d = open ? box(vec3(x, q.y - .5 * t, q.z), vec3(r0, .5 * t, .02 * s.y), 0.) : max(length(vec2(x, q.z)) - r0, max(q.y - t + 1.1 * length(vec2(x, q.z)), -q.y));
    if (open) d = min(d, box(vec3(q.x, abs(q.y - .52 * s.y) - .22 * s.y, q.z + .03 * s.y), vec3(h.x, .03 * s.y, .012 * s.y), 0.));
    else d = min(d, box(q - vec3(0, .7 * s.y, .06 * s.y), vec3(h.x, .025 * s.y, .02 * s.y), 0.));
    return vec2(max(d, abs(q.x) - h.x) * .8, 30.);
  }
  float top = s.y;
  if (v > .5 && v < 1.5) top = s.y * (abs(cell(q.x, .5 * s.y)) < .13 * s.y ? 1. : .86);
  if (v > 3.5 && v < 4.5) top = s.y * (.25 + .85 * vn(vec2(q.x * 1.6 / s.y + k.x * 9., 1.)));
  float d = max(box(onFoot(q, s.y), h, .01 * s.y), (q.y - top) * .6);
  if (v < .5) d = min(d, box(q - vec3(0, s.y, 0), vec3(h.x, .03 * s.y, h.z * 1.2), .005));
  return vec2(d, v > 4.5 ? 10. : 20.);`,
  },
  gate: {
    reach: () => 1.25, size: [5, 5, 1], tone: 'grey', forms: ['open', 'closed', 'ajar', 'bars', 'hatch', 'frame', 'barrier'],
    glsl: `
  vec3 h = .5 * s;
  if (v > 5.5) { // a bar across a road
    vec2 r = vec2(block(q - vec3(-.44 * s.x, 0, 0), vec3(.09 * s.x, .5 * s.y, .09 * s.x), .01), 3.);
    vec3 b = q - vec3(-.44 * s.x, .4 * s.y, 0); b.xy *= rot(.06);
    r = U(r, vec2(box(b - vec3(.46 * s.x, 0, .06 * s.x), vec3(.5 * s.x, .02 * s.x, .01 * s.x), 0.), fract(b.x / (.16 * s.x)) > .5 ? 9. : 1.));
    return U(r, vec2(cap(q, vec3(.46 * s.x, 0, .06 * s.x), vec3(.46 * s.x, .36 * s.y, .06 * s.x), .015 * s.x, .015 * s.x), 6.));
  }
  if (v > 4.5) {
    vec3 a = vec3(abs(q.x), q.yz);
    float d = min(cap(a, vec3(.4 * s.x, 0, 0), vec3(.36 * s.x, s.y, 0), .045 * s.x, .04 * s.x), box(q - vec3(0, .78 * s.y, 0), vec3(.42 * s.x, .025 * s.y, .03 * s.x), .005));
    return vec2(min(d, box(q - vec3(0, .96 * s.y + .1 * s.y * pow(2. * q.x / s.x, 2.), 0), vec3(.54 * s.x, .035 * s.y, .06 * s.x), .01) * .8), 0.);
  }
  if (v > 3.5) {
    vec3 c = q - vec3(0, .5 * s.y, 0); float l = length(c.xy), R = .4 * s.y;
    vec2 r = vec2(max(box(c, h, .02 * s.y), R - l), 70.);
    r = U(r, vec2(max(l - .97 * R, abs(c.z) - .2 * s.z), 3.));
    r = U(r, vec2(tor(c.xzy - vec3(0, .5 * s.z, 0), R, .06 * R), 3.));
    float an = cell(atan(c.y, c.x), TAU / 12.);
    r = U(r, vec2(length(vec3(l * cos(an) - 1.13 * R, l * sin(an), c.z - .5 * s.z)) - .045 * R, 6.));
    vec3 w = c - vec3(0, 0, .5 * s.z);
    r = U(r, vec2(min(tor(w.xzy, .36 * R, .035 * R), min(box(w, vec3(.36 * R, .025 * R, .02 * R), 0.), box(w, vec3(.025 * R, .36 * R, .02 * R), 0.))), 6.));
    return r;
  }
  float w = .3 * s.x, b = .5 * s.y;
  float hole = min(box(q - vec3(0, .5 * b, 0), vec3(w, .5 * b, s.z), 0.), max(length((q.xy - vec2(0, b)) * vec2(1., .8)) - w, abs(q.z) - s.z));
  float rim = min(box(q - vec3(0, .5 * b, 0), vec3(1.22 * w, .5 * b, .56 * s.z), 0.), max(length((q.xy - vec2(0, b)) * vec2(1., .8)) - 1.22 * w, abs(q.z) - .56 * s.z));
  vec2 r = vec2(max(box(onFoot(q, s.y), h, .01 * s.y), -hole), 20.);
  r = U(r, vec2(max(rim, -hole), 0.));
  r = U(r, vec2(box(q - vec3(0, s.y, 0), vec3(1.04 * h.x, .03 * s.y, 1.2 * h.z), .005), 0.));
  if (v > 2.5) {
    float x = cell(q.x, .3 * w), y = cell(q.y, .38 * w);
    return U(r, vec2(max(min(length(vec2(x, q.z)) - .035 * w, length(vec2(y, q.z)) - .03 * w), hole), 6.));
  }
  if (v > .5) {
    vec3 a = vec3(abs(q.x) - w, q.yz); float open = v > 1.5 ? (q.x > 0. ? 1.15 : .35) : 0.;
    a.xz *= rot(-open);
    float leaf = max(box(a - vec3(-.5 * w, .5 * s.y * .9, 0), vec3(.49 * w, .5 * s.y * .9, .04 * w), .003), hole - .8 * w * step(.1, open));
    float top = length((q.xy - vec2(0, b)) * vec2(1., .8)) - w;
    if (q.y > b) leaf = max(leaf, top);
    r = U(r, vec2(leaf * .8, 18.));
    r = U(r, vec2(max(box(vec3(a.x + .5 * w, cell(q.y - .28 * b, .9 * b), a.z - .05 * w), vec3(.46 * w, .05 * w, .02 * w), .003), q.y - 1.3 * b), 6.));
  }
  return r;`,
  },
  stairs: {
    size: [4, 3, 5], tone: 'light', many: (s) => Math.round(s[1] / 0.25), most: 14, ramp: true,
    glsl: `
  vec3 h = .5 * s; float n = k.z, run = s.z / n, up = s.y / n, z = h.z - q.z, i = clamp(floor(z / run), 0., n - 1.), d = 1e3;
  for (int j = -1; j < 2; j++) { float g = clamp(i + float(j), 0., n - 1.); d = min(d, box(q - vec3(0, .5 * (g + 1.) * up, h.z - (g + .5) * run), vec3(h.x, .5 * (g + 1.) * up, .5 * run + .002), 0.)); }
  return vec2(d, 0.);`,
  },
  bridge: {
    size: [14, 4, 3], tone: 'grey', forms: ['stone', 'rope', 'beams'], flat: 0.8,
    glsl: `
  vec3 h = .5 * s; float x = 2. * q.x / s.x;
  if (v > .5 && v < 1.5) {
    float y = .8 * s.y - .45 * s.y * (1. - x * x), w = .035 * s.x; vec3 a = vec3(q.xy, abs(q.z));
    float d = max(box(vec3(cell(q.x, w), q.y - y, q.z), vec3(.36 * w, .012 * s.y, .42 * s.z), 0.), abs(q.x) - h.x);
    float rail = max(length(vec2(q.y - y - .26 * s.y, a.z - .45 * s.z)) - .016 * s.y, abs(q.x) - h.x);
    float tie = max(max(length(vec2(cell(q.x, 3. * w), a.z - .45 * s.z)) - .01 * s.y, abs(q.y - y - .13 * s.y) - .13 * s.y), abs(q.x) - h.x);
    vec3 e = vec3(abs(q.x) - h.x, q.y, a.z - .45 * s.z);
    return vec2(min(min(d, cap(e, vec3(0), vec3(0, 1.15 * s.y, 0), .03 * s.y, .03 * s.y)), min(rail, tie)) * .6, 30.);
  }
  float deck = .8 * s.y - (v < .5 ? .16 * s.y * x * x : 0.);
  if (v > 1.5) {
    float w = .16 * s.x, d = box(q - vec3(0, deck, 0), vec3(h.x, .05 * s.y, h.z), .005);
    vec3 a = vec3(cell(q.x, w), q.y, abs(q.z) - .8 * h.z);
    d = min(d, max(min(box(a - vec3(0, .5 * deck, 0), vec3(.02 * s.x * .5, .5 * deck, .05 * s.z), 0.), seg(vec2(abs(a.x), a.y), vec2(0, .2 * deck), vec2(.5 * w, .95 * deck)) - .006 * s.x + step(.05 * s.z, abs(a.z)) * .05 * s.z), abs(q.x) - h.x));
    vec3 e = vec3(cell(q.x, .5 * w), q.y - deck, abs(q.z) - .95 * h.z);
    return vec2(min(d, max(min(box(e - vec3(0, .1 * s.y, 0), vec3(.004 * s.x, .12 * s.y, .004 * s.x), 0.), box(e - vec3(0, .21 * s.y, 0), vec3(w, .012 * s.y, .005 * s.x), 0.)), abs(q.x) - h.x)) * .8, 10.);
  }
  float d = max(max(q.y - deck - .06 * s.y, -q.y), max(abs(q.x) - h.x, abs(q.z) - h.z)), w = .46 * s.x;
  float c = max(length(vec2(abs(q.x) - .24 * s.x, q.y * .24 * s.x / (.62 * s.y))) - .2 * s.x, abs(q.z) - s.z);
  d = max(d, -c * .8);
  d = min(d, max(abs(q.y - deck - .13 * s.y) - .08 * s.y, max(abs(abs(q.z) - .94 * h.z) - .06 * h.z, abs(q.x) - h.x)));
  return vec2(d * .8, 20.);`,
  },
  pillar: {
    size: [1, 6, 1], tone: 'light', forms: ['round', 'square', 'broken', 'carved'], flat: 1,
    glsl: `
  float R = .5 * s.x, t = v > 1.5 && v < 2.5 ? s.y * (.75 + .25 * sin(q.x * 9. / R + k.x * 9.) * .3) : s.y;
  if (v > 2.5) { // faces and signs cut into a post
    float f = q.y / s.y * 4., y = fract(f); float d = cyl(onFoot(q, s.y), R * (.72 + .2 * smoothstep(.0, .2, y) * smoothstep(1., .8, y)), .5 * s.y);
    vec3 a = vec3(abs(q.x), (y - .6) * s.y * .25, q.z);
    d = max(d, -(length(a - vec3(.3 * R, 0, .8 * R)) - .17 * R)); d = min(d, ell(a - vec3(0, -.05 * s.y * .25, .85 * R), vec3(.12 * R, .035 * s.y, .22 * R)));
    d = max(d, -box(a - vec3(0, -.3 * s.y * .25, .85 * R), vec3(.4 * R, .008 * s.y, .2 * R), 0.));
    return vec2(d * .8, 30.);
  }
  float d = v > .5 && v < 1.5 ? box(onFoot(q, s.y), vec3(.74 * R, .5 * s.y, .74 * R), .02 * R) : max(cone(q, .8 * R, .68 * R, s.y) + .03 * R * sin(atan(q.x, q.z) * 14.), (q.y - t) * .5);
  d = min(d, box(q, vec3(R, .1 * R + .03 * s.y, R), .02 * R));
  if (v < 1.5) d = min(d, box(q - vec3(0, s.y, 0), vec3(R, .1 * R + .025 * s.y, R), .02 * R));
  return vec2(d, 0.);`,
  },
  dome: {
    size: [16, 8, 16], tone: 'light', forms: ['smooth', 'ribs', 'glass'],
    glsl: `
  float R = .5 * s.x; vec3 r0 = vec3(R, s.y, .5 * s.z);
  float d = half_(q, r0), a = atan(q.z, q.x), y = asin(clamp(q.y / s.y, 0., 1.));
  if (v > .5) {
    float grid = min(abs(cell(a, TAU / 16.)) * length(q.xz), abs(cell(y, .32)) * s.y);
    if (v > 1.5) d = max(d, -max(d + .03 * R, .02 * R - grid)); else d -= .02 * R * smoothstep(.03 * R, .0, grid);
  }
  float door = box(q - vec3(0, .1 * s.y, .5 * s.z), vec3(.09 * R, .1 * s.y, .12 * R), 0.);
  vec2 r = vec2(max(d, -door) * .85, door < .01 * R ? 6. : 0.);
  if (v > 1.5 && r.y < 1. && min(abs(cell(a, TAU / 16.)) * length(q.xz), abs(cell(y, .32)) * s.y) < .014 * R) r.y = 6.;
  r = U(r, vec2(max(box(q - vec3(0, .1 * s.y, .48 * s.z), vec3(.14 * R, .13 * s.y, .1 * R), .01), -door), 3.));
  return U(r, vec2(cyl(q, 1.03 * R * max(1., s.z / s.x), .04 * s.y), 3.));`,
  },
  platform: {
    size: [8, 3, 6], tone: 'grey', forms: ['stilts', 'stone', 'round', 'steel'], flat: 1,
    glsl: `
  vec3 h = .5 * s;
  if (v > .5 && v < 1.5) return vec2(min(block(q, s, .01 * s.y), box(q - vec3(0, s.y - .05 * s.y, 0), vec3(1.03 * h.x, .05 * s.y, 1.03 * h.z), .005)), 20.);
  if (v > 1.5 && v < 2.5) return vec2(min(cyl(onFoot(q, s.y), h.x, h.y), cyl(q - vec3(0, .96 * s.y, 0), 1.04 * h.x, .04 * s.y)), 20.);
  float t = .06 * s.y, d = box(q - vec3(0, s.y - t, 0), vec3(h.x, t, h.z), .005), n = max(floor(s.x / s.y), 1.), w = s.x * .9 / n;
  vec3 a = vec3(abs(q.x) > .45 * s.x ? abs(q.x) - .45 * s.x : cell(q.x + .45 * s.x, w), q.y, abs(q.z) - .42 * s.z);
  float leg = max(box(a - vec3(0, .5 * s.y, 0), vec3(.03 * s.y + .01 * s.x, .5 * s.y, .03 * s.y + .01 * s.x), 0.), abs(q.x) - .5 * s.x);
  float x = mod(q.x + .45 * s.x, w), y = (q.y - .5 * s.y) / (.38 * s.y) * .5 * w;
  float brace = max(max(min(abs(x - .5 * w - y), abs(x - .5 * w + y)) * .7 - .012 * s.x, abs(a.z) - .015 * s.x), max(abs(q.y - .5 * s.y) - .4 * s.y, abs(q.x) - .45 * s.x));
  return U(vec2(d, v > 2.5 ? 70. : 10.), vec2(min(leg, brace) * .8, v > 2.5 ? 6. : 36.));`,
  },
  mast: {
    reach: (f) => (f === 4 ? 1.75 : 1.35), size: [3, 14, 3], tone: 'dark', forms: ['lattice', 'antenna', 'streetlamp', 'wires', 'crane', 'signal'],
    glsl: `
  float R = .5 * s.x, y = q.y / s.y;
  if (v > 1.5 && v < 2.5) {
    vec2 r = vec2(cap(q, vec3(0), vec3(0, s.y, 0), .014 * s.y, .009 * s.y), 6.);
    r = U(r, vec2(cap(q, vec3(0, s.y, 0), vec3(.8 * R, 1.03 * s.y, 0), .009 * s.y, .008 * s.y), 6.));
    r = U(r, vec2(ell(q - vec3(.9 * R, 1.015 * s.y, 0), vec3(.3 * R, .022 * s.y, .14 * R)), 6.));
    return U(r, vec2(ell(q - vec3(.9 * R, .995 * s.y, 0), vec3(.2 * R, .018 * s.y, .1 * R)), 4.));
  }
  if (v > 2.5 && v < 3.5) {
    vec3 a = vec3(abs(q.x), q.yz);
    float d = min(cap(q, vec3(0), vec3(0, s.y, 0), .018 * s.y, .012 * s.y), box(q - vec3(0, .88 * s.y, 0), vec3(R, .012 * s.y, .012 * s.y), 0.));
    d = min(d, cyl(a - vec3(.85 * R, .92 * s.y, 0), .03 * R, .025 * s.y));
    return vec2(min(d, length(vec2(abs(q.x) - .85 * R, q.y - .93 * s.y + .00002)) - .005 * s.y + step(3. * s.y, abs(q.z))), 6.);
  }
  if (v > 4.5) {
    vec2 r = vec2(cap(q, vec3(0), vec3(0, s.y, 0), .014 * s.y, .014 * s.y), 6.);
    r = U(r, vec2(box(q - vec3(0, .86 * s.y, .02 * s.y), vec3(.06 * s.y, .13 * s.y, .03 * s.y), .01), 6.));
    r = U(r, vec2(length(q - vec3(0, .94 * s.y, .055 * s.y)) - .036 * s.y, 9.));
    return U(r, vec2(length(vec3(q.x, abs(q.y - .82 * s.y) - .04 * s.y, q.z - .055 * s.y)) - .034 * s.y, 1.));
  }
  float w = v > 3.5 ? .07 * s.y : mix(R, .12 * R, min(y * 1.05, 1.)), g = v > 3.5 ? .12 * s.y : .1 * s.y;
  vec3 a = vec3(abs(q.x), q.y, abs(q.z));
  float leg = max(length(a.xz - vec2(w)) - .008 * s.y, abs(q.y - .5 * s.y) - .5 * s.y);
  float t = cell(q.y, g) / g * 2. * w, br = 1e3;
  br = min(max(abs(a.z - w) - .005 * s.y, min(abs(q.x - t), abs(q.x + t)) * .7 - .005 * s.y), max(abs(a.x - w) - .005 * s.y, min(abs(q.z - t), abs(q.z + t)) * .7 - .005 * s.y));
  br = max(br, max(max(a.x, a.z) - w - .01 * s.y, max(q.y - s.y, -q.y)));
  vec2 r = vec2(min(leg, br) * .7, 6.);
  if (v > 3.5) {
    vec3 b = q - vec3(0, .96 * s.y, 0); float ww = .035 * s.y, tt = cell(b.x, .09 * s.y) / .09 * 2. * .035;
    float arm = max(min(length(vec2(abs(b.y) - ww, abs(b.z) - ww)) - .006 * s.y, max(abs(abs(b.z) - ww) - .004 * s.y, min(abs(b.y - tt), abs(b.y + tt)) * .7 - .004 * s.y)), max(abs(b.x - .28 * s.y) - .52 * s.y, abs(b.y) - .05 * s.y));
    r = U(r, vec2(arm * .7, 6.));
    r = U(r, vec2(min(cap(q, vec3(.62 * s.y, .92 * s.y, 0), vec3(.62 * s.y, .55 * s.y, 0), .003 * s.y, .003 * s.y), box(q - vec3(.62 * s.y, .52 * s.y, 0), vec3(.05 * s.y, .035 * s.y, .04 * s.y), .003)), 3.));
    return U(r, vec2(box(b - vec3(-.18 * s.y, -.04 * s.y, 0), vec3(.05 * s.y, .06 * s.y, .045 * s.y), .003), 3.));
  }
  if (v > .5) {
    vec3 e = q - vec3(.5 * R, .72 * s.y, .4 * R); e.yz *= rot(.9);
    r = U(r, vec2(max(abs(ell(e - vec3(0, .1 * s.y, 0), vec3(.12 * s.y, .1 * s.y, .12 * s.y))) - .003 * s.y, e.y - .05 * s.y) * .8, 1.));
    r = U(r, vec2(cap(e, vec3(0), vec3(0, .11 * s.y, 0), .004 * s.y, .008 * s.y), 6.));
  }
  return U(r, vec2(min(cap(q, vec3(0, .98 * s.y, 0), vec3(0, 1.12 * s.y, 0), .006 * s.y, .003 * s.y), length(q - vec3(0, 1.13 * s.y, 0)) - .012 * s.y), v > .5 ? 9. : 6.));`,
  },
  tank: {
    size: [4, 6, 4], tone: 'light', forms: ['upright', 'lying', 'ball'],
    glsl: `
  if (v > 1.5) {
    float R = .5 * s.x, c = s.y - R; vec3 a = sector(q, 6.);
    vec2 r = vec2(length(q - vec3(0, c, 0)) - .97 * R, 70.);
    return U(r, vec2(min(cap(a, vec3(.95 * R, 0, 0), vec3(.85 * R, c, 0), .04 * R, .04 * R), tor(q - vec3(0, c, 0), R, .03 * R)), 6.));
  }
  if (v > .5) {
    float R = .42 * s.y; vec3 c = q - vec3(0, .58 * s.y, 0);
    vec2 r = vec2(cap(c, vec3(-.5 * s.x + R, 0, 0), vec3(.5 * s.x - R, 0, 0), R, R), 0.);
    r = U(r, vec2(max(abs(length(c.yz) - R) - .02 * s.y, abs(abs(c.x) - .22 * s.x) - .015 * s.x), 6.));
    return U(r, vec2(box(vec3(abs(q.x) - .22 * s.x, q.y - .12 * s.y, q.z), vec3(.03 * s.x, .14 * s.y, .7 * R), .005), 3.));
  }
  float R = .5 * s.x;
  vec2 r = vec2(smin(cyl(onFoot(q, .84 * s.y), R, .42 * s.y), ell(q - vec3(0, .84 * s.y, 0), vec3(R, .16 * s.y, R)), .02 * s.y), 70.);
  r = U(r, vec2(min(tor(q - vec3(0, .3 * s.y, 0), R, .02 * s.y), tor(q - vec3(0, .62 * s.y, 0), R, .02 * s.y)), 6.));
  vec3 l = q - vec3(.3 * R, 0, 1.02 * R);
  return U(r, vec2(max(min(abs(abs(l.x) - .13 * R) - .02 * R, abs(cell(l.y, .06 * s.y)) - .006 * s.y), max(max(abs(l.x) - .15 * R, abs(l.z) - .03 * R), max(q.y - .86 * s.y, -q.y))), 6.));`,
  },
  machine: {
    size: [2, 2, 1.2], tone: 'grey', forms: ['engine', 'console', 'core', 'racks', 'press'],
    glsl: `
  vec3 h = .5 * s;
  if (v > .5 && v < 1.5) { // a desk with screens
    vec2 r = vec2(block(q, vec3(s.x, .42 * s.y, s.z), .01 * s.y), 70.);
    vec3 t = q - vec3(0, .5 * s.y, .16 * s.z); t.yz *= rot(-.5);
    r = U(r, vec2(box(t, vec3(.98 * h.x, .02 * s.y, .4 * s.z), .005), 6.));
    r = U(r, vec2(length(vec3(cell(t.x, .09 * s.x), t.y - .02 * s.y, cell(t.z, .13 * s.z))) - .02 * s.x + step(.42 * s.x, abs(t.x)) + step(.3 * s.z, abs(t.z)), h1(floor(t.x / (.09 * s.x) + .5) + 5. * floor(t.z / (.13 * s.z) + .5) + k.x) > .82 ? 9. : 1.));
    float w = s.x / 3.; vec3 m = vec3(cell(q.x, w), q.y - .8 * s.y, q.z + .22 * s.z);
    r = U(r, vec2(max(box(m, vec3(.45 * w, .19 * s.y, .06 * s.z), .01 * s.y), abs(q.x) - h.x), 6.));
    return U(r, vec2(max(box(m - vec3(0, 0, .06 * s.z), vec3(.39 * w, .15 * s.y, .01 * s.z), .005), abs(q.x) - h.x), 131.));
  }
  if (v > 1.5 && v < 2.5) { // a glowing column in a cage
    float R = .5 * s.x; vec3 a = sector(q, 8.);
    vec2 r = vec2(min(cyl(onFoot(q, .18 * s.y), R, .09 * s.y), cyl(q - vec3(0, .9 * s.y, 0), R, .1 * s.y)), 70.);
    r = U(r, vec2(cap(a, vec3(.8 * R, .1 * s.y, 0), vec3(.8 * R, .9 * s.y, 0), .06 * R, .06 * R), 6.));
    r = U(r, vec2(tor(q - vec3(0, .5 * s.y, 0), .86 * R, .05 * R), 6.));
    return U(r, vec2(cyl(onFoot(q, s.y), .45 * R + .05 * R * sin(q.y / s.y * 40.), .45 * s.y), 4.));
  }
  if (v > 2.5 && v < 3.5) {
    float w = s.x / max(floor(s.x / (.45 * s.y)), 1.), x = cell(q.x + .5 * w * step(.5, fract(.5 * s.x / w + .25)), w), y = cell(q.y, .11 * s.y);
    float d = max(block(q, s, .005), -max(max(abs(x) - .42 * w, abs(y) - .04 * s.y), h.z - .06 * s.z - q.z));
    vec2 r = vec2(d, 6.);
    return U(r, vec2(max(max(abs(cell(x - .1 * w, .12 * w)) - .02 * w, abs(y) - .015 * s.y), max(max(abs(x) - .36 * w, max(abs(q.x) - h.x, abs(q.y - h.y) - .46 * s.y)), abs(q.z - h.z + .06 * s.z) - .02 * s.z)), h1(floor(q.x / (.12 * w)) + 9. * floor(q.y / (.11 * s.y) + .5)) > .75 ? 9. : 1.));
  }
  if (v > 3.5) {
    vec3 a = vec3(abs(q.x), q.yz);
    vec2 r = vec2(min(block(q, vec3(s.x, .3 * s.y, s.z), .01 * s.y), box(a - vec3(.42 * s.x, .5 * s.y, 0), vec3(.06 * s.x, .5 * s.y, .16 * s.z), .01)), 0.);
    r = U(r, vec2(min(box(q - vec3(0, .93 * s.y, 0), vec3(.48 * s.x, .07 * s.y, .2 * s.z), .01), box(q - vec3(0, .58 * s.y, 0), vec3(.34 * s.x, .06 * s.y, .3 * s.z), .01)), 3.));
    r = U(r, vec2(cyl(q - vec3(0, .75 * s.y, 0), .06 * s.x, .16 * s.y) + .006 * s.x * sin(q.y / s.y * 150.), 6.));
    vec3 w = q - vec3(0, .97 * s.y, .26 * s.z);
    return U(r, vec2(wheel(w, .24 * s.x, .03 * s.x, 5.), 6.));
  }
  vec2 r = vec2(block(q - vec3(-.1 * s.x, 0, 0), vec3(.74 * s.x, .62 * s.y, .9 * s.z), .02 * s.y), 70.);
  float x = cell(q.x + .1 * s.x, .22 * s.x);
  r = U(r, vec2(max(cap(vec3(x, q.yz), vec3(0, .55 * s.y, 0), vec3(0, .86 * s.y, 0), .085 * s.x, .085 * s.x) + .006 * s.x * sin(q.y / s.y * 110.), abs(q.x + .1 * s.x) - .33 * s.x), 1.));
  r = U(r, vec2(cap(q, vec3(-.42 * s.x, .92 * s.y, 0), vec3(.36 * s.x, .92 * s.y, 0), .04 * s.y, .04 * s.y), 6.));
  vec3 w = q - vec3(.4 * s.x, .42 * s.y, .1 * s.z);
  r = U(r, vec2(wheel(w.zyx, .36 * s.y, .05 * s.x, 6.), 6.));
  vec3 g = vec3(cell(q.x + .1 * s.x, .24 * s.x), q.y - .36 * s.y, q.z - .46 * s.z);
  r = U(r, vec2(max(cyl(g.xzy, .08 * s.x, .03 * s.z), abs(q.x + .1 * s.x) - .36 * s.x), length(g.xy) < .064 * s.x ? 1. : 6.));
  return r;`,
  },

  // rooms
  table: {
    size: [2, 0.78, 0.9], tone: 'grey', forms: ['wood', 'round', 'altar', 'counter'], flat: 1,
    glsl: `
  vec3 h = .5 * s; float t = .035 * s.y + .008 * M;
  if (v > .5 && v < 1.5) { vec3 a = sector(q, 3.); return vec2(min(cyl(q - vec3(0, s.y - t, 0), h.x, t), min(cyl(onFoot(q, s.y), .09 * s.x, h.y), cap(a, vec3(.06 * s.x, .22 * s.y, 0), vec3(.3 * s.x, .02 * s.y, 0), .03 * s.x, .025 * s.x))), 30.); }
  if (v > 1.5 && v < 2.5) return vec2(min(block(q, vec3(.86 * s.x, s.y, .8 * s.z), .01), min(box(q - vec3(0, .92 * s.y, 0), vec3(h.x, .08 * s.y, h.z), .008), box(q - vec3(0, .06 * s.y, 0), vec3(h.x, .06 * s.y, h.z), .008))), 20.);
  float d = box(q - vec3(0, s.y - t, 0), vec3(h.x, t, h.z), .008 * M);
  if (v > 2.5) return U(vec2(d, 30.), vec2(block(q, vec3(.96 * s.x, s.y - t, .86 * s.z), .005), 10.));
  vec3 a = vec3(abs(q.x), q.y, abs(q.z));
  d = min(d, box(a - vec3(h.x - .06 * s.x, h.y, h.z - .1 * s.z), vec3(.022 * s.x, h.y, .022 * s.x), .004));
  return vec2(min(d, box(vec3(q.x, q.y - .84 * s.y, a.z - h.z + .1 * s.z), vec3(.46 * s.x, .06 * s.y, .01 * s.x), 0.)), 30.);`,
  },
  bench: {
    reach: (f) => (f > 1 ? 2.2 : 1.16), size: [1.6, 0.46, 0.4], tone: 'grey', forms: ['bench', 'stool', 'chair', 'sofa', 'throne'], flat: 1,
    glsl: `
  vec3 h = .5 * s, a = vec3(abs(q.x), q.y, abs(q.z)); float t = .06 * s.y;
  if (v > 2.5 && v < 3.5) {
    float d = min(block(q, vec3(.86 * s.x, s.y, s.z), .2 * s.y), box(a - vec3(.45 * s.x, .7 * s.y, 0), vec3(.07 * s.x, .7 * s.y, h.z), .15 * s.y));
    return vec2(min(d, box(q - vec3(0, s.y, -.8 * h.z), vec3(h.x, s.y, .28 * h.z), .2 * s.y)) + .01 * s.y * smoothstep(.02 * s.x, 0., abs(q.x)), 0.);
  }
  float d = box(q - vec3(0, s.y - t, 0), vec3(h.x, t, h.z), .004);
  d = min(d, box(a - vec3(.42 * s.x, h.y, .36 * s.z), vec3(.03 * s.x + .02 * s.y, h.y, .03 * s.x + .02 * s.y), .003));
  if (v > 1.5) {
    float up = v > 3.5 ? 2.6 : 2.1;
    d = min(d, max(box(q - vec3(0, .5 * up * s.y, -.94 * h.z), vec3(h.x, .5 * up * s.y, .06 * s.z), .004), v > 3.5 ? -1. : -max(abs(cell(q.x, .3 * s.x)) - .1 * s.x, abs(q.y - 1.45 * s.y) - .4 * s.y)));
    if (v > 3.5) d = min(min(d, box(a - vec3(.46 * s.x, 1.3 * s.y, 0), vec3(.05 * s.x, .08 * s.y, h.z), .004)), min(block(q, vec3(s.x, s.y, s.z), .004), gable((q - vec3(0, up * s.y, -.94 * h.z)).zyx, s.x, .5 * s.y, .12 * s.z)));
  }
  return vec2(d, 30.);`,
  },
  bed: {
    reach: (f) => (f === 3 ? 1.8 : 1.25), size: [2, 0.6, 0.95], tone: 'light', forms: ['bed', 'bunk', 'mat', 'hammock', 'cot'], flat: 0.9,
    glsl: `
  vec3 h = .5 * s;
  if (v > 2.5 && v < 3.5) {
    float x = 2. * q.x / s.x, y = s.y * (.9 + .9 * x * x), w = h.z * (1. - .8 * x * x * x * x);
    float d = max(abs(q.y - y - .4 * s.y * q.z * q.z / (h.z * h.z)) - .03 * s.y, max(abs(q.z) - w, abs(q.x) - h.x));
    vec3 a = vec3(abs(q.x), q.yz);
    return U(vec2(d * .5, 60.), vec2(min(cap(a, vec3(h.x, 1.8 * s.y, 0), vec3(1.2 * h.x, 2.6 * s.y, 0), .01 * s.x, .01 * s.x), cap(a, vec3(1.2 * h.x, 0, 0), vec3(1.2 * h.x, 2.8 * s.y, 0), .02 * s.x, .02 * s.x)), 6.));
  }
  if (v > 1.5 && v < 2.5) return U(vec2(box(q - vec3(0, .16 * s.y, 0), vec3(h.x, .16 * s.y, h.z), .1 * s.y) + .02 * s.y * vn(q.xz * 9. / s.z), 60.), vec2(ell(q - vec3(-.4 * s.x, .42 * s.y, 0), vec3(.09 * s.x, .16 * s.y, .34 * s.z)), 1.));
  float n = v > .5 && v < 1.5 ? 2. : 1., H = s.y / n; vec3 b = q; if (n > 1.5 && q.y > H * .98) b.y -= H;
  vec2 r = vec2(box(b - vec3(0, .5 * H, 0), vec3(h.x, .1 * H, h.z), .004), 36.);
  vec3 a = vec3(abs(q.x), q.y, abs(q.z));
  r = U(r, vec2(box(a - vec3(.48 * s.x, .56 * s.y, .46 * s.z), vec3(.022 * s.x, .56 * s.y, .022 * s.x), .004), 6.));
  r = U(r, vec2(box(b - vec3(0, .68 * H / n + (n - 1.) * .3 * H, 0), vec3(.47 * s.x, .1 * H, .47 * s.z), .05 * H) + .01 * s.y * vn(b.xz * 9. / s.z), 0.));
  vec3 c = b - vec3(.12 * s.x, .8 * H / n + (n - 1.) * .24 * H, .02 * s.z);
  r = U(r, vec2(box(c, vec3(.34 * s.x, .09 * H, .49 * s.z), .06 * H) - .03 * H * (.5 + .5 * sin(c.x * 22. / s.x + 2. * sin(c.z * 9. / s.z))), 68.));
  return U(r, vec2(ell(b - vec3(-.37 * s.x, .86 * H / n + (n - 1.) * .24 * H, 0), vec3(.1 * s.x, .12 * H, .32 * s.z)), 1.));`,
  },
  shelf: {
    size: [2, 2, 0.45], tone: 'grey', forms: ['jars', 'books', 'crates', 'empty'], many: () => 4,
    glsl: `
  vec3 h = .5 * s; float c = s.y / k.z, t = .02 * s.y, y = cell(q.y, c), row = floor(q.y / c), low = mod(q.y, c) - t;
  float d = max(abs(y) - t, max(max(abs(q.x) - h.x, abs(q.z) - h.z), max(q.y - s.y - t, -q.y)));
  d = min(d, box(vec3(abs(q.x) - h.x, q.y - h.y, q.z), vec3(t, h.y + t, h.z), 0.));
  d = min(d, box(q - vec3(0, h.y, -h.z), vec3(h.x, h.y, .3 * t), 0.));
  vec2 r = vec2(d, 33.);
  if (v > 2.5) return r;
  float w = v < .5 ? .11 * s.x : v < 1.5 ? .035 * s.x : .24 * s.x, id = floor(q.x / w), x = q.x - (id + .5) * w, e = h1(id + 13. * row + k.x), H = c * (.45 + .35 * e), g;
  if (v < .5) g = smin(cyl(vec3(x, low - .4 * H, q.z), .36 * w, .4 * H), cyl(vec3(x, low - .9 * H, q.z), .2 * w, .1 * H), .12 * w);
  else if (v < 1.5) g = box(vec3(x, low - .55 * H, q.z), vec3(.44 * w, .55 * H, .7 * h.z), .002);
  else g = box(vec3(x, low - .45 * H, q.z), vec3(.44 * w, .45 * H, .8 * h.z), .003);
  g = max(g, max(abs(q.x) - h.x + .6 * w, q.y - s.y + t));
  if (e < .2) g = max(g, .1 * w);
  return U(r, vec2(g * .7, v > 1.5 ? 13. : h1(id * 3. + row) > .6 ? 6. : h1(id * 5. + row) > .4 ? 1. : 3.));`,
  },
  crate: {
    size: [0.8, 0.7, 0.7], tone: 'grey', forms: ['wood', 'chest', 'container', 'carton'], flat: 1,
    glsl: `
  vec3 h = .5 * s, a = abs(onFoot(q, s.y));
  if (v > .5 && v < 1.5) {
    float b = .62 * s.y, d = block(q, vec3(s.x, b, s.z), .01), l = max(length(vec2((q.y - b) * .5 * s.z / (.38 * s.y), q.z)) - h.z, max(abs(q.x) - h.x, b - q.y)) * .8;
    vec2 r = vec2(min(d, l), 10.);
    r = U(r, vec2(max(min(d, l) - .015 * s.x, abs(a.x - .3 * s.x) - .03 * s.x), 6.));
    return U(r, vec2(box(q - vec3(0, b, h.z), vec3(.06 * s.x, .1 * s.y, .03 * s.x), .004), 6.));
  }
  if (v > 1.5 && v < 2.5) return vec2(block(q, s, .01) + .012 * s.y * step(.5, fract(q.x / (.05 * s.x))) * step(max(a.y / h.y, a.z / h.z * .98), .99), 0.);
  float d = block(q, s, .006);
  if (v > 2.5) return vec2(d, 0.);
  float e = min(min(max(h.x - a.x, h.y - a.y), max(h.x - a.x, h.z - a.z)), max(h.y - a.y, h.z - a.z));
  return vec2(max(d, -max(.13 * s.y - e, d + .03 * s.y)), 10.);`,
  },
  barrel: {
    size: [0.6, 0.9, 0.6], tone: 'grey', forms: ['wood', 'drum', 'bottle', 'jar', 'basket'], flat: 1,
    glsl: `
  float R = .5 * s.x, y = 2. * q.y / s.y - 1., l = length(q.xz);
  if (v > 1.5 && v < 2.5) {
    float d = smin(cap(q, vec3(0, R, 0), vec3(0, .66 * s.y, 0), R, R), cap(q, vec3(0, .8 * s.y, 0), vec3(0, .92 * s.y, 0), .3 * R, .26 * R), .4 * R);
    return U(vec2(max(d, -q.y), 0.), vec2(min(tor(q - vec3(0, .96 * s.y, 0), .34 * R, .1 * R), cyl(q - vec3(0, .42 * s.y, 0), 1.02 * R, .02 * s.y)), 6.));
  }
  if (v > 2.5 && v < 3.5) {
    float d = smin(ell(q - vec3(0, .42 * s.y, 0), vec3(R, .42 * s.y, R)), cone(q - vec3(0, .72 * s.y, 0), .45 * R, .56 * R, .24 * s.y), .12 * s.y);
    d = max(d, -cone(q - vec3(0, .8 * s.y, 0), .3 * R, .45 * R, .3 * s.y));
    vec3 a = vec3(abs(q.x), q.yz);
    return vec2(min(max(d, -q.y), tor((a - vec3(.78 * R, .72 * s.y, 0)).xzy, .24 * R, .07 * R)) * .9, 140.);
  }
  if (v > 3.5) {
    float d = max(abs(cone(q, .78 * R, R, .7 * s.y)) - .04 * R, -q.y) + .03 * R * sin(q.y / s.y * 60.) * sin(atan(q.x, q.z) * 14.);
    return vec2(min(d, tor((q - vec3(0, .68 * s.y, 0)).xzy * vec3(1, 1, 1.), .9 * R, .05 * R) + step(q.y, .6 * s.y)) * .7, 0.);
  }
  float d = max(l - R * (v > .5 ? .96 : 1. - .16 * y * y), abs(q.y - .5 * s.y) - .5 * s.y) * .9;
  d = max(d, -max(l - .84 * R, .95 * s.y - q.y));
  float ring = min(abs(abs(y) - .84) - .05, abs(abs(y) - .36) - .04) * .5 * s.y;
  return U(vec2(d, v > .5 ? 0. : 10.), vec2(max(d - .035 * R, ring), 6.));`,
  },
  sack: { size: [0.5, 0.7, 0.45], tone: 'light', glsl: 'return vec2(sack(q * vec3(.47, .68, .38) / s, k.x * 9.) * min(s.x / .47, min(s.y / .68, s.z / .38)), 60.);' },
  pot: {
    reach: () => 1.4, size: [0.7, 0.9, 0.7], tone: 'dark', forms: ['cauldron', 'bowl', 'jug'],
    glsl: `
  float R = .5 * s.x; vec3 a = sector(q, 3.);
  if (v > .5 && v < 1.5) return vec2(max(abs(ell(q - vec3(0, s.y, 0), vec3(R, s.y, R))) - .04 * R, q.y - s.y), 0.);
  if (v > 1.5) { float d = smin(ell(q - vec3(0, .4 * s.y, 0), vec3(.8 * R, .4 * s.y, .8 * R)), cone(q - vec3(0, .7 * s.y, 0), .4 * R, .5 * R, .3 * s.y), .1 * s.y); return vec2(min(max(d, -q.y), tor((q - vec3(.72 * R, .6 * s.y, 0)).xzy, .3 * R, .07 * R)), 0.); }
  vec3 c = q - vec3(0, .42 * s.y, 0);
  float d = max(abs(ell(c, vec3(.8 * R, .28 * s.y, .8 * R))) - .03 * R, c.y - .13 * s.y);
  d = min(d, tor(c - vec3(0, .13 * s.y, 0), .74 * R, .05 * R));
  vec2 r = vec2(min(d, cap(a, vec3(R, 0, 0), vec3(0, 1.25 * s.y, 0), .03 * R, .025 * R)), 6.);
  return U(r, vec2(cyl(c - vec3(0, .06 * s.y, 0), .7 * R, .01 * s.y), 1.));`,
  },
  book: {
    size: [0.35, 0.3, 0.28], tone: 'grey', forms: ['pile', 'open', 'sheets'],
    glsl: `
  if (v > .5 && v < 1.5) { vec3 a = vec3(abs(q.x), q.yz); float y = .3 * s.y + .5 * s.y * sin(min(a.x / (.5 * s.x), 1.) * 2.6); return vec2(max(q.y - y, max(max(a.x - .5 * s.x, abs(q.z) - .5 * s.z), -q.y)) * .7, 101.); }
  if (v > 1.5) { float d = 1e3; for (int i = 0; i < 4; i++) { vec3 a = q - vec3(.3 * s.x * (h1(float(i) + k.x) - .5), .02 * s.y * (float(i) + 1.), .4 * s.z * (h1(float(i) + 4. + k.x) - .5)); a.xz *= rot(1.5 * h1(float(i) + 9. + k.x)); d = min(d, box(a, vec3(.36 * s.x, .008 * s.y, .46 * s.z), 0.)); } return vec2(d, 101.); }
  vec2 r = vec2(1e3, 0.); float n = 5., h = s.y / n;
  for (int i = 0; i < 5; i++) {
    vec3 a = q - vec3(.1 * s.x * (h1(float(i) + k.x) - .5), (float(i) + .5) * h, 0); a.xz *= rot(.7 * (h1(float(i) + 3. + k.x) - .5));
    float w = .4 + .1 * h1(float(i) + 6. + k.x), d = max(box(a, vec3(w * s.x, .48 * h, w * s.z), .003), -box(a - vec3(.1 * s.x, 0, 0), vec3(w * s.x, .34 * h, w * s.z + .02), 0.));
    r = U(r, vec2(d, h1(float(i) + k.x + 2.) > .5 ? 6. : 3.));
    r = U(r, vec2(box(a, vec3((w - .03) * s.x, .36 * h, (w - .03) * s.z), 0.), 1.));
  }
  return r;`,
  },
  fire: {
    reach: (f) => (f === 3 ? 2.9 : 1.3), size: [1.2, 1, 1.2], tone: 'dark', forms: ['campfire', 'brazier', 'torch', 'stove'], lamp: (s, f) => [0, f === 3 ? 0.45 : 0.75, f === 3 ? 0.7 : 0],
    glsl: `
  float R = .5 * s.x, low = v < .5 ? .1 : v < 1.5 ? .5 : v < 2.5 ? .8 : .2;
  vec2 r = vec2(1e3, 6.);
  if (v < .5) {
    vec3 a = sector(q, 7.); float id = sectorId(q, 7.);
    r = vec2(cap(a, vec3(.75 * R, .05 * s.y, .05 * R), vec3(.02 * R, .3 * s.y, 0), .09 * R, .07 * R), 36.);
    vec3 b = sector(q, 9.); r = U(r, vec2(ell(b - vec3(.95 * R, .06 * s.y, 0), vec3(.14 * R, .1 * s.y, .2 * R)), 3.));
  } else if (v < 1.5) {
    vec3 a = sector(q, 3.);
    r = vec2(min(max(abs(ell(q - vec3(0, .62 * s.y, 0), vec3(.8 * R, .22 * s.y, .8 * R))) - .03 * R, q.y - .62 * s.y), cap(a, vec3(.7 * R, 0, 0), vec3(.4 * R, .5 * s.y, 0), .04 * R, .04 * R)), 6.);
  } else if (v < 2.5) r = U(vec2(cone(q, .1 * R, .2 * R, .8 * s.y), 36.), vec2(cyl(q - vec3(0, .78 * s.y, 0), .26 * R, .05 * s.y), 6.));
  else {
    float open = box(q - vec3(0, .4 * s.y, .5 * s.z), vec3(.28 * s.x, .17 * s.y, .1 * s.z), .01);
    r = vec2(max(block(q, vec3(s.x, .72 * s.y, s.z), .02 * s.y), -open), 73.);
    r = U(r, vec2(cap(q, vec3(.2 * s.x, .7 * s.y, -.2 * s.z), vec3(.2 * s.x, 2.6 * s.y, -.2 * s.z), .08 * s.x, .08 * s.x), 6.));
    return U(r, vec2(box(q - vec3(0, .36 * s.y, .44 * s.z), vec3(.25 * s.x, .12 * s.y + .04 * s.y * sin(q.x / s.x * 40.), .01 * s.z), 0.) * .7, 4.));
  }
  float f = v > 1.5 ? .3 : .62;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.35 + k.x * 6., o = i == 0 ? 0. : f * .48 * R, h = (i == 0 ? .5 : .28 + .14 * h1(float(i) + k.x)) * (v > 1.5 ? .36 : v > .5 ? .8 : 1.6) * s.y * .62;
    vec3 c = q - vec3(o * cos(a), low * s.y + h, o * sin(a)); c.x += .12 * h * sin(c.y / h * 2.6 + a);
    float w = f * (i == 0 ? .5 : .34) * R * (1.05 - .5 * clamp(c.y / h, -1., 1.));
    r = U(r, vec2(ell(c, vec3(w, h, w)) * .7, 4.));
  }
  return r;`,
  },
  lamp: {
    reach: (f) => (f === 2 ? 13 : 1.2), size: [0.3, 0.45, 0.3], tone: 'dark', forms: ['lantern', 'candle', 'hanging', 'paper', 'tube'], lamp: () => [0, 0.45, 0],
    glsl: `
  float R = .5 * s.x;
  if (v > 3.5) return U(vec2(box(q - vec3(0, .5 * s.y, 0), vec3(.5 * s.x, .12 * s.y, .1 * s.y), .01), 4.), vec2(box(q - vec3(0, .7 * s.y, 0), vec3(.52 * s.x, .06 * s.y, .16 * s.y), .005), 6.));
  if (v > .5 && v < 1.5) { vec2 c = candle(q * .3 / s.y, .1); return vec2(c.x * s.y / .3, c.y < 2.5 ? 1. : c.y); }
  if (v > 2.5) return U(vec2(ell(q - vec3(0, .5 * s.y, 0), vec3(R, .46 * s.y, R)) + .02 * R * sin(q.y / s.y * 60.), 4.), vec2(min(cyl(q - vec3(0, .95 * s.y, 0), .35 * R, .03 * s.y), cyl(q - vec3(0, .05 * s.y, 0), .35 * R, .03 * s.y)), 6.));
  vec3 b = q - vec3(0, .42 * s.y, 0), h = vec3(.8 * R, .34 * s.y, .8 * R);
  float d = max(abs(box(b, h, .01 * s.y)) - .02 * s.y, -min(box(b, vec3(.62 * h.x, .8 * h.y, 9.), 0.), box(b, vec3(9., .8 * h.y, .62 * h.z), 0.)));
  d = min(d, min(cone(q - vec3(0, .76 * s.y, 0), R, .2 * R, .16 * s.y), box(q - vec3(0, .05 * s.y, 0), vec3(R, .05 * s.y, R), .005)));
  d = min(d, tor((q - vec3(0, .98 * s.y, 0)).xzy, .09 * s.y, .015 * s.y));
  if (v > 1.5) d = min(d, cap(q, vec3(0, 1.05 * s.y, 0), vec3(0, 7. * s.y, 0), .012 * s.y, .012 * s.y));
  return U(vec2(d, 6.), vec2(ell(b - vec3(0, -.04 * s.y, 0), vec3(.42 * R, .24 * s.y, .42 * R)), 4.));`,
  },
  cloth: {
    size: [2, 1.8, 0.1], tone: 'light', forms: ['curtain', 'line', 'flag', 'net'], sizes: [[2, 1.9, 0.1], [4, 2.1, 0.1], [1.8, 4, 0.2], [2.4, 1.8, 0.3]],
    glsl: `
  vec3 h = .5 * s;
  if (v > 1.5 && v < 2.5) {
    vec3 f = q - vec3(.4 * s.x, .84 * s.y, 0); float u = clamp(f.x / s.x + .4, 0., 1.), w = .1 * s.x * sin(u * 8. + k.x * 6.) * u;
    vec2 r = vec2(max(max(abs(f.z - w) - .008 * s.x, abs(f.x) - .4 * s.x), abs(f.y + .05 * s.y * u + .03 * s.y * sin(u * 7.)) - .13 * s.y) * .5, 0.);
    return U(r, vec2(cap(q, vec3(0), vec3(0, 1.04 * s.y, 0), .013 * s.y, .01 * s.y), 6.));
  }
  if (v > .5 && v < 1.5) {
    float y = s.y * (.93 + .06 * pow(2. * q.x / s.x, 2.)), w = s.x / 5., id = floor(q.x / w), x = q.x - (id + .5) * w, H = s.y * (.3 + .3 * h1(id + k.x));
    vec2 r = vec2(max(length(vec2(q.y - y, q.z)) - .006 * s.y, abs(q.x) - h.x), 6.);
    float d = max(box(vec3(x, q.y - y + .5 * H, q.z - .02 * s.y * sin(x / w * 9. + id)), vec3(.4 * w, .5 * H, .006 * s.y), .002), abs(q.x) - h.x);
    if (h1(id * 7. + k.x) > .5) d = max(d, -max(abs(x) - .03 * w, q.y - y + .45 * H)); // trousers
    r = U(r, vec2(d * .7, h1(id * 3. + k.x) > .6 ? 68. : 61.));
    vec3 a = vec3(abs(q.x), q.yz);
    return U(r, vec2(cap(a, vec3(h.x, 0, 0), vec3(h.x, 1.03 * s.y, 0), .012 * s.y, .012 * s.y), 6.));
  }
  if (v > 2.5) { float c = .1 * s.y, z = .12 * s.y * sin(q.x / s.x * 5. + 1.) * (1. - q.y / s.y); vec2 g = vec2(q.x + q.y, q.x - q.y) * .7; return vec2(max(min(abs(cell(g.x, c)), abs(cell(g.y, c))) - .004 * s.y, max(abs(q.z - z) - .006 * s.y, max(abs(q.x) - h.x, abs(q.y - h.y) - h.y))) * .7, 6.); }
  float d = box(onFoot(q, s.y), vec3(h.x, h.y, .2 * s.z + .01 * s.y), .005) - .04 * s.y * .5 * sin(q.x / s.y * 20. + 2. * q.y / s.y + k.x * 5.) * smoothstep(1.05 * s.y, .3 * s.y, q.y);
  return U(vec2(d * .55, 60.), vec2(cap(q, vec3(-1.05 * h.x, s.y, 0), vec3(1.05 * h.x, s.y, 0), .012 * s.y, .012 * s.y), 6.));`,
  },
  hive: {
    size: [0.6, 0.8, 0.6], tone: 'light', forms: ['straw', 'box', 'comb'],
    glsl: `
  float R = .5 * s.x;
  if (v > 1.5) {
    vec2 g = q.xy / (.13 * s.y); g.x += .5 * mod(floor(g.y), 2.); vec2 c = fract(g) - .5; float w = max(abs(c.x), abs(c.y) * .6 + abs(c.x) * .55);
    float body = max(ell(q - vec3(0, .5 * s.y, 0), vec3(R, .5 * s.y, 9.)), abs(q.z) - .16 * s.z);
    return vec2(max(body, -max(w * .13 * s.y - .042 * s.y, abs(abs(q.z) - .16 * s.z) - .05 * s.z)) * .8, 0.);
  }
  if (v > .5) {
    vec3 a = vec3(abs(q.x), q.y, abs(q.z)); float open = box(q - vec3(0, .26 * s.y, .5 * s.z), vec3(.5 * R, .025 * s.y, .1 * s.z), 0.);
    vec2 r = vec2(max(block(q - vec3(0, .16 * s.y, 0), vec3(.86 * s.x, .7 * s.y, .86 * s.z), .005), -open), 10.);
    r = U(r, vec2(box(q - vec3(0, .9 * s.y, 0), vec3(R, .05 * s.y, .5 * s.z), .005), 6.));
    r = U(r, vec2(box(q - vec3(0, .55 * s.y, 0), vec3(.45 * s.x, .012 * s.y, .45 * s.z), 0.), 6.));
    return U(r, vec2(cap(a, vec3(.36 * s.x, 0, .36 * s.z), vec3(.34 * s.x, .2 * s.y, .34 * s.z), .03 * s.y, .03 * s.y), 6.));
  }
  float y = q.y / s.y, l = R * sqrt(max(1. - pow(max(y - .3, 0.) / .7, 2.2), 0.)) * (.92 + .08 * smoothstep(0., .3, y));
  float d = max((length(q.xz) - l) * .6, max(-q.y, q.y - s.y)) - .012 * s.y * abs(sin(y * 28.)), open = box(q - vec3(0, .09 * s.y, R), vec3(.2 * R, .09 * s.y, .4 * R), .04 * R);
  return vec2(max(d, -open) * .8, open < .01 * R ? 6. : 50.);`,
  },
  bell: {
    size: [1.6, 2.4, 1], tone: 'grey', forms: ['frame', 'alone'],
    glsl: `
  float H = v < .5 ? .5 * s.y : .92 * s.y, R = v < .5 ? .3 * s.x : .5 * s.x; vec3 b = q - vec3(0, v < .5 ? .28 * s.y : 0., 0); float y = clamp(b.y / H, 0., 1.);
  float w = R * (.42 + .58 * pow(1. - y, 2.2) + .1 * smoothstep(.12, 0., y));
  float d = max(max((length(b.xz) - w) * .7, abs(b.y - .5 * H) - .5 * H), -max((length(b.xz) - w + .1 * R) * .7, b.y - .9 * H));
  vec2 r = vec2(min(d, ell(b - vec3(0, H, 0), vec3(.42 * R, .08 * H, .42 * R))), 70.);
  r = U(r, vec2(cap(b, vec3(0, .6 * H, 0), vec3(0, .02 * H, 0), .03 * R, .1 * R), 6.));
  if (v > .5) return U(r, vec2(tor((b - vec3(0, 1.1 * H, 0)).xzy, .12 * R, .04 * R), 6.));
  vec3 a = vec3(abs(q.x), q.y, abs(q.z));
  r = U(r, vec2(min(cap(a, vec3(.46 * s.x, 0, .4 * s.z), vec3(.42 * s.x, .92 * s.y, 0), .03 * s.y, .03 * s.y), box(q - vec3(0, .92 * s.y, 0), vec3(.52 * s.x, .035 * s.y, .035 * s.y), .005)), 36.));
  return r;`,
  },
  well: {
    size: [2, 2.6, 2], tone: 'grey',
    glsl: `
  float R = .5 * s.x, l = length(q.xz); vec3 a = vec3(abs(q.x), q.yz);
  vec2 r = vec2(max(max(l - R, .74 * R - l), max(q.y - .34 * s.y, -q.y)), 20.);
  r = U(r, vec2(max(l - .8 * R, q.y - .1 * s.y), 6.));
  r = U(r, vec2(min(box(a - vec3(.86 * R, .4 * s.y, 0), vec3(.06 * R, .4 * s.y, .06 * R), 0.), cap(q, vec3(-R, .6 * s.y, 0), vec3(1.15 * R, .6 * s.y, 0), .06 * R, .06 * R)), 36.));
  r = U(r, vec2(min(cap(q, vec3(.1 * R, .6 * s.y, 0), vec3(.1 * R, .42 * s.y, 0), .012 * R, .012 * R), cone(q - vec3(.1 * R, .32 * s.y, 0), .14 * R, .18 * R, .1 * s.y)), 6.));
  return U(r, vec2(gable(q - vec3(0, .76 * s.y, 0), 1.5 * R, .24 * s.y, 2.3 * R), 48.));`,
  },
  grave: {
    size: [0.8, 1.1, 0.3], tone: 'grey', forms: ['cross', 'stone', 'mound', 'coffin', 'cairn'],
    glsl: `
  vec3 h = .5 * s;
  if (v < 1.5) return vec2(gravestone(q / s.y * 1.02 + vec3(0, .0, 0), v) * s.y / 1.02, v < .5 ? 30. : 100.);
  if (v < 2.5) return U(vec2(max(ell(q, vec3(h.x, .4 * s.y, 1.1 * s.x)), -q.y) * .8, 53.), vec2(gravestone((q + vec3(0, 0, 1.1 * s.x)) / s.y * 1.02, 1.) * s.y / 1.02, 100.));
  if (v < 3.5) { float x = q.x / s.x, w = h.z * (1. - .5 * abs(x + .2)); return vec2(min(max(max(abs(q.z) - w, abs(q.x) - h.x), max(q.y - .9 * s.y, -q.y)), max(max(abs(q.z) - 1.08 * w, abs(q.x) - 1.02 * h.x), abs(q.y - .92 * s.y) - .06 * s.y)) * .9, 10.); }
  float d = 1e3; for (int i = 0; i < 9; i++) { float f = float(i), row = f < 4. ? 0. : f < 7. ? 1. : f < 8. ? 2. : 3., a = f * 2.4 + k.x; vec3 o = vec3((.34 - .11 * row) * s.x * cos(a), (.12 + .24 * row) * s.y, (.34 - .11 * row) * s.x * sin(a)); if (row > 1.5) o.xz *= .1; d = min(d, box(q - o, vec3(.24 - .03 * row, .13 * s.y / s.x, .2 - .03 * row) * s.x, .06 * s.x)); }
  return vec2(d, 90.);`,
  },
  statue: {
    size: [1.6, 4, 1.6], tone: 'light', forms: ['person', 'head', 'hand', 'obelisk', 'heap'],
    glsl: `
  float R = .5 * s.x;
  if (v > 3.5) { vec2 g = q.xz; float y = s.y * (1. - length(g) / R); vec3 c = vec3(cell(q.x, .3 * R), cell(q.y, .26 * R), cell(q.z, .3 * R)); return vec2(max(skull(c / (.3 * R) * .24) * (.3 * R) / .24 * .7, max((q.y - y) * .6, -q.y)), 1.); }
  if (v > 2.5) return vec2(min(max(max(abs(q.x), abs(q.z)) * .98 - R * .62 + .22 * R * q.y / s.y, max(-q.y, dot(vec2(max(abs(q.x), abs(q.z)), q.y - s.y), normalize(vec2(1., .6))))), block(q, vec3(s.x, .06 * s.y, s.x), .01)), 100.);
  if (v > 1.5) {
    vec3 a = q - vec3(0, .45 * s.y, 0); float d = smin(cone(q, .2 * s.y, .13 * s.y, .4 * s.y), box(a, vec3(.17 * s.y, .15 * s.y, .07 * s.y), .06 * s.y), .06 * s.y);
    for (int i = 0; i < 4; i++) { float x = (float(i) - 1.5) * .09 * s.y; d = smin(d, cap(a, vec3(x, .12 * s.y, 0), vec3(x * 1.35, (.42 - .04 * abs(float(i) - 1.4)) * s.y, .03 * s.y), .042 * s.y, .032 * s.y), .02 * s.y); }
    return vec2(smin(d, cap(a, vec3(.15 * s.y, -.06 * s.y, 0), vec3(.3 * s.y, .13 * s.y, .05 * s.y), .05 * s.y, .036 * s.y), .04 * s.y), 90.);
  }
  if (v > .5) { vec3 e = q / s.y - vec3(0, .5, 0), a = vec3(abs(e.x), e.yz); // a stone face
    float d = smin(ell(e - vec3(0, .12, -.03), vec3(.3, .36, .32)), ell(e - vec3(0, -.2, .08), vec3(.2, .2, .2)), .12);
    d = smax(d, -ell(a - vec3(.125, .07, .3), vec3(.08, .055, .1)), .03); d = smin(d, ell(a - vec3(.125, .06, .22), vec3(.06, .035, .05)), .01);
    d = smin(d, cap(e, vec3(0, .12, .27), vec3(0, -.09, .36), .03, .055), .04); d = smin(d, ell(a - vec3(.05, -.235, .25), vec3(.07, .025, .05)), .012); d = min(d, ell(e - vec3(0, -.275, .245), vec3(.075, .03, .05)));
    d = smin(d, ell(a - vec3(.3, .05, -.02), vec3(.04, .1, .07)), .03); d = min(d, cone(e + vec3(0, .5, .06), .26, .17, .3));
    return vec2(max(d * s.y, -q.y) * .8, 90.); }
  float b = .2 * s.y; vec3 p = (q - vec3(0, b, 0)) / (.78 * s.y);
  float d = smin(cone(p, .19, .1, .74), ell(p - vec3(0, .76, 0), vec3(.15, .06, .09)), .06) + .006 * sin(atan(p.x, p.z) * 9. + p.y * 3.);
  d = min(d, min(smin(ell(p - vec3(0, .93, .01), vec3(.05, .068, .058)), cap(p, vec3(0, .8, 0), vec3(0, .9, 0), .03, .028), .02), smin(cap(p, vec3(.14, .75, .02), vec3(.2, .56, .08), .035, .03), cap(p, vec3(.2, .56, .08), vec3(.2, .82, .16), .03, .022), .02)));
  d = min(d, cap(p, vec3(-.14, .75, .02), vec3(-.12, .46, .13), .035, .026));
  return vec2(min(d * .78 * s.y, min(block(q, vec3(s.x, .6 * b, s.x), .01), block(q, vec3(.8 * s.x, b, .8 * s.x), .01))), 0.);`,
  },
  figure: {
    size: [0.7, 1.7, 0.7], tone: 'dark', forms: ['standing', 'staff', 'load', 'child'],
    glsl: `
  vec3 p = q / s.y; float w = .5 + .5 * sin(k.x * 40.);
  float d = smin(cone(p, .17 + .03 * w, .075, .8), ell(p - vec3(0, .76, 0), vec3(.13, .07, .085)), .05), h = length((p - vec3(0, .92, .01)) * vec3(1., .85, 1.)) - .072;
  float arm = min(cap(p, vec3(.12, .75, 0), vec3(.19, .5, .08), .034, .028), cap(p, vec3(-.12, .75, 0), vec3(-.17, .48, .06), .034, .028));
  vec2 r = vec2(smin(d, arm, .02) * s.y * .9, 0.);
  r = U(r, vec2(h * s.y, w > .5 ? 6. : 1.));
  if (v > .5 && v < 1.5) r = U(r, vec2(cap(p, vec3(.22, 0, .1), vec3(.2, 1.15, .08), .013, .011) * s.y, 6.));
  if (v > 1.5 && v < 2.5) r = U(r, vec2(ell(p - vec3(0, .72, -.17), vec3(.17, .2, .12)) * s.y, 3.));
  return r;`,
  },

  // what moves
  cart: {
    size: [3.4, 2, 1.7], tone: 'grey', forms: ['cart', 'covered', 'sledge'],
    glsl: `
  vec3 h = .5 * s; float R = v > 1.5 ? 0. : .3 * s.y; vec3 b = q - vec3(-.08 * s.x, v > 1.5 ? .22 * s.y : .42 * s.y, 0);
  float d = max(block(b, vec3(.72 * s.x, .3 * s.y, .72 * s.z), .005), -block(b - vec3(0, .06 * s.y, 0), vec3(.68 * s.x, .5 * s.y, .64 * s.z), .005));
  vec2 r = vec2(d, 10.);
  vec3 a = vec3(q.xy, abs(q.z));
  if (v > 1.5) r = U(r, vec2(max(abs(length(vec2(max(q.x - .3 * s.x, 0.), q.y - .18 * s.y)) - .16 * s.y) - .02 * s.y, max(abs(a.z - .34 * s.z) - .03 * s.z, max(q.y - .16 * s.y - step(.3 * s.x, q.x) * s.y, -.42 * s.x - q.x))), 6.));
  else for (int i = 0; i < 2; i++) { if (v < .5 && i == 1) break; r = U(r, vec2(wheel(a - vec3((v < .5 ? -.08 : i == 0 ? -.3 : .16) * s.x, R * (v < .5 ? 1.15 : 1.), .44 * s.z), R * (v < .5 ? 1.15 : 1.), .025 * s.z, 8.), 6.)); }
  r = U(r, vec2(cap(a, vec3(.26 * s.x, .46 * s.y, .2 * s.z), vec3(.55 * s.x, .3 * s.y, .2 * s.z), .015 * s.x, .012 * s.x), 6.));
  if (v > .5 && v < 1.5) { float t = max(length(vec2(b.z * .5 * s.y / (.38 * s.z), b.y - .26 * s.y)) - .5 * s.y, abs(b.x) - .37 * s.x); return U(r, vec2(max(max(t, .26 * s.y - b.y), -max(t + .03 * s.y, .3 * s.x - b.x)) - .008 * s.y * abs(sin(b.x / s.x * 17.)), 60.)); }
  for (int i = 0; i < 4; i++) { float f = float(i); r = U(r, vec2(ell(b - vec3((f - 1.5) * .16 * s.x, (.26 + .1 * h1(f + k.x)) * s.y, .1 * s.z * (h1(f + 4. + k.x) - .5)), vec3(.12 * s.x, .17 * s.y, .26 * s.z)), h1(f + k.x) > .5 ? 61. : 63.)); }
  return r;`,
  },
  car: {
    reach: () => 1.25, size: [4.4, 1.5, 1.8], tone: 'light', forms: ['car', 'bus', 'truck', 'tram', 'wreck'],
    glsl: `
  vec3 h = .5 * s, a = vec3(q.xy, abs(q.z)); bool lone = v < .5 || v > 3.5; float R = lone ? .22 * s.y : .15 * s.y, low = .16 * s.y;
  float d, glass;
  if (lone) {
    d = smin(box(q - vec3(0, .4 * s.y, 0), vec3(h.x, .23 * s.y, h.z), .12 * s.y), box(q - vec3(-.06 * s.x, .74 * s.y, 0), vec3(.27 * s.x - .3 * (q.y - .74 * s.y), .24 * s.y, .42 * s.z), .1 * s.y), .08 * s.y);
    glass = max(abs(q.y - .78 * s.y) - .12 * s.y, max(abs(abs(q.x + .06 * s.x) - .115 * s.x) - .095 * s.x, .36 * s.z - a.z));
    glass = min(glass, max(max(abs(q.y - .77 * s.y) - .12 * s.y, a.z - .35 * s.z), .14 * s.x - (q.x + .3 * (q.y - .74 * s.y))));
  } else if (v < 1.5 || v > 2.5) {
    d = box(q - vec3(0, .56 * s.y, 0), vec3(h.x, .42 * s.y, h.z), .06 * s.y);
    glass = max(abs(q.y - .66 * s.y) - .16 * s.y, max(abs(cell(q.x, .13 * s.x)) - .055 * s.x, .47 * s.z - a.z));
    glass = min(glass, max(max(abs(q.y - .64 * s.y) - .2 * s.y, a.z - .42 * s.z), .49 * s.x - q.x));
  } else {
    d = min(box(q - vec3(-.14 * s.x, .6 * s.y, 0), vec3(.36 * s.x, .4 * s.y, h.z), .01), box(q - vec3(.37 * s.x, .46 * s.y, 0), vec3(.13 * s.x, .32 * s.y, .46 * s.z), .06 * s.y));
    d = min(d, box(q - vec3(0, .2 * s.y, 0), vec3(.48 * s.x, .05 * s.y, .4 * s.z), 0.));
    glass = max(abs(q.y - .6 * s.y) - .11 * s.y, max(.36 * s.x - q.x, .3 * s.z - a.z)); glass = min(glass, max(max(abs(q.y - .6 * s.y) - .11 * s.y, a.z - .4 * s.z), .46 * s.x - q.x));
  }
  float w = lone ? .3 * s.x : .34 * s.x; vec3 c = vec3(abs(q.x) - w, q.y - R, a.z - .46 * s.z);
  d = max(d, -(length(vec2(c.x, c.y)) - 1.16 * R));
  if (v > 3.5) d += .03 * s.y * vn(q.xy * 9. / s.y + q.z);
  glass = max(glass, abs(d) - .02 * s.y);
  vec2 r = vec2(max(d, -glass), glass < .012 * s.y ? 6. : 0.);
  r = U(r, vec2(max(length(c.xy) - R, abs(c.z) - .07 * s.z), length(c.xy) < .55 * R ? 1. : 6.));
  r = U(r, vec2(length((q - vec3(.49 * s.x, .42 * s.y, .33 * s.z * sign(q.z))) * vec3(1.6, 1, 1)) - .07 * s.y, 1.));
  if (v > 2.5 && v < 3.5) r = U(r, vec2(min(cap(q, vec3(0, s.y, 0), vec3(-.08 * s.x, 1.2 * s.y, 0), .01 * s.x, .01 * s.x), cap(q, vec3(-.08 * s.x, 1.2 * s.y, 0), vec3(.03 * s.x, 1.36 * s.y, 0), .01 * s.x, .01 * s.x)), 6.));
  return r;`,
  },
  train: {
    size: [12, 4, 3], tone: 'middle', forms: ['engine', 'wagon', 'freight', 'cage'],
    glsl: `
  vec3 h = .5 * s, a = vec3(q.xy, abs(q.z)); float y = s.y, w = .46 * s.z;
  vec2 r = vec2(min(box(a - vec3(0, .025 * y, .3 * s.z), vec3(.54 * s.x, .018 * y, .02 * s.z), 0.), max(box(vec3(cell(q.x, .05 * s.x), q.y - .004 * y, q.z), vec3(.012 * s.x, .012 * y, .46 * s.z), 0.), abs(q.x) - .54 * s.x)), 6.);
  if (v < .5) { // a steam engine, its front at +x
    vec3 b = q - vec3(.1 * s.x, .56 * y, 0);
    r = U(r, vec2(max(length(b.yz) - .21 * y, abs(b.x) - .32 * s.x) + .004 * y * step(abs(cell(b.x, .16 * s.x)), .006 * s.x), 70.));
    r = U(r, vec2(max(length(b.yz) - .19 * y, abs(b.x - .33 * s.x) - .02 * s.x), 6.));
    r = U(r, vec2(box(q - vec3(0, .32 * y, 0), vec3(.46 * s.x, .05 * y, .34 * s.z), .01), 6.));
    vec3 c = q - vec3(-.33 * s.x, .58 * y, 0); float cab = box(c, vec3(.13 * s.x, .3 * y, w), .01);
    r = U(r, vec2(max(cab, -box(c - vec3(0, .1 * y, 0), vec3(.075 * s.x, .1 * y, s.z), .01)), 70.)); r = U(r, vec2(box(c - vec3(0, .32 * y, 0), vec3(.16 * s.x, .02 * y, 1.12 * w), .01), 6.));
    r = U(r, vec2(cone(q - vec3(.34 * s.x, .74 * y, 0), .05 * y, .085 * y, .26 * y), 6.)); r = U(r, vec2(ell(q - vec3(.08 * s.x, .77 * y, 0), vec3(.05 * s.x, .11 * y, .05 * s.x)), 1.));
    r = U(r, vec2(length(q - vec3(.45 * s.x, .66 * y, 0)) - .05 * y, 1.));
    r = U(r, vec2(max(max(abs(q.z) - .42 * s.z, abs(q.y - .14 * y) - .1 * y), abs(q.x - .47 * s.x + .4 * (q.y - .06 * y)) - .015 * s.x) * .8, 6.));
    for (int i = 0; i < 4; i++) { float R = (i < 3 ? .17 : .1) * y, x = i < 3 ? (-.24 + .165 * float(i)) * s.x : .36 * s.x; r = U(r, vec2(wheel(a - vec3(x, R + .04 * y, .4 * s.z), R, .03 * s.z, i < 3 ? 10. : 6.), 6.)); }
    return U(r, vec2(box(a - vec3(-.03 * s.x, .15 * y, .46 * s.z), vec3(.2 * s.x, .015 * y, .015 * s.z), 0.), 1.));
  }
  vec3 b = q - vec3(0, .55 * y, 0); float body = box(b, vec3(.48 * s.x, .29 * y, w), .02 * y);
  float roof = max(length(vec2(q.z * .36 * y / (.52 * s.z), max(q.y - .8 * y, 0.) * 1.9)) - .36 * y, max(abs(q.x) - .5 * s.x, .8 * y - q.y));
  if (v < 1.5) {
    float glass = max(abs(q.y - .64 * y) - .1 * y, max(abs(cell(q.x + .06 * s.x, .12 * s.x)) - .042 * s.x, .9 * w - a.z)); glass = max(glass, abs(q.x) - .43 * s.x);
    r = U(r, vec2(max(body, -max(glass, abs(body) - .03 * y)), glass < .01 * y ? 6. : 0.)); r = U(r, vec2(box(a - vec3(0, .47 * y, w), vec3(.48 * s.x, .012 * y, .012 * y), 0.), 1.));
  } else if (v < 2.5) {
    float door = max(abs(q.x) - .11 * s.x, abs(q.y - .54 * y) - .25 * y); r = U(r, vec2(max(body, -max(abs(door) - .012 * y, .96 * w - a.z)), 10.)); r = U(r, vec2(min(box(a - vec3(0, .8 * y, w), vec3(.26 * s.x, .015 * y, .015 * y), 0.), box(vec3(abs(q.x) - .3 * s.x, a.y - .55 * y, a.z - w), vec3(.012 * s.x, .28 * y, .012 * s.z), 0.)), 6.));
  } else {
    float inner = box(b, vec3(.45 * s.x, .22 * y, 2. * w), 0.); r = U(r, vec2(max(body, -min(inner, box(b, vec3(.46 * s.x, .25 * y, .92 * w), 0.))), 10.));
    r = U(r, vec2(max(length(vec2(cell(q.x, .05 * s.x), a.z - .93 * w)) - .006 * s.x, max(abs(q.x) - .46 * s.x, abs(b.y) - .24 * y)), 6.)); r = U(r, vec2(box(b + vec3(0, 0, .4 * w), vec3(.45 * s.x, .24 * y, .02), 0.), 6.));
  }
  r = U(r, vec2(roof * .7, 3.)); r = U(r, vec2(box(q - vec3(0, .23 * y, 0), vec3(.5 * s.x, .03 * y, .3 * s.z), 0.), 6.));
  vec3 c = vec3(abs(abs(q.x) - .32 * s.x) - .075 * s.x, a.y - .135 * y, a.z - .36 * s.z);
  return U(r, vec2(wheel(c, .1 * y, .03 * s.z, 6.), 6.));`,
  },
  boat: {
    size: [8, 7, 2.6], tone: 'grey', forms: ['rowing', 'sail', 'steamer', 'raft', 'galleon'], sink: 0.06, flat: 0.35, sizes: [[4.4, 0.9, 1.5], [8, 8, 2.6], [34, 15, 8], [5, 4, 3], [34, 28, 9]],
    glsl: `
  float H = v < .5 ? s.y : v > 2.5 && v < 3.5 ? s.y * .16 : v > 3.5 ? .3 * s.y : v > 1.5 ? .4 * s.y : .2 * s.y; vec2 r;
  if (v > 2.5 && v < 3.5) {
    float c = .12 * s.z, z = cell(q.z, c); r = vec2(max(length(vec2(z, q.y - .5 * c)) - .5 * c, max(abs(q.x) - .5 * s.x, abs(q.z) - .48 * s.z)), 36.);
    r = U(r, vec2(box(vec3(abs(q.x) - .34 * s.x, q.y - c, q.z), vec3(.02 * s.x, .3 * c, .48 * s.z), 0.), 6.));
    r = U(r, vec2(cap(q, vec3(0), vec3(0, s.y, 0), .012 * s.y, .01 * s.y), 6.));
    return U(r, vec2(sail(vec3(q.x * .88 - q.z * .48, q.y - .62 * s.y, q.x * .48 + q.z * .88), .8 * s.z, .6 * s.y), 61.));
  }
  float d = hull(q, vec3(s.x, H, s.z));
  r = vec2(d, 10.);
  if (v < .5) {
    r = U(r, vec2(max(box(vec3(cell(q.x, .24 * s.x), q.y - .72 * H, q.z), vec3(.035 * s.x, .04 * H, .4 * s.z), 0.), abs(q.x) - .34 * s.x), 3.));
    vec3 o = vec3(q.xy, abs(q.z)); return U(r, vec2(cap(o, vec3(0, 1.05 * H, .3 * s.z), vec3(-.16 * s.x, .2 * H, 1.05 * s.z), .008 * s.x, .012 * s.x), 6.));
  }
  if (v > 1.5 && v < 2.5) {
    r.x = max(min(r.x, max(hull(q * vec3(1, 1, 1), vec3(s.x, H, s.z)), 0.)), -1e3); r.y = 76.;
    vec3 b = q - vec3(-.05 * s.x, .8 * H, 0); vec3 bh = vec3(.26 * s.x, 0, .3 * s.z);
    r = U(r, vec2(box(q - vec3(0, .8 * H, 0), vec3(.42 * s.x, .06 * H, .36 * s.z), 0.), 3.));
    float open = openings(b, bh, .3 * s.y, 2., .28, .2);
    r = U(r, vec2(max(block(b, vec3(.52 * s.x, .3 * s.y, .6 * s.z), .01), -open), open < .01 * s.y ? 6. : 1.));
    r = U(r, vec2(cone(q - vec3(-.1 * s.x, .8 * H + .28 * s.y, 0), .055 * s.x, .048 * s.x, .32 * s.y), q.y > .86 * s.y ? 6. : 9.));
    return U(r, vec2(cap(q, vec3(.32 * s.x, H, 0), vec3(.32 * s.x, .95 * s.y, 0), .006 * s.x, .004 * s.x), 6.));
  }
  float n = v > 3.5 ? 3. : 1.;
  if (v > 3.5) { r = U(r, vec2(box(q - vec3(-.38 * s.x, 1.15 * H, 0), vec3(.1 * s.x, .32 * H, .32 * s.z), .01), 10.)); r = U(r, vec2(box(q - vec3(0, .8 * H, 0), vec3(.4 * s.x, .05 * H, .36 * s.z), 0.), 3.)); }
  for (int i = 0; i < 3; i++) {
    if (float(i) >= n) break;
    float x = n > 1.5 ? (float(i) - 1.) * .27 * s.x : .04 * s.x, t = n > 1.5 && i != 1 ? .86 : 1.; vec3 m = q - vec3(x, 0, 0);
    r = U(r, vec2(cap(m, vec3(0, .1 * H, 0), vec3(0, t * s.y, 0), .012 * s.y, .008 * s.y), 6.));
    if (n > 1.5) for (int j = 0; j < 2; j++) { float y = (j == 0 ? .5 : .78) * t * s.y; vec3 a = m; a.xz *= rot(.5); r = U(r, vec2(sail(a - vec3(0, y, 0), (j == 0 ? .26 : .19) * s.x, .24 * s.y), 61.)); }
    else { vec3 a = m - vec3(.06 * s.x, .56 * s.y, 0); float w = .34 * s.x * (1. - (a.y + .36 * s.y) / (.8 * s.y)); r = U(r, vec2(max(max(abs(a.z - .05 * s.x * cos(a.x / s.x * 6.)) - .004 * s.x, max(-a.x - .04 * s.x, a.x - w)), abs(a.y) - .36 * s.y) * .7, 61.)); r = U(r, vec2(max(max(abs(a.z) - .004 * s.x, max(a.x + .075 * s.x, -a.x - .06 * s.x - .75 * w)), abs(a.y) - .34 * s.y) * .7, 61.)); }
  }
  return r;`,
  },
  airship: {
    size: [26, 11, 8], tone: 'light', forms: ['airship', 'balloon'], sizes: [[26, 11, 8], [12, 18, 12]],
    glsl: `
  if (v > .5) {
    float R = .5 * s.x; vec3 c = q - vec3(0, s.y - R, 0); float a = atan(c.x, c.z);
    float d = smin(length(c) - R, cone(q - vec3(0, .26 * s.y, 0), .14 * R, .8 * R, s.y - R - .3 * s.y), .3 * R) - .012 * R * abs(sin(a * 6.));
    vec2 r = vec2(d * .85, fract(a / TAU * 6. + .5) > .5 ? 0. : 8.);
    r = U(r, vec2(max(block(q, vec3(.34 * R, .13 * s.y, .34 * R), .01), -block(q - vec3(0, .03 * s.y, 0), vec3(.28 * R, .2 * s.y, .28 * R), 0.)), 53.));
    vec3 b = vec3(abs(q.x), q.y, abs(q.z)); return U(r, vec2(cap(b, vec3(.15 * R, .1 * s.y, .15 * R), vec3(.12 * R, .28 * s.y, .12 * R), .008 * R, .008 * R), 6.));
  }
  vec3 c = q - vec3(0, .62 * s.y, 0); float R = .36 * s.y, x = c.x / s.x, a = atan(c.y, c.z);
  float d = ell(c, vec3(.5 * s.x, R, R)) - .012 * R * abs(sin(a * 5.));
  vec2 r = vec2(d, 0.);
  r = U(r, vec2(max(abs(c.x + .4 * s.x) - .09 * s.x + .12 * max(abs(c.y), abs(c.z)), max(min(abs(c.y), abs(c.z)) - .02 * R, length(c.yz) - 1.05 * R)), 8.));
  vec3 g = q - vec3(.04 * s.x, 0, 0); float open = openings(g - vec3(0, .02 * s.y, 0), vec3(.16 * s.x, 0, .12 * s.z), .18 * s.y, 1., .3, .2);
  r = U(r, vec2(max(block(g, vec3(.32 * s.x, .18 * s.y, .24 * s.z), .02 * s.y), -open), open < .004 * s.x ? 6. : 13.));
  vec3 b = vec3(abs(g.x) - .12 * s.x, g.y, abs(g.z)); r = U(r, vec2(cap(b, vec3(0, .17 * s.y, .1 * s.z), vec3(0, .36 * s.y, .16 * s.z), .008 * s.y, .008 * s.y), 6.));
  vec3 e = vec3(g.x + .22 * s.x, g.y - .14 * s.y, abs(g.z) - .3 * s.z); r = U(r, vec2(min(cap(e, vec3(-.02 * s.x, 0, 0), vec3(.03 * s.x, 0, 0), .04 * s.y, .03 * s.y), cap(e, vec3(0), vec3(.02 * s.x, .02 * s.y, -.2 * s.z), .01 * s.y, .01 * s.y)), 6.));
  return U(r, vec2(max(abs(e.x + .035 * s.x) - .003 * s.x, length(e.yz) - .1 * s.y + .07 * s.y * abs(sin(atan(e.y, e.z)))), 6.));`,
  },
  spaceship: {
    size: [40, 12, 14], tone: 'light', forms: ['long', 'rocket', 'saucer', 'ring', 'wreck'], sizes: [[60, 14, 16], [14, 44, 14], [26, 9, 26], [50, 50, 24], [60, 14, 16]],
    top: (form, u, w) => { // the back of the hull falls towards the bow
      if (form === 1 || form === 3) return [0, 0, 0.97];
      if (form === 2) return [u * 0.6, w * 0.6, 0.72];
      const x = Math.min(0.34, Math.max(-0.3, u)); return [x, Math.min(0.1, Math.max(-0.1, w)), 0.74 - 0.15 * (x + 0.3) / 0.66];
    },
    glsl: `
  vec3 h = .5 * s;
  if (v > .5 && v < 1.5) { // stands upright
    float R = .3 * min(s.x, s.z), y = q.y / s.y, w = R * sqrt(max(1. - pow(max(y - .4, 0.) / .6, 2.4), 0.)) * (.82 + .18 * smoothstep(.12, .42, y));
    vec2 r = vec2(max((length(q.xz) - w) * .6, max(.1 * s.y - q.y, q.y - s.y)), y > .84 ? 9. : 70.);
    vec3 a = sector(q, 4.);
    r = U(r, vec2(max(abs(a.z) - .05 * R, max(a.x - R * (1. + 1.1 * smoothstep(.42, .02, y)), max(q.y - .42 * s.y, -q.y + .25 * max(R * 1.4 - a.x, 0.)))) * .7, 6.));
    r = U(r, vec2(length(q - vec3(0, .64 * s.y, .86 * R)) - .26 * R, length(q.xy - vec2(0, .64 * s.y)) < .18 * R ? 6. : 3.));
    return U(r, vec2(cone(q - vec3(0, .03 * s.y, 0), .55 * R, .4 * R, .08 * s.y), 6.));
  }
  if (v > 1.5 && v < 2.5) {
    vec3 c = q - vec3(0, .45 * s.y, 0); float l = length(c.xz);
    vec2 r = vec2(ell(c, vec3(h.x, .24 * s.y, h.x)) * .9, 70.);
    r = U(r, vec2(half_(c - vec3(0, .14 * s.y, 0), vec3(.4 * h.x, .4 * s.y, .4 * h.x)), 1.));
    vec3 a = sector(c, 14.); r = U(r, vec2(length(a - vec3(.8 * h.x, .1 * s.y, 0)) - .035 * h.x, 9.));
    vec3 b = sector(q, 3.); return U(r, vec2(cap(b, vec3(.7 * h.x, 0, 0), vec3(.45 * h.x, .3 * s.y, 0), .02 * h.x, .03 * h.x), 6.));
  }
  if (v > 2.5 && v < 3.5) { // a wheel with a hub, seen from the side
    vec3 c = q - vec3(0, .5 * s.y, 0); c.yz *= rot(.35); float R = .42 * s.y, l = length(c.xy), an = atan(c.y, c.x);
    float ring = length(vec2(l - R, c.z)) - .085 * s.y, w = max(max(abs(cell(an, TAU / 36.)) * R - .025 * s.y, abs(l - R - .05 * s.y) - .1 * s.y), abs(abs(c.z) - .06 * s.y) - .016 * s.y);
    vec2 r = vec2(max(ring, -max(w, -ring - .012 * s.y)), w < .002 * s.y && ring > -.016 * s.y ? 6. : 70.);
    float a = cell(an, TAU / 6.); r = U(r, vec2(max(length(vec2(l * sin(a), c.z)) - .02 * s.y, l - R), 3.));
    r = U(r, vec2(cap(c, vec3(0, 0, -.32 * s.z), vec3(0, 0, .32 * s.z), .08 * s.y, .08 * s.y), 71.));
    r = U(r, vec2(cyl((c - vec3(0, 0, .4 * s.z)).xzy, .05 * s.y, .1 * s.z), 6.));
    return U(r, vec2(max(box(vec3(abs(c.x) - .2 * s.y, c.y, c.z - .42 * s.z), vec3(.13 * s.y, .045 * s.y, .004 * s.y), 0.), -1e3), 26.));
  }
  vec3 c = q - vec3(0, .5 * s.y, 0); float seg3 = c.x / s.x;
  float body = cap(c * vec3(1, 1, .9), vec3(-.3 * s.x, 0, 0), vec3(.36 * s.x, -.02 * s.y, 0), .26 * s.y, .13 * s.y);
  body = max(body, -max(abs(cell(c.x, .11 * s.x)) - .006 * s.x, -body - .02 * s.y));
  float win = max(max(abs(cell(c.x, .025 * s.x)) - .007 * s.x, abs(abs(c.y) - .06 * s.y) - .018 * s.y), abs(body) - .012 * s.y); win = max(win, abs(c.x) - .3 * s.x);
  if (v > 3.5) body = max(body, -(length(c - vec3(.05 * s.x, .18 * s.y, .12 * s.z)) - .17 * s.y - .05 * s.y * sin(9. * atan(c.y, c.x))));
  vec2 r = vec2(max(body, -win), win < .003 * s.y ? 6. : 70.);
  r = U(r, vec2(box(c - vec3(.12 * s.x, .24 * s.y, 0), vec3(.07 * s.x, .06 * s.y, .1 * s.z), .02 * s.y), 71.));
  r = U(r, vec2(cap(c, vec3(.12 * s.x, .28 * s.y, 0), vec3(.1 * s.x, .52 * s.y, 0), .008 * s.y, .005 * s.y), 6.));
  vec3 e = vec3(c.x + .4 * s.x, abs(c.y) - .2 * s.y, abs(c.z) - .22 * s.z);
  r = U(r, vec2(cone(e.yxz * vec3(1, 1, 1) + vec3(0, .1 * s.x, 0), .13 * s.y, .08 * s.y, .16 * s.x), 73.));
  r = U(r, vec2(length((e + vec3(.1 * s.x, 0, 0)) * vec3(1.6, 1, 1)) - .1 * s.y, v > 3.5 ? 6. : 4.));
  vec3 f = vec3(c.x + .18 * s.x, c.y, abs(c.z) - .1 * s.z); return U(r, vec2(max(max(abs(f.y) - .012 * s.y, f.z - .36 * s.z), max(abs(f.x + .35 * f.z) - .1 * s.x + .16 * f.z, -f.z)), 26.));`,
  },
  walker: {
    size: [12, 14, 9], tone: 'grey', forms: ['four', 'six'], flat: 0.78,
    glsl: `
  vec3 h = .5 * s; float n = v > .5 ? 3. : 2., w = .76 * s.x / n;
  vec2 r = vec2(box(q - vec3(0, .66 * s.y, 0), vec3(.42 * s.x, .11 * s.y, .34 * s.z), .03 * s.y), 70.);
  r = U(r, vec2(box(q - vec3(0, .76 * s.y, 0), vec3(.47 * s.x, .018 * s.y, .42 * s.z), .005), 6.));
  float x = clamp(floor((q.x + .38 * s.x) / w), 0., n - 1.); vec3 a = vec3(q.x + .38 * s.x - (x + .5) * w, q.y, abs(q.z)); float dir = x < .5 * (n - 1.) - .1 ? -1. : x > .5 * (n - 1.) + .1 ? 1. : 0., st = .04 * s.y * sin(x * 2. + sign(q.z) * 1.5);
  vec3 hip = vec3(0, .62 * s.y, .34 * s.z), knee = vec3(dir * .13 * s.x, .46 * s.y + st, .5 * s.z), foot = vec3(dir * .05 * s.x, .03 * s.y + max(st, 0.), .46 * s.z);
  float d = min(cap(a, hip, knee, .045 * s.y, .038 * s.y), cap(a, knee, foot, .034 * s.y, .026 * s.y));
  d = min(d, min(length(a - knee) - .055 * s.y, box(a - foot, vec3(.07 * s.x, .03 * s.y, .07 * s.z), .01 * s.y)));
  r = U(r, vec2(d * .9, 6.));
  r = U(r, vec2(box(q - vec3(.45 * s.x, .62 * s.y, 0), vec3(.07 * s.x, .07 * s.y, .14 * s.z), .03 * s.y), 71.));
  r = U(r, vec2(length(vec3(q.x - .52 * s.x, q.y - .63 * s.y, abs(q.z) - .06 * s.z)) - .025 * s.y, 4.));
  return U(r, vec2(cap(q, vec3(-.36 * s.x, .7 * s.y, .1 * s.z), vec3(-.4 * s.x, s.y, .1 * s.z), .03 * s.y, .025 * s.y), 6.));`,
  },

  // animals
  tortoise: {
    size: [40, 18, 26], tone: 'grey', back: [0, 0.3, 0.7, 0.36, 0.46],
    glsl: `
  vec3 b = q - vec3(0, .3 * s.y, 0), r0 = vec3(.36 * s.x, .7 * s.y, .46 * s.z);
  float shell = max(ell(b, r0), -b.y);
  // plates of the shell: a row along the back and two at the sides
  float u = b.x / r0.x, w = b.z / r0.z, row = abs(w) < .34 ? 0. : 1., gx = abs(cell(u + .22 * row, .44)), gy = abs(abs(w) - .34), g = min(gx * r0.x, gy * r0.z);
  shell += .018 * s.y * smoothstep(.02 * s.x, 0., g);
  vec2 r = vec2(shell * .85, 90.);
  r = U(r, vec2(max(ell(b - vec3(0, .01 * s.y, 0), vec3(.4 * s.x, .11 * s.y, .51 * s.z)) - .012 * s.y * sin(atan(b.z, b.x) * 22.), -.09 * s.y - b.y), 3.));
  vec3 a = vec3(abs(q.x + .01 * s.x), q.y, abs(q.z)); float st = q.x > 0. ? .02 : -.02;
  float d = smin(cap(a, vec3(.24 * s.x, .24 * s.y, .3 * s.z), vec3((.31 + st * sign(q.z)) * s.x, .06 * s.y, .4 * s.z), .12 * s.y, .1 * s.y), ell(a - vec3((.32 + st * sign(q.z)) * s.x, .05 * s.y, .41 * s.z), vec3(.075 * s.x, .06 * s.y, .1 * s.z)), .05 * s.y);
  vec3 n = q - vec3(.3 * s.x, .26 * s.y, 0);
  float neck = smin(cap(n, vec3(0), vec3(.13 * s.x, .12 * s.y, 0), .13 * s.y, .1 * s.y), ell(n - vec3(.17 * s.x, .16 * s.y, 0), vec3(.075 * s.x, .11 * s.y, .1 * s.z)), .05 * s.y);
  neck = max(neck, -box(n - vec3(.22 * s.x, .125 * s.y, 0), vec3(.05 * s.x, .006 * s.y, .2 * s.z), 0.));
  neck += .006 * s.y * sin(n.x / s.x * 150.) * smoothstep(.12 * s.x, .06 * s.x, n.x);
  d = min(d, neck);
  d = min(d, cap(q, vec3(-.36 * s.x, .2 * s.y, 0), vec3(-.46 * s.x, .1 * s.y, .02 * s.z), .06 * s.y, .015 * s.y));
  r = U(r, vec2(max(d, -q.y), 110.));
  return U(r, vec2(length(vec3(n.x - .2 * s.x, n.y - .19 * s.y, abs(n.z) - .075 * s.z)) - .022 * s.y, 6.));`,
  },
  beast: {
    size: [2.6, 2.2, 0.8], tone: 'grey', forms: ['horse', 'camel', 'elephant', 'ox', 'wolf', 'goat', 'deer', 'lizard'],
    glsl: `
  // belly height, girth, half length of the trunk; neck and head from the shoulder; head length; leg width
  vec3 B = v < .5 ? vec3(.62, .15, .27) : v < 1.5 ? vec3(.6, .16, .26) : v < 2.5 ? vec3(.62, .3, .25) : v < 3.5 ? vec3(.6, .22, .3) : v < 4.5 ? vec3(.6, .15, .27) : v < 5.5 ? vec3(.56, .18, .25) : v < 6.5 ? vec3(.56, .13, .24) : vec3(.4, .2, .22);
  vec4 N = v < .5 ? vec4(.14, .26, .13, -.09) : v < 1.5 ? vec4(.15, .3, .1, -.02) : v < 2.5 ? vec4(.1, .1, .05, -.1) : v < 3.5 ? vec4(.1, .06, .12, -.1) : v < 4.5 ? vec4(.12, .17, .13, -.03) : v < 5.5 ? vec4(.1, .22, .09, -.05) : v < 6.5 ? vec4(.1, .26, .1, -.04) : vec4(.13, .06, .14, -.02);
  float H = s.y, L = s.x, w = s.z / (.36 * s.x), t = v > 1.5 && v < 2.5 ? .085 : v > 6.5 ? .06 : .042;
  vec3 a = vec3(q.x, q.y, abs(q.z)); float z = .11 * s.z / .36;
  vec3 c = q - vec3(0, B.x * H, 0); c.z /= w;
  float d = smin(ell(c - vec3(-B.z * .55 * L, 0, 0), vec3(.17 * L, B.y * H, .15 * L)), ell(c - vec3(B.z * .5 * L, .01 * H, 0), vec3(.17 * L, (B.y + .015) * H, .14 * L)), .1 * L);
  d = smin(d, cap(c, vec3(-B.z * .6 * L, .01 * H, 0), vec3(B.z * .5 * L, 0, 0), B.y * .8 * H, B.y * .8 * H), .05 * L);
  if (v > .5 && v < 1.5) d = smin(d, ell(c - vec3(-.02 * L, .2 * H, 0), vec3(.09 * L, .15 * H, .07 * L)), .06 * L);
  vec3 sh = vec3(B.z * .85 * L, .03 * H, 0), ne = sh + vec3(N.x * L, N.y * H, 0), mu = ne + vec3(N.z * L, N.w * H, 0);
  float big = v > 1.5 && v < 2.5 ? 1.9 : v > 2.5 && v < 3.5 ? 1.35 : v > 6.5 ? 1.2 : 1.;
  d = smin(d, cap(c, sh, ne, .085 * L * big, .05 * L * big), .06 * L);
  d = smin(d, cap(c, ne, mu, .052 * L * big, .03 * L * big), .025 * L);
  for (int i = 0; i < 2; i++) {
    float x = (i == 0 ? -1. : 1.) * B.z * .78 * L, st = (i == 0 ? -1. : 1.) * sign(q.z) * .055 * L; vec3 hip = vec3(x, .58 * B.x * H + .1 * H, z), knee = vec3(x + (i == 0 ? -.02 : .02) * L + .4 * st, .5 * B.x * H, z), foot = vec3(x + st, .03 * H, z);
    float leg = smin(cap(a, hip, knee, 1.5 * t * L, t * .8 * L), cap(a, knee, foot, t * .72 * L, t * .5 * L), .02 * L);
    leg = min(leg, cone(a - vec3(foot.x, 0, z), t * .85 * L, t * .55 * L, .05 * H));
    d = smin(d, leg, .035 * L);
  }
  vec3 e = vec3(c.xy, abs(c.z)) - ne;
  if (v > 1.5 && v < 2.5) { // ears, trunk, tusks
    d = min(d, max(ell(e - vec3(-.03 * L, -.03 * H, .13 * L), vec3(.09 * L, .17 * H, .02 * L)), -1.));
    vec3 m = mu + vec3(.02 * L, -.02 * H, 0); d = smin(d, smin(cap(c, m, m + vec3(.05 * L, -.24 * H, 0), .042 * L, .03 * L), cap(c, m + vec3(.05 * L, -.24 * H, 0), m + vec3(.1 * L, -.4 * H, 0), .03 * L, .018 * L), .03 * L), .03 * L);
    vec2 r = vec2(d * .85 * min(1., w), 90.); return U(r, vec2(cap(vec3(c.xy, abs(c.z)), mu + vec3(0, -.03 * H, .05 * L), mu + vec3(.13 * L, -.09 * H, .06 * L), .014 * L, .006 * L), 1.));
  }
  float tail = v > 6.5 ? cap(c, vec3(-B.z * L, -.02 * H, 0), vec3(-.5 * L, -.24 * H, .04 * L), .08 * L, .012 * L) : v > 3.5 && v < 4.5 ? cap(c, vec3(-.3 * L, .06 * H, 0), vec3(-.44 * L, -.12 * H, 0), .024 * L, .036 * L) : v > 4.5 && v < 6.5 ? cap(c, vec3(-.33 * L, .1 * H, 0), vec3(-.37 * L, .06 * H, 0), .02 * L, .012 * L) : smin(cap(c, vec3(-.33 * L, .08 * H, 0), vec3(-.42 * L, -.02 * H, 0), .018 * L, .022 * L), cap(c, vec3(-.42 * L, -.02 * H, 0), vec3(-.44 * L, -.27 * H, 0), v < .5 ? .034 * L : .01 * L, .016 * L), .02 * L);
  d = min(d, tail);
  if (v < 6.5) d = min(d, cap(e, vec3(-.01 * L, .03 * H, .028 * L), v > 2.5 && v < 3.5 ? vec3(-.02 * L, .03 * H, .1 * L) : vec3(-.02 * L, .1 * H, .034 * L), .017 * L, .006 * L));
  if (v < .5) d = min(d, max(ell(c - mix(sh, ne, .55) + vec3(.035 * L, -.03 * H, 0), vec3(.05 * L, .2 * H, .016 * L)), -1.));
  vec2 r = vec2(d * .85 * min(1., w), v > 6.5 ? 110. : 50.);
  if (v > 2.5 && v < 3.5) r = U(r, vec2(smin(cap(e, vec3(0, .05 * H, .03 * L), vec3(.02 * L, .07 * H, .12 * L), .018 * L, .014 * L), cap(e, vec3(.02 * L, .07 * H, .12 * L), vec3(.06 * L, .17 * H, .13 * L), .014 * L, .004 * L), .01 * L), 1.));
  if (v > 4.5 && v < 5.5) r = U(r, vec2(smin(cap(e, vec3(0, .05 * H, .02 * L), vec3(-.05 * L, .19 * H, .04 * L), .016 * L, .012 * L), cap(e, vec3(-.05 * L, .19 * H, .04 * L), vec3(-.13 * L, .17 * H, .06 * L), .012 * L, .004 * L), .01 * L), 1.));
  if (v > 5.5 && v < 6.5) { vec3 k1 = vec3(-.02 * L, .16 * H, .07 * L), k2 = vec3(.0, .32 * H, .1 * L); r = U(r, vec2(min(min(cap(e, vec3(0, .04 * H, .02 * L), k1, .01 * L, .008 * L), cap(e, k1, k2, .008 * L, .004 * L)), min(cap(e, k1, k1 + vec3(.07 * L, .08 * H, .01 * L), .008 * L, .004 * L), cap(e, mix(k1, k2, .5), mix(k1, k2, .5) + vec3(-.05 * L, .07 * H, .03 * L), .007 * L, .003 * L))), 1.)); }
  return U(r, vec2(length(e - vec3(.035 * L, .012 * H, .036 * L * big)) - .011 * L, 6.));`,
  },
  fish: {
    size: [3, 1, 0.7], tone: 'grey', forms: ['fish', 'whale', 'ray', 'eel'], sink: 0,
    glsl: `
  vec3 h = .5 * s, c = q - vec3(0, .5 * s.y, 0); float x = c.x / h.x;
  if (v > 1.5 && v < 2.5) {
    float w = h.z * max(1. - abs(x * 1.25 - .15), 0.), y = .16 * s.y * sin(abs(c.z) / h.z * 3. - .6);
    float d = max(abs(c.y - y) - .24 * s.y * max(1. - abs(c.z) / (w + .001), 0.) - .015 * s.y, abs(c.z) - w) * .5;
    return U(vec2(min(d, cap(c, vec3(-.6 * h.x, 0, 0), vec3(-1.2 * h.x, .1 * s.y, 0), .035 * s.y, .01 * s.y)), 0.), vec2(length(vec3(c.x - .6 * h.x, c.y - .26 * s.y, abs(c.z) - .12 * h.z)) - .05 * s.y, 6.));
  }
  if (v > 2.5) { float z = .3 * s.z * sin(c.x / s.x * 11.), y = .22 * s.y * sin(c.x / s.x * 7. + 1.), rr = .16 * s.y * smoothstep(-1.02, -.3, x) * smoothstep(1.1, .9, x) + .01 * s.y; float d = max(length(c.yz - vec2(y, z)) - rr, abs(c.x) - h.x) * .6; return U(vec2(d, 110.), vec2(length(vec3(c.x - .93 * h.x, c.y - y - .08 * s.y, abs(c.z - z) - .1 * s.y)) - .035 * s.y, 6.)); }
  bool big = v > .5; float fat = big ? .42 : .4;
  float body = smin(ell(c - vec3(.3 * h.x, 0, 0), vec3(.68 * h.x, fat * s.y, .8 * h.z)), cap(c, vec3(-.1 * h.x, .02 * s.y, 0), vec3(-.82 * h.x, .1 * s.y, 0), .22 * s.y, .05 * s.y), .22 * s.y);
  vec3 t = c - vec3(-.84 * h.x, .1 * s.y, 0);
  float tail = big ? max(abs(t.y - .08 * s.y * abs(t.z) / h.z) - .022 * s.y, max(abs(t.x + .5 * abs(t.z)) - .13 * h.x + .1 * abs(t.z), abs(t.z) - .95 * h.z)) : max(abs(t.z) - .02 * s.y, max(abs(t.x + .5 * abs(t.y)) - .12 * h.x + .08 * abs(t.y), abs(t.y) - .42 * s.y));
  float mouth = big ? box(c - vec3(.75 * h.x, -.1 * s.y + .1 * (c.x - .5 * h.x), 0), vec3(.35 * h.x, .012 * s.y, h.z * 2.), 0.) : box(c - vec3(.95 * h.x, -.06 * s.y, 0), vec3(.12 * h.x, .012 * s.y, h.z), 0.);
  body = max(body, -mouth);
  vec3 a = vec3(c.xy, abs(c.z)); a.yz *= rot(big ? .45 : .7);
  float fin = max(ell(a - vec3(.24 * h.x, -.12 * s.y, .92 * h.z), vec3(.13 * h.x, .035 * s.y, .5 * h.z)), -1.);
  float dors = big ? ell(c - vec3(-.42 * h.x, .3 * s.y, 0), vec3(.1 * h.x, .1 * s.y, .02 * s.y)) : max(abs(c.z) - .015 * s.y, ell(c - vec3(.12 * h.x, .3 * s.y, 0), vec3(.38 * h.x, .28 * s.y, 1.)));
  vec2 r = vec2(smin(body, tail * .7, .04 * s.y) * .8, big ? (c.y < -.12 * s.y && x > 0. ? 141. : 0.) : 110.);
  r = U(r, vec2(min(fin, dors) * .7, big ? 0. : 8.));
  return U(r, vec2(length(vec3(c.x - .72 * h.x, c.y - .06 * s.y, abs(c.z) - .56 * h.z)) - (big ? .025 : .055) * s.y, 6.));`,
  },
  bird: {
    sizes: [[0.9, 0.9, 0.4], [1.4, 0.7, 2.2], [0.5, 0.7, 0.5]], size: [1.2, 0.8, 1.6], tone: 'dark', forms: ['standing', 'flying', 'owl'],
    glsl: `
  vec3 a = vec3(q.xy, abs(q.z));
  if (v > .5 && v < 1.5) {
    vec3 c = q - vec3(0, .5 * s.y, 0), b = vec3(c.xy, abs(c.z)); float w = b.z / (.5 * s.z), y = .75 * s.y * sin(w * 1.9) , ch = .2 * s.x * (1. - .8 * w);
    float d = smin(ell(c, vec3(.36 * s.x, .15 * s.y, .1 * s.x)), length(c - vec3(.36 * s.x, .06 * s.y, 0)) - .1 * s.y, .08 * s.y);
    float wing = max(abs(c.y - y) - .02 * s.y, max(abs(c.x + .34 * s.x * w * w - .02 * s.x) - ch - .02 * s.x * sin(b.z / s.z * 60.) * step(c.x, 0.), b.z - .5 * s.z)) * .6;
    float tail = max(abs(c.y) - .02 * s.y, max(abs(c.z) - .05 * s.x + .3 * (c.x + .3 * s.x), abs(c.x + .42 * s.x) - .1 * s.x)) * .8;
    return U(vec2(min(min(d, wing), tail), 0.), vec2(cap(c, vec3(.42 * s.x, .05 * s.y, 0), vec3(.52 * s.x, .02 * s.y, 0), .03 * s.y, .008 * s.y), 1.));
  }
  bool owl = v > 1.5; vec3 c = q - vec3(0, .5 * s.y, 0); float u = owl ? s.y : s.x;
  if (!owl) c.xy *= rot(.5);
  float d = owl ? smin(ell(c, vec3(.24 * u, .36 * s.y, .22 * u)), ell(c - vec3(.02 * u, .34 * s.y, 0), vec3(.2 * u, .17 * s.y, .22 * u)), .08 * u) : smin(ell(c, vec3(.3 * u, .22 * s.y, .13 * u)), min(ell(q - vec3(.24 * u, .84 * s.y, 0), vec3(.09 * u, .12 * s.y, .08 * u)), cap(q, vec3(.12 * u, .56 * s.y, 0), vec3(.23 * u, .8 * s.y, 0), .08 * u, .055 * u)), .06 * u);
  if (!owl) d = min(d, cap(c, vec3(-.25 * u, 0, 0), vec3(-.5 * u, -.02 * s.y, 0), .06 * u, .03 * u));
  vec2 r = vec2(d, 50.); vec3 k1 = owl ? vec3(.2 * u, .8 * s.y, 0) : vec3(.31 * u, .84 * s.y, 0);
  r = U(r, vec2(cap(q, k1, k1 + (owl ? vec3(.05 * u, -.06 * s.y, 0) : vec3(.15 * u, -.03 * s.y, 0)), .03 * u, .008 * u), 1.));
  r = U(r, vec2(cap(a, vec3(0, 0, .06 * u), vec3(0, .36 * s.y, .05 * u), .012 * u, .014 * u), 6.));
  return U(r, vec2(length(a - (owl ? vec3(.17 * u, .88 * s.y, .09 * u) : vec3(.27 * u, .88 * s.y, .065 * u))) - (owl ? .045 : .018) * u, owl ? 1. : 6.));`,
  },
  serpent: {
    size: [12, 5, 4], tone: 'grey', forms: ['snake', 'dragon', 'worm'], sizes: [[12, 5, 4], [14, 6, 12], [14, 5, 4]],
    glsl: `
  vec3 h = .5 * s; float x = q.x / s.x + .5, th = .1 * s.y * (v > 1.5 ? 1.9 : 1.);
  float rise = v > 1.5 ? .5 * s.y * smoothstep(.55, 1., x) : .78 * s.y * smoothstep(.66, .92, x), rad = th * smoothstep(-.05, .35, x) * (1. - .3 * smoothstep(.7, .95, x)) + .01 * s.y;
  float hump = v > 1.5 ? 0. : .32 * s.y * max(sin(x * 12.6 - 1.2), 0.) * smoothstep(.75, .6, x);
  vec3 c = vec3(q.x, q.y - rad - rise - hump, q.z - .3 * s.z * sin(x * 9.) * smoothstep(1., .7, x));
  float d = max(length(c.yz) - rad, abs(q.x) - h.x) * .42;
  vec3 e = q - vec3(h.x, rise + th + (v > 1.5 ? .5 * s.y * 0. : .78 * s.y - rise), 0); e = q - vec3(.5 * s.x, (v > 1.5 ? .5 : .78) * s.y + th, 0);
  if (v > 1.5) { vec3 m = e.yxz; float l = length(e.yz), an = atan(e.y, e.z); vec2 r = vec2(max(min(d, max(length(e) - 1.25 * th, 0.)), -max(l - .8 * th, -e.x)), 140.); vec3 to = vec3(e.x, l, 0); float ta = cell(an, TAU / 11.); return U(r, vec2(cap(vec3(e.x, l * cos(ta), l * sin(ta)), vec3(.1 * th, .98 * th, 0), vec3(.35 * th, .55 * th, 0), .1 * th, .02 * th), 1.)); }
  float head2 = smin(ell(e - vec3(-.1 * th, .1 * th, 0), vec3(1.5 * th, th, 1.05 * th)), ell(e - vec3(1.5 * th, -.12 * th, 0), vec3(1.2 * th, .6 * th, .65 * th)), .5 * th);
  head2 = max(head2, -box(e - vec3(1.8 * th, -.28 * th, 0), vec3(1.4 * th, .06 * th, 2. * th), 0.));
  vec2 r = vec2(smin(d, head2, .2 * th), 110.); vec3 b = vec3(e.xy, abs(e.z));
  r = U(r, vec2(length(b - vec3(.65 * th, .55 * th, .62 * th)) - .2 * th, v > .5 ? 9. : 6.));
  if (v > .5) {
    r = U(r, vec2(cap(b, vec3(-.6 * th, .7 * th, .5 * th), vec3(-2.6 * th, 1.7 * th, .9 * th), .24 * th, .04 * th), 1.));
    float sp = cell(q.x, .5 * th * 2.); r = U(r, vec2(max(max(abs(c.z) - .06 * th, abs(sp) - .4 * th + .5 * max(c.y - rad, 0.)), max(c.y - rad - .75 * th, abs(q.x) - .46 * s.x)) * .4, 6.));
    vec3 w = vec3(q.x - .06 * s.x, q.y - 1.6 * th, abs(q.z)); float sl = clamp(w.z / (.5 * s.z), 0., 1.), y = .8 * s.y * sin(sl * 1.5), le = .3 * s.x * (1. - .9 * sl) * (.75 + .25 * abs(sin(sl * 9.)));
    r = U(r, vec2(max(abs(w.y - y) - .02 * th - .06 * th * smoothstep(.9, 1., abs(cos(sl * 7.))), max(max(w.x - .02 * s.x + .26 * s.x * sl * sl, -w.x - .26 * s.x * sl * sl - le), w.z - .5 * s.z)) * .5, 8.));
  }
  return r;`,
  },
  spider: {
    size: [4, 2, 4], tone: 'dark', forms: ['spider', 'crab', 'beetle'],
    glsl: `
  vec3 a = vec3(q.xy, abs(q.z)); float u = .5 * s.x, y = .5 * s.y; vec2 r;
  if (v < .5) r = vec2(smin(ell(q - vec3(-.3 * u, 1.15 * y, 0), vec3(.42 * u, .55 * y, .36 * u)), ell(q - vec3(.22 * u, y, 0), vec3(.24 * u, .34 * y, .22 * u)), .08 * u), 50.);
  else if (v < 1.5) r = vec2(max(ell(q - vec3(0, .85 * y, 0), vec3(.42 * u, .5 * y, .6 * u)) + .02 * u * sin(a.z / u * 9.), -1.), 90.);
  else { float d = ell(q - vec3(-.12 * u, .55 * y, 0), vec3(.68 * u, 1.3 * y, .52 * u)); d = max(d, .3 * y - q.y) + .02 * u * smoothstep(.02 * u, 0., abs(q.z)); r = U(vec2(d, 140.), vec2(ell(q - vec3(.62 * u, .6 * y, 0), vec3(.22 * u, .45 * y, .28 * u)), 6.)); }
  float n = v > 1.5 ? 3. : 4.;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= n) break;
    float f = (float(i) + .5) / n * 2. - 1., g = f * 1.25; vec3 o = vec3(f * .3 * u, .75 * y, .3 * u), kn = v > 1.5 ? vec3(g * .5 * u, .8 * y, .72 * u) : vec3(g * .55 * u, 1.75 * y, .62 * u), ft = vec3(g * .85 * u, 0, u);
    r = U(r, vec2(min(cap(a, o, kn, .05 * u, .04 * u), cap(a, kn, ft, .04 * u, .012 * u)), 6.));
  }
  if (v > .5 && v < 1.5) { vec3 e = vec3(.62 * u, 1.05 * y, .62 * u); r = U(r, vec2(min(cap(a, vec3(.3 * u, .8 * y, .45 * u), e, .06 * u, .07 * u), max(ell(a - e - vec3(.2 * u, .06 * y, -.06 * u), vec3(.27 * u, .3 * y, .15 * u)), -box(a - e - vec3(.4 * u, .1 * y, -.06 * u), vec3(.22 * u, .045 * y, .3 * u), 0.))), 3.)); r = U(r, vec2(cap(a, vec3(.36 * u, 1.1 * y, .14 * u), vec3(.44 * u, 1.5 * y, .16 * u), .025 * u, .04 * u), 6.)); }
  if (v < .5) r = U(r, vec2(length(a - vec3(.4 * u, 1.14 * y, .08 * u)) - .04 * u, 9.));
  if (v > 1.5) r = U(r, vec2(cap(a, vec3(.76 * u, .7 * y, .1 * u), vec3(1.05 * u, 1.3 * y, .3 * u), .02 * u, .012 * u), 6.));
  return r;`,
  },
  snail: {
    size: [6, 4, 2.4], tone: 'light', back: [-0.08, 0.42, 0.56, 0.24, 0.4],
    glsl: `
  vec3 c = q - vec3(-.08 * s.x, .54 * s.y, 0); float R = .46 * s.y, l = length(c.xy), a = atan(c.y, c.x);
  float turn = log(max(l / R, .03)) / log(2.1) - a / TAU, g = abs(fract(turn) - .5) * 2.;
  float shell = ell(c, vec3(R, R, .42 * s.z)) + .05 * R * smoothstep(.7, 1., g);
  float d = smin(cap(q, vec3(-.46 * s.x, .04 * s.y, 0), vec3(.3 * s.x, .08 * s.y, 0), .04 * s.y, .13 * s.y), cap(q, vec3(.3 * s.x, .1 * s.y, 0), vec3(.42 * s.x, .42 * s.y, 0), .12 * s.y, .09 * s.y), .1 * s.y);
  d = max(d, -q.y); vec3 b = vec3(q.xy, abs(q.z));
  d = min(d, cap(b, vec3(.42 * s.x, .46 * s.y, .03 * s.z), vec3(.47 * s.x, .74 * s.y, .1 * s.z), .02 * s.y, .016 * s.y));
  return U(U(vec2(shell * .85, 0.), vec2(d, 3.)), vec2(length(b - vec3(.47 * s.x, .75 * s.y, .1 * s.z)) - .03 * s.y, 6.));`,
  },
  jelly: {
    size: [3, 5, 3], tone: 'light', many: () => 9,
    glsl: `
  float R = .5 * s.x; vec3 c = q - vec3(0, .7 * s.y, 0); float an = atan(q.x, q.z), l = length(q.xz);
  float d = max(max(ell(c, vec3(R, .3 * s.y, R)), -.03 * s.y - c.y - .02 * s.y * sin(an * 9.)), -ell(c + vec3(0, .08 * s.y, 0), vec3(.9 * R, .3 * s.y, .9 * R)));
  vec2 r = vec2(d * .85, 0.);
  vec3 a = sector(q, k.z); float id = sectorId(q, k.z), len = .7 * s.y * (.75 + .25 * h1(id + k.x)), y = .7 * s.y - q.y;
  a.x -= .74 * R + .1 * R * sin(y / s.y * 9. + id); a.z -= .06 * R * sin(y / s.y * 13. + id * 2.);
  r = U(r, vec2(max(length(a.xz) - .035 * R * (1.2 - y / s.y), max(-y, y - len)) * .7, 6.));
  vec3 b = sector(q, 4.); b.x -= .16 * R + .06 * R * sin(y / s.y * 12.);
  return U(r, vec2(max(length(b.xz) - .1 * R * (1. - y / s.y), max(-y, y - .5 * s.y)) * .7, 9.));`,
  },

  // growing and lying things
  tree: {
    size: [6, 9, 6], tone: 'dark', forms: ['leaf', 'conifer', 'palm', 'dead', 'mushroom', 'giant'], sizes: [...Array(5).fill([6, 9, 6]), [70, 70, 40]],
    top: (form, u, w) => { // on the nearest terrace of leaves
      if (form !== 5) return [u * 0.8, w * 0.8, 0.95];
      const [x, y, z, r] = [...TERRACES].sort((a, b) => Math.hypot(a[0] - u, a[2] - w) - Math.hypot(b[0] - u, b[2] - w))[0], l = Math.max(1, Math.hypot(u - x, w - z) / (0.7 * r));
      return [x + (u - x) / l, z + (w - z) / l, y];
    },
    glsl: `
  float R = .5 * s.x;
  if (v > 4.5) { // carries a town on terraces
    float an = atan(q.x, q.z), y = q.y / s.y, rt = s.x * (.055 + .012 * sin(an * 5. + 5. * y) + .11 * pow(max(1. - y / .3, 0.), 2.) * (.75 + .25 * sin(an * 6.)) - .025 * y), c = 1e3;
    float d = max(length(q.xz) - rt, max(-q.y, q.y - .9 * s.y)) * .6;
    const vec4 T[${TERRACES.length}] = vec4[${TERRACES.length}](${TERRACES.map((t) => `vec4(${t.map((n) => n.toFixed(3)).join(',')})`).join(', ')});
    for (int i = 0; i < ${TERRACES.length}; i++) {
      vec3 o = T[i].xyz * s; float r = T[i].w * s.x;
      d = smin(d, cap(q, vec3(0, o.y - .2 * s.y, 0), o - vec3(0, .05 * s.y, 0), .03 * s.x, .012 * s.x), .02 * s.x);
      vec3 e = q - o; float w = .012 * s.x * (sin(e.x * 44. / s.x + k.x) * sin(e.z * 40. / s.x) + sin(e.x * 90. / s.x + e.y * 60. / s.x));
      c = min(c, max(ell(e, vec3(r, .1 * s.y, .8 * r)) + w, e.y));
    }
    return U(vec2(d, 38.), vec2(c * .6, 80.));
  }
  if (v > .5 && v < 1.5) {
    float y = q.y - .14 * s.y, H = .86 * s.y, f = fract(y / H * 4.6), l = length(q.xz), an = atan(q.x, q.z);
    float d = max((l - R * (1. - y / H) * (.72 + .45 * (1. - f)) - .04 * R * sin(an * 9. + k.x * 9.)) * .55, max(-y, y - H));
    return U(vec2(d, 80.), vec2(cap(q, vec3(0), vec3(0, .3 * s.y, 0), .06 * R, .05 * R), 6.));
  }
  if (v > 1.5 && v < 2.5) {
    vec3 t = q; t.x -= .16 * s.y * pow(clamp(q.y / s.y, 0., 1.), 2.); vec2 r = vec2(max(length(t.xz) - .035 * s.y * (1.3 - .5 * q.y / s.y) - .004 * s.y * sin(q.y / s.y * 90.), max(-q.y, q.y - .86 * s.y)) * .8, 143.);
    vec3 c = q - vec3(.13 * s.y, .86 * s.y, 0), a = sector(c, 8.); float x = a.x / R, y = .16 * s.y * sin(clamp(x, 0., 1.2) * 3.4) - .1 * s.y * x;
    return U(r, vec2(max(abs(a.y - y + .5 * abs(a.z)) - .012 * s.y, max(abs(a.z) - .13 * R * sin(clamp(x, .03, 1.) * 3.1) - .015 * R * sin(x * 60.), x * R - R)) * .5, 6.));
  }
  if (v > 3.5) {
    float an = atan(q.x, q.z); vec3 c = q - vec3(0, .62 * s.y, 0);
    float cap2 = max(ell(c, vec3(R, .38 * s.y, R)), -c.y - .02 * s.y); cap2 = max(cap2, -ell(c + vec3(0, .12 * s.y, 0), vec3(.92 * R, .22 * s.y, .92 * R)));
    vec2 r = vec2(cap2, 0.); vec3 g = vec3(cell(an, .7) * R * .7, cell(c.y - .06 * s.y, .16 * s.y), length(q.xz) - R * sqrt(max(1. - pow(c.y / (.38 * s.y), 2.), 0.)));
    r = U(r, vec2(max(length(g * vec3(1, 1, 1.6)) - .035 * s.y, abs(c.y - .18 * s.y) - .15 * s.y) * .6, 1.));
    return U(r, vec2(max(length(q.xz) - .2 * R * (1.3 - .5 * q.y / s.y), max(-q.y, q.y - .8 * s.y)), 31.));
  }
  float d = 1e3, bare = v > 2.5 ? 1. : 0.;
  d = smin(cap(q, vec3(0), vec3(.03 * s.y, .45 * s.y, 0), .055 * s.y, .032 * s.y), cone(q, .1 * s.y, .03 * s.y, .12 * s.y), .04 * s.y);
  for (int i = 0; i < 6; i++) {
    float f = float(i), a = f * 2.4 + k.x * 6., y = (.34 + .07 * f) * s.y; vec3 o = vec3(.025 * s.y, y, 0), e = o + vec3(cos(a) * R * (.85 - .07 * f), (.2 + .03 * f) * s.y, sin(a) * R * (.85 - .07 * f)), m = mix(o, e, .55) + vec3(0, -.03 * s.y, 0);
    d = smin(d, min(cap(q, o, m, .024 * s.y, .016 * s.y), cap(q, m, e, .016 * s.y, .005 * s.y)), .012 * s.y);
    if (bare > .5) d = min(d, cap(q, m, m + vec3(cos(a + 1.) * .3 * R, .16 * s.y, sin(a + 1.) * .3 * R), .01 * s.y, .003 * s.y));
  }
  vec2 r = vec2(d, 36.);
  if (bare > .5) return r;
  float c = 1e3;
  for (int i = 0; i < 7; i++) { float f = float(i), a = f * 2.4 + k.x * 6., o = i == 6 ? 0. : .5 * R, y = i == 6 ? .8 : .56 + .05 * mod(f, 3.); c = smin(c, ell(q - vec3(o * cos(a), y * s.y, o * sin(a)), vec3(.5 * R, .19 * s.y, .5 * R)), .05 * s.y); }
  c += .025 * s.y * (sin(q.x * 26. / s.y + k.x) * sin(q.y * 31. / s.y) * sin(q.z * 27. / s.y));
  return U(r, vec2(c * .7, 80.));`,
  },
  plant: {
    size: [1, 1, 1], tone: 'dark', forms: ['bush', 'reed', 'kelp', 'coral', 'fern', 'flower', 'vine'],
    glsl: `
  float R = .5 * s.x, an = atan(q.x, q.z);
  if (v < .5) { float c = 1e3; for (int i = 0; i < 5; i++) { float f = float(i), a = f * 1.9 + k.x * 6., o = i == 4 ? 0. : .5 * R; c = smin(c, ell(q - vec3(o * cos(a), (i == 4 ? .55 : .35) * s.y, o * sin(a)), vec3(.52 * R, .4 * s.y, .52 * R)), .1 * s.y); } return vec2(max(c + .05 * s.y * sin(q.x * 21. / s.y + k.x) * sin(q.y * 23. / s.y) * sin(q.z * 22. / s.y), -q.y) * .7, 80.); }
  float d = 1e3; vec2 r = vec2(1e3, 0.);
  if (v > 2.5 && v < 3.5) {
    for (int i = 0; i < 7; i++) { float f = float(i), a = f * 2.4 + k.x * 6.; vec3 o = vec3(cos(a), 0, sin(a)) * .1 * R, m = vec3(.35 * R * cos(a), .42 * s.y, .35 * R * sin(a)), e = vec3(.8 * R * cos(a), (.72 + .28 * h1(f + k.x)) * s.y, .8 * R * sin(a)), e2 = m + vec3(.3 * R * cos(a + 1.4), .4 * s.y, .3 * R * sin(a + 1.4)); d = smin(d, min(cap(q, o, m, .075 * s.y, .055 * s.y), min(cap(q, m, e, .055 * s.y, .045 * s.y), cap(q, m, e2, .05 * s.y, .04 * s.y))), .04 * s.y); }
    return vec2(d + .008 * s.y * sin(q.y / s.y * 70.) * sin(an * 12.), 0.);
  }
  float n = v < 1.5 ? 11. : v < 2.5 ? 5. : v < 4.5 ? 8. : 6.;
  for (int i = 0; i < 11; i++) {
    float f = float(i); if (f >= n) break;
    float a = f * 2.4 + k.x * 6., o = R * sqrt(h1(f + k.x)) * .8, H = s.y * (.6 + .4 * h1(f + 5. + k.x)), y = clamp(q.y / H, 0., 1.);
    if (v > 5.5) { vec3 b = q - vec3((f / n - .42) * s.x, 0, 0); b.x += .1 * s.x * sin(q.y / s.y * 9. + f); b.z += .06 * s.x * sin(q.y / s.y * 7. + 2. * f); r = U(r, vec2(max(length(b.xz) - .012 * s.y, abs(q.y - .5 * H - (s.y - H)) - .5 * H) * .6, 6.)); vec3 l = vec3(b.x, cell(q.y, .13 * s.y), b.z); r = U(r, vec2(max(ell(l - vec3(.05 * s.y * sin(f + floor(q.y / (.13 * s.y) + .5) * 2.), 0, .02 * s.y), vec3(.05 * s.y, .035 * s.y, .02 * s.y)), abs(q.y - .5 * H - (s.y - H)) - .5 * H) * .7, 0.)); continue; }
    vec3 b = q - vec3(o * cos(a), 0, o * sin(a));
    if (v > 3.5 && v < 4.5) { b = q; b.xz *= rot(a); float x = b.x / R, yy = H * sin(clamp(x, 0., 1.) * 2.3); r = U(r, vec2(max(abs(b.y - yy) - .02 * s.y, max(abs(b.z) - .15 * R * sin(clamp(x * 1.1, .02, 1.) * 3.) * (.6 + .4 * abs(sin(x * 28.))), max(-b.x, b.x - R))) * .45, 0.)); continue; }
    if (v > 1.5 && v < 2.5) { b.x += .12 * R * sin(q.y / s.y * 11. + f); r = U(r, vec2(max(max(abs(b.z) - .02 * R, abs(b.x) - .13 * R * (1.1 - y) * (.75 + .25 * sin(q.y / s.y * 45.))), max(-q.y, q.y - H)) * .55, 0.)); continue; }
    b.xz -= .3 * R * y * y * vec2(cos(a), sin(a)); r = U(r, vec2(max(length(b.xz) - .016 * s.y * (1.3 - y), max(-q.y, q.y - H)) * .8, 6.));
    if (v < 1.5) r = U(r, vec2(ell(b - vec3(0, .9 * H, 0), vec3(.028 * s.y, .1 * s.y, .028 * s.y)), 3.));
    else { vec3 c = b - vec3(0, H, 0); float p5 = atan(c.x, c.z); r = U(r, vec2(ell(c, vec3((.1 + .03 * sin(p5 * 5.)) * s.y, .035 * s.y, (.1 + .03 * sin(p5 * 5.)) * s.y)) * .7, 9.)); }
  }
  return r;`,
  },
  rock: {
    size: [3, 2, 2.4], tone: 'grey', forms: ['boulder', 'spire', 'slab', 'heap', 'pillar'], flat: 0.8,
    glsl: `
  vec3 h = .5 * s; float n = .5 * vn(q.xz * 2.6 / s.x + k.x * 9.) + .5 * vn(q.xy * 3. / s.y + k.x * 5.);
  if (v > .5 && v < 1.5) { float y = q.y / s.y, w = (1. - y) * (.8 + .35 * n); vec2 g = abs(vec2(q.x + .12 * s.x * y, q.z)); return vec2(max((max(g.x / h.x + .35 * g.y / h.z, g.y / h.z + .3 * g.x / h.x) - w) * min(h.x, h.z) * .55, -q.y), 90.); }
  if (v > 1.5 && v < 2.5) return vec2(max(box(onFoot(q, s.y), h, .06 * s.y) + .1 * s.y * n - .03 * s.y, -q.y) * .75, 90.);
  if (v > 2.5 && v < 3.5) { float d = 1e3; for (int i = 0; i < 7; i++) { float f = float(i), a = f * 2.4 + k.x * 6., o = i == 6 ? 0. : .62; vec3 b = q - vec3(o * h.x * cos(a), (i == 6 ? .55 : .24) * s.y, o * h.z * sin(a)); b.xz *= rot(a); b.xy *= rot(.4 * sin(a)); d = min(d, box(b, vec3(.32 * h.x, .3 * s.y, .34 * h.z) * (.75 + .5 * h1(f + k.x)), .08 * s.y)); } return vec2(max(d + .05 * s.y * n, -q.y) * .8, 90.); }
  if (v > 3.5) return vec2(max(max(length(q.xz / h.xz) - .62 - .3 * n - .12 * cos(q.y / s.y * 7.), 0. - 1e3) * min(h.x, h.z) * .6, max(-q.y, q.y - s.y)), 90.);
  vec3 b = q - vec3(0, .42 * s.y, 0); float d = ell(b, vec3(h.x, .58 * s.y, h.z)); d = smax(d, dot(b, normalize(vec3(.6, .5, .7))) - .36 * s.x * .8, .05 * s.y); d = smax(d, dot(b, normalize(vec3(-.7, .6, .3))) - .34 * s.x, .05 * s.y);
  return vec2(max(d + .1 * s.y * n - .04 * s.y, -q.y) * .75, 90.);`,
  },
  mountain: {
    size: [60, 40, 40], tone: 'grey', forms: ['peak', 'volcano', 'mesa', 'glacier'], hill: true, flat: 0.96,
    glsl: `
  float l = length(q.xz / (.5 * s.xz)), an = atan(q.z / s.z, q.x / s.x), ridge = .16 * abs(sin(an * 3.5 + k.x * 6. + 1.5 * l)) + .09 * vn(q.xz * 9. / s.x + k.x * 9.) + .05 * vn(q.xz * 26. / s.x);
  float y = v > 1.5 && v < 2.5 ? smoothstep(1., .55, l + ridge) * (.9 + .04 * vn(q.xz * 8. / s.x)) : v > 2.5 ? smoothstep(1.05, .1, l + .4 * ridge) : pow(max(1. - l, 0.), 1.15) * (1.12 - .9 * ridge * smoothstep(0., .3, l));
  if (v > .5 && v < 1.5) y = min(y, .8 - .5 * smoothstep(.24, .1, l) + .1 * ridge);
  float d = (q.y - (y * 1.03 - .03) * s.y) * .5 * min(1., min(s.x, s.z) / s.y); // its rim lies below the ground
  vec2 r = vec2(max(d, -q.y - .02 * s.y), v > 2.5 ? 91. : v < .5 && q.y > (.62 + .4 * ridge) * s.y ? 1. : 90.);
  if (v > .5 && v < 1.5) { vec3 c = q - vec3(0, .8 * s.y, 0); r = U(r, vec2(max(length(c.xz) - .085 * s.x, abs(c.y + .16 * s.y) - .04 * s.y), 4.)); }
  return r;`,
  },
  island: {
    size: [30, 20, 22], tone: 'grey', plateau: 0.62,
    glsl: `
  vec3 h = .5 * s; float top = .62 * s.y, l = length(q.xz / h.xz), an = atan(q.z / h.z, q.x / h.x), n = vn(q.xz * 7. / s.x + k.x * 9.), y = (top - q.y) / top;
  float w = (1. - .12 * sin(an * 3. + k.x * 9.) * .7 - .1 * n) * (y > 0. ? pow(max(1. - y, 0.), .55) * (1. - .16 * abs(sin(an * 6. + y * 3.))) + .02 : 1.);
  float d = max((l - w) * min(h.x, h.z) * .5, q.y - top - .02 * s.y * n);
  return vec2(max(d, -q.y), q.y > top - .025 * s.y ? 81. : 90.);`,
  },
  crystal: {
    size: [3, 4, 3], tone: 'light', forms: ['cluster', 'single', 'ice'], many: () => 7,
    glsl: `
  float R = .5 * s.x, d = 1e3, n = v > .5 && v < 1.5 ? 1. : 7.;
  for (int i = 0; i < 7; i++) {
    float f = float(i); if (f >= n) break;
    float a = f * 2.4 + k.x * 6., o = i == 0 ? 0. : .5 * R, H = s.y * (i == 0 ? 1. : .4 + .35 * h1(f + k.x)), w = (n < 2. ? .55 : .3) * R * (.7 + .4 * h1(f + 3. + k.x));
    vec3 b = q - vec3(o * cos(a), 0, o * sin(a)); if (i > 0) { b.xz *= rot(a); b.xy *= rot(.32); }
    b.xz *= rot(f + .4); float c = v > 1.5 ? max(abs(b.x), abs(b.z)) : max(abs(b.x) * .866 + abs(b.z) * .5, abs(b.z));
    d = min(d, max(max(c - w * (.8 + .2 * b.y / H), c * .86 + (b.y - H) * .42), -b.y - .1 * s.y) * .9);
  }
  return vec2(max(d, -q.y), 0.);`,
  },
  cloud: {
    size: [12, 4, 5], tone: 'light', forms: ['cloud', 'smoke'],
    glsl: `
  float d = 1e3;
  if (v > .5) { for (int i = 0; i < 6; i++) { float f = float(i); d = smin(d, length((q - vec3(.35 * s.x * sin(f * 1.1 + k.x * 6.) * f / 6., (.06 + .16 * f) * s.y, .1 * s.x * cos(f * 2.))) / vec3(1, .8, 1)) - s.x * (.09 + .055 * f), .07 * s.x); } }
  else for (int i = 0; i < 6; i++) { float f = float(i), x = (f - 2.5) * .15 * s.x; d = smin(d, ell(q - vec3(x, (.32 + .16 * sin(f * 1.7 + k.x * 6.)) * s.y, .1 * s.z * sin(f * 2.2)), vec3(.17 * s.x, (.3 + .16 * h1(f + k.x)) * s.y, .34 * s.z)), .08 * s.x); }
  return vec2((d + .012 * s.x * sin(q.x * 30. / s.x) * sin(q.y * 34. / s.x) * sin(q.z * 28. / s.x)) * .7, 0.);`,
  },
  planet: {
    size: [30, 30, 30], tone: 'grey', forms: ['moon', 'ringed', 'banded'],
    glsl: `
  vec3 c = q - vec3(0, .5 * s.y, 0); float R = (v > .5 && v < 1.5 ? .3 : .5) * s.x, d = length(c) - R;
  if (v < .5) for (int i = 0; i < 6; i++) { float f = float(i) + k.x * 9.; vec3 o = normalize(vec3(h1(f) - .5, h1(f + 3.) - .5, .35 + .4 * h1(f + 6.))) * R; d = max(d, -(length(c - o) - R * (.1 + .12 * h1(f + 9.))) * .9); }
  vec2 r = vec2(d, v > 1.5 ? 140. : v > .5 ? 140. : 90.);
  if (v > .5 && v < 1.5) { vec3 e = c; e.xy *= rot(.35); e.yz *= rot(.3); float l = length(e.xz); r = U(r, vec2(max(abs(e.y) - .008 * R, max(abs(l - 1.42 * R) - .25 * R, .015 * R - abs(l - 1.45 * R))) * .9, 1.)); }
  return r;`,
  },
  ball: { size: [1, 1, 1], tone: 'grey', glsl: 'return vec2(ell(q - vec3(0, .5 * s.y, 0), .5 * s), 0.);' },
  box: { size: [1, 1, 1], tone: 'grey', flat: 1, glsl: 'return vec2(block(q, s, .02 * min(s.x, min(s.y, s.z))), 0.);' },
  cylinder: { size: [1, 1, 1], tone: 'grey', flat: 1, glsl: 'float z = s.x / s.z; q.z *= z; return vec2(cyl(onFoot(q, s.y), .5 * s.x, .5 * s.y) / max(z, 1.), 0.);' },
  cone: { size: [1, 1, 1], tone: 'grey', glsl: 'float z = s.x / s.z; q.z *= z; return vec2(cone(q, .5 * s.x, .02 * s.x, s.y) / max(z, 1.), 0.);' },
  ring: { size: [2, 0.3, 2], tone: 'grey', glsl: 'float z = s.x / s.z; q.z *= z; return vec2(tor(q - vec3(0, .5 * s.y, 0), .5 * s.x - .5 * s.y, .5 * s.y) / max(z, 1.), 0.);' },
  wheel: { size: [2, 2, 0.3], tone: 'dark', forms: ['spokes', 'cog'], glsl: `
  vec3 c = q - vec3(0, .5 * s.y, 0); float R = .5 * s.y;
  if (v < .5) return vec2(wheel(c, R, .5 * s.z, 8.), 30.);
  float l = length(c.xy), a = cell(atan(c.y, c.x), TAU / 14.);
  return vec2(max(max(min(l - .86 * R, max(l - R, abs(l * sin(a)) - .1 * R)), max(-(l - .18 * R), -max(abs(l - .52 * R) - .2 * R, .09 * R - abs(l * sin(cell(atan(c.y, c.x), TAU / 5.)))))), abs(c.z) - .5 * s.z) * .9, 0.);` },
  // From its place to another one. Here s is the way there and k.z the thickness.
  pipe: {
    size: [4, 0.3, 0.3], tone: 'grey', forms: ['pipe', 'rope', 'root', 'chain', 'beam'], way: true,
    glsl: `
  float L = length(s), h = clamp(dot(q, s) / (L * L), 0., 1.), w = .5 * k.z; vec3 c = q - s * h;
  if (v > .5 && v < 1.5) { c.y += .09 * L * 4. * h * (1. - h); return vec2((length(c) - w) * .8, 6.); }
  if (v > 1.5 && v < 2.5) { vec3 o = w * 2. * sin(3.1416 * h) * vec3(sin(h * 8. + k.x * 9.), .8 * sin(h * 11. + k.x * 5.), sin(h * 7.)); c += o - s * dot(o, s) / (L * L); return vec2((length(c) - w * (1.1 - .85 * h)) * .5, 30.); }
  if (v > 2.5 && v < 3.5) {
    vec3 z = s / L, x = normalize(cross(vec3(.1, 1, .2), z)), y = cross(z, x); vec2 o = vec2(dot(c, x), dot(c, y)); float g = cell(h * L, 3.6 * w), f = cell(h * L + 1.8 * w, 3.6 * w);
    return vec2((min(length(vec2(length(vec2(max(abs(g) - .55 * w, 0.), o.x)) - .6 * w, o.y)), length(vec2(length(vec2(max(abs(f) - .55 * w, 0.), o.y)) - .6 * w, o.x))) - .2 * w) * .7, 6.);
  }
  if (v > 3.5) { vec3 z = s / L, x = normalize(cross(vec3(0, 1, .01), z)), y = cross(z, x); vec2 o = abs(vec2(dot(c, x), dot(c, y))) - w; return vec2(max(max(o.x, o.y), length(c - z * dot(c, z)) * 0. + abs(dot(q, z) - .5 * L) - .5 * L), 30.); }
  float ring = abs(cell(h * L, 7. * w)); return vec2(length(c) - w - .28 * w * smoothstep(.36 * w, .3 * w, ring), 0.);`,
  },
};

export const KINDS = Object.keys(KIT);
