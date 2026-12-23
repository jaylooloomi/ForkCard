import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Granite is a crystalline aggregate, not sedimentary layers or marble veins.
// A weighted, warped cell field gives separate interlocking mineral domains,
// each with its own grain size, hue, optical roughness and microfacet relief.
const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(x:number)=>{x=clamp(x);return x*x*(3-2*x)}
function hash(x:number,y:number,s:number){
  let n=Math.imul(x+419,0x9e3779b1)^Math.imul(y+211,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(x:number,y:number,s:number){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j)
  return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v)
}
function put(a:Uint8Array,i:number,r:number,g=r,b=r){
  a[i]=Math.round(clamp(r,0,255));a[i+1]=Math.round(clamp(g,0,255));a[i+2]=Math.round(clamp(b,0,255));a[i+3]=255
}
type Crystal={x:number;y:number;weight:number;species:number;tone:number;angle:number;phase:number}
const palette=[
  {rgb:[189,182,177],rough:112,relief:.017}, // smoky quartz
  {rgb:[218,204,191],rough:132,relief:.025}, // pinkish potassium feldspar
  {rgb:[121,117,109],rough:64,relief:.011}, // mica / biotite
  {rgb:[230,228,217],rough:102,relief:.021}  // pale plagioclase
] as const
export function graniteOptics(seed:number,mobile:boolean){
  const size=mobile?128:256,n=size*size
  const color=new Uint8Array(n*4),roughness=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const mineral=new Uint8Array(n),cells=new Uint16Array(n),relief=new Float32Array(n)
  // Comparable real pattern at both device resolutions. Keep only a small grid,
  // with extra cells around the perimeter rather than wrapping visible seams.
  const gx=26,gy=19,pad=3,cols=gx+2*pad+1,grid:Crystal[]=[]
  for(let j=-pad;j<=gy+pad;j++)for(let i=-pad;i<=gx+pad;i++){
    const type=hash(i,j,seed^0x1529)
    grid.push({
      x:i+.15+.7*hash(i,j,seed^0x241),y:j+.15+.7*hash(i,j,seed^0x625),
      weight:.30*(hash(i,j,seed^0x999)-.5),
      species:type<.36?0:type<.77?1:type<.86?2:3,
      tone:hash(i,j,seed^0x783)-.5,
      angle:hash(i,j,seed^0x324)*Math.PI*2,
      phase:hash(i,j,seed^0x185)*Math.PI*2
    })
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    const sx=u*gx+.55*(noise(u*7,v*6,seed^113)-.5)
    const sy=v*gy+.55*(noise(u*7,v*6,seed^117)-.5)
    let nearest=Infinity,next=Infinity,best=0
    const ix=Math.floor(sx),iy=Math.floor(sy)
    for(let j=iy-2;j<=iy+2;j++)for(let i=ix-2;i<=ix+2;i++){
      const k=(j+pad)*cols+i+pad,c=grid[k]
      const dx=sx-c.x,dy=sy-c.y,d=dx*dx+dy*dy-c.weight
      if(d<nearest){next=nearest;nearest=d;best=k}else if(d<next)next=d
    }
    const cell=grid[best],p=palette[cell.species]
    // On a polished aggregate, mineral boundaries are tight, faint contacts.
    // The broad grain and secondary crystalline microfacets are correlated.
    const contact=1-smooth((next-nearest)/.15)
    const dx=sx-cell.x,dy=sy-cell.y
    const axis=dx*Math.cos(cell.angle)+dy*Math.sin(cell.angle)
    const sheen=Math.cos(axis*21+cell.phase)*.5+.5
    const tiny=noise(sx*3.7,sy*3.7,seed^0x729)-.5
    const cloud=noise(u*4.5,v*4.5,seed^0x71)-.5
    const mica=cell.species===2
    const faceted=mica?Math.pow(sheen,7):.35*sheen
    const tint=cell.tone*20+cloud*11+tiny*9+faceted*(mica?16:8)-contact*8
    const k=y*size+x,i=k*4
    put(color,i,p.rgb[0]+tint,p.rgb[1]+tint,p.rgb[2]+tint)
    put(roughness,i,p.rough+contact*37+tiny*17-faceted*22+cell.tone*12)
    relief[k]=p.relief*(1-contact*.75)+(mica?.014:.006)*faceted+axis*.009+tiny*.008
    mineral[k]=cell.species;cells[k]=best
  }
  const h=(x:number,y:number)=>relief[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    // Finite-difference normal derived from the same mineral and contact fields.
    const dx=2.6*(h(x-1,y)-h(x+1,y)),dy=2.6*(h(x,y-1)-h(x,y+1)),len=Math.hypot(dx,dy,1)
    put(normal,(y*size+x)*4,127.5*(1+dx/len),127.5*(1+dy/len),127.5*(1+1/len))
  }
  return {size,color,roughness,normal,mineral,cells}
}
function texture(bytes:Uint8Array,size:number,color=false){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
function studio(mobile:boolean){
  const w=mobile?128:256,h=w/2,a=new Uint8Array(w*h*4)
  const dist=(x:number,y:number)=>Math.min(Math.abs(x-y),1-Math.abs(x-y))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h
    const softbox=Math.exp(-Math.pow(dist(u,.19)/.10,4)-Math.pow((v-.34)/.22,4))
    const rim=Math.exp(-Math.pow(dist(u,.69)/.055,4)-Math.pow((v-.41)/.22,2))
    const floor=16+30*Math.sin(Math.PI*v)
    put(a,(y*w+x)*4,floor+195*softbox+154*rim,floor+202*softbox+145*rim,floor+213*softbox+130*rim)
  }
  const t=new THREE.DataTexture(a,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping
  t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true
  return t
}
const granite={
  kind:'material',id:'granite',title:'Granite',
  create(ctx){
    const p=graniteOptics(ctx.seed,ctx.mobile)
    const map=texture(p.color,p.size,true),roughnessMap=texture(p.roughness,p.size),normalMap=texture(p.normal,p.size),envMap=studio(ctx.mobile)
    // Granite is dielectric. Microscopic mica plates have a narrower lobe,
    // not a metallic mask. Their roughness and facets provide subtle sparkle.
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#f8f8f8',map,normalMap,roughnessMap,normalScale:new THREE.Vector2(.45,.45),
      metalness:0,roughness:.76,ior:1.54,envMap,envMapIntensity:.94,
      clearcoat:.22,clearcoatRoughness:.32,specularIntensity:.85
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#cbc3bc',map,normalMap,roughnessMap,
      normalScale:new THREE.Vector2(.2,.2),metalness:0,roughness:.58,
      ior:1.54,envMap,envMapIntensity:1.1,clearcoat:.3,clearcoatRoughness:.23,specularIntensity:.85
    })
    return {surface,edge,ink:'#15202b',accent:'#423b3a',background:'#c8c0b9'}
  }
} satisfies MaterialAsset
export default granite
