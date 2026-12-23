import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, noise, smooth } from '../../kit/noise.ts'

const rounded=(x:number,y:number,hx:number,hy:number,r:number)=>{const qx=Math.abs(x)-hx+r,qy=Math.abs(y)-hy+r;const ox=Math.max(qx,0),oy=Math.max(qy,0);return Math.sqrt(ox*ox+oy*oy)+Math.min(Math.max(qx,qy),0)-r}
/** Injection-moulded ABS housing: spark-eroded texture, crisp recessed panel, speaker perforations and thumb ribs. */
export default {
 kind:'material',id:'matte-plastic',title:'Matte plastic',
 create:ctx=>surface(ctx,{
  id:'matte-plastic',ink:'#2a1002',accent:'#7a1f06',background:'#f07e37',relief:1,
  material:{metalness:0,ior:1.53,specularIntensity:.8},edge:{color:0xd9661c,roughness:.6},
  paint(x,y,o){
   const d=rounded(x-5,y-3.125,4.76,2.89,.34),shell=smooth(-.028,.028,d),groove=Math.exp(-Math.pow((d-.055)/.020,2))
   // Speaker field: staggered round perforations, truly dark inside, with a lit lower lip.
   const gp=.17,row=Math.round((y-5.62)/gp),px=x-6.02-(row&1?gp/2:0),col=Math.round(px/gp),hx=px-col*gp,hy=y-5.62-row*gp
   const speaker=col>=-4&&col<=(row&1?2:3)&&row>=-2&&row<=1?smooth(.053,.040,Math.sqrt(hx*hx+hy*hy)):0
   // Thumb ribs along the lower lip.
   const rx=(x-.62)/.13,ribOn=x>.55&&x<2.70?smooth(.16,.13,Math.abs(y-.50)):0,rib=ribOn*Math.pow(.5+.5*Math.cos((rx-Math.round(rx))*6.283),.7)
   // Edge ejector witness and sink marks: barely-there evidence of the tool.
   const pin=Math.sqrt((x-9.52)*(x-9.52)+(y-.46)*(y-.46)),witness=Math.exp(-Math.pow((pin-.13)/.012,2))
   const vdi=noise(x*48,y*48,3),vdi2=noise(x*29,y*29,6),cloud=fbm(x*.4,y*.4,3,8),dark=Math.max(speaker,groove*.55)
   const t=1+.012*vdi+.010*vdi2+.018*cloud-.16*ribOn*(1-rib),k=1-.86*dark
   o.r=clamp(.925*t)*k;o.g=.475*t*k*(1-.15*dark);o.b=.145*t*k*(1-.2*dark)
   o.h=.030*shell-.020*groove-.05*speaker+.060*rib-.006*witness+.0019*vdi+.0015*vdi2
   o.rough=.60+.07*vdi+.05*vdi2-.10*shell+.3*dark;o.ao=1-.75*dark-.25*ribOn*(1-rib)
  },
  glsl:{body:/* glsl */`
   // The textured skin turns a soft box into a broad, slow satin glow.
   vec2 q=vCard-vec2(-3.2+uLook.x*2.6,2.3+uLook.y*1.5);
   totalEmissiveRadiance+=vec3(.085,.060,.040)*exp(-dot(q*vec2(.30,.55),q*vec2(.30,.55)));`}
 })
} satisfies MaterialAsset
