import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// A fired celadon glaze over warm clay. Warped, irregular cellular crazing
// is a shallow fracture of the vitreous layer, not a grid printed on it.
const clamp=(s:number)=>Math.max(0,Math.min(1,s))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(t:number)=>t*t*(3-2*t)
function hash(x:number,y:number,s:number){
  let h=Math.imul(x+23,0x9e3779b1)^Math.imul(y+941,0x85ebca6b)^s
  h=Math.imul(h^(h>>>16),0x21f0aaad);h=Math.imul(h^(h>>>15),0x735a2d97)
  return ((h^(h>>>15))>>>0)/4294967296
}
function noise(u:number,v:number,n:number,s:number){
  const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y)
  const a=smooth(x-i),b=smooth(y-j)
  return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b)
}
const byte=(v:number)=>Math.round(255*clamp(v/255))
function pixel(data:Uint8Array,i:number,r:number,g=r,b=r){
  data[i]=byte(r);data[i+1]=byte(g);data[i+2]=byte(b);data[i+3]=255
}

export function ceramicMaps(seed:number,mobile:boolean,bisque=false){
  const n=bisque?(mobile?64:128):(mobile?128:256),length=n*n
  const body=new Uint8Array(length*4),rough=new Uint8Array(length*4),normal=new Uint8Array(length*4)
  const height=new Float32Array(length),cracks=new Float32Array(length),pool=new Float32Array(length)
  const sites=12
  // Each cell is created from a physically inspired irregularly distributed
  // nucleation point. Warping the distance field avoids mechanical straight lines.
  const offsets=new Map<string,[number,number]>()
  function point(i:number,j:number):[number,number]{
    const key=i+','+j
    let p=offsets.get(key)
    if(!p){p=[i+.18+.64*hash(i,j,seed^0x94d),j+.18+.64*hash(i,j,seed^0x877)];offsets.set(key,p)}
    return p
  }
  function crackAt(u:number,v:number){
    const xx=u*sites+(noise(u,v,8,seed^0x15b)-.5)*.49
    const yy=v*sites+(noise(u,v,8,seed^0x93b)-.5)*.49
    const ix=Math.floor(xx),iy=Math.floor(yy)
    let nearest=1e9,second=1e9
    for(let j=iy-2;j<=iy+2;j++)for(let i=ix-2;i<=ix+2;i++){
      const p=point(i,j),d=(xx-p[0])**2+(yy-p[1])**2
      if(d<nearest){second=nearest;nearest=d}else if(d<second)second=d
    }
    const gap=Math.sqrt(second)-Math.sqrt(nearest)
    // Width is expressed in cell units; mobile samples a slightly wider optical
    // footprint to avoid disappearing micro-cracks at native 128px.
    const width=mobile?.062:.044
    const crest=1-smooth(clamp(gap/width))
    return crest*(.73+.27*noise(u,v,18,seed^0x202))
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)/n,v=(y+.5)/n,k=y*n+x,p=k*4
    const grain=noise(u,v,67,seed^0x351)-.5
    if(bisque){
      const mottling=.7*noise(u,v,9,seed^0x72)+.3*noise(u,v,31,seed^0x51)
      const pore=Math.pow(clamp((hash(x,y,seed^0x291)-.84)/.16),3)
      pixel(body,p,211+12*mottling-11*pore,180+13*mottling-10*pore,143+13*mottling-8*pore)
      pixel(rough,p,180+23*mottling+32*pore)
      height[k]=.018*grain+.019*mottling-.019*pore
      continue
    }
    const broad=noise(u,v,4,seed^0xa1),mid=noise(u,v,11,seed^0xb1)
    const thick=smooth(clamp(.65*broad+.35*mid))
    // Occasional deeper pooled patches suggest hand dipping and firing.
    const pooling=Math.pow(thick,2.8)
    const craze=crackAt(u,v)
    pool[k]=pooling;cracks[k]=craze
    const shade=11*craze
    pixel(body,p,162-34*pooling+13*mid+2*grain-shade,
      194-11*pooling+12*mid+1.5*grain-6*craze,
      180-5*pooling+13*mid+1.8*grain-4*craze)
    // Glaze pooling smooths the glassy layer; fracture shoulders locally
    // scatter and appear subtly darker without a harsh black printed line.
    pixel(rough,p,73-36*pooling+8*mid+18*craze+3*grain)
    height[k]=.033*thick+.004*grain-.012*craze
  }
  const h=(x:number,y:number)=>height[Math.max(0,Math.min(n-1,y))*n+Math.max(0,Math.min(n-1,x))]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=1.75*(h(x-1,y)-h(x+1,y)),dy=1.75*(h(x,y-1)-h(x,y+1)),len=Math.hypot(dx,dy,1)
    pixel(normal,(y*n+x)*4,127.5*(1+dx/len),127.5*(1+dy/len),127.5*(1+1/len))
  }
  return {size:n,body,rough,normal,height,cracks,pool}
}
function texture(data:Uint8Array,size:number,color=false){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.name=color?'Celadon glaze pigment':'Celadon glaze data'
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true;return t
}
const celadon={
  id:'glazed-ceramic',kind:'material',title:'Glazed Ceramic',
  create(ctx){
    const p=ceramicMaps(ctx.seed,ctx.mobile),e=ceramicMaps(ctx.seed^0x7434,ctx.mobile,true)
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:texture(p.body,p.size,true),roughnessMap:texture(p.rough,p.size),
      normalMap:texture(p.normal,p.size),metalness:0,roughness:.93,ior:1.49,
      specularIntensity:1,envMapIntensity:1.18,normalScale:new THREE.Vector2(.82,.82),
      clearcoat:.92,clearcoatRoughness:.14,
      emissive:'#779b8b',emissiveIntensity:.022
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:texture(e.body,e.size,true),roughnessMap:texture(e.rough,e.size),
      normalMap:texture(e.normal,e.size),metalness:0,roughness:.94,ior:1.47,
      specularIntensity:.42,envMapIntensity:.75,normalScale:new THREE.Vector2(.65,.65),clearcoat:0
    })
    // Core owns materials and all referenced maps.
    return {surface,edge,ink:'#142c29',accent:'#2d4941',background:'#afc9b9'}
  }
} satisfies MaterialAsset
export default celadon
