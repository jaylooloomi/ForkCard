import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, noise } from '../../kit/noise.ts'

/** Polished jadeite: cotton clouds and apple-green veins suspended at different depths, light bleeding through the rim. */
export default {
 kind:'material',id:'jade-resin',title:'Jade resin',
 create:ctx=>surface(ctx,{
  id:'jade-resin',ink:'#f6fff3',accent:'#c9ecb9',background:'#1e5f3e',relief:1,
  material:{clearcoat:.45,clearcoatRoughness:.09,ior:1.62,specularIntensity:.45},
  edge:{color:0x4f9f73,roughness:.2,clearcoat:1},
  paint(x,y,o){
   // Interlocked crystal felt: visible only as a silky break-up inside the polish.
   const felt=fbm(x*4+1.5*fbm(x*.8,y*.8,2,3),y*6,4,14),fibre=noise((x+y*.6)*15,(y-x*.6)*4+felt,18),l=1+.050*felt+.028*fibre
   o.r=.03*l;o.g=.36*l;o.b=.235*l;o.rough=.24+.04*felt;o.h=.016*fbm(x*.5,y*.5,2,40)+.0003*felt
  },
  glsl:{head:`
   float jh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float jn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(jh(i),jh(i+vec2(1,0)),f.x),mix(jh(i+vec2(0,1)),jh(i+vec2(1,1)),f.x),f.y);}
   float jf(vec2 p){float a=.5,v=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*jn(p);p=m*p+3.1;a*=.5;}return v;}
  `,body:`
   vec2 p=vCard+normal.xy*.9,L=uLook;vec2 e=vec2(4.98,3.105)-abs(vCard);float d=min(e.x,e.y);
   float calm=smoothstep(2.5,.3,vCard.x)*smoothstep(-2.3,-1.0,vCard.y),k=mix(1.,.16,calm);
   vec2 q=mat2(.92,.39,-.39,.92)*p;vec2 w=vec2(jf(q*.36+1.),jf(q*.36+8.));
   float deep=jf(q*vec2(.34,.62)+w*1.4-L*.16),cotton=jf(q*vec2(.45,.95)+w*1.7+5.-L*.09),vein=1.-abs(2.*jf(q*vec2(.26,.60)+w*1.1+11.-L*.05)-1.);
   vec3 g=diffuseColor.rgb;
   vec3 c=g*mix(.50,1.12,smoothstep(.25,.72,deep));
   // Chromium-rich seams glow apple green; the cotton is pale, soft-edged and shallower.
   c=mix(c,vec3(.06,.44,.16),smoothstep(.80,.98,vein)*.62*k);
   c=mix(c,vec3(.22,.60,.38),smoothstep(.50,.80,cotton)*.60*k);
   c=mix(c,vec3(.015,.10,.065),smoothstep(.60,.80,jf(q*vec2(.9,1.5)+w*2.+19.))*.55*k);
   vec2 z=vCard-vec2(-1.8,1.6)-L*vec2(1.3,.8);float sss=exp(-d*2.6)*.85+.08*exp(-dot(z,z)/7.);
   c+=vec3(.10,.34,.13)*sss*(.4+1.5*c.g);
   // Long softbox rolling over the domed polish.
   float g0=vCard.y+.16*vCard.x*vCard.x*.12-.22*vCard.x-L.y*.7-2.35;float gloss=smoothstep(-.30,-.24,g0)*(1.-smoothstep(.16,.24,g0))*smoothstep(5.,-1.,vCard.x);c+=vec3(.030,.050,.038)*gloss;
   float line=smoothstep(.05,.075,d)*(1.-smoothstep(.09,.13,d));
   totalEmissiveRadiance+=c*.22+vec3(.32,.55,.36)*line*.45;
   diffuseColor.rgb=c*.50;`}
 })
} satisfies MaterialAsset
