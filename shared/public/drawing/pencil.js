// The drawing style. A computed scene says how light, how far, of what and how certain each point is.
// This program draws it, with pencil strokes or in another technique. A style is a set of numbers and
// colours and the name of a technique, so a game can change it round by round without touching code.

export const MEDIA = ['pencil', 'pen', 'woodcut', 'wash', 'charcoal', 'print', 'glow', 'plan'];

export const DEFAULT = {
  medium: 'pencil',
  tint: [0.6, 0.6, 0.58], // the colour laid under the drawing
  wash: 0, // how much of it, 0 to 1
  paper: [0.957, 0.943, 0.91],
  graphite: [0.17, 0.17, 0.185],
  accent: [0.7, 0.17, 0.1],
  pressure: 0.86, // how dark the strokes are, .4 to 1
  density: 1, // how close they lie, .6 to 1.6
  wild: 0.2, // how restless they are, 0 to 1
  turn: 0, // turns all strokes, in radians
  smudge: 0.35, // grey rubbed under the strokes, 0 to 1
  stain: 0, // age and damp of the paper, 0 to 1
  glow: 0, // warm light on the paper, 0 to 1
  frame: 1, // how far the drawing dissolves towards the edge, 0 to 1
  bottom: 0, // part of the height left empty at the bottom
  part: 1, // below 1 the whole drawing is smaller and stands in this upper part of the height
  tokens: 0.8, // how strongly the words show, 0 to 1
  steady: 0.8, // how far the contour wanders, 0 to 1
  reach: 0, // above 0 the world is only faintly there, for the start of a game
  negative: 0, // 1 for a light pencil on dark paper; the colours say so too, and the game changes both together
  erase: [], // ellipses [x, y, rx, ry] of the scene that are rubbed out, or true for its main figure
};

const MONO = '"Cascadia Mono", Consolas, monospace';
const HEADER = 16;
const KEPT = 8;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0, 1);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 R, TEXEL, COVER, CENTRE, LAMP;
uniform float S, FAR, SNOW, GAIN, NEG, PART, MED, WASH;
uniform float PRESS, DENS, WILD, TURN, SMUDGE, STAIN, GLOW, FRAME, BOT, TOK, STEADY, REACH;
uniform vec3 PAPER, GRAPH, ACC, TINT;
uniform vec4 E[4];
uniform sampler2D DEPTH, SURFACE, SHAPE, WORDS;
out vec4 O;

float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}

// The scene covers the canvas, whatever its proportions are.
vec2 at(vec2 px) { return clamp((px / R - .5) * COVER + CENTRE, TEXEL, 1. - TEXEL); }
float depth(vec2 px) { return texture(DEPTH, at(px)).r; }
vec4 surface(vec2 px) { return texture(SURFACE, at(px)); } // light, red, ink, certainty
vec4 shape(vec2 px) { return texture(SHAPE, at(px)); } // normal, material

float edgeMask(vec2 px) {
  vec2 q = px / R;
  q.y = (q.y - BOT) / (1. - BOT);
  vec2 d = min(q, 1. - q) * vec2(R.x / R.y, 1.);
  float z = .09 * (vn(px / S * .012) - .5) + .03 * (vn(px / S * .05) - .5);
  // A smaller drawing ends before the paper does.
  float u = (px.x / R.x - .5) * COVER.x + CENTRE.x, side = PART < 1. ? smoothstep(.0, .12, min(u, 1. - u) + z) : 1.;
  return side * mix(1., smoothstep(.015, .17, min(d.x, 1. - q.y) + z), FRAME) * smoothstep(.0, .13, q.y + z);
}
float erased(vec2 px) {
  vec2 q = at(px);
  float n = .35 * (vn(px / S * .03) - .5), a = 0.;
  for (int i = 0; i < 4; i++) if (E[i].z > 0.) a = max(a, 1. - smoothstep(.7, 1.05, length((q - E[i].xy) / E[i].zw) + n));
  return a;
}
float certain(vec2 px) {
  float c = surface(px).a * edgeMask(px);
  return REACH > 0. ? .62 * smoothstep(REACH, 1., c) : c;
}
float tone(vec2 px) {
  float v = surface(px).r, d = NEG > .5 ? max(v * .98 - .12, 0.) : 1. - v;
  return clamp((d - .1) * 1.12 * GAIN, 0., 1.);
}

