import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, noise, smooth } from '../../kit/noise.ts'

/** Hand-cast smoked glass: ink-like smoke hangs at three depths, seeds of air, and a rim that pipes teal light. */
export default {
 kind:'material',id:'smoky-teal-glass',title:'Smoky teal glass',
 create:ctx=>surface(ctx,{
  id:'smoky-teal-glass',ink:'#effbfa',accent:'#8fe0d6',background:'#1c4849',relief:1,
  material:{clearcoat:.6,clearcoatRoughness:.05,ior:1.52,specularIntensity:.5},
  edge:{color:0x1f7f80,roughness:.08,clearcoat:1},
  paint(x,y,o){
   const flow=fbm(x*.45,y*.6,3,3),d=fbm(x*.5+flow,y*.7,3,9),c=cells(x*.9,y*.9,12)
   const seed=(1-smooth(.02,.05,c.d1))*(c.id>.8?1:0)
   o.r=.03+.02*d;o.g=.20+.05*d;o.b=.215+.05*d;o.r+=.1*seed;o.g+=.2*seed;o.b+=.2*seed
   o.rough=.12;o.metal=0;o.h=.012*fbm(x*.55,y*.55,2,21)+.0008*noise(x*2,y*2,4)-.004*clamp(seed)
  },
  glsl:{head:`
   float gh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float gn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
   float gf(vec2 p){float a=.5,v=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*gn(p);p=m*p+3.1;a*=.5;}return v;}
   float smoke(vec2 p,float s){vec2 w=vec2(gf(p*.42+s),gf(p*.42+s+5.2));vec2 z=p*vec2(.34,.62)+2.1*w+vec2(uTime*.012,-uTime*.008);float f=gf(z+s*3.);return smoothstep(.40,.78,f);}
  `,body:`
   vec2 p=vCard+normal.xy*.9;vec2 L=uLook;
   vec2 e=vec2(4.98,3.105)-abs(vCard);float d=min(e.x,e.y);
   vec3 base=diffuseColor.rgb;
   // Deepest plume first: each nearer layer is lighter, sharper and slides further with the eye.
   float a=smoke(p-L*.55,1.),b=smoke(p*1.15-L*.32+4.,2.),c=smoke(p*1.4-L*.12+9.,3.);
   vec3 col=base*mix(1.15,.55,a);
   col=mix(col,vec3(.045,.225,.235),b*.55);
   col+=vec3(.030,.075,.076)*pow(c,1.4);
   float calm=smoothstep(2.2,-1.,vCard.x)*smoothstep(-2.2,-.8,vCard.y);
   col+=vec3(.02,.16,.155)*pow(b*c,.8)*(1.-.8*calm);
   // Light enters at the polished edge and is piped inwards.
   float rim=exp(-d*5.5),line=smoothstep(.055,.075,d)*(1.-smoothstep(.085,.115,d));
   col+=vec3(.05,.44,.42)*rim*.75;col+=vec3(.25,.75,.70)*line*.55;
   float sheet=smoothstep(.0,.03,fract((vCard.x*.62+vCard.y*.42+2.35-L.x*.5)*.36))*step(fract((vCard.x*.62+vCard.y*.42+2.35-L.x*.5)*.36),.30);
   float where=smoothstep(-3.2,2.9,vCard.y)*smoothstep(3.4,-4.6,vCard.x);
   totalEmissiveRadiance+=col*.46+vec3(.30,.42,.43)*sheet*where*.055;
   diffuseColor.rgb=col*.55;`}
 })
} satisfies MaterialAsset
