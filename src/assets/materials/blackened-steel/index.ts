import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/** Original, periodic gunmetal oxide microstructure; maps replace image downloads. */
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
const wrap = (v: number, n: number) => ((v % n) + n) % n
const smooth = (v: number) => v * v * (3 - 2 * v)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
function hash(x: number, y: number, seed: number): number {
  let n = Math.imul(x + 211, 0x9e3779b1) ^ Math.imul(y + 613, 0x85ebca6b) ^ seed
  n ^= n >>> 16; n = Math.imul(n, 0x7feb352d)
  n ^= n >>> 15; n = Math.imul(n, 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
function px(a: Uint8Array, i: number, r: number, g = r, b = r) {
  a[i] = Math.round(clamp(r, 0, 255))
  a[i + 1] = Math.round(clamp(g, 0, 255))
  a[i + 2] = Math.round(clamp(b, 0, 255))
  a[i + 3] = 255
}
function noise(u: number, v: number, w: number, h: number, seed: number) {
  const x = u * w, y = v * h, ix = Math.floor(x), iy = Math.floor(y)
  const a = smooth(x - ix), b = smooth(y - iy)
  return lerp(
    lerp(hash(wrap(ix,w),wrap(iy,h),seed), hash(wrap(ix+1,w),wrap(iy,h),seed), a),
    lerp(hash(wrap(ix,w),wrap(iy+1,h),seed), hash(wrap(ix+1,w),wrap(iy+1,h),seed), a), b
  )
}
function fields(u: number, v: number, seed: number, mobile: boolean) {
  const n = (sx: number, sy:number, salt:number) => noise(u,v,sx,sy,seed ^ salt)
  // Black oxide coats an uneven steel substrate, not a uniformly painted plate.
  const broad = n(5,5,0x8561), grain = n(19,21,0x2975), fine = n(49,53,0x115a)
  const oxide = clamp((broad * .57 + grain * .31 + fine * .12 - .24) / .54)
  const scale = mobile ? 64 : 128
  const micro = n(scale,scale,0x4a99) - .5
  // Worn, interrupted diagonal abrasion; periodic phase makes the seam continuous.
  const phase = (v + u * .5) * 40 + (n(8,8,0x0191)-.5)*.24
  const ridge = 1 - Math.min(1, Math.abs(phase - Math.round(phase)) * 12)
  const abrasion = ridge * ridge * smooth(clamp((n(14,11,0x7d1b) - .51) * 2.8))
  const relief = micro * .085 + (grain-.5)*.16 + (oxide-.5)*.08 - abrasion * .12
  return { oxide, abrasion, micro, relief }
}
export function blackenedSteelPixels(seed: number, mobile: boolean) {
  const width = mobile ? 128 : 256, height = width
  const size = width * height
  const albedo = new Uint8Array(size * 4)
  const roughness = new Uint8Array(size * 4)
  const metalness = new Uint8Array(size * 4)
  const normal = new Uint8Array(size * 4)
  const heights = new Float32Array(size)
  const s = seed | 0
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const f = fields(x/width,y/height,s,mobile), i = (y*width+x)*4
    heights[y*width+x] = f.relief
    const value = 112 - 45*f.oxide + 10*f.abrasion + f.micro*7
    // Blue/gray reflections appear where oxide is thin; warm undertones in oxidized islands.
    px(albedo,i,value-3+3*f.oxide,value+2,value+10-8*f.oxide)
    px(roughness,i,104+85*f.oxide-12*f.abrasion+f.micro*9)
    px(metalness,i,248-73*f.oxide+5*f.abrasion)
  }
  const sample=(x:number,y:number)=>heights[wrap(y,height)*width+wrap(x,width)]
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const dx=(sample(x-1,y)-sample(x+1,y))*.9, dy=(sample(x,y-1)-sample(x,y+1))*.9
    const l=Math.hypot(dx,dy,1)
    px(normal,(y*width+x)*4,255*(.5+.5*dx/l),255*(.5+.5*dy/l),255*(.5+.5/l))
  }
  return {width,height,albedo,roughness,metalness,normal}
}
function texture(pixels:Uint8Array,w:number,h:number,color=false) {
  const t = new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter=THREE.LinearMipmapLinearFilter
  t.magFilter=THREE.LinearFilter
  t.anisotropy=2
  t.needsUpdate=true
  return t
}
/** Small original studio reflection: soft cool key, warm bevel accent, dark flag separation. */
function environment(){
  const w=128,h=64,rgba=new Uint8Array(w*h*4)
  const dist=(a:number,b:number)=>Math.min(Math.abs(a-b),1-Math.abs(a-b))
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h
    const broad=Math.exp(-Math.pow(dist(u,.18)/.16,4)-Math.pow((v-.3)/.16,4))
    const rim=Math.exp(-Math.pow(dist(u,.71)/.055,4)-Math.pow((v-.44)/.17,4))
    const blueFill=Math.exp(-Math.pow(dist(u,.44)/.12,2)-Math.pow((v-.54)/.23,2))
    const base=23+Math.sin(Math.PI*v)*30
    px(rgba,(y*w+x)*4,base+broad*181+rim*200+blueFill*25,base+broad*182+rim*156+blueFill*45,base+broad*185+rim*109+blueFill*77)
  }
  const t=new THREE.DataTexture(rgba,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=THREE.SRGBColorSpace
  t.mapping=THREE.EquirectangularReflectionMapping
  t.minFilter=t.magFilter=THREE.LinearFilter
  t.needsUpdate=true
  return t
}

const blackenedSteel = {
  kind:'material',
  id:'blackened-steel',
  title:'Blackened steel',
  create(ctx){
    const p=blackenedSteelPixels(ctx.seed,ctx.mobile)
    const map=texture(p.albedo,p.width,p.height,true)
    const roughnessMap=texture(p.roughness,p.width,p.height)
    const metalnessMap=texture(p.metalness,p.width,p.height)
    const normalMap=texture(p.normal,p.width,p.height)
    const envMap=environment()
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#eaf0f8',map,roughnessMap,metalnessMap,normalMap,envMap,
      metalness:.98, roughness:.74, envMapIntensity:1.45, normalScale:new THREE.Vector2(.28,.28),
      clearcoat:.1,clearcoatRoughness:.48
    })
    // A machined chamfer interrupts the oxide and catches a warm specular rim.
    const edge=new THREE.MeshPhysicalMaterial({color:'#8997a2',metalness:.96,roughness:.25,envMap,envMapIntensity:1.32})
    return {surface,edge,ink:'#f0f5f8',accent:'#d6b279',background:'#18222b'}
  }
} satisfies MaterialAsset
export default blackenedSteel
