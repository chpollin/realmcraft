// The RealmCraft drawing style. A style is a set of numbers and colours, so a game can change it round by round without touching code.
export const DEFAULT = { paper: [.957, .943, .91], graphite: [.17, .17, .185], accent: [.70, .17, .10], pressure: .82, density: 1, wild: .25, turn: 0, smudge: .35, stain: 0, glow: 0, frame: 1, bottom: .2, tokens: 1, steady: 1, reach: 0, negative: 0, erase: [[0, 0, 0, 0], [0, 0, 0, 0]] };
const FS = `#version 300 es
precision highp float; uniform vec2 R; uniform sampler2D GA,GB; uniform float FARF,PRESS,DENS,WILD,TURN,SMUDGE,STAIN,GLOW,FRAME,SNOW,GAIN; uniform vec3 PAPER,GRAPH,ACC; uniform vec4 E1,E2; uniform vec2 LIGHTUV; uniform sampler2D TXT; uniform float BOT,TOK,STEADY,REACH,NEG; out vec4 O;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float S; vec4 A(vec2 p){return texture(GA,clamp(p,vec2(1),R-1.)/R);} vec4 B(vec2 p){return texture(GB,clamp(p,vec2(1),R-1.)/R);}
float edgeMask(vec2 px){vec2 q=px/R;q.y=(q.y-BOT)/(1.-BOT);vec2 d=min(q,1.-q)*vec2(R.x/R.y,1.);float m=min(d.x,1.-q.y),z=.09*(vn(px/S*.012)-.5)+.03*(vn(px/S*.05)-.5);return mix(1.,smoothstep(.015,.17,m+z),FRAME)*smoothstep(.015,.15,q.y+z);}
float er(vec2 px){vec2 q=px/R;float n=.35*(vn(px/S*.03)-.5);float a=0.;if(E1.z>0.)a=max(a,1.-smoothstep(.7,1.05,length((q-E1.xy)/E1.zw)+n));if(E2.z>0.)a=max(a,1.-smoothstep(.7,1.05,length((q-E2.xy)/E2.zw)+n));return a;}
float cer(vec2 px){vec4 a=A(px);float c=clamp(a.w,0.,1.)*edgeMask(px);return REACH>0.?.62*smoothstep(REACH,1.,c):c;}
float tone(vec2 px){float v=clamp(A(px).x,0.,1.),d=NEG>.5?max(v*.98-.12,0.):1.-v;return clamp((d-.1)*1.12*GAIN,0.,1.);}
float layer(vec2 px,float an,float sp,float len,float lo,float seed){
  {vec2 z=px/S;z+=60.*(vec2(vn(z*.011+seed),vn(z*.011+seed+40.))-.5);an+=(h2(floor(z/vec2(210.,150.)+seed*.37))-.5)*(.22+1.1*WILD);}float c=cos(an),s=sin(an);vec2 q=vec2(c*px.x+s*px.y,-s*px.x+c*px.y)/S;
  q.y+=(vn(q*vec2(.012,.03)+seed)-.5)*sp*(1.4+7.*WILD);
  float row=floor(q.y/sp),x=q.x+h2(vec2(row,seed))*len*7.,sg=floor(x/len),u=fract(x/len),r=h2(vec2(row*1.7+seed,sg)),r2=h2(vec2(sg,row+seed*3.));
  float v=(fract(q.y/sp)-.5)+(r-.5)*(.35+.9*WILD)+(u-.5)*(r2-.5)*(.5+2.6*WILD);
  vec2 dir=vec2(c,s);float d=tone(px+dir*(r-.5)*16.*S*(.5+WILD)),k=cer(px+dir*(r2-.5)*20.*S);
  float am=smoothstep(lo,lo+.34,d+(r-.5)*.16)*smoothstep(.08,.6,k);
  float w=.13+.2*am+.05*r;float a=smoothstep(w+.17,w-.09,abs(v))*smoothstep(0.,.1,u)*smoothstep(1.,.62,u);
  return a*am*(.55+.45*r2);}
float edge(vec2 p,float o){vec4 a=A(p);float e=0.;vec3 n0=B(p).xyz;for(int i=0;i<4;i++){vec2 d=i==0?vec2(1,0):i==1?vec2(0,1):i==2?vec2(.7,.7):vec2(.7,-.7);vec4 a1=A(p+d*o),a2=A(p-d*o);vec3 n1=B(p+d*o).xyz,n2=B(p-d*o).xyz;float dz=abs(a1.y+a2.y-2.*a.y)/max(min(a1.y,a2.y),.1);e=max(e,smoothstep(.01,.045,dz));e=max(e,.62*smoothstep(.7,1.3,length(n1-n2)));e=max(e,.6*step(.5,abs(floor(a1.z+.001)-floor(a2.z+.001))));}return e;}
void main(){vec2 px=gl_FragCoord.xy;S=R.y/1080.;vec2 q=px/R,s=px/S;vec4 a=A(px),b=B(px);
  float red=clamp(fract(a.z+.0001)*100.,0.,1.),k=cer(px),x=er(px),d=tone(px);bool far=a.y>FARF-.5;
  vec3 n=b.xyz;float an=far?.62:abs(n.y)>.62?.16:abs(n.x)>abs(n.z)?1.22:.86; an+=TURN;
  float sp=6.2/DENS;
  float g=0.;float ch=1.;
  ch*=1.-.62*layer(px,an,sp,95.,.12,1.);ch*=1.-.6*layer(px,an+.09,sp*.83,70.,.3,2.);ch*=1.-.62*layer(px,an+.62,sp*.9,64.,.5,3.);ch*=1.-.66*layer(px,an-.5,sp*.72,52.,.68,4.);ch*=1.-.7*layer(px,an+.22,sp*.5,40.,.82,5.);
  g=1.-ch; g=max(g,0.);
  float sm=d*(.35+.65*vn(s*.02))*smoothstep(.1,.7,k); g=1.-(1.-g)*(1.-SMUDGE*sm*.75);
  // contour drawn twice, never quite on the same place
  vec2 j1=(vec2(vn(s*.016),vn(s*.016+31.))-.5)*(5.+16.*WILD)*S*mix(2.2,1.,k)*STEADY,j2=(vec2(vn(s*.021+77.),vn(s*.021+53.))-.5)*(10.+26.*WILD)*S*mix(1.8,1.,k)*STEADY;
  float pr=.45+.55*vn(s*.013+5.);float e=max(edge(px+j1,1.25*S)*pr,.6*edge(px+j2,.9*S)*(1.15-pr));
  float em=smoothstep(.0,.55,k);float lone=smoothstep(.0,.06,a.w)*edgeMask(px);e*=mix(.34*lone,1.,em);
  g=1.-(1.-g)*(1.-.92*e);
  // eraser: the drawing is rubbed away, a grey smear and a ghost of the contour stay
  float sme=vn(vec2(s.x*.012+s.y*.006,s.y*.07-s.x*.03));
  g=mix(g,.13*e+.07+.17*sme*d+.05*vn(s*.05),x);
  // where the world is not settled, the drawing still consists of the words it is made from
  float kk=cer(px+(vec2(vn(s*.03),vn(s*.03+8.))-.5)*50.*S);float raw=clamp(a.w,0.,1.);float band=smoothstep(.02,.16,kk)*(1.-smoothstep(.3,.6,kk));float bot=smoothstep(BOT*.9,BOT+.05,q.y);
  float tk=texture(TXT,q).r;float ta=TOK*bot*(1.-x)*smoothstep(.93,.9,q.y)*max(band*(.3+.36*d),.055*smoothstep(.0,.05,1.-kk)*(1.-smoothstep(.02,.3,kk)));g=max(g*(1.-.55*TOK*band*bot),tk*ta);float txt=tk*ta;
  float gr=.5*vn(s*.55)+.32*vn(s*1.1)+.18*h2(floor(px));
  float gg=g*PRESS;gg*=mix(1.,smoothstep(.1,.72,gr+gg*.62),.85);
  vec3 paper=PAPER*(.975+.03*vn(s*.004)+.022*(gr-.5)+.012*vn(s*vec2(.02,.5)));
  if(STAIN>0.){float f=vn(s*.0035+3.)*.6+vn(s*.011)*.3+vn(s*.04)*.1;vec2 dd=min(q,1.-q);float br=smoothstep(.16,.0,min(dd.x,dd.y)+.12*(f-.5));paper*=1.-STAIN*(.42*br+.22*smoothstep(.55,.75,f));}
  float lg=exp(-dot((q-LIGHTUV)*vec2(R.x/R.y,1.),(q-LIGHTUV)*vec2(R.x/R.y,1.))*7.);paper=mix(paper,paper*vec3(1.05,1.,.8)+vec3(.02,.01,-.02),GLOW*lg);
  vec3 c=mix(paper,GRAPH*(.85+.3*gr),clamp(max(gg,txt*.95),0.,1.));
  // red chalk: only blood and fire
  float hot=smoothstep(.6,1.,a.x);vec3 ck=mix(ACC,ACC*vec3(1.25,2.3,1.4)+vec3(.08,.06,0.),hot*step(.5,red));
  float rs=.5+.5*max(layer(px,.9,5.,60.,-.3,11.),layer(px,1.15,4.2,44.,-.3,12.));float ra=red*(1.-x)*max(edgeMask(px),0.)*clamp(rs*smoothstep(.05,.6,gr+.35*rs),0.,1.);
  c=mix(c,ck*(1.-.55*gg*(1.-hot)),clamp(ra*1.05,0.,.96));
  if(SNOW>0.){for(int i=0;i<2;i++){float z=(44.+float(i)*38.);vec2 gq=s/z+float(i)*7.3,id=floor(gq);vec2 o=vec2(h2(id),h2(id+9.1));float rr=.035+.05*h2(id+3.);float l=length((fract(gq)-.15-.7*o)*vec2(1.,.85));if(h2(id+5.)>.5)c=mix(c,paper*1.01,.92*smoothstep(rr*1.25,rr*.7,l));}}
  if(x>.3){vec2 gq=s/19.,id=floor(gq);float l=length((fract(gq)-vec2(h2(id),h2(id+4.)))*vec2(1.,2.2));if(h2(id+8.)>.86)c=mix(c,GRAPH*1.9,.55*smoothstep(.1,.06,l));}
  O=vec4(c,1);}`;
