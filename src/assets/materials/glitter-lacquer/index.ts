import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const tau = 2*Math.PI
const clamp = (v:number, min=0,max=1) => Math.min(max,Math.max(min,v))
const wrap = (n:number,m:number) => (n % m + m) % m
function hash(x:number,y:number,seed:number){
 let h=Math.imul(x+97,0x9e3779b1)^Math.imul(y+51,0x85ebca6b)^(seed|0)
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
 return ((h^(h>>>16))>>>0)/4294967296
}
const write=(d:Uint8Array,p:number,r:number,g=r,b=r)=>{
 d[p]=Math.round(clamp(r,0,255));d[p+1]=Math.round(clamp(g,0,255));d[p+2]=Math.round(clamp(b,0,255));d[p+3]=255
}
function noise(x:number,y:number,f:number,seed:number){
 const u=x*f,v=y*f,ix=Math.floor(u),iy=Math.floor(v),a=u-ix,b=v-iy
 const s=a*a*(3-2*a),t=b*b*(3-2*b),n=(i:number,j:number)=>hash(wrap(i,f),wrap(j,f),seed)
 return (n(ix,iy)*(1-s)+n(ix+1,iy)*s)*(1-t)+(n(ix,iy+1)*(1-s)+n(ix+1,iy+1)*s)*t
}
/** Discrete buried platelets, with independently seeded polygon orientation and
 * normal. Albedo, roughness and metalness agree on each embedded flake. */
export function lacquerMaps(seed:number,mobile:boolean){
 const size=mobile?128:256,n=size*size,cells=32
 const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),orm=new Uint8Array(n*4)
 const coverage=new Float32Array(n)
 const pigments=[[52,104,109],[112,86,70],[96,77,115],[53,100,130]]
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size,ix=Math.floor(u*cells),iy=Math.floor(v*cells)
  let best=0,fx=0,fy=0,rough=.34,metal=.08,pigment=[23,43,56]
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const gx=ix+dx,gy=iy+dy,i=wrap(gx,cells),j=wrap(gy,cells)
   if(hash(i,j,seed^0xA71)>.76)continue
   const px=u*cells-gx-.28-.44*hash(i,j,seed^43)
   const py=v*cells-gy-.28-.44*hash(i,j,seed^91)
   const angle=tau*hash(i,j,seed^0x134),c=Math.cos(angle),s=Math.sin(angle)
   const ru=.18+.18*hash(i,j,seed^52),rv=.10+.16*hash(i,j,seed^37)
   const xx=(c*px+s*py)/ru,yy=(-s*px+c*py)/rv
   // Irregular flattened hexagonal mica/metal plate rather than polka dots.
   const side=Math.max(Math.abs(xx),Math.abs(.5*xx+.866*yy),Math.abs(.5*xx-.866*yy))
   const edge=clamp((1-side)*size/cells*.84)
   if(edge<=best)continue
   best=edge
   const phi=tau*hash(i,j,seed^179),tilt=.18+.47*hash(i,j,seed^703)
   fx=Math.cos(phi)*tilt;fy=Math.sin(phi)*tilt
   rough=.15+.17*hash(i,j,seed^315)
   metal=.88
   pigment=pigments[Math.floor(hash(i,j,seed^853)*pigments.length)]
  }
  const haze=noise(u,v,6,seed^498)-.5,grain=hash(x,y,seed^0x932)-.5
  const base=[19+4*haze+3*grain,37+7*haze+3*grain,50+9*haze+4*grain]
  const k=(y*size+x)*4
  write(color,k,base[0]*(1-best)+pigment[0]*best,base[1]*(1-best)+pigment[1]*best,base[2]*(1-best)+pigment[2]*best)
  const nx=fx*best+.025*grain,ny=fy*best+.025*(hash(y,x,seed^79)-.5),nz=1
  const l=Math.hypot(nx,ny,nz)
  write(normal,k,127.5*(1+nx/l),127.5*(1+ny/l),127.5*(1+nz/l))
  // glTF ORM channels: G=roughness, B=metalness, R unused.
  write(orm,k,255,255*(.38*(1-best)+rough*best),255*(.06*(1-best)+metal*best))
  coverage[y*size+x]=best
 }
 return {size,color,normal,orm,coverage}
}
export function lacquerEdge(seed:number,mobile:boolean){
 const size=mobile?64:128,data=new Uint8Array(size*size*4)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const v=(y+.5)/size,k=Math.pow(Math.abs(Math.sin(v*3*Math.PI)),22)
  const a=v<.09||v>.91?9:0,grain=(hash(x,y,seed)-.5)*4
  write(data,(y*size+x)*4,18+12*k+a+grain,31+15*k+a+grain,42+18*k+a+grain)
 }
 return {size,data}
}
function map(d:Uint8Array,w:number,h=w,srgb=false){
 const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
 t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
 t.wrapS=t.wrapT=THREE.RepeatWrapping
 t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter
 t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true
 return t
}
function studio(){
 const w=128,h=64,d=new Uint8Array(w*h*4)
 const panel=(u:number,v:number,x:number,y:number,sx:number,sy:number)=>Math.exp(-Math.pow((u-x)/sx,4)-Math.pow((v-y)/sy,4))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x+.5)/w,v=(y+.5)/h,k=panel(u,v,.23,.32,.22,.13),r=panel(u,v,.75,.52,.05,.22)
  const val=59+172*k+136*r+32*Math.sin(v*Math.PI)**2
  write(d,(y*w+x)*4,val,val*.98,val*.94)
 }
 const t=map(d,w,h,true); t.mapping=THREE.EquirectangularReflectionMapping
 t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;return t
}
const glitterLacquer={
 kind:'material',id:'glitter-lacquer',title:'Glitter lacquer',
 create(ctx){
   const f=lacquerMaps(ctx.seed,ctx.mobile),e=lacquerEdge(ctx.seed,ctx.mobile),env=studio()
   const packed=map(f.orm,f.size)
   // Smooth clear coat over buried reflective platelets. No time dependence.
   const surface=new THREE.MeshPhysicalMaterial({
    map:map(f.color,f.size,f.size,true),normalMap:map(f.normal,f.size),
    normalScale:new THREE.Vector2(.75,.75),roughnessMap:packed,metalnessMap:packed,
    metalness:1,roughness:1,clearcoat:1,clearcoatRoughness:.12,ior:1.52,
    envMap:env,envMapIntensity:.96
   })
   const edge=new THREE.MeshPhysicalMaterial({
    map:map(e.data,e.size,e.size,true),metalness:.08,roughness:.21,
    clearcoat:.85,clearcoatRoughness:.13,envMap:env,envMapIntensity:.85
   })
   return {surface,edge,ink:'#f6f4ee',accent:'#baded8',background:'#132532'}
 }
} satisfies MaterialAsset
export default glitterLacquer
