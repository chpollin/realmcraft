// Puts a scene together from its parts:
//   people   made by cast() or person()
//   things   GLSL that adds bodies to d, with the point p and a free vector q
//   lines    GLSL that may set INK (drawn lines) and red (blood, fire), with p, n and the material m
//   light    GLSL expression for the light at p with the normal n
//   parts    GLSL functions the others use
export const scene = ({ people = [], parts = '', things = '', lines = '', light = '.8', sky = 'vec4(1., 0., 0., 0.)', ...rest }) => ({
  far: 14, skyCert: 0, ...rest, people,
  glsl: `${parts}
vec2 map(vec3 p) {
  vec2 d = people(p);
  vec3 q = p;
  ${things}
  return d;
}
vec2 light(vec3 p, vec3 n, vec3 rd, float m) {
  if (m > 3.5 && m < 4.5) return vec2(1.);
  float red = 0.;
  peopleLines(p, m);
  ${lines}
  float a = ${light};
  return vec2(shade(a, m), red);
}
vec4 sky(vec3 rd, vec2 uv) { return ${sky}; }`,
});

/** Certainty that falls from `inner` to `outer` metres away from a point, for places that end in words. */
export const near = (x, y, z, inner, outer, stretch = 'vec3(1)') => `smoothstep(${outer.toFixed(2)}, ${inner.toFixed(2)}, length((p - vec3(${x}, ${y}, ${z})) * ${stretch}))`;
