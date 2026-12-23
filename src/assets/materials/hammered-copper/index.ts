import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/**
 * A small hand-hammered copper plate, with irregular overlapping shallow
 * bowls rather than a repeating mesh of perfect circles. Generates albedo,
 * roughness and tangent-space normal from the same periodic deformation.
 * Original procedural textures; no network data, DOM or external images.
 */
const clamp = (v: number, min=0, max=1) => Math.max(min, Math.min(max,v))
const wrap = (v:number,n:number) => ((v%n)+n)%n
const smooth = (v:number) => { const x=clamp(v); return x*x*(3-2*x) }
const lerp = (a:number,b:number,t:number) => a+(b-a)*t
function hash(x:number,y:number,s:number) {
  let n = Math.imul(x+1509,0x27d4eb2d)^Math.imul(y+621,0x85ebca6b)^s
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
}
function noise(u:number,v:number,sx:number,sy:number,s:number) {
  const x=u*sx,y=v*sy,ix=Math.floor(x),iy=Math.floor(y)
  const fx=smooth(x-ix),fy=smooth(y-iy)
  return lerp(lerp(hash(wrap(ix,sx),wrap(iy,sy),s),hash(wrap(ix+1,sx),wrap(iy,sy),s),fx),
    lerp(hash(wrap(ix,sx),wrap(iy+1,sy),s),hash(wrap(ix+1,sx),wrap(iy+1,sy),s),fx),fy)
}
function rgba(a:Uint8Array,i:number,r:number,g:number,b:number) {
  a[i]=Math.round(clamp(r,0,255));a[i+1]=Math.round(clamp(g,0,255));a[i+2]=Math.round(clamp(b,0,255));a[i+3]=255
}

