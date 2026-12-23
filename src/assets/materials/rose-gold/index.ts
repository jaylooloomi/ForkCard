import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, noise, smooth } from '../../kit/noise.ts'

/** Watch-dial rose gold: a sunray brush that radiates from behind the opening, under a polished lacquer. */
export default {
 kind:'material',id:'rose-gold',title:'Rose gold',
 create:ctx=>{
  const front=ctx.mode==='front',hx=front?8.3:5,hy=front?2.6:.6
  return surface(ctx,{
   id:'rose-gold-'+ctx.mode,ink:'#33120f',accent:'#8c2f33',background:'#d39f93',relief:.5,
   material:{clearcoat:.55,clearcoatRoughness:.12},
   edge:{color:0xd89a86,metalness:1,roughness:.18},
   paint(x,y,o){
    const dx=x-hx,dy=y-hy,r=Math.hypot(dx,dy),a=front?Math.atan2(dy,-dx):Math.atan2(dx,dy)
    // Angular frequency steps up with radius so the ray width stays the same everywhere.
    const oct=Math.log2(Math.max(.6,r)),k=Math.floor(oct),w=smooth(.3,.7,oct-k),ray=(q:number)=>noise(a*24*2**q,r*.25+q*7,3)*.6+noise(a*47*2**q+3,r*.4,7)*.5
    const fine=ray(k)*(1-w)+ray(k+1)*w,broad=noise(a*7,r*.1,12),soft=fbm(x*.6,y*.6,3,19)
    const l=1+.085*fine+.05*broad
    o.r=.905*l;o.g=(.70+.012*soft)*l;o.b=(.655+.014*soft)*l
    o.metal=1;o.rough=.31+.06*fine;o.h=.0013*fine
   },
   glsl:{body:`
    vec2 d=vCard+vec2(5.,3.125)-vec2(${hx.toFixed(2)},${hy.toFixed(2)});
    float a=${front?'atan(d.y,-d.x)':'atan(d.x,d.y)'}+uLook.x*.42;
    // Radial grooves throw opposed wedges of light, the signature of a sunburst dial.
    float fan=${front?'exp(-pow((a-.44)/.30,2.))+.7*exp(-pow((a+.62)/.22,2.))+.6*exp(-pow((abs(a)-2.2)/.4,2.))':'exp(-pow((a+.62)/.30,2.))+.7*exp(-pow((a-.55)/.26,2.))'};
    diffuseColor.rgb*=.87+vec3(.52,.54,.58)*fan;`}
  })
 }
} satisfies MaterialAsset
