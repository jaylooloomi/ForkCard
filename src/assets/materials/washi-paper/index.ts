import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const sat=(x:number)=>Math.max(0,Math.min(1,x))
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
function rand(x:number,y:number,seed:number){
  let h=Math.imul(x+137,0x9e3779b1)^Math.imul(y+421,0x85ebca77)^seed
  h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function noise(x:number,y:number,seed:number){
  let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
  u=u*u*(3-2*u);v=v*v*(3-2*v)
  return lerp(lerp(rand(i,j,seed),rand(i+1,j,seed),u),lerp(rand(i,j+1,seed),rand(i+1,j+1,seed),u),v)
}
function rgba(out:Uint8Array,i:number,r:number,g=r,b=r){
  out[i]=Math.round(Math.max(0,Math.min(255,r)));out[i+1]=Math.round(Math.max(0,Math.min(255,g)));out[i+2]=Math.round(Math.max(0,Math.min(255,b)));out[i+3]=255
}
type WashiMaps={size:number;color:Uint8Array;normal:Uint8Array;roughness:Uint8Array;relief:Float32Array;fiber:Float32Array;layers:Float32Array}
type Point={x:number;y:number}
function curve(a:Point,b:Point,c:Point,d:Point,t:number){
  const u=1-t
  return {x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y}
}
/** Kozo-inspired washi, a long uneven bast-fibre web with occasional
 * overlapping filaments and delicate translucent sheets of pulp. A truly
 * separate edge map suggests the cut of a stack of handmade sheets. */
export function washiMaps(seed:number,mobile:boolean,cutEdge=false):WashiMaps{
  const size=cutEdge?(mobile?64:128):(mobile?128:256), n=size*size
  const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4)
  const relief=new Float32Array(n),fiber=new Float32Array(n),layers=new Float32Array(n)
  const tint=new Float32Array(n),coverage=new Float32Array(n)
  const count=cutEdge?180:290
  for(let k=0;k<count;k++){
    const scale=(cutEdge?.10:.045)+(cutEdge?.29:.20)*Math.pow(rand(k,2,seed),1.6)
    const angle=cutEdge?(rand(k,3,seed)-.5)*.17:rand(k,3,seed)*Math.PI*2
    const x=rand(k,4,seed)*size,y=rand(k,5,seed)*size
    const len=scale*size,dx=Math.cos(angle),dy=Math.sin(angle)
    const bend=(rand(k,7,seed)-.5)*len*.48,bend2=(rand(k,8,seed)-.5)*len*.6
    const a={x:x-dx*len*.5,y:y-dy*len*.5}, d={x:x+dx*len*.5,y:y+dy*len*.5}
    const b={x:x-dx*len*.18-dy*bend,y:y-dy*len*.18+dx*bend}
    const c={x:x+dx*len*.18-dy*bend2,y:y+dy*len*.18+dx*bend2}
    const width=Math.max(.36,(.0012+.0017*rand(k,9,seed))*size)
    const hue=.13+.72*rand(k,10,seed)
    const density=.28+.60*rand(k,11,seed)
    const steps=Math.max(5,Math.ceil(len/2)),touched:number[]=[]
    // Rasterize segment capsule distances into per-filament maximum coverage,
    // then layer the fibres; segments are not independently additive.
    for(let j=0;j<steps;j++){
      const p=curve(a,b,c,d,j/steps),q=curve(a,b,c,d,(j+1)/steps)
      const sx=q.x-p.x,sy=q.y-p.y,len2=sx*sx+sy*sy
      const tMid=(j+.5)/steps,rad=width*(.48+.52*Math.sin(Math.PI*tMid)),padding=rad*2.7+1
      for(let yy=Math.max(0,Math.floor(Math.min(p.y,q.y)-padding));yy<=Math.min(size-1,Math.ceil(Math.max(p.y,q.y)+padding));yy++)
      for(let xx=Math.max(0,Math.floor(Math.min(p.x,q.x)-padding));xx<=Math.min(size-1,Math.ceil(Math.max(p.x,q.x)+padding));xx++){
        const px=xx+.5-p.x,py=yy+.5-p.y,t=sat((px*sx+py*sy)/(len2||1))
        const dist=Math.hypot(px-sx*t,py-sy*t)
        const v=Math.exp(-dist*dist/(2*rad*rad))
        if(v<.015)continue
        const at=yy*size+xx
        if(coverage[at]===0)touched.push(at)
        coverage[at]=Math.max(coverage[at],v)
      }
    }
    for(const at of touched){
      const a=coverage[at]*density
      fiber[at]+=a
      tint[at]+=a*hue
      coverage[at]=0
    }
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,u=(x+.5)/size,v=(y+.5)/size
    const formation=noise(u*5,v*7,seed^0x14)-.5
    const clouds=noise(u*14+formation,v*18,seed^0x25)-.5
    const pores=noise(u*52,v*57,seed^0x98)-.5
    const micro=rand(x,y,seed^0x53)-.5
    // Unevenly deposited wet pulp and a small machine/screen impression,
    // never a high-contrast weave.
    const pressed=Math.sin((v+.014*noise(u*8,v*7,seed^0x65))*Math.PI*2*8)
    const section=cutEdge?Math.pow(.5+.5*Math.cos((v+.015*noise(u*5,v*7,seed^0x01))*Math.PI*2*17),4):0
    layers[i]=section
    const f=Math.min(1.7,fiber[i]),warm=Math.min(1.2,tint[i])
    const ivory=245+formation*12+clouds*8+pores*4+micro*2.8+pressed*.85-(cutEdge?5:0)-section*13-f*6.2-warm*7.2
    rgba(color,i*4,ivory+3,ivory-2,ivory-12-warm*3)
    relief[i]=formation*.047+clouds*.017+pores*.010+micro*.005+f*.026+pressed*.0015-section*.024
    rgba(roughness,i*4,222+formation*8+clouds*5+f*14+section*10)
  }
  const at=(x:number,y:number)=>relief[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=3.3*(at(x-1,y)-at(x+1,y)),dy=3.3*(at(x,y-1)-at(x,y+1)),m=Math.hypot(dx,dy,1)
    rgba(normal,(y*size+x)*4,127.5*(1+dx/m),127.5*(1+dy/m),127.5*(1+1/m))
  }
  return {size,color,normal,roughness,relief,fiber,layers}
}
function map(bytes:Uint8Array,size:number,srgb:boolean){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true;return t
}
function make(m:WashiMaps,edge:boolean){
  return new THREE.MeshPhysicalMaterial({map:map(m.color,m.size,true),normalMap:map(m.normal,m.size,false),
    roughnessMap:map(m.roughness,m.size,false),normalScale:new THREE.Vector2(edge?.82:.62,edge?.82:.62),
    roughness:1,metalness:0,ior:1.46,specularIntensity:.19,envMapIntensity:.12,clearcoat:0,transmission:0,
    sheen:.12,sheenColor:new THREE.Color(0xf4eee2),sheenRoughness:1})
}
const washi={kind:'material',id:'washi-paper',title:'Washi Paper',create(ctx){
  return {surface:make(washiMaps(ctx.seed,ctx.mobile),false),edge:make(washiMaps(ctx.seed^0x68a7,ctx.mobile,true),true),
    ink:'#282821',accent:'#53644e',background:'#f1ebdb'}
}} satisfies MaterialAsset
export default washi
