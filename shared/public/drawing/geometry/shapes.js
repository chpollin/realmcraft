// Simple bodies as signed distance functions, and one person made of them whose build, clothes,
// face and pose are numbers. All scenes draw their people with it.
//
// Materials: 1 light cloth, 2 skin and bone, 3 things, 4 flame, 5 ground, 6 dark cloth, 7 hair, 8 cloth between

const BODIES = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 R;
uniform vec3 CAM, TGT;
uniform float FOV;
layout(location = 0) out vec4 SURFACE;
layout(location = 1) out vec4 SHAPE;
layout(location = 2) out vec4 DEPTH;
float INK = 0.; // darkness of a drawn line at the point that is lit
float PX = .001; // width of one pixel at that point

float h1(float n) { return fract(sin(n) * 43758.5453); }
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = .5, s = 0.;
  for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= .5; }
  return s;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cap(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(r1, r2, h);
}
float ell(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float cyl(vec3 p, float r, float h) { vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float cone(vec3 p, float r1, float r2, float h) { // y from 0 to h
  float d = (length(p.xz) - mix(r1, r2, clamp(p.y / h, 0., 1.))) * .85;
  return max(d, max(-p.y, p.y - h));
}
float tor(vec3 p, float r1, float r) { return length(vec2(length(p.xz) - r1, p.y)) - r; }
vec2 U(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }

// A drawn line of half width w at distance d. It never gets thinner than a pencil can draw, only paler.
float ln(float d, float w) { float v = max(w, .6 * PX); return smoothstep(v + .7 * PX, v - .5 * PX, abs(d)) * clamp(w / PX * 1.1 + .25, 0., 1.); }

float skull(vec3 p) { // front +z, about .1 wide
  float d = ell(p - vec3(0, .02, -.015), vec3(.082, .088, .1));
  d = smin(d, box(p - vec3(0, -.055, .035), vec3(.04, .036, .042), .02), .03);
  d = smin(d, cap(p, vec3(-.062, -.02, .045), vec3(.062, -.02, .045), .018, .018), .02);
  vec3 q = vec3(abs(p.x), p.yz);
  d = smax(d, -ell(q - vec3(.034, .004, .085), vec3(.023, .022, .045)), .012);
  d = smax(d, -ell(p - vec3(0, -.033, .09), vec3(.011, .019, .03)), .008);
  d = max(d, -box(p - vec3(0, -.071, .08), vec3(.034, .0025, .02), .001));
  return max(d, -box(vec3(mod(p.x + .006, .012) - .006, p.y + .071, p.z - .082), vec3(.0012, .013, .02), .0005));
}

// Things people hold or that stand about.
vec2 candle(vec3 p, float h) { // foot at the origin
  float wax = cyl(p - vec3(0, h, 0), .021, h) - .003 - .002 * sin(p.y * 50. + atan(p.x, p.z) * 2.);
  vec2 d = U(vec2(wax, 2.), vec2(cyl(p - vec3(0, 2. * h + .012, 0), .0016, .014), 6.));
  return U(d, vec2(ell(p - vec3(0, 2. * h + .055, 0), vec3(.011, .036, .011)), 4.));
}
float keys(vec3 p) { // the ring hangs from the origin
  vec3 k = p + vec3(0, .06, 0);
  float d = length(vec2(length(k.xy) - .058, k.z)) - .0042;
  for (int i = 0; i < 4; i++) {
    vec3 q = k - vec3(0, -.055, .004 * float(i));
    q.xy *= rot((float(i) - 1.5) * .42);
    float l = .11 + .014 * float(i);
    d = min(d, cap(q, vec3(0), vec3(0, -l, 0), .005, .005));
    d = min(d, box(q + vec3(-.014, l - .012, 0), vec3(.014, .011, .003), .001));
    d = min(d, length(vec2(length(q.xy - vec2(0, .004)) - .012, q.z)) - .0036);
  }
  return d;
}
float bowl(vec3 p, float r) { return max(abs(length(p * vec3(1, 1.15, 1)) - r) - .005, p.y); }
float spade(vec3 p) { // the handle runs up from the blade at the origin
  float d = cap(p, vec3(0, .12, 0), vec3(0, 1.12, 0), .015, .015);
  d = min(d, cap(p, vec3(-.06, 1.13, 0), vec3(.06, 1.13, 0), .014, .014));
  vec3 b = p - vec3(0, 0, .012 * cos(p.x * 14.));
  float blade = max(box(b, vec3(.095, .15, .006), .004), length(b.xy - vec2(0, .05)) - .2);
  return min(d, blade);
}
float axe(vec3 p) { // the handle runs up from the origin, the edge looks to +x
  float d = cap(p, vec3(0), vec3(.01, .62, 0), .014, .012);
  vec3 b = p - vec3(.075, .56, 0);
  float blade = box(b, vec3(.085, .05 + .035 * smoothstep(-.06, .08, b.x), .013 * smoothstep(.1, -.06, b.x) + .002), .002);
  return min(d, blade * .8);
}
float funnel(vec3 p) { // mouth up, tip at the origin
  float d = abs(cone(p - vec3(0, .1, 0), .016, .1, .16)) - .004;
  d = max(d, p.y - .255);
  return min(d, max(abs(length(p.xz) - .014) - .003, abs(p.y - .05) - .055)) * .8;
}
float rope(vec3 p) { // a coil on a table
  float d = 1e3;
  for (int i = 0; i < 4; i++) {
    vec3 k = p - vec3(.006 * float(i), .015 + .024 * float(i), .004);
    d = min(d, tor(k, .125 - .012 * float(i), .0135) + .002 * sin(atan(k.x, k.z) * 70. + float(i)));
  }
  return d * .8;
}
float sack(vec3 p, float s) {
  p.x += .03 * sin(p.y * 5. + s * 3.);
  float d = ell(p - vec3(0, .27, 0), vec3(.235, .3, .19));
  d = smin(d, box(p - vec3(0, .13, 0), vec3(.19, .12, .14), .07), .08);
  d = smin(d, cone(p - vec3(0, .52, 0), .075, .035, .07), .05);
  d = smin(d, cone(p - vec3(0, .585, 0), .03, .085, .09), .02);
  d += .007 * sin(atan(p.x, p.z) * 9. + s * 2. + p.y * 4.) * smoothstep(.1, .5, p.y);
  return min(d, tor(p - vec3(0, .585, 0), .038, .009)) * .8;
}
float halberd(vec3 p) { // stands on the origin
  float d = cap(p, vec3(0), vec3(0, 2.2, 0), .014, .012);
  vec3 b = p - vec3(0, 2.2, 0);
  d = min(d, max(box(b - vec3(0, .1, 0), vec3(.018, .18, .006), .003), abs(b.x) + b.y * .12 - .035));
  return min(d, max(box(b - vec3(.07, -.04, 0), vec3(.075, .07, .008), .003), .075 - length(b.xy - vec2(.17, .06))));
}
float gravestone(vec3 p, float kind) {
  if (kind < .5) return min(box(p - vec3(0, .45, 0), vec3(.05, .55, .04), .008), box(p - vec3(0, .68, 0), vec3(.26, .05, .04), .008));
  return smax(box(p - vec3(0, .35, 0), vec3(.24, .42, .06), .01), length(p.xy - vec2(0, .42)) - .38, .02);
}
// Blocks of a wall: depth of the joints, for walls facing z.
float joints(vec2 q, vec2 size) {
  vec2 b = vec2(q.x + step(.5, fract(q.y / (2. * size.y))) * .5 * size.x, q.y);
  b = (.5 - abs(fract(b / size) - .5)) * size;
  return min(b.x, b.y);
}
`;

const PERSON = (count) => `
const int NP = ${count};
uniform vec4 PEOPLE[${count * 12}];
vec4 P(int i, int k) { return PEOPLE[i * 12 + k]; }

vec3 inPerson(int i, vec3 p) { // feet at the origin, facing +z, 1.7 high
  vec3 q = p - P(i, 0).xyz;
  q.xz *= rot(P(i, 0).w);
  q.yz *= rot(P(i, 2).x);
  return q / P(i, 1).x;
}
float sunk(int i) { float pose = P(i, 2).z; return pose < .5 ? 0. : pose < 1.5 ? .4 : .44; }
vec3 upright(int i, vec3 q) { q.y += sunk(i); q.z -= P(i, 2).y * max(q.y - .9, 0.); return q; }
vec3 inHead(int i, vec3 q) { // eyes at the origin
  vec3 e = upright(i, q) - vec3(0, 1.57, .045), pivot = vec3(0, -.1, -.035);
  e -= pivot;
  e.xz *= rot(P(i, 3).y);
  e.yz *= rot(-P(i, 3).x);
  e.xy *= rot(P(i, 3).z);
  return e + pivot;
}

float head(vec3 p, vec4 f, float full) { // f: jaw, gaunt, nose, age
  vec3 q = vec3(abs(p.x), p.yz);
  float d = ell(p - vec3(0, .034, -.012), vec3(.077, .1, .097));
  d = smin(d, ell(p - vec3(0, -.046, .02), vec3(.05 * f.x, .064, .064)), .045);
  d = smin(d, ell(p - vec3(0, -.094, .056), vec3(.02 * f.x + .003, .015, .017)), .03);
  d = smin(d, ell(q - vec3(.044, -.018, .058), vec3(.02, .015, .019)), .03);
  if (full > 0.) d = smin(d, ell(q - vec3(.037, -.044, .052), vec3(.025, .027, .024) * full), .03);
  d = smax(d, -ell(q - vec3(.058, -.056, .078), vec3(.02, .034, .024) * (.25 + f.y)), .03);
  d = smax(d, -ell(q - vec3(.031, .008, .1), vec3(.024, .015, .024)), .018);
  d = smin(d, length(q - vec3(.031, .002, .0695)) - .0145, .005);
  d = smin(d, cap(q, vec3(.012, .027, .086), vec3(.05, .025, .07), .007, .005), .014);
  d = smin(d, cap(p, vec3(0, .02, .084), vec3(0, -.025, .104 + .013 * f.z), .0075, .0105), .012);
  d = smin(d, ell(q - vec3(.0115, -.03, .094), vec3(.0075, .007, .01)), .006);
  d = smin(d, ell(p - vec3(0, -.051, .08), vec3(.022, .006, .012)), .008);
  d = smin(d, ell(p - vec3(0, -.065, .079), vec3(.018, .0065, .011)), .008);
  return smin(d, ell(q - vec3(.08, -.006, -.012), vec3(.009, .026, .016)), .008);
}

// The lines of a face, drawn as seen from the front.
float faceLines(vec3 p, vec4 f, vec4 g, float curve, float stubble, float brows) { // g: brow, gaze x, gaze y, lids
  float side = p.x < 0. ? -1. : 1., x = abs(p.x), y = p.y, a = 0.;
  float u = (x - .031) / .0155, lid = max(1. - u * u, 0.), near = step(abs(u), 1.12);
  float ye = y - .002 - .0012 * u;
  if (g.w < .15) {
    a = max(a, near * ln(ye + .003 * lid, .0013) * .9);
    for (int i = 0; i < 5; i++) { float v = (float(i) - 2.) * .4; a = max(a, .5 * ln(seg(vec2(u * .0155, ye), vec2(v * .0155, -.003 * (1. - v * v)), vec2(v * .019, -.0062 * (1. - .4 * v * v))), .0004)); }
  } else {
    float up = .0074 * g.w * lid * (1. - .18 * u), low = -.0036 * sqrt(g.w) * lid;
    float inside = smoothstep(-.4 * PX, .4 * PX, up - ye) * smoothstep(-.4 * PX, .4 * PX, ye - low);
    vec2 iris = vec2(p.x - side * .031 - g.y * .006, ye - .0012 - g.z * .003);
    float r = length(iris);
    a = max(a, inside * (.62 * smoothstep(.0061 + .5 * PX, .0061 - .5 * PX, r) + .3 * ln(r - .0057, .0006)));
    a = max(a, inside * smoothstep(.0031 + .5 * PX, .0031 - .5 * PX, r));
    a *= 1. - .95 * smoothstep(.0014 + .4 * PX, .0014 - .4 * PX, length(iris - vec2(-.0018, .0021)));
    a = max(a, near * ln(ye - up, .0010 + .0007 * smoothstep(-1., 1., u)));
    a = max(a, near * .6 * ln(ye - low, .0005) * smoothstep(-1., .3, u));
    a = max(a, .5 * ln(ye - up - .0042 - .001 * f.w, .0006) * smoothstep(1.25, .9, abs(u)));
  }
  a = max(a, (.12 + .4 * f.w) * ln(ye + .0085 + .0035 * lid * f.w, .0006) * smoothstep(1., .5, abs(u)));
  float v = (x - .032) / .0195, line = .0205 + .0036 * (1. - v * v) - g.x * .0052 * v;
  float hairs = .55 + .45 * vn(vec2(x * 1500. + y * 700., y * 260.));
  a = max(a, brows * hairs * ln(y - line, .0024 - .0009 * v) * smoothstep(1.08, .85, abs(v)));
  // nose and mouth
  if (p.z > .08) a = max(a, .85 * smoothstep(1.25, .75, length((vec2(x, y) - vec2(.0082, -.0352)) / vec2(.0042, .0019))));
  a = max(a, .5 * ln(length(vec2(x, y) - vec2(.0125, -.0295)) - .0078, .0006) * step(.0125, x));
  float m = x / .0235, ym = -.0580 + curve * .006 * m * m + .0011 * cos(m * 6.) * step(m, 1.);
  a = max(a, .95 * ln(y - ym, .0011 * (1.15 - .55 * m)) * smoothstep(1.1, .96, m));
  a = max(a, .4 * ln(y + .0745, .0011) * smoothstep(.013, .006, x));
  // what years and hunger have drawn
  float cheek = min(seg(vec2(x, y), vec2(.0155, -.027), vec2(.0265, -.043)), seg(vec2(x, y), vec2(.0265, -.043), vec2(.0305, -.064)));
  a = max(a, (.08 + .55 * f.w) * ln(cheek, .0007));
  for (int i = 0; i < 3; i++) a = max(a, .5 * f.w * ln(y - .049 - .0105 * float(i) - .0022 * sin(p.x * 95. + float(i) * 2.) - .006 * (1. - x * 25.) * max(g.x, 0.), .0006) * smoothstep(.042, .024, x));
  a = max(a, (.45 * max(-g.x, 0.) + .35 * f.w) * ln(seg(vec2(x, y), vec2(.0052, .019), vec2(.0068, .034)), .0007));
  for (int i = 0; i < 3; i++) { float o = (float(i) - 1.) * .0055; a = max(a, .5 * f.w * ln(seg(vec2(x, y), vec2(.0495, .003 + .4 * o), vec2(.0605, .003 + 1.6 * o)), .0005)); }
  if (stubble > 0.) a = max(a, stubble * step(.62, vn(vec2(x * 900., y * 420.))) * smoothstep(-.026, -.045, y + .35 * max(.02 - x, 0.)) * smoothstep(-.115, -.095, y));
  return a * smoothstep(.018, .042, p.z);
}

float beard(vec3 p, float kind) { // the whole part is the cut, the rest the length: 0 full, 1 moustache and chin
  float b = fract(kind);
  vec3 q = vec3(abs(p.x), p.yz);
  float d = ell(p - vec3(0, -.1 - .035 * b, .058), vec3(kind > 1. ? .022 : .046, .07 * b + .012, kind > 1. ? .022 : .034));
  if (kind < 1.) d = smin(d, cap(q, vec3(.03, -.075, .062), vec3(.069, -.02, .016), .016, .009), .02);
  d = min(d, cap(q, vec3(.003, -.045, .1), vec3(.034, kind > 1. ? -.05 : -.058, .078), .0075, .0035));
  d = max(d, -ell(p - vec3(0, -.0592, .1), vec3(.018, .0048, .03)));
  return (d + .0018 * sin(q.x * 330. + sin(p.y * 50.) * 2.)) * .7;
}

float hair(vec3 p, float kind) { // 1 short, 2 to the shoulders, 3 knot, 4 cropped, 5 wild, 6 only at the sides
  vec3 q = vec3(abs(p.x), p.yz);
  float an = atan(p.x, p.z);
  if (kind > 5.5) return max(ell(p - vec3(0, -.0, -.03), vec3(.088, .062, .088)), max(p.z - .015, p.y - .045)) + .002 * sin(an * 60.);
  float d = ell(p - vec3(0, .046, -.02), vec3(kind > 3.5 && kind < 4.5 ? .081 : .087, .1, .104));
  float line = kind > 4.5 ? .012 * sin(p.x * 130.) : .004 * sin(p.x * 90.) + .003 * sin(p.x * 210. + 1.);
  if (kind < 1.5) line += .2 * p.x + .012;
  if (kind > 2.5 && kind < 3.5) line += .016 - .1 * q.x;
  if (kind > 3.5 && kind < 4.5) line += .012 + .016 * smoothstep(.016, .05, q.x);
  d = max(d, -ell(p - vec3(.006, -.03 + line, .1), vec3(.083, .1, .092)));
  if (kind < 1.5) { // fuller on one side of the parting
    float side = p.x + .034 + .2 * p.z;
    d -= .013 * smoothstep(-.004, .02, side) * smoothstep(.02, .08, p.y) + .006 * vn(vec2(an * 5., p.y * 34.)) - .004;
    d += .006 * smoothstep(.006, .0, abs(side)) * step(.07, p.y);
  }
  if (kind > 1.5 && kind < 2.5) {
    d = smin(d, max(ell(p - vec3(0, -.075, -.03), vec3(.108, .135, .075)), p.z - .022), .02);
    d = max(d, -ell(p - vec3(0, -.05, .1), vec3(.078, .14, .1)));
  }
  if (kind > 2.5 && kind < 3.5) d = smin(d, length((p - vec3(0, .163, -.045)) * vec3(1, 1.15, 1)) - .042 + .003 * sin(p.y * 160. + an * 4.), .012);
  if (kind > 4.5) d += .012 * sin(p.y * 60. + an * 3.) * sin(an * 9.);
  return (d + .0022 * sin(an * 70. + p.y * 30.)) * .8;
}

float hat(vec3 p, float kind) { // 1 broad hat, 2 cap, 3 hood, 4 headscarf, 5 kerchief tied behind, 6 skullcap
  float an = atan(p.x, p.z);
  if (kind < 1.5) {
    vec3 q = p - vec3(0, .082, -.012);
    q.yz *= rot(-.09);
    float r = length(q.xz), brim = .225;
    float d = max(r - brim - .012 * sin(an * 3. + 1.), abs(q.y + .045 * r * r / (brim * brim) + .012 * sin(an * 2. + .6) * r / brim) - .006);
    return smin(d, cone(q, .094, .074, .095) - .008, .03) * .75;
  }
  if (kind < 2.5) {
    float d = ell(p - vec3(0, .062, -.018), vec3(.089, .092, .104));
    d = max(d, .038 + .10 * p.z - p.y);
    d = smin(d, ell(p - vec3(.028, .15, -.045), vec3(.05, .032, .055)), .05);
    return min(d, tor((p - vec3(0, .044, -.014)) * vec3(1.15, 1, 1) - vec3(0, .1 * p.z, 0), .098, .012) + .0015 * sin(an * 60.)) * .8;
  }
  if (kind < 3.5) {
    float d = ell(p - vec3(0, .03, -.035), vec3(.122, .15, .135));
    d = smin(d, ell(p - vec3(0, -.205, -.03), vec3(.2, .11, .15)), .09);
    d = smax(d, -ell(p - vec3(0, -.015, .145), vec3(.085, .12, .115)), .012);
    d = smax(d, -ell(p - vec3(0, .01, -.02), vec3(.096, .122, .115)), .01);
    return (d + .0016 * sin(p.y * 34. + p.x * 22.)) * .85;
  }
  if (kind < 5.5) {
    bool behind = kind > 4.5;
    float d = ell(p - vec3(0, .042, -.018), vec3(.09, .107, .109));
    d = max(d, -ell(p - vec3(0, behind ? -.05 : -.036, .1), vec3(behind ? .11 : .074, .112, .096)));
    if (behind) {
      d = max(d, -.012 - .35 * p.z - p.y + .012);
      d = smin(d, ell(p - vec3(.05, -.03, -.105), vec3(.03, .02, .022)), .015);
      d = min(d, cap(p, vec3(.05, -.03, -.11), vec3(.1, -.13, -.1), .014, .022));
    } else {
      d = smin(d, max(ell(p - vec3(0, -.075, .0), vec3(.084, .06, .078)), p.z - .035 + .5 * p.y + .04), .02);
      d = smin(d, ell(vec3(abs(p.x), p.yz) - vec3(.074, -.012, -.014), vec3(.021, .042, .034)), .02);
      d = min(d, length((p - vec3(.0, -.128, .05)) * vec3(.7, 1., 1.)) - .015);
      d = min(d, cap(p, vec3(0, -.128, .05), vec3(-.034, -.2, .085), .01, .017));
      d = min(d, cap(p, vec3(0, -.128, .05), vec3(.028, -.19, .09), .01, .016));
    }
    return (d + .0014 * sin(p.y * 60. + p.x * 40. + p.z * 30.)) * .8;
  }
  float d = ell(p - vec3(0, .056, -.028), vec3(.085, .09, .1));
  return max(d, .065 + .35 * p.z - p.y) * .9;
}

float openHand(vec3 p) { // fingers along +z, palm down, thumb at +x
  float d = box(p, vec3(.032, .013, .042), .012);
  for (int i = 0; i < 4; i++) {
    float x = (float(i) - 1.5) * .0165;
    d = smin(d, cap(p, vec3(x, 0, .036), vec3(x * 1.2, -.012, .092 - abs(x) * .5), .0085, .0068), .005);
  }
  return smin(d, cap(p, vec3(.03, 0, 0), vec3(.056, -.008, .045), .0105, .008), .01);
}
float fist(vec3 p) { // closed around an axis along y
  float d = ell(p - vec3(0, 0, .012), vec3(.03, .042, .034));
  for (int i = 0; i < 4; i++) {
    float y = .029 - .0185 * float(i);
    d = smin(d, cap(p, vec3(-.03, y, .03), vec3(-.004, y - .001, .05), .0105, .0105), .004);
    d = smin(d, cap(p, vec3(-.004, y - .001, .05), vec3(.022, y, .036), .0105, .0095), .004);
  }
  return smin(d, cap(p, vec3(.03, .02, .015), vec3(.004, .045, .046), .0115, .0095), .006);
}
float handAt(vec3 p, vec3 from, vec3 to, float kind, float side) {
  vec3 z = normalize(to - from), x = normalize(cross(vec3(0, 1, 0), z)), y = cross(z, x), v = p - to;
  v = vec3(dot(v, x), dot(v, y), dot(v, z));
  v.x *= side;
  float wrist = cap(p, mix(from, to, .72), to, .027, .024);
  return smin(wrist, kind > 1.5 ? fist(v) : openHand(v - vec3(0, 0, .03)), .015);
}

float folds(vec3 p, float n, float s) { float a = atan(p.x, p.z); return sin(a * n + s + p.y * 1.3) + .5 * sin(a * n * 2.3 + s * 2. + p.y * 2.); }

// Bodies: 0 cloak or gown to the ground, 1 coat and breeches, 2 bodice and skirt, 3 working suit
float dress(int i, vec3 q, float w, float kind, float s) {
  float pose = P(i, 2).z;
  vec3 t = upright(i, q), m = vec3(abs(q.x), q.yz);
  float d;
  if (kind < .5) {
    float y = clamp(t.y / 1.45, 0., 1.);
    if (pose < .5) d = cone(t, .36 * w, .13 * w, 1.44) * .9 + folds(t, 7., s) * (.022 * (1. - y) + .004);
    else d = max(cone(t - vec3(0, .7, 0), .235 * w, .13 * w, .74) * .9 + folds(t, 7., s) * .008, -t.y + .7);
    d = smin(d, ell(t - vec3(0, 1.3, 0), vec3(.235 * w, .125, .145)), .09);
  } else if (kind < 1.5) {
    d = cone(vec3(t.x, t.y - .66, t.z * 1.3), .235 * w, .165 * w, .6) + folds(t, 6., s) * .007 * smoothstep(1.1, .7, t.y);
    d = smin(d, ell(t - vec3(0, 1.22, 0), vec3(.2 * w, .19, .135)), .07);
  } else if (kind < 2.5) {
    d = smin(cap(t, vec3(0, 1.0, 0), vec3(0, 1.26, 0), .135 * w, .15 * w), ell(t - vec3(0, 1.31, 0), vec3(.195 * w, .085, .12)), .06);
    if (pose < .5) d = smin(d, cone(t, .37 * w, .15 * w, 1.0) * .9 + folds(t, 8., s) * .02 * (1. - t.y), .03);
  } else {
    d = smin(cap(t, vec3(0, .98, 0), vec3(0, 1.28, 0), .15 * w, .165 * w), cap(t, vec3(-.14, 1.34, 0), vec3(.14, 1.34, 0), .08, .08), .09) + .004 * sin(t.y * 46. + t.x * 9.);
  }
  bool gown = kind < .5 || (kind > 1.5 && kind < 2.5);
  if (pose < .5) {
    if (!gown) {
      float l = smin(cap(m, vec3(.09, .82, 0), vec3(.105, .47, .025), .1, .072), cap(m, vec3(.105, .47, .025), vec3(.11, .1, -.01), .066, .046), .03);
      d = smin(d, min(l, ell(m - vec3(.115, .045, .05), vec3(.05, .05, .125))), .03);
    }
  } else if (pose < 1.5) { // sitting, knees at about .52
    if (gown) {
      float l = smin(ell(q - vec3(0, .5, .2), vec3(.25 * w, .13, .33)), cone(q - vec3(0, 0, .36), .29 * w, .21 * w, .52) + folds(q - vec3(0, 0, .36), 6., s) * .016, .1);
      d = smin(d, l, .08);
    } else {
      float l = smin(cap(m, vec3(.1, .52, 0), vec3(.13, .53, .42), .1, .076), cap(m, vec3(.13, .53, .42), vec3(.13, .1, .4), .068, .046), .03);
      d = smin(d, min(l, ell(m - vec3(.13, .045, .46), vec3(.05, .05, .125))), .05);
    }
  } else { // kneeling
    float l = smin(ell(q - vec3(0, .3, .1), vec3(.27 * w, .3, .3)), ell(q - vec3(0, .1, -.22), vec3(.25 * w, .12, .3)), .15) + folds(q, 6., s) * .012;
    d = smin(d, l, .1);
  }
  return d;
}

vec2 onePerson(int i, vec3 p) {
  float size = P(i, 1).x;
  vec3 q = inPerson(i, p);
  float around = length(q - vec3(0, .92 - .4 * sunk(i), .05));
  if (around > 1.4) return vec2((around - 1.2) * size, 1.);
  float w = P(i, 1).y, kind = P(i, 1).z, s = P(i, 1).w, cloth = P(i, 2).w;
  vec3 t = upright(i, q), e = inHead(i, q);
  float gown = dress(i, q, w, kind, s);
  vec2 d = vec2(gown, cloth);

  // arms
  vec4 el = P(i, 4), hl = P(i, 5), er = P(i, 6), hr = P(i, 7);
  float lean = P(i, 2).y, drop = sunk(i), hands = hr.w, sleeve = P(i, 10).w;
  for (int k = 0; k < 2; k++) {
    float side = k == 0 ? -1. : 1., mode = k == 0 ? mod(hands, 10.) : floor(hands / 10.);
    if (mode < .5) continue;
    vec3 a = vec3(side * .185 * w, 1.3 - drop, .43 * lean), b = k == 0 ? el.xyz : er.xyz, c = k == 0 ? hl.xyz : hr.xyz;
    float arm = smin(cap(q, a, b, .074, .058), cap(q, b, mix(b, c, .84), .058, kind > 2.5 ? .044 : .05), .03);
    arm += .0035 * sin(dot(q, normalize(b - a)) * 70. + 3. * vn(q.xy * 14.));
    if (sleeve == cloth) d.x = smin(d.x, arm, .025); else d = U(d, vec2(arm, sleeve));
    if (kind > 2.5) d = U(d, vec2(tor((q - mix(b, c, .84)).xzy, .036, .013), 6.));
    if (mode < 3.) d = U(d, vec2(handAt(q, b, c, mode, side), 2.));
  }

  // neck and what is worn around it
  float neck = P(i, 11).x, scarf = P(i, 11).y;
  d = U(d, vec2(cap(t, vec3(0, 1.3, -.012), vec3(0, 1.5, .012), .058, .05), 2.));
  if (neck > .5 && neck < 1.5) { // flat linen collar
    float x = abs(t.x), wide = kind < .5 ? .098 : .15, flap = max(max(x - wide, 1.275 + .25 * abs(x - .08) - t.y), t.z > 0. ? .004 + .22 * max(1.41 - t.y, 0.) - x : -1.);
    d = U(d, vec2(smax(gown - .013, flap, .006), scarf));
  } else if (neck > 1.5 && neck < 2.5) { // scarf
    float c = tor((t - vec3(0, 1.43, .012)) * vec3(1.05, .8, 1.02), .068, .036) + .005 * sin(atan(t.x, t.z) * 9. + t.y * 60.);
    d = U(d, vec2(c * .8, scarf));
  } else if (neck > 2.5 && neck < 3.5) { // ring of a suit
    d = U(d, vec2(tor(t - vec3(0, 1.415, .01), .095, .024), scarf));
  } else if (neck > 3.5) { // shawl over the shoulders
    float c = ell(t - vec3(0, 1.31, .0), vec3(.272 * w, .15, .185)) + .006 * sin(t.x * 19. + t.y * 13.) + .004 * sin(t.y * 60. - abs(t.x) * 45.);
    d = U(d, vec2(c * .75, scarf));
  }

  // head
  float away = length(e) - .27;
  if (away > .12) return vec2(min(d.x, away) * size * .92, d.y);
  float cover = P(i, 4).w, hairs = P(i, 5).w, chin = P(i, 6).w, hairMat = P(i, 10).z;
  d = U(d, vec2(head(e, P(i, 8), P(i, 10).y), 2.));
  if (hairs > .5) d = U(d, vec2(cover > 3.5 ? max(hair(e, hairs), e.y - .02) : hair(e, hairs), hairMat));
  if (chin > .4) d = U(d, vec2(beard(e, chin), hairMat));
  if (cover > .5) d = U(d, vec2(hat(e, cover), P(i, 3).w));
  return vec2(d.x * size * .92, d.y);
}

vec2 people(vec3 p) {
  vec2 d = vec2(1e3, 1.);
  for (int i = 0; i < NP; i++) d = U(d, onePerson(i, p));
  return d;
}

// Lines on faces, hair and clothes. Called once for the point that is seen.
void peopleLines(vec3 p, float m) {
  if (m > 2.5 && m < 5.5) return;
  int who = -1;
  float best = .012;
  for (int i = 0; i < NP; i++) { float d = onePerson(i, p).x; if (d < best) { best = d; who = i; } }
  if (who < 0) return;
  vec3 q = inPerson(who, p), t = upright(who, q), e = inHead(who, q);
  float keep = PX, kind = P(who, 1).z, s = P(who, 1).w;
  PX /= P(who, 1).x;
  if (m > 1.5 && m < 2.5) {
    if (length(e) < .19) {
      float chin = P(who, 6).w;
      INK = max(INK, faceLines(e, P(who, 8), P(who, 9), P(who, 10).x, chin < .4 ? chin * 2.4 : 0., P(who, 11).w));
    }
  } else if (length(e) < .3 && (m > 6.5 && m < 7.5)) {
    float an = atan(e.x, e.z + .02);
    INK = max(INK, .6 * smoothstep(.5, .95, sin(an * 46. + 9. * vn(vec2(an * 5., e.y * 12.)) + e.y * 26.)));
    if (P(who, 5).w < 1.5) INK = max(INK, .9 * ln(e.x + .034 + .2 * e.z, .0018) * step(.075, e.y));
  } else if (length(e) > .2) {
    bool gown = kind < .5 || (kind > 1.5 && kind < 2.5);
    float front = smoothstep(.02, .06, t.z);
    if (P(who, 11).x > 3.5 && t.y > 1.1 && m != P(who, 2).w) {
      INK = max(INK, .5 * ln((fract(t.y * 9. - abs(t.x) * 11. + .5 * vn(t.xy * 8.)) - .5) / 14., .0012) * smoothstep(1.43, 1.36, t.y) * step(.35, vn(t.yx * 13.)));
    } else if (gown) {
      float fold = sin(atan(t.x, t.z) * 7. + s + t.y * 1.3 + .5 * sin(t.y * 5. + s));
      INK = max(INK, .5 * smoothstep(.955, .998, fold) * smoothstep(1.22, .85, t.y) * step(P(who, 2).z, .5));
    } else {
      if (kind < 1.5) {
        INK = max(INK, .65 * front * ln(t.x - .012, .002) * step(t.y, 1.36) * step(.62, t.y));
        float b = (fract(t.y / .062) - .5) * .062;
        INK = max(INK, .85 * front * smoothstep(.0085, .0065, length(vec2(t.x + .006, b))) * step(.72, t.y) * step(t.y, 1.36));
      } else INK = max(INK, .5 * front * ln(t.x, .002) * step(.95, t.y));
      INK = max(INK, .8 * max(ln(t.y - .955, .002), ln(t.y - .995, .002)) * step(P(who, 2).z, .5) * step(t.y, 1.05) * step(abs(t.x), .2) * step(abs(P(who, 2).x), .5));
    }
  }
  PX = keep;
}
`;

const LIGHT = `
vec2 map(vec3 p);
vec3 nor(vec3 p, float e) {
  vec3 n = vec3(0);
  for (int i = 0; i < 4; i++) {
    vec3 k = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.);
    n += k * map(p + k * e).x;
  }
  return normalize(n);
}
float shadow(vec3 p, vec3 l, float k) {
  vec3 d = l - p;
  float L = length(d), t = .012, r = 1.;
  d /= L;
  for (int i = 0; i < 60; i++) {
    float h = map(p + d * t).x;
    r = min(r, k * h / t);
    if (r < .005 || t > L - .06) break;
    t += clamp(h, .008, .25);
  }
  return clamp(r, 0., 1.);
}
float ao(vec3 p, vec3 n) {
  float s = 0., w = 1.;
  for (int i = 1; i <= 5; i++) { float d = .035 * float(i); s += w * (d - map(p + n * d).x); w *= .75; }
  return clamp(1. - 3. * s, 0., 1.);
}
// Light of a lamp at L. It is as strong as it says at a distance of one metre.
float lamp(vec3 p, vec3 n, vec3 L, float strong, float soft) {
  vec3 l = L - p;
  float D = length(l);
  float wrap = .18;
  return max(dot(n, l / D) * (1. - wrap) + wrap, 0.) * shadow(p + n * .005, L, soft) * strong * 1.35 / (.35 + D * D);
}
// Light from far away in the direction l.
float sun(vec3 p, vec3 n, vec3 l, float soft) { return max(dot(n, l) * .9 + .1, 0.) * shadow(p + n * .02, p + l * 14., soft); }
float shade(float a, float m) {
  float albedo = m < 1.5 ? .92 : m < 2.5 ? 1.1 : m < 3.5 ? .7 : m < 4.5 ? 1. : m < 5.5 ? .95 : m < 6.5 ? .27 : m < 7.5 ? .36 : .56;
  return pow(clamp(a * albedo, 0., 1.), .65);
}
`;

export const SHAPES = (count) => BODIES + (count ? PERSON(count) : 'vec2 people(vec3 p) { return vec2(1e3, 1.); }\nvoid peopleLines(vec3 p, float m) {}\n') + LIGHT;
