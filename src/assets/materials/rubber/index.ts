import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, mix, noise, smooth } from '../../kit/noise.ts'

const pitch=.74
/** Moulded studded rubber: raised coin studs on a staggered grid, worn satin on the crowns, talc in the valleys. */
export default {
 kind:'material',id:'rubber',title:'Rubber',
 create:ctx=>surface(ctx,{
  id:'rubber',ink:'#f6f3ea',accent:'#e9b44c',background:'#343230',relief:1,
  material:{metalness:0,sheen:.3,sheenRoughness:.7,sheenColor:0x8c8f94,specularIntensity:.8},edge:{color:0x232728,roughness:.85},
  paint(x,y,o){
   // Hexagonal stud packing (nearest of two interleaved lattices).
   const h=pitch*1.732,ax=x-Math.round(x/pitch)*pitch,ay=y-.60-Math.round((y-.60)/h)*h,bx=x-(Math.floor(x/pitch)+.5)*pitch,by=y-.60-(Math.floor((y-.60)/h)+.5)*h
   // Studs that would collide with the moulded lip are left out of the tool; whole studs are trodden flat in the middle.
   const da=Math.sqrt(ax*ax+ay*ay),db=Math.sqrt(bx*bx+by*by),a=da<db,cx=x-(a?ax:bx),cy=y-(a?ay:by),d=Math.min(cx,10-cx,cy,6.25-cy)>.44?Math.min(da,db):9
   const tall=mix(.32,1,Math.max(smooth(2.05,1.25,cy),.85*smooth(7.4,9.7,cx))),rim=Math.min(x,10-x,y,6.25-y),lip=smooth(.20,.13,rim),stud=smooth(.262,.205,d)*tall,raised=Math.max(stud,lip)
   const dish=smooth(.21,.05,d)*stud,fillet=smooth(.33,.262,d)*(1-stud)*tall
   const grain=noise(x*44,y*44,3),spark=noise(x*22,y*22,6),cloud=fbm(x*.6,y*.6,4,8),talc=(1-raised)*(.35+.65*tall)*smooth(-.1,.7,fbm(x*1.8,y*1.8,3,12)+.8*fillet-.1)
   const scuff=smooth(.93,.995,1-Math.abs(noise(x*.9+y*2.2,y*.7-x*.35,15)))*smooth(0,.5,noise(x*1.3,y*1.3,18))*raised*tall
   const v=.205+.014*cloud+.012*grain+.030*raised+.085*talc-.07*fillet+.04*scuff
   o.r=v*.985;o.g=v*.99;o.b=v
   o.h=.062*raised-.007*dish+.0016*grain+.0012*spark;o.rough=mix(.86,.54,raised)+.05*grain+.10*talc-.06*scuff;o.ao=1-.45*fillet;o.metal=raised
  },
  glsl:{body:/* glsl */`
   // Each moulded shoulder catches a crescent; crowns share one broad satin sweep.
   float crown=texture2D(metalnessMap,vMetalnessMapUv).b,rimLight=smoothstep(.30,.75,dot(normal,normalize(vec3(-.55+uLook.x*.4,.72+uLook.y*.3,.25))));
   float s=dot(vCard,vec2(.60,-.80))+1.6-uLook.x*2.4;
   totalEmissiveRadiance+=vec3(.92,.96,1.)*(rimLight*.085+crown*.016*exp(-s*s*.22));`}
 })
} satisfies MaterialAsset
