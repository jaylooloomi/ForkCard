import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(x:number,lo=0,hi=1)=>Math.max(lo,Math.min(x,hi))
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(n:number)=>n*n*(3-2*n)
function hash(x:number,y:number,seed:number){
  let h=Math.imul(x+347,0x9e3779b1)^Math.imul(y+619,0x85ebca77)^Math.imul(seed,0x7feb352d)
  h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35)
  return ((h^(h>>>16))>>>0)/4294967296
}
function noise(x:number,y:number,seed:number){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j)
  return lerp(lerp(hash(i,j,seed),hash(i+1,j,seed),u),lerp(hash(i,j+1,seed),hash(i+1,j+1,seed),u),v)
}
function put(dst:Uint8Array,p:number,r:number,g=r,b=r){
  dst[p]=Math.round(clamp(r,0,255));dst[p+1]=Math.round(clamp(g,0,255));dst[p+2]=Math.round(clamp(b,0,255));dst[p+3]=255
}
/** Five-harness warp satin: a single weft binding advances two yarns per pick. */
export function satinBinding(warp:number,pick:number){return ((warp-pick*2)%5+5)%5===0}
export function silkMaps(seed:number,mobile:boolean,edge=false){
  const size=edge?(mobile?64:128):(mobile?128:256),n=size*size
  const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4),anisotropy=new Uint8Array(n*4)
  const height=new Float32Array(n),fold=new Float32Array(n),binding=new Uint8Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,i=y*size+x,p=i*4
    // Broad curving satin folds are low-frequency changes to tangent slope,
    // not a painted bright/dark stripes texture.
    const bend=(noise(u*2.2,v*4.2,seed^0x328)-.5)*.32
    const f=Math.sin((u*2.25+v*.30+bend)*Math.PI*2+hash(2,4,seed)*.8)
    const f2=Math.sin((u*4.1-v*.18+bend*.7)*Math.PI*2+.7)
    const wave=.56*f+.22*f2
    fold[i]=wave
    const weaveN=32
    const qx=u*weaveN+(noise(u*3,v*3,seed^0x33)-.5)*.20,qy=v*weaveN
    const wx=Math.floor(qx),wy=Math.floor(qy)
    const dx=Math.abs(qx-wx-.5)*2,dy=Math.abs(qy-wy-.5)*2
    const warp=Math.sqrt(Math.max(0,1-dx*dx)),weft=Math.sqrt(Math.max(0,1-dy*dy))
    const over=satinBinding(wx,wy)
    binding[i]=Number(over)
    // Warp floats pass over four picks, giving continuous, smooth filament
    // crowns. Weft crossing is locally raised only at the staggered binding.
    const yarn=over?.65*weft+.27*warp:.88*warp+.08*weft
    const filament=.5+.5*Math.sin((qx*3.25+.03*noise(u*47,v*8,seed^0x71))*Math.PI*2)
    const dye=noise(u*5.0,v*4.7,seed^0x64)
    const stray=hash(x,y,seed^0x93)
    let tone:number,angle:number
    if(!edge){
      tone=225+wave*11+(yarn-.5)*8+(dye-.5)*8+(filament-.5)*2+(stray-.5)*1.5
      height[i]=.023*wave+.0029*yarn+.00085*filament+.001*(stray-.5)
      put(roughness,p,83+(1-yarn)*24+(dye-.5)*10+Number(over)*12)
      // Local yarn orientation gently bends with draped folds. Warp runs +V,
      // while the shorter exposed weft bindings run +U.
      angle=(over?0:Math.PI/2)+.11*wave
    }else{
      const strand=noise(u*58,v*10,seed^0x193),layer=.5+.5*Math.sin(v*9*Math.PI*2)
      tone=213+12*wave+8*strand+5*layer
      height[i]=.009*layer+.004*strand+.001*(stray-.5)
      put(roughness,p,145+strand*28)
      angle=.09*wave
    }
    put(color,p,tone*1.035,tone,tone*.89)
    // Packed anisotropy tangent vector (RG) and strength in blue.
    put(anisotropy,p,127.5*(1+Math.cos(angle)),127.5*(1+Math.sin(angle)),edge?127:over?132:239)
  }
  const h=(x:number,y:number)=>height[clamp(y,0,size-1)*size+clamp(x,0,size-1)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const s=size/128*9,nx=(h(x-1,y)-h(x+1,y))*s,ny=(h(x,y-1)-h(x,y+1))*s
    const l=Math.hypot(nx,ny,1)
    put(normal,(y*size+x)*4,127.5*(1+nx/l),127.5*(1+ny/l),127.5*(1+1/l))
  }
  return {size,color,normal,roughness,anisotropy,height,fold,binding}
}
function texture(bytes:Uint8Array,size:number,color=false){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true
  return t
}
const silk={
  kind:'material',id:'silk',title:'Silk',
  create(ctx){
    const f=silkMaps(ctx.seed,ctx.mobile),e=silkMaps(ctx.seed,ctx.mobile,true)
    const surface=new THREE.MeshPhysicalMaterial({
      map:texture(f.color,f.size,true),normalMap:texture(f.normal,f.size),roughnessMap:texture(f.roughness,f.size),anisotropyMap:texture(f.anisotropy,f.size),
      roughness:.77,normalScale:new THREE.Vector2(.78,.78),metalness:0,ior:1.54,clearcoat:0,
      specularIntensity:.36,envMapIntensity:.67,anisotropy:.66,sheen:.58,sheenColor:'#fff3da',sheenRoughness:.36
    })
    const edge=new THREE.MeshPhysicalMaterial({
      map:texture(e.color,e.size,true),normalMap:texture(e.normal,e.size),roughnessMap:texture(e.roughness,e.size),anisotropyMap:texture(e.anisotropy,e.size),
      roughness:.89,normalScale:new THREE.Vector2(.46,.46),metalness:0,ior:1.54,clearcoat:0,
      specularIntensity:.24,envMapIntensity:.36,anisotropy:.32,sheen:.32,sheenColor:'#e7cfab',sheenRoughness:.65
    })
    return {surface,edge,ink:'#392d23',accent:'#674c32',background:'#e8d9b8'}
  }
} satisfies MaterialAsset
export default silk
