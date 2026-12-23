import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/**
 * Aged satin brass: a yellow copper/zinc alloy whose shallow brushed finish
 * reveals uneven olive-brown atmospheric tarnish. All four maps come from
 * one correlated procedural field, avoiding painted-on/specular highlights.
 * No external texture, image download or canvas dependency.
 */
const clamp=(n:number,min=0,max=1)=>Math.min(max,Math.max(min,n))
const wrap=(n:number,period:number)=>(n%period+period)%period
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t)}
function hash(x:number,y:number,seed:number){
  let n=Math.imul(x+31,0x4b1d5d29)^Math.imul(y+593,0x27d4eb2d)^seed
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
}
function field(u:number,v:number,cols:number,rows:number,seed:number){
  const x=u*cols,y=v*rows,ix=Math.floor(x),iy=Math.floor(y)
  const fx=smooth(x-ix),fy=smooth(y-iy)
  const n=(x:number,y:number)=>hash(wrap(x,cols),wrap(y,rows),seed)
  return mix(mix(n(ix,iy),n(ix+1,iy),fx),mix(n(ix,iy+1),n(ix+1,iy+1),fx),fy)
}
function rgba(a:Uint8Array,i:number,r:number,g:number,b:number){
  a[i]=Math.round(clamp(r,0,255));a[i+1]=Math.round(clamp(g,0,255));a[i+2]=Math.round(clamp(b,0,255));a[i+3]=255
}

export function buildBrassMaps(seed:number,mobile:boolean){
  const width=mobile?128:256,height=mobile?256:512,n=width*height,s=seed|0
  const albedo=new Uint8Array(n*4),roughness=new Uint8Array(n*4),metalness=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const relief=new Float32Array(n),tarnish=new Float32Array(n)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x,u=x/width,v=y/height
    // Three independent scales form irregular islands of oxidation with
    // feathered boundaries, not spots in an obvious grid. Most alloy remains.
    const warpU=(field(u,v,8,14,s^0x6c11)-.5)*.085
    const warpV=(field(u,v,9,12,s^0x41a5)-.5)*.085
    const broad=field(u+warpU,v+warpV,5,8,s^0x4041)
    const mottled=field(u,v,21,35,s^0x7154)
    const micro=field(u,v,43,81,s^0x1649)
    const age=smooth((.67*broad+.24*mottled+.09*micro-.52)/.29)
    // Oxide film remains shallow. Fine satin machining tracks and subtle
    // streaks run along the long vertical card edge; exposed brass is smoother.
    const grain=(field(u,v,95,9,s^0x2a35)-.5)*.062
    const pitting=-Math.pow(micro,3)*age*.018
    const haze=(field(u,v,12,20,s^0x1e93)-.5)*.009
    relief[i]=grain*(1-.35*age)+pitting+haze
    tarnish[i]=age
  }
  const sample=(x:number,y:number)=>relief[wrap(y,height)*width+wrap(x,width)]
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x,j=i*4,age=tarnish[i],h=relief[i]
    // Measured-style yellow brass base, with olive-brown oxide and very
    // subdued warmth variation. A real normal map provides the light response.
    const mottling=field(x/width,y/height,28,16,s^0x2f71)-.5
    const tone=h*90+mottling*12
    rgba(albedo,j,mix(211,129,age)+tone,mix(179,130,age)+tone,mix(96,77,age)+tone)
    // Tarnish lowers effective conductor exposure and increases roughness.
    // Same age signal drives color, roughness and metalness.
    const r=mix(125,212,age)+mottling*10
    const m=mix(255,96,age)
    rgba(roughness,j,r,r,r);rgba(metalness,j,m,m,m)
    const dx=(sample(x-1,y)-sample(x+1,y))*width/18
    const dy=(sample(x,y-1)-sample(x,y+1))*height/36
    const l=Math.hypot(dx,dy,1)
    rgba(normal,j,(dx/l*.5+.5)*255,(dy/l*.5+.5)*255,(1/l*.5+.5)*255)
  }
  return {width,height,albedo,roughness,metalness,normal,tarnish}
}
function texture(data:Uint8Array,w:number,h:number,srgb=false){
  const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.RepeatWrapping
  t.generateMipmaps=true
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.needsUpdate=true;return t
}
// Bright diffuse studio fill preserves paper-like contrast for the printed
// dark ink; a long right strip reveals satin sheen without a mirror surface.
function studio(){
  const w=128,h=64,data=new Uint8Array(w*h*4)
  const d=(a:number,b:number)=>Math.min(Math.abs(a-b),1-Math.abs(a-b))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h
    const base=106+38*Math.sin(Math.PI*v)
    const key=105*Math.exp(-((d(u,.22)/.18)**4)-(((v-.30)/.22)**4))
    const strip=94*Math.exp(-((d(u,.72)/.07)**4)-(((v-.39)/.30)**4))
    const bounce=31*Math.exp(-((d(u,.47)/.22)**2)-(((v-.67)/.17)**2))
    const l=base+key+strip+bounce
    rgba(data,(y*w+x)*4,l*1.022,l,l*.96)
  }
  const env=new THREE.DataTexture(data,w,h,THREE.RGBAFormat)
  env.mapping=THREE.EquirectangularReflectionMapping;env.colorSpace=THREE.SRGBColorSpace
  env.minFilter=env.magFilter=THREE.LinearFilter;env.needsUpdate=true
  return env
}
const brass={
  kind:'material',id:'brass',title:'Aged brass',
  create(ctx){
    const p=buildBrassMaps(ctx.seed,ctx.mobile)
    const env=studio()
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:texture(p.albedo,p.width,p.height,true),
      metalness:.95,metalnessMap:texture(p.metalness,p.width,p.height),
      roughness:.63,roughnessMap:texture(p.roughness,p.width,p.height),
      normalMap:texture(p.normal,p.width,p.height),normalScale:new THREE.Vector2(.64,.64),
      anisotropy:.32,anisotropyRotation:Math.PI*.5,
      envMap:env,envMapIntensity:1.4
    })
    // Recently burnished edge exposes the underlying alloy, free of oxidation.
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#dbb65d',metalness:.97,roughness:.24,
      envMap:env,envMapIntensity:1.45
    })
    // Host core owns reachable textures/materials. No detached resources.
    return {surface,edge,ink:'#241a0a',accent:'#51391a',background:'#c2a65b'}
  }
} satisfies MaterialAsset
export default brass
