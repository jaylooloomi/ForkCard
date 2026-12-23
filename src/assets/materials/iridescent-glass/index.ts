import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm } from '../../kit/noise.ts'

/** Dichroic art glass: a metal-oxide film of varying thickness over black glass, coloured by real two-beam interference. */
export default {
 kind:'material',id:'iridescent-glass',title:'Iridescent glass',
 create:ctx=>surface(ctx,{
  id:'iridescent-glass',ink:'#fbf8ff',accent:'#ffc6ec',background:'#5e587f',relief:1,
  material:{clearcoat:.45,clearcoatRoughness:.04,ior:1.55,specularIntensity:.4},
  edge:{color:0x6d3f9a,metalness:.6,roughness:.12,clearcoat:1},
  paint(x,y,o){const q=fbm(x*.5,y*.5,3,6);o.r=.08+.01*q;o.g=.06;o.b=.13+.015*q;o.rough=.12;o.metal=0;o.h=.030*fbm(x*.42+.4*q,y*.55,3,9)},
  glsl:{head:`
   float ih(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float in_(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(ih(i),ih(i+vec2(1,0)),f.x),mix(ih(i+vec2(0,1)),ih(i+vec2(1,1)),f.x),f.y);}
   float if_(vec2 p){float a=.5,v=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*in_(p);p=m*p+3.1;a*=.5;}return v;}
   // Interference order colours of a thin oxide film, first to second order, as fired on to art glass.
   vec3 film(float t){t=clamp(t,0.,1.)*6.;vec3 c0=vec3(.055,.035,.16),c1=vec3(.20,.06,.42),c2=vec3(.62,.12,.46),c3=vec3(.93,.45,.30),c4=vec3(.80,.72,.36),c5=vec3(.12,.56,.56),c6=vec3(.07,.20,.55);
    vec3 c=mix(c0,c1,smoothstep(0.,1.,t));c=mix(c,c2,smoothstep(1.,2.,t));c=mix(c,c3,smoothstep(2.,3.,t));c=mix(c,c4,smoothstep(3.,3.8,t));c=mix(c,c5,smoothstep(3.8,5.,t));return mix(c,c6,smoothstep(5.,6.,t));}
  `,body:`
   vec2 p=vCard,L=uLook;vec2 e=vec2(4.98,3.105)-abs(p);float d=min(e.x,e.y);
   // The gather is pulled while hot, so the film lies in long combed feathers, not blots.
   vec2 q=mat2(.90,-.44,.44,.90)*p;float bend=if_(q*vec2(.22,.30)+2.);
   float comb=q.y*.62+1.5*bend+.42*sin(q.x*.72+bend*5.)+uTime*.010;
   float hair=if_(vec2(q.x*.7+bend*2.,comb*9.));
   float t=.5+.5*sin(comb*2.6+.9*hair+dot(L,vec2(1.1,.8)));
   t=t*.86+.20*(hair-.5)+.55*dot(normal.xy,vec2(.8,1.1));
   vec3 f=film(t);
   float calm=smoothstep(2.9,.9,p.x)*smoothstep(-2.6,-1.,p.y);
   float gl=.55+.45*smoothstep(.3,.7,if_(q*vec2(.35,1.1)+7.-L*.15));
   vec3 body=diffuseColor.rgb;
   vec3 c=mix(f*gl,film(t*.26)*.38+f*.025,calm*.95)+body*.10;
   c+=film(.45+.5*t)*exp(-d*4.5)*.45;
   float s=p.x*.7+p.y*.6-L.x*1.4;float sweep=exp(-pow((s+3.2)/.55,2.))*.03+exp(-pow((s+2.2)/.14,2.))*.025;
   float line=smoothstep(.05,.07,d)*(1.-smoothstep(.08,.115,d));
   totalEmissiveRadiance+=c*.52+f*line*.6+vec3(.25)*line+vec3(.85,.80,1.)*sweep;
   diffuseColor.rgb=c*.40;`}
 })
} satisfies MaterialAsset