export function draw(canvas, W, H, a, b, scene, style, words) {
  const st = { ...DEFAULT, ...style }, gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true }), vs = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}', p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); gl.useProgram(p);
  [a, b].forEach((d, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, H, 0, gl.RGBA, gl.FLOAT, d); for (const k of ['MIN_FILTER', 'MAG_FILTER']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.NEAREST); });
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const u = (n) => gl.getUniformLocation(p, n), f = (n, v) => gl.uniform1f(u(n), v); gl.uniform1i(u('GA'), 0); gl.uniform1i(u('GB'), 1); gl.uniform1i(u('TXT'), 2); f('BOT', st.bottom); f('TOK', st.tokens); f('STEADY', st.steady); f('REACH', st.reach); f('NEG', st.negative); gl.uniform2f(u('R'), W, H); f('FARF', scene.far ?? 30); f('PRESS', st.pressure); f('DENS', st.density); f('WILD', st.wild); f('TURN', st.turn); f('SMUDGE', st.smudge); f('STAIN', st.stain); f('GLOW', st.glow); f('FRAME', st.frame); f('SNOW', scene.snow ?? 0); f('GAIN', scene.gain ?? 1);
  gl.uniform3fv(u('PAPER'), st.paper); gl.uniform3fv(u('GRAPH'), st.graphite); gl.uniform3fv(u('ACC'), st.accent); gl.uniform4fv(u('E1'), st.erase[0]); gl.uniform4fv(u('E2'), st.erase[1]); gl.uniform2fv(u('LIGHTUV'), scene.lightUv ?? [.5, .5]); gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
}
