import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Original terracotta: porous, air-fired clay body with mineral temper,
// local oxygen/firing clouds and soft wheel/compression lines. No external images.
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const curve=(t:number)=>t*t*(3-2*t)
function hash(x:number,y:number,seed:number){
  let n=Math.imul(x+407,0x9e3779b1)^Math.imul(y+709,0x85ebca77)^seed
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(u:number,v:number,sx:number,sy:number,seed:number){
  const x=u*sx,y=v*sy,i=Math.floor(x),j=Math.floor(y),a=curve(x-i),b=curve(y-j)
  return lerp(lerp(hash(i,j,seed),hash(i+1,j,seed),a),lerp(hash(i,j+1,seed),hash(i+1,j+1,seed),a),b)
}
function pixel(data:Uint8Array,p:number,r:number,g=r,b=r){
  data[p]=Math.round(clamp(r,0,255));data[p+1]=Math.round(clamp(g,0,255));data[p+2]=Math.round(clamp(b,0,255));data[p+3]=255
}
// Warped jittered cellular field contains shallow gas pores and sparse angular
// inclusions. Gas pores and temper are distinct, chiefly tiny silica/lime grains.
function inclusion(u:number,v:number,n:number,seed:number){
  const gx=u*n,gy=v*n,ix=Math.floor(gx),iy=Math.floor(gy)
  let pore=0,temper=0
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const x=ix+i,y=iy+j
    const pu=x+.11+.78*hash(x,y,seed^0x136c),pv=y+.11+.78*hash(x,y,seed^0x34fe)
    const t=hash(x,y,seed^0x6be3),radius=.038+.123*hash(x,y,seed^0x830c)
    const aspect=.57+.43*hash(x,y,seed^0x8241)
    const dx=(gx-pu)/radius,dy=(gy-pv)/(radius*aspect),d2=dx*dx+dy*dy
    if(d2<1.5 && t<.68) pore=Math.max(pore,curve(clamp(1-d2*.68))*(.36+.64*hash(x,y,seed^0x5941)))
    if(t>.86){
      // Orthogonal and diagonal sides approximate fractured mineral fragments.
      const d=Math.max(Math.abs(dx),Math.abs(dy),(.71*Math.abs(dx)+.71*Math.abs(dy)))
      if(d<1.05)temper=Math.max(temper,curve(clamp((1.05-d)/.36))*(.36+.64*hash(x,y,seed^0x5961)))
    }
  }
  return {pore,temper}
}
export function terracottaMaps(seed:number,mobile:boolean,edge=false){
  const size=edge?(mobile?64:128):(mobile?128:256),length=size*size
  const body=new Uint8Array(length*4),rough=new Uint8Array(length*4),normal=new Uint8Array(length*4)
  const height=new Float32Array(length),porosity=new Float32Array(length),temperField=new Float32Array(length)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,k=y*size+x,p=k*4
    const kiln=.72*noise(u,v,5,4,seed^0x24c)+.28*noise(u,v,13,11,seed^0x55b6)
    const streak=noise(u,v,3,29,seed^0x881c)-.5
    const hand=Math.sin(v*2*Math.PI*13+1.7*noise(u,v,5,5,seed^0x93ce))
    const fine=noise(u,v,82,93,seed^0x48f1)-.5
    const cell=inclusion(u,v,edge?27:22,seed^0x138e)
    const colorShift=(kiln-.5)*22
    const {pore,temper}=cell
    porosity[k]=pore;temperField[k]=temper
    const firing=(edge?-8:0)+colorShift+streak*5+hand*2.5+fine*4
    pixel(body,p,clamp(140+firing-20*pore+25*temper,96,167),clamp(58+firing*.63-14*pore+27*temper,31,82),clamp(31+firing*.38-7*pore+22*temper,15,57))
    // Relief and reflectance correlate: cavity walls darker/rougher; exposed
    // temper is harder and a little less rough. Cut perimeter is drier.
    const r=(edge?238:218)+(kiln-.5)*14+fine*12+12*pore-21*temper
    pixel(rough,p,clamp(r,184,255))
    height[k]=(kiln-.5)*.017+streak*.009+hand*.0045+fine*.025-.105*pore+.025*temper
  }
  const h=(x:number,y:number)=>height[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=3.1*(h(x-1,y)-h(x+1,y)),dy=3.1*(h(x,y-1)-h(x,y+1)),norm=Math.hypot(dx,dy,1)
    pixel(normal,(y*size+x)*4,127.5*(1+dx/norm),127.5*(1+dy/norm),127.5*(1+1/norm))
  }
  return {size,body,rough,normal,height,porosity,temperField}
}
function texture(data:Uint8Array,size:number,srgb=false){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.name=srgb?'Unglazed terracotta pigment':'Terra cotta linear microstructure'
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const terracotta={
  id:'terracotta',kind:'material',title:'Terracotta',
  create(ctx){
    const p=terracottaMaps(ctx.seed,ctx.mobile),cut=terracottaMaps(ctx.seed^0x68bc,ctx.mobile,true)
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:texture(p.body,p.size,true),roughnessMap:texture(p.rough,p.size),normalMap:texture(p.normal,p.size),
      metalness:0,roughness:1,normalScale:new THREE.Vector2(.84,.84),ior:1.48,specularIntensity:.36,envMapIntensity:.48,clearcoat:0
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:texture(cut.body,cut.size,true),roughnessMap:texture(cut.rough,cut.size),normalMap:texture(cut.normal,cut.size),
      metalness:0,roughness:1,normalScale:new THREE.Vector2(.96,.96),ior:1.47,specularIntensity:.25,envMapIntensity:.38,clearcoat:0
    })
    return {surface,edge,ink:'#fff7eb',accent:'#fff0d1',background:'#853a23'}
  }
} satisfies MaterialAsset
export default terracotta
