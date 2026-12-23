import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, mix, noise, smooth } from '../../kit/noise.ts'

/** A slice of pearl-oyster shell: growth arcs fan out from the hinge, crossed by silky folds of coloured lustre. */
export default {
 kind:'material',id:'mother-of-pearl',title:'Mother of pearl',
 create:ctx=>surface(ctx,{
  id:'mother-of-pearl',ink:'#2a2436',accent:'#7b3a63',background:'#dee4e7',relief:.8,
  material:{clearcoat:1,clearcoatRoughness:.07,ior:1.6},
  edge:{color:0xe8dfe0,roughness:.15,clearcoat:1},
  paint(x,y,o){
   const dx=x+2.6,dy=(y-8.4)*1.25,w=.5*fbm(x*.45,y*.5,4,3),r=Math.hypot(dx,dy)+w,a=Math.atan2(dy,dx)
   // Nacre is laid down in seasons: broad bands, each packed with hair-fine lamellae.
   const s=r*2.1,f=s-Math.floor(s),step=smooth(0,.05,f)*(1-smooth(.80,1,f)),fine=noise(r*24,a*9,8),hair=noise(r*50,a*16,11),cloud=fbm(x*.8,y*.8,4,15)
   const l=1-.045*(1-step)+.018*fine+.014*hair+.03*cloud
   o.r=.93*l;o.g=.92*l;o.b=.925*l;o.rough=.24+.03*fine;o.metal=0
   o.h=.0020*step+.0007*fine+.010*fbm(x*.7,y*.7,2,22);o.ao=mix(.92,1,clamp(step))
  },
  glsl:{head:`
   float ph(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float pn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+vec2(1,1)),f.x),f.y);}
   float pf(vec2 p){float a=.5,v=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*pn(p);p=m*p+3.1;a*=.5;}return v;}
  `,body:`
   vec2 p=vCard,L=uLook;vec2 h=vec2(p.x+7.6,(p.y-5.275)*1.25);float r=length(h),a=atan(h.y,h.x);
   vec2 w=vec2(pf(p*.45+2.),pf(p*.45+8.));
   // Folds run along the ribs, perpendicular to growth, and roll as the card tilts.
   float roll=sin(a*17.+w.x*7.+r*.35+L.x*2.6+L.y*1.4),silk=.5+.5*roll;silk=silk*silk*(3.-2.*silk);
   float g=pf(vec2(a*9.,r*.6)+w*2.4);
   float ph0=.55*g+.16*roll+.085*r+.22*L.x-.16*L.y+.02*sin(uTime*.3);
   // Aragonite platelets favour rose, aqua and lilac; yellow and green stay rare.
   float u=fract(ph0*1.25)*5.;vec3 rose=vec3(1.,.60,.72),lilac=vec3(.70,.62,1.),aqua=vec3(.50,.88,.95),mint=vec3(.66,.98,.80),cream=vec3(1.,.88,.72);
   vec3 tint=u<1.?mix(cream,rose,smoothstep(0.,1.,u)):u<2.?mix(rose,lilac,smoothstep(1.,2.,u)):u<3.?mix(lilac,aqua,smoothstep(2.,3.,u)):u<4.?mix(aqua,mint,smoothstep(3.,4.,u)):mix(mint,cream,smoothstep(4.,5.,u));
   float calm=smoothstep(2.6,.2,p.x)*smoothstep(-2.6,-1.2,p.y),k=mix(1.,.50,calm);
   vec3 c=diffuseColor.rgb;
   c=mix(c,c*(.08+1.02*tint),k*(.55+.45*silk));
   c*=mix(.97,1.16,silk*mix(1.,.8,calm)+.1);
   vec2 e=vec2(4.98,3.105)-abs(p);float d=min(e.x,e.y),line=smoothstep(.05,.07,d)*(1.-smoothstep(.08,.12,d));
   totalEmissiveRadiance+=c*(.12+.20*silk)+vec3(.35)*line;
   diffuseColor.rgb=c*.72;`}
 })
} satisfies MaterialAsset
