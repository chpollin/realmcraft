// A small world out of a sentence: land, water, a town and what happens to it over the years. Everything is decided
// when the sentence is read, and the graphics card then shows any year of it. The drawing is made by pencil.js of the game.

const N = 1024, SIZE = 10; // points and length of the square of land
export const YEARS = 100;

/** The same sentence always gives the same world. */
export function dice(text) {
  let h = 1779033703 ^ text.length;
  for (const c of text) { h = Math.imul(h ^ c.codePointAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// Words that decide something, in a few languages. What no word decides is left to the dice.
const LAND = {
  island: /island|isle|insel|île|\bile\b|isla\b|isola/i, ice: /\bice\b|snow|frozen|glacier|winter|\beis|schnee|gletscher|neige|glace|nieve|hielo/i,
  desert: /desert|sand|dune|wüste|düne|désert|desierto|\bmars\b|\bmoon\b|\bmond\b|planet|\bsalt\b|\bsalz/i, crater: /crater|krater|volcan|vulkan|cratère|\bmine\b|\bpit\b/i,
  coast: /coast|harbou?r|\bsea\b|ocean|\bbay\b|shore|\bmeer|küste|hafen|\bmer\b|\bport\b|\bmar\b|costa|mare\b/i, valley: /river|valley|lake|fluss|\btal\b|\bsee\b|fleuve|vallée|rivière|\blac\b|río|valle/i,
  peak: /mountain|\bhill|cliff|\bpeak|\bberg|gebirge|montagne|colline|monta[ñn]a|monte/i,
};
const MARK = {
  tower: /tower|lighthouse|\blamp|turm|leucht|\btour\b|\bphare|torre|\bfaro/i, dome: /dome|kuppel|dôme|\bmars\b|station|colony|kolonie|greenhouse|observator/i,
  castle: /castle|\bking|queen|fort|burg|schloss|könig|château|\broi\b|reine|castillo|\brey\b/i, church: /church|chapel|monaster|abbey|\bgod|\bnun|monk|kirche|kloster|gott|mönch|église|abbaye|\bdieu|iglesia|\bdios|theat/i,
  stairs: /pyramid|temple|\btomb|\bdead\b|\btot|grab|\bmort|templo|\bgold/i, stones: /stone|giant|witch|stein|riese|hexe|pierre|géant|piedra/i, blocks: /city|corporat|neon|robot|machine|\bai\b|stadt|maschine|\bville|ciudad|factory|fabrik/i,
};
const find = (list, text, random) => Object.keys(list).find((k) => list[k].test(text)) ?? Object.keys(list)[Math.floor(random() * Object.keys(list).length)];

/** given: land and mark, where they are known already. */
export function world(sentence, given = {}) {
  const random = dice(sentence), land = given.land ?? find(LAND, sentence, random), mark = given.mark ?? find(MARK, sentence, random);
  const pick = (list) => list[Math.floor(random() * list.length)], between = (a, b) => a + random() * (b - a);

  // The ground.
  const lattice = Float32Array.from({ length: 65536 }, random);
  const noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = smooth(0, 1, x - a), v = smooth(0, 1, y - b), at = (p, q) => lattice[((b + q) & 255) * 256 + ((a + p) & 255)]; return mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), v); };
  const rough = (x, y, n = 5) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };
  const bend = between(0, 6), side = random() < .5 ? -1 : 1, wet = land === 'island' || land === 'coast' || land === 'valley' || (land === 'ice' && random() < .5);
  const river = (z) => 1.5 * side + .9 * Math.sin(z * .8 + bend);
  const RAW = {
    island: (x, z, r) => 1.15 * smooth(3.9, .4, r + 1.5 * (rough(x * .6, z * .6) - .5)) - .35 + .7 * Math.max(0, rough(x * .8 + 5, z * .8) - .45),
    coast: (x, z) => .75 * smooth(1.6, -1.8, z - 1 + 1.3 * Math.sin(x * .5 + bend) + 2 * (rough(x * .5, z * .5) - .5)) - .3 + 1.9 * smooth(-1.5, -5, z) * rough(x * .7, z * .7),
    valley: (x, z) => .12 + 2.4 * smooth(1.6, 5, Math.abs(x - river(z) * .3) - .15 * z) * rough(x * .6, z * .6) - .5 * smooth(.62, .1, Math.abs(x - river(z))),
    ice: (x, z, r) => .5 * rough(x * .5, z * .5) + 2.6 * smooth(2.6, 5, r - .3 * z) * Math.abs(rough(x * .7, z * .7) - .5) * 2.4 - (wet ? .55 * smooth(1.3, .3, Math.hypot(x - 2.1 * side, z - 1.6)) : 0),
    desert: (x, z) => .5 * (1 - Math.abs(Math.sin(x * .55 + z * .9 + 2.4 * rough(x * .3, z * .3)))) + .9 * smooth(3, 5, Math.hypot(x, z * .9)) * rough(x, z),
    crater: (x, z, r) => { const d = r + .7 * (rough(x * .8, z * .8) - .5); return 1.5 * smooth(2, 3.2, d) * smooth(4.9, 3.4, d) * smooth(2.6, -.6, z) * (.65 + .7 * rough(x * 1.6, z * 1.6)) + .1 * rough(x, z); },
    peak: (x, z) => 3.1 * smooth(3.4, 0, Math.hypot(x + 1.3 * side, z + 3.7)) * (.55 + .75 * rough(x * 1.1, z * 1.1)) + .5 * rough(x * .6, z * .6),
  };
  const level = wet ? .1 : -9, ground = new Float32Array(N * N);
  const heart = { x: land === 'valley' ? river(0) - 1.45 * side : 0, z: land === 'coast' ? -.6 : .35 };
  const raw = (x, z) => RAW[land](x, z, Math.hypot(x, z));
  const base = Math.max(raw(heart.x, heart.z), wet ? level + .16 : 0);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / N - .5) * SIZE, z = (j / N - .5) * SIZE, h = raw(x, z), near = Math.hypot(x - heart.x, z - heart.z);
    // People level the ground they settle on, and leave the water where it is.
    ground[j * N + i] = h < level ? h : mix(h, base + (h - base) * .3, smooth(2.1, .7, near));
  }
  const cell = (x, z) => Math.min(N - 1, Math.max(0, Math.round((z / SIZE + .5) * N))) * N + Math.min(N - 1, Math.max(0, Math.round((x / SIZE + .5) * N)));
  const high = (x, z) => ground[cell(x, z)];

  // What stands on it: height, year of its beginning, year of its end, kind.
  const built = new Float32Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { built[i * 4 + 1] = 999; built[i * 4 + 2] = 999; }
  /** shape(u, v) gives a height for a point of the figure, or nothing outside. */
  function put(x, z, reach, turn, shape, { birth, death = 999, kind = 8 }) {
    const floor = high(x, z), c = Math.cos(turn), s = Math.sin(turn), n = Math.ceil(reach / SIZE * N), ci = Math.round((x / SIZE + .5) * N), cj = Math.round((z / SIZE + .5) * N);
    for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const dx = (i / N - .5) * SIZE - x, dz = (j / N - .5) * SIZE - z, h = shape(c * dx + s * dz, c * dz - s * dx);
      if (!(h > 0)) continue;
      const at = (j * N + i) * 4, top = floor + h - ground[j * N + i];
      if (built[at] && built[at + 1] < 999 && built[at] > top) continue;
      built.set([Math.max(0, top), birth, death, kind], at);
    }
  }
  const box = (w, d, h) => (u, v) => (Math.abs(u) < w && Math.abs(v) < d ? h : 0);
  const house = (w, d, h) => (u, v) => (Math.abs(u) < w && Math.abs(v) < d ? h + d * 1.15 * (1 - Math.abs(v) / d) : 0);
  const round = (r, h, cap = 0) => (u, v) => { const q = Math.hypot(u, v); return q < r ? h + cap * (1 - q / r) : 0; };
  const any = (...shapes) => (u, v) => Math.max(...shapes.map(([x, z, f]) => f(u - x, v - z)));

  const MARKS = {
    tower: [.42, any([0, 0, round(.34, .14)], [0, 0, round(.21, .5)], [0, 0, round(.165, 1.15)], [0, 0, round(.12, 1.45, .3)])],
    dome: [.75, any([0, 0, (u, v) => { const q = Math.hypot(u, v) / .62; return q < 1 ? .72 * Math.sqrt(1 - q * q) + .04 : 0; }], [.66, .1, round(.09, .3)], [-.6, -.3, round(.05, .95)])],
    castle: [.85, any([0, 0, box(.24, .24, .85)], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * .52, z * .52, round(.13, .72, .32)]), ...[[0, -.52, .5, .045], [0, .52, .5, .045], [-.52, 0, .045, .5], [.52, 0, .045, .5]].map(([x, z, w, d]) => [x, z, box(w, d, .42)]))],
    church: [.85, any([.1, 0, house(.55, .2, .42)], [.15, 0, (u, v) => house(.17, .42, .34)(u, v)], [-.5, -.15, round(.12, .82, .55)], [-.5, .15, round(.12, .82, .55)])],
    stairs: [.8, (u, v) => { const q = Math.max(Math.abs(u), Math.abs(v)); return q < .7 ? .2 * (6 - Math.floor(q / .7 * 6)) * .85 : 0; }],
    stones: [.95, (u, v) => { const a = Math.atan2(v, u), q = Math.hypot(u, v), k = Math.round(a / (Math.PI / 5)) * Math.PI / 5; return Math.abs(q - .72) < .06 && Math.abs(a - k) < .15 ? .5 + .28 * lattice[(Math.round(k * 3) + 64) & 255] : q < .13 ? .85 : 0; }],
    blocks: [.9, any(...Array.from({ length: 7 }, (_, i) => { const a = i * 2.4, r = .17 * Math.sqrt(i * 2.3); return [Math.cos(a) * r, Math.sin(a) * r, box(between(.07, .13), between(.07, .13), between(.5, 1.7) * (1 - i * .07))]; }))],
  };
  const turn = between(-.5, .5), flat = mark === 'blocks' || mark === 'dome', [reach, figure] = MARKS[mark];
  put(heart.x, heart.z, reach, turn, figure, { birth: 6, kind: 9 });

  // The years. Each event is a deed, what it leaves behind as a law, and something to be seen.
  const events = [], tall = [heart.x, heart.z, heart.x, heart.z];
  const wall = random() < .6 && !flat, fire = random() < .65, second = random() < .55, flood = wet && random() < .6;
  const walls = 34, burns = 56, seconds = wall ? 74 : 40, floods = fire ? 82 : 60;
  const sector = between(0, 6.28), burnt = (x, z) => Math.cos(Math.atan2(z - heart.z, x - heart.x) - sector) > .35;
  const ring = between(1.55, 1.85), taken = [];
  for (let i = 0; i < 900 && taken.length < 190; i++) {
    const a = random() * 6.283, r = reach * .95 + 2.35 * random() ** 1.25, x = heart.x + Math.cos(a) * r, z = heart.z + Math.sin(a) * r * .9;
    if (Math.abs(x) > 4.6 || Math.abs(z) > 4.6 || high(x, z) < level + .05 || Math.abs(high(x + .12, z) - high(x - .12, z)) + Math.abs(high(x, z + .12) - high(x, z - .12)) > .2) continue;
    if (wall && Math.abs(Math.hypot(x - heart.x, z - heart.z) - ring) < .2) continue;
    if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < .235)) continue;
    taken.push({ x, z });
    const birth = 9 + (r - reach) / 2.35 * 62 + between(0, 8), w = between(.075, .125), d = between(.06, .085), h = between(.09, .19) * (flat ? between(1, 2.6) : 1), dead = fire && birth < burns - 3 && burnt(x, z) && random() < .85;
    put(x, z, .2, a + Math.PI / 2 + between(-.25, .25), flat ? (random() < .3 ? round(w, h * .8) : box(w, d, h)) : house(w, d, h), { birth, death: dead ? burns + between(0, 3) : 999 });
  }
  if (wall) {
    for (let i = 0; i < 130; i++) { const a = i / 130 * 6.283, x = heart.x + Math.cos(a) * ring, z = heart.z + Math.sin(a) * ring; if (high(x, z) > level + .02 && high(x, z) < base + .5 && Math.abs(a - 1.5) > .1) put(x, z, .09, a, i % 13 === 0 ? round(.085, .42, .16) : box(.03, .055, .24), { birth: walls + i / 40, kind: 9 }); }
    events.push([walls, pick(['A third raid. The town builds a wall.', 'Strangers come over the hills. The gates are hung.']), pick(['Nobody leaves after dark.', 'Whoever opens the gate answers for those who enter.', 'Every house owes the wall one night a month.'])]);
  }
  if (fire) events.push([burns, pick(['A quarter burns in one night.', 'Fire. The wells are not enough.']), pick(['No open flame without a witness.', 'Who saves a house owns half of it.', 'Ash belongs to everyone.'])]);
  if (second) {
    const spot = Array.from({ length: 80 }, () => { const a = random() * 6.283, r = between(2.1, 3); return { x: heart.x + Math.cos(a) * r, z: heart.z + Math.sin(a) * r * .8 }; }).find((p) => high(p.x, p.z) > level + .08 && Math.abs(p.x) < 4 && Math.abs(p.z) < 4);
    if (spot) { tall.splice(2, 2, spot.x, spot.z); const other = pick(['tower', 'church', 'castle', 'stairs']); put(spot.x, spot.z, .85, between(-1, 1), (u, v) => MARKS[other][1](u * 1.35, v * 1.35) * .8, { birth: seconds, kind: 9 }); events.push([seconds, pick(['Half the town moves out and builds its own.', 'A rival power settles in sight of the town.']), pick(['Whoever trades with both pays twice.', 'No marriage across the field.', 'What one side forbids, the other sells.'])]); }
  }
  if (flood) events.push([floods, pick(['The water rises and does not go back.', 'The lower streets go under.']), pick(['A roof belongs to whoever is standing on it.', 'Boats are land.'])]);
  // Woods stand where nobody has built yet, and fall when the town needs them.
  const woods = { island: 260, coast: 300, valley: 420, ice: 220, desert: 24, crater: 90, peak: 420 }[land];
  let felled = 0;
  for (let i = 0; i < woods; i++) {
    const x = between(-4.8, 4.8), z = between(-4.8, 4.6), near = Math.hypot(x - heart.x, z - heart.z), h = high(x, z);
    if (h < level + .06 || h > 1.5 || near < 1 || rough(x * .7 + 40, z * .7) < .44 || built[cell(x, z) * 4]) continue;
    const goes = near < 3 && random() < .75; felled += goes;
    put(x, z, .13, 0, round(between(.05, .085), .03, between(.17, .34)), { birth: between(0, 5), death: goes ? 18 + near * 11 : 999, kind: 11 });
  }
  if (felled > 25 && events.length < 3) events.push([wall ? 64 : 30, 'The last trees near the town are felled.', pick(['Firewood is money.', 'Who plants a tree is free of tax.'])]);
  if (events.length < 2) events.push([48, pick(['Three winters without bread.', 'The old council does not wake up.']), pick(['Nobody eats alone.', 'The oldest speaks last.', 'Debts end with the debtor.'])]);
  if (events.length < 3) events.push([88, pick(['A child is born who remembers the first year.', 'The name of the founder is forgotten.']), pick(['Names are given twice.', 'What is not written down is not owed.'])]);
  events.sort((a, b) => a[0] - b[0]);
  return { sentence, land, mark, ground, built, tall, level, flood: flood ? floods : 999, heart, snowy: land === 'ice', events: events.map(([year, deed, law]) => ({ year, deed, law })) };
}

