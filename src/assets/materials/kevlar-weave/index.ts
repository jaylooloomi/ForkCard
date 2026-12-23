import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, mixRGB, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const gold=['#a8802a','#caa03c','#dfbd55','#ecd27a','#f8ecb8'].map(rgb),black=['#0c0d0f','#1b1d20','#2b2e33','#3d4148','#565b63'].map(rgb)
const stray=rgb('#fbeab5')
const yarn=.13
/** Ballistic aramid: plain basket of flat, untwisted golden yarns, matte resin, black tracer ends as a frame. */
export default {
 kind:'material',id:'kevlar-weave',title:'Kevlar weave',
 create:ctx=>surface(ctx,{
  id:'kevlar-weave',ink:'#150e03',accent:'#5a2e05',background:'#eabf50',relief:.5,
  material:{metalness:0,sheen:.35,sheenRoughness:.4,sheenColor:0xffe39a,specularIntensity:.5},edge:{color:0x9a6f1c,roughness:.7},
  paint(x,y,o){
   const gx=(x+.035*noise(x*.4,y*.35,2))/yarn,gy=(y+.035*noise(x*.35,y*.4,4))/yarn,i=Math.floor(gx),j=Math.floor(gy),fx=gx-i,fy=gy-j
   const warp=((i+j)&1)===0,across=(warp?fx:fy)*2-1,along=warp?fy:fx,id=warp?i:j+300,run=warp?gy:gx,cross=warp?gx:gy
   // Yarn bundles bulge at each crossing and thin where they dive under.
   const arch=Math.sin(Math.PI*along),width=.93+.07*arch,q=across/width,crown=Math.pow(Math.max(0,1-q*q*q*q),.6),open=1-smooth(.90,1.02,Math.abs(q))
   const fil=noise(cross*8+id*5.3,run*.9+.25*Math.sin(run*3.14)*across,9),fil2=noise(cross*4.6+id*2.1,run*.5,12),dye=noise(id*3.17,run*.06,15)
   // Tracers hug the selvedge and band the empty cloth below the copy; the copy field is calendered flatter.
   const flat=.40*smooth(1.35,2.1,y+.2*noise(x*.6,y*.6,44))*smooth(.15,.8,Math.min(x,10-x)),live=1-flat
   const tracer=warp?(i===1||i===2||i===74||i===75):(j===1||j===46||j===8||j===9),t=clamp(.47+live*(.24*fil+.14*fil2+.17*(arch-.6)+(warp?.13:-.10))+.10*dye)
   // Stray broken filaments: the fuzz that gives aramid away.
   const patch=smooth(.35,.7,noise(x*1.6,y*1.6,35)),fuzz=patch?patch*smooth(.86,.99,1-Math.abs(noise(x*3.1+.6*noise(x*2,y*2,31),y*3.7,33))*4):0
   let c=ramp(tracer?black:gold,t);if(fuzz)c=mixRGB(c,stray,fuzz*.30)
   const d=(1-.34*live*(1-open))*(1-.12*live*(1-arch)*(1-.5*crown))*(1+.05*fbm(x*.5,y*.5,2,40));o.r=c[0]*d;o.g=c[1]*d;o.b=c[2]*d
   o.h=(open*(.006*crown+.010*arch)+.0020*fil)*(1-.8*flat)+.003*fuzz;o.rough=.58+.12*fil;o.ao=.6+.4*open*(.6+.4*arch);o.metal=warp?0:1
  },
  glsl:{body:/* glsl */`
   float weft=smoothstep(.35,.65,texture2D(metalnessMap,vMetalnessMapUv).b);
   vec3 n=normalize(normal*vec3(1.2,1.2,1.)),T=normalize(mix(vec3(0.,1.,0.)-n*n.y,vec3(1.,0.,0.)-n*n.x,weft));
   vec3 h=normalize(vec3(-.26+uLook.x*.42+vCard.x*.03,.30+uLook.y*.42+vCard.y*.05,.9));float d=dot(T,h);
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.72)*pow(max(0.,1.-d*d),30.)*.30;`}
 })
} satisfies MaterialAsset
