import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(x:number,l=0,h=1)=>Math.max(l,Math.min(h,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(x:number)=>{const t=clamp(x);return t*t*(3-2*t)}
const hash=(x:number,y:number,seed:number)=>{let v=Math.imul(x+741,0x45d9f3b)^Math.imul(y+183,0x27d4eb2d)^seed;v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return ((v^(v>>>16))>>>0)/4294967296}
function noise(x:number,y:number,seed:number){const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);return mix(mix(hash(i,j,seed),hash(i+1,j,seed),a),mix(hash(i,j+1,seed),hash(i+1,j+1,seed),a),b)}
function rgba(out:Uint8Array,idx:number,r:number,g=r,b=r){out[idx]=clamp(Math.round(r),0,255);out[idx+1]=clamp(Math.round(g),0,255);out[idx+2]=clamp(Math.round(b),0,255);out[idx+3]=255}

const TOW_COUNT=16
type Tow={opacity:number;height:number;varnish:number;shade:number;roughness:number}
/**
 * Flattened multifilament tow; it bends up and down across alternate crossing
 * points. The wide, elliptical yarn cross section distinguishes resin-bound
 * aramid from coarse, rounded cotton yarn or fine twilled carbon fibre.
 */
function aramidTow(across:number,along:number,num:number,seed:number,warp:boolean,over:boolean,cross:number):Tow{
  const s=seed^Math.imul(num+47,0x10203)^(warp?0x1234:0x83ab)
  const bow=.016*Math.sin(along*31+hash(num,0,s)*Math.PI*2)+.006*(noise(along*54,1,s)-.5)
  const width=.429+(hash(num,3,s)-.5)*.023+.012*(noise(along*8,0,s)-.5)
  const q=Math.abs(across-bow)/width
  const opacity=smooth((1.045-q)/.16)
  const crown=Math.pow(Math.max(0,1-clamp(q)**2),.42)
  const filament=.5+.5*Math.sin(Math.PI*2*((across-bow)*15+noise(across*9,along*8,s)*.25))
  const micro=noise(across*25,along*52,s^0x77)
  const varnish=smooth((noise(across*7,along*23,s^0x583)-.53)*2.1)*.40
  const h=.024+.047*crown+(over?.061:-.047)*cross+(.004+.004*(1-varnish))*(filament-.5)+.007*(micro-.5)
  const shade=(hash(num,1,s)-.5)*11+(filament-.5)*9+(micro-.5)*7+varnish*6-(over?0:18*cross)-smooth((q-.66)/.34)*16
  return {opacity,height:h,varnish,shade,roughness:154-56*varnish+(micro-.5)*23+smooth((q-.74)/.26)*26}
}
export type AramidWeaveMaps={size:number;color:Uint8Array;normal:Uint8Array;roughness:Uint8Array;anisotropy:Uint8Array;height:Float32Array;layer:Uint8Array;crossings:Uint8Array}
/** Woven structure and map correlation are entirely original and deterministic. */
export function aramidWeaveMaps(seed:number,mobile:boolean):AramidWeaveMaps{
 const size=mobile?128:256,n=size*size
 const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4),anisotropy=new Uint8Array(n*4),height=new Float32Array(n),layer=new Uint8Array(n),crossings=new Uint8Array(n)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size,gx=u*TOW_COUNT,gy=v*TOW_COUNT,ix=Math.floor(gx),iy=Math.floor(gy),dx=gx-ix-.5,dy=gy-iy-.5
  const warpUp=((ix+iy)&1)===0
  const w=aramidTow(dx,v,ix,seed,true,warpUp,Math.cos(dy*Math.PI)**2)
  const f=aramidTow(dy,u,iy,seed,false,!warpUp,Math.cos(dx*Math.PI)**2)
  const top=warpUp?w:f,under=warpUp?f:w
  const broad=(noise(u*8,v*10,seed^0xb49)-.5)*8
  const resinT=169+broad
  const underT=212+under.shade+broad
  const topT=224+top.shade+broad+(warpUp?2:-2)
  const amber=mix(mix(resinT,underT,under.opacity),topT,top.opacity)
  const p=y*size+x,idx=p*4
  rgba(color,idx,amber,amber*.85+8,amber*.32+20)
  rgba(roughness,idx,mix(mix(212,under.roughness,under.opacity),top.roughness,top.opacity))
  height[p]=mix(mix(-.021,under.height,under.opacity),top.height,top.opacity)
  layer[p]=top.opacity>.5?(warpUp?1:2):under.opacity>.5?(warpUp?2:1):0
  crossings[p]=w.opacity>.87&&f.opacity>.87?1:0
  // Three's anisotropy tangent vector is encoded in R/G. Horizontal
  // weft and vertical warp use separate real directions; resin is isotropic.
  rgba(anisotropy,idx,layer[p]===1?128:255,layer[p]===1?255:128,layer[p]===0?0:Math.round(235*(1-top.varnish*.5)))
 }
 const h=(x:number,y:number)=>height[clamp(y,0,size-1)*size+clamp(x,0,size-1)]
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const scale=2.05*size/128
  const dx=(h(x-1,y)-h(x+1,y))*scale,dy=(h(x,y-1)-h(x,y+1))*scale,L=Math.hypot(dx,dy,1)
  rgba(normal,(y*size+x)*4,127.5*(1+dx/L),127.5*(1+dy/L),127.5*(1+1/L))
 }
 return {size,color,normal,roughness,anisotropy,height,layer,crossings}
}
/** A cut laminate shows compressed, alternating amber layers and fine tow ends. */
function edgeMaps(seed:number,mobile:boolean){
 const size=mobile?64:128,color=new Uint8Array(size*size*4),bump=new Uint8Array(color.length)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size,v=(y+.5)/size
  const layer=.5+.5*Math.cos(Math.PI*2*(v*7+noise(u*7,v*4,seed)*.16))
  const ends=.5+.5*Math.sin(Math.PI*2*(u*36+noise(u*31,v*7,seed^0x43)*.35))
  const resin=smooth((noise(u*16,v*8,seed^0xa13)-.58)*3)
  const tint=175+layer*33+ends*10-resin*13
  rgba(color,(y*size+x)*4,tint,tint*.86,tint*.40+7)
  rgba(bump,(y*size+x)*4,112+layer*77+ends*18-resin*13)
 }
 return{size,color,bump}
}
function texture(data:Uint8Array,size:number,srgb=false){
 const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
 t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
 t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
 t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true
 return t
}
const aramidWeave={
 kind:'material',id:'kevlar-weave',title:'Aramid weave',
 create(ctx){
  const m=aramidWeaveMaps(ctx.seed,ctx.mobile),e=edgeMaps(ctx.seed^0x6a3,ctx.mobile)
  const surface=new THREE.MeshPhysicalMaterial({map:texture(m.color,m.size,true),normalMap:texture(m.normal,m.size),roughnessMap:texture(m.roughness,m.size),anisotropyMap:texture(m.anisotropy,m.size),normalScale:new THREE.Vector2(.65,.65),metalness:0,roughness:1,ior:1.53,specularIntensity:.47,anisotropy:.72,clearcoat:.19,clearcoatRoughness:.5,sheen:.21,sheenColor:new THREE.Color('#f7d87c'),sheenRoughness:.64})
  const edge=new THREE.MeshPhysicalMaterial({map:texture(e.color,e.size,true),bumpMap:texture(e.bump,e.size),bumpScale:.016,metalness:0,roughness:.57,ior:1.53,specularIntensity:.38,clearcoat:.11,clearcoatRoughness:.59})
  return{surface,edge,ink:'#241a0b',accent:'#473218',background:'#e5c779'}
 }
} satisfies MaterialAsset
export default aramidWeave

