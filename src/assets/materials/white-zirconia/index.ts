import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, noise } from '../../kit/noise.ts'

/** Sintered zirconia: lapped to a satin on the face, polished to a mirror in one band round it, light held just under the skin. */
export default {
 kind:'material',id:'white-zirconia',title:'White zirconia',
 create:ctx=>surface(ctx,{
  id:'white-zirconia',ink:'#12171d',accent:'#1b5a68',background:'#e3e8ec',relief:.6,
  material:{metalness:0,ior:2.1,specularIntensity:.55,clearcoat:.5,clearcoatRoughness:.32},
  edge:{color:0xdfe5ea,roughness:.12,clearcoat:1,clearcoatRoughness:.03},
  paint(x,y,o){
   // Grain below a micron: only a faint unevenness of the lapping is left to see.
   const lap=noise(x*44,y*44,4),soft=noise(x*12,y*12,9),dense=fbm(x*.7,y*.8,3,15),t=.0026*lap+.0030*soft+.0050*dense
   o.r=.905+t;o.g=.942+t;o.b=.972+t;o.metal=0;o.rough=.42+.02*lap+.02*dense;o.h=.00016*lap+.0002*soft
  },
  glsl:{head:/* glsl */`
   float plate(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
   // The one soft box over the bench, seen with a given sharpness.
   float pane(vec2 p,float k){float s=p.x*.86+p.y*.51;return smoothstep(-1.3-k,-1.3+k,s)*smoothstep(1.3+k,1.3-k,s);}`,body:/* glsl */`
   vec2 p=vCard;float px=fwidth(p.x),B=.235;
   vec2 e2=vec2(4.98,3.105)-abs(p);float e=min(e2.x,e2.y);vec2 out2=e2.x<e2.y?vec2(sign(p.x),0.):vec2(0.,sign(p.y));
   float d=plate(p,vec2(4.98,3.105)-B,.16),band=smoothstep(-px*.6,px*.6,d);
   vec2 q=p-vec2(-.35+uLook.x*1.6,.35+uLook.y*.6);
   // Satin face: the box is only a breath of light. Below the skin the light spreads and leaves cooler.
   float veil=pane(q,1.25),fall=smoothstep(-5.,5.6,dot(p,vec2(.80,-.60)));
   vec3 body=diffuseColor.rgb*(mix(vec3(.90,.905,.915),vec3(.76,.795,.825),fall)+.27*veil);
   body*=1.-.055*smoothstep(-.55,.0,d);
   // Polished band: the same box with sharp edges, the dark room beside it, and depth under the gloss.
   vec2 bend=q-out2*(.55-e*2.6);float box=pane(bend,.035+px);
   vec3 room=mix(vec3(.37,.445,.515),vec3(.56,.635,.70),.5+.5*dot(out2,vec2(-.6,.8)));
   room*=1.+.16*sin(p.x*.7-p.y*1.1+uLook.x);
   // Light that entered the ceramic comes back a little beside the reflection: the gloss has a depth.
   float ghost=pane(bend-vec2(.30+uLook.x*.05,0.),.10);room+=vec3(.13,.15,.16)*ghost;
   vec3 polish=mix(room,vec3(1.09,1.16,1.24),box);
   diffuseColor.rgb=mix(body,polish,band);
   roughnessFactor=mix(roughnessFactor,.10,band);
   // The step between the two finishes, and the rolled outer edge where light passes through.
   float step_=exp(-pow(d/(.010+px*.5),2.)),lip=smoothstep(.05,.0,e);
   diffuseColor.rgb*=1.-.20*step_;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.02,1.06,1.10),lip*(.35+.45*max(dot(out2,vec2(-.6,.8)),0.)));`}
 })
} satisfies MaterialAsset