const VERTEX = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 R, VIEW, CLEAR; uniform vec4 TALL; uniform vec3 CAM, TGT, SUN; uniform float FOV, T, SEA, GROW, NIGHT, SNOWY;
uniform highp sampler2D GROUND, BUILT;
layout(location = 0) out vec4 SURFACE; layout(location = 1) out vec4 SHAPE; layout(location = 2) out vec4 DEPTH;
const float FAR = 30.;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
vec2 at(vec2 p) { return p / ${SIZE}. + .5; }
float land(vec2 p) { return texture(GROUND, at(p)).r; }
float grown(vec4 b) {
  if (b.y > 900.) return 0.;
  float up = smoothstep(b.y, b.y + 3., T), gone = smoothstep(b.z, b.z + 2., T);
  return b.x * up * (1. - gone * (b.a > 10. ? 1. : .8));
}
float high(vec2 p) { vec2 q = at(p); vec4 b = abs(q.x - .5) < .5 && abs(q.y - .5) < .5 ? texture(BUILT, q) : vec4(0, 999, 999, 0); return land(p) + grown(b); }
void main() {
  vec2 px = gl_FragCoord.xy, uv = (px - .5 * R) / R.y - VIEW;
  vec3 f = normalize(TGT - CAM), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f), rd = normalize(uv.x * r + uv.y * u + FOV * f), p;
  float t = 2.5, back = t, h = 0.; bool hit = false;
  for (int i = 0; i < 210; i++) {
    p = CAM + rd * t; h = max(high(p.xz), SEA);
    if (p.y < h) { hit = true; break; }
    // Above low ground the steps are long. Near what stands tall they must not leap over it.
    float near = min(distance(p.xz, TALL.xy), distance(p.xz, TALL.zw)) - .95;
    back = t; t += clamp((p.y - h) * .4, .012 + .0012 * t, max(.05, min(.5, near)));
    if (t > FAR || p.y > 5. && rd.y > 0.) break;
  }
  // The page beside the drawing stays free for its text.
  float free = CLEAR.x > 0. ? smoothstep(CLEAR.x, CLEAR.x + .16, px.x / R.x) : 1.;
  if (CLEAR.y > 0.) free *= smoothstep(CLEAR.y, CLEAR.y + .08, px.y / R.y);
  float spread = .5 * vn(uv * 9.) + .3 * vn(uv * 23.) + .55 * length(uv * vec2(.8, 1.2));
  float words = smoothstep(spread, spread + .25, GROW * 2.6), solid = smoothstep(spread, spread + .4, (GROW - .35) * 2.7);
  float sure = (.2 * words + .8 * solid) * free;
  if (!hit) {
    float v = mix(.9 + .1 * smoothstep(.0, .3, uv.y), .16 + .16 * vn(uv * vec2(3., 9.)), NIGHT), red = 0.;
    float ball = length(uv - vec2(.36, .345));
    if (NIGHT > .5) { vec2 g = uv * 34., id = floor(g); if (h2(id) > .86 && length(fract(g) - .5) < .09 * h2(id + 3.) + .03) v = 1.; if (ball < .05) v = length(uv - vec2(.385, .36)) < .047 ? v : 1.; }
    else if (ball < .06) { red = 1.; v = .95; }
    SURFACE = vec4(v, red, 0, .8 * sure); SHAPE = vec4(.5, .5, .5, 0); DEPTH = vec4(FAR); return;
  }
  for (int i = 0; i < 6; i++) { float m = .5 * (back + t); p = CAM + rd * m; if (p.y < max(high(p.xz), SEA)) t = m; else back = m; }
  p = CAM + rd * t; vec2 q = at(p.xz); vec4 b = texture(BUILT, q); float up = grown(b), g = land(p.xz), e = ${(SIZE / N).toFixed(5)};
  bool water = max(g + up, SEA) <= SEA + .0005, thing = up > .012 && !water;
  float o = thing ? e * 1.6 : e * 5.;
  vec3 n = water ? vec3(0, 1, 0) : normalize(vec3(high(p.xz - vec2(o, 0)) - high(p.xz + vec2(o, 0)), 2. * o, high(p.xz - vec2(0, o)) - high(p.xz + vec2(0, o))));
  bool side = thing && n.y < .45;
  if (side) n = normalize(vec3(n.x, 0, n.z));
  float lit = max(dot(n, SUN), 0.), shade = 1.;
  vec3 s = p + n * .02 + vec3(0, .012, 0);
  for (int i = 0; i < 34; i++) { s += SUN * (.022 + .006 * float(i)); if (s.y < high(s.xz)) { shade = 0.; break; } }
  float v = .2 + .8 * lit * shade + .12 * n.y, red = 0., ink = 0., kind = 6.;
  float burning = b.z < 900. && b.a < 10. ? smoothstep(b.z - .2, b.z + .8, T) * (1. - smoothstep(b.z + 5., b.z + 8., T)) : 0.;
  if (water) {
    kind = 1.; float w = vn(p.xz * vec2(3., 17.) + vec2(T * .25, 0.)); v = .62 + .3 * w - .25 * (1. - shade);
    v = mix(v, .25 + .5 * smoothstep(.62, .8, w), NIGHT); ink = .5 * smoothstep(.05, .0, abs(g - SEA)) ;
  } else if (thing) {
    kind = b.a + (side ? 0. : 4.); if (b.a > 10.) v = v * .75;
    if (side && b.a < 10.) { // windows
      float along = abs(n.x) > abs(n.z) ? p.z : p.x; vec2 w = vec2(along * 17., (p.y - g) * 15.), id = floor(w); vec2 c = abs(fract(w) - .5);
      if (c.x < .2 && c.y < .27 && h2(id + floor(p.xz * 3.)) > .45) { if (NIGHT > .5 && h2(id + 5.) > .4) { red = 1.; v = 1.; } else { ink = .75; v = .2; } }
    }
    if (burning > 0. && vn(p.xz * 14. + T * 3.) < burning) { red = 1.; v = vn(p.xz * 20. - T * 5.) > .4 ? 1. : .4; }
  } else { v += .22 * (vn(p.xz * 5.) - .5); v = mix(v, .72 + .28 * lit * shade, SNOWY * smoothstep(.55, .8, n.y)); if (NIGHT > .5) v *= .62; }
  float rim = 1. - smoothstep(3.6, 5.6, length(p.xz * vec2(.92, 1.)) + .9 * (vn(p.xz * 1.3) - .5));
  SURFACE = clamp(vec4(v, red, ink, sure * rim), 0., 1.); SHAPE = vec4(n * .5 + .5, kind / 255.); DEPTH = vec4(t);
}`;

/** A scene for pencil.js that is rendered anew for every picture. look() is asked for what the camera and the year are. */
export function moving(width, height, look) {
  let gl, program, frame, targets, mine = {}, shown = null;
  const names = new Map(), place = (n) => { if (!names.has(n)) names.set(n, gl.getUniformLocation(program, n)); return names.get(n); };
  function begin(context) {
    gl = context; names.clear();
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float buffers');
    program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); }
    gl.linkProgram(program);
    const make = (format, filter, w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h); for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], filter); for (const k of ['WRAP_S', 'WRAP_T']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl.CLAMP_TO_EDGE); return t; };
    frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    const [surface, shape, depth] = [gl.RGBA8, gl.RGBA8, gl.RGBA16F].map((f) => make(f, gl.LINEAR, width, height));
    [surface, shape, depth].forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    gl.drawBuffers([0, 1, 2].map((i) => gl.COLOR_ATTACHMENT0 + i));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no buffers');
    targets = [depth, surface, shape];
    mine = { ground: make(gl.R16F, gl.LINEAR, N, N), built: make(gl.RGBA16F, gl.NEAREST, N, N) }; shown = null;
  }
  return {
    width, height, far: 30, snow: 0, gain: 1, lamp: [.5, .5], centre: [.5, .5], main: [.5, .5, .2, .2],
    render(context) {
      if (gl !== context) begin(context);
      const { world: w, ...values } = look();
      gl.useProgram(program); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, width, height);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mine.ground);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      if (shown !== w) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RED, gl.FLOAT, w.ground);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mine.built);
      if (shown !== w) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, w.built);
      shown = w;
      gl.uniform1i(place('GROUND'), 0); gl.uniform1i(place('BUILT'), 1); gl.uniform2f(place('R'), width, height);
      for (const [k, v] of Object.entries(values)) if (place(k)) (typeof v === 'number' ? gl.uniform1f(place(k), v) : gl[`uniform${v.length}fv`](place(k), v));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return targets;
    },
  };
}
