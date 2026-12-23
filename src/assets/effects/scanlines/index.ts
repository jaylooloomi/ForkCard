import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Late-night CRT: the beam draws a live signal, so every line swells, thins and mis-converges with it.
 * Line contrast is filtered by its own pixel footprint, which keeps thumbnails free of moiré. */
export default {
 kind:'effect',id:'scanlines',title:'Scanlines',
 create:ctx=>createFx(ctx,'scanlines',fx=>{
  const front=fx.face==='front'
  fx.field(/* glsl */`
  const float PITCH=.104,BASE=${front?'-1.86':'-.36'};
  float roll(float y){float b=fract((y+3.4)/6.8+uTime*.085);return smoothstep(.0,.05,b)*pow(1.-b,5.);}
  float tear(float line,float r){float k=floor(uTime*9.);return (h21(vec2(line,k))-.5)*.09*pow(r,2.5)+.05*r*sin(line*.6+uTime*5.);}
  /* The broadcast itself: slow studio light, a target drifting out of tune, and the audio trace. */
  float wave(float x){float e=.55+.45*sin(x*.8-uTime*.9),b=exp(-pow(fract(x*.16-uTime*.11)-.5,2.)*90.);return BASE+(.13*sin(x*3.1-uTime*2.1)+.07*sin(x*7.3-uTime*3.7+1.))*e+b*.42*sin(x*13.-uTime*4.);}
  float picture(vec2 p){float a=sin(p.x*.62+uTime*.23)+sin(p.y*1.05-uTime*.31+p.x*.35)+sin(length(p-vec2(1.6*sin(uTime*.13),.6))*1.9-uTime*.5);return smoothstep(-1.6,2.6,a);}
  vec4 fx(vec2 p){
   vec2 s=p*vec2(1.,1.+.0035*p.x*p.x);float ln=s.y/PITCH,id=floor(ln),f=fract(ln)-.5,px=fwidth(ln),yc=(id+.5)*PITCH,r=roll(yc);
   float x=p.x*(1.+.006*p.y*p.y)+tear(id,r),split=.028+.055*r*r+.012*abs(p.x);
   vec3 img;for(int k=0;k<3;k++)img[k]=picture(vec2(x+(float(k)-1.)*split,yc));img=.38+.44*img+r*.55;
   vec3 w=.13+.20*img,line=exp(-f*f/(w*w));line=mix(line,w*1.72,smoothstep(.28,.62,px));
   vec3 tr;for(int k=0;k<3;k++){float xx=x+(float(k)-1.)*split*1.5,g=abs(yc-wave(xx)),sl=abs(wave(xx+.02)-wave(xx-.02))/.04;g/=sqrt(1.+sl*sl*.55);tr[k]=exp(-g*g/.0065)+.34*exp(-g*7.);}
   float trip=fract(p.x/.066)*3.,tp=smoothstep(.5,.16,fwidth(p.x/.066)*1.6);vec3 mask=mix(vec3(1.),vec3(smoothstep(.0,.35,trip)*smoothstep(1.35,.9,trip),smoothstep(.85,1.3,trip)*smoothstep(2.35,1.9,trip),smoothstep(1.85,2.3,trip))*1.9+.22,tp*.55);
   float vig=smoothstep(.62,1.25,length(p/vec2(5.6,3.7)));
   // Dark stock: emissive phosphor. Pale stock: the same signal as three translucent inks.
   vec3 ph=vec3(.10,.62,.66)*img*line+vec3(.34,.0,.22)*max(img-img.g,0.)*line*3.;ph+=vec3(1.,.93,.86)*tr*(line*.85+.15);ph*=mask;
   vec4 dk=vec4(ph*.62,clamp(.16*(1.-line.g)+vig*.42,0.,.6));
   vec3 ink=clamp(line*img*vec3(1.05,.74,.60)+tr*(line*.8+.2)*vec3(1.05,.98,.50),0.,1.);ink*=mix(vec3(1.),mask,.35);float a=clamp(max(ink.r,max(ink.g,ink.b))*.80+vig*.18,0.,.96);vec3 col=clamp(1.-ink*vec3(1.02,.72,.56),0.,1.);col=mix(col,vec3(.10,.16,.24),vig*.5);
   vec4 lt=body(col,a);return mix(lt,dk,uDark);}`)
 },6.4)
} satisfies EffectAsset
