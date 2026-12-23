import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Microscopic, irregular molded polyurethane coating over a dense black paper core.
// No woven filaments: isotropic microbeading scatters light rather than producing gloss.
const clamp = (x:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x))
const wrap=(x:number,n:number)=>((x%n)+n)%n
const smooth=(x:number)=>x*x*(3-2*x)
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
function hash(x:number,y:number,s:number){
  let h=Math.imul(x+1189,0x9e3779b1)^Math.imul(y+257,0x85ebca6b)^s
  h^=h>>>16; h=Math.imul(h,0x7feb352d); h^=h>>>15; h=Math.imul(h,0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function noise(u:number,v:number,nx:number,ny:number,s:number){
  const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),t=smooth(x-ix),q=smooth(y-iy)
  const f=(a:number,b:number)=>hash(wrap(a,nx),wrap(b,ny),s)
  return mix(mix(f(ix,iy),f(ix+1,iy),t),mix(f(ix,iy+1),f(ix+1,iy+1),t),q)
}
function coat(u:number,v:number,s:number,n:number){
  // Irregular spherical pores in the cured film. Nearest/second-nearest difference
  // gives depressed seams between soft domed beads without a regular tile lattice.
  const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y)
  let a=1e3,b=1e3
  for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
    const cx=ix+ox,cy=iy+oy,j=wrap(cx,n),k=wrap(cy,n)
    const px=cx+.14+.72*hash(j,k,s^123),py=cy+.14+.72*hash(j,k,s^213)
    const d=(x-px)**2+(y-py)**2
    if(d<a){b=a;a=d}else if(d<b)b=d
  }
  const seam=smooth(clamp((b-a)*2.2))
  const dome=Math.exp(-a*3.7)
  const pebbled=clamp(.58*seam+.42*dome)
  const broad=noise(u,v,7,7,s^44),micro=noise(u,v,n*2,n*2,s^452)
  const h=.47*pebbled+.04*(broad-.5)+.065*(micro-.5)
  // Muted charcoal with slight imperfect cure-dependent pigment density.
  const shade=28+12*pebbled+5*(broad-.5)+3*(micro-.5)
  const rough=.96-.065*pebbled+.015*(broad-.5)
  return {h,shade,rough,bead:pebbled}
}
/** Independent edge with fine compressed paper ply striations beneath dark laminate. */
function core(u:number,v:number,s:number){
  const warp=noise(u,v,9,13,s^97)
  const layer=(v+(.004*(warp-.5)))*11
  const striation=(.5+.5*Math.cos(2*Math.PI*layer))**7
  const fiber=noise(u,v,32,9,s^81)
  const skin=smooth(clamp(Math.min(v,1-v)*18))
  const shade=24+skin*(8+9*striation+6*(fiber-.5))
  const h=.08*striation+.05*(fiber-.5)
  return {h,shade,rough:.92+.02*striation,bead:striation}
}
function put(a:Uint8Array,i:number,r:number,g=r,b=r){
  a[i]=Math.round(clamp(r,0,255));a[i+1]=Math.round(clamp(g,0,255));a[i+2]=Math.round(clamp(b,0,255));a[i+3]=255
}
/** Deterministic native maps; each map uses bounded RGBA buffers and no canvas dependency. */
export function softTouchMaps(seed:number,mobile:boolean,edge=false){
  const size=edge?(mobile?64:128):(mobile?128:256)
  const n=mobile?41:83
  const count=size*size,color=new Uint8Array(count*4),roughness=new Uint8Array(count*4),normal=new Uint8Array(count*4)
  const heights=new Float32Array(count),beads=new Float32Array(count)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,k=y*size+x,f=edge?core(u,v,seed|0):coat(u,v,seed|0,n)
    heights[k]=f.h;beads[k]=f.bead
    put(color,k*4,f.shade-.8,f.shade,f.shade+1.3)
    put(roughness,k*4,f.rough*255)
  }
  const get=(x:number,y:number)=>heights[wrap(y,size)*size+wrap(x,size)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(get(x-1,y)-get(x+1,y))*.36,dy=(get(x,y-1)-get(x,y+1))*.36
    const l=Math.hypot(dx,dy,1)
    put(normal,(y*size+x)*4,255*(.5+.5*dx/l),255*(.5+.5*dy/l),255*(.5+.5/l))
  }
  return {size,color,roughness,normal,heights,beads}
}
function texture(bytes:Uint8Array,size:number,isColor=false){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=isColor?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.anisotropy=2;t.needsUpdate=true
  return t
}
function make(seed:number,mobile:boolean,edge=false){
  const p=softTouchMaps(seed,mobile,edge)
  return new THREE.MeshPhysicalMaterial({
    color:'#ffffff',map:texture(p.color,p.size,true),roughnessMap:texture(p.roughness,p.size),
    normalMap:texture(p.normal,p.size),normalScale:new THREE.Vector2(edge?.28:.26,edge?.28:.26),
    roughness:1,metalness:0,transmission:0,ior:1.47,clearcoat:0,specularIntensity:edge?.19:.14,
    sheen:edge?.03:.17,sheenColor:new THREE.Color('#6e7176'),sheenRoughness:.96
  })
}
const softTouchBlack={
  kind:'material',id:'soft-touch-black',title:'Soft-touch black',
  create(ctx){
    const surface=make(ctx.seed,ctx.mobile),edge=make(ctx.seed,ctx.mobile,true)
    return {surface,edge,ink:'#f1f1eb',accent:'#d8c6a9',background:'#202124'}
  }
} satisfies MaterialAsset
export default softTouchBlack

