import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Satin acid-etched privacy glass. The original micro-surface is a seeded,
// periodic isotropic crater field, not a photographic overlay or painted metal.
const clamp=(n:number,a=0,b=1)=>Math.min(b,Math.max(a,n))
const mod=(n:number,d:number)=>((n%d)+d)%d
function hash(x:number,y:number,seed:number){
  let h=Math.imul(x+379,0x9e3779b1)^Math.imul(y+117,0x85ebca6b)^(seed|0)
  h=Math.imul(h^(h>>>16),0x7feb352d)
  h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
const smooth=(t:number)=>t*t*(3-2*t)
function noise(u:number,v:number,c:number,seed:number){
  const x=u*c,y=v*c,ix=Math.floor(x),iy=Math.floor(y),tx=smooth(x-ix),ty=smooth(y-iy)
  const h=(a:number,b:number)=>hash(mod(a,c),mod(b,c),seed)
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(h(ix,iy),h(ix+1,iy),tx),
    THREE.MathUtils.lerp(h(ix,iy+1),h(ix+1,iy+1),tx),ty)
}

/** Etching creates overlapping shallow pits with a matte scattering finish.
 *  Fine noise modulates pit depths, coarse noise introduces slight frost haze.
 *  A central-difference height gradient yields genuine tangent-space normals.
 */
export function buildFrostMaps(seed:number,mobile:boolean){
  const size=mobile?128:256, cells=mobile?45:90
  const height=new Float32Array(size*size)
  const roughness=new Uint8Array(size*size*4), normal=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,cx=u*cells,cy=v*cells,ix=Math.floor(cx),iy=Math.floor(cy)
    // Search neighbouring cells to make pits isotropic and seamless on edges.
    let pit=0
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const i=ix+dx,j=iy+dy,a=mod(i,cells),b=mod(j,cells)
      const px=i+.13+.74*hash(a,b,seed),py=j+.13+.74*hash(a,b,seed^0x12e51)
      const r=.38+.48*hash(a,b,seed^0x7c855)
      const d=((cx-px)**2+(cy-py)**2)/(r*r)
      if(d<1) pit=Math.max(pit,(1-d)**2*(.43+.57*hash(a,b,seed^0x3afb)))
    }
    const haze=noise(u,v,9,seed^0x48fa),fine=noise(u,v,cells*2,seed^0x9245)
    const grain=clamp(.2+.20*haze+.1*fine-.56*pit,-.4,.6)
    height[y*size+x]=grain
    // More deeply etched regions are also rougher, yielding correlated optics.
    const rough=Math.round(255*clamp(.78+.145*pit+.065*haze+.018*fine,.76,.995))
    const k=(y*size+x)*4
    roughness[k]=roughness[k+1]=roughness[k+2]=rough;roughness[k+3]=255
  }
  const h=(x:number,y:number)=>height[mod(y,size)*size+mod(x,size)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(h(x+1,y)-h(x-1,y))*2.45,dy=(h(x,y+1)-h(x,y-1))*2.45
    const len=Math.hypot(dx,dy,1),i=(y*size+x)*4
    normal[i]=Math.round(127.5*(1-dx/len))
    normal[i+1]=Math.round(127.5*(1-dy/len))
    normal[i+2]=Math.round(127.5*(1+1/len))
    normal[i+3]=255
  }
  return {size,height,roughness,normal}
}
function texture(data:Uint8Array,size:number){
  const map=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  map.colorSpace=THREE.NoColorSpace
  map.wrapS=map.wrapT=THREE.RepeatWrapping
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

const frostedGlass={
  kind:'material',
  id:'frosted-glass',
  title:'Frosted glass',
  create(ctx){
    const maps=buildFrostMaps(ctx.seed,ctx.mobile)
    // The host supplies a studio environment; the matte dielectric face keeps
    // an opaque milk-white base for readable dark text despite a transparent
    // canvas. Desktop allows more transmission; no second mobile refraction.
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#e4f1f0',
      metalness:0,
      roughness:.92,
      roughnessMap:texture(maps.roughness,maps.size),
      normalMap:texture(maps.normal,maps.size),
      normalScale:new THREE.Vector2(.34,.34),
      anisotropy:0,
      ior:1.46,
      transmission:ctx.mobile?.19:.40,
      thickness:.18,
      attenuationColor:'#c0e4de',
      attenuationDistance:2.1,
      specularIntensity:1,
      clearcoat:0,
      envMapIntensity:.82
    })
    // The edge is physically the same colorless dielectric, but cut/polished,
    // so its smooth Fresnel glints distinguish it from the satin etched faces.
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#c6e5de',metalness:0,roughness:.09,ior:1.46,
      thickness:.22,transmission:ctx.mobile?0:.40,
      attenuationColor:'#b7dfd5',attenuationDistance:1.4,
      envMapIntensity:1.05,clearcoat:.18,clearcoatRoughness:.085
    })
    // Scene lifecycle owns every reachable material and map; no background
    // image, extra texture allocation, or disposal callback.
    return {surface,edge,ink:'#202f34',accent:'#315e63',background:'#e6f2f0'}
  }
} satisfies MaterialAsset
export default frostedGlass
