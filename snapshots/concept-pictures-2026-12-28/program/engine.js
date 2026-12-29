export const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform vec2 R; uniform sampler2D T; 
layout(location=0) out vec4 A; layout(location=1) out vec4 B;
float h1(float n){return fract(sin(n)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-mix(r1,r2,h);}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float cyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float cone(vec3 p,float r1,float r2,float h){ // y from 0 to h
  float y=clamp(p.y/h,0.,1.);float r=mix(r1,r2,y);float d=(length(p.xz)-r)*.85;return max(d,max(-p.y,p.y-h));}
float tor(vec3 p,float R1,float r){return length(vec2(length(p.xz)-R1,p.y))-r;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float skull(vec3 p){ // front is +z, size about .1
  float d=ell(p-vec3(0,.02,-.015),vec3(.082,.088,.1));
  d=smin(d,box(p-vec3(0,-.055,.035),vec3(.04,.036,.042),.02),.03);
  d=smin(d,cap(p,vec3(-.062,-.02,.045),vec3(.062,-.02,.045),.018,.018),.02);
  vec3 q=vec3(abs(p.x),p.yz);
  d=smax(d,-ell(q-vec3(.034,.004,.085),vec3(.023,.022,.045)),.012);
  d=smax(d,-ell(p-vec3(0,-.033,.09),vec3(.011,.019,.03)),.008);
  d=max(d,-box(p-vec3(0,-.071,.08),vec3(.034,.0025,.02),.001));
  d=max(d,-box(vec3(mod(p.x+.006,.012)-.006,p.y+.071,p.z-.082),vec3(.0012,.013,.02),.0005));
  return d;}
float head(vec3 p,float beard,float gaunt){ // front +z, y center eyes, scale 1 = .12
  float d=ell(p-vec3(0,.03,-.01),vec3(.079,.104,.1));
  d=smin(d,ell(p-vec3(0,-.055,.022),vec3(.052,.06,.062)),.045);
  vec3 q=vec3(abs(p.x),p.yz);
  d=smin(d,ell(q-vec3(.047,-.022,.06),vec3(.022,.018,.02)),.03);
  d=smax(d,-ell(q-vec3(.048,-.058,.066),vec3(.02,.03,.02)*(.6+gaunt)),.03);
  d=smax(d,-ell(q-vec3(.031,.006,.096),vec3(.021,.014,.022)),.016);
  d=smin(d,length(q-vec3(.031,.004,.071))-.0135,.004);
  d=smin(d,cap(q,vec3(.012,.027,.088),vec3(.05,.024,.074),.0075,.005),.012);
  d=smin(d,cap(p,vec3(0,.018,.088),vec3(0,-.024,.112),.008,.0125),.012);
  d=smin(d,ell(q-vec3(.011,-.028,.1),vec3(.008,.007,.01)),.006);
  d=smax(d,-ell(p-vec3(0,-.056,.088),vec3(.023,.0022,.02)),.004);
  d=smin(d,ell(p-vec3(0,-.063,.078),vec3(.018,.0055,.009)),.007);
  d=smin(d,length(p-vec3(0,-.092,.062))-.014,.02);
  return d;}
float beardf(vec3 p,float b){vec3 q=vec3(abs(p.x),p.yz);float d=ell(p-vec3(0,-.1-.03*b,.06),vec3(.047,.07*b+.012,.034));d=smin(d,cap(q,vec3(.03,-.075,.062),vec3(.066,-.03,.02),.016,.01),.02);d=min(d,cap(q,vec3(.004,-.045,.104),vec3(.034,-.058,.08),.0085,.004));d=max(d,-ell(p-vec3(0,-.0585,.1),vec3(.017,.0055,.03)));return d+.0022*sin(p.x*330.+sin(p.y*50.)*2.);}
float folds(vec3 p,float n,float a,float s){float an=atan(p.x,p.z);return a*(sin(an*n+s+p.y*1.3)+.5*sin(an*n*2.3+s*2.+p.y*2.));}
// a standing cloaked person, feet at origin, facing +z, height about 1.7. x cloth, y skin
vec2 body(vec3 p,float s,float w){
  float y=clamp(p.y/1.45,0.,1.);
  float f=folds(p,7.,.022*(1.-y)+.004,s);
  float d=cone(p,.36*w,.13*w,1.44)*.9+f;
  d=smin(d,ell(p-vec3(0,1.3,0),vec3(.235*w,.13,.145)),.09);
  return vec2(d,1.);}
float hat(vec3 p,float brim){ p.yz*=rot(-.09); float d=smin(max(length(p.xz)-brim-.012*sin(atan(p.x,p.z)*3.+1.),abs(p.y+.09*dot(p.xz,p.xz)/(brim*brim)*.5)-.007),cone(p,.093,.07,.13)-.008,.03);return d*.8;}
float hood(vec3 p){float o=ell(p-vec3(0,.02,-.015),vec3(.118,.145,.13));o=smin(o,ell(p-vec3(0,-.14,-.03),vec3(.15,.1,.12)),.06);o+=.006*sin(p.y*50.+p.x*20.);return smax(o,-ell(p-vec3(0,-.01,.11),vec3(.078,.108,.12)),.02);}
float hand(vec3 p){float d=box(p,vec3(.032,.014,.042),.012);for(int i=0;i<4;i++){float x=(float(i)-1.5)*.0165;d=smin(d,cap(p,vec3(x,0,.036),vec3(x*1.15,-.012,.092-abs(x)*.5),.0085,.007),.006);}d=smin(d,cap(p,vec3(.03,0,.0),vec3(.056,-.008,.045),.01,.008),.01);return d;}
vec2 map(vec3 p);
vec3 nor(vec3 p,float e){vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x);}
float shadow(vec3 p,vec3 l,float k){vec3 d=l-p;float L=length(d);d/=L;float t=.012,r=1.;for(int i=0;i<60;i++){float h=map(p+d*t).x;r=min(r,k*h/t);if(r<.005||t>L-.06)break;t+=clamp(h,.008,.25);}return clamp(r,0.,1.);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<=5;i++){float d=.035*float(i);s+=w*(d-map(p+n*d).x);w*=.75;}return clamp(1.-3.*s,0.,1.);}
`;
export const MAIN = `
uniform vec3 CAM,TGT; uniform float FOV;
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y; vec3 f=normalize(TGT-CAM),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  vec3 rd=normalize(uv.x*r+uv.y*u+FOV*f),p; float t=.05; vec2 h; bool hit=false;
  for(int i=0;i<STEPS;i++){p=CAM+rd*t;h=map(p);if(h.x<.0006*t){hit=true;break;}t+=h.x*.85;if(t>FAR)break;}
  if(!hit){vec4 s=sky(rd,uv);A=vec4(s.x,FAR,s.y,SKYC);B=vec4(0);return;}
  vec3 n=nor(p,.0009*max(t,.6)); vec2 L=light(p,n,rd,h.y); 
  A=vec4(L.x,t,h.y+L.y*.01,CERT(p,h.y));B=vec4(n,0.);
}`;
export function render(canvas, scene, tex) {
  const certGlsl = (scene.cert ?? 'float CERT(vec3 p,float m){return 1.;}') + `\nconst float SKYC=${(scene.skyCert ?? .8).toFixed(3)};\n`;
  const W = canvas.width, H = canvas.height, gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); gl.getExtension('EXT_color_buffer_float'); 
  const vs = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
  const prog = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const mk = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
  const a = mk(), b = mk(), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  const tt = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tt); if (tex) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const p = prog(COMMON + `const float FAR=${(scene.far ?? 30).toFixed(1)};const int STEPS=${scene.steps ?? 200};\n` + scene.glsl + certGlsl + MAIN), u = (pr, n) => gl.getUniformLocation(pr, n);
  gl.useProgram(p); gl.viewport(0, 0, W, H); gl.uniform2f(u(p, 'R'), W, H); gl.uniform3fv(u(p, 'CAM'), scene.cam); gl.uniform3fv(u(p, 'TGT'), scene.target); gl.uniform1f(u(p, 'FOV'), scene.fov); gl.uniform1i(u(p, 'T'), 2);
  gl.enable(gl.SCISSOR_TEST); const n = 12; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { gl.scissor(Math.floor(W * i / n), Math.floor(H * j / n), Math.ceil(W / n) + 1, Math.ceil(H / n) + 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); } gl.disable(gl.SCISSOR_TEST);
  const out = []; for (const i of [0, 1]) { gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); const d = new Float32Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, d); out.push(d); } return out;
}
