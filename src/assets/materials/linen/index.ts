import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(v:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
function hash(x:number,y:number,seed:number){let h=Math.imul(x+523,0x45d9f3b)^Math.imul(y+263,0x27d4eb2d)^seed;h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296}
function noise(x:number,y:number,seed:number){const i=Math.floor(x),j=Math.floor(y),s=smooth(x-i),t=smooth(y-j);return lerp(lerp(hash(i,j,seed),hash(i+1,j,seed),s),lerp(hash(i,j+1,seed),hash(i+1,j+1,seed),s),t)}
function rgba(a:Uint8Array,p:number,r:number,g=r,b=r){a[p]=Math.round(clamp(r,0,255));a[p+1]=Math.round(clamp(g,0,255));a[p+2]=Math.round(clamp(b,0,255));a[p+3]=255}
const threadCount=32
type Yarn={coverage:number;h:number;grain:number;rough:number}
/** Long flax fibres are relatively straight, low bulk and occasionally thicken
 * into soft elongated slubs. Warp and weft interlace alternately; their raised
 * crowns generate the microrelief instead of a printed crosshatch. */
function flaxYarn(across:number,along:number,i:number,seed:number,warp:boolean,upper:boolean,cross:number):Yarn{
  const s=seed^Math.imul(i+19,21929)^(warp?0xc197:0xb214)
  const slub=smooth((noise(along*11.5,1,s)-.58)*3.7)
  const wander=.020*Math.sin(along*36+hash(i,0,s)*6.28)+.010*(noise(along*42,3,s)-.5)
  const radius=.435+(hash(i,1,s)-.5)*.039+slub*.041
  const d=Math.abs(across-wander)/radius
  const coverage=smooth((1.06-d)/.24)
  const crown=Math.sqrt(Math.max(0,1-clamp(d)**2))
  // Spun flax has long coherent glints, not the high-frequency fluffy cotton twists.
  const strands=.5+.5*Math.sin((across*6.5+noise(along*9,across*2,s)*.45)*Math.PI*2)
  const fine=noise(across*22,along*25,s^0x7612)
  const h=.036+.062*crown+(upper?.052:-.05)*cross+.016*slub+(strands-.5)*.011+(fine-.5)*.008
  const grain=(hash(i,4,s)-.5)*12+(strands-.5)*7+(fine-.5)*9+slub*5-(upper?0:11*cross)-smooth((d-.73)/.27)*9
  return {coverage,h,grain,rough:187+(fine-.5)*23+slub*9+smooth((d-.66)/.34)*18}
}
export type LinenMaps={size:number;color:Uint8Array;normal:Uint8Array;roughness:Uint8Array;height:Float32Array;layer:Uint8Array;crossing:Uint8Array}
/** Generate fine flax weave, individual slub variation, a narrow pressed
 * selvage and correlated colour, height/normal and dry sheen roughness. */
export function linenMaps(seed:number,mobile:boolean):LinenMaps{
  const size=mobile?128:256,n=size*size
  const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4),height=new Float32Array(n),layer=new Uint8Array(n),crossing=new Uint8Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,gx=u*threadCount,gy=v*threadCount,ix=Math.floor(gx),iy=Math.floor(gy),dx=gx-ix-.5,dy=gy-iy-.5
    const warpUp=((ix+iy)&1)===0
    const warp=flaxYarn(dx,v,ix,seed,true,warpUp,Math.cos(dy*Math.PI)**2)
    const weft=flaxYarn(dy,u,iy,seed,false,!warpUp,Math.cos(dx*Math.PI)**2)
    const top=warpUp?warp:weft,under=warpUp?weft:warp
    const broad=(noise(u*8,v*10,seed^0x83)-.5)*6
    // Both thread directions use different natural flax lots, with the
    // narrow compressed selvage subtly densifying the surface at each edge.
    const edgeDistance=Math.min(u,v,1-u,1-v)
    const hem=1-smooth((Math.abs(edgeDistance-.019)-.004)/.012)
    const base=191+broad
    const underTone=225+under.grain+(warpUp?-2:2)+broad
    const topTone=227+top.grain+(warpUp?2:-2)+broad
    const tint=lerp(lerp(base,underTone,under.coverage),topTone,top.coverage)+hem*3
    const z=lerp(lerp(-.016,under.h,under.coverage),top.h,top.coverage)*(1-.40*hem)
    const rough=lerp(lerp(239,under.rough,under.coverage),top.rough,top.coverage)-hem*9
    const p=y*size+x
    rgba(color,p*4,tint,tint*.958-1,tint*.878-2)
    rgba(roughness,p*4,rough);height[p]=z
    layer[p]=top.coverage>.5?(warpUp?1:2):under.coverage>.5?(warpUp?2:1):0
    crossing[p]=(warp.coverage>.85&&weft.coverage>.85)?1:0
  }
  const h=(x:number,y:number)=>height[clamp(y,0,size-1)*size+clamp(x,0,size-1)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const scale=1.65*size/128
    const dx=(h(x-1,y)-h(x+1,y))*scale,dy=(h(x,y-1)-h(x,y+1))*scale,len=Math.hypot(dx,dy,1)
    rgba(normal,(y*size+x)*4,127.5*(1+dx/len),127.5*(1+dy/len),127.5*(1+1/len))
  }
  return {size,color,normal,roughness,height,layer,crossing}
}
function edgeMaps(seed:number,mobile:boolean){
  const size=mobile?64:128,color=new Uint8Array(size*size*4),bump=new Uint8Array(color.length)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    const end=.5+.5*Math.cos((u*29+noise(u*12,v*4,seed)*.70)*Math.PI*2)
    const filament=(noise(u*77,v*18,seed^0x761)-.5)*15
    const seam=smooth((Math.abs(v-.50)-.10)/.32)
    const tint=196+end*28+filament+seam*8
    rgba(color,(y*size+x)*4,tint,tint*.95,tint*.88)
    rgba(bump,(y*size+x)*4,125+end*61+filament*2+seam*8)
  }
  return {size,color,bump}
}
function texture(bytes:Uint8Array,size:number,srgb=false){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const linen={
  kind:'material',id:'linen',title:'Linen',
  create(ctx){
    const m=linenMaps(ctx.seed,ctx.mobile),e=edgeMaps(ctx.seed^0x7528,ctx.mobile)
    const surface=new THREE.MeshPhysicalMaterial({map:texture(m.color,m.size,true),normalMap:texture(m.normal,m.size),roughnessMap:texture(m.roughness,m.size),normalScale:new THREE.Vector2(.63,.63),metalness:0,roughness:1,ior:1.47,specularIntensity:.26,sheen:.39,sheenColor:new THREE.Color('#f7edda'),sheenRoughness:.78,envMapIntensity:.35})
    const edge=new THREE.MeshPhysicalMaterial({map:texture(e.color,e.size,true),bumpMap:texture(e.bump,e.size),bumpScale:.012,metalness:0,roughness:.89,ior:1.47,specularIntensity:.22,sheen:.19,sheenColor:new THREE.Color('#f4e8d3'),sheenRoughness:.86})
    return {surface,edge,ink:'#2a231a',accent:'#54432e',background:'#ece0c8'}
  }
} satisfies MaterialAsset
export default linen
