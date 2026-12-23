import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, noise, smooth } from '../../kit/noise.ts'

/** Rounded-rectangle signed distance, for the moulded cushion. */
const rounded=(x:number,y:number,hx:number,hy:number,r:number)=>{const qx=Math.abs(x)-hx+r,qy=Math.abs(y)-hy+r;const ox=Math.max(qx,0),oy=Math.max(qy,0);return Math.sqrt(ox*ox+oy*oy)+Math.min(Math.max(qx,qy),0)-r}
/** Liquid silicone rubber: a milky, light-swallowing cushion with a soft moulded rim and a row of press-to-pop domes. */
export default {
 kind:'material',id:'silicone',title:'Silicone',
 create:ctx=>surface(ctx,{
  id:'silicone',ink:'#0d3a3c',accent:'#c2503f',background:'#a6d0c6',relief:1,
  material:{metalness:0,ior:1.41,sheen:.5,sheenRoughness:.55,sheenColor:0xd8fff4,specularIntensity:.8},edge:{color:0x86c8bc,roughness:.5},
  paint(x,y,o){
   const d=rounded(x-5,y-3.125,4.72,2.85,.62),wall=smooth(-.20,.06,d),bead=Math.exp(-Math.pow((d-.10)/.075,2))
   // One row of press-to-pop domes along the lower lip.
   const gp=.52,gi=Math.round((x-5)/gp),gx=x-5-gi*gp,gr=Math.sqrt(gx*gx+(y-.66)*(y-.66))/.19,grip=Math.abs(gi)<8&&gr<1?Math.sqrt(1-gr*gr):0,moat=Math.abs(gi)<8?Math.exp(-Math.pow((gr-1.12)/.16,2)):0
   const mist=fbm(x*.45,y*.5,3,4),skin=noise(x*30,y*30,7),lint=smooth(.965,.995,1-Math.abs(noise(x*2.3+3*noise(x*.8,y*.8,2),y*2.1,9)))*smooth(.45,.7,noise(x*1.1,y*1.1,14))
   const t=clamp(.5+.22*mist-.45*wall*(1-bead)+.35*grip+.3*bead)
   o.r=.55+.12*t+.02*lint;o.g=.735+.075*t+.012*lint;o.b=.715+.075*t+.012*lint
   o.h=.085*wall+.035*bead+.075*grip-.012*moat+.0006*skin;o.rough=.47+.05*skin+.04*mist;o.metal=clamp(1-Math.abs(d)/.55);o.ao=1-.22*Math.exp(-Math.pow((d+.13)/.10,2))-.16*moat
  },
  glsl:{body:/* glsl */`
   // Subsurface: light enters at the upper-left lip, diffuses through the body and leaves warm and saturated at thin edges.
   float thin=texture2D(metalnessMap,vMetalnessMapUv).b;
   vec2 q=vCard-vec2(-2.6+uLook.x*2.4,1.6+uLook.y*1.4);float core=exp(-dot(q,q)*.085);
   diffuseColor.rgb*=mix(vec3(.86,.93,.94),vec3(1.03,1.02,1.01),core);
   totalEmissiveRadiance+=vec3(.07,.15,.14)*thin*thin*(.35+.65*smoothstep(3.,-4.,dot(vCard,vec2(-.6,.8))));
   float wrap=dot(normal,normalize(vec3(.45,-.65,.35)));
   totalEmissiveRadiance+=vec3(.10,.20,.18)*smoothstep(.36,.75,wrap)*.8;`}
 })
} satisfies MaterialAsset
