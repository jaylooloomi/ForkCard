import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const blend=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(x:number)=>x*x*(3-2*x)
const gauss=(x:number)=>Math.exp(-x*x)
function hash(x:number,y:number,s:number){
  let t=Math.imul(x+23,0x9e3779b1)^Math.imul(y+93,0x85ebca6b)^s
  t=Math.imul(t^(t>>>16),0x21f0aaad);t=Math.imul(t^(t>>>15),0x735a2d97)
  return ((t^(t>>>15))>>>0)/4294967296
}
function noise(u:number,v:number,nx:number,ny:number,s:number){
  const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
  return blend(blend(hash(i,j,s),hash(i+1,j,s),a),blend(hash(i,j+1,s),hash(i+1,j+1,s),a),b)
}
function set(buf:Uint8Array,k:number,r:number,g=r,b=r){
  buf[k]=Math.round(255*clamp(r/255));buf[k+1]=Math.round(255*clamp(g/255));buf[k+2]=Math.round(255*clamp(b/255));buf[k+3]=255
}
type OakField={size:number;color:Uint8Array;roughness:Uint8Array;normal:Uint8Array;rings:Float32Array;pores:Float32Array;rays:Float32Array}

/** Quarter-sawn pale white oak: ring-porous earlywood with narrow vessel
 * grooves and broad medullary ray flecks moving across the straight grain.
 * Cut-edge maps instead show gently curved crosswise rings and rounded vessels. */
export function oakMaps(seed:number,mobile:boolean,cut=false):OakField{
  const size=cut?(mobile?64:128):(mobile?128:256),n=size*size
  const color=new Uint8Array(n*4),roughness=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const rings=new Float32Array(n),pores=new Float32Array(n),rays=new Float32Array(n),relief=new Float32Array(n)
  // Each highlight is an independently seeded, irregular flattened lens,
  // not a painted stripe repeating across the board.
  const flecks=Array.from({length:42},(_,i)=>({
    u:.035+.93*hash(i,4,seed),v:.03+.94*hash(i,8,seed),
    w:.014+.053*hash(i,11,seed),h:.003+.010*hash(i,12,seed),
    slant:(hash(i,19,seed)-.5)*.36
  }))
  const count=cut?18:21,offset=hash(1,3,seed)*count
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,k=y*size+x,i=k*4
    const drift=.017*Math.sin(v*7+offset)+.037*(noise(u,v,4,3,seed^0xf5)-.5)
      +.009*(noise(u,v,18,6,seed^0x3c)-.5)
    // Slight curl and heterogeneous width, but unlike cathedral walnut the
    // grain follows mostly straight quarter-cut paths.
    const ord=cut?Math.hypot(u-.48,(v+1.62)*.52)*count:u*count+drift*count
    const phase=ord+offset+.48*(noise(u,v,5,2,seed^0xb1)-.5)
    const early=gauss(Math.sin(Math.PI*(phase+.10))/.30)
    const late=gauss(Math.sin(Math.PI*(phase+.60))/.31)
    const fibre=noise(u+drift,v,cut?76:104,cut?78:9,seed^0x88)
    const vessel=noise(u+drift,v,cut?size*.76:size*.92,cut?size*.76:size*.30,seed^0x73)
    const pore=clamp((vessel-.57)/.37)*(.08+.92*early)
    let ray=0
    if(!cut){
      for(const f of flecks){
        const dx=u-f.u,dy=v-f.v-dx*f.slant
        if(Math.abs(dx)>f.w*2||Math.abs(dy)>f.h*2)continue
        const oval=gauss(dx/f.w)*gauss(dy/f.h)
        const broken=.55+.45*noise(u,v,44,95,seed^0x57)
        ray=Math.max(ray,oval*broken)
      }
    }
    const broad=noise(u,v,3,3,seed^0x9a),fine=noise(u,v,13,7,seed^0x2b)
    const tone=198+20*(broad-.5)+9*(fine-.5)-late*22-pore*55+(fibre-.5)*10+ray*24-(cut?9:0)
    // Warm pale wood: distinct yellow honey under cream diffuse light.
    set(color,i,tone+15,tone*.84+12,tone*.61+10)
    const r=157+late*18+pore*54-ray*29+(fibre-.5)*12
    set(roughness,i,r)
    rings[k]=early*.65+late*.35;pores[k]=pore;rays[k]=ray
    // Open pores are recessed, medullary rays are dense and smoother.
    relief[k]=late*.027-pore*.105+fibre*.023+ray*.019+broad*.018
  }
  const at=(x:number,y:number)=>relief[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(at(x-1,y)-at(x+1,y))*1.72,dy=(at(x,y-1)-at(x,y+1))*1.72,l=Math.hypot(dx,dy,1)
    set(normal,(y*size+x)*4,127.5*(1+dx/l),127.5*(1+dy/l),127.5*(1+1/l))
  }
  return {size,color,roughness,normal,rings,pores,rays}
}
function tex(bytes:Uint8Array,size:number,srgb:boolean){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.generateMipmaps=true;t.needsUpdate=true
  return t
}
function studio(mobile:boolean){
  const w=mobile?128:256,h=w/2,bytes=new Uint8Array(w*h*4)
  const dist=(a:number,b:number)=>Math.min(Math.abs(a-b),1-Math.abs(a-b))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h,s=gauss(dist(u,.22)/.19)*gauss((v-.24)/.14)
    const rim=gauss(dist(u,.72)/.06)*gauss((v-.43)/.20),f=28+46*Math.sin(Math.PI*v)
    set(bytes,(y*w+x)*4,f+158*s+100*rim,f+154*s+88*rim,f+148*s+70*rim)
  }
  const t=new THREE.DataTexture(bytes,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping
  t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true
  return t
}
const oak={
  kind:'material',id:'oak',title:'Oak',
  create(ctx){
    const f=oakMaps(ctx.seed,ctx.mobile),e=oakMaps(ctx.seed,ctx.mobile,true),envMap=studio(ctx.mobile)
    const map=tex(f.color,f.size,true),roughnessMap=tex(f.roughness,f.size,false),normalMap=tex(f.normal,f.size,false)
    const edgeMap=tex(e.color,e.size,true),edgeRoughnessMap=tex(e.roughness,e.size,false),edgeNormalMap=tex(e.normal,e.size,false)
    const surface=new THREE.MeshPhysicalMaterial({map,roughnessMap,normalMap,envMap,
      metalness:0,ior:1.48,roughness:.9,normalScale:new THREE.Vector2(.75,.75),
      envMapIntensity:.40,clearcoat:.095,clearcoatRoughness:.61})
    const edge=new THREE.MeshPhysicalMaterial({map:edgeMap,roughnessMap:edgeRoughnessMap,normalMap:edgeNormalMap,envMap,
      metalness:0,ior:1.48,roughness:1,normalScale:new THREE.Vector2(.58,.58),
      envMapIntensity:.35,clearcoat:.035,clearcoatRoughness:.76})
    // The shared renderer owns and disposes materials/maps.
    return {surface,edge,ink:'#302315',accent:'#634721',background:'#e5c98e'}
  }
} satisfies MaterialAsset
export default oak