// One layer of strokes in the direction an, sp apart and len long, where the tone is darker than lo.
float layer(vec2 px, float an, float sp, float len, float lo, float seed) {
  vec2 z = px / S;
  z += 60. * (vec2(vn(z * .011 + seed), vn(z * .011 + seed + 40.)) - .5);
  an += (h2(floor(z / vec2(210., 150.) + seed * .37)) - .5) * (.22 + 1.1 * WILD);
  float c = cos(an), s = sin(an);
  vec2 q = vec2(c * px.x + s * px.y, -s * px.x + c * px.y) / S;
  q.y += (vn(q * vec2(.012, .03) + seed) - .5) * sp * (1.4 + 7. * WILD);
  float row = floor(q.y / sp), x = q.x + h2(vec2(row, seed)) * len * 7., sg = floor(x / len), u = fract(x / len);
  float r = h2(vec2(row * 1.7 + seed, sg)), r2 = h2(vec2(sg, row + seed * 3.));
  float v = (fract(q.y / sp) - .5) + (r - .5) * (.35 + .9 * WILD) + (u - .5) * (r2 - .5) * (.5 + 2.6 * WILD);
  vec2 dir = vec2(c, s);
  float reach = min(len / 60., 1.);
  float d = tone(px + dir * (r - .5) * 16. * reach * S * (.5 + WILD)), k = certain(px + dir * (r2 - .5) * 20. * S);
  float am = smoothstep(lo, lo + .34, d + (r - .5) * .16) * smoothstep(.08, .6, k);
  float w = .13 + .2 * am + .05 * r;
  float a = smoothstep(w + .17, w - .09, abs(v)) * smoothstep(0., .1, u) * smoothstep(1., .62, u);
  return a * am * (.55 + .45 * r2);
}

// Contours stand where the distance, the direction or the material changes.
float edge(vec2 p, float o) {
  o = max(o, .9 * TEXEL.x / COVER.x * R.x);
  float z = depth(p), e = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 d = i == 0 ? vec2(1, 0) : i == 1 ? vec2(0, 1) : i == 2 ? vec2(.7, .7) : vec2(.7, -.7);
    float z1 = depth(p + d * o), z2 = depth(p - d * o);
    vec4 n1 = shape(p + d * o), n2 = shape(p - d * o);
    e = max(e, smoothstep(.01, .045, abs(z1 + z2 - 2. * z) / max(min(z1, z2), .1)));
    e = max(e, .62 * smoothstep(.7, 1.3, 2. * length(n1.xyz - n2.xyz)));
    e = max(e, .6 * smoothstep(.3, .9, 255. * abs(n1.a - n2.a)));
  }
  return e;
}

// Even lines in the direction an, sp apart, each w of that wide.
float rule(vec2 px, float an, float sp, float w, float shake) {
  vec2 z = px / S;
  float y = -sin(an) * z.x + cos(an) * z.y;
  y += (vn(z * .02 + an) - .5) * sp * shake + (vn(z * .11 + an) - .5) * sp * .3 * shake;
  float soft = .75 / (sp * S);
  return smoothstep(w * .5 + soft, w * .5 - soft, abs(fract(y / sp) - .5));
}
float dots(vec2 px, float an, float sp, float t) {
  vec2 z = mat2(cos(an), -sin(an), sin(an), cos(an)) * (px / S) / sp;
  float r = sqrt(clamp(t, 0., 1.)) * .72, soft = 1. / (sp * S);
  return t < .03 ? 0. : smoothstep(r + soft, r - soft, length(fract(z) - .5));
}
float steps(float t, float n) { return (smoothstep(.13, .16, t + n) + smoothstep(.33, .36, t + n) + smoothstep(.57, .6, t + n) + smoothstep(.79, .82, t + n)) * .25; }

