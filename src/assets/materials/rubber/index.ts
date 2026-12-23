import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp = (v:number, lo=0, hi=1) => Math.max(lo,Math.min(hi,v))
const wrap = (v:number,n:number) => ((v%n)+n)%n
const fract = (v:number) => v-Math.floor(v)
const smooth = (t:number) => { const x=clamp(t); return x*x*(3-2*x) }
function hash(x:number,y:number,s:number){
  let h=Math.imul(x+319,0x9e3779b1)^Math.imul(y+478,0x85ebca6b)^s
  h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function noise(u:number,v:number,s:number,n:number){
  const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y),a=smooth(fract(x)),b=smooth(fract(y))
  const f=(x:number,y:number)=>hash(wrap(x,n),wrap(y,n),s)
  return (f(ix,iy)*(1-a)+f(ix+1,iy)*a)*(1-b)+(f(ix,iy+1)*(1-a)+f(ix+1,iy+1)*a)*b
}
// Molded low-relief diamond grip; channels travel both diagonal directions.
// Distances to the crossed grooves are periodic, giving an authentic repeating mold.
export function rubberField(u:number,v:number,s:number,edge=false){
  const fine=noise(u,v,s^733,55),broad=noise(u,v,s^39,7)
  if(edge){
    // Smooth compressed (not a laminated paper core) rounded rubber edge.
    const rise=smooth(Math.min(v,1-v)*6)
    const milling=.5+.5*Math.cos(v*2*Math.PI*6+.06*Math.sin(u*2*Math.PI*3))
    const h=.13*rise+.016*milling+.016*(fine-.5)
    return {h,relief:rise,shade:27+12*rise+3*milling+4*(broad-.5),rough:.88-.035*rise+.01*(fine-.5)}
  }
  const n=8,x=u*n,y=v*n
  // slight chip-to-chip subtle mold variance without disrupting the visible pattern.
  const a=x+y+.016*(broad-.5),b=x-y+.016*(broad-.5)
  const fa=fract(a),fb=fract(b)
  const d=Math.min(fa,1-fa,fb,1-fb)
  const grip=smooth((d-.045)/.135)
  const center=1-.10*(Math.abs(fa-.5)+Math.abs(fb-.5))
  const beadVariation=hash(wrap(Math.floor(a),n),wrap(Math.floor(b),n),s^673)
  // Shallow rounded shoulders plus top microtexture, with matte valley channels.
  const h=.44*grip*center+.022*(fine-.5)+.013*(broad-.5)
  return {h,relief:grip,shade:29+15*grip+2*grip*(beadVariation-.5)+4*(fine-.5)+4*(broad-.5),
    rough:.94-.105*grip+.022*(fine-.5)}
}
function pixel(out:Uint8Array,i:number,r:number,g=r,b=r){
  out[i]=Math.round(clamp(r,0,255));out[i+1]=Math.round(clamp(g,0,255));out[i+2]=Math.round(clamp(b,0,255));out[i+3]=255
}
export function rubberMaps(seed:number,mobile:boolean,edge=false){
  const size=edge?(mobile?64:128):(mobile?128:256)
  const count=size*size,c=new Uint8Array(count*4),r=new Uint8Array(count*4),n=new Uint8Array(count*4)
  const heights=new Float32Array(count),reliefs=new Float32Array(count)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x,f=rubberField(x/size,y/size,seed|0,edge)
    heights[k]=f.h;reliefs[k]=f.relief
    pixel(c,k*4,f.shade-1.3,f.shade,f.shade+1.4)
    pixel(r,k*4,f.rough*255)
  }
  const get=(x:number,y:number)=>heights[wrap(y,size)*size+wrap(x,size)]
  // Fixed pixel-space derivative scale adapted to texture resolution.
  const strength=size/(edge?112:95)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(get(x-1,y)-get(x+1,y))*strength,dy=(get(x,y-1)-get(x,y+1))*strength
    const l=Math.hypot(dx,dy,1)
    pixel(n,(y*size+x)*4,255*(.5+.5*dx/l),255*(.5+.5*dy/l),255*(.5+.5/l))
  }
  return {size,color:c,roughness:r,normal:n,heights,reliefs}
}
function texture(bytes:Uint8Array,size:number,srgb=false){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.anisotropy=2;t.needsUpdate=true
  return t
}
function material(seed:number,mobile:boolean,edge=false){
  const p=rubberMaps(seed,mobile,edge)
  return new THREE.MeshPhysicalMaterial({
    color:'#ffffff',map:texture(p.color,p.size,true),roughnessMap:texture(p.roughness,p.size),normalMap:texture(p.normal,p.size),
    normalScale:new THREE.Vector2(edge?.36:.52,edge?.36:.52),
    roughness:1,metalness:0,transmission:0,ior:1.48,clearcoat:0,specularIntensity:edge?.22:.27,
    sheen:edge?.045:.075,sheenColor:new THREE.Color('#788087'),sheenRoughness:.92
  })
}
const rubber={
  kind:'material',id:'rubber',title:'Rubber',
  create(ctx) {
    return {surface:material(ctx.seed,ctx.mobile),edge:material(ctx.seed,ctx.mobile,true),
      ink:'#f2f2ee',accent:'#e1cb9a',background:'#27282b'}
  }
} satisfies MaterialAsset
export default rubber
