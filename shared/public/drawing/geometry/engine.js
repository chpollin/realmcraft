// Computes a scene: marches a ray through simple bodies for every point and stores what the pencil
// needs to know. Used only by shared/draw.mjs, never by the page.
import { SHAPES } from './shapes.js';

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0, 1);
}`;

// A scene supplies map (distance, material), light (light, red), sky (light, red) and CERT (certainty).
// light may set INK, the darkness of a line drawn at this point.
const MAIN = `
void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * R) / R.y;
  vec3 f = normalize(TGT - CAM), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f);
  vec3 rd = normalize(uv.x * r + uv.y * u + FOV * f), p;
  float t = .05;
  vec2 h;
  bool hit = false;
  for (int i = 0; i < STEPS; i++) {
    p = CAM + rd * t;
    h = map(p);
    if (h.x < .0006 * t) { hit = true; break; }
    t += h.x * .85;
    if (t > FAR) break;
  }
  if (!hit) {
    vec4 s = sky(rd, uv);
    SURFACE = vec4(s.x, clamp(s.y, 0., 1.), INK, SKYC);
    SHAPE = vec4(.5, .5, .5, 0.);
    DEPTH = vec4(FAR);
    return;
  }
  PX = t / (FOV * R.y);
  vec3 n = nor(p, .0009 * max(t, .6));
  vec2 l = light(p, n, rd, h.y);
  SURFACE = clamp(vec4(l.x, l.y, INK, CERT(p, h.y)), 0., 1.);
  SHAPE = vec4(n * .5 + .5, h.y / 255.);
  DEPTH = vec4(t);
}`;

const toHalf = (() => {
  const float = new Float32Array(1), bits = new Uint32Array(float.buffer);
  return (value) => { // positive numbers within the range of a half float are enough here
    float[0] = value;
    const exponent = ((bits[0] >>> 23) & 255) - 112;
    return exponent <= 0 ? 0 : exponent >= 31 ? 0x7bff : (exponent << 10) | ((bits[0] & 0x7fffff) >>> 13);
  };
})();

export async function compute(scene, width, height) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: false });
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float buffers');
  const attach = (format, i) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
  };
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  [gl.RGBA8, gl.RGBA8, gl.RGBA32F].forEach(attach);
  gl.drawBuffers([0, 1, 2].map((i) => gl.COLOR_ATTACHMENT0 + i));

  const people = scene.people ?? [];
  const source = `${SHAPES(people.length)}
const float FAR = ${(scene.far ?? 30).toFixed(1)}, SKYC = ${(scene.skyCert ?? 0.8).toFixed(3)};
const int STEPS = ${scene.steps ?? 200};
${scene.glsl}
${scene.cert ?? 'float CERT(vec3 p, float m) { return 1.; }'}
${MAIN}`;
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, source]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      const line = Number(/ERROR: \d+:(\d+)/.exec(log)?.[1]);
      throw new Error(`${log}\n${line ? text.split('\n')[line - 1] : ''}`);
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const place = (n) => gl.getUniformLocation(program, n);
  gl.viewport(0, 0, width, height);
  gl.uniform2f(place('R'), width, height);
  gl.uniform3fv(place('CAM'), scene.cam);
  gl.uniform3fv(place('TGT'), scene.target);
  gl.uniform1f(place('FOV'), scene.fov);
  if (people.length) gl.uniform4fv(place('PEOPLE[0]'), new Float32Array(people.flat(2)));

  // Tile by tile, so that the computer stays usable.
  gl.enable(gl.SCISSOR_TEST);
  const tiles = 12, w = Math.ceil(width / tiles), h = Math.ceil(height / tiles);
  for (let i = 0; i < tiles * tiles; i++) {
    gl.scissor((i % tiles) * w, Math.floor(i / tiles) * h, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
    if (i % 24 === 0) await new Promise((done) => setTimeout(done));
  }

  const count = width * height, out = new ArrayBuffer(64 + count * 10);
  const main = scene.main ?? [0.5, 0.6, 0.16, 0.26], centre = scene.centre ?? [0.5, 0.5], lamp = scene.lightUv ?? [0.5, 0.5];
  new Float32Array(out, 0, 16).set([1, width, height, scene.far ?? 30, scene.snow ?? 0, scene.gain ?? 1, ...lamp, ...centre, ...main]);
  const depth = new Float32Array(count * 4), half = new Uint16Array(out, 64, count);
  gl.readBuffer(gl.COLOR_ATTACHMENT2);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, depth);
  for (let i = 0; i < count; i++) half[i] = toHalf(depth[i * 4]);
  [0, 1].forEach((i) => {
    gl.readBuffer(gl.COLOR_ATTACHMENT0 + i);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(out, 64 + count * (2 + 4 * i), count * 4));
  });
  return out;
}