/** What the other techniques put on the paper in place of strokes of a pencil. */
float laid(vec2 px, float d, float an, bool far) {
  vec2 s = px / S;
  float thin = 1. / DENS;
  if (MED < 1.5) // pen: thin lines, crossed where it is darker
    return max(max(rule(px, an, 7. * thin, .2 + .12 * d, .8 + WILD) * step(.16, d), rule(px, an + .85, 7. * thin, .22, .8 + WILD) * step(.4, d)), max(rule(px, an - .7, 5.6 * thin, .3, .8 + WILD) * step(.62, d), step(.84, d)));
  if (MED < 2.5) { // woodcut: what is left standing between the cuts grows with the dark
    float n = .22 * (vn(s * vec2(.05, .16)) - .5);
    float w = smoothstep(.1, .78, d + n * .5);
    return d + n < .1 ? 0. : max(rule(px, an, 11. * thin, w, 1.1 + 1.6 * WILD), step(.74, d + n));
  }
  if (MED < 3.5) // wash: only the deepest dark is ink, the rest is colour
    return .8 * smoothstep(.68, .74, d + .16 * (vn(s * .025) - .5)) + .12 * smoothstep(.3, .5, d);
  if (MED < 4.5) // charcoal: broad and dusty
    return clamp(1.25 * smoothstep(.06, .85, d + .25 * (vn(s * vec2(.03, .05)) - .5) * (.6 + WILD)), 0., 1.);
  if (MED < 5.5) return dots(px, .4, 7.5 * thin, smoothstep(.22, .95, d)); // print
  if (MED < 6.5) { // glow: lines of light that follow the shape
    float lift = far ? 0. : 26. / max(depth(px), .35);
    float y = s.y + lift, w = .1 + .55 * d;
    return smoothstep(w * .5 + .12, w * .5 - .12, abs(fract(y / (6.5 * thin)) - .5)) * smoothstep(.03, .2, d);
  }
  return .7 * rule(px, .785, 9. * thin, .13, .05) * step(.45, d) + .6 * rule(px, -.785, 9. * thin, .13, .05) * step(.72, d); // plan
}

