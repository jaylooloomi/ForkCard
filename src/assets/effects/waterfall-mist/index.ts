import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

const NOISE=/* glsl */`
float gn(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 float a=dot(h22(i)*2.-1.,f),b=dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),c=dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),d=dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1));
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float gf(vec2 p){float a=.6,v=0.;for(int i=0;i<FX_OCTAVES-1;i++){v+=a*gn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}`

/** The foot of a mountain fall: three cascades plunge into billowing spray, with a broken rainbow hanging in it. */
export default {
 kind:'effect',id:'waterfall-mist',title:'Waterfall mist',
 create:ctx=>createFx(ctx,'waterfall-mist',fx=>{
  fx.field(NOISE+/* glsl */`
  /* One cascade: x coverage, y brightness of the falling strands. */
  vec2 fall(vec2 p,float x0,float w,float s){
   float drop=3.1-p.y,age=sqrt(drop+.35),spread=w*(.78+.22*age),u=(p.x-x0-.05*gn(vec2(age*3.-uTime*2.4,s)))/spread;if(abs(u)>1.35)return vec2(0);
   float v=age*3.4-uTime*2.6,fine=gn(vec2(u*w*13.+s,v*.75))*.62+gn(vec2(u*w*27.+s*3.,v*1.35))*.40,broad=gn(vec2(u*w*4.6+s,v*.42));
   float edge=smoothstep(1.12,.62,abs(u)+.42*gn(vec2(u*4.+s,v*.8))),gap=smoothstep(-.52,.12,broad+fine*.45+.12);
   return vec2(edge*mix(gap,1.,.35),clamp(.46+fine*1.05+broad*.65,0.,1.));}
  float puff(vec2 p){float a=.52,v=0.;for(int i=0;i<FX_OCTAVES;i++){float n=gn(p);v+=a*sqrt(n*n+.004)*2.3;p=mat2(1.6,1.2,-1.2,1.6)*p*1.08+3.7;a*=.5;}return v;}
  /* Spray cloud: lobes that roll up and outward from where the water lands. */
  float spray(vec2 p,float s,float r){vec2 q=vec2(p.x*.62,p.y*.74-uTime*r)+s;q+=.30*vec2(gn(q*1.2+uTime*.08),gn(q*1.2+7.-uTime*.07));return puff(q*1.15);}
  vec4 fx(vec2 p){
   vec4 c=body(mix(vec3(.60,.80,.86),vec3(.10,.22,.28),uDark),smoothstep(3.4,-2.6,p.y)*mix(.40,.55,uDark));
   for(int k=0;k<${fx.face==='back'?2:3};k++){vec2 f=k==0?fall(p,-4.22,.46,3.):k==1?fall(p,1.42,.46,9.):fall(p,4.52,.26,15.);
    vec3 col=mix(mix(vec3(.26,.52,.64),vec3(.08,.24,.32),uDark),mix(vec3(.98,1.,1.),vec3(.78,.92,.97),uDark),smoothstep(.22,.80,f.y));c=over(c,body(col,f.x*mix(.86,.80,uDark)*smoothstep(-2.7,-1.4,p.y)));}
   float foot=exp(-pow((p.x+4.1)/1.5,2.))+.85*exp(-pow((p.x-1.42)/1.35,2.))+.55*exp(-pow((p.x-4.3)/1.2,2.));
   float b1=spray(p,3.,.15),b2=spray(p*1.3,13.,.21),top=-1.75+foot*1.05;vec2 up=vec2(-.10,.22);
   float d1=(top-p.y)*.85+(b1-.55)*1.35,d2=(top-1.0-p.y)*1.1+(b2-.55)*1.3;
   float o1=max(0.,(top-p.y-up.y)*.5+(spray(p+up,3.,.15)-.55)*1.35),o2=max(0.,(top-1.0-p.y-up.y)*.5+(spray((p+up)*1.3,13.,.21)-.55)*1.3);
   vec3 sh=mix(vec3(.52,.71,.80),vec3(.10,.21,.28),uDark),li=mix(vec3(.97,.995,1.),vec3(.52,.68,.75),uDark);
   c=over(c,body(mix(sh,li,smoothstep(.18,.92,exp(-o1*1.25))),(1.-exp(-max(0.,d1)*2.3))*mix(.88,.80,uDark)));
   c=over(c,body(mix(sh,li,smoothstep(.15,.90,exp(-o2*1.25))),(1.-exp(-max(0.,d2)*2.6))*mix(.92,.80,uDark)));
   float R=length((p-vec2(-1.30,-3.55))*vec2(1.,1.08)),x=(R-1.95)/.62;if(x>0.&&x<1.){vec3 sp=hue(mix(.78,0.,x));float a=pow(sin(x*3.1416),.8)*smoothstep(-2.7,-1.6,p.y)*smoothstep(.15,.7,b1)*(.75+.25*sin(uTime*.4+p.x));
    c=mix(over(c,body(mix(sp,sp*sp,.35),a*.24)),c+vec4(sp*a*.17,0.),uDark);}
   return c;}`)
  // Ballistic spray thrown up where the water lands.
  fx.sprites(150,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float life=uTime*mix(.38,.70,s.x)+s.y,t=fract(life),c=floor(life),k=h11(c*3.1+i*517.),x0=k<.42?-4.0:k<.82?1.42:4.2;vec2 r=h22(vec2(c*2.3,i*913.));
   vec2 v=vec2((r.x-.5)*2.6,mix(1.3,3.5,r.y*r.y));pos=vec3(x0+(r.x-.5)*.7+v.x*t*(1.-.3*t),-2.15+v.y*t-2.5*t*t,0.);float rr=mix(.013,.038,s.z*s.z*s.z);vec2 q=vec2(v.x,v.y-5.*t);angle=-atan(q.x,q.y);size=vec2(rr,rr*(1.+.32*length(q)));fade=smoothstep(0.,.06,t)*smoothstep(1.,.65,t);}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),a=smoothstep(1.,.62,d);vec4 c=body(mix(mix(vec3(.40,.68,.80),vec3(.95,.99,1.),smoothstep(.5,-.5,q.x-q.y)),vec3(.86,.96,1.),uDark),a*.9);return over(c,body(vec3(1.),smoothstep(.42,.1,length(q-vec2(-.22,.3)))))*fade;}`)
 },3.2)
} satisfies EffectAsset
