// The drawn world of the churchyard from above. What is only rumour stays uncertain and shows words.
const SETTLED = `
float CERT(vec3 p, float m) {
  vec2 q = p.xz;
  float c = 1. - smoothstep(4.6, 7.6, length(q * vec2(.92, 1.05)));
  float road = min(seg(q, vec2(1.7, 3.6), vec2(-1.5, 6.2)), seg(q, vec2(-1.5, 6.2), vec2(-8.6, 3.6)));
  c = max(c, .85 * (1. - smoothstep(.4, 1.5, road)));
  c = max(c, .62 * (1. - smoothstep(2.2, 4.2, length(q - vec2(-10., 2.2)))));
  c = max(c, .6 * (1. - smoothstep(.8, 2.4, length(q - vec2(6.9, 1.4)))));
  c = max(c, .3 * (1. - smoothstep(2., 6., abs(q.y + 10.))) * (1. - smoothstep(6., 11., abs(q.x + 2.))));
  c = max(c, .2 * (1. - smoothstep(1.5, 4.5, length(q - vec2(11., -7.5)))));
  c = max(c, .34 * (1. - smoothstep(.8, 2.4, river(q))));
  MILL
  return c;
}`;
const MILL_SETTLED = 'c = max(c, .95 * (1. - smoothstep(1.3, 2.9, length(q - vec2(7.4, -4.6)))));';
const MILL = `
  q = p - vec3(7.3, land(vec2(7.3, -4.6)), -4.6); q.xz *= rot(.5);
  d = U(d, vec2(house(q, vec3(.75, .62, 1.), 0.), 3.));
  vec3 mw = q - vec3(1.02, .55, .1);
  float wr = length(mw.yz), wa = mod(atan(mw.y, mw.z), .785) - .3925;
  float wheel = min(max(abs(wr - .62) - .05, abs(mw.x) - .14), max(max(abs(wr * sin(wa)) - .025, wr - .66), abs(mw.x) - .1));
  d = U(d, vec2(wheel * .8, 6.));`;

