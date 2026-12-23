import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, noise } from '../../kit/noise.ts'

const tow=.165
/** One bake serves both faces; only the lighting knows which side it is on. */
const face=(mode:string)=>`\n#define FACE_BACK ${mode==='back'?'1.':'0.'}\n`
/** 2x2 twill, 3K tows under a deep clear coat. The ORM blue channel stores tow direction, so the
 * shader can light each filament bundle anisotropically: warp flares while weft goes dark, then they trade. */
export default {
 kind:'material',id:'carbon-fiber',title:'Carbon fiber',
 create:ctx=>{const s=surface(ctx,{
  id:'carbon-fiber',ink:'#f4f6f8',accent:'#ff6a3d',background:'#414244',relief:.62,
  material:{metalness:0,ior:1.55,clearcoat:1,clearcoatRoughness:.035,specularIntensity:.5},
  edge:{color:0x101114,roughness:.3,clearcoat:1},
  paint(x,y,o){
   // Hand-laid cloth is never dead straight.
   const gx=(x+.035*noise(x*.5,y*.45,2))/tow,gy=(y+.035*noise(x*.45,y*.5,4))/tow,i=Math.floor(gx),j=Math.floor(gy),fx=gx-i,fy=gy-j
   const k=((i+j)%4+4)%4,warp=k<2,across=(warp?fx:fy)*2-1,along=warp?(k+fy)/2:(k-2+fx)/2,arch=Math.sin(clamp(along)*Math.PI)
   const crown=Math.sqrt(Math.max(0,1-across*across*.94)),id=warp?i:j+400
   const fil=noise((warp?gx:gy)*13+id*7.1,(warp?gy:gx)*.55,9),fil2=noise((warp?gx:gy)*5+id*3.3,(warp?gy:gx)*.3,11)
   const gap=clamp(1-crown*1.25*Math.min(1,arch*2.4+.35)),t=.024+.012*fil+.008*fil2+.012*noise(id*1.7,3.3,5)
   const v=Math.max(.008,t*(1-.8*gap));o.r=v*.96;o.g=v;o.b=v*1.10
   o.h=.018*crown+.020*arch+.0016*fil;o.rough=.42+.08*fil;o.ao=1-.7*gap;o.metal=warp?0:1
  },
  glsl:{head:face(ctx.mode)+/* glsl */`
   float strand(vec3 T,vec3 H,float p){float d=dot(T,H);return pow(max(0.,1.-d*d),p);}`,
  body:/* glsl */`
   float weft=smoothstep(.35,.65,texture2D(metalnessMap,vMetalnessMapUv).b),open=texture2D(aoMap,vAoMapUv).r;
   vec3 n=normalize(normal*vec3(1.35,1.35,1.));
   vec3 tw=normalize(vec3(0.,1.,0.)-n*n.y),tf=normalize(vec3(1.,0.,0.)-n*n.x),T=normalize(mix(tw,tf,weft));
   // Two soft boxes: each excites one family of tows. The balance swings slowly with time and tilt.
   vec2 s=vec2(uLook.x*1.1+vCard.x*.085,uLook.y*1.1+vCard.y*.10);
   vec3 h1=normalize(vec3(-.10,.20+s.y*.35,.95)),h2=normalize(vec3(-.22+s.x*.35,.08,.95));
   float a=strand(T,h1,11.),b=strand(T,h2,11.);
   float trade=clamp(.5+.62*sin(vCard.x*.42-vCard.y*.30+uLook.x*2.1-uLook.y*1.4+.9),.04,1.);
   float weave=mix(a*mix(1.,.10,trade),b*mix(.10,1.,trade),weft);
   float strip=dot(vCard,vec2(.55,.835))-1.9-uLook.x*1.8;
   float pool=.36+.85*exp(-strip*strip*.16)+.35*exp(-pow(strip+5.2,2.)*.4);
   // The lit side is the right and the lower edge; toward the copy both tow families settle to one tone.
   float lit=max(smoothstep(1.0,2.6,vCard.x+.12*vCard.y),smoothstep(-1.15,-2.35,vCard.y+.10*vCard.x));
   vec2 cap=(vCard-vec2(3.1,-.2))*vec2(.75,2.6);lit*=1.-FACE_BACK*.7*exp(-dot(cap,cap));
   weave=mix(mix((a+b)*.17,weave,.34),weave,lit);open=mix(mix(1.,open,.35),open,lit);pool=mix(.44,pool,lit);
   totalEmissiveRadiance+=vec3(.80,.90,1.)*weave*open*pool*.150;
   // Hard edge of a strip light on the lacquer, floating above the weave.
   float d=strip-.35+.04*vCard.x*vCard.x,band=smoothstep(.0,.05,d)*smoothstep(1.15,.75,d)*smoothstep(1.3,2.5,vCard.x);
   totalEmissiveRadiance+=vec3(.85,.93,1.)*band*.050;`}
 });s.surface.customProgramCacheKey=()=>'surface:carbon-fiber:'+ctx.mode;return s}
} satisfies MaterialAsset
