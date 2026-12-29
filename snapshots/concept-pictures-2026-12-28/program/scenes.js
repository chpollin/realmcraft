// materials: 1 cloth, 2 skin and bone, 3 things, 4 flame, 5 ground, 6 dark cloth
const candle = (x, y, z) => `d=U(d,vec2(cyl(p-vec3(${x},${y}+.05,${z}),.022,.05)-.003,3.));d=U(d,vec2(ell(p-vec3(${x},${y}+.145,${z}),vec3(.011,.032,.011)),4.));`;
export const scenes = {
  beinhaus: { cam: [0.12, 1.42, 2.75], target: [0.0, 1.0, 0], fov: 1.32, far: 14, skyCert: 0, gain: .92, lightUv: [.52,.45], cert: 'float CERT(vec3 p,float m){float w=p.z<-1.35?mix(.75,.16,smoothstep(.3,1.9,abs(p.x-.15)+.35*max(p.y-1.3,0.))):1.;return p.y<.7&&p.z>.6?.3:abs(p.x)>1.9||p.y>2.15?.12:w;}', glsl: `
const vec3 LP=vec3(.1,1.12,.95);
vec2 wallBones(vec3 p){ if(p.z>-1.62+.35&&true) return vec2(p.z+1.62-.12,3.); vec2 g=p.xy;vec2 c=vec2(.215,.235);float row=floor(g.y/c.y);g.x+=mod(row,2.)*.107;vec2 id=vec2(floor(g.x/c.x),row);vec3 q=vec3((fract(g/c)-.5)*c,p.z+1.62);float a=(h2(id)-.5);q.xz*=rot(a*.9);q.xy*=rot((h2(id+3.)-.5)*.5);q.z-=(h2(id+7.)-.5)*.05;float s=skull(q*.92)/.92;return vec2(min(s*.75,p.z+1.68),2.);}
vec2 map(vec3 p){ vec2 d=vec2(p.y-.012*vn(p.xz*5.),5.);
  float door=max(box(p-vec3(1.32,.9,-1.7),vec3(.42,.95,.8),.01),-(1.));
  vec2 w=wallBones(p); float arch=min(box(p-vec3(1.32,.75,-1.6),vec3(.38,.85,.9),0.),max(length(p.xy-vec2(1.32,1.6))-.38,abs(p.z+1.6)-.9));
  float frame=min(box(p-vec3(1.32,.75,-1.5),vec3(.5,.87,.14),.02),max(length(p.xy-vec2(1.32,1.6))-.5,abs(p.z+1.5)-.14));
  w.x=min(w.x,frame);if(w.x==frame)w.y=3.; w.x=max(w.x,-arch); d=U(d,w);
  d=U(d,vec2(2.35+p.x,3.)); d=U(d,vec2(2.2-p.x+.02*vn(p.zy*6.),3.));
  float vault=-(length(vec2(p.x*.62,p.y-1.05))-1.62)+.0*p.z; float rib=-(length(vec2(p.x*.62,p.y-1.05))-1.54)+.0; rib=max(rib,abs(abs(p.z+.35)-.55)-.09); d=U(d,vec2(min(vault,rib)*.8,3.));
  // table
  d=U(d,vec2(box(p-vec3(-.15,.86,1.0),vec3(1.02,.035,.33),.012)+.003*sin(p.z*60.+3.*vn(p.xz*vec2(3.,9.))),3.)); vec3 q=p-vec3(-.15,.42,1.);q.xz=abs(q.xz);d=U(d,vec2(box(q-vec3(.92,0,.25),vec3(.04,.42,.04),.008),3.));
  // funnel lying ready, rope coil, candle, jug
  q=p-vec3(-.36,.985,1.13); q.xy*=rot(1.25);float fu=abs(cone(q+vec3(0,.1,0),.022,.105,.17))-.004;fu=max(fu,-cone(q-vec3(0,.0,0),.06,.13,.12));fu=min(fu,cyl(q+vec3(0,.15,0),.015,.06)-.002);d=U(d,vec2(fu*.8,3.));
  q=p-vec3(.42,.91,1.1);float rp=1e3;for(int i=0;i<4;i++){vec3 k=q-vec3(.006*float(i),.024*float(i),.004);rp=min(rp,tor(k,.125-.012*float(i),.0135)+.002*sin(atan(k.x,k.z)*70.+float(i)));}rp=min(rp,cap(q,vec3(.12,.0,.04),vec3(.26,-.005,.17),.0135,.0135));rp=min(rp,cap(q,vec3(.26,-.005,.17),vec3(.29,-.3,.22),.0135,.0135));d=U(d,vec2(rp*.8,3.));
  ${candle('.1', '.9', '.95')}
  // Velten, left behind the table, wide hat, hands on the table
  q=p-vec3(-.82,0,.38);q.xz*=rot(.55);vec2 b=body(q,1.,1.08);b.y=6.;d=U(d,b);vec3 e=q-vec3(0,1.57,.045);e.yz*=rot(.16);d=U(d,vec2(head(e,.9,.6),2.));d=U(d,vec2(beardf(e,.9)*.7,6.));d=U(d,vec2(hat(e-vec3(0,.085,-.01),.235),6.));d=U(d,vec2(max(abs(ell(q-vec3(0,1.41,.03),vec3(.155,.05,.13)))-.006,0.)*.8,1.));
  float ar=cap(q,vec3(.2,1.3,.02),vec3(.27,1.05,.18),.075,.062);ar=smin(ar,cap(q,vec3(.27,1.05,.18),vec3(.2,.95,.42),.06,.045),.03);d=U(d,vec2(ar+.004*sin(q.y*70.),6.));vec3 ha=q-vec3(.19,.925,.47);d=U(d,vec2(hand(ha),2.));
  ar=cap(q,vec3(-.2,1.3,.02),vec3(-.24,1.04,.2),.075,.062);ar=smin(ar,cap(q,vec3(-.24,1.04,.2),vec3(-.12,.95,.44),.06,.045),.03);d=U(d,vec2(ar+.004*sin(q.y*70.),6.));d=U(d,vec2(hand(q-vec3(-.115,.925,.49)),2.));
  // rider on a bier across the back, wrapped in the pastor's coat
  d=U(d,vec2(box(p-vec3(.18,.5,-.55),vec3(.88,.03,.3),.01),3.));q=p-vec3(.18,.24,-.55);q.xz=abs(q.xz);d=U(d,vec2(box(q-vec3(.75,0,.22),vec3(.03,.25,.03),.005),3.));
  q=p-vec3(-.12,.66,-.5);float ly=cap(q,vec3(-.18,.05,0),vec3(.35,0,.02),.165,.13);ly=smin(ly,cap(q,vec3(.35,0,.09),vec3(.95,-.04,.12),.1,.06),.06);ly=smin(ly,cap(q,vec3(.35,0,-.06),vec3(.72,.16,-.07),.1,.075),.06);ly=smin(ly,cap(q,vec3(.72,.16,-.07),vec3(.93,-.04,-.08),.07,.055),.03);ly+=.008*sin(q.x*38.+3.*sin(q.z*14.));d=U(d,vec2(ly*.85,1.));
  e=q-vec3(-.43,.13,.02);e=e.yxz*vec3(1,1,1);e.xy=vec2(e.x,e.y);vec3 he=vec3(e.z,-e.y,e.x);he.xz*=rot(-.55);d=U(d,vec2(head(he,.55,1.1),2.));d=U(d,vec2(beardf(he,.5)*.7,6.));
  float ra=cap(q,vec3(-.12,.12,.17),vec3(.02,-.06,.3),.055,.045);ra=smin(ra,cap(q,vec3(.02,-.06,.3),vec3(.0,-.26,.36),.045,.03),.02);d=U(d,vec2(ra,1.));vec3 rh=q-vec3(.0,-.3,.37);rh.yz*=rot(-1.35);d=U(d,vec2(hand(rh),2.));
  // Kuna sitting beside him with a bowl
  q=p-vec3(.72,-.36,-.02);q.xz*=rot(-.95);b=body(q,4.,1.05);d=U(d,vec2(b.x,1.));e=q-vec3(0,1.56,.05);e.yz*=rot(.3);d=U(d,vec2(head(e,0.,.5),2.));d=U(d,vec2(hood(e),1.));ar=cap(q,vec3(-.19,1.27,.05),vec3(-.17,1.08,.28),.07,.05);ar=smin(ar,cap(q,vec3(-.17,1.08,.28),vec3(-.03,1.1,.4),.05,.04),.03);ar=min(ar,cap(q,vec3(.19,1.27,.05),vec3(.15,1.07,.28),.07,.05));d=U(d,vec2(ar,1.));float bo=max(abs(length(q-vec3(0,1.17,.44))-.075)-.005,q.y-1.17);d=U(d,vec2(bo,3.));
  // Gela in the doorway with the keys
  q=p-vec3(1.3,0,-1.42);q.xz*=rot(-.45);b=body(q,2.5,.95);d=U(d,vec2(b.x,6.));e=q-vec3(0,1.55,.045);d=U(d,vec2(head(e,0.,.8),2.));d=U(d,vec2(hood(e),6.));ar=cap(q,vec3(-.18,1.27,.02),vec3(-.23,1.03,.13),.065,.05);ar=smin(ar,cap(q,vec3(-.23,1.03,.13),vec3(-.12,1.12,.3),.05,.035),.02);d=U(d,vec2(ar,6.));d=U(d,vec2(length(q-vec3(-.11,1.13,.33))-.032,2.));vec3 k=q-vec3(-.11,1.05,.34);float ke=length(vec2(length(k.xy)-.055,k.z))-.005;for(int i=0;i<3;i++){vec3 kk=k-vec3(0,-.05,0);kk.xy*=rot((float(i)-1.)*.45);ke=min(ke,box(kk+vec3(0,.06,0),vec3(.005,.06,.004),.002));ke=min(ke,box(kk+vec3(-.013,.11,0),vec3(.013,.01,.003),.001));}d=U(d,vec2(ke,3.));
  return d;}
vec2 light(vec3 p,vec3 n,vec3 rd,float m){ if(m>3.5&&m<4.5)return vec2(1.,1.); vec3 l=LP+vec3(0,.05,0)-p;float D=length(l);l/=D;float s=shadow(p+n*.004,LP+vec3(0,.05,0),22.);
  float a=max(dot(n,l),0.)*s*1.75/(.35+D*D*.95); vec3 l2=vec3(1.32,1.5,-3.)-p;float D2=length(l2);l2/=D2;vec3 l3=vec3(.75,1.75,-.7)-p;float D3=length(l3);a+=.5*step(p.z,-.95)*step(.8,p.x)*max(dot(n,l3/D3),0.)/(.5+D3*D3);a+=.5*max(dot(n,l2),0.)*shadow(p+n*.004,vec3(1.32,1.5,-2.6),12.)/(.3+.2*D2*D2);
  a+=.09*ao(p,n)*(.5+.5*n.y);if(length(p.xz-LP.xz)<.03&&p.y>.89&&p.y<1.02)a+=.75*smoothstep(.88,1.,p.y); float alb=m<1.5?.72:m<2.5?1.18:m>5.5?.4:m>4.5?.7:.85; float v=pow(clamp(a*alb,0.,1.),.62);
  // the open leg
  float bl=m<1.5?smoothstep(.13,.06,length((p-vec3(.36,.78,-.4))*vec3(.6,1.,1.))+.03*vn(p.xy*40.)):0.; if(m>4.5&&m<5.5) bl=max(bl,smoothstep(.16,.1,length((p.xz-vec2(.5,-.1))*vec2(1.,1.4))+.05*vn(p.xz*22.)));
  return vec2(v,bl*.9);}
vec4 sky(vec3 r,vec2 u){float g=.75-.5*u.y+.1*vn(u*6.);return vec4(g,0.,u.y,0.);}` },

  ueberfall: { cam: [0.3, 1.5, 6.2], target: [0.1, 2.15, -4], fov: 1.25, far: 90, snow: 1, gain: .86, skyCert: .62, glsl: `
float ground(vec2 q){return .28*fbm(q*.35)+.05*fbm(q*2.)-.25;}
vec2 pers(vec3 p,vec3 o,float a,float s,int k){vec3 q=p-o;if(length(q-vec3(0,.9,0))>1.6)return vec2(length(q-vec3(0,.9,0))-1.35,6.);q.xz*=rot(a);vec2 d=body(q,s,1.);d.y=6.;vec3 e=q-vec3(0,1.56,.04);if(k==1)d=U(d,vec2(hat(e-vec3(0,.08,-.01),.22),6.));if(k!=0)d=U(d,vec2(head(e,.7,.5),2.));if(k==0)d=U(d,vec2(min(hood(e),length(e)-.09),6.));
  if(k==1){d=U(d,vec2(cap(q,vec3(.3,.05,.1),vec3(.3,2.25,.1),.014,.012),3.));vec3 b=q-vec3(.3,2.25,.1);d=U(d,vec2(box(b,vec3(.012,.16,.03),.004),3.));d=U(d,vec2(box(b-vec3(.07,-.02,0),vec3(.07,.055,.01),.003),3.));d=U(d,vec2(cap(q,vec3(.19,1.28,.02),vec3(.3,1.12,.12),.065,.045),6.));}
  if(k==2){d=U(d,vec2(cap(q,vec3(-.19,1.28,.02),vec3(-.36,1.62,.14),.06,.04),6.));d=U(d,vec2(cap(q,vec3(-.36,1.55,.14),vec3(-.38,2.05,.16),.016,.022),3.));vec3 f=q-vec3(-.385,2.17,.16);f.x+=.03*sin(f.y*22.);d=U(d,vec2(ell(f,vec3(.05,.14,.05)),4.));}
  return d;}
vec2 map(vec3 p){ vec2 d=vec2((p.y-ground(p.xz))*.8,5.);
  // church
  vec3 q=p-vec3(-8.6,0,-17.);q.xz*=rot(.32); float c=box(q-vec3(0,2.,0),vec3(1.9,2.2,4.),.02); vec3 r=q-vec3(0,4.1,0);float roof=max(dot(vec2(abs(r.x),r.y),normalize(vec2(1.25,1.)))-1.62,max(abs(r.z)-4.25,-r.y-.05));c=min(c,roof*.9);
  vec3 w=q;w.z=mod(w.z+1.1,2.2)-1.1;float win=min(box(w-vec3(1.9,2.,0),vec3(.35,.75,.24),0.),max(length(w.yz-vec2(2.75,0))-.24,abs(w.x-1.9)-.35));if(abs(q.z)<3.6)c=max(c,-win);
  vec3 to=q-vec3(0,0,5.);c=min(c,box(to-vec3(0,3.6,0),vec3(1.25,3.8,1.25),.02));vec3 b=to-vec3(0,6.3,0);b.xz=abs(b.xz);if(b.x<b.z)b.xz=b.zx;float bw=min(box(b-vec3(1.25,0,0),vec3(.5,.5,.32),0.),max(length(b.yz-vec2(.5,0.))-.32,abs(b.x-1.25)-.5));c=max(c,-bw);vec3 sp=to-vec3(0,7.4,0);float py=max(max(abs(sp.x),abs(sp.z))*.93+sp.y*.36-1.33,-sp.y);c=min(c,py*.9);c=min(c,box(sp-vec3(0,4.,0),vec3(.03,.5,.03),0.));c=min(c,box(sp-vec3(0,4.1,0),vec3(.2,.03,.03),0.));d=U(d,vec2(c,3.));
  // churchyard wall with a gate, broken in the middle
  vec3 m=p-vec3(0,0,-5.2);float top=1.75+.18*vn(vec2(p.x*2.2,1.))+.1*vn(vec2(p.x*7.,4.));float wl=box(m-vec3(0,top*.5-.4,0),vec3(14.,top*.5+.4,.28),.03)+.02*vn(p.xy*7.);wl=max(wl,-box(m-vec3(1.6,1.,0),vec3(.95,2.,1.),.0));d=U(d,vec2(wl*.85,3.));vec3 g=m-vec3(1.6,1.2,0);g.x=abs(g.x);d=U(d,vec2(box(g-vec3(1.15,.1,0),vec3(.22,1.6,.38),.03),3.));d=U(d,vec2(box(m-vec3(1.6,2.95,0),vec3(1.5,.13,.45),.03),3.));
  // graves
  for(int i=0;i<9;i++){float f=float(i);vec3 o=vec3(-4.6+f*1.18+.5*h1(f+2.),0,-1.2-2.6*h1(f*3.1+1.));if(i==4)continue;o.y=ground(o.xz);vec3 k=p-o;k.xz*=rot((h1(f+9.)-.5)*.9);k.xy*=rot((h1(f*7.)-.5)*.35);float gr=mod(f,2.)<.5?min(box(k-vec3(0,.45,0),vec3(.05,.55,.04),.008),box(k-vec3(0,.68,0),vec3(.26,.05,.04),.008)):smax(box(k-vec3(0,.35,0),vec3(.24,.42,.06),.01),length(k.xy-vec2(0,.42))-.38,.02);d=U(d,vec2(gr,3.));}
  // the community, seen from behind
  d=U(d,pers(p,vec3(-1.15,-.12,2.9),3.3,1.,1));d=U(d,pers(p,vec3(-.35,-.12,2.1),2.9,3.,0));d=U(d,pers(p,vec3(1.75,-.12,2.6),3.5,5.,0));d=U(d,pers(p,vec3(2.45,-.1,1.7),2.7,2.,1));d=U(d,pers(p,vec3(-2.3,-.1,1.6),3.0,7.,0));
  // those outside, with torches, in and behind the gate
  d=U(d,pers(p,vec3(1.35,-.1,-5.9),.1,1.,2));d=U(d,pers(p,vec3(2.1,-.1,-7.),-.1,2.,2));d=U(d,pers(p,vec3(.55,.0,-8.5),.1,4.,2));d=U(d,pers(p,vec3(3.,.05,-9.5),-.2,6.,1));
  // bare tree
  q=p-vec3(5.,0,-3.4);float tr=cap(q,vec3(0,-.3,0),vec3(-.15,2.2,0),.2,.13);tr=smin(tr,cap(q,vec3(-.15,2.2,0),vec3(-1.35,3.7,.2),.12,.04),.08);tr=smin(tr,cap(q,vec3(-.15,2.2,0),vec3(.7,4.1,-.2),.11,.04),.08);tr=min(tr,cap(q,vec3(-.8,3.05,.1),vec3(-1.0,4.4,0),.055,.015));tr=min(tr,cap(q,vec3(-1.35,3.7,.2),vec3(-2.3,4.0,.3),.04,.012));tr=min(tr,cap(q,vec3(-1.35,3.7,.2),vec3(-1.6,4.7,.3),.035,.01));tr=min(tr,cap(q,vec3(.35,3.25,-.1),vec3(1.5,4.2,0),.05,.012));tr=min(tr,cap(q,vec3(.7,4.1,-.2),vec3(.6,5.2,-.2),.04,.01));d=U(d,vec2(tr,3.));
  return d;}
vec2 light(vec3 p,vec3 n,vec3 rd,float m){ if(m>3.5&&m<4.5)return vec2(.75+.25*vn(p.xy*18.),1.);
  float a=0.;vec3 L=vec3(1.7,2.3,-6.2);vec3 l=L-p;float D=length(l);l/=D;float fl=max(dot(n,l)*.8+.2,0.)*shadow(p+n*.02,L,10.)*7./(1.5+D*D*.55);a+=fl;
  vec3 mo=normalize(vec3(-.55,.62,.35));a+=.62*max(dot(n,mo),0.)*shadow(p+n*.02,p+mo*14.,9.);a+=.1*ao(p,n)*(.6+.4*n.y);
  float alb=m>4.5&&m<5.5?1.25:m>5.5?.42:m<2.5?.9:.62;if(m>2.5&&m<3.5&&n.y>.45)alb=1.2; float fog=smoothstep(14.,60.,length(p-CAM_));float v=mix(pow(clamp(a*alb,0.,1.),.6),.36,fog);
  return vec2(v,clamp(fl*.5-.3,0.,.45)*step(m,5.6)*step(4.5,m));}
vec4 sky(vec3 r,vec2 u){float f=fbm(u*vec2(2.2,5.)+3.);float g=.2+.17*f; float hz=exp(-pow((u.y+.02)*7.,2.));float red=0.;float gl=exp(-dot((u-vec2(.62,.0))*vec2(1.6,5.),(u-vec2(.62,.0))*vec2(1.6,5.))*3.);g+=.12*hz; vec2 mc=u-vec2(.36,.36);float md=length(mc);g+=.22*exp(-md*7.);if(md<.055)g=1.;red=clamp(gl*1.25-.12,0.,.85)*(.55+.6*fbm(u*vec2(5.,14.)));g+=gl*.3; float sm=fbm(vec2(u.x*3.+u.y*2.,u.y*3.-1.));g-=.14*gl*sm; return vec4(g,red*.0098,u.y+.012*sin(u.x*7.+f*5.),md<.055?0.:.0001);}`.replaceAll('CAM_', 'vec3(.3,1.5,6.2)') },

  wechsel: { cam: [-.16, 1.5, 1.5], target: [-.16, 1.44, 0], fov: 1.75, far: 8, gain: .8, skyCert: 0, lightUv: [.67,.5], cert: 'float CERT(vec3 p,float m){return m>2.5&&m<3.5&&p.z<-1.?0.:p.y<1.22?.75*smoothstep(.8,1.2,p.y):1.;}', glsl: `
const vec3 LP=vec3(.24,1.4,.36);
vec2 map(vec3 p){vec2 d=vec2(p.z+1.6,3.);vec3 q=p-vec3(-.02,0,0);q.xz*=rot(.42);vec2 b=body(q,1.,1.08);d=U(d,vec2(b.x,6.));vec3 e=q-vec3(0,1.57,.045);e.yz*=rot(.1);d=U(d,vec2(head(e,.95,.75),2.));d=U(d,vec2(beardf(e,.95)*.7,6.));d=U(d,vec2(hat(e-vec3(0,.087,-.01),.25),6.));
  float hr=ell(e-vec3(0,-.02,-.03),vec3(.092,.13,.085))+.004*sin(atan(e.x,e.z)*60.);hr=max(hr,e.z-.03);d=U(d,vec2(hr*.8,6.));
  float co=ell(q-vec3(0,1.415,.03),vec3(.175,.035,.15));co=max(co,-ell(q-vec3(0,1.45,.02),vec3(.09,.06,.085)))+.0025*sin(atan(q.x,q.z)*46.);d=U(d,vec2(co*.7,1.));
  vec3 c=p-vec3(.24,1.2,.36);d=U(d,vec2(cyl(c,.02,.1)-.004-.003*sin(p.y*50.+atan(c.x,c.z)*2.),2.));d=U(d,vec2(ell(c-vec3(0,.148,0),vec3(.0105,.036,.0105)),4.));d=U(d,vec2(cyl(c-vec3(0,.105,0),.0015,.012),3.));
  vec3 h=c-vec3(0,-.09,.0);float g=1e3;for(int i=0;i<4;i++){float y=-.012-.021*float(i);g=smin(g,cap(h,vec3(-.035,y,.012),vec3(.012,y+.002,.033),.0105,.0095),.004);g=smin(g,cap(h,vec3(.012,y+.002,.033),vec3(.032,y+.003,.01),.0095,.008),.004);}g=smin(g,ell(h-vec3(-.034,-.04,-.005),vec3(.02,.05,.026)),.012);g=smin(g,cap(h,vec3(-.035,-.01,.01),vec3(-.008,.028,.028),.012,.009),.008);d=U(d,vec2(g,2.));float s=cap(h,vec3(.0,-.1,-.01),vec3(.07,-.42,-.1),.036,.07);d=U(d,vec2(s+.003*sin(p.y*90.),6.));return d;}
vec2 light(vec3 p,vec3 n,vec3 rd,float m){if(m>3.5&&m<4.5)return vec2(1.,1.);vec3 l=LP-p;float D=length(l);l/=D;float a=max(dot(n,l)*.92+.08,0.)*shadow(p+n*.003,LP,16.)*.34/(.06+D*D*1.7);a+=.02*ao(p,n);float alb=m<1.5?1.:m<2.5?1.:m>5.5?.42:.35;float v=pow(clamp(a*alb,0.,1.),.72);return vec2(v,0.);}
vec4 sky(vec3 r,vec2 u){return vec4(0.,0.,0.,0.);}` },

  tor: { cam: [-.5, 1.5, 3.6], target: [.04, 1.17, 0], fov: 1.42, far: 20, snow: .5, tex: true, gain: .95, cert: 'float CERT(vec3 p,float m){return abs(p.x)<1.15?1.:.55;}', glsl: `
float carve(vec2 q){vec2 u=(q-vec2(-.95,.42))/vec2(1.9,2.);if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))return 0.;return texture(T,u).r;}
float mark(vec2 q){vec2 u=(q-vec2(-.95,.42))/vec2(1.9,2.);if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))return 0.;return texture(T,u).g;}
vec2 map(vec3 p){vec2 d=vec2((p.y-.05*fbm(p.xz*2.)-.12*smoothstep(.9,.0,p.z))*.8,5.);
  float pl=p.x/.272;float id=floor(pl);float gx=(fract(pl)-.5)*.272;float gr=.004*vn(vec2(p.x*46.,p.y*2.4+id*9.))+.003*vn(vec2(p.x*120.,p.y*5.));
  float dr=p.z-gr-.006*h1(id)+.012*smoothstep(.128,.136,abs(gx))+.011*carve(p.xy);
  float ar=min(max(abs(p.x)-1.06,p.y-2.),length(p.xy-vec2(0,2.))-1.06);dr=max(dr,ar);d=U(d,vec2(dr*.7,3.));
  vec3 s=p;float st=max(p.z-.16,-ar);vec2 bl=vec2(p.x+step(.5,fract(p.y/.72))*.3,p.y);bl=abs(fract(bl/vec2(.62,.36))-.5)*vec2(.62,.36);st+=.02*smoothstep(.02,.0,min(.31-bl.x,.18-bl.y))-.02*vn(p.xy*6.)-.008*vn(p.xy*25.);d=U(d,vec2(st*.75,3.));
  // iron bands and nails
  vec3 q=p;q.y=abs(p.y-1.42)-1.03;float ir=box(q-vec3(0,0,.012),vec3(1.0,.042,.014),.004);d=U(d,vec2(ir,6.));q.x=mod(p.x+.136,.272)-.136;if(abs(p.x)<1.)d=U(d,vec2(length((q-vec3(0,0,.024))*vec3(1,1,1.6))-.02,6.));
  // big nail through the newest law
  d=U(d,vec2(cap(p,vec3(.665,1.18,.0),vec3(.69,1.215,.13),.009,.011),6.));d=U(d,vec2(ell(p-vec3(.692,1.218,.135),vec3(.024,.024,.012)),6.));
  // a pair of shoes nobody wants to take away
  for(int i=0;i<2;i++){vec3 k=p-vec3(-.62+.17*float(i),.1,.62+.05*float(i));k.xz*=rot(.25-.35*float(i));float sh=smin(ell(k-vec3(0,.02,.05),vec3(.05,.04,.115)),ell(k-vec3(0,.055,-.045),vec3(.045,.06,.06)),.03);sh=max(sh,-ell(k-vec3(0,.095,-.04),vec3(.032,.07,.045)));d=U(d,vec2(sh,6.));}
  return d;}
vec2 light(vec3 p,vec3 n,vec3 rd,float m){vec3 L=vec3(-1.9,2.75,1.5);vec3 l=L-p;float D=length(l);l/=D;float a=max(dot(n,l)*.95+.05,0.)*shadow(p+n*.004,L,14.)*4.4/(1.+D*D*.75);a+=.16*ao(p,n);float alb=m>4.5&&m<5.5?1.25:m>5.5?.42:.8;float c=(m>2.5&&m<3.5&&p.z<.05)?carve(p.xy):0.;float v=pow(clamp(a*alb,0.,1.),.7)*(1.-.88*c);float bl=(m>2.5&&m<3.5&&p.z<.06)?mark(p.xy):0.;return vec2(v,bl*.95);}
vec4 sky(vec3 r,vec2 u){return vec4(.2,0.,u.y,0.);}` },

  blatt: { cam: [0.4, 16.5, 19.0], target: [.2, 0, 1.1], fov: 1.6, far: 90, steps: 480, gain: .95, skyCert: 0, cert: `
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float CERT(vec3 p,float m){vec2 q=p.xz;float c=1.-smoothstep(4.6,7.6,length(q*vec2(.92,1.05)));float rd=min(seg(q,vec2(1.7,3.6),vec2(-1.5,6.2)),seg(q,vec2(-1.5,6.2),vec2(-8.6,3.6)));c=max(c,.85*(1.-smoothstep(.4,1.5,rd)));c=max(c,.62*(1.-smoothstep(2.2,4.2,length(q-vec2(-10.,2.2)))));c=max(c,.6*(1.-smoothstep(.8,2.4,length(q-vec2(6.9,1.4)))));c=max(c,.3*(1.-smoothstep(2.,6.,abs(q.y+10.)))*(1.-smoothstep(6.,11.,abs(q.x+2.))));c=max(c,.2*(1.-smoothstep(1.5,4.5,length(q-vec2(11.,-7.5)))));c=max(c,.34*(1.-smoothstep(.8,2.4,abs(q.x-9.2-1.3*sin(q.y*.35)))));return c;}`, glsl: `
float riv(vec2 q){return abs(q.x-9.2-1.3*sin(q.y*.35));}
float gh(vec2 q){float h=2.6*fbm(q*.13+2.)-1.1;h=mix(0.,h,smoothstep(4.,9.,length(q)));h+=.9*smoothstep(-6.,-14.,q.y);return mix(h,-.35,1.-smoothstep(.5,1.5,riv(q)));}
float house(vec3 p,vec3 b,float burnt){float d=box(p-vec3(0,b.y,0),b,.01);vec3 r=p-vec3(0,2.*b.y,0);float ro=max(dot(vec2(abs(r.x),r.y),normalize(vec2(1.,1.)))-b.x*.8,max(abs(r.z)-b.z-.05,-r.y-.03));if(burnt>.5){d=max(d,-box(p-vec3(0,b.y+.2,0),vec3(b.x-.07,b.y+.12,b.z-.07),0.));d=max(d,-(.0-p.y+.45+.35*sin(p.x*7.+p.z*4.))*-1.);return d;}return min(d,ro*.9);}
float person(vec3 p,float s){return min(cone(p,.13,.05,.42)*.9,length(p-vec3(0,.47,0))-.062);}
vec2 map(vec3 p){vec2 d=vec2((p.y-gh(p.xz))*.75,5.);
  vec3 q=abs(p)-vec3(0);vec2 w=abs(p.xz)-vec2(3.7,3.0);float rr=length(max(w,0.))+min(max(w.x,w.y),0.)-.6;float wl=max(abs(rr)-.12,abs(p.y-.3)-.42-.05*vn(p.xz*4.));wl=max(wl,-box(p-vec3(1.7,.5,3.6),vec3(.42,1.,.6),0.));d=U(d,vec2(wl*.9,3.));vec3 g=p-vec3(1.7,.5,3.6);g.x=abs(g.x);d=U(d,vec2(min(box(g-vec3(.5,.05,0),vec3(.11,.72,.17),.02),box(g-vec3(0,.8,0),vec3(.66,.07,.2),.02)),3.));
  q=p-vec3(-1.3,0,-.9);q.xz*=rot(.12);vec3 c=q.zyx;float ch=house(c,vec3(.85,.8,1.6),0.);vec3 t=q-vec3(-2.05,0,0);ch=min(ch,box(t-vec3(0,1.5,0),vec3(.62,1.5,.62),.01));vec3 sp=t-vec3(0,3.,0);ch=min(ch,max(max(abs(sp.x),abs(sp.z))*.95+sp.y*.32-.68,-sp.y)*.9);ch=min(ch,min(box(sp-vec3(0,2.3,0),vec3(.02,.28,.02),0.),box(sp-vec3(0,2.38,0),vec3(.12,.02,.02),0.)));for(int i=0;i<3;i++)ch=max(ch,-box(q-vec3(-.75+.75*float(i),.95,.9),vec3(.12,.38,.12),.0));ch=max(ch,-box(t-vec3(0,2.55,.62),vec3(.2,.26,.12),0.));d=U(d,vec2(ch,3.));
  q=p-vec3(2.7,0,-1.7);q.xz*=rot(-.35);float bh=house(q,vec3(.62,.42,.8),0.);bh=max(bh,-box(q-vec3(0,.3,.8),vec3(.17,.34,.14),0.));d=U(d,vec2(bh,3.));
  // graves
  vec2 gc=vec2(.72,.78),id=floor(p.xz/gc);vec3 k=vec3((fract(p.xz/gc)-.5)*gc,p.y).xzy;vec2 gp=(id+.5)*gc;bool ok=abs(gp.x)<3.5&&abs(gp.y)<2.9&&!(gp.x>-4.2&&gp.x<.8&&gp.y>-2.3&&gp.y<.5)&&!(gp.x>1.5&&gp.y<-.6)&&!(gp.x>.9&&gp.x<2.5)&&h2(id)>.22;if(ok){k.xz*=rot((h2(id+3.)-.5)*.8);k.xy*=rot((h2(id+5.)-.5)*.4);float gr=h2(id+7.)>.5?min(box(k-vec3(0,.2,0),vec3(.028,.24,.025),.0),box(k-vec3(0,.29,0),vec3(.12,.028,.025),0.)):smax(box(k-vec3(0,.16,0),vec3(.13,.2,.035),.005),length(k.xy-vec2(0,.2))-.18,.01);d=U(d,vec2(gr*.8,3.));}else d.x=min(d.x,max(.16,d.x*0.+.16));
  // people
  for(int i=0;i<5;i++){vec3 o=i==0?vec3(1.55,0,2.5):i==1?vec3(2.1,0,2.2):i==2?vec3(1.2,0,2.):i==3?vec3(2.2,0,-.35):vec3(-.6,0,5.75);d=U(d,vec2(person((p-o)/1.25,0.)*1.25,6.));}
  // burnt village
  for(int i=0;i<5;i++){float f=float(i);vec3 o=vec3(-10.2+2.*cos(f*1.35+.3),0,2.2+1.75*sin(f*1.35+.3));o.y=gh(o.xz);q=p-o;q.xz*=rot(f*1.9);d=U(d,vec2(house(q,vec3(.55,.42,.75),i==2?0.:1.)*.8,3.));}
  // well, mill, tents
  q=p-vec3(6.9,0,1.4);q.y-=gh(vec2(6.9,1.4));d=U(d,vec2(max(abs(length(q.xz)-.34)-.07,abs(q.y-.12)-.3),3.));vec3 wq=q;wq.x=abs(wq.x);d=U(d,vec2(min(box(wq-vec3(.4,.6,0),vec3(.04,.6,.04),0.),max(dot(vec2(abs(q.z),q.y-1.2),normalize(vec2(1.,1.2)))-.26,max(abs(q.x)-.5,1.17-q.y))),3.));
  for(int i=0;i<4;i++){float f=float(i);vec3 o=vec3(11.+1.7*cos(f*1.7),0,-7.5+1.4*sin(f*1.7));o.y=gh(o.xz);d=U(d,vec2(cone(p-o,.62,.03,1.05),3.));}
  // forest
  if(p.z<-6.2&&p.x<7.){vec2 fc=vec2(1.15,1.2);id=floor(p.xz/fc);vec2 o=(id+.5+.5*(vec2(h2(id),h2(id+4.))-.5))*fc;vec3 tq=p-vec3(o.x,gh(o),o.y);float H=1.3+.9*h2(id+2.);float tr=cone(tq-vec3(0,.25,0),.4,.02,H)*.8+.05*sin(tq.y*13.);if(o.y<-6.8&&h2(id+6.)>.15)d=U(d,vec2(tr*.75,6.));else d.x=min(d.x,.3);d.x=min(d.x,max(d.x,.0));}
  return d;}
vec2 light(vec3 p,vec3 n,vec3 rd,float m){vec3 l=normalize(vec3(-.62,.62,.38));float a=.8*max(dot(n,l),0.)*shadow(p+n*.02,p+l*14.,9.)+.28*ao(p,n);float alb=m>4.5&&m<5.5?1.5:m>5.5?.42:n.y>.45?.8:1.05;if(m>4.5&&m<5.5){float r=riv(p.xz);if(r<1.)alb=.95-.35*vn(vec2(p.x*3.,p.z*.6));}float v=pow(clamp(a*alb,0.,1.),.75);float bl=m>4.5&&m<5.5?smoothstep(.34,.2,length((p.xz-vec2(1.75,3.15))*vec2(1.,.7))+.12*vn(p.xz*14.)):0.;return vec2(v,bl*.9);}
vec4 sky(vec3 r,vec2 u){return vec4(1.,0.,0.,0.);}` },
};
// The mill a player has claimed: the same world with one more settled place
scenes.muehle = { ...scenes.blatt, cert: scenes.blatt.cert.replace('return c;}', 'c=max(c,.95*(1.-smoothstep(1.3,2.9,length(q-vec2(7.4,-4.6)))));return c;}'),
  glsl: scenes.blatt.glsl.replace('  // forest', `  q=p-vec3(7.3,gh(vec2(7.3,-4.6)),-4.6);q.xz*=rot(.5);d=U(d,vec2(house(q,vec3(.75,.62,1.),0.),3.));vec3 mw=q-vec3(1.02,.55,.1);float wr=length(mw.yz);float wd=max(abs(wr-.62)-.05,abs(mw.x)-.14);float wa=atan(mw.y,mw.z);wa=mod(wa,.785)-.3925;wd=min(wd,max(max(abs(wr*sin(wa))-.025,wr-.66),abs(mw.x)-.1));d=U(d,vec2(wd*.8,6.));\n  // forest`) };
