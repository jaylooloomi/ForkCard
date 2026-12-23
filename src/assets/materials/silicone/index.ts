import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Original platinum-cured silicone: a smooth milky lavender elastomer with
// low, diffuse specular sheen, a nearly imperceptible moulded micrograin and
// volume absorption. Unlike etched glass, the face has no visible pits;
// unlike rubber, there is no patterned grip texture.
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(v:number)=>v*v*(3-2*v)
function hash(x:number,y:number,s:number){
  let h=Math.imul(x+53,0x9e3779b1)^Math.imul(y+127,0x85ebca6b)^s
  h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function noise(u:number,v:number,c:number,seed:number){
  const x=u*c,y=v*c,ix=Math.floor(x),iy=Math.floor(y),tx=smooth(x-ix),ty=smooth(y-iy)
  return lerp(lerp(hash(ix,iy,seed),hash(ix+1,iy,seed),tx),
    lerp(hash(ix,iy+1,seed),hash(ix+1,iy+1,seed),tx),ty)
}
function put(a:Uint8Array,p:number,r:number,g=r,b=r){
  a[p]=Math.round(255*clamp(r/255));a[p+1]=Math.round(255*clamp(g/255))
  a[p+2]=Math.round(255*clamp(b/255));a[p+3]=255
}

/** Very fine microrelief plus gently pooled pastel pigment; no visible grain
 * or repeating random dots. A correlated roughness map gives softly diffuse
 * optical variation, while finite differences encode a unit tangent normal.
 */
export function siliconeMaps(seed:number,mobile:boolean){
  const size=mobile?128:256,n=size*size
  const body=new Uint8Array(n*4),rough=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const height=new Float32Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,p=i*4,u=(x+.5)/size,v=(y+.5)/size
    const bloom=.72*noise(u,v,3,seed^0x5c31)+.28*noise(u,v,11,seed^0x19d2)
    const grain=noise(u,v,mobile?46:90,seed^0x971b)-.5
    const soft=5*(bloom-.5)+.7*grain
    // Slightly varied, integrated pigment: never metallic flakes or painted streaks.
    put(body,p,230+soft,216+soft*.91,241+soft*.8)
    put(rough,p,185+14*(bloom-.5)+8*grain)
    height[i]=.008*(bloom-.5)+.019*grain
  }
  const h=(x:number,y:number)=>height[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=2.7*(h(x-1,y)-h(x+1,y)),dy=2.7*(h(x,y-1)-h(x,y+1)),l=Math.hypot(dx,dy,1)
    put(normal,(y*size+x)*4,127.5*(1+dx/l),127.5*(1+dy/l),127.5*(1+1/l))
  }
  return {size,body,rough,normal,height}
}
function texture(data:Uint8Array,size:number,color=false){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.name=color?'Silicone integrated pastel pigment':'Silicone linear microstructure'
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const silicone={
  kind:'material',id:'silicone',title:'Silicone',
  create(ctx){
    const m=siliconeMaps(ctx.seed,ctx.mobile)
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:texture(m.body,m.size,true),
      roughnessMap:texture(m.rough,m.size),normalMap:texture(m.normal,m.size),
      normalScale:new THREE.Vector2(.31,.31),roughness:.86,metalness:0,
      // Typical silicone refractive index around 1.41, with soft
      // volume absorption and a milkiness approximation rather than SSS.
      ior:1.41,transmission:ctx.mobile?.10:.22,thickness:.18,
      attenuationColor:'#c8addf',attenuationDistance:.82,
      specularIntensity:.53,envMapIntensity:.74,clearcoat:0
    })
    // The cut edge uses the same dielectric, but its rounded, smoother
    // compression face admits a little more tinted light on desktop.
    // No second refractive material pass on mobile.
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#d2bbe9',metalness:0,ior:1.41,roughness:.42,specularIntensity:.56,
      envMapIntensity:.78,transmission:ctx.mobile?0:.32,thickness:.14,
      attenuationColor:'#b99bd6',attenuationDistance:.63,clearcoat:0
    })
    return {surface,edge,ink:'#30243b',accent:'#604577',background:'#e6d8f1'}
  }
} satisfies MaterialAsset
export default silicone
