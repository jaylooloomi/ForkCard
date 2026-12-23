import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Cast jade-like polymer: branching dissolved pigment suspended in milky
// clear resin, not a carved mineral and not a painted or embossed surface.
const sat=(x:number)=>Math.min(1,Math.max(0,x))
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(t:number)=>t*t*(3-2*t)
const mod=(n:number,k:number)=>((n%k)+k)%k
function hash(x:number,y:number,s:number){
  let n=Math.imul(x+101,0x9e3779b1)^Math.imul(y+271,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad); n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(u:number,v:number,period:number,s:number){
  const x=u*period,y=v*period,i=Math.floor(x),j=Math.floor(y)
  const a=smooth(x-i),b=smooth(y-j)
  const h=(p:number,q:number)=>hash(mod(p,period),mod(q,period),s)
  return lerp(lerp(h(i,j),h(i+1,j),a),lerp(h(i,j+1),h(i+1,j+1),a),b)
}
/** Seeded 2-map optical body. The narrow, broken veins increase effective
 * optical thickness; a smooth exterior deliberately has no normal map. */
export function jadeOptics(seed:number,mobile:boolean){
  const size=mobile?128:256
  const body=new Uint8Array(size*size*4),optical=new Uint8Array(body.length)
  const veins=new Float32Array(size*size),clouds=new Float32Array(veins.length)
  const byte=(x:number)=>Math.round(255*sat(x/255))
  const phase=2*Math.PI*hash(73,0,seed)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    const du=(noise(u,v,4,seed^0x4249)-.5)*.26
    const dv=(noise(u,v,4,seed^0x7681)-.5)*.26
    const p=u+du,q=v+dv
    // Blended pearlescent, pooled swirls of suspended translucent green pigment.
    const cloud=sat(.68*noise(p,q,4,seed^0x93ac)+.22*noise(p,q,9,seed^0x773)+.1*noise(u,v,19,seed^0x57d))
    // Two gently warped ridges form thin, irregular broken streamlines instead
    // of stone-like cracks. A second branch comes from a lower-amplitude contour.
    const flow=(u*1.7+v*2.0)+.38*Math.sin(2*Math.PI*v+phase)+.32*noise(p,q,5,seed^0x1ab)
    const broad=Math.pow(Math.max(0,1-Math.abs(Math.sin(Math.PI*flow))/.135),2)
    const secondary=(u*3-v*2.0)+.24*Math.sin(2*Math.PI*p-phase)+.44*noise(p,q,8,seed^0x256)
    const fine=Math.pow(Math.max(0,1-Math.abs(Math.sin(Math.PI*secondary))/.073),1.6)
    const strength=.32+.68*noise(p,q,7,seed^0x113)
    const vein=sat(strength*(.81*broad+.38*fine)*(0.46+.54*noise(u,v,12,seed^0x61)))
    const j=y*size+x,i=j*4
    veins[j]=vein;clouds[j]=cloud
    // Pigment remains predominantly luminous seafoam, with never-black veins.
    // Sparse small veins only slightly deepen and desaturate the scattered light.
    body[i]=byte(205-50*cloud-40*vein)
    body[i+1]=byte(239-27*cloud-21*vein)
    body[i+2]=byte(219-41*cloud-30*vein)
    body[i+3]=255
    const d=byte(89+113*cloud+47*vein)
    optical[i]=optical[i+1]=optical[i+2]=d;optical[i+3]=255
  }
  return {size,body,optical,veins,clouds}
}
function texture(data:Uint8Array,size:number,srgb:boolean){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.name=srgb?'Jade resin internal pigment':'Jade resin optical thickness'
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  // Veining is authored across the card UV domain, not repeated as a wallpaper.
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const jade={
  kind:'material',id:'jade-resin',title:'Jade resin',
  create(ctx){
    const d=jadeOptics(ctx.seed,ctx.mobile)
    const body=texture(d.body,d.size,true),optical=texture(d.optical,d.size,false)
    // Clear cast polymer around suspended milk-green pigment: long absorption
    // length, no crystalline bump or metallic response. Keep the second
    // refraction pass off on mobile.
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#f5fff9',map:body,metalness:0,roughness:.16,ior:1.52,
      transmission:ctx.mobile?.18:.36,thickness:.48,thicknessMap:optical,
      attenuationColor:'#78bda1',attenuationDistance:2.1,
      clearcoat:.78,clearcoatRoughness:.075,specularIntensity:.95,envMapIntensity:.85,
      emissive:'#86c8ae',emissiveIntensity:.024
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#98d4b8',metalness:0,roughness:.072,ior:1.52,
      transmission:ctx.mobile?0:.42,thickness:.55,
      attenuationColor:'#438e72',attenuationDistance:1.9,
      clearcoat:.88,clearcoatRoughness:.045,specularIntensity:1,envMapIntensity:1.02
    })
    // Core owns and disposes both materials and reachable unique textures.
    return {surface,edge,ink:'#173e30',accent:'#285844',background:'#cce9d8'}
  }
} satisfies MaterialAsset
export default jade