const world = (mill) => ({
  cam: [0.4, 16.5, 19], target: [0.2, 0, 0.1], fov: 1.68, far: 90, steps: 480, gain: 0.95, skyCert: 0, main: [0.5, 0.5, 0.2, 0.3],
  cert: SETTLED.replace('MILL', mill ? MILL_SETTLED : ''),
  glsl: `
float river(vec2 q) { return abs(q.x - 9.2 - 1.3 * sin(q.y * .35)); }
float land(vec2 q) {
  float h = mix(0., 2.6 * fbm(q * .13 + 2.) - 1.1, smoothstep(4., 9., length(q))) + .9 * smoothstep(-6., -14., q.y);
  return mix(h, -.35, 1. - smoothstep(.5, 1.5, river(q)));
}
float house(vec3 p, vec3 b, float burnt) {
  float d = box(p - vec3(0, b.y, 0), b, .01);
  vec3 r = p - vec3(0, 2. * b.y, 0);
  float roof = max(dot(vec2(abs(r.x), r.y), normalize(vec2(1., 1.))) - b.x * .8, max(abs(r.z) - b.z - .05, -r.y - .03));
  if (burnt < .5) return min(d, roof * .9);
  d = max(d, -box(p - vec3(0, b.y + .2, 0), vec3(b.x - .07, b.y + .12, b.z - .07), 0.));
  return max(d, .45 - p.y + .35 * sin(p.x * 7. + p.z * 4.));
}
float figure(vec3 p) { return min(cone(p, .13, .05, .42) * .9, length(p - vec3(0, .47, 0)) - .062); }
vec2 map(vec3 p) {
  vec2 d = vec2((p.y - land(p.xz)) * .75, 5.);
  // wall, gate, church, charnel house
  vec2 w = abs(p.xz) - vec2(3.7, 3.);
  float wall = max(abs(length(max(w, 0.)) + min(max(w.x, w.y), 0.) - .6) - .12, abs(p.y - .3) - .42 - .05 * vn(p.xz * 4.));
  wall = max(wall, -box(p - vec3(1.7, .5, 3.6), vec3(.42, 1., .6), 0.));
  d = U(d, vec2(wall * .9, 3.));
  vec3 g = p - vec3(1.7, .5, 3.6); g.x = abs(g.x);
  d = U(d, vec2(min(box(g - vec3(.5, .05, 0), vec3(.11, .72, .17), .02), box(g - vec3(0, .8, 0), vec3(.66, .07, .2), .02)), 3.));
  vec3 q = p - vec3(-1.3, 0, -.9); q.xz *= rot(.12);
  vec3 t = q - vec3(-2.05, 0, 0), sp = t - vec3(0, 3., 0);
  float ch = min(house(q.zyx, vec3(.85, .8, 1.6), 0.), box(t - vec3(0, 1.5, 0), vec3(.62, 1.5, .62), .01));
  ch = min(ch, max(max(abs(sp.x), abs(sp.z)) * .95 + sp.y * .32 - .68, -sp.y) * .9);
  ch = min(ch, min(box(sp - vec3(0, 2.3, 0), vec3(.02, .28, .02), 0.), box(sp - vec3(0, 2.38, 0), vec3(.12, .02, .02), 0.)));
  for (int i = 0; i < 3; i++) ch = max(ch, -box(q - vec3(-.75 + .75 * float(i), .95, .9), vec3(.12, .38, .12), 0.));
  ch = max(ch, -box(t - vec3(0, 2.55, .62), vec3(.2, .26, .12), 0.));
  d = U(d, vec2(ch, 3.));
  q = p - vec3(2.7, 0, -1.7); q.xz *= rot(-.35);
  d = U(d, vec2(max(house(q, vec3(.62, .42, .8), 0.), -box(q - vec3(0, .3, .8), vec3(.17, .34, .14), 0.)), 3.));
  // graves
  vec2 gc = vec2(.72, .78), id = floor(p.xz / gc), gp = (id + .5) * gc;
  bool free = abs(gp.x) < 3.5 && abs(gp.y) < 2.9 && !(gp.x > -4.2 && gp.x < .8 && gp.y > -2.3 && gp.y < .5) && !(gp.x > 1.5 && gp.y < -.6) && !(gp.x > .9 && gp.x < 2.5) && h2(id) > .22;
  if (free) {
    vec3 k = vec3((fract(p.xz / gc) - .5) * gc, p.y).xzy;
    k.xz *= rot((h2(id + 3.) - .5) * .8); k.xy *= rot((h2(id + 5.) - .5) * .4);
    d = U(d, vec2(gravestone(k * 2.1, step(.5, h2(id + 7.))) / 2.1 * .8, 3.));
  } else d.x = min(d.x, .16);
  for (int i = 0; i < 5; i++) {
    vec3 o = i == 0 ? vec3(1.55, 0, 2.5) : i == 1 ? vec3(2.1, 0, 2.2) : i == 2 ? vec3(1.2, 0, 2.) : i == 3 ? vec3(2.2, 0, -.35) : vec3(-.6, 0, 5.75);
    d = U(d, vec2(figure((p - o) / 1.25) * 1.25, 6.));
  }
  // burnt village, well, tents
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec3 o = vec3(-10.2 + 2. * cos(f * 1.35 + .3), 0, 2.2 + 1.75 * sin(f * 1.35 + .3)); o.y = land(o.xz);
    q = p - o; q.xz *= rot(f * 1.9);
    d = U(d, vec2(house(q, vec3(.55, .42, .75), i == 2 ? 0. : 1.) * .8, 3.));
  }
  q = p - vec3(6.9, land(vec2(6.9, 1.4)), 1.4);
  d = U(d, vec2(max(abs(length(q.xz) - .34) - .07, abs(q.y - .12) - .3), 3.));
  q.x = abs(q.x);
  d = U(d, vec2(min(box(q - vec3(.4, .6, 0), vec3(.04, .6, .04), 0.), max(dot(vec2(abs(q.z), q.y - 1.2), normalize(vec2(1., 1.2))) - .26, max(q.x - .5, 1.17 - q.y))), 3.));
  for (int i = 0; i < 4; i++) { float f = float(i); vec3 o = vec3(11. + 1.7 * cos(f * 1.7), 0, -7.5 + 1.4 * sin(f * 1.7)); o.y = land(o.xz); d = U(d, vec2(cone(p - o, .62, .03, 1.05), 3.)); }
  ${mill ? MILL : ''}
  // forest
  if (p.z < -6.2 && p.x < 7.) {
    vec2 fc = vec2(1.15, 1.2); id = floor(p.xz / fc);
    vec2 o = (id + .5 + .5 * (vec2(h2(id), h2(id + 4.)) - .5)) * fc;
    vec3 k = p - vec3(o.x, land(o), o.y);
    float tree = cone(k - vec3(0, .25, 0), .4, .02, 1.3 + .9 * h2(id + 2.)) * .8 + .05 * sin(k.y * 13.);
    if (o.y < -6.8 && h2(id + 6.) > .15) d = U(d, vec2(tree * .75, 6.)); else d.x = min(d.x, .3);
  }
  return d;
}
vec2 light(vec3 p, vec3 n, vec3 rd, float m) {
  vec3 l = normalize(vec3(-.62, .62, .38));
  float a = .8 * max(dot(n, l), 0.) * shadow(p + n * .02, p + l * 14., 9.) + .28 * ao(p, n);
  bool ground = m > 4.5 && m < 5.5;
  float albedo = ground ? 1.5 : m > 5.5 ? .42 : n.y > .45 ? .8 : 1.05;
  if (ground && river(p.xz) < 1.) albedo = .95 - .35 * vn(vec2(p.x * 3., p.z * .6));
  return vec2(pow(clamp(a * albedo, 0., 1.), .75), 0.);
}
vec4 sky(vec3 r, vec2 u) { return vec4(1., 0., 0., 0.); }`,
});
export const landscape = { blatt: world(false), muehle: world(true) };