void main() {
  vec2 px = gl_FragCoord.xy, q = px / R, s = px / S;
  vec4 a = surface(px), b = shape(px);
  float red = a.g, k = certain(px), x = erased(px), d = tone(px);
  bool far = depth(px) > FAR - .5;
  bool skin = !far && abs(b.a * 255. - 2.) < .5;
  vec3 n = b.xyz * 2. - 1.;
  float an = TURN + (far ? .62 : skin ? 1.02 : abs(n.y) > (abs(b.a * 255. - 3.5) > 2. ? .84 : .62) ? .16 : abs(n.x) > abs(n.z) ? 1.22 : .86);

  // Skin is drawn with finer and shorter strokes than everything else.
  float sp = (skin ? 4.3 : 6.2) / DENS, len = skin ? .55 : 1.;
  float left = 1.;
  left *= 1. - .62 * layer(px, an, sp, 95. * len, .12, 1.);
  left *= 1. - .6 * layer(px, an + .09, sp * .83, 70. * len, .3, 2.);
  left *= 1. - .62 * layer(px, an + .62, sp * .9, 64. * len, .5, 3.);
  left *= 1. - .66 * layer(px, an - .5, sp * .72, 52. * len, .68, 4.);
  left *= 1. - .7 * layer(px, an + .22, sp * .5, 40. * len, .82, 5.);
  float g = 1. - left;
  float held = d * smoothstep(.12, .6, k);
  if (MED > .5) g = laid(px, held, an, far) * smoothstep(.1, .45, k);
  float rubbed = MED > .5 && abs(MED - 4.) > .5 ? 0. : d * (.35 + .65 * vn(s * .02)) * smoothstep(.1, .7, k);
  g = 1. - (1. - g) * (1. - SMUDGE * rubbed * .75);

  // The contour is drawn twice, never quite on the same place.
  float settled = smoothstep(0., .55, k), loose = (skin ? .45 : 1.) * STEADY * S;
  vec2 j1 = (vec2(vn(s * .016), vn(s * .016 + 31.)) - .5) * (5. + 16. * WILD) * mix(2.2, 1., k) * loose;
  vec2 j2 = (vec2(vn(s * .021 + 77.), vn(s * .021 + 53.)) - .5) * (10. + 26. * WILD) * mix(1.8, 1., k) * loose;
  float pr = .45 + .55 * vn(s * .013 + 5.);
  float e = max(edge(px + j1, 1.25 * S) * pr, .6 * edge(px + j2, .9 * S) * (1.15 - pr));
  e *= mix(.34 * smoothstep(0., .06, a.a) * edgeMask(px), 1., settled);
  // A burin, a pen and a light know no half pressure.
  if (MED > .5 && MED < 2.5 || MED > 4.5) e = smoothstep(.2, .5, e); else if (MED > 2.5 && MED < 3.5) e *= .7;
  g = 1. - (1. - g) * (1. - .92 * e);

  // Lines the scene asks for, such as eyes, mouths, seams and grain.
  vec2 j3 = (vec2(vn(s * .02 + 11.), vn(s * .02 + 91.)) - .5) * (1.6 + 9. * WILD) * S * STEADY;
  float ink = max(surface(px + j3).b, .5 * surface(px - j3 * 1.3).b) * settled;
  g = 1. - (1. - g) * (1. - .96 * ink * (.78 + .22 * vn(s * .09)));

  // The eraser leaves a grey smear and a ghost of the contour.
  float smear = vn(vec2(s.x * .012 + s.y * .006, s.y * .07 - s.x * .03));
  g = mix(g, .15 * e + .16 * ink + .07 + .17 * smear * d + .05 * vn(s * .05), x);

  // Where the world is not settled, the drawing still consists of the words it is made from.
  float kk = certain(px + (vec2(vn(s * .03), vn(s * .03 + 8.)) - .5) * 50. * S);
  float band = smoothstep(.02, .16, kk) * (1. - smoothstep(.3, .6, kk)), low = smoothstep(BOT * .9, BOT + .04, q.y);
  float word = texture(WORDS, q).r;
  float faint = .055 * smoothstep(0., .05, 1. - kk) * (1. - smoothstep(.02, .3, kk));
  float said = word * TOK * low * (1. - x) * max(band * (.3 + .36 * d), faint);
  g = max(g * (1. - .55 * TOK * band * low), said);

  // Paper with its grain, stains and light.
  float grain = .5 * vn(s * .55) + .32 * vn(s * 1.1) + .18 * h2(floor(px));
  float dark = g * PRESS;
  float rough = MED < .5 ? .85 : MED < 1.5 ? .12 : MED < 2.5 ? .4 : MED < 3.5 ? .35 : MED < 4.5 ? 1. : MED < 6.5 ? .08 : .5;
  dark *= mix(1., smoothstep(.1, MED > 3.5 && MED < 4.5 ? .95 : .72, grain + dark * .62), rough);
  vec3 paper = PAPER * (.975 + .03 * vn(s * .004) + .022 * (grain - .5) + .012 * vn(s * vec2(.02, .5)));
  if (WASH > 0.) {
    float n = .2 * (vn(s * .012) - .5) + .07 * (vn(s * .06) - .5), edge0 = edgeMask(px), in_ = smoothstep(.02, .3, k) * edge0, area;
    if (MED > 1.5 && MED < 2.5) { vec2 off = px + vec2(4., -3.) * S; area = smoothstep(.2, .23, tone(off) * smoothstep(.1, .5, certain(off)) + n * .4); } // a second block, never quite in place
    else if (MED > 2.5 && MED < 3.5) { float t = held + n, a1 = steps(t, 0.); area = .12 * in_ + .88 * a1 + .22 * clamp(steps(t, .02) - steps(t, -.012), 0., .25) * 4.; } // colour gathers at the rim of a puddle
    else if (MED > 4.5 && MED < 5.5) area = dots(px + vec2(2.5, 1.5) * S, 1.2, 7.5 / DENS, .12 * in_ + .8 * smoothstep(.05, .6, held));
    else area = (.2 + .8 * smoothstep(.05, .7, held + n)) * in_;
    if (far) area = max(area, .5 * (.55 + .45 * smoothstep(.1, .9, q.y) + n) * in_ * (MED > 1.5 && MED < 2.5 ? 0. : 1.));
    paper = mix(paper, TINT * (.97 + .06 * grain), clamp(area * WASH * (1. - x), 0., 1.));
  }
  if (MED > 6.5) { // the grid of a drawing board
    vec2 gr = abs(fract(s / 32.) - .5), big = abs(fract(s / 160.) - .5);
    paper = mix(paper, GRAPH, .1 * smoothstep(.5 - .8 / (32. * S), .5, max(gr.x, gr.y)) + .12 * smoothstep(.5 - .9 / (160. * S), .5, max(big.x, big.y)));
  }
  if (STAIN > 0.) {
    float f = vn(s * .0035 + 3.) * .6 + vn(s * .011) * .3 + vn(s * .04) * .1;
    vec2 rim = min(q, 1. - q);
    paper *= 1. - STAIN * (.42 * smoothstep(.16, 0., min(rim.x, rim.y) + .12 * (f - .5)) + .22 * smoothstep(.55, .75, f));
  }
  vec2 toLamp = (at(px) - LAMP) * vec2(1.78, 1.);
  paper = mix(paper, paper * vec3(1.05, 1., .8) + vec3(.02, .01, -.02), GLOW * exp(-dot(toLamp, toLamp) * 7.));
  vec3 c = mix(paper, GRAPH * (.85 + .3 * grain), clamp(max(dark, said * .95), 0., 1.));

  // The second colour, used only for blood, fire and what the scene marks.
  float hot = smoothstep(.6, 1., a.r);
  vec3 chalk = mix(ACC, ACC * vec3(1.25, 2.3, 1.4) + vec3(.08, .06, 0.), hot * step(.5, red));
  float strokes = .5 + .5 * max(layer(px, .9, 5., 60., -.3, 11.), layer(px, 1.15, 4.2, 44., -.3, 12.));
  float ra = red * (1. - x) * edgeMask(px) * smoothstep(0., .4, a.a) * clamp(strokes * smoothstep(.05, .6, grain + .35 * strokes), 0., 1.);
  c = mix(c, chalk * (1. - .55 * dark * (1. - hot)), clamp(ra * 1.05, 0., .96));

  for (int i = 0; i < 2 && SNOW > 0.; i++) {
    vec2 gq = s / (44. + float(i) * 38.) + float(i) * 7.3, id = floor(gq);
    float rr = .035 + .05 * h2(id + 3.), l = length((fract(gq) - .15 - .7 * vec2(h2(id), h2(id + 9.1))) * vec2(1., .85));
    if (h2(id + 5.) > 1. - .5 * SNOW) c = mix(c, paper * 1.01, .92 * smoothstep(rr * 1.25, rr * .7, l));
  }
  if (x > .3) { // crumbs of the eraser
    vec2 gq = s / 19., id = floor(gq);
    float l = length((fract(gq) - vec2(h2(id), h2(id + 4.))) * vec2(1., 2.2));
    if (h2(id + 8.) > .86) c = mix(c, GRAPH * 1.9, .55 * smoothstep(.1, .06, l));
  }
  O = vec4(c, 1);
}`;

const luminance = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
const css = ([r, g, b], alpha = 1) => `rgba(${[r, g, b].map((v) => Math.round(v * 255)).join(',')},${alpha})`;
const strokeScale = (height) => Math.max(height / 1080, 0.72);

/** The words a drawing grows out of, set as one running text over the whole sheet. */
function setWords(context, width, height, text) {
  const S = strokeScale(height);
  context.font = `${15 * S}px ${MONO}`;
  const line = 21 * S;
  const columns = Math.ceil(width / context.measureText('m').width) + 1;
  const running = `${text.replace(/\s+/g, ' ').trim().slice(0, 4000)} `;
  if (!running.trim()) return;
  const rows = Math.ceil(height / line) + 1;
  const all = running.repeat(Math.ceil((columns * rows) / running.length) + 1);
  for (let y = 0; y < rows; y++) context.fillText(all.slice(y * columns, (y + 1) * columns), 0, y * line + 14 * S);
}

/** What stands there when a drawing cannot be made: the paper and its words. */
export function sheet(canvas, style, words = '') {
  const st = { ...DEFAULT, ...style };
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = css(st.paper);
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = css(st.graphite, 0.16);
  setWords(context, canvas.width, canvas.height, words);
}

/** Splits a computed scene into its header and its three layers. */
export function unpack(buffer) {
  const head = new Float32Array(buffer, 0, HEADER);
  const [version, width, height] = head;
  const count = width * height;
  if (version !== 1 || buffer.byteLength !== HEADER * 4 + count * 10) throw new Error('not a computed scene');
  let at = HEADER * 4;
  const take = (Kind, bytes) => {
    const part = new Kind(buffer, at, (count * bytes) / Kind.BYTES_PER_ELEMENT);
    at += count * bytes;
    return part;
  };
  return {
    width, height, far: head[3], snow: head[4], gain: head[5], lamp: [head[6], head[7]], centre: [head[8], head[9]], main: [...head.slice(10, 14)],
    depth: take(Uint16Array, 2), surface: take(Uint8Array, 4), shape: take(Uint8Array, 4),
  };
}

function compile(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join('\n');
    throw new Error(`drawing program: ${log || gl.getProgramInfoLog(program)}`);
  }
  return program;
}

function texture(gl, filter) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [name, value] of [['MIN_FILTER', filter], ['MAG_FILTER', filter], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) {
    gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${name}`], value);
  }
  return t;
}

