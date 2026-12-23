import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t)}
function hash(x:number,y:number,seed:number){
  let h=Math.imul(x+19,0x9e3779b1)^Math.imul(y+71,0x85ebca77)^seed
  h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function noise(x:number,y:number,s:number){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j)
  return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v)
}
function rgba(a:Uint8Array,i:number,r:number,g=r,b=r){
  a[i]=Math.round(clamp(r,0,255));a[i+1]=Math.round(clamp(g,0,255));a[i+2]=Math.round(clamp(b,0,255));a[i+3]=255
}
export type CarbonField={size:number;color:Uint8Array;normal:Uint8Array;rough:Uint8Array;anisotropy:Uint8Array;height:Float32Array;top:Uint8Array;crossing:Uint8Array}
/** Woven 2/2 right-hand twill: adjacent tows are phase-shifted by one pick.
 * Each UD tow runs continuously over two and under two transverse tows.
 * The same geometry determines relief, optical fibre direction, resin gutters,
 * pigment and roughness, rather than stamping a checkerboard texture. */
function tow(d:number,along:number,thread:number,seed:number,up:boolean,warp:boolean,n:number){
  const s=seed^Math.imul(thread+11,0x27d4eb2d)^(warp?0x7a519:0x34b96)
  const width=.469+(noise(along*11,thread,s)-.5)*.03
  const offset=.009*Math.sin(along*47+hash(thread,0,s)*6.283)
  const q=Math.abs(d-offset)/width,coverage=smooth((1.025-q)/.15)
  const crown=Math.sqrt(Math.max(0,1-clamp(q)**2))
  // Flattened elliptical filament bundle; direction is continuous along a tow.
  const phase=(d+offset+.5)*n+hash(thread,3,s)
  const filament=.5+.5*Math.cos(phase*Math.PI*2)
  const threadNoise=(noise((d+.5)*45,along*75,s)-.5)
  const topography=.055+.092*crown+(up?.082:-.037)+.007*filament+.009*threadNoise
  const gloss=crown*.68+filament*.32
  // Pitch black carbon under clear resin with restrained graphite highlights.
  const shade=(warp?32:42)+(hash(thread,2,s)-.5)*9+gloss*21+threadNoise*8
  return {coverage,z:topography,shade,rough:mix(116,79,gloss)+(up?0:18)}
}
export function carbonMaps(seed:number,mobile:boolean):CarbonField{
  const size=mobile?256:512,count=size*size,threads=16
  const color=new Uint8Array(count*4),normal=new Uint8Array(count*4),rough=new Uint8Array(count*4),anisotropy=new Uint8Array(count*4)
  const height=new Float32Array(count),top=new Uint8Array(count),crossing=new Uint8Array(count)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,gx=u*threads,gy=v*threads,ix=Math.floor(gx),iy=Math.floor(gy),dx=gx-ix-.5,dy=gy-iy-.5
    const warpUp=((ix-iy)&3)<2
    const w=tow(dx,v,ix,seed,warpUp,true,mobile?7:12),f=tow(dy,u,iy,seed,!warpUp,false,mobile?7:12)
    const a=warpUp?w:f,b=warpUp?f:w
    let tone=23,z=.015,r=130
    for(const q of [b,a]){tone=mix(tone,q.shade,q.coverage);z=mix(z,q.z,q.coverage);r=mix(r,q.rough,q.coverage)}
    const i=y*size+x,j=i*4
    const layer=a.coverage>.56?(warpUp?1:2):b.coverage>.56?(warpUp?2:1):0
    top[i]=layer;crossing[i]=w.coverage>.92&&f.coverage>.92?1:0
    height[i]=z
    rgba(color,j,tone*.95,tone,tone*1.04)
    rgba(rough,j,r)
    // Anisotropic tangent vector follows the exposed tow. Blue controls strength.
    rgba(anisotropy,j,layer===2?255:128,layer===1?255:128,layer===0?0:222)
  }
  const sample=(x:number,y:number)=>height[clamp(y,0,size-1)*size+clamp(x,0,size-1)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const scale=1.34*size/256
    const dx=(sample(x-1,y)-sample(x+1,y))*scale,dy=(sample(x,y-1)-sample(x,y+1))*scale,l=Math.hypot(dx,dy,1)
    rgba(normal,(y*size+x)*4,127.5*(1+dx/l),127.5*(1+dy/l),127.5*(1+1/l))
  }
  return {size,color,normal,rough,anisotropy,height,top,crossing}
}
function edgeMaps(seed:number,mobile:boolean){
  const size=mobile?64:128,color=new Uint8Array(size*size*4),bump=new Uint8Array(size*size*4)
  // Eight alternating unidirectional plies with resin seams, long and
  // cross-cut filaments repeated along the polished laminated edge.
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,ply=Math.floor(v*8),dy=v*8-ply-.5
    const seam=smooth((Math.abs(dy)-.34)*7)
    const fibre=ply%2?noise(u*62,ply*3.4,seed):.5+.5*Math.cos(u*12.566+hash(ply,2,seed)*6.28)
    const grit=(noise(u*71,v*41,seed^0x719be)-.5)*6
    const gray=mix(22+31*fibre,55,seam)+grit
    rgba(color,(y*size+x)*4,gray*.96,gray,gray*1.045)
    rgba(bump,(y*size+x)*4,125+fibre*32-seam*43+grit)
  }
  return {size,color,bump}
}
function texture(bytes:Uint8Array,w:number,h=w,srgb=false){
  const t=new THREE.DataTexture(bytes,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.generateMipmaps=true
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.anisotropy=2;t.needsUpdate=true;return t
}
function studio(){
  // Synthetic neutral stripboxes emphasize anisotropic tow highlights and
  // the thin-polished epoxy skin; shared between face and cut laminate.
  const w=128,h=64,bytes=new Uint8Array(w*h*4)
  const dx=(a:number,b:number)=>Math.min(Math.abs(a-b),1-Math.abs(a-b))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h
    const strip=(c:number,s:number,t:number,p:number)=>Math.exp(-((dx(u,c)/s)**4)-(((v-p)/t)**4))
    const q=39+17*Math.sin(v*Math.PI)+140*strip(.22,.065,.28,.48)+109*strip(.73,.055,.4,.35)
    rgba(bytes,(y*w+x)*4,q*.98,q,q*1.025)
  }
  const t=texture(bytes,w,h,true);t.mapping=THREE.EquirectangularReflectionMapping
  return t
}
const carbon={
  kind:'material',id:'carbon-fiber',title:'Carbon fiber',
  create(ctx){
    const f=carbonMaps(ctx.seed,ctx.mobile),e=edgeMaps(ctx.seed^0x946a11,ctx.mobile),env=studio()
    const surface=new THREE.MeshPhysicalMaterial({
      map:texture(f.color,f.size,f.size,true),
      normalMap:texture(f.normal,f.size),normalScale:new THREE.Vector2(.72,.72),
      roughnessMap:texture(f.rough,f.size),roughness:.86,
      anisotropyMap:texture(f.anisotropy,f.size),anisotropy:.76,anisotropyRotation:0,
      metalness:.32,ior:1.53,specularIntensity:.55,clearcoat:.83,clearcoatRoughness:.19,
      envMap:env,envMapIntensity:.77
    })
    const edge=new THREE.MeshPhysicalMaterial({
      map:texture(e.color,e.size,e.size,true),bumpMap:texture(e.bump,e.size),bumpScale:.014,
      color:0xffffff,metalness:.12,ior:1.53,roughness:.38,clearcoat:.52,clearcoatRoughness:.24,envMap:env,envMapIntensity:.61
    })
    return {surface,edge,ink:'#f3f5fa',accent:'#b8dbe5',background:'#24272b'}
  }
} satisfies MaterialAsset
export default carbon

