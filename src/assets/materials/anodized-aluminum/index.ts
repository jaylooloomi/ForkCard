import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, hash, mix, noise, smooth } from '../../kit/noise.ts'

/** Bead-blasted 6061 dyed cobalt, with a diamond-cut chamfer that exposes bright raw aluminium. */
export default {
 kind:'material',id:'anodized-aluminum',title:'Anodized aluminum',
 create:ctx=>surface(ctx,{
  id:'anodized-aluminum',ink:'#f2f6ff',accent:'#9fc6ff',background:'#1e408d',relief:.7,
  edge:{color:0x2b48a8,metalness:1,roughness:.4},
  paint(x,y,o){
   const qx=Math.abs(x-5)-4.98+.2,qy=Math.abs(y-3.125)-3.105+.2,d=-((qx>0&&qy>0?Math.sqrt(qx*qx+qy*qy):Math.max(qx,qy,0))+Math.min(Math.max(qx,qy),0)-.2)
   const blast=noise(x*44,y*44,3)+.7*noise(x*57+5,y*57,9),cloud=fbm(x*.7,y*.7,2,14),pit=noise(x*21,y*21,17)
   const cut=smooth(.030,.042,d)*(1-smooth(.118,.13,d)),turn=noise(d*190,(x+y)*.8,21)
   const t=smooth(0,6.25,y+.25*x-.8),spark=hash(Math.floor(x*115),Math.floor(y*115),5),g=1+.05*blast+.05*cloud+(1-cut)*(.10*(spark-.5)+(spark>.985?.35:0))
   o.r=mix(.13+.05*(1-t),.90,cut)*g;o.g=mix(.20+.10*t,.92,cut)*g;o.b=mix(.50+.12*t,.95,cut)*g
   o.metal=1;o.rough=mix(.44+.05*blast+.03*cloud,.14+.05*turn,cut)
   o.h=(1-cut)*(.0007*blast+.0004*pit)-.05*smooth(.13,.03,d)
  },
  glsl:{body:`
   float s=vCard.x*.86+vCard.y*.5-uLook.x*2.2;
   float sweep=.75*exp(-pow((s+2.9)/1.5,2.))+.55*exp(-pow((s-2.6)/1.1,2.));
   diffuseColor.rgb*=.72+.72*sweep;diffuseColor.rgb+=vec3(.03,.05,.09)*sweep;
   // The cut facet is a true mirror: each side finds a different light and runs through it.
   vec2 e=vec2(4.98,3.105)-abs(vCard);float d=min(e.x,e.y),cut=smoothstep(.028,.044,d)*(1.-smoothstep(.116,.132,d));
   bool v=e.x<e.y;float u=v?vCard.y:vCard.x,g=v?(vCard.x<0.?1.15:.35):(vCard.y>0.?1.3:.42);
   g*=.62+.38*sin(u*1.3+uLook.x*3.+(v?1.:0.))+.45*pow(.5+.5*sin(u*.8-uLook.x*4.+.6),12.);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.92,1.)*g*1.15,cut);`}
 })
} satisfies MaterialAsset
