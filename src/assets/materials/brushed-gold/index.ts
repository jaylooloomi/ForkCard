import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, hash, mix, noise, smooth } from '../../kit/noise.ts'

/** 22-carat bar stock: silky vertical satin brushing, horizontal lustre bands and a burnished bevel. */
export default {
 kind:'material',id:'brushed-gold',title:'Brushed gold',
 create:ctx=>surface(ctx,{
  id:'brushed-gold',ink:'#241502',accent:'#7a3f00',background:'#d9ab4d',relief:.5,
  edge:{color:0xd9a441,metalness:1,roughness:.2},
  paint(x,y,o){
   const xx=x+.01*noise(x*.6,y*.35,33),fine=noise(xx*56,y*.42,3),mid=noise(xx*24,y*.2+5,6),broad=noise(xx*6,y*.12,9),dash=noise(xx*48,y*2.2,13)
   const col=Math.floor(xx*44),at=hash(col,1,8)*9-2,len=.5+hash(col,2,8)*2.6,u=(y-at)/len,cut=hash(col,3,8)>.7&&u>0&&u<1?Math.sin(u*Math.PI)*(1-Math.abs((xx*44-col)*2-1)):0
   const qx=Math.abs(x-5)-4.78,qy=Math.abs(y-3.125)-2.905,d=-((qx>0&&qy>0?Math.sqrt(qx*qx+qy*qy):Math.max(qx,qy,0))+Math.min(Math.max(qx,qy),0)-.2)
   const bevel=1-smooth(.125,.14,d),soft=fbm(x*.5,y*.5,3,17),l=mix(1+.060*fine+.032*mid+.018*broad+.025*dash+.12*cut,1.05,bevel)
   o.r=.90*l;o.g=(.742+.012*soft)*l;o.b=(.40+.02*soft)*l
   o.metal=1;o.rough=mix(.33+.06*mid+.04*fine,.10,bevel);o.h=(1-bevel)*(.0010*fine+.0010*dash-.003*cut)-.055*smooth(.13,.0,d)
  },
  glsl:{body:`
   float y=vCard.y+.05*vCard.x-uLook.y*1.5-uLook.x*.35;
   float band=.62*exp(-pow((y-1.95)/.62,2.))+.30*exp(-pow((y-.25)/.30,2.))+.50*exp(-pow((y+1.95)/.55,2.));
   vec2 e=vec2(4.98,3.105)-abs(vCard);float d=min(e.x,e.y),bevel=1.-smoothstep(.118,.132,d);bool v=e.x<e.y;
   float facet=(v?(vCard.x<0.?1.35:.62):(vCard.y>0.?1.5:.55))*(.80+.35*sin((v?vCard.y:vCard.x)*1.1+uLook.x*3.));band=mix(band,facet-.62,bevel);
   diffuseColor.rgb*=.80+vec3(.76,.86,.72)*band;`}
 })
} satisfies MaterialAsset