const portrait = scenes.wechsel;
scenes.gela = { ...portrait, lightUv: [.3, .4], cam: [.12, 1.5, 1.8], target: [.12, 1.4, 0], glsl: `
const vec3 LP=vec3(-.3,1.46,.5);
vec2 map(vec3 p){vec2 d=vec2(p.z+1.6,3.);vec3 q=p;q.xz*=rot(-.24);vec2 b=body(q,2.5,.98);d=U(d,vec2(b.x,6.));vec3 e=q-vec3(0,1.57,.045);e.yz*=rot(.06);e.xy*=rot(.05);d=U(d,vec2(head(e,0.,.35),2.));
  float ho=ell(e-vec3(0,.03,-.035),vec3(.122,.15,.135));ho=smin(ho,ell(e-vec3(0,-.16,-.02),vec3(.15,.1,.12)),.07);ho=smax(ho,-ell(e-vec3(0,-.015,.12),vec3(.083,.118,.12)),.012);ho=smax(ho,-ell(e-vec3(0,.01,-.02),vec3(.096,.122,.115)),.01);ho+=.0016*sin(e.y*34.+e.x*22.);d=U(d,vec2(ho*.85,1.));float sh=ell(q-vec3(0,1.33,.0),vec3(.25,.13,.17))+.006*sin(q.x*19.+q.y*13.);d=U(d,vec2(sh*.75,1.));
  float ar=cap(q,vec3(.2,1.2,.08),vec3(.13,1.335,.28),.06,.042)+.004*sin(q.y*80.);d=U(d,vec2(ar,6.));vec3 h=q-vec3(.115,1.375,.31);float g=1e3;for(int i=0;i<4;i++){float y=.026-.018*float(i);g=smin(g,cap(h,vec3(-.03,y,.016),vec3(.014,y,.03),.0098,.009),.004);}g=smin(g,ell(h-vec3(.012,0,.0),vec3(.026,.04,.025)),.014);g=smin(g,cap(h,vec3(.016,.034,.008),vec3(-.012,.046,.024),.011,.008),.008);d=U(d,vec2(g,2.));
  vec3 k=h-vec3(-.012,-.075,.03);float ke=length(vec2(length(k.xy)-.06,k.z))-.0045;for(int i=0;i<4;i++){vec3 kk=k-vec3(0,-.055,.004*float(i));kk.xy*=rot((float(i)-1.5)*.42);ke=min(ke,cap(kk,vec3(0,0,0),vec3(0,-.13-.015*float(i),0),.0055,.0055));ke=min(ke,box(kk+vec3(-.016,.12+.012*float(i),0),vec3(.015,.012,.003),.001));ke=min(ke,length(vec2(length(kk.xy-vec2(0,.004))-.013,kk.z))-.004);}d=U(d,vec2(ke,6.));
  vec3 c=p-vec3(-.3,1.27,.42);d=U(d,vec2(cyl(c,.021,.1)-.004-.003*sin(p.y*50.+atan(c.x,c.z)*2.),2.));d=U(d,vec2(ell(c-vec3(0,.148,0),vec3(.0105,.036,.0105)),4.));return d;}
vec2 light(vec3 p,vec3 n,vec3 rd,float m){if(m>3.5&&m<4.5)return vec2(1.,1.);vec3 l=LP-p;float D=length(l);l/=D;float a=max(dot(n,l)*.9+.1,0.)*shadow(p+n*.003,LP,14.)*.44/(.09+D*D*1.5);a+=.035*ao(p,n);float alb=m<1.5?.62:m<2.5?1.:.36;return vec2(pow(clamp(a*alb,0.,1.),.7),0.);}
vec4 sky(vec3 r,vec2 u){return vec4(0.,0.,0.,0.);}` };
scenes.gruft = { cam: [.12, 1.75, 3.35], target: [.12, .5, -.2], fov: 1.42, far: 14, skyCert: 0, gain: .78, lightUv: [.42, .5], cert: 'float CERT(vec3 p,float m){return p.y>1.32?.12:abs(p.x)>1.95?.2:p.z<-1.05&&m>2.5?mix(.8,.3,smoothstep(.4,1.9,abs(p.x))):1.;}', glsl: `
const vec3 LP=vec3(-.05,.92,.75);
float sack(vec3 p,float s){p.x+=.03*sin(p.y*5.+s*3.);float d=ell(p-vec3(0,.27,0),vec3(.235,.3,.19));d=smin(d,box(p-vec3(0,.13,0),vec3(.19,.12,.14),.07),.08);d=smin(d,cone(p-vec3(0,.52,0),.075,.035,.07),.05);d=smin(d,cone(p-vec3(0,.585,0),.03,.085,.09),.02);d+=.007*sin(atan(p.x,p.z)*9.+s*2.+p.y*4.)*smoothstep(.1,.5,p.y);d=min(d,tor(p-vec3(0,.585,0),.038,.009));return d*.8;}
vec2 map(vec3 p){vec2 d=vec2(p.y-.015*vn(p.xz*5.),5.);vec2 bl=vec2(p.x+step(.5,fract(p.y/.64))*.27,p.y);bl=abs(fract(bl/vec2(.54,.32))-.5)*vec2(.54,.32);float wl=p.z+1.3+.02*smoothstep(.02,.0,min(.27-bl.x,.16-bl.y))-.02*vn(p.xy*6.);
  float vault=-(length(vec2(p.x*.72,p.y-.5))-1.5);float rib=max(-(length(vec2(p.x*.72,p.y-.5))-1.43),abs(abs(p.z+.2)-.7)-.08);d=U(d,vec2(wl*.8,3.));d=U(d,vec2(min(vault,rib)*.8,3.));
  // six full sacks, three empty ones
  float sk=1e3;for(int i=0;i<6;i++){float f=float(i);vec3 o=i<4?vec3(-.42+.47*f,0.,-.88+.08*h1(f)):vec3(-.18+.5*(f-4.),.5,-.92);if(i>=4)o.y=.47;vec3 q=p-o;q.xz*=rot((h1(f+3.)-.5)*.7);q.xy*=rot((h1(f+8.)-.5)*.16);sk=min(sk,sack(q,f));}d=U(d,vec2(sk,1.));
  for(int i=0;i<3;i++){float f=float(i);vec3 q=p-vec3(1.02+.32*f-.45*step(1.5,f),.035+.012*f,.25+.3*h1(f+2.)-.1*f);q.xz*=rot(f*1.3+.4);float em=ell(q,vec3(.27,.045,.18))+.022*sin(q.x*16.+f)*sin(q.z*21.);em=smin(em,ell(q-vec3(.27,.0,.02),vec3(.09,.025,.06)),.05);d=U(d,vec2(em*.6,1.));}
  // Kuna kneeling, one hand on a sack
  vec3 q=p-vec3(-.95,-.42,-.12);q.xz*=rot(1.0);q.y=max(q.y,.42);vec2 b=body(q,4.,1.12);b.x=smin(b.x,ell(q-vec3(0,.6,.12),vec3(.32,.24,.42)),.14);d=U(d,vec2(b.x,1.));vec3 e=q-vec3(0,1.55,.07);e.yz*=rot(.24);d=U(d,vec2(head(e,0.,.6),2.));d=U(d,vec2(hood(e),6.));
  vec3 a0=vec3(-.72,.86,-.2),a1=vec3(-.62,.66,-.42),a2=vec3(-.44,.63,-.68);float ar=smin(cap(p,a0,a1,.07,.055),cap(p,a1,a2,.055,.036),.03);d=U(d,vec2(ar,1.));vec3 h=p-vec3(-.4,.63,-.71);h.xz*=rot(2.5);h.z=-h.z;d=U(d,vec2(hand(h),2.));
  // stone with a candle
  d=U(d,vec2(box(p-vec3(-.12,.13,.72),vec3(.17,.13,.14),.03)+.012*vn(p.xy*9.),3.));vec3 c=p-vec3(-.12,.32,.72);d=U(d,vec2(cyl(c,.026,.06)-.004,2.));d=U(d,vec2(ell(c-vec3(0,.115,0),vec3(.013,.04,.013)),4.));return d;}
vec2 light(vec3 p,vec3 n,vec3 rd,float m){if(m>3.5&&m<4.5)return vec2(1.,1.);vec3 l=LP-p;float D=length(l);l/=D;float a=max(dot(n,l)*.93+.07,0.)*shadow(p+n*.004,LP,16.)*2.9/(.5+D*D*.8);a+=.1*ao(p,n)*(.6+.4*n.y);float alb=m<1.5?1.05:m<2.5?1.15:m>5.5?.36:m>4.5?.85:.34;return vec2(pow(clamp(a*alb,0.,1.),.65),0.);}
vec4 sky(vec3 r,vec2 u){return vec4(.2,0.,0.,0.);}` };
// The ship of „Die zweite Luft“. OPEN: the hatch stands open. GROW: how far the thing in the hull has come.
const ship = (open, grow) => ({ cam: [.08, 1.42, 2.75], target: [.02, 1.06, -1.4], fov: 1.12, far: 16, skyCert: 0, gain: .88, lightUv: [.5, .6],
  cert: `float CERT(vec3 p,float m){float r=length(p.xy-vec2(0,1.1));return m>2.5&&m<3.5&&p.z>-1.1?mix(.5,.12,smoothstep(-.8,1.3,p.z))+${grow.toFixed(2)}*.35:1.;}`, glsl: `
const float OPEN=${open.toFixed(1)},GROW=${grow.toFixed(2)};const vec3 LP=vec3(.1,2.05,.35);
float veins(vec3 p){float an=atan(p.x,p.y-1.1);float a=an*2.2+.5*sin(p.z*2.3+an)+1.2*fbm(vec2(an*2.,p.z*1.5));float v=abs(fract(a)-.5)*2.;float w=abs(fract(an*3.1-.7*sin(p.z*3.)+fbm(p.zy*2.))-.5)*2.;return max(smoothstep(.8,1.,1.-v),.7*smoothstep(.8,1.,1.-w));}
vec2 suit(vec3 q,vec3 lh,vec3 rh){float d=smin(cap(q,vec3(0,.98,0),vec3(0,1.3,0),.155,.17),cap(q,vec3(-.15,1.35,0),vec3(.15,1.35,0),.085,.085),.09);vec3 s=vec3(abs(q.x),q.yz);float l=smin(cap(s,vec3(.09,.92,0),vec3(.12,.5,.03),.105,.08),cap(s,vec3(.12,.5,.03),vec3(.13,.1,-.01),.08,.07),.03);l=min(l,box(s-vec3(.13,.055,.04),vec3(.062,.055,.13),.03));d=smin(d,l,.05);
  vec3 a=vec3(-.21,1.34,0),e=mix(a,lh,.5)+vec3(-.07,-.1,-.03);d=smin(d,min(cap(q,a,e,.07,.056),cap(q,e,lh,.056,.045)),.03);a=vec3(.21,1.34,0);e=mix(a,rh,.5)+vec3(.07,-.1,-.03);d=smin(d,min(cap(q,a,e,.07,.056),cap(q,e,rh,.056,.045)),.03);d+=.004*sin(q.y*46.+q.x*9.);d=min(d,box(q-vec3(0,1.2,-.19),vec3(.12,.18,.06),.03));vec2 r=vec2(d,1.);r=U(r,vec2(tor(q-vec3(0,1.46,.01),.105,.026),6.));r=U(r,vec2(min(length(q-lh)-.052,length(q-rh)-.052),6.));return r;}
vec2 face(vec3 q,vec2 d,float t,int hair){vec3 e=q-vec3(0,1.6,.03);e.yz*=rot(t);d=U(d,vec2(head(e,0.,.35),2.));float h=ell(e-vec3(0,.055,-.03),vec3(.09,.1,.1));h=max(h,-ell(e-vec3(0,-.02,.1),vec3(.085,.105,.09)));if(hair==1)h=smin(h,length(e-vec3(0,.11,-.1))-.05,.03);if(hair==2)h=smin(h,cap(e,vec3(0,.0,-.09),vec3(0,-.16,-.08),.07,.05),.04);return U(d,vec2(h,6.));}
vec2 map(vec3 p){vec3 c=p-vec3(0,1.1,0);float r=length(c.xy*vec2(.94,1.));float hull=1.42-r;hull=min(hull,max(1.31-r,abs(mod(p.z+.45,.95)-.475)-.055));float an=atan(c.x,c.y);if(GROW>0.)hull-=GROW*.085*veins(p);
  vec2 d=vec2(hull*.8,3.);d=U(d,vec2(p.y-.02-.012*step(.42,abs(fract(p.x*6.)-.5))-.012*step(.42,abs(fract(p.z*6.)-.5)),5.));
  for(int i=0;i<3;i++){float f=float(i);d=U(d,vec2(min(length(vec2(p.x+1.17-.05*f,p.y-1.55-.13*f))-.038,length(vec2(p.x-1.2+.06*f,p.y-1.5-.14*f))-.034),3.));}
  float bh=box(p-vec3(0,1.1,-1.55),vec3(2.,2.,.12),.0);bh=max(bh,-(length(p.xy-vec2(0,1.12))-.7));if(GROW>0.)bh-=GROW*.07*veins(vec3(p.xy*vec2(1.,1.)+vec2(0,.0),length(p.xy-vec2(0,1.12))*1.5));d=U(d,vec2(bh*.8,3.));vec3 hq=p-vec3(0,1.12,-1.42);d=U(d,vec2(tor(hq.xzy,.75,.06),3.));float ba=atan(hq.x,hq.y);float bs=(fract(ba*16./6.2832)-.5)*6.2832/16.*.86;d=U(d,vec2(length(vec3(bs,length(hq.xy)-.86,hq.z-.0))-.028,6.));
  if(OPEN<.5){float di=cyl(hq.xzy-vec3(0,.02,0),.7,.05)-.01;di=min(di,box(hq-vec3(0,0,.05),vec3(.05,.66,.03),.01));di=min(di,box(hq-vec3(0,0,.05),vec3(.66,.05,.03),.01));d=U(d,vec2(di,3.));vec3 w=hq-vec3(0,0,.2);w.xy*=rot(.35);float wh=tor(w.xzy,.27,.024);wh=min(wh,min(cap(w,vec3(-.26,0,0),vec3(.26,0,0),.016,.016),cap(w,vec3(0,-.26,0),vec3(0,.26,0),.016,.016)));wh=min(wh,cap(w,vec3(0,0,-.16),vec3(0,0,.02),.04,.045));d=U(d,vec2(wh,6.));}
  else{d=U(d,vec2(4.4+p.z,3.));vec3 s=p-vec3(1.02,1.12,-1.05);s.xz*=rot(1.25);d=U(d,vec2(cyl(s.xzy,.68,.045)-.01,3.));vec3 q=p-vec3(-.02,.0,-2.15);vec2 m=suit(q,vec3(-.3,1.02,.16),vec3(.3,1.05,.18));m=face(q,m,.1,0);d=U(d,m);}
  // Ansa with the reading in her hands
  vec3 q=p-vec3(OPEN<.5?-.36:-.42,0,OPEN<.5?-.5:-.12);q.xz*=rot(.12);vec2 m=suit(q,vec3(-.1,1.14,.27),vec3(.1,1.14,.27));m=face(q,m,.22,1);vec3 tb=q-vec3(0,1.17,.3);tb.yz*=rot(-.6);m=U(m,vec2(box(tb,vec3(.125,.085,.008),.004),3.));d=U(d,m);
  // Lio at the wheel, or beside the open hatch
  q=p-vec3(.62+.12*OPEN,0,-.92+.45*OPEN);q.xz*=rot(OPEN<.5?-2.2:.75);m=OPEN<.5?suit(q,vec3(-.06,1.26,.5),vec3(.13,1.05,.48)):suit(q,vec3(-.27,.94,.1),vec3(.2,1.5,.36));m=face(q,m,.05,2);d=U(d,m);
  if(OPEN<.5){q=p-vec3(-1.02,0,-.5);q.xz*=rot(.2);m=suit(q,vec3(-.16,1.0,.2),vec3(.16,1.22,.44));m=face(q,m,.0,0);d=U(d,m);vec3 b=q-vec3(.16,1.22,.47);d=U(d,vec2(min(cap(b,vec3(0,-.09,-.02),vec3(0,.04,0),.022,.022),cap(b,vec3(0,.04,0),vec3(-.01,.07,.15),.014,.01)),6.));vec3 fl=b-vec3(-.01,.09,.22);fl.yz*=rot(-.25);d=U(d,vec2(ell(fl,vec3(.018,.018,.085)),4.));}
  return d;}
vec2 light(vec3 p,vec3 n,vec3 rd,float m){if(m>3.5&&m<4.5)return vec2(1.,1.);vec3 l=LP-p;float D=length(l);l/=D;float a=max(dot(n,l)*.9+.1,0.)*shadow(p+n*.01,LP,12.)*(OPEN<.5?2.3:.8)/(.5+D*D*.8);if(OPEN>.5){vec3 L=vec3(.1,1.5,-3.6);vec3 k=L-p;float E=length(k);k/=E;a+=1.9*max(dot(n,k),0.)*shadow(p+n*.01,L,10.)/(.5+E*E*.28);}a+=.17*ao(p,n);float alb=m<1.5?1.:m<2.5?1.1:m>5.5?.36:m>4.5?.55:.62;float g=(m>2.5&&m<3.5&&GROW>0.&&p.y>.05)?veins(length(p.xy-vec2(0,1.1))<1.2&&p.z<-1.3?vec3(p.xy,length(p.xy-vec2(0,1.12))*1.5):p):0.;return vec2(pow(clamp(a*alb+.25*g*GROW,0.,1.),.65),.9*GROW*smoothstep(.25,.8,g)*step(length(p-vec3(1.02,1.12,-1.05)),9.));}
vec4 sky(vec3 r,vec2 u){return vec4(.2,0.,0.,0.);}` });
scenes.schiff = ship(0, 0.0); scenes.rumpf = ship(1, 1);
