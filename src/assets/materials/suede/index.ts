import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(v:number)=>v*v*(3-2*v)
function hash(x:number,y:number,s:number){
  let n=Math.imul(x+43,0x9e3779b1)^Math.imul(y+127,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(x:number,y:number,s:number){
  const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
  return lerp(lerp(hash(a,b,s),hash(a+1,b,s),u),lerp(hash(a,b+1,s),hash(a+1,b+1,s),u),v)
}
function rgba(a:Uint8Array,p:number,r:number,g=r,b=r){
  a[p]=Math.round(clamp(r/255)*255);a[p+1]=Math.round(clamp(g/255)*255);a[p+2]=Math.round(clamp(b/255)*255);a[p+3]=255
}
type SuedeField={size:number;color:Uint8Array;normal:Uint8Array;roughness:Uint8Array;height:Float32Array;nap:Float32Array;compression:Float32Array}

/** Nubuck-like short, irregular brushed fibers, not pressed full-grain pebbles.
 * Local orientation drives the microstrand structure and nap pigment; curved,
 * feathered compressed patches reduce loft and sheen. Fuzzy cut edge has a
 * distinct cross-fiber field, not the same face map. */
export function suedeMaps(seed:number,mobile:boolean,cutEdge=false):SuedeField{
  const size=cutEdge?(mobile?64:128):(mobile?128:256)
  const n=size*size
  const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4)
  const height=new Float32Array(n),nap=new Float32Array(n),compression=new Float32Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,k=y*size+x,p=k*4
    const dye=noise(u*4.4,v*4.1,seed^0x735)*.76+noise(u*11,v*8.7,seed^0x3a)*.24
    const micro=noise(u*109,v*115,seed^0x6c)
    if(cutEdge){
      const torn=noise(u*61,v*17,seed^0x39),packed=noise(u*14,v*29,seed^0x21)
      const flecks=noise(u*117,v*37,seed^0x114)
      const tone=158+(dye-.5)*27+(packed-.5)*15+(torn-.5)*18+(flecks-.5)*14
      rgba(color,p,tone,tone*.795,tone*.66)
      rgba(roughness,p,237+(flecks-.5)*18)
      height[k]=.027*torn+.014*flecks+.012*packed
      continue
    }
    // Meandering, irregular changes of the direction of the raised nap
    // create a low-frequency luster pattern like fingertips brushing suede.
    const turn=noise(u*6.5,v*6.3,seed^0x8a)
    const angle=(turn-.5)*3.4+(noise(u*15,v*13,seed^0x7c)-.5)*.72
    const warpX=u+.016*(noise(u*10,v*8,seed^0x51)-.5)
    const warpY=v+.017*(noise(u*8,v*11,seed^0x4c)-.5)
    const cos=Math.cos(angle),sin=Math.sin(angle)
    const across=(warpX*cos-warpY*sin),along=(warpX*sin+warpY*cos)
    const strands=noise(across*104,along*32,seed^0x14)
    const tips=noise(across*152,along*81,seed^0x19)
    const density=noise(u*29,v*25,seed^0x715)
    // Feathered, infrequent shallow strokes: flatten fibers, do not draw seams.
    const strokeField=noise(u*5.1+.7*(noise(u*5,v*13,seed^0x15)-.5),v*17.2,seed^0x23)
    const feather=smooth(clamp(1-Math.abs(strokeField-.51)/.11))
    const compressed=feather*smooth(clamp((noise(u*7,v*6,seed^0x32)-.44)*2.7))*.82
    const raised=clamp(.18+.44*strands+.16*tips+.22*density)*(1-.64*compressed)
    const brush=(Math.cos(angle-.39)-.64)*.76+(turn-.5)*.44
    // Sandy mushroom-taupe, restrained tonal contrast, no shiny pigment film.
    const tone=188+(dye-.5)*29+brush*19+(strands-.5)*12+(tips-.5)*11+(micro-.5)*7-compressed*13
    rgba(color,p,tone,tone*.827,tone*.712)
    rgba(roughness,p,225+raised*23-compressed*37+(tips-.5)*8)
    height[k]=.065*raised+.012*micro+.008*density-.018*compressed
    nap[k]=raised;compression[k]=compressed
  }
  const h=(x:number,y:number)=>height[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  const scale=(size/128)*2.2
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const nx=(h(x-1,y)-h(x+1,y))*scale,ny=(h(x,y-1)-h(x,y+1))*scale,l=Math.hypot(nx,ny,1)
    rgba(normal,(y*size+x)*4,127.5*(1+nx/l),127.5*(1+ny/l),127.5*(1+1/l))
  }
  return {size,color,normal,roughness,height,nap,compression}
}
function texture(bytes:Uint8Array,size:number,color:boolean){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const suede={
  kind:'material',id:'suede',title:'Suede',
  create(ctx){
    const f=suedeMaps(ctx.seed,ctx.mobile),e=suedeMaps(ctx.seed,ctx.mobile,true)
    const surface=new THREE.MeshPhysicalMaterial({map:texture(f.color,f.size,true),roughnessMap:texture(f.roughness,f.size,false),
      normalMap:texture(f.normal,f.size,false),roughness:1,normalScale:new THREE.Vector2(.95,.95),metalness:0,ior:1.43,
      clearcoat:0,specularIntensity:.24,envMapIntensity:.36,sheen:.57,sheenColor:'#c6a78b',sheenRoughness:.87})
    const edge=new THREE.MeshPhysicalMaterial({map:texture(e.color,e.size,true),roughnessMap:texture(e.roughness,e.size,false),
      normalMap:texture(e.normal,e.size,false),roughness:1,normalScale:new THREE.Vector2(.7,.7),metalness:0,ior:1.43,
      clearcoat:0,specularIntensity:.15,envMapIntensity:.22,sheen:.32,sheenColor:'#b29174',sheenRoughness:.95})
    return {surface,edge,ink:'#2d221b',accent:'#4a3528',background:'#bca185'}
  }
} satisfies MaterialAsset
export default suede
