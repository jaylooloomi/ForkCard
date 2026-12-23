import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A cut-glass prism splits one white ray into a slow-swinging spectral fan, with window-crystal flecks drifting around it. */
export default {
 kind:'effect',id:'rainbow-prism',title:'Rainbow prism',
 create:ctx=>createFx(ctx,'rainbow-prism',fx=>{
  const back=ctx.mode==='back'
  fx.field(/* glsl */`uniform float uBack;
  /* Recede behind the copy, the QR corner and the miniature world. */
  float stage(vec2 p){float copy=smoothstep(-1.85,-.75,p.y)*(1.-smoothstep(.9,2.,p.x)),win=smoothstep(1.5,2.3,p.x);
   float front=(1.-.55*copy)*(1.-.42*win),back=(1.-.62*smoothstep(-.85,.2,p.y))*(1.-smoothstep(.2,1.7,p.x)*smoothstep(-1.,-.15,p.y))*(1.-.22*smoothstep(-.4,-.8,p.y));return mix(front,back,uBack);}uniform vec3 uPrism;
    /* 0 red … 1 violet, smooth like a real slit spectrum */
  vec3 spectrum(float x){x*=6.;vec3 c=vec3(.93,.10,.16);c=mix(c,vec3(1.,.46,.08),smoothstep(.0,1.,x));c=mix(c,vec3(1.,.86,.16),smoothstep(1.,2.,x));c=mix(c,vec3(.22,.82,.34),smoothstep(2.,3.,x));c=mix(c,vec3(.08,.74,.88),smoothstep(3.,4.,x));c=mix(c,vec3(.20,.32,.95),smoothstep(4.,5.,x));return mix(c,vec3(.58,.20,.88),smoothstep(5.,6.,x));}
  /* Transparent printing ink on paper, additive light on black: keeps orange, yellow and cyan distinct on both. */
  vec4 ink(vec3 c,float a){a=clamp(a,0.,1.);return mix(vec4(c*a*.96,a*.96),vec4(c*a,a*.22),uDark);}
  float tri(vec2 p,float r){const float k=1.7320508;p.x=abs(p.x)-r;p.y=p.y+r/k;if(p.x+k*p.y>0.)p=vec2(p.x-k*p.y,-k*p.x-p.y)/2.;p.x-=clamp(p.x,-2.*r,0.);return -length(p)*sign(p.y);}
  float segm(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
  vec4 fx(vec2 p){
   vec2 C=uPrism.xy;float R=uPrism.z,t=uTime,sway=.055*sin(t*.42)+uLook.x*.04;
   mat2 m=rot(.10*sin(t*.31));vec2 q=m*(p-C);
   vec2 inP=C+vec2(-R*.52,-R*.02),outP=C+vec2(R*.50,R*.10);
   vec4 c=vec4(0.);
   /* contact shadow of the glass and a dim surround that lets white light exist on pale paper */
   float d=tri(q,R),sh=tri(q+vec2(-.10,.16),R);
   c=over(c,body(vec3(.16,.15,.24),(1.-uDark)*.34*smoothstep(.42,-.18,sh)));
   vec2 dir=normalize(inP-vec2(-5.4,C.y-.62));vec2 v=p-inP;float along=-dot(v,dir),perp=abs(v.x*dir.y-v.y*dir.x);
   float ray=step(0.,along)*(.86+.14*vnoise(vec2(along*2.-t*.8,3.)));
   c=over(c,body(vec3(.24,.24,.36),(1.-uDark)*.36*ray*exp(-perp*perp*18.)));
   c=over(c,glow(vec3(.72,.84,1.),ray*exp(-perp*13.)*.5*mix(.35,1.,uDark),ray*smoothstep(.060,.022,perp)));
   /* the fan */
   vec2 w=p-outP;float L=length(w),a=atan(w.y,w.x)-(-.10+sway),wide=.27,s=.5-a/(2.*wide);
   float inside=smoothstep(-.10,.06,s)*smoothstep(1.10,.94,s)*step(0.,w.x);
   float streak=.72+.28*vnoise(vec2(s*26.,t*.12))+.16*vnoise(vec2(s*70.,L*.35-t*.25));
   float dust=.80+.40*fbm(vec2(L*1.1-t*.22,s*3.));
   float fade=mix(1.,.38,smoothstep(.4,8.,L))*smoothstep(.0,.35,L);
   float hot=exp(-L*1.5)*inside;
   c=over(c,ink(spectrum(clamp(s,0.,1.)),inside*streak*dust*fade*.84));c=over(c,glow(vec3(1.),0.,hot*.55));
   /* flecks thrown by the bevels: short curved slices of spectrum gliding over the card */
   for(int i=0;i<7;i++){
    float k=float(i),h=h11(k*3.7+1.),h2=h11(k*9.1+4.);vec2 o=vec2(mix(-4.3,4.2,fract(h+t*.011*(.6+h2))),mix(-2.7,2.3,fract(h2+k*.29)));
    vec2 e=rot(-.55+.5*h+.12*sin(t*.3+k*2.))*(p-o);e.y+=e.x*e.x*.28;
    float lx=mix(.42,.85,h2),wy=mix(.10,.20,h),life=pow(.5+.5*sin(t*.36+k*2.4),1.5);
    float env=smoothstep(1.,.15,abs(e.x)/lx)*smoothstep(1.,.45,abs(e.y)/wy);
    c=over(c,ink(spectrum(.5+.5*e.y/wy),env*.70*life));}
   /* the glass itself */
   float body0=smoothstep(.012,-.012,d);
   if(body0>0.){
    float y=(q.y/R+.58)/1.73,edge=exp(d*17.);
    vec2 mid=q-vec2(0.,R*.02);float facet=smoothstep(-.02,.02,q.x*.9+q.y*.35);
    vec3 glass=mix(vec3(.60,.72,.86),vec3(.93,.97,1.),y*.6+facet*.32);
    glass=mix(glass,spectrum(clamp(.5+q.y/R*.9+.2*q.x/R,0.,1.)),.34*smoothstep(-.35,.5,q.x/R)*(1.-y*.5));
    float inray=segm(q,m*(inP-C),m*(outP-C));float beam=smoothstep(.10,.0,inray)*.75;
    float gl=smoothstep(.05,.0,abs(q.x+q.y*.58+R*.36))*.5+smoothstep(.03,.0,abs(q.x+q.y*.58+R*.20))*.3;
    vec3 col=glass*(.42+.32*y)*mix(1.,.72,uDark)+edge*vec3(.55,.62,.72)+beam*vec3(1.)+gl*.6;
    float al=mix(.46,.34,uDark)+edge*.5+beam*.5+gl*.35;al=clamp(al,0.,1.);
    c=over(c,vec4(min(col,1.)*al,al)*body0);}
   c*=stage(p);
   float rim=smoothstep(.022,.0,abs(d));c=over(c,vec4(mix(vec3(.36,.42,.58),vec3(.92,.96,1.),clamp(uDark+.5+q.y/R,0.,1.))*rim*.9,rim*.9));
   float star=pow(max(0.,1.-length(p-outP)*2.6),4.);c=over(c,glow(vec3(1.,.95,.88),star*.4,star*.8));
   return c;}`,{uBack:{value:back?1:0},uPrism:{value:back?[-3.75,-1.02,.60]:[-2.95,-1.72,.86]}})
 },4)
} satisfies EffectAsset
