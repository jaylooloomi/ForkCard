import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(n:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(v:number)=>v*v*(3-2*v)
function hash(x:number,y:number,seed:number){
  let h=Math.imul(x+839,0x9e3779b1)^Math.imul(y+719,0x85ebca77)^seed
  h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function noise(x:number,y:number,s:number){
  const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
  return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b)
}
function px(dst:Uint8Array,p:number,r:number,g=r,b=r){
  dst[p]=Math.round(clamp(r,0,255));dst[p+1]=Math.round(clamp(g,0,255));dst[p+2]=Math.round(clamp(b,0,255));dst[p+3]=255
}
export function velvetMaps(seed:number,mobile:boolean,edge=false){
  const size=edge?(mobile?64:128):(mobile?128:256),n=size*size
  const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4)
  const height=new Float32Array(n),brush=new Float32Array(n),pile=new Float32Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,p=i*4,u=(x+.5)/size,v=(y+.5)/size
    const dye=noise(u*3.4,v*4.1,seed^0x3341)
    // Pile direction bends gently across brushed swathes and recovers between them.
    const foldWarp=(noise(u*3.4,v*5.1,seed^0x61f)-.5)*.46
    const swath=Math.sin((u*2.9+v*.7+foldWarp)*Math.PI*2+.65*seed)
    const direction=(noise(u*9.3,v*6.1,seed^0x8aa)-.5)*.55+swath*.8
    const wave=clamp(.5+.43*Math.sin(direction*1.45)+.12*(dye-.5))
    const lean=Math.sin(direction),up=Math.cos(direction)
    const across=up*u-lean*v,along=lean*u+up*v
    // Dense upright bundles bunched into a high-frequency short pile.
    // A random microtip lattice supplies velvet's tiny uninterrupted soft nap,
    // unlike a visible textile warp/weft or the shallow wrinkles of suede.
    const bundles=noise(across*152,along*112,seed^0x39)
    const tips=hash(x,y,seed^0x192)
    const loft=clamp(.28+.43*bundles+.29*tips)
    brush[i]=wave;pile[i]=loft
    let r:number,g:number,b:number
    if(!edge){
      const tone=57+wave*30+(dye-.5)*12+(bundles-.5)*8+(tips-.5)*4
      r=tone;g=tone*.29+3;b=tone*.45+5
      height[i]=.006*loft+.0026*bundles+.0012*tips+.0028*wave
      px(roughness,p,208+loft*23-wave*18)
    } else {
      // Fine packed tufts crossing the fuzzy velvet cut edge, no woven grid.
      const fringe=noise(u*118,v*26,seed^0x991),compression=noise(u*19,v*73,seed^0x17)
      const tone=48+fringe*26+compression*10+(dye-.5)*10
      r=tone;g=tone*.33+2;b=tone*.48+5
      height[i]=.012*fringe+.005*compression+.002*tips
      px(roughness,p,232+fringe*16)
    }
    px(color,p,r,g,b)
  }
  const h=(x:number,y:number)=>height[clamp(y,0,size-1)*size+clamp(x,0,size-1)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const factor=size/128*5.0,nx=(h(x-1,y)-h(x+1,y))*factor,ny=(h(x,y-1)-h(x,y+1))*factor
    const l=Math.hypot(nx,ny,1)
    px(normal,(y*size+x)*4,127.5*(1+nx/l),127.5*(1+ny/l),127.5*(1+1/l))
  }
  return {size,color,normal,roughness,height,brush,pile}
}
function texture(bytes:Uint8Array,size:number,color:boolean){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const velvet={
  kind:'material',id:'velvet',title:'Velvet',
  create(ctx){
    const f=velvetMaps(ctx.seed,ctx.mobile),e=velvetMaps(ctx.seed,ctx.mobile,true)
    const surface=new THREE.MeshPhysicalMaterial({
      map:texture(f.color,f.size,true),normalMap:texture(f.normal,f.size,false),roughnessMap:texture(f.roughness,f.size,false),
      roughness:.96,normalScale:new THREE.Vector2(.85,.85),metalness:0,ior:1.53,clearcoat:0,
      specularIntensity:.19,envMapIntensity:.4,sheen:.92,sheenColor:'#bb7692',sheenRoughness:.54
    })
    const edge=new THREE.MeshPhysicalMaterial({
      map:texture(e.color,e.size,true),normalMap:texture(e.normal,e.size,false),roughnessMap:texture(e.roughness,e.size,false),
      roughness:.97,normalScale:new THREE.Vector2(.68,.68),metalness:0,ior:1.53,clearcoat:0,
      specularIntensity:.13,envMapIntensity:.28,sheen:.72,sheenColor:'#935771',sheenRoughness:.83
    })
    return {surface,edge,ink:'#fff3e0',accent:'#ecd5a7',background:'#4c1a29'}
  }
} satisfies MaterialAsset
export default velvet
