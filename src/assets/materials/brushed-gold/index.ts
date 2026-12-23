import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/** Satin 18k-style jewelry gold. Microscopic horizontal polishing channels
 * share a relief field with the normal and roughness maps. A softly mottled
 * but untarnished gold conductor is distinct from aged brass and copper.
 * All samples are original and deterministic; no DOM or network is needed.
 */
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const wrap=(n:number,p:number)=>((n%p)+p)%p
const smooth=(x:number)=>{const t=clamp(x);return t*t*(3-2*t)}
function hash(x:number,y:number,seed:number):number{
  let n=seed^Math.imul(x+137,0x9e3779b1)^Math.imul(y+713,0x85ebca77)
  n=Math.imul(n^(n>>>16),0x21f0aaad)
  n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(u:number,v:number,nx:number,ny:number,seed:number):number{
  const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),a=smooth(x-ix),b=smooth(y-iy)
  const sample=(p:number,q:number)=>hash(wrap(p,nx),wrap(q,ny),seed)
  return mix(mix(sample(ix,iy),sample(ix+1,iy),a),mix(sample(ix,iy+1),sample(ix+1,iy+1),a),b)
}
function rgba(out:Uint8Array,i:number,r:number,g:number,b:number){
  out[i]=Math.round(clamp(r,0,255));out[i+1]=Math.round(clamp(g,0,255));out[i+2]=Math.round(clamp(b,0,255));out[i+3]=255
}
export function buildGoldMaps(seed:number,mobile:boolean){
  const width=mobile?128:256,height=mobile?256:512,size=width*height
  const albedo=new Uint8Array(size*4),roughness=new Uint8Array(size*4),normal=new Uint8Array(size*4)
  const relief=new Float32Array(size),channels=new Float32Array(size)
  const s=seed|0
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=x/width,v=y/height,i=y*width+x
    // A few more pronounced hairline grooves retain their direction along
    // most of the sheet, without becoming regular striping.
    const fine=noise(u,v,7,mobile?109:219,s^0x4ab1)
    const long=noise(u,v,3,mobile?71:143,s^0x2f72)
    const soft=noise(u,v,13,31,s^0x3712)
    const hairline=smooth((.54*long+.46*fine-.66)/.29)
    channels[i]=hairline
    relief[i]=(fine-.5)*.059+(long-.5)*.044+(soft-.5)*.012-hairline*.056
  }
  const at=(x:number,y:number)=>relief[wrap(y,height)*width+wrap(x,width)]
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x,j=i*4,u=x/width,v=y/height,h=relief[i],cut=channels[i]
    // Always retain a gold conductor: narrow tonality range, strong red and
    // green spectral reflectance, no brown/black patches or copper cast.
    const alloy=(noise(u,v,8,12,s^0x6bd3)-.5)*6
    const tone=h*45+alloy
    rgba(albedo,j,238+tone,190+tone*.84,99+tone*.51)
    const r=124+cut*47+(noise(u,v,10,48,s^0x71a2)-.5)*12
    rgba(roughness,j,r,r,r)
    // Periodic finite differences keep the relief seamless. Its tangent
    // normal points across, rather than along, the brushed lines.
    const dx=(at(x-1,y)-at(x+1,y))*.67
    const dy=(at(x,y-1)-at(x,y+1))*.94
    const len=Math.hypot(dx,dy,1)
    rgba(normal,j,(dx/len*.5+.5)*255,(dy/len*.5+.5)*255,(1/len*.5+.5)*255)
  }
  return {width,height,albedo,roughness,normal,channels}
}
function dataTexture(data:Uint8Array,width:number,height:number,color=false){
  const t=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.RepeatWrapping
  t.generateMipmaps=true
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.anisotropy=2;t.needsUpdate=true
  return t
}
/** Diffuse photographic studio with a pair of long vertical luminous strips.
 * Their reflection expands along the anisotropic grooves; the illumination is
 * deliberately neutral so the alloy itself supplies the yellow colour. */
function makeGoldStudio(){
  const w=128,h=64,data=new Uint8Array(w*h*4)
  const angle=(a:number,b:number)=>Math.min(Math.abs(a-b),1-Math.abs(a-b))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h
    const strip=(center:number,wide:number,tall:number,vc:number)=>Math.exp(-((angle(u,center)/wide)**4)-(((v-vc)/tall)**4))
    const value=114+28*Math.sin(Math.PI*v)+104*strip(.24,.085,.32,.40)+79*strip(.73,.065,.38,.46)+21*strip(.47,.25,.19,.72)
    rgba(data,(y*w+x)*4,value*1.014,value,value*.989)
  }
  const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat)
  t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace
  t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t
}
const gold={
  kind:'material',id:'brushed-gold',title:'Brushed gold',
  create(ctx){
    const p=buildGoldMaps(ctx.seed,ctx.mobile)
    const env=makeGoldStudio()
    const surface=new THREE.MeshPhysicalMaterial({
      color:0xffffff,map:dataTexture(p.albedo,p.width,p.height,true),
      metalness:1,roughness:.64,roughnessMap:dataTexture(p.roughness,p.width,p.height),
      normalMap:dataTexture(p.normal,p.width,p.height),normalScale:new THREE.Vector2(.57,.74),
      anisotropy:.88,anisotropyRotation:0,
      envMap:env,envMapIntensity:1.58
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#f2c56f',metalness:1,roughness:.15,envMap:env,envMapIntensity:1.55
    })
    // The shared host disposes all textures reachable from surface and edge.
    return {surface,edge,ink:'#2f210d',accent:'#563608',background:'#eabd69'}
  }
} satisfies MaterialAsset
export default gold
