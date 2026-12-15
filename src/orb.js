/* Jetyar Orb engine — verbatim from the shopping / search / cart prototypes (one build), wrapped so the teaser
   drives it with a virtual clock (frame-exact, scrubbable). Patch: the GL draw is skipped while catching up. */
window.makeOrbEngine = function (env) {
  const { performance, requestAnimationFrame, cancelAnimationFrame, setTimeout, clearTimeout, Math, ResizeObserver, IntersectionObserver } = env;
const STATES = ['neutral', 'listening', 'thinking', 'focused', 'talking', 'happy', 'excited', 'surprised',
  'confused', 'sorry', 'wink', 'shy', 'content', 'sleepy', 'yawn', 'blowing', 'tickled'];
const EVENTS = ['success', 'error', 'greet', 'demo'];

/* ================= shader ================= */
const FS = `#version 300 es
precision highp float;
uniform vec2 uRes,uSquash,uGaze,uOffset,uSqueeze,uScan;uniform float uFlow,uBlush,uGlow,uEmit,uDim,uDark;
uniform float uSkin,uGhost,uTime,uWave,uNinja,uStar;uniform vec3 uFace,uTouch,uGlowC;uniform vec4 uMood,uEyeL,uEyeR,uLidL,uLidR,uMouth,uMouth2;
out vec4 o;
vec3 dir(float a,float b){return vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));}
float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float njBand(float y){return smoothstep(.19,.24,y)*(1.-smoothstep(.38,.43,y));}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
/* ghost = a flat icon silhouette inflated like a pillow: front and back faces, fat soft rounded rim */
float gSD(vec2 q,float w,float t){
  float body=max(q.y>0.?length(q)-1.:abs(q.x)-1.,-.28-q.y);
  float l=1e3;
  for(int i=0;i<3;i++){float fi=float(i)-1.;
    l=min(l,length(q-vec2(fi*.6667,-.28+w*.06*sin(t*7.+fi*2.1)))-.3333);}
  return smin(body,l,.1);
}
float gH(vec2 q,float w,float t){
  float e=clamp(-gSD(q,w,t)/.5,0.,1.),rim=sqrt(1.-(1.-e)*(1.-e));
  float puff=max(1.-.25*q.x*q.x-.2*(q.y-.15)*(q.y-.15),0.);
  return rim*(.45+.3*puff);
}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
float arcS(vec2 p,float w,float k,float t){
  float uc=clamp(p.x,-w,w),x=uc/w,f=k*(1.-x*x)-k*.5,fp=-2.*k*x/w;
  return length(vec2(p.x-uc,(p.y-f)/sqrt(1.+fp*fp)))-t;}
vec2 tang(vec3 m,vec3 e){vec3 tu=normalize(vec3(e.z,0.,-e.x));vec3 tv=cross(e,tu);return vec2(dot(m,tu),dot(m,tv));}
float fill(float d){float aa=fwidth(d)*.85;return 1.-smoothstep(-aa,aa,d);}
void main(){
  vec2 p=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  float R=.6;vec2 g=vec2(uOffset.x,.02);vec2 c=g+vec2(0.,uOffset.y);
  float lift=clamp(uOffset.y*3.,0.,.6);
  vec2 sp=(p-vec2(g.x,g.y-R-.055))/vec2(R*.58*uSquash.x*(1.-lift*.5),.085*(1.-lift*.3));   /* softer: narrower, taller blur */
  float sh=exp(-dot(sp,sp))*.12*(1.-lift*.7);   /* lighter (was .26) */
  sh*=mix(1.,.5+uEmit*.4,uDark);
  vec3 shC=mix(mix(vec3(.06,.05,.14),uGlowC*.55,uDark),mix(vec3(.98,.33,.32),uGlowC,.3),uSkin);sh*=1.+uSkin*.1;
  shC=mix(shC,mix(vec3(.08,.09,.2),uGlowC*.5,uDark),uGhost);
  vec4 col=vec4(shC*sh,sh);
  vec2 q=p-c;q.y=(q.y+R)/uSquash.y-R;q.x/=uSquash.x;
  float cr=cos(uFace.z),sr=sin(uFace.z);q=mat2(cr,-sr,sr,cr)*q;q/=R;
  float r=length(q),px=2./(uRes.y*R);
  /* ghost: minimal icon silhouette (round dome, straight sides, three soft scallops) shaded as one
     smooth solid. No flare, no sharp corners. Scallops hold still; they only sway in lively moods (uWave). */
  float gsd=1.;
  float ey=1.;
  float dd=mix(r-1.,gsd,uGhost);
  float ha=exp(-max(dd,0.)*6.5)*(.05+.42*uGlow+uEmit*.35)*step(0.,dd)*(1.-uGhost);
  ha+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*step(.002,ha);ha=max(ha,0.);
  col+=vec4(uGlowC*ha,ha);
  float zS=sqrt(max(1.-r*r,0.));vec3 nS=vec3(q,max(zS,.001));
  float fm=1.;
  float ao=1.;
  vec3 nC=vec3(0.,0.,1.);
  if(uGhost>.001&&gsd<0.){const float E=.006;
    float hx=gH(q+vec2(E,0.),uWave,uTime)-gH(q-vec2(E,0.),uWave,uTime),hy=gH(q+vec2(0.,E),uWave,uTime)-gH(q-vec2(0.,E),uWave,uTime);
    nC=normalize(vec3(-hx/(2.*E),-hy/(2.*E),1.));}
  vec3 n=normalize(mix(nS,nC,uGhost));float z=n.z;
  vec3 f=dir(uFace.x,uFace.y),rt=normalize(vec3(f.z,0.,-f.x)),up=cross(f,rt);
  /* the face lives on its own sphere. Star's is smaller and a little low, like bot-avatars' face sphere
     (radius 30 x faceScale .82 in a 38-unit head), so its eyes turn and foreshorten in true perspective */
  vec2 qf=(q-vec2(0.,-.053*uStar))*mix(1.,38./24.6,uStar);float rF=length(qf);fm=1.-uGhost*smoothstep(.97,1.,mix(r,rF,uStar));
  vec3 nF=normalize(vec3(qf,max(sqrt(max(1.-rF*rF,0.)),.001)));vec3 m=vec3(dot(nF,rt),dot(nF,up),dot(nF,f));
  float t=uFlow;
  float w1=sin(m.x*2.2+t*.8+sin(m.y*2.8-t*.6)*1.5);
  float w2=sin(m.y*2.6-t*.7+sin(m.z*3.1+t*.5)*1.3);
  vec3 base=mix(vec3(.73,.67,1.),vec3(1.,.77,.71),smoothstep(-1.,1.,-m.y*.7+m.x*.45+w1*.5));
  base=mix(base,vec3(.62,.92,.92),smoothstep(.2,1.,w2*.65-m.x*.35)*.55);
  {vec3 rb=mix(vec3(.97,.2,.33),vec3(.84,.09,.24),smoothstep(-.6,1.,-m.y*.65-m.x*.25));
   vec3 il=dir(.42,.3);float ik=exp(-(1.-dot(m,il))*3.2);
   rb=mix(rb,vec3(1.,.47,.4),ik*.5);
   rb+=vec3(.05,.01,.02)*(w1*.5+w2*.3);
   base=mix(base,rb,uSkin);}
  {vec3 gb=mix(vec3(.98,.98,1.),vec3(.8,.8,.9),smoothstep(.6,-.7,q.y));
   base=mix(base,gb,uGhost);}
  /* ninja: soft knitted black hood with a thick rolled cuff; an eye opening shows the skin underneath */
  float slit=1.;
  if(uNinja>.001&&r<1.03){
   float ang=atan(m.x,max(m.z,.001));
   slit=m.z>0.?rbox(vec2(ang,m.y+.01),vec2(.98,.24),.17):1.;
   float sw=max(fwidth(slit),.003);float inS=1.-smoothstep(-sw,sw,slit);   // pixel-exact soft edge, no stair-steps
   float front=smoothstep(-.05,.4,m.z);
   /* thick mask: a soft, wide bulge around the opening (no sharp ridge) */
   if(m.z>0.){const float e=.01;
     float gx=rbox(vec2(ang+e,m.y+.01),vec2(.98,.24),.17)-rbox(vec2(ang-e,m.y+.01),vec2(.98,.24),.17);
     float gy=rbox(vec2(ang,m.y+.01+e),vec2(.98,.24),.17)-rbox(vec2(ang,m.y+.01-e),vec2(.98,.24),.17);
     /* thick fabric edge: the flat hood rounds over like a quarter circle and turns into the opening,
        so the cut shows its thickness (a lit top, a shaded inner wall), then the skin sits behind it */
     float fz=smoothstep(.1,.45,nS.z/max(length(nS),1e-3));   // fade out toward the silhouette so it never flips dark
     vec3 G=rt*gx+up*gy;G/=max(length(G),1e-4);
     float u=slit>0.?clamp(1.-slit/.12,0.,1.)*.93:0.;
     n=normalize(mix(n,n*sqrt(1.-u*u)-G*u,uNinja*fz));}   // z stays the sphere's: no rim glow along the cut
   /* rolled cuff: one smooth rounded bulge across the forehead, no edges */
   float cy=(m.y-.38)/.09,cuff=exp(-cy*cy)*front;
   n=normalize(n+up*cy*cuff*.5*uNinja*(1.-inS)*smoothstep(.1,.45,nS.z/max(length(nS),1e-3)));
   /* knit: very fine, low-contrast V stitches, only on the front of the hood */
   float pa=atan(m.x,m.z),pf=clamp(uRes.y/450.,0.,1.)*front*(1.-inS);
   float col=pa*40.,zz=abs(fract(col)-.5);
   float kn=abs(fract(m.y*40.+zz*.9)-.5)*2.;
   kn=smoothstep(.15,.85,kn)*(.75+.25*smoothstep(.0,.25,zz));
   vec3 hood=vec3(.085,.085,.1)*(1.+(kn-.5)*.22*pf)*(1.+cuff*.4);
   hood+=vec3(.05,.05,.065)*pow(1.-max(z,0.),2.);   // soft fabric sheen toward the edges
   /* skin set deep inside: soft overhang shadow under the top edge, light falling on the lower half */
   vec3 sk=mix(vec3(.99,.91,.89),vec3(.84,.7,.68),smoothstep(-.22,.2,m.y+.01));
   sk*=(.5+.5*smoothstep(0.,-.15,slit))*(1.-.3*smoothstep(.04,.23,m.y+.01));
   base=mix(base,mix(hood,sk,inS),uNinja);}
  base=mix(base,uMood.rgb,uMood.a*(1.-uSkin*.65)*(1.-uGhost*.55)*(1.-uNinja*.85));
  vec4 FA=vec4(0.);   // ghost: the face alone, laid over the plastic body
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec3 e=dir(s*.6,-.16);vec2 uv=tang(m,e);
    float b=exp(-dot(uv,uv)/(.006+uBlush*.002))*step(0.,dot(m,e))*fm*(1.-uNinja);
    base=mix(base,mix(mix(vec3(1.,.42,.6),vec3(1.,.74,.8),uSkin),vec3(1.,.72,.8),uGhost),clamp(b*uBlush*(.6-uSkin*.15),0.,1.));
    {float k=clamp(b*uBlush*.45,0.,1.);FA=vec4(vec3(1.,.72,.8)*k+FA.rgb*(1.-k),k+FA.a*(1.-k));}}
  for(int i=0;i<2;i++){float s=i==0?-1.:1.;vec4 E=i==0?uEyeL:uEyeR;vec4 Ld=i==0?uLidL:uLidR;float Sq=i==0?uSqueeze.x:uSqueeze.y;
    vec3 e=dir(s*mix(.36,.43,uStar),mix(mix(mix(.1,.03,uGhost),-.01,uNinja),-.033,uStar));float fac=dot(m,e);
    vec2 uv=tang(m,e)-uGaze*.035;
    uv.x-=uv.y*.42*uSkin*(1.-E.y)*(1.-Sq);
    float W=.13*E.w*(1.-uSkin*.12+uGhost*.385+uNinja*.05-uStar*-.23),H=.23*E.w*(1.-uSkin*.1-uGhost*.087-uNinja*.18-uStar*-.161);vec2 b=vec2(W,max(H*E.x,.03));
    float d0=rbox(uv,b,min(b.x,b.y)*(1.-uSkin*.72));
    d0=mix(d0,max(d0,uv.y-(b.y*.5+s*uv.x*.6)),uNinja);   // ninja: fierce, inward-slanted tops
    float ox=clamp(uv.x*s/W,-1.2,1.2);
    float topL=b.y*(1.-2.*Ld.x)-Ld.y*ox*b.y*.6;
    float botL=-b.y*(1.-2.*Ld.z)+Ld.z*b.y*.5*(1.-ox*ox);
    d0=smax(d0,uv.y-topL,.03);d0=smax(d0,botL-uv.y,.03);
    float d=mix(d0,arcS(uv,W*1.1,E.z,.03),E.y);
    vec2 ap=vec2(-s*W*.7,0.),e1=vec2(s*W*.85,H*.4),e2=vec2(s*W*.85,-H*.4);
    d=mix(d,min(seg(uv,ap,e1),seg(uv,ap,e2))-.032,Sq);
    float a=fill(d)*smoothstep(0.,.2,fac)*fm*smoothstep(0.,.04,E.x)*mix(1.,1.-smoothstep(-.01,.01,slit),uNinja);
    vec3 eyeC=mix(vec3(.07,.07,.13),vec3(.24,.2,.46),clamp(-uv.y/b.y*.5+.1,0.,1.)*.55);
    eyeC+=uGlowC*uEmit*.12*clamp(-uv.y/b.y,0.,1.);
    eyeC=mix(eyeC,mix(vec3(1.,.98,.98),vec3(1.,.86,.88),clamp(-uv.y/b.y*.5+.5,0.,1.)*.5),uSkin);
    eyeC=mix(eyeC,vec3(.118,.102,.2),uGhost);
    eyeC=mix(eyeC,vec3(.07,.07,.12),uNinja);
    base=mix(base,eyeC,a);
    FA=vec4(eyeC*a+FA.rgb*(1.-a),a+FA.a*(1.-a));
    float open=(1.-E.y)*(1.-Sq)*smoothstep(.25,.6,E.x)*(1.-uSkin)*(1.-uGhost)*(1.-uNinja);
    vec2 h1=(uv-vec2(-W*.32,b.y*.52))/vec2(W*.34,max(b.y*.2,.004));
    vec2 h2=(uv-vec2(W*.36,-b.y*.5))/vec2(W*.17,max(b.y*.09,.002));
    float hl=fill(length(h1)-1.)*.95+fill(length(h2)-1.)*.6;
    base=mix(base,vec3(1.),clamp(hl*open*a,0.,1.));}
  {vec3 e=dir(uMouth2.y,-.24);vec2 uv=tang(m,e);
   float ct=cos(uMouth2.z),st=sin(uMouth2.z);uv=mat2(ct,-st,st,ct)*uv;
   /* per-character mouth: Red gets a wider, thinner, flatter line; Ghost a slightly smaller one */
   float w=uMouth.z*mix(mix(1.,1.35,uSkin),.9,uGhost),h=uMouth.w*mix(mix(1.,.8,uSkin),.95,uGhost);
   float ws=mix(mix(1.,1.5,uSkin),.85,uGhost),ks=mix(mix(1.,.45,uSkin),.9,uGhost),th=mix(mix(.022,.018,uSkin),.02,uGhost);
   float dArc=arcS(uv,max(w*1.5*ws,.02),-uMouth2.x*ks,th);
   float dBox=rbox(uv,vec2(w,h),min(w,h));
   vec2 du=uv-vec2(0.,h*.45);float dD=max(length(du/vec2(w,h*1.45))-1.,du.y)*min(w,h);
   float d=mix(dArc,mix(dBox,dD,uMouth2.w),uMouth.y);
   float a=fill(d)*uMouth.x*step(0.,dot(m,e))*fm*(1.-uNinja);
   vec3 mc=mix(mix(vec3(.2,.07,.17),mix(vec3(1.,.97,.97),vec3(.38,.03,.1),uMouth.y),uSkin),vec3(.118,.102,.2),uGhost);
   float tg=fill(length((uv-vec2(0.,-h*.95))/vec2(w*.62,h*.55))-1.)*uMouth.y*smoothstep(.03,.05,h);
   base=mix(base,mix(mc,vec3(1.,.48,.6),tg),a);
   FA=vec4(mix(mc,vec3(1.,.48,.6),tg)*a+FA.rgb*(1.-a),a+FA.a*(1.-a));}
  vec2 dp=(p-uTouch.xy)/R;float pk=uTouch.z*exp(-dot(dp,dp)/.03)*step(dd,0.);
  n=normalize(n+vec3(dp*pk*2.6,-pk*.5));
  vec3 L=normalize(vec3(-.45,.62,.64));
  float dif=dot(n,L)*.5+.5;
  vec3 lit=base*mix(mix(.6+.5*dif,.4+.68*dif,uGhost),.72+.38*dif,uNinja)*(1.-pk*.1)*ao;
  lit*=1.-.2*smoothstep(.1,-1.,n.y)*(1.-uGhost*.6);
  lit*=1.-.12*uGhost*exp(-ey*12.)*step(q.y,0.);
  lit+=uGlowC*uEmit*pow(z,1.6)*.32;
  float fr=pow(1.-z,2.6);
  lit+=mix(mix(mix(vec3(.78,.68,1.),uGlowC,.65),mix(vec3(1.,.5,.45),uGlowC,.45),uSkin),mix(vec3(.8,.86,1.),uGlowC,.5),uGhost)*fr*(.36+uGlow*.8+uEmit*.7)*(1.-uSkin*.3)*(1.-uGhost*.5);
  vec3 hv=normalize(L+vec3(0.,0.,1.));float nh=max(dot(n,hv),0.);
  lit+=(pow(nh,110.)*.8+pow(nh,9.)*.09)*(1.-uSkin*.6)*(1.-uGhost*.2)*(1.-uNinja*.92);
  float sb=exp(-pow(m.x*.8+m.y*.6-uScan.y,2.)/.025)*uScan.x*smoothstep(0.,.3,z);
  lit+=mix(vec3(1.),uGlowC,.5)*sb*.28;
  lit*=1.-uDim;
  float ea=1.-smoothstep(-px,px,dd);
  vec4 oF=col*(1.-ea)+(ea>0.?vec4(lit*ea,ea):vec4(0.));   // never let lighting maths leak outside the body
  vec4 oG=vec4(FA.rgb*.93*(1.-uDim),FA.a*.93);oG+=col*(1.-oG.a);
  o=mix(oF,oG,uGhost);
}`;
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

/* ================= expressions =================
   Every numeric key eases toward its target. g = glow/halo colour, emit = inner light,
   m/ma = body colour shift and its amount, dim = overall dimming.                      */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const BASE = {eLo:1,eLc:0,eLa:.1,eLs:1,eLq:0,eRo:1,eRc:0,eRa:.1,eRs:1,eRq:0,lLt:0,lLk:0,lLb:0,lRt:0,lRk:0,lRb:0,
  mA:0,mMix:0,mw:.05,mh:.028,mk:.04,mx:0,mt:0,mD:0,blush:.2,glow:.08,swirl:.35,roll:0,gx:0,gy:0,follow:1,hy:0,hp:0,
  g:'#a493ff',emit:.18,m:'#ffffff',ma:0,dim:0,hr:1.1};
const both = (o, k, v) => { o['eL' + k] = v; o['eR' + k] = v; return o; };
const lids = (o, t, k, b) => Object.assign(o, {lLt:t,lLk:k,lLb:b,lRt:t,lRk:k,lRb:b});
const PRESET = {
  neutral: {},
  listening: both(both({glow:.45,roll:.14,follow:.55,g:'#7fd8ff',emit:.45}, 'o', 1.08), 's', 1.06),
  thinking: {eLo:.9,eRo:.9,mA:1,mw:.03,mh:.02,mk:-.012,mx:0,mt:.12,swirl:1.8,glow:.25,follow:.15,hy:0,hp:.22,gx:0,gy:.8,g:'#9b8cff',emit:.4,hr:1.8},
  focused: lids({hp:-.06,follow:.3,gy:-.25,mA:1,mw:.03,mh:.02,mk:0,swirl:2.2,glow:.22,g:'#6fdccf',emit:.38,hr:1.6}, .2, -.4, .08),
  talking: {mA:1,mMix:1,mw:.12,mh:.085,mD:.6,blush:.32,glow:.25,follow:.5,g:'#c6b8ff',emit:.32},
  happy: lids(both({mA:1,mk:.055,blush:.85,glow:.2,g:'#ffb38a',emit:.38,m:'#ffc8b0',ma:.1,hr:1.4}, 's', 1.04), 0, 0, .24),
  excited: lids(both(both({mA:1,mMix:1,mw:.15,mh:.11,mD:1,blush:.8,glow:.4,follow:.6,g:'#ffcf5a',emit:.65,m:'#ffd88a',ma:.16,hr:2.4}, 'o', 1.12), 's', 1.1), 0, 0, .14),
  surprised: both(both({mA:1,mMix:1,mw:.06,mh:.075,glow:.3,follow:.6,g:'#ffffff',emit:.5,hr:2}, 'o', 1.22), 's', 1.14),
  confused: {roll:-.17,hy:-.12,follow:.4,gx:-.35,gy:.45,eLo:1.08,eLs:1.06,eRo:.8,eRs:.82,mA:1,mw:.045,mk:-.02,mx:.12,mt:.28,blush:.15,emit:.1,m:'#c4bce0',ma:.18},
  sorry: lids({hp:-.14,follow:.25,gy:-.45,mA:1,mw:.04,mk:-.035,blush:.5,glow:.1,swirl:.5,g:'#ff5d6c',emit:.22,m:'#ff8d98',ma:.3,dim:.04,hr:.8}, .26, .7, 0),
  wink: {roll:.1,eRc:1,eRa:0,eLo:1.05,eLs:1.02,mA:1,mw:.045,mk:.05,mx:.05,mt:-.12,blush:.55,glow:.18,g:'#ffcf5a',emit:.3},
  shy: lids(both({roll:.12,follow:-.35,hp:-.08,gx:-.7,gy:-.45,mA:1,mw:.032,mk:.03,mx:-.06,blush:1.35,glow:.15,g:'#ff9ec7',emit:.28,m:'#ffb6cf',ma:.14,hr:1.9}, 's', .94), 0, 0, .26),
  content: lids(both({mA:1,mk:.05,blush:1.1,glow:.3,follow:.1,hp:.05,g:'#ff9ec7',emit:.55,m:'#ffc0d8',ma:.15,swirl:.25,hr:.9}, 'o', .92), .32, 0, .18),
  sleepy: both(both({hp:-.22,follow:0,blush:.3,glow:0,swirl:.1,g:'#7aa0ff',emit:.06,m:'#8ea4dc',ma:.22,dim:.12,hr:.6}, 'c', 1), 'a', -.04),
  yawn: both(both({hp:.12,follow:0,mA:1,mMix:1,mw:.05,mh:.085,blush:.25,emit:.1,dim:.05}, 'c', 1), 'a', -.03),
  blowing: lids(both({mA:1,mMix:1,mw:.03,mh:.03,blush:1,glow:.4,follow:.3,hy:.12,hp:.04,g:'#ffcf5a',emit:.75,m:'#ffd9a0',ma:.12,hr:2.2}, 'o', 1.06), 0, 0, .2),
  tickled: both({mA:1,mMix:1,mw:.16,mh:.12,mD:1,blush:1.15,glow:.45,follow:.15,swirl:1.4,g:'#ff8fc4',emit:.55,m:'#ffb0d0',ma:.18,hr:2.6}, 'q', 1),
};
/* skins: same rig and states, different look. Red keeps JetRed's crimson body, slanted white eyes,
   red halo and orange comet; a few glow colours follow the skin. */
const SKINS = {
  pink: {u: 0, gh: 0, nj: 0, name: 'Nanas', ring: '#7fd8ff', g: {}},
  red: {u: 1, gh: 0, nj: 0, name: 'Red', ring: '#ff4d6d',
    g: {neutral: '#fa5351', listening: '#ff4d6d', thinking: '#ff8c33', focused: '#ff8c33', talking: '#ff7a6b', confused: '#fa5351', yawn: '#fa5351', content: '#ff7a8a'}},
  ghost: {u: 0, gh: 1, nj: 0, name: 'Ghost', ring: '#b8c6ff',
    g: {neutral: '#c9d4ff', listening: '#b8c6ff', confused: '#c9d4ff', yawn: '#c9d4ff', content: '#d8c9ff'}},
  ninja: {u: 0, gh: 0, nj: 1, name: 'Ninja', ring: '#c9cde0',
    g: {neutral: '#9aa3c7', listening: '#c9cde0', confused: '#9aa3c7', yawn: '#9aa3c7', content: '#b9a8d8'}},
  star: {u: 0, gh: 1, nj: 0, st: 1, lib: 'star', unitsR: 38, bob: .06, name: 'Star', ring: '#ffd86b',
    g: {neutral: '#ffd86b', listening: '#ffe08a', confused: '#ffd86b', yawn: '#ffd86b', content: '#ffc98a'}},
};
SKINS.ghost.lib = 'ghost'; SKINS.ghost.unitsR = 33; SKINS.ghost.bob = .1;
const NUM = {}; // expanded numeric presets (pink)
const NUMS = {pink: NUM, red: {}, ghost: {}, ninja: {}, star: {}};
for (const k in PRESET) {
  const p = {...BASE, ...PRESET[k]}, out = {};
  for (const key in p) {
    if (key === 'g' || key === 'm') hex(p[key]).forEach((v, i) => out[key + 'rgb'[i]] = v);
    else out[key] = p[key];
  }
  NUM[k] = out;
  for (const sk of ['red', 'ghost', 'ninja', 'star']) {
    const rp = {...p, g: SKINS[sk].g[k] || p.g}, ro = {};
    for (const key in rp) {
      if (key === 'g' || key === 'm') hex(rp[key]).forEach((v, i) => ro[key + 'rgb'[i]] = v);
      else ro[key] = rp[key];
    }
    NUMS[sk][k] = ro;
  }
}
const SEQ = {
  success: [['blowing', 1900], ['excited', 1800], ['happy', 1400]],
  error: [['surprised', 240], ['sorry', 2800]],
  greet: [['surprised', 320], ['happy', 1600]],
  demo: [['surprised', 450], ['listening', 1500], ['thinking', 1600], ['focused', 1300], ['talking', 2000], ['blowing', 1900], ['excited', 1600], ['happy', 1300]],
};
const FLASH = {error: '#ff3b4f', success: '#ffd36b', greet: '#ffffff'};
const COLORS = ['#9b8cff', '#ff8fc4', '#6fdccf', '#ffcf5a', '#ff9f80', '#b9e86a'];

function createOrb(host, opts = {}) {
  const o = Object.assign({
    initialState: 'neutral', followPointer: true, tickle: true, sound: false, idleLife: true, haptics: true,
    inkColor: null, lookX: 0, label: 'دستیار خرید', skin: 'pink', onStateChange: null, onTickle: null, onPet: null, onTap: null,
  }, opts);

  /* ---------- DOM ---------- */
  const root = document.createElement('div');
  root.setAttribute('role', 'img'); root.setAttribute('aria-label', o.label);
  root.style.cssText = 'position:relative;width:100%;height:100%;touch-action:pan-y pinch-zoom;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none';
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;cursor:default;-webkit-tap-highlight-color:transparent';
  const fx = document.createElement('canvas');
  fx.style.cssText = 'position:absolute;left:-45%;top:-45%;width:190%;height:190%;pointer-events:none';
  const bodyCv = document.createElement('canvas');   // Ghost's plastic body (bot-avatars), under the face
  bodyCv.style.cssText = 'position:absolute;pointer-events:none;display:none';
  const bctx = bodyCv.getContext('2d');
  const bfx = document.createElement('canvas');   // behind the head: Ninja's tie
  bfx.style.cssText = fx.style.cssText;
  const bfctx = bfx.getContext('2d');
  root.append(bodyCv, bfx, cv, fx); host.appendChild(root);
  const gl = cv.getContext('webgl2', {premultipliedAlpha: true, antialias: true, alpha: true});
  const ctx = fx.getContext('2d');
  if (!gl) return fallback();

  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ('uStar uNinja uWave uGhost uTime uSkin uDark uScan uRes uSquash uGaze uOffset uSqueeze uFlow uBlush uGlow uEmit uDim uFace uTouch uGlowC uMood uEyeL uEyeR uLidL uLidR uMouth uMouth2')
    .split(' ').forEach(k => U[k] = gl.getUniformLocation(pr, k));

  // cached layout (no layout reads inside the frame loop) + adaptive resolution for weak GPUs
  let DPR = 1, quality = 1, cvW = 1, fxW = 1, fxH = 1, gBox = 100, gDpr = 1;
  function resize() {
    cvW = cv.clientWidth || 1; fxW = fx.clientWidth || 1; fxH = fx.clientHeight || 1;
    DPR = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, 720 / cvW) * quality);
    cv.width = Math.max(1, cvW * DPR | 0); cv.height = Math.max(1, cv.clientHeight * DPR | 0);
    gl.viewport(0, 0, cv.width, cv.height);
    fx.width = Math.max(1, fxW * DPR | 0); fx.height = Math.max(1, fxH * DPR | 0);
    bfx.width = fx.width; bfx.height = fx.height;
    /* the ghost body: its head (radius 33 in the 100-unit body box) matches the sphere's radius */
    gBox = (cvW * .6 / 2) * 100 / 33;
    gDpr = Math.min(2, window.devicePixelRatio || 1); bodyPx = -1;   // the body canvas is placed per type, on the next frame
  }
  /* size and place the body canvas so the type's box (px) has its centre on the sphere's centre */
  let bodyPx = -1;
  function placeBody(px) {
    bodyPx = px; const full = px * 1.5;
    bodyCv.style.width = bodyCv.style.height = full + 'px';
    bodyCv.style.left = (cvW / 2 - full / 2) + 'px'; bodyCv.style.top = (cvW / 2 - .01 * cvW - full / 2 - .1 * px) + 'px';
    bodyCv.width = bodyCv.height = Math.max(1, Math.round(full * gDpr));
  }
  const ro = new ResizeObserver(resize); ro.observe(root); resize();
  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, {rootMargin: '120px'}); io.observe(root);

  /* ---------- haptics (Android; silently ignored where unsupported) ---------- */
  const buzz = p => { if (o.haptics && navigator.vibrate && !matchMedia('(prefers-reduced-motion: reduce)').matches) try { navigator.vibrate(p); } catch (_) {} };

  /* ---------- sound: tiny synthesized chirps, no files ---------- */
  let ac = null, soundOn = false;
  function setSound(on) {
    soundOn = !!on;
    if (soundOn && !ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { soundOn = false; } }
    if (ac && ac.state === 'suspended') ac.resume();
  }
  function tone(f0, f1, dur, type = 'sine', vol = .05, delay = 0, vib = 0) {
    if (!soundOn || !ac || document.hidden) return;
    const t = ac.currentTime + delay, osc = ac.createOscillator(), g = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 18; lg.gain.value = vib; l.connect(lg).connect(osc.frequency); l.start(t); l.stop(t + dur); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    osc.connect(g).connect(ac.destination); osc.start(t); osc.stop(t + dur + .03);
  }
  const SFX = {
    listening: () => tone(700, 1100, .1, 'sine', .04),
    happy: () => { tone(620, 980, .11); tone(900, 1350, .13, 'sine', .045, .1); },
    excited: () => { [0, .09, .18].forEach((d, i) => tone(700 + i * 200, 1100 + i * 250, .1, 'sine', .045, d)); },
    surprised: () => tone(380, 1250, .16, 'sine', .05),
    confused: () => { tone(600, 820, .12, 'triangle', .05); tone(820, 560, .16, 'triangle', .045, .12); },
    sorry: () => tone(560, 300, .4, 'triangle', .06, 0, 6),
    wink: () => tone(1300, 1700, .07, 'sine', .035),
    shy: () => tone(900, 700, .18, 'sine', .03, 0, 10),
    content: () => tone(150, 130, .7, 'triangle', .05, 0, 9),
    yawn: () => tone(420, 220, .7, 'triangle', .04, 0, 4),
    blowing: () => tone(330, 560, .55, 'sawtooth', .025, .25, 14),
    tickle: () => tone(900 + Math.random() * 500, 1300 + Math.random() * 500, .06, 'sine', .035),
    pop: () => tone(220, 90, .06, 'square', .03),
    aha: () => { tone(700, 1600, .16, 'sine', .05); tone(1600, 2200, .12, 'sine', .04, .12); },
  };

  /* ---------- state ---------- */
  const GP = {yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, sx: 1, sy: 1, eyeOpen: 1, blinkL: 0, blinkR: 0, lookX: 0, lookY: 0, breath: 0, laugh: 0, whirl: 0, whirlAngle: 0, w: [1, 0, 0]};
  /* bodies drawn by bot-avatars (plastic), colour derived exactly as its React wrapper does */
  const GCS = {};
  if (window.BotAv) for (const t of ['ghost', 'star']) { const P = BotAv.botAvatarPresets[t], L = BotAv.LIGHT_DEFAULTS.other;
    const br = P.brightness ?? 1, sa = P.saturation ?? 1.5, vivid = Math.min(2.5, Math.max(1.5, sa)) - 1.5;
    const col = BotAv.richer(br === 1 && sa === 1 ? P.color : BotAv.shade(P.color, (Math.min(2, Math.max(0, br)) - 1) * .35, (Math.min(1.5, Math.max(0, sa)) - 1) * .5), vivid);
    GCS[t] = {path: new Path2D(BotAv.SHAPE_PATHS[t]), face: 'eyes', faceX: P.faceX, faceY: P.faceY, faceScale: P.faceScale,
      color: col, ink: 'rgba(0,0,0,0)', shading: 'plastic', shadow: L.shadow, highlight: L.highlight,
      depth: .65, roundness: 1, vivid, light: L.light, rim: L.rim, spread: L.spread, typeKey: t, still: true, dpr: 1, theme: 'light'}; }
  const GC = GCS.ghost || null;
  let skin = SKINS[o.skin] ? o.skin : 'pink', N = NUMS[skin], skinU = SKINS[skin].u, ghostU = SKINS[skin].gh, ninjaU = SKINS[skin].nj, starU = SKINS[skin].st || 0, bodyLib = SKINS[skin].lib || 'ghost', bobY = 0, waveU = 0;
  const cur = {...N.neutral}, tgt = {...N.neutral};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = o.initialState, mood = null, moodT = 0, seq = null;
  let mx = 0, my = 0, hasPointer = false, inside = false, prox = 0, lastMove = performance.now();
  let yaw = 0, pitch = 0, flow = 0, blink = 0, nextBlink = performance.now() + 2000, last = performance.now(), T = 0, hbPhase = 0;
  let sq = 0, sqv = 0, y = 0, vy = 0, airborne = false, landT = 0, shake = 0, hornU = 0, confettiFired = false;
  let tickle = 0, pat = 0, pressed = false, dragDist = 0, poke = 0, pokeX = 0, pokeY = 0, lastGiggle = 0, nextTickleHop = 0, lastHeart = 0;
  let px0 = 0, py0 = 0, lastPT = performance.now(), flash = 0, flashC = [1, 1, 1], hiddenAt = 0;
  let idleAct = null, nextIdle = performance.now() + 4000, wasFar = true, aha = 0, scan = 0, dark = 0, darkT = 0;
  const parts = [], floaters = [];

  function hop(v) { if (reduce) return; if (!airborne) { vy = v; airborne = true; sqv += 1.2; } }
  function doFlash(hexC, a = 1) { flashC = hex(hexC); flash = a; }
  function setMood(md) {
    if (md === mood) return;
    const prev = mood; mood = md; moodT = 0; Object.assign(tgt, N[md]);
    if (prev === 'thinking' && /talking|focused|happy|excited|wink|blowing/.test(md)) { aha = 1; hop(.5); doFlash('#ffffff', .45); SFX.aha(); }
    root.setAttribute('aria-label', `${o.label} — ${md}`);
    o.onStateChange && o.onStateChange(md);
    if (SFX[md] && prev) SFX[md]();
    if (md === 'surprised') { hop(.75); doFlash('#ffffff', .7); }
    if (md === 'happy' && prev) hop(.55);
    if (md === 'excited') hop(1);
    if (md === 'sorry') { shake = 1; buzz([35, 60, 35]); }
    if (md === 'blowing') { confettiFired = false; sqv -= 1.4; }
    if (md === 'tickled') { hop(.7); buzz([12, 30, 12, 30, 12]); o.onTickle && o.onTickle(); }
    if (md === 'content') { buzz([8, 70, 8]); o.onPet && o.onPet(); }
    if (md === 'shy') sqv -= .6;
  }
  const restState = () => (mode === 'auto' ? 'neutral' : mode);
  function runSeq(steps, name) {
    if (seq) { clearTimeout(seq.t); seq.resolve(); }
    if (name && FLASH[name]) doFlash(FLASH[name], name === 'error' ? 1.2 : 1);
    return new Promise(resolve => {
      seq = {i: 0, resolve};
      (function next() {
        if (!seq) return;
        if (seq.i >= steps.length) { const r = seq.resolve; seq = null; setMood(restState()); r(); return; }
        const [md, ms] = steps[seq.i++]; setMood(md); seq.t = setTimeout(next, ms);
      })();
    });
  }
  function cancelSeq() { if (seq) { clearTimeout(seq.t); const r = seq.resolve; seq = null; r(); } }

  /* ---------- pointer & touch: follow, proximity, tap, hold, pat vs tickle ---------- */
  const R = .6;
  let rect = cv.getBoundingClientRect(), ptype = 'mouse', proxT = 0, holdT = 0, holding = false, holdFired = false, revT = 0, spd = 0, pdx = 0, pdy = 0;
  function hitOf(x, y) { const W = rect.width; return {d: Math.hypot(x - (rect.left + W / 2), y - (rect.top + W / 2 - .01 * W)), rad: R * W / 2}; }
  function setPoke(x, y) { pokeX = (x - rect.left - rect.width / 2) / (rect.width / 2); pokeY = -(y - rect.top - rect.height / 2) / (rect.height / 2); }
  function look(x, y) {
    const s = Math.max(innerWidth, innerHeight) * .4;
    mx = Math.tanh((x - (rect.left + rect.width / 2)) / s * 1.4); my = Math.tanh(-(y - (rect.top + rect.height * .47)) / s * 1.4);
  }
  function onMove(e) {
    const now = performance.now(); ptype = e.pointerType || 'mouse';
    if (ptype !== 'mouse' && !pressed && e.buttons === 0) return;      // stray touch moves
    look(e.clientX, e.clientY);
    const hit = hitOf(e.clientX, e.clientY); inside = hit.d < hit.rad;
    cv.style.cursor = inside ? 'pointer' : 'default';
    proxT = Math.max(0, Math.min(1, 1 - (hit.d / hit.rad - 1) / 2.2));
    const dx = e.clientX - px0, dy = e.clientY - py0, dist = Math.hypot(dx, dy), dt = Math.max(8, now - lastPT) / 1000;
    if (dist > .5) { hasPointer = true; lastMove = now; }
    if (o.tickle && pressed && inside && dist > 1.5) {
      spd = spd * .65 + dist / dt / hit.rad * .35;                    // smoothed speed, radii / s
      const reversed = Math.hypot(pdx, pdy) > 3 && dx * pdx + dy * pdy < 0;   // scrubbing back and forth = tickle
      if (reversed) { tickle += .34 * Math.min(1.5, Math.max(.4, (spd - 2) / 4)); pat *= .5; revT = now; }
      else if (spd < 8 && now - revT > 300) pat += dist / hit.rad * .6;        // long, smooth strokes = pat
      pdx = pdx * .5 + dx * .5; pdy = pdy * .5 + dy * .5; dragDist += dist; holdT = now; setPoke(e.clientX, e.clientY);
    }
    px0 = e.clientX; py0 = e.clientY; lastPT = now;
  }
  function onDown(e) {
    ptype = e.pointerType || 'mouse'; rect = cv.getBoundingClientRect();
    const hit = hitOf(e.clientX, e.clientY); if (hit.d > hit.rad * 1.08) return;
    pressed = true; holding = false; holdFired = false; dragDist = 0; spd = 0; pdx = pdy = 0; inside = true; proxT = 1;
    px0 = e.clientX; py0 = e.clientY; lastPT = holdT = performance.now(); setPoke(e.clientX, e.clientY); look(e.clientX, e.clientY);
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    if (o.tickle) tickle += .34;
    sqv -= .9; lastMove = performance.now(); hasPointer = true; SFX.pop(); buzz(6);
  }
  function onUp() {
    if (!pressed) return;
    pressed = false;
    if (holding) { holding = false; runSeq([['happy', 900]]); }
    if (ptype !== 'mouse') { inside = false; proxT = 0; }
  }
  // a tap anywhere on the page draws its eyes there for a moment (touch has no hover)
  function onAnyDown(e) { if (e.pointerType !== 'mouse' && e.target !== cv) { rect = cv.getBoundingClientRect(); look(e.clientX, e.clientY); hasPointer = true; lastMove = performance.now(); ptype = e.pointerType; } }
  function onTouchMove(e) { if (pressed) e.preventDefault(); }          // the sphere owns the gesture, not the page
  function onClick(e) {
    // the canvas now sits on top of the card: only clicks on the ball itself count
    if (e && e.clientX !== undefined) { const h = hitOf(e.clientX, e.clientY); if (h.d > h.rad * 1.08) return; }
    if (dragDist > 12 || holdFired || tickle > .7 || pat > .4 || mood === 'tickled' || mood === 'content' || mood === 'shy' && ptype !== 'mouse') return;
    if (mood === 'sleepy' || mood === 'yawn') { runSeq(SEQ.greet, 'greet'); return; }
    hop(.45);
    o.onTap && o.onTap();
  }
  function onVis() {
    if (document.hidden) { hiddenAt = performance.now(); return; }
    if (hiddenAt && performance.now() - hiddenAt > 20000 && mode === 'auto') { lastMove = performance.now(); runSeq(SEQ.greet, 'greet'); }
  }
  if (o.followPointer) { window.addEventListener('pointermove', onMove, {passive: true}); window.addEventListener('pointerdown', onAnyDown, {passive: true}); }
  else cv.addEventListener('pointermove', onMove);
  cv.addEventListener('touchmove', onTouchMove, {passive: false});
  cv.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  cv.addEventListener('click', onClick);
  document.addEventListener('visibilitychange', onVis);

  /* ---------- projection: local face direction → fx canvas px ---------- */
  let F, RT, UP, sxv = 1, syv = 1, offX = 0, rollNow = 0;
  function basis() {
    const cb = Math.cos(pitch); F = [Math.sin(yaw) * cb, Math.sin(pitch), Math.cos(yaw) * cb];
    const l = Math.hypot(F[2], F[0]); RT = [F[2] / l, 0, -F[0] / l];
    UP = [F[1] * RT[2] - F[2] * RT[1], F[2] * RT[0] - F[0] * RT[2], F[0] * RT[1] - F[1] * RT[0]];
  }
  function toFx(x, yy) { const W = cvW, u = W / 2;
    return [((fxW - W) / 2 + W / 2 + x * u) * DPR, ((fxH - W) / 2 + W / 2 - yy * u) * DPR]; }
  function proj(a, b) {
    const cb = Math.cos(b), l = [Math.sin(a) * cb, Math.sin(b), Math.cos(a) * cb];
    const n = [0, 1, 2].map(i => RT[i] * l[0] + UP[i] * l[1] + F[i] * l[2]);
    const qx = n[0] * R, qy = n[1] * R, cr = Math.cos(rollNow), sr = Math.sin(rollNow);
    let x = cr * qx - sr * qy, yy = sr * qx + cr * qy; x *= sxv; yy = (yy + R) * syv - R;
    return toFx(x + offX, yy + .02 + y + bobY).concat(n[2]);
  }
  const center = () => toFx(offX, .02 + y + bobY + R * (syv - 1));

  /* ---------- FX ---------- */
  let ink = '#12121c', inkTick = 0;
  const S = () => Math.max(cvW, 170) * DPR / 360;
  function burst(x, yy, dirA, n, spread, speed) {
    if (reduce) n = Math.round(n * .3);
    const s = S();
    for (let i = 0; i < n; i++) {
      const a = dirA + (Math.random() - .5) * spread, v = speed * (.55 + Math.random() * .6) * s;
      parts.push({x, y: yy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.28, vr: (Math.random() - .5) * 14,
        w: (5 + Math.random() * 5) * s, h: (8 + Math.random() * 7) * s, c: COLORS[i % COLORS.length], round: Math.random() < .3,
        fl: Math.random() * 6.28, life: 0, max: 1.8 + Math.random() * .9});
    }
  }
  function drawParts(dt) {
    const s = S();
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life += dt; if (p.life > p.max) { parts.splice(i, 1); continue; }
      p.vy += 900 * s * dt; p.vx *= Math.pow(.25, dt); p.vy *= Math.pow(.45, dt); p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.fl += dt * 9;
      ctx.save(); ctx.globalAlpha = Math.min(1, (p.max - p.life) * 2.5); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.fl));
      ctx.fillStyle = p.c;
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w * .55, 0, 6.28); ctx.fill(); } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
  }
  function heartPath(s) { ctx.beginPath(); ctx.moveTo(0, s * .35); ctx.bezierCurveTo(-s * 1.1, -s * .35, -s * .45, -s * 1.05, 0, -s * .45);
    ctx.bezierCurveTo(s * .45, -s * 1.05, s * 1.1, -s * .35, 0, s * .35); ctx.fill(); }
  function drawText(txt, x, yy, size, color, alpha, rot = 0) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, yy); ctx.rotate(rot);
    ctx.font = `700 ${size}px 'Digikala', Tahoma, sans-serif`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, 0, 0); ctx.restore();
  }
  function drawFloaters(dt) {
    const s = S();
    for (let i = floaters.length - 1; i >= 0; i--) {
      const g = floaters[i]; g.life += dt; if (g.life > g.max) { floaters.splice(i, 1); continue; }
      const k = g.life / g.max, pop = Math.min(1, g.life * 8), x = g.x + Math.sin(g.life * 5 + g.ph) * 5 * s, yy = g.y - k * g.rise * s;
      if (g.heart) { ctx.save(); ctx.globalAlpha = (1 - k) * pop; ctx.translate(x, yy); ctx.rotate(g.rot); ctx.fillStyle = g.c; heartPath(g.size * (.6 + .4 * pop)); ctx.restore(); }
      else drawText(g.t, x, yy, g.size * (.6 + .4 * pop), g.c, (1 - k) * pop, g.rot);
    }
  }
  function drawStar(x, yy, r, a, c = '#ffcf5a') {
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, yy); ctx.fillStyle = c; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .28 : r, an = i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](Math.sin(an) * rr, -Math.cos(an) * rr); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawHorn(u) {
    if (u < .01) return null;
    const m = proj(cur.mx, -.24); if (m[2] < 0) return null;
    const Rp = cvW * DPR * R / 2, L = Rp * 1.25, w = Rp * .12, ds = Rp * .02;
    const x = m[0], yy = m[1], a = -.22 + yaw * .5, mpL = Rp * .16, mx2 = x + Math.cos(a) * mpL, my2 = yy + Math.sin(a) * mpL;
    const pts = [[mx2, my2]]; let px = mx2, py = my2, ang = a; const straight = L * u;
    for (let s = 0; s < L; s += ds) {
      if (s > straight) { const k = (s - straight) / Math.max(L - straight, 1); ang += ds / (Rp * (.17 - .11 * k)); }
      px += Math.cos(ang) * ds; py += Math.sin(ang) * ds; pts.push([px, py]);
    }
    ctx.save(); ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.strokeStyle = '#ff6fae'; ctx.stroke();
    ctx.setLineDash([w * .55, w * .65]); ctx.lineCap = 'butt'; ctx.lineWidth = w * .98; ctx.strokeStyle = '#ffd65e'; ctx.stroke();
    ctx.setLineDash([]); ctx.lineWidth = w * .18; ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1] - w * .25) : ctx.moveTo(p[0], p[1] - w * .25)); ctx.stroke();
    if (u > .8) {
      const e = pts[pts.length - 1], p2 = pts[pts.length - 3], ta = Math.atan2(e[1] - p2[1], e[0] - p2[0]);
      ctx.strokeStyle = '#9b8cff'; ctx.lineWidth = Rp * .018; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i++) { const aa = ta + i * .28 + Math.sin(T * 18 + i) * .12, k = Rp * .14 * (u - .8) * 5;
        ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] + Math.cos(aa) * k, e[1] + Math.sin(aa) * k); ctx.stroke(); }
    }
    ctx.lineCap = 'round'; ctx.lineWidth = w * .8; ctx.strokeStyle = '#3b2f6b'; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(mx2, my2); ctx.stroke();
    ctx.restore();
    return pts[pts.length - 1];
  }
  function drawDrop(t) {
    const k = (t % 1.6) / 1.6, p = proj(.62, .34 - k * .25); if (p[2] < 0) return;
    const s = S(), a = Math.min(1, k * 5) * Math.min(1, (1 - k) * 4);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(p[0] + 6 * s, p[1]);
    const g = ctx.createLinearGradient(0, -14 * s, 0, 10 * s); g.addColorStop(0, '#d9f1ff'); g.addColorStop(1, '#7cc4ff');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -15 * s); ctx.bezierCurveTo(7 * s, -4 * s, 10 * s, 2 * s, 10 * s, 5 * s);
    ctx.arc(0, 5 * s, 10 * s, 0, Math.PI); ctx.bezierCurveTo(-10 * s, 2 * s, -7 * s, -4 * s, 0, -15 * s); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(-4 * s, 4 * s, 2.2 * s, 3.5 * s, -.3, 0, 6.28); ctx.fill(); ctx.restore();
  }
  /* thinking: three light motes orbit the head in the orb's own glow colour */
  let glowNow = [.64, .58, 1];
  function drawMotes(c, Rp, s) {
    const a = Math.min(1, moodT * 2), col = glowNow.map(v => Math.round(v * 255)).join(',');
    for (let i = 0; i < 3; i++) {
      for (let tr = 0; tr < 5; tr++) {                       // short fading trail
        const an = T * 2.6 + i * 2.094 - tr * .05, depth = Math.sin(an);
        const x = c[0] + Math.cos(an) * Rp * .62, yy = c[1] - Rp * 1.12 + depth * Rp * .15;
        const r = (2.6 + 1.8 * (depth + 1) / 2) * s * (1 - tr * .15), al = a * (.4 + .6 * (depth + 1) / 2) * (1 - tr * .22);
        const g = ctx.createRadialGradient(x, yy, 0, x, yy, r * 3);
        g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(.3, `rgba(${col},${al * .9})`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, yy, r * 3, 0, 6.28); ctx.fill();
      }
    }
  }
  /* JetRed thinking: an orange comet circles the head on a tilted orbit, hidden while it passes behind */
  function drawComet(c, Rp, s) {
    const tilt = -.32, ct = Math.cos(tilt), st = Math.sin(tilt), N2 = 22;
    for (let i = N2; i >= 0; i--) {
      const an = T * 2.4 - i * .055, depth = Math.sin(an);
      const ex = Math.cos(an) * Rp * 1.22, ey = depth * Rp * .34;
      const x = c[0] + ex * ct - ey * st, yy = c[1] - Rp * .05 + ex * st + ey * ct;
      const behind = depth < 0 && Math.hypot(x - c[0], yy - c[1]) < Rp * 1.02;
      if (behind) continue;
      const k = 1 - i / N2;
      if (i === 0) {
        const g = ctx.createRadialGradient(x, yy, 0, x, yy, 16 * s);
        g.addColorStop(0, 'rgba(255,240,215,1)'); g.addColorStop(.28, 'rgba(255,170,90,.95)'); g.addColorStop(1, 'rgba(255,140,51,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, yy, 16 * s, 0, 6.28); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(255,140,51,${(k * .75).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, yy, (1 + 5 * k) * s, 0, 6.28); ctx.fill();
      }
    }
  }
  /* Support headset: drops onto the head while the bot calls the shop / courier for the user.
     Drawn on the FX canvas in the ball's own frame (follows hops, squash and head tilt). */
  let headOn = false, headU = 0;
  function drawHeadset(dt) {
    headU = headOn ? Math.min(1, headU + dt / .45) : Math.max(0, headU - dt / .3);
    if (headU <= 0) return;
    const e = headOn ? 1 - Math.pow(1 - headU, 3) : headU;           // falls on with a soft settle
    const c = center(), Rp = cvW * DPR * R / 2, s = S();
    const talk = mood === 'talking';
    ctx.save();
    ctx.globalAlpha = Math.min(1, headU * 1.6);
    ctx.translate(c[0], c[1] - (1 - e) * Rp * 1.3);
    ctx.rotate(-rollNow * .9);
    ctx.scale(sxv, syv);
    const dark = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#4a4c57'); g.addColorStop(1, '#1c1d24'); return g; };
    // headband over the top of the head
    const Rb = Rp * 1.075;
    ctx.lineCap = 'round';
    ctx.strokeStyle = dark(0, -Rb, 0, 0); ctx.lineWidth = Rp * .15;
    ctx.beginPath(); ctx.arc(0, 0, Rb, Math.PI - .12, Math.PI * 2 + .12); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = Rp * .035;
    ctx.beginPath(); ctx.arc(0, 0, Rb + Rp * .035, Math.PI + .35, Math.PI * 2 - .35); ctx.stroke();
    // mic boom from the right cup to the corner of the mouth
    const cupX = Rp * 1.0, cupY = Rp * .1, cw = Rp * .3, ch = Rp * .56;
    const tip = [Rp * .38, Rp * .5];
    ctx.strokeStyle = '#26272f'; ctx.lineWidth = Rp * .05;
    ctx.beginPath(); ctx.moveTo(cupX - cw * .1, cupY + ch * .38); ctx.quadraticCurveTo(cupX * .98, tip[1] + Rp * .14, tip[0] + Rp * .06, tip[1]); ctx.stroke();
    // ear cups (with a brand-red accent) on both sides
    for (const side of [-1, 1]) {
      const x = side * cupX;
      ctx.fillStyle = dark(x - cw / 2, cupY - ch / 2, x + cw / 2, cupY + ch / 2);
      ctx.beginPath(); ctx.roundRect(x - cw / 2, cupY - ch / 2, cw, ch, cw * .46); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath(); ctx.roundRect(x - cw * .3, cupY - ch * .4, cw * .22, ch * .5, cw * .11); ctx.fill();
      ctx.fillStyle = '#ed1944';
      ctx.beginPath(); ctx.roundRect(x + side * cw * .5 - (side > 0 ? cw * .16 : 0), cupY - ch * .22, cw * .16, ch * .44, cw * .08); ctx.fill();
    }
    // "on call" light on the left cup: slow green pulse, quicker while it talks
    const blink = .55 + .45 * Math.sin(T * (talk ? 9 : 3));
    ctx.fillStyle = `rgba(57,217,138,${(.5 + .5 * blink).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(-cupX, cupY - ch * .28, Rp * .035, 0, 6.283); ctx.fill();
    // mic capsule
    ctx.fillStyle = dark(tip[0] - Rp * .08, tip[1] - Rp * .06, tip[0] + Rp * .08, tip[1] + Rp * .06);
    ctx.beginPath(); ctx.ellipse(tip[0], tip[1], Rp * .085, Rp * .062, -.35, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ctx.beginPath(); ctx.ellipse(tip[0] - Rp * .02, tip[1] - Rp * .02, Rp * .03, Rp * .018, -.35, 0, 6.283); ctx.fill();
    // little sound waves from the mic while it talks
    if (talk && !reduce) for (let i = 0; i < 2; i++) {
      const k = (T * 1.6 + i * .5) % 1;
      ctx.strokeStyle = `rgba(237,25,68,${((1 - k) * .55).toFixed(3)})`; ctx.lineWidth = Rp * .03;
      ctx.beginPath(); ctx.arc(tip[0], tip[1], Rp * (.12 + k * .16), Math.PI * .55, Math.PI * .95); ctx.stroke();
    }
    ctx.restore();
  }

  /* Weather props (delivery-flow prototype): an umbrella for the rain, a knitted beanie for the snow.
     Both are drawn on the FX canvas in the ball's frame; geo() hands their layout to the weather layer
     so raindrops can land on the canopy and snowflakes on the head. */
  let umOn = false, umU = 0, umGeo = null, bnOn = false, bnU = 0;
  const backOut = t => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  function drawUmbrella(dt) {
    umU = umOn ? Math.min(1, umU + dt / .6) : Math.max(0, umU - dt / .35);
    if (umU <= 0) { umGeo = null; return; }
    const e = umOn ? backOut(umU) : umU * umU;                 // springs open, folds shut
    const c = center(), Rp = cvW * DPR * R / 2;
    // the shaft leans on the right side of the head; the canopy sits over the head, a little to the right
    const hx = Rp * .92, hy = Rp * .72, vx = -Rp * .74, vy = -Rp * 1.86;
    const L = Math.hypot(vx, vy), sway = Math.sin(T * 1.25) * .035 + Math.sin(T * 3.1) * .012;
    const rot = Math.atan2(vx, -vy) + sway - rollNow * .35;
    const rise = (1 - Math.min(1, umU * 1.4)) * Rp * .5;
    const W = Rp * .95 * Math.max(.12, e), Hd = Rp * (.3 + .28 * Math.min(1, e));
    ctx.save();
    ctx.globalAlpha = Math.min(1, umU * 2.2);
    ctx.translate(c[0] + hx, c[1] + hy + rise); ctx.rotate(rot);
    // shaft + J handle
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3a3d48'; ctx.lineWidth = Rp * .045;
    ctx.beginPath(); ctx.moveTo(0, -L - Hd * .9); ctx.lineTo(0, 0); ctx.stroke();
    ctx.strokeStyle = '#7a4b2a'; ctx.lineWidth = Rp * .075;
    ctx.beginPath(); ctx.moveTo(0, -Rp * .18); ctx.lineTo(0, 0); ctx.arc(-Rp * .1, 0, Rp * .1, 0, Math.PI, false); ctx.stroke();
    // canopy: dome with a scalloped rim, alternating panels
    const n = 5, step = 2 * W / n;
    const canopy = () => {
      ctx.beginPath(); ctx.moveTo(-W, -L);
      ctx.ellipse(0, -L, W, Hd, 0, Math.PI, Math.PI * 2);
      for (let i = 0; i < n; i++) { const x0 = W - i * step, x1 = x0 - step; ctx.quadraticCurveTo((x0 + x1) / 2, -L - Hd * .2, x1, -L); }
      ctx.closePath();
    };
    canopy();
    const g = ctx.createLinearGradient(-W, -L - Hd, W, -L);
    g.addColorStop(0, '#3d5a96'); g.addColorStop(1, '#1d2c52');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); canopy(); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    for (let i = 1; i < n; i += 2) {
      const x0 = W - i * step, x1 = x0 - step;
      ctx.beginPath(); ctx.moveTo(0, -L - Hd * 1.05);
      ctx.quadraticCurveTo(x0 * .55, -L - Hd * .6, x0, -L + 2); ctx.lineTo(x1, -L + 2);
      ctx.quadraticCurveTo(x1 * .55, -L - Hd * .6, 0, -L - Hd * 1.05); ctx.fill();
    }
    const sh = ctx.createRadialGradient(-W * .35, -L - Hd * .75, 0, -W * .35, -L - Hd * .75, W * .7);
    sh.addColorStop(0, 'rgba(255,255,255,.28)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sh; ctx.fillRect(-W, -L - Hd, W * 2, Hd);
    ctx.restore();
    // tip
    ctx.fillStyle = '#2a2d36'; ctx.beginPath(); ctx.arc(0, -L - Hd - Rp * .05, Rp * .045, 0, 6.283); ctx.fill();
    ctx.restore();
    umGeo = {x: c[0] + hx, y: c[1] + hy + rise, rot, L, W, Hd, open: e};
  }
  function drawBeanie(dt) {
    bnU = bnOn ? Math.min(1, bnU + dt / .5) : Math.max(0, bnU - dt / .3);
    if (bnU <= 0) return;
    const e = bnOn ? 1 - Math.pow(1 - bnU, 3) : bnU;
    const c = center(), Rp = cvW * DPR * R / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, bnU * 1.6);
    ctx.translate(c[0], c[1] - (1 - e) * Rp * 1.4);
    ctx.rotate(-rollNow * .9 - .08);
    ctx.scale(sxv, syv);
    const cy = -Rp * .5, X = Rp * .97;
    // knitted dome
    ctx.beginPath(); ctx.ellipse(0, cy - Rp * .08, X * .98, Rp * .9, 0, Math.PI, Math.PI * 2); ctx.closePath();
    const g = ctx.createLinearGradient(0, cy - Rp, 0, cy);
    g.addColorStop(0, '#f7c64a'); g.addColorStop(1, '#e09a1c');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(150,90,10,.28)'; ctx.lineWidth = Rp * .03;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * X * .28, cy); ctx.quadraticCurveTo(i * X * .2, cy - Rp * .6, 0, cy - Rp * .98); ctx.stroke(); }
    ctx.restore();
    // ribbed cuff, wrapping round the forehead
    const top = x => cy - Rp * .1 + Rp * .1 * (1 - (x / X) ** 2), bot = x => cy + Rp * .14 + Rp * .12 * (1 - (x / X) ** 2);
    ctx.beginPath(); ctx.moveTo(-X * 1.02, top(-X));
    for (let i = -10; i <= 10; i++) { const x = i / 10 * X * 1.02; ctx.lineTo(x, top(x)); }
    for (let i = 10; i >= -10; i--) { const x = i / 10 * X * 1.0; ctx.lineTo(x, bot(x)); }
    ctx.closePath();
    const cg = ctx.createLinearGradient(0, cy - Rp * .1, 0, cy + Rp * .26);
    cg.addColorStop(0, '#fff8ea'); cg.addColorStop(1, '#ead9bd');
    ctx.fillStyle = cg; ctx.fill();
    ctx.strokeStyle = 'rgba(160,130,90,.35)'; ctx.lineWidth = Rp * .022;
    for (let i = -8; i <= 8; i++) { const x = i / 8.6 * X; ctx.beginPath(); ctx.moveTo(x, top(x) + Rp * .03); ctx.lineTo(x, bot(x) - Rp * .03); ctx.stroke(); }
    // pom-pom
    const px = Math.sin(T * 2.2) * Rp * .03, py = cy - Rp * 1.02;
    const pg = ctx.createRadialGradient(px - Rp * .06, py - Rp * .06, Rp * .02, px, py, Rp * .22);
    pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#e9dcc6');
    ctx.fillStyle = pg;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, r = Rp * (.2 + .025 * Math.sin(a * 7 + T)); i ? ctx.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r) : ctx.moveTo(px + r, py); }
    ctx.fill();
    ctx.restore();
  }
  /* Red's success: 8-bit pixel shades drop onto the eyes, stay for the celebration, lift off after */
  let shOn = false, shK = 0, shLanded = false, shTok = 0, shLandT = 0;
  const SH = (() => { const g = [], span = [[0, 25, -1, -1], [0, 11, 14, 25], [1, 11, 14, 24], [2, 10, 15, 23], [3, 9, 16, 22]];
    span.forEach((s, r) => { const row = new Array(26).fill(0);
      if (r === 0) row.fill(1); else { for (let c = s[0]; c <= s[1]; c++) row[c] = 1; for (let c = s[2]; c <= s[3]; c++) row[c] = 1; }
      if (r >= 1 && r <= 3) [1 + r, 3 + r, 15 + r, 17 + r].forEach(c => row[c] = 2);
      g.push(row); });
    return g; })();
  function drawShades(dt) {
    shK = shOn ? Math.min(1, shK + dt / .3) : Math.max(0, shK - dt / .35);
    if (shK <= 0) { shLanded = false; return; }
    const L = proj(-.36, .1), Rr = proj(.36, .1);
    if (L[2] < 0 || Rr[2] < 0) return;
    const dx = Rr[0] - L[0], dy = Rr[1] - L[1], cell = Math.hypot(dx, dy) * 2.7 / 26;
    const e = shOn ? shK * shK : shK;                     // falls with gravity, lifts off smoothly
    const lt = T - shLandT, bounce = shLanded && shOn ? -Math.abs(Math.sin(lt * 16)) * Math.exp(-lt * 9) * cell * 1.6 : 0;
    const cx = (L[0] + Rr[0]) / 2, cy = (L[1] + Rr[1]) / 2 - (1 - e) * fx.height * .55 + bounce;
    ctx.save(); ctx.globalAlpha = shOn ? 1 : shK; ctx.translate(cx, cy); ctx.rotate(Math.atan2(dy, dx));
    ctx.translate(-13 * cell, -2.3 * cell);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 26; c++) { const v = SH[r][c]; if (!v) continue;
      ctx.fillStyle = v === 1 ? '#0b0b0f' : '#ffffff'; ctx.fillRect(c * cell - .3, r * cell - .3, cell + .6, cell + .6); }
    ctx.restore();
    if (shOn && shK >= 1 && !shLanded) { shLanded = true; shLandT = T; sqv -= 1.6; SFX.pop(); buzz(12); }
  }
  /* Ninja: the mask is tied on the left side of the head; a knot and two tails that sway */
  let tieDirty = true;
  function drawTie(c, Rp, s, ctx) {
    /* knot sits behind the left side of the head at band height; the tails always hang down-left,
       so they never sweep around or fan out as the head follows the cursor */
    const A = [c[0] - Rp * .5, c[1] - Rp * .34, -1];   // root well inside the head outline, so no corner ever pokes out
    let dx = -.55, dy = .84;
    { const dn = Math.hypot(dx, dy); dx /= dn; dy /= dn; }
    ctx.save(); ctx.globalAlpha = Math.min(1, ninjaU * 1.3);
    ctx.beginPath(); ctx.arc(c[0], c[1], Rp * 1.4, 0, 6.283); ctx.clip();   // tails can never reach past this
    const tail = (len, ang, w0, ph) => {
      const ca = Math.cos(ang), sa = Math.sin(ang), tx = dx * ca - dy * sa, ty = dx * sa + dy * ca;
      const px = -ty, py = tx, sw = Math.sin(T * 2.4 + ph) * Rp * .06;
      const ex = A[0] + tx * len + px * sw, ey = A[1] + ty * len + py * sw + Rp * .08;
      const mx = A[0] + tx * len * .5 - px * sw * .6, my = A[1] + ty * len * .5 - py * sw * .6;
      ctx.beginPath();
      ctx.moveTo(A[0] + px * w0, A[1] + py * w0);
      ctx.quadraticCurveTo(mx + px * w0 * .8, my + py * w0 * .8, ex + px * w0 * .55, ey + py * w0 * .55);
      ctx.lineTo(ex - px * w0 * .55 + tx * w0 * .4, ey - py * w0 * .55 + ty * w0 * .4);
      ctx.quadraticCurveTo(mx - px * w0 * .8, my - py * w0 * .8, A[0] - px * w0, A[1] - py * w0);
      ctx.closePath();
      const g = ctx.createLinearGradient(A[0] - px * w0, A[1] - py * w0, A[0] + px * w0, A[1] + py * w0);
      g.addColorStop(0, '#2b2c38'); g.addColorStop(.5, '#121219'); g.addColorStop(1, '#050507');
      ctx.fillStyle = g; ctx.fill();
    };
    tail(Rp * 1.02, .5, Rp * .14, 0);
    tail(Rp * .9, -.05, Rp * .125, 1.7);
    if (A[2] > -.05) {
      const k = Rp * .14, g = ctx.createRadialGradient(A[0] - k * .3, A[1] - k * .35, k * .1, A[0], A[1], k);
      g.addColorStop(0, '#4a4b5a'); g.addColorStop(.45, '#16161e'); g.addColorStop(1, '#060608');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(A[0], A[1], k, k * .8, Math.atan2(dy, dx), 0, 6.283); ctx.fill();
    }
    ctx.restore();
  }
  let fxDirty = true;
  function drawFX(dt) {
    if (inkTick % 30 === 1) { ink = o.inkColor || getComputedStyle(host).color || ink;
      const v = (ink.match(/[\d.]+/g) || []).map(Number); darkT = v.length >= 3 && (v[0] * .3 + v[1] * .59 + v[2] * .11) > 140 ? 1 : 0; }
    const busy = headOn || headU > 0 || umOn || umU > 0 || bnOn || bnU > 0 || shOn || shK > 0 || parts.length || floaters.length || hornU > .01 || aha > 0 || scan > .05 || /listening|thinking|sleepy|confused|wink|sorry|excited|tickled|content|shy|blowing/.test(mood);
    if (!busy && !fxDirty) return;
    fxDirty = busy;
    ctx.clearRect(0, 0, fx.width, fx.height);
    const s = S(), Rp = cvW * DPR * R / 2, c = center();
    if (mood === 'listening') for (let i = 0; i < 2; i++) { const k = (T * .7 + i * .5) % 1;
      ctx.save(); ctx.globalAlpha = (1 - k) * .55; ctx.strokeStyle = SKINS[skin].ring; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.arc(c[0], c[1], Rp * (1.05 + k * .35), 0, 6.28); ctx.stroke(); ctx.restore(); }
    if (mood === 'thinking' || scan > .05) { const sa = Math.min(1, scan * 1.5);
      if (skinU < .99) { ctx.save(); ctx.globalAlpha = sa * (1 - skinU); drawMotes(c, Rp, s); ctx.restore(); }
      if (skinU > .01) { ctx.save(); ctx.globalAlpha = sa * skinU; drawComet(c, Rp, s); ctx.restore(); } }
    if (mood === 'sleepy') for (let i = 0; i < 3; i++) { const k = (T * .35 + i / 3) % 1;
      drawText('z', c[0] - Rp * .7 - k * Rp * .35, c[1] - Rp * .85 - k * Rp * .7, (14 + k * 14) * s, ink, Math.sin(k * Math.PI) * .45, -.2); }
    if (mood === 'confused') { const k = Math.min(1, moodT * 4), pop = k < 1 ? 1 + Math.sin(k * Math.PI) * .35 : 1;
      drawText('?', c[0] + Rp * .95, c[1] - Rp * .95 + Math.sin(T * 2.5) * 4 * s, 34 * s * pop * Math.min(1, k * 1.5), ink, Math.min(1, k * 2), .25 + Math.sin(T * 2) * .08); }
    if (mood === 'wink') { const e = proj(.46, .3); if (e[2] > 0) { const k = (T * 1.2) % 1; drawStar(e[0] + Rp * .22, e[1] - Rp * .18, (9 + Math.sin(k * Math.PI) * 5) * s, .4 + .6 * Math.sin(k * Math.PI)); } }
    if (mood === 'sorry') drawDrop(moodT);
    if (mood === 'excited' && !reduce) for (let i = 0; i < 4; i++) { const a = T * 1.4 + i * 1.57, k = (Math.sin(T * 5 + i) + 1) / 2;
      drawStar(c[0] + Math.cos(a) * Rp * 1.25, c[1] + Math.sin(a) * Rp * .5 - Rp * .6, (5 + k * 5) * s, .35 + .5 * k); }
    if (mood === 'tickled' && T - lastGiggle > .26) { lastGiggle = T; const side = Math.random() < .5 ? -1 : 1; SFX.tickle(); buzz(7);
      floaters.push({t: Math.random() < .5 ? 'هه' : 'هی', x: c[0] + side * Rp * (.75 + Math.random() * .4), y: c[1] - Rp * (.3 + Math.random() * .6),
        size: (22 + Math.random() * 12) * s, c: Math.random() < .5 ? '#ff6fae' : '#8b7bff', rot: side * (.15 + Math.random() * .2), life: 0, max: 1.1, rise: 60, ph: Math.random() * 6}); }
    if ((mood === 'content' || (mood === 'shy' && moodT < 1.2)) && T - lastHeart > (mood === 'content' ? .45 : .6) && !reduce) { lastHeart = T;
      floaters.push({heart: true, x: c[0] + (Math.random() - .5) * Rp * 1.2, y: c[1] - Rp * .9, size: (7 + Math.random() * 6) * s,
        c: Math.random() < .6 ? '#ff6fae' : '#ff9ec7', rot: (Math.random() - .5) * .5, life: 0, max: 1.6, rise: 70, ph: Math.random() * 6}); }
    drawHeadset(dt);
    drawBeanie(dt);
    drawUmbrella(dt);
    const tip = drawHorn(hornU);
    drawShades(dt);
    if (mood === 'blowing' && !confettiFired && moodT > .62 && tip) {
      confettiFired = true; burst(tip[0], tip[1], -.6, 55, 1.6, 620); burst(c[0], c[1] - Rp * .9, -Math.PI / 2, 45, 2.2, 560); hop(.9); SFX.excited(); buzz([15, 40, 25]);
    }
    drawFloaters(dt); drawParts(dt);
  }

  /* ---------- idle life: tiny unprompted actions ---------- */
  function idleTick(now) {
    if (!o.idleLife || reduce || mood !== 'neutral' || seq || pressed) { idleAct = null; return; }
    if (idleAct && now - idleAct.t0 > idleAct.dur) idleAct = null;
    if (!idleAct && now > nextIdle) {
      const kinds = ['glance', 'glance', 'tilt', 'boop', 'blink2'], k = kinds[Math.random() * kinds.length | 0];
      idleAct = {k, t0: now, dur: k === 'tilt' ? 1400 : 900, gx: (Math.random() - .5) * 2.4, gy: (Math.random() - .3) * 1.4, r: (Math.random() < .5 ? -1 : 1) * .16};
      if (k === 'boop') hop(.45);
      if (k === 'blink2') { blink = 1; nextBlink = now + 260; }
      nextIdle = now + 3500 + Math.random() * 5000;
    }
  }

  /* ---------- frame ---------- */
  let raf = 0;
  let slow = 0, fast = 0, lastDraw = 0;
  /* idle flip, ported from bot-avatars' jump: every 3 s a crouch, a hop with one full
     horizontal turn (eased in and out), the landing squash, a lean into it */
  const FJ = {height: 26, time: .68, squash: 1.15, squashTime: .37, groundTime: .11, riseTime: .33, lean: 6};
  const fPre = .2 * FJ.time, fPeak = 2 / 7 * FJ.squashTime, FLIP_DUR = fPre + FJ.time + fPeak + FJ.groundTime + FJ.riseTime + .05;
  const fEase = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const fHop = a => Math.exp(-Math.pow(Math.min(Math.abs(a), Math.abs(a - 1)) / .11, 2));
  const fSq = u => { if (u <= 0 || u >= 1) return 0; const k = 7 * u, x = k * k * Math.exp(2 - k) / 4, tl = u > .85 ? 1 - (u - .85) / .15 : 1; return x * tl * tl * (3 - 2 * tl); };
  const fRise = v => { if (v <= 0) return 1; if (v >= 1) return 0; const k = 4.2 * v; return (1 + k) * Math.exp(-k) - v * v * v * .078; };
  let flipT = -1, nextFlipAt = 0, flipSide = 1;
  function flipPose(t) {
    const a = (t - fPre) / FJ.time, q = Math.min(1, Math.max(0, a)), arc = Math.sin(Math.PI * q);
    const tl = (a - 1) * FJ.time, rise = tl - fPeak - FJ.groundTime;
    const depth = tl <= fPeak ? fSq(tl / FJ.squashTime) : rise <= 0 ? 1 + .25 * fSq((tl - fPeak) / FJ.groundTime) : fRise(rise / FJ.riseTime);
    const land = (a < 0 ? fHop(Math.max(0, 1 + a * FJ.time / fPre) - 1) : tl > 0 ? depth : a < .2 ? fHop(a) : 0) * FJ.squash;
    return {spin: 6.2832 * fEase(q), y: FJ.height * arc * .6 / 33 * .5,   // scaled to keep the head inside the canvas at the top of the hop
            sx: .16 * land - .06 * arc, sy: -.18 * land + .09 * arc, roll: flipSide * FJ.lean * Math.PI / 180 * arc};
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!visible) { last = now; return; }
    if (mood === 'sleepy' && !pressed && now - lastDraw < 32) return;     // ~30fps while asleep
    const raw = now - last, dt = Math.min(.05, raw / 1000); last = now; lastDraw = now; T = now / 1000; moodT += dt;
    // adaptive resolution: drop pixels on sustained slow frames, win them back when there is headroom
    if (raw > 26 && raw < 200) { if (++slow > 45 && quality > .6) { quality *= .85; slow = 0; resize(); } } else slow = Math.max(0, slow - 1);
    if (raw < 14) { if (++fast > 240 && quality < 1) { quality = Math.min(1, quality * 1.08); fast = 0; resize(); } } else fast = 0;
    if (++inkTick % 6 === 0) rect = cv.getBoundingClientRect();
    // touch: hold still on the sphere → shy; let the eyes drift back after the finger leaves
    if (pressed && !holding && ptype !== 'mouse' && dragDist < 12 && now - holdT > 650 && mood !== 'tickled' && mood !== 'content') {
      holding = holdFired = true; cancelSeq(); setMood('shy'); buzz(10);
    }
    if (ptype !== 'mouse' && !pressed && hasPointer && now - lastMove > 2200) hasPointer = false;
    prox += (proxT - prox) * (1 - Math.pow(.02, dt));

    // tickle / pat meters
    tickle = Math.min(2.2, tickle * Math.exp(-dt * (pressed ? .6 : 1.3)));
    pat = Math.min(2, pat * Math.exp(-dt * (pressed ? .2 : .6)));
    if (o.tickle && tickle > 1 && mood !== 'tickled') { cancelSeq(); setMood('tickled'); }
    else if (o.tickle && pat > 1 && mood !== 'content' && mood !== 'tickled') { cancelSeq(); setMood('content'); }
    if (mood === 'tickled' && tickle < .4 && moodT > 1.4) runSeq([['happy', 1100]]);
    if (mood === 'content' && pat < .3 && moodT > 1.6) runSeq([['happy', 1000]]);
    poke += ((pressed && inside ? 1 : 0) - poke) * (1 - Math.pow(pressed ? .0001 : .002, dt));

    // auto behaviour: hover → happy, still hover → shy, long idle → yawn → sleep
    if (mode === 'auto' && !seq && !holding && mood !== 'tickled' && mood !== 'content') {
      const idle = now - lastMove;
      if (mood === 'sleepy' && idle < 300) runSeq(SEQ.greet, 'greet');
      else if (idle > 30000) setMood('sleepy');
      else if (idle > 28500) setMood('yawn');
      else if (inside && ptype === 'mouse' && idle > 2600) setMood('shy');
      else if (inside && ptype === 'mouse') setMood('happy');
      else setMood('neutral');
      if (wasFar && prox > .55 && mood === 'neutral') { hop(.4); doFlash('#ffffff', .25); }
    }
    wasFar = prox < .2;
    idleTick(now);

    const k = 1 - Math.pow(.0006, dt);
    for (const key in tgt) cur[key] += (tgt[key] - cur[key]) * k;
    if (mood === 'talking') cur.mh = .05 + .05 * Math.abs(Math.sin(T * 12) * Math.sin(T * 4.3 + 1));
    if (mood === 'listening') cur.glow = .3 + .3 * Math.sin(T * 4);
    if (mood === 'tickled') cur.mh = .1 + .035 * Math.abs(Math.sin(T * 16));
    if (mood === 'yawn') cur.mh = .04 + .06 * Math.sin(Math.min(1, moodT / 1.2) * Math.PI);

    // heartbeat (lub-dub) drives the inner light
    hbPhase += dt * cur.hr;
    const ph = hbPhase % 1, hb = Math.exp(-Math.pow((ph - .08) / .05, 2)) + .6 * Math.exp(-Math.pow((ph - .28) / .05, 2));
    flash = Math.max(0, flash - dt * (flash > .8 ? 1.6 : 2.4));
    const fl = flash * (flashC[1] < .4 ? (.6 + .4 * Math.sin(T * 26)) : 1);   // error flash flickers
    const emit = cur.emit * (.72 + .28 * hb) + prox * .12 + fl * .7;
    const gC = [0, 1, 2].map(i => cur['g' + 'rgb'[i]] * (1 - Math.min(1, fl)) + flashC[i] * Math.min(1, fl)); glowNow = gC;

    // body
    let roll = cur.roll, jig = 0, gxA = 0, gyA = 0;
    if (idleAct) { const e = Math.sin(Math.min(1, (now - idleAct.t0) / idleAct.dur) * Math.PI);
      if (idleAct.k === 'glance') { gxA = idleAct.gx * e; gyA = idleAct.gy * e; }
      if (idleAct.k === 'tilt') roll += idleAct.r * e; }
    if (mood === 'happy') roll += Math.sin(T * 3) * .07;
    if (mood === 'content') roll += Math.sin(T * 1.6) * .08;
    if (mood === 'confused') roll += Math.sin(T * 2.2) * .06;
    if (mood === 'shy') roll += Math.sin(T * 2) * .04;
    // thinking: look up-left, then up-right ("hmm…"), squint the leading eye, slide the pursed mouth
    const side = mood === 'thinking' && !reduce ? Math.tanh(Math.sin(T * 2.1) * 3) : 0;
    if (mood === 'thinking') { roll -= side * .09; cur.mx = side * .09; }
    aha = Math.max(0, aha - dt * 2.2);
    scan += ((mood === 'thinking' ? 1 : 0) - scan) * (1 - Math.pow(.01, dt));
    if (mood === 'tickled' && !reduce) { roll += Math.sin(T * 15) * .13; jig = Math.sin(T * 24) * .045;
      if (!airborne && now > nextTickleHop) { hop(.45 + Math.random() * .35); nextTickleHop = now + 500 + Math.random() * 600; } }
    if (mood === 'excited' && !airborne && now - landT > 90) hop(1);
    if (mood === 'blowing' && moodT < 1.4) sqv += Math.sin(T * 22) * .4 * Math.min(1, moodT / .3) * dt * 20;
    if (airborne) { vy -= 7.5 * dt; y += vy * dt; if (y <= 0) { y = 0; sqv -= Math.min(2.6, Math.abs(vy) * 2.2); vy = 0; airborne = false; landT = now; } }
    sqv += (-120 * sq - 11 * sqv) * dt; sq += sqv * dt;
    shake *= Math.exp(-dt * 2.6); if (shake < .01) shake = 0;
    const shk = reduce ? 0 : shake * Math.sin(T * 30);
    const lean = (mood === 'content' && pressed ? pokeX * .05 : 0) + mx * prox * .025 * cur.follow;
    offX = shk * .05 + lean + (mood === 'tickled' && !reduce ? Math.sin(T * 19) * .012 : 0);
    const breath = reduce ? 0 : (mood === 'sleepy' ? .022 * Math.sin(T * 1.5) : .01 * Math.sin(T * 2.2)) + (mood === 'talking' ? .015 * Math.sin(T * 9) : 0);
    const stretch = airborne ? Math.min(.06, Math.abs(vy) * .05) : 0;
    syv = 1 + sq * .12 + breath + stretch + jig - poke * .03 + (mood === 'yawn' ? .04 * Math.sin(Math.min(1, moodT / 1.2) * Math.PI) : 0);
    sxv = 1 - sq * .08 - breath * .6 - stretch * .6 - jig * .7 + poke * .02 + (mood === 'blowing' && moodT > .2 && moodT < 1.5 ? .04 : 0);

    // head + gaze
    /* (prototype patch) lookX biases where it rests its gaze: + = toward the right */
    const mxB = Math.max(-1, Math.min(1, mx + (o.lookX || 0)));
    let hy = cur.hy + (hasPointer ? mxB * .62 : (o.lookX || 0) * .62 + Math.sin(T * .5) * .18) * cur.follow + gxA * .12;
    let hp = cur.hp + (hasPointer ? my * .45 : Math.sin(T * .37) * .08) * cur.follow + gyA * .06;
    if (mood === 'sleepy') hy += Math.sin(T * .6) * .07;
    if (mood === 'focused') hy += Math.sin(T * 1.3) * .18;
    hy += side * .28; hp += Math.abs(side) * .04;
    hy += shk * .35;
    const hk = 1 - Math.pow(.002, dt); yaw += (hy - yaw) * hk; pitch += (hp - pitch) * hk;
    let F0 = null;
    if (!reduce && o.flip !== false) {
      if (!nextFlipAt) nextFlipAt = T + 3;
      /* asleep (or dozing off): no flips at all, and the 3 s count starts again from the moment it wakes */
      if (mood === 'sleepy' || mood === 'yawn') { flipT = -1; nextFlipAt = T + 3; }
      if (flipT < 0 && T >= nextFlipAt) {
        if (!seq && !holding && !pressed && !/sleepy|yawn|tickled|content|blowing/.test(mood)) { flipT = 0; flipSide = Math.random() < .5 ? -1 : 1; nextFlipAt = T + 3; }
        else nextFlipAt = T + .6;
      }
      if (flipT >= 0) { flipT += dt; if (flipT >= FLIP_DUR) flipT = -1; else F0 = flipPose(flipT); }
    }
    const yawS = yaw + (F0 ? F0.spin : 0), fY = F0 ? F0.y : 0, fSx = F0 ? F0.sx : 0, fSy = F0 ? F0.sy : 0;
    if (F0) roll += F0.roll;
    /* flat library bodies (Ghost, Star): the drawn face hides once the body turns edge-on */
    const cy0 = Math.cos(yawS), fv = 1 - ghostU * (1 - Math.min(1, Math.max(0, (cy0 - .45) / .4)));
    let gx = cur.gx + mxB * .4 * cur.follow + gxA, gy = cur.gy + my * .4 * cur.follow + gyA;
    if (mood === 'focused') gx += Math.sin(T * 2.6) * .6;
    if (mood === 'shy') gx += Math.max(0, Math.sin(T * .9)) * 1.1;   // peeks back now and then
    gx += side * .75;
    const eyeBoost = 1 + prox * .06 + (mood === 'neutral' ? fl * .08 : 0) + aha * .14;
    const sqL = 1 - .28 * Math.max(0, -side), sqR = 1 - .28 * Math.max(0, side);

    // party horn
    let hu = 0;
    if (mood === 'blowing') { const e = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3); hu = moodT < 1.45 ? e((moodT - .22) / .42) : 1 - e((moodT - 1.45) / .3); }
    hornU += (hu - hornU) * (1 - Math.pow(1e-6, dt));
    if (mood === 'blowing' && moodT > .22 && moodT - dt <= .22) SFX.blowing();

    // blink
    if (now > nextBlink) { blink = 1; nextBlink = now + 2200 + Math.random() * 3200; }
    blink = Math.max(0, blink - dt * 7);
    const bl = (cur.eLc < .5 && cur.eRc < .5 && cur.eLq < .5) ? Math.sin(blink * Math.PI) : 0;

    flow += dt * (reduce ? 0 : cur.swirl);
    gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform1f(U.uFlow, flow);
    gl.uniform1f(U.uBlush, cur.blush * fv); gl.uniform1f(U.uGlow, cur.glow + prox * .1); gl.uniform1f(U.uEmit, emit); gl.uniform1f(U.uDim, cur.dim);
    dark += (darkT - dark) * (1 - Math.pow(.01, dt)); gl.uniform1f(U.uDark, dark);
    skinU += (SKINS[skin].u - skinU) * (1 - Math.pow(.004, dt)); gl.uniform1f(U.uSkin, skinU);
    ninjaU += (SKINS[skin].nj - ninjaU) * (1 - Math.pow(.004, dt)); gl.uniform1f(U.uNinja, ninjaU);
    starU += ((SKINS[skin].st || 0) - starU) * (1 - Math.pow(.004, dt)); gl.uniform1f(U.uStar, starU);
    if (SKINS[skin].lib) bodyLib = SKINS[skin].lib;
    ghostU += (SKINS[skin].gh - ghostU) * (1 - Math.pow(.004, dt)); gl.uniform1f(U.uGhost, ghostU); gl.uniform1f(U.uTime, T % 1000);
    { const bb = SKINS[bodyLib].bob; bobY = reduce ? ghostU * bb : ghostU * (bb + .02 * Math.sin(T * 1.7)); }
    const waveT = reduce ? 0 : Math.max(/excited|tickled|surprised|happy|blowing/.test(mood) ? 1 : 0, airborne ? .7 : 0);
    waveU += (waveT - waveU) * (1 - Math.pow(.02, dt)); gl.uniform1f(U.uWave, waveU);
    gl.uniform2f(U.uScan, scan * (.6 + .4 * Math.sin(T * 3)), ((T * .9) % 2.6) - 1.3);
    gl.uniform3f(U.uGlowC, gC[0], gC[1], gC[2]); gl.uniform4f(U.uMood, cur.mr, cur.mg, cur.mb, cur.ma);
    gl.uniform3f(U.uFace, yawS, pitch, roll); gl.uniform2f(U.uSquash, sxv + fSx, syv + fSy); gl.uniform2f(U.uGaze, gx, gy); gl.uniform2f(U.uOffset, offX, y + bobY + fY);
    gl.uniform2f(U.uSqueeze, cur.eLq, cur.eRq); gl.uniform3f(U.uTouch, pokeX, pokeY, poke);
    gl.uniform4f(U.uEyeL, cur.eLo * sqL * (1 - bl * .93) * (1 - (shLanded ? shK : 0)) * fv, cur.eLc, cur.eLa, cur.eLs * eyeBoost); gl.uniform4f(U.uEyeR, cur.eRo * sqR * (1 - bl * .93) * (1 - (shLanded ? shK : 0)) * fv, cur.eRc, cur.eRa, cur.eRs * eyeBoost);
    gl.uniform4f(U.uLidL, cur.lLt, cur.lLk, cur.lLb, 0); gl.uniform4f(U.uLidR, cur.lRt, cur.lRk, cur.lRb, 0);
    gl.uniform4f(U.uMouth, cur.mA * fv, cur.mMix, cur.mw, cur.mh); gl.uniform4f(U.uMouth2, cur.mk, cur.mx, cur.mt, cur.mD);
    if (!env.skip) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    const GCb = GCS[bodyLib];
    if (ghostU > .01 && GCb) {
      if (bodyCv.style.display === 'none') bodyCv.style.display = '';
      bodyCv.style.opacity = Math.min(1, ghostU * 1.4).toFixed(3);
      const u = (cvW / 2) / (gBox * 33 / SKINS[bodyLib].unitsR / 100);
      GP.yaw = yawS; GP.pitch = pitch; GP.roll = -roll; GP.x = offX * u; GP.y = -(y + bobY + fY) * u; GP.sx = sxv + fSx; GP.sy = syv + fSy;
      /* each type keeps its own size: the box scales so its 'head radius' matches the sphere's */
      const px = gBox * 33 / SKINS[bodyLib].unitsR;
      if (Math.abs(px - bodyPx) > .01) placeBody(px);
      bctx.setTransform(gDpr, 0, 0, gDpr, 0, 0);
      GCb.dpr = gDpr; GCb.theme = dark > .5 ? 'dark' : 'light';
      BotAv.draw(bctx, px, GP, GCb);
      bodyCv.style.filter = cur.dim > .01 ? `brightness(${(1 - cur.dim * 1.6).toFixed(3)})` : '';
    } else if (bodyCv.style.display !== 'none') bodyCv.style.display = 'none';

    rollNow = roll; basis(); drawFX(dt);
    if (ninjaU > .01 || tieDirty) { bfctx.clearRect(0, 0, bfx.width, bfx.height); tieDirty = ninjaU > .01; if (tieDirty) drawTie(center(), cvW * DPR * R / 2, S(), bfctx); }
  }
  setMood(restState());
  if (o.sound) setSound(true);
  raf = requestAnimationFrame(frame);

  return {
    setState(s) { if (s !== 'auto' && !N[s]) return; mode = s; cancelSeq(); lastMove = performance.now(); setMood(restState()); },
    play(e) { lastMove = performance.now(); const tok = ++shTok;
      if (e === 'success' && skin === 'red') { shOn = true; shK = 0; shLanded = false; fxDirty = true; } else shOn = false;
      return SEQ[e] ? runSeq(SEQ[e], e).then(() => { if (tok === shTok) shOn = false; }) : Promise.resolve(); },
    setSound,
    setLook(v) { o.lookX = +v || 0; },   /* (prototype patch) where it rests its gaze, eased by the head's own smoothing */
    getState: () => mood,
    setSkin(k) { if (!SKINS[k] || k === skin) return; skin = k; N = NUMS[k]; shOn = false; if (mood) Object.assign(tgt, N[mood]);
      hop(.5); sqv -= .8; doFlash('#ffffff', .5); fxDirty = true; },
    getSkin: () => skin,
    setHeadset(on) { headOn = !!on; fxDirty = true; },
    setUmbrella(on) { umOn = !!on; fxDirty = true; },
    setBeanie(on) { bnOn = !!on; fxDirty = true; },
    /* layout for the weather layer, in CSS px of the orb's own box (unscaled) */
    geo() {
      const k = 1 / DPR, ox = -.45 * cvW, oy = -.45 * (cv.clientHeight || cvW), c = center(), Rp = cvW * R / 2;
      const g = {ball: {x: c[0] * k + ox, y: c[1] * k + oy, r: Rp}, box: cvW};
      if (umGeo) g.umbrella = {x: umGeo.x * k + ox, y: umGeo.y * k + oy, rot: umGeo.rot, L: umGeo.L * k, W: umGeo.W * k, Hd: umGeo.Hd * k, open: umGeo.open};
      return g;
    },
    destroy() {
      cancelAnimationFrame(raf); cancelSeq(); ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerdown', onAnyDown); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      document.removeEventListener('visibilitychange', onVis);
      if (ac) ac.close();
      const lose = gl.getExtension('WEBGL_lose_context'); lose && lose.loseContext(); root.remove();
    },
  };

  /* ---------- no WebGL2: static CSS orb so the entry point never disappears ---------- */
  function fallback() {
    cv.remove(); fx.remove();
    root.innerHTML = '<div style="position:absolute;inset:20% 20% 20% 20%;border-radius:50%;background:'+(o.skin==='red'?'radial-gradient(circle at 60% 35%,#ff8a7a,#f42f52 45%,#d81a40)':o.skin==='ghost'?'radial-gradient(circle at 40% 30%,#fff,#dfe3ee 70%,#c5cbdb)':'radial-gradient(circle at 34% 28%,#fff 0 6%,#cfc3ff 30%,#ffc4b4 75%,#c9a6ff)')+';box-shadow:0 10px 24px -10px rgba(40,20,90,.35)">'
      + '<i style="position:absolute;left:32%;top:34%;width:11%;height:22%;border-radius:99px;background:#12121c"></i>'
      + '<i style="position:absolute;right:32%;top:34%;width:11%;height:22%;border-radius:99px;background:#12121c"></i></div>';
    return {setState() {}, setLook() {}, play: () => Promise.resolve(), setSound() {}, setHeadset() {}, setUmbrella() {}, setBeanie() {}, geo: () => null, getState: () => 'neutral', destroy() { root.remove(); }};
  }
}



  return createOrb;
};
