import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, mix, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const pile=['#24040a','#3b0810','#520d17','#671521'].map(rgb)
/** Silk-pile velvet. The baked blue ORM channel stores which way the nap was last brushed;
 * the shader lights that lean, so strokes swap from wine-black to rose as the light moves. */
export default {
 kind:'material',id:'velvet',title:'Velvet',
 create:ctx=>surface(ctx,{
  id:'velvet',ink:'#fbead9',accent:'#e6b48a',background:'#4a020d',relief:.22,
  material:{metalness:0,sheen:.6,sheenRoughness:.5,sheenColor:0x5e1a1c,specularIntensity:.25},
  edge:{color:0x3a0512,roughness:1,sheen:1,sheenColor:0x7a2440},
  paint(x,y,o){
   // Hand-brushed strokes: long, curved, each with one crisp and one feathered side.
   const wx=x+.9*fbm(x*.22,y*.3,2,4),wy=y+1.1*fbm(x*.2+9,y*.26,2,6)
   const s=(wx*.62+wy)*.62,k=Math.floor(s),f=s-k,tilt=(n:number)=>.75*noise(n*3.71+.5,1.3+wx*.13,12)*1.5
   const nap=mix(tilt(k),tilt(k+1),smooth(.25,1,f))+.42*fbm(wx*.55-wy*.3,wy*1.05,2,15)
   // Fibre tips: slightly drawn out along the stroke.
   const u=x*.85+y*.53,v=-x*.53+y*.85,tip=noise(u*21,v*50,21),clump=noise(u*6,v*13,24)
   const dust=noise(x*52,y*52,27)
   const c=ramp(pile,clamp(.48+.20*nap+.21*tip+.07*clump+.13*dust))
   o.r=c[0];o.g=c[1];o.b=c[2];o.h=.0032*tip+.0025*clump+.0025*dust;o.rough=.96
   o.ao=.82+.18*tip;o.metal=clamp(.5+.5*nap)
  },
  glsl:{body:/* glsl */`
   float nap=texture2D(metalnessMap,vMetalnessMapUv).b*2.-1.;
   vec3 lean=normalize(vec3(-.45*nap+.10,.62*nap,1.)),n=normalize(lean+vec3(normal.xy*1.5,0.));
   vec3 l=normalize(vec3(-.55+uLook.x*.9,.60+uLook.y*.8,.62));
   // Pile is brightest edge-on: energy rises as the fibre turns across the light.
   float across=1.-abs(dot(n,l)),k=smoothstep(.02,.80,across);
   vec2 rim=smoothstep(vec2(.75,.65),vec2(0.),vec2(4.98,3.1)-abs(vCard));float cloth=max(rim.x,rim.y);
   diffuseColor.rgb*=mix(.36,1.30,k);
   totalEmissiveRadiance+=vec3(.150,.016,.022)*k*k+vec3(.13,.028,.034)*cloth*(.35+.65*k);`}
 })
} satisfies MaterialAsset