/** One drawing program for all pictures. It draws on a canvas of its own, which is then copied. */
export function createPencil() {
  const own = document.createElement('canvas');
  const gl = own.getContext('webgl2', { antialias: false, depth: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('no WebGL 2');
  let lost = false;
  own.addEventListener('webglcontextlost', (event) => { event.preventDefault(); lost = true; });
  const program = compile(gl);
  gl.useProgram(program);
  const places = new Map();
  const place = (name) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name);
  };
  const scenes = new Map(); // the scenes used last stay on the graphics card
  const paperWithWords = document.createElement('canvas');
  const wordTexture = texture(gl, gl.LINEAR);
  let wordsNow = null;

  function load(name, scene) {
    // A scene that moves renders its three layers itself, in the same graphics context and anew for every picture.
    if (scene.render) {
      const layers = scene.render(gl);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(program);
      layers.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      return;
    }
    let set = scenes.get(name);
    scenes.delete(name);
    if (!set) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      const { width: w, height: h } = scene;
      set = [texture(gl, gl.LINEAR)];
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.HALF_FLOAT, scene.depth);
      for (const layer of [scene.surface, scene.shape]) {
        set.push(texture(gl, gl.LINEAR));
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, layer);
      }
    }
    scenes.set(name, set);
    if (scenes.size > KEPT) {
      const [oldest, textures] = scenes.entries().next().value;
      textures.forEach((t) => gl.deleteTexture(t));
      scenes.delete(oldest);
    }
    set.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
  }

  function loadWords(width, height, text) {
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, wordTexture);
    const key = `${width} ${height} ${text}`;
    if (key === wordsNow) return;
    paperWithWords.width = width;
    paperWithWords.height = height;
    const context = paperWithWords.getContext('2d');
    context.fillStyle = '#000';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#fff';
    setWords(context, width, height, text);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paperWithWords);
    wordsNow = key;
  }

  function draw(canvas, name, scene, style, words = '') {
    const { width: W, height: H } = canvas;
    const st = { ...DEFAULT, ...style };
    if (own.width !== W) own.width = W;
    if (own.height !== H) own.height = H;
    load(name, scene);
    loadWords(W, H, words);
    ['DEPTH', 'SURFACE', 'SHAPE', 'WORDS'].forEach((n, i) => gl.uniform1i(place(n), i));

    const wide = W / H / (scene.width / scene.height);
    const cover = [Math.min(1, wide), Math.min(1, 1 / wide)];
    const centre = scene.centre.map((v, i) => Math.min(Math.max(v, cover[i] / 2), 1 - cover[i] / 2));
    if (st.part < 1) { centre[1] += cover[1] / 2 * (1 - 1 / st.part); cover[0] /= st.part; cover[1] /= st.part; }
    for (const [n, v] of [['R', [W, H]], ['TEXEL', [1 / scene.width, 1 / scene.height]], ['COVER', cover], ['CENTRE', centre], ['LAMP', scene.lamp]]) gl.uniform2fv(place(n), v);
    const numbers = {
      S: strokeScale(H), FAR: scene.far, SNOW: scene.snow, GAIN: scene.gain, NEG: luminance(st.graphite) > luminance(st.paper) ? 1 : 0,
      PRESS: st.pressure, DENS: st.density, WILD: st.wild, TURN: st.turn, SMUDGE: st.smudge, STAIN: st.stain, GLOW: st.glow,
      FRAME: st.frame, BOT: Math.max(st.bottom, 1 - st.part), PART: st.part, TOK: words ? st.tokens : 0, STEADY: st.steady, REACH: st.reach, MED: Math.max(0, MEDIA.indexOf(st.medium)), WASH: st.wash,
    };
    for (const [n, v] of Object.entries(numbers)) gl.uniform1f(place(n), v);
    gl.uniform3fv(place('PAPER'), st.paper);
    gl.uniform3fv(place('GRAPH'), st.graphite);
    gl.uniform3fv(place('ACC'), st.accent);
    gl.uniform3fv(place('TINT'), st.tint);
    const spots = new Float32Array(16);
    (st.erase === true ? [scene.main] : st.erase || []).slice(0, 4).forEach((e, i) => spots.set(e, i * 4));
    gl.uniform4fv(place('E[0]'), spots);

    gl.viewport(0, 0, W, H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (lost || gl.isContextLost()) throw new Error('graphics context lost');
    canvas.getContext('2d').drawImage(own, 0, 0);
  }

  return { draw, get lost() { return lost || gl.isContextLost(); } };
}
