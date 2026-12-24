import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, hash, noise } from '../../kit/noise.ts'

/** Milled 6000-series plate, blasted with the finest glass beads and left clear, then one diamond cut round the rim. */
export default {
 kind:'material',id:'bead-blasted-aluminum',title:'Bead-blasted aluminum',
 create:ctx=>surface(ctx,{
  id:'bead-blasted-aluminum',ink:'#101317',accent:'#1c466e',background:'#c3c6ca',relief:.8,
  edge:{color:0xb9bdc1,metalness:1,roughness:.3},
  paint(x,y,o){
   // Beads leave shallow, overlapping dimples: nothing to follow with the eye, only a satin bite.
   const ix=Math.floor(x*115.2),iy=Math.floor(y*115.2),grain=hash(ix,iy,5)-.5,pair=hash(ix>>1,iy>>1,8)-.5
   const dimple=noise(x*39,y*39,3)+.7*noise(x*55+5,y*55,9),even=fbm(x*.8,y*.9,2,14)
   const g=1+.050*grain+.030*pair+.008*dimple+.012*even+(grain>.485?.07:0)
   o.r=.835*g;o.g=.868*g;o.b=.900*g
   o.metal=1;o.rough=.56+.03*dimple+.02*even;o.h=.00028*dimple+.00028*grain
  },
  glsl:{body:/* glsl */`
   vec2 p=vCard;float px=fwidth(p.x);
   vec2 e2=vec2(4.98,3.105)-abs(p);float e=min(e2.x,e2.y);bool v=e2.x<e2.y;
   // One long strip light over the bench. The blast smears it into a wide, slow glow with a brighter heart.
   float s=p.y+.36*p.x-.85-uLook.y*.7+uLook.x*.9;
   float wide=exp(-s*s*.20),heart=exp(-s*s*1.5),low=smoothstep(-1.7,-4.6,s)+.75*smoothstep(1.1,3.0,s);
   diffuseColor.rgb*=.56+.30*wide+.33*heart+.13*low;
   diffuseColor.rgb*=mix(vec3(1.),vec3(.975,.99,1.012),smoothstep(.5,-3.,s));
   // The cut is a mirror at 45 degrees: each side looks at another part of the room, and a glint runs through it.
   float u=v?p.y/3.1:p.x/4.98,W=.088;
   float cut=smoothstep(.012-px*.5,.012+px*.5,e)*(1.-smoothstep(W-px*.6,W+px*.6,e));
   float room=v?(p.x<0.?.98:.40):(p.y>0.?1.12:.30);
   float run=v?(p.x<0.?.35:-.45):(p.y>0.?-.30:.38);
   float glint=exp(-pow((u-run-uLook.x*.55)/(v?.42:.20),2.));
   room=room*(.80+.20*sin(u*2.1+(v?1.7:.4)+uLook.x*2.))+glint*(room>.7?.55:.95);
   // Across its width the facet turns a little, so its two lips never have one tone.
   room*=mix(1.10,.88,smoothstep(.012,W,e));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.95,1.03)*room,cut);
   roughnessFactor=mix(roughnessFactor,.30,cut);
   // Burr-free edge between cut and blast: one dark hair, one bright hair.
   float hair=exp(-pow((e-W-.010)/(.007+px*.5),2.));diffuseColor.rgb*=1.-.22*hair;`}
 })
} satisfies MaterialAsset