type Dent = { x:number;y:number;rx:number;ry:number;cos:number;sin:number;depth:number }
function dents(cols:number,rows:number,seed:number) {
  const out:Dent[]=[]
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) {
    const a=hash(x,y,seed^0x5da1)*Math.PI
    out.push({
      x:.5+(hash(x,y,seed^0x897b)-.5)*.78,
      y:.5+(hash(x,y,seed^0x2d61)-.5)*.78,
      rx:.64+hash(x,y,seed^0x3d81)*.32,
      ry:.55+hash(x,y,seed^0x5691)*.31,
      cos:Math.cos(a),sin:Math.sin(a),
      depth:.54+hash(x,y,seed^0x981a)*.46
    })
  }
  return out
}
export function buildHammeredCopperPixels(seed:number,mobile:boolean,aspect=.57) {
  const width=mobile?128:256,height=mobile?256:512
  // Hammer mark diameter tracks physical aspect, not texture pixel aspect.
  const cols=Math.round(clamp(18*aspect,9,26)), rows=18
  const sites=dents(cols,rows,seed|0)
  const field = new Float32Array(width*height)
  const dentMask = new Float32Array(field.length)
  const oxide = new Float32Array(field.length)
  function evaluate(u:number,v:number) {
    const gx=u*cols, gy=v*rows, ix=Math.floor(gx), iy=Math.floor(gy)
    let deepest=0,second=0
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
      const cx=ix+dx,cy=iy+dy
      const s=sites[wrap(cy,rows)*cols+wrap(cx,cols)]
      const vx=gx-(cx+s.x),vy=gy-(cy+s.y)
      const ex=(vx*s.cos-vy*s.sin)/s.rx
      const ey=(vx*s.sin+vy*s.cos)/s.ry
      const z=clamp(1-ex*ex-ey*ey)
      // Rounded shallow bowl with zero slope at exterior rim.
      const bowl=s.depth*z*z
      if(bowl>deepest){second=deepest;deepest=bowl}
      else if(bowl>second)second=bowl
    }
    // Ridges overlap softly at neighboring strikes, subtly fractured valleys.
    return deepest+.21*second
  }
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const i=y*width+x,u=x/width,v=y/height
    const d=evaluate(u,v)
    const ripple=noise(u,v,29,36,seed^0x734b)-.5
    const polish=noise(u,v,53,89,seed^0xa437)-.5
    field[i]=-d+.022*ripple+.008*polish
    dentMask[i]=d
    oxide[i]=.62*noise(u,v,6,11,seed^0x9e37)+.38*noise(u,v,21,36,seed^0xa281)
  }
  const albedo=new Uint8Array(field.length*4),roughness=new Uint8Array(albedo.length),normal=new Uint8Array(albedo.length)
  const sample=(x:number,y:number) => field[wrap(y,height)*width+wrap(x,width)]
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const i=y*width+x,j=i*4,d=dentMask[i],o=oxide[i]-.5
    // Rose-brown copper, very subtle oxidized color; actual highlight geometry
    // is supplied by the normals, never painted fake circular highlights.
    rgba(albedo,j,194+16*d+18*o,110+13*d+17*o,76+8*d+13*o)
    // Hammer depressions compress/burnish copper; lifted ridges remain rougher.
    const r=210-52*d+14*o
    rgba(roughness,j,r,r,r)
    // Physically correlated relief and tangent normal. Scale by resolution so
    // phone/desktop normals describe identical shallow depths.
    const dx=(sample(x-1,y)-sample(x+1,y))*width/52
    const dy=(sample(x,y-1)-sample(x,y+1))*height/92
    const L=Math.hypot(dx,dy,1)
    rgba(normal,j,(dx/L*.5+.5)*255,(dy/L*.5+.5)*255,(1/L*.5+.5)*255)
  }
  return {width,height,albedo,roughness,normal,field,dentMask}
}
function texture(data:Uint8Array,w:number,h:number,color=false) {
  const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.RepeatWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
function studio() {
  const w=128,h=64,pixels=new Uint8Array(w*h*4)
  const dist=(a:number,b:number) => Math.min(Math.abs(a-b),1-Math.abs(a-b))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const u=(x+.5)/w,v=(y+.5)/h
    const key=Math.exp(-((dist(u,.15)/.095)**4)-(((v-.33)/.14)**4))
    const strip=Math.exp(-((dist(u,.70)/.11)**4)-(((v-.43)/.19)**4))
    const rim=Math.exp(-((dist(u,.47)/.05)**4)-(((v-.20)/.075)**4))
    const ambient=47+32*Math.sin(v*Math.PI)
    const light=ambient+174*key+58*strip+135*rim
    rgba(pixels,(y*w+x)*4,light+5,light,light-4)
  }
  const t=new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.mapping=THREE.EquirectangularReflectionMapping
  t.colorSpace=THREE.SRGBColorSpace;t.minFilter=t.magFilter=THREE.LinearFilter
  t.needsUpdate=true
  return t
}

const copper = {
  kind:'material', id:'hammered-copper', title:'Hammered copper',
  create(ctx) {
    const p=buildHammeredCopperPixels(ctx.seed,ctx.mobile,Math.abs(ctx.width/Math.max(ctx.height,.01)))
    const map=texture(p.albedo,p.width,p.height,true)
    const roughnessMap=texture(p.roughness,p.width,p.height)
    const normalMap=texture(p.normal,p.width,p.height)
    const envMap=studio()
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#fff5ed',map,metalness:.94,roughness:.48,roughnessMap,
      normalMap,normalScale:new THREE.Vector2(.88,.88),envMap,
      envMapIntensity:1.52,clearcoat:.13,clearcoatRoughness:.35
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#bf714e',metalness:.93,roughness:.3,envMap,envMapIntensity:1.32
    })
    // Reachable texture/material disposal belongs to host core.
    return {surface,edge,ink:'#fff8ef',accent:'#ffe4bb',background:'#4d271b'}
  }
} satisfies MaterialAsset
export default copper
