import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

const NOISE=/* glsl */`
float gn(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 float a=dot(h22(i)*2.-1.,f),b=dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),c=dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),d=dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1));
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float gf(vec2 p){float a=.6,v=0.;for(int i=0;i<FX_OCTAVES-1;i++){v+=a*gn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}`

/** Dawn in a cedar valley: three ridgelines dissolve into fog that slides between them at different speeds. */
export default {
 kind:'effect',id:'mist',title:'Mist',
 create:ctx=>createFx(ctx,'mist',fx=>{
  fx.field(NOISE+/* glsl */`
  /* Coverage of a stand of conifers on a rolling ridge. */
  float pines(vec2 p,float cell,float tall,float base,float seed,float px){
   float g=p.x/cell+seed,c0=floor(g),cover=0.;float ridge=base+.26*sin(p.x*.55+seed)+.10*sin(p.x*1.7+seed*3.);cover=smoothstep(-px,px,ridge-p.y);
   for(int k=-2;k<3;k++){float id=c0+float(k),h=h11(id*1.7+seed*9.),h2=h11(id*3.1+seed*5.);if(h2<.16)continue;
    float cx=(id+.5+(h-.5)*.7-seed)*cell,gy=base+.26*sin(cx*.55+seed)+.10*sin(cx*1.7+seed*3.)-.04,H=tall*mix(.55,1.15,h2),v=(p.y-gy)/H,dx=abs(p.x-cx-.02*sin(uTime*.6+id)*v*v);
    if(v<0.||v>1.)continue;float tier=fract(v*(6.+4.*h)+.12*sin(dx*30.+id)),w=H*(.23*pow(1.-v,1.15)*(.50+.62*(1.-tier))+.010);w*=1.+.35*gn(vec2(dx*26.,v*30.)+id);
    cover=max(cover,smoothstep(-px,px,w-dx));}
   return cover;}
  float fog(vec2 p,float s,float v){vec2 q=vec2(p.x*.36-uTime*v,p.y*1.05)+s;q+=.55*vec2(gn(q*1.1+uTime*.05),gn(q*1.1+7.-uTime*.04));return .5+gf(q*1.35)*1.35;}
  vec4 fx(vec2 p){
   ${fx.face==='back'?'p.y+=.42;':''}float px=fwidth(p.x)*1.1+.004;vec2 l=uLook*.05;
   vec3 air=mix(vec3(.72,.79,.84),vec3(.40,.50,.60),uDark),lit=mix(vec3(.97,.98,.98),vec3(.70,.79,.86),uDark),far=mix(vec3(.60,.70,.74),vec3(.20,.29,.36),uDark),near=mix(vec3(.17,.30,.33),vec3(.03,.06,.08),uDark);
   float f0=fog(p,2.,.035),f1=fog(p,11.,.055),f2=fog(p,23.,.085);
   vec4 c=body(air,smoothstep(2.6,-1.4,p.y+(f0-.5)*2.4)*smoothstep(.15,.9,f0)*mix(.62,.46,uDark));
   c=over(c,body(far,pines(p+l,.30,.62,-1.05,3.,px)*mix(.62,.72,uDark)*smoothstep(-2.6,-.7,p.y+(f1-.5)*1.5)));
   float m1=smoothstep(-.35,-1.55,p.y+(f1-.5)*1.7);c=over(c,body(mix(air,lit,smoothstep(.35,.85,f1)),m1*smoothstep(.12,.72,f1)*mix(.80,.60,uDark)));
   c=over(c,body(mix(far,near,.55),pines(p+l*2.,.46,1.05,-1.75,7.,px)*.88*smoothstep(-2.9,-1.35,p.y+(f2-.5)*1.4)));
   float m2=smoothstep(-1.05,-2.2,p.y+(f2-.5)*1.6);c=over(c,body(mix(air,lit,smoothstep(.3,.85,f2)),m2*smoothstep(.10,.70,f2)*mix(.90,.66,uDark)));
   c=over(c,body(near,pines(p+l*3.5,.80,1.45,-2.72,5.,px)*.94*smoothstep(-3.2,-2.0,p.y+(f1-.5)*1.1)));
   float m3=smoothstep(-1.9,-2.9,p.y+(f1-.5)*1.3);c=over(c,body(lit,m3*smoothstep(.2,.8,f0*.5+f2*.5)*mix(.88,.58,uDark)));
   return c*${fx.face==='back'?'.74':'1.'};}`)
  // Low veils pass in front of everything, slow and very soft.
  fx.sprites(7,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float t=fract(uTime*mix(.018,.030,s.x)+i+s.y*.1);size=vec2(mix(1.5,2.1,s.z),mix(.28,.46,s.w));pos=vec3(mix(-3.2,3.2,t),mix(-2.4,-.4,fract(i*2.6+s.y*.3)),0.);angle=.04*sin(s.x*20.);fade=sin(t*3.1416);}`,
  NOISE+/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float n=.5+gf(vec2(q.x*1.5-uTime*.05,q.y*.8)+s.xy*40.)*1.2,d=length(q),a=pow(max(0.,1.-d*d),1.6)*smoothstep(.2,.8,n);return body(mix(vec3(.93,.96,.97),vec3(.62,.72,.80),uDark),a*fade*mix(.55,.30,uDark));}`)
 },4)
} satisfies EffectAsset
