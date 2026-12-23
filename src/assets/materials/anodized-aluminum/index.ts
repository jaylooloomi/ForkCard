import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/** Dyed, bead-blasted aluminium with a thin sealed oxide layer.
 * Tiny blast pits sit over soft directional machining tracks; the finish
 * is slate blue, neither a bare silver brush nor a polished mirror.
 */
const clamp = (n:number, a=0, b=1) => Math.max(a, Math.min(b, n))
const wrap = (n:number, period:number) => (n % period + period) % period
const mix = (a:number,b:number,t:number) => a+(b-a)*t
function hash(x:number,y:number,seed:number) {
  let h = Math.imul(x+81,0x1b873593) ^ Math.imul(y+53,0x85ebca6b) ^ seed
  h = Math.imul(h ^ (h>>>16),0x7feb352d)
  h = Math.imul(h ^ (h>>>15),0x846ca68b)
  return ((h ^ (h>>>16))>>>0) / 4294967296
}
function field(u:number,v:number,nx:number,ny:number,seed:number) {
  const x=u*nx, y=v*ny, ix=Math.floor(x), iy=Math.floor(y)
  const smooth=(a:number)=>a*a*(3-2*a)
  const fx=smooth(x-ix), fy=smooth(y-iy)
  const sample=(x:number,y:number)=>hash(wrap(x,nx),wrap(y,ny),seed)
  return mix(mix(sample(ix,iy),sample(ix+1,iy),fx),mix(sample(ix,iy+1),sample(ix+1,iy+1),fx),fy)
}
function pixel(data:Uint8Array,i:number,r:number,g:number,b:number) {
  data[i]=Math.round(clamp(r,0,255))
  data[i+1]=Math.round(clamp(g,0,255))
  data[i+2]=Math.round(clamp(b,0,255))
  data[i+3]=255
}

/** Periodic pores and high-frequency roughness are generated, never loaded.
 * The dyed oxide is subtly darker in pits. Pitting is microscopic,
 * represented in the tangent-space normal rather than chunky displacement.
 */
export function buildAnodizedMaps(seed:number,mobile:boolean) {
  const size=mobile?128:256
  const n=size*size
  const height=new Float32Array(n)
  const color=new Uint8Array(n*4), roughness=new Uint8Array(n*4), normal=new Uint8Array(n*4)
  const seed32=seed|0
  const sample=(x:number,y:number)=>height[wrap(y,size)*size+wrap(x,size)]
  // Nearly isotropic blast texture with a quieter horizontal tool direction.
  const pitch=mobile?39:78
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const u=x/size,v=y/size
    const grit=field(u,v,pitch,pitch,seed32^0x6d61)
    const pits=-Math.pow(grit,4)*.68
    const track=(field(u,v,7,mobile?52:104,seed32^0x773a)-.5)*.18
    const fine=(hash(x,y,seed32^0x2b15)-.5)*.13
    height[y*size+x]=pits+track+fine
  }
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const i=(y*size+x)*4, h=sample(x,y)
    const dye=(field(x/size,y/size,4,5,seed32^0x92ab)-.5)*.085
    // Tint is intentionally cool graphite/steel-blue, matching the original swatch.
    const brightness=(1+dye+h*.13)
    pixel(color,i,91*brightness,109*brightness,132*brightness)
    const r=clamp(.84-h*.12+(hash(x,y,seed32^0x36af)-.5)*.053,.74,.97)*255
    pixel(roughness,i,r,r,r)
    const dx=(sample(x-1,y)-sample(x+1,y))*.36
    const dy=(sample(x,y-1)-sample(x,y+1))*.40
    const len=Math.hypot(dx,dy,1)
    pixel(normal,i,(dx/len*.5+.5)*255,(dy/len*.5+.5)*255,(.5/len+.5)*255)
  }
  return {width:size,height:size,color,roughness,normal}
}
function dataTexture(data:Uint8Array,width:number,height:number,srgb=false) {
  const t=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.RepeatWrapping
  t.generateMipmaps=true
  t.minFilter=THREE.LinearMipmapLinearFilter
  t.magFilter=THREE.LinearFilter
  t.needsUpdate=true
  return t
}

// A broad frosted studio panel and soft silver rim reveal satin reflections.
// The very small environment texture avoids external HDR asset downloads.
function studio() {
  const width=128,height=64,data=new Uint8Array(width*height*4)
  const angle=(u:number,c:number)=>Math.min(Math.abs(u-c),1-Math.abs(u-c))
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const u=(x+.5)/width,v=(y+.5)/height
    const sky=40+56*Math.sin(v*Math.PI)
    const key=155*Math.exp(-Math.pow(angle(u,.21)/.16,4)-Math.pow((v-.29)/.21,4))
    const rim=115*Math.exp(-Math.pow(angle(u,.75)/.085,2)-Math.pow((v-.47)/.19,2))
    const fill=39*Math.exp(-Math.pow(angle(u,.47)/.15,2)-Math.pow((v-.70)/.16,2))
    const l=sky+key+rim+fill
    pixel(data,(y*width+x)*4,l*.96,l,l*1.035)
  }
  const env=new THREE.DataTexture(data,width,height,THREE.RGBAFormat)
  env.mapping=THREE.EquirectangularReflectionMapping
  env.colorSpace=THREE.SRGBColorSpace
  env.minFilter=env.magFilter=THREE.LinearFilter
  env.needsUpdate=true
  return env
}
const anodized={
  kind:'material',
  id:'anodized-aluminum',
  title:'Anodized aluminum',
  create(ctx){
    const maps=buildAnodizedMaps(ctx.seed,ctx.mobile)
    const env=studio()
    // Dyed aluminium is a conductor beneath a sealed dielectric oxide film.
    // MeshPhysicalMaterial approximates the latter with a low soft clearcoat.
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',
      map:dataTexture(maps.color,maps.width,maps.height,true),
      roughnessMap:dataTexture(maps.roughness,maps.width,maps.height),
      normalMap:dataTexture(maps.normal,maps.width,maps.height),
      normalScale:new THREE.Vector2(.46,.46),
      metalness:.84,roughness:.65,anisotropy:.18,
      clearcoat:.26,clearcoatRoughness:.42,ior:1.57,
      envMap:env,envMapIntensity:1.32
    })
    // Chamfer catches a cleaner silver highlight like bright-machined trim.
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#a7b3c0',metalness:.94,roughness:.36,clearcoat:.14,
      envMap:env,envMapIntensity:1.21
    })
    // All textures reachable from material properties; core owns disposal.
    return {surface,edge,ink:'#f7fafc',accent:'#a8e4ff',background:'#34465d'}
  }
} satisfies MaterialAsset
export default anodized
