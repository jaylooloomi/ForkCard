import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const tau=Math.PI*2
const clamp=(x:number,l=0,h=1)=>Math.max(l,Math.min(h,x))
const fract=(x:number)=>x-Math.floor(x)
const smooth=(x:number)=>x*x*(3-2*x)
function hash(x:number,y:number,seed:number){
  let h=Math.imul(x+37,0x9e3779b1)^Math.imul(y+79,0x85ebca6b)^(seed|0)
  h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function noise(u:number,v:number,f:number,seed:number){
  const x=u*f,y=v*f,ix=Math.floor(x),iy=Math.floor(y)
  const w=(i:number)=>((i%f)+f)%f
  const sx=smooth(fract(x)),sy=smooth(fract(y))
  const a=hash(w(ix),w(iy),seed),b=hash(w(ix+1),w(iy),seed)
  const c=hash(w(ix),w(iy+1),seed),d=hash(w(ix+1),w(iy+1),seed)
  return (a+(b-a)*sx)*(1-sy)+(c+(d-c)*sx)*sy
}
function pixel(data:Uint8Array,p:number,r:number,g=r,b=r){
  data[p]=Math.round(clamp(r,0,255))
  data[p+1]=Math.round(clamp(g,0,255))
  data[p+2]=Math.round(clamp(b,0,255))
  data[p+3]=255
}

/** Embossed diffraction-grating-inspired topography in aluminized PET.
 * This models grating slope and directional reflectance, while Three's
 * physical interference lobe models optical film thickness in nanometres.
 * It deliberately does not bake coloured rainbow pixels into albedo.
 */
export function foilMaps(seed:number,mobile:boolean){
  const size=mobile?128:256,n=size*size
  const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4)
  const anisotropy=new Uint8Array(n*4),thickness=new Uint8Array(n*4)
  const relief=new Float32Array(n)
  const phase=hash(2,7,seed)*tau,drift=hash(13,29,seed)*tau
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,i=y*size+x,p=i*4
    // Slanted fine grating with smoothly curved fringes. The derivative of
    // phase controls grating tangent and packed Three.js anisotropy direction.
    const phi=tau*(24*u+12*v)+1.8*Math.sin(tau*v+phase)+.9*Math.sin(tau*(u+v)+drift)
    const dU=tau*24+.9*tau*Math.cos(tau*(u+v)+drift)
    const dV=tau*12+1.8*tau*Math.cos(tau*v+phase)+.9*tau*Math.cos(tau*(u+v)+drift)
    const tangent=Math.atan2(dU,-dV)
    const groove=Math.cos(phi)
    const carrier=noise(u,v,6,seed^0x622)
    const micro=noise(u,v,32,seed^0x29bc)
    const film=.49+.21*Math.sin(tau*(u*.85+v*1.05)+phase+.33*Math.sin(tau*v))+ .14*(carrier-.5)
    relief[i]=(.0065+.002*carrier)*groove+.0013*(micro-.5)
    const tone=231+3*groove+6*(carrier-.5)
    pixel(color,p,tone,tone,tone)
    // Grating crowns smoother than valleys; reflectance remains metallic.
    pixel(roughness,p,190-25*groove+17*(micro-.5))
    pixel(thickness,p,film*255)
    pixel(anisotropy,p,127.5*(1+Math.cos(tangent)),127.5*(1+Math.sin(tangent)),229)
  }
  const h=(x:number,y:number)=>relief[((y+size)%size)*size+((x+size)%size)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const scale=size/128*8.5,nx=(h(x-1,y)-h(x+1,y))*scale,ny=(h(x,y-1)-h(x,y+1))*scale
    const l=Math.hypot(1,nx,ny)
    pixel(normal,(y*size+x)*4,127.5*(1+nx/l),127.5*(1+ny/l),127.5*(1+1/l))
  }
  return {size,color,normal,roughness,anisotropy,thickness,relief}
}
function map(data:Uint8Array,w:number,h=w,color=false){
  const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.RepeatWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true
  return t
}
function studio(){
  const w=128,h=64,b=new Uint8Array(w*h*4)
  const wrap=(x:number)=>x-Math.round(x)
  const panel=(u:number,v:number,x:number,y:number,sx:number,sy:number)=>
    Math.exp(-((wrap(u-x)/sx)**4)-(((v-y)/sy)**4))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h
    // Broad light tent and silver reflectors; neutral across all angles.
    const k=panel(u,v,.21,.35,.14,.33),r=panel(u,v,.72,.41,.045,.27)
    const fill=panel(u,v,.48,.5,.20,.28),bounce=Math.exp(-(((v-.76)/.23)**2))
    pixel(b,(y*w+x)*4,165+78*k+53*r+25*fill+25*bounce)
  }
  const t=map(b,w,h,true)
  t.mapping=THREE.EquirectangularReflectionMapping
  t.minFilter=THREE.LinearFilter;t.generateMipmaps=false
  return t
}
/** Edge layers: hairline silver film laminated over neutral polymer stock. */
export function foilEdge(seed:number,mobile:boolean){
  const size=mobile?32:64,data=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const v=(y+.5)/size
    const top=v<.07||v>.93
    const laminate=v<.125||v>.875
    const seam=Math.pow(Math.abs(Math.sin(v*7*tau)),18)
    const t=(top?240:laminate?209:185)+8*seam+4*(hash(x,y,seed)-.5)
    pixel(data,(y*size+x)*4,t,t,t)
  }
  return {size,data}
}
function filmBounds(mat:THREE.MeshPhysicalMaterial,min:number,max:number){
  const physical=mat as THREE.MeshPhysicalMaterial&{
    iridescenceThicknessMinimum?:number
    iridescenceThicknessMaximum?:number
  }
  if('iridescenceThicknessMinimum' in physical){
    physical.iridescenceThicknessMinimum=min
    physical.iridescenceThicknessMaximum=max
  }else mat.iridescenceThicknessRange=[min,max]
}
const holographicFoil={
  kind:'material',id:'holographic-foil',title:'Holographic foil',
  create(ctx){
    const f=foilMaps(ctx.seed,ctx.mobile),e=foilEdge(ctx.seed,ctx.mobile)
    const env=studio()
    const surface=new THREE.MeshPhysicalMaterial({
      map:map(f.color,f.size,f.size,true),normalMap:map(f.normal,f.size),
      roughnessMap:map(f.roughness,f.size),anisotropyMap:map(f.anisotropy,f.size),
      iridescenceThicknessMap:map(f.thickness,f.size),
      normalScale:new THREE.Vector2(.66,.66),metalness:.93,roughness:.3,
      anisotropy:.74,clearcoat:.72,clearcoatRoughness:.095,ior:1.49,
      iridescence:.88,iridescenceIOR:1.65,envMap:env,envMapIntensity:1.12
    })
    filmBounds(surface,180,495)
    const edge=new THREE.MeshPhysicalMaterial({
      map:map(e.data,e.size,e.size,true),metalness:.78,roughness:.27,
      clearcoat:.55,clearcoatRoughness:.13,envMap:env,envMapIntensity:.96
    })
    // All resources are reachable by the host disposal traversal.
    // QR has its own opaque contrast panel; fallback remains pale silver.
    return {surface,edge,ink:'#18232d',accent:'#334f61',background:'#eef1f2'}
  }
} satisfies MaterialAsset
export default holographicFoil
