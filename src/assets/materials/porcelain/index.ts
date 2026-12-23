import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Dense bone porcelain. The slight warm translucence is optically suggested
// by correlated diffuse mineral clouding and a shallow ceramic microrelief;
// the polished face and matte, softly rounded bisque perimeter are distinct.
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(t:number)=>t*t*(3-2*t)
function hash(x:number,y:number,s:number){
  let h=Math.imul(x+39,0x9e3779b1)^Math.imul(y+763,0x85ebca6b)^s
  h=Math.imul(h^(h>>>16),0x21f0aaad);h=Math.imul(h^(h>>>15),0x735a2d97)
  return ((h^(h>>>15))>>>0)/4294967296
}
function noise(u:number,v:number,n:number,s:number){
  const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y)
  const a=smooth(x-i),b=smooth(y-j)
  return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b)
}
const byte=(n:number)=>Math.round(255*clamp(n/255))
function pixel(bytes:Uint8Array,p:number,r:number,g=r,b=r){bytes[p]=byte(r);bytes[p+1]=byte(g);bytes[p+2]=byte(b);bytes[p+3]=255}

export function porcelainMaps(seed:number,mobile:boolean,edge=false){
  const n=edge?(mobile?64:128):(mobile?128:256),length=n*n
  const body=new Uint8Array(length*4),rough=new Uint8Array(length*4),normal=new Uint8Array(length*4)
  const height=new Float32Array(length),pinholes=new Float32Array(length)
  // Sparse pores are sub-millimetric sintering imperfections, not deliberate
  // crackle, terrazzo speckles or heavy glaze-drip texture.
  const count=edge?13:19
  const pin=Array.from({length:count},(_,i)=>({
    u:.015+.97*hash(i,12,seed^0x6241),v:.015+.97*hash(i,29,seed^0x36ff),
    radius:.0035+.0038*hash(i,43,seed^0x8c62),
    depth:.22+.78*hash(i,70,seed^0x6623)
  }))
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)/n,v=(y+.5)/n,k=y*n+x,p=k*4
    const coarse=noise(u,v,4,seed^0x114)
    const mid=noise(u,v,13,seed^0x22e)
    const grain=noise(u,v,edge?54:81,seed^0x576)-.5
    // Almost imperceptible cloudy bone body; no grain rings or eye-catching veining.
    const cloud=.64*coarse+.36*mid
    let pore=0
    for(const site of pin){
      const d=((u-site.u)*(u-site.u)+(v-site.v)*(v-site.v))/(site.radius*site.radius)
      if(d<9)pore=Math.max(pore,site.depth*Math.exp(-d*1.8))
    }
    pinholes[k]=pore
    const white=(edge?229:238)+cloud*(edge?13:10)
    pixel(body,p,white+4.2-2.9*pore+.7*grain,white+1.1-2.7*pore+.55*grain,white-4.7-3.2*pore+.4*grain)
    // Sintered surface roughness is naturally highest just inside pinholes.
    pixel(rough,p,(edge?176:86)+12*cloud+18*pore+(edge?7:2.2)*grain)
    height[k]=(cloud-.5)*(edge?.016:.0075)+grain*(edge?.014:.0032)-pore*(edge?.028:.019)
  }
  const h=(x:number,y:number)=>height[Math.max(0,Math.min(n-1,y))*n+Math.max(0,Math.min(n-1,x))]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=1.6*(h(x-1,y)-h(x+1,y)),dy=1.6*(h(x,y-1)-h(x,y+1)),len=Math.hypot(dx,dy,1)
    pixel(normal,(y*n+x)*4,127.5*(1+dx/len),127.5*(1+dy/len),127.5*(1+1/len))
  }
  return {size:n,body,rough,normal,height,pinholes}
}
function texture(data:Uint8Array,size:number,color=false){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.name=color?'Bone porcelain diffuse':'Bone porcelain linear data'
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const porcelain={
  id:'porcelain',kind:'material',title:'Porcelain',
  create(ctx){
    const p=porcelainMaps(ctx.seed,ctx.mobile),cut=porcelainMaps(ctx.seed^0x7434,ctx.mobile,true)
    const faceMap=texture(p.body,p.size,true),faceRough=texture(p.rough,p.size),faceNormal=texture(p.normal,p.size)
    const edgeMap=texture(cut.body,cut.size,true),edgeRough=texture(cut.rough,cut.size),edgeNormal=texture(cut.normal,cut.size)
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:faceMap,roughnessMap:faceRough,normalMap:faceNormal,
      metalness:0,roughness:.69,ior:1.52,specularIntensity:.78,envMapIntensity:.95,
      normalScale:new THREE.Vector2(.38,.38),
      // Controlled soft glaze highlights, no second transmission pass or
      // full mirrorlike glaze. The dense opaque body stays legible on phones.
      clearcoat:.29,clearcoatRoughness:.23,
      emissive:'#fff1dd',emissiveIntensity:.022
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:edgeMap,roughnessMap:edgeRough,normalMap:edgeNormal,
      normalScale:new THREE.Vector2(.43,.43),metalness:0,roughness:.84,
      ior:1.5,specularIntensity:.46,envMapIntensity:.61,clearcoat:0
    })
    // No custom disposer; core owns the materials and their unique maps.
    return {surface,edge,ink:'#332b25',accent:'#74503a',background:'#f2ede3'}
  }
} satisfies MaterialAsset
export default porcelain
