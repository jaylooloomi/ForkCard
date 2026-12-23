import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp = (x:number, a=0, b=1) => Math.max(a,Math.min(b,x))
const lerp = (a:number,b:number,t:number) => a+(b-a)*t
const smooth = (x:number) => {const t=clamp(x);return t*t*(3-2*t)}
function hash(x:number,y:number,seed:number){
  let n=Math.imul(x+131,0x7feb352d)^Math.imul(y+7919,0x846ca68b)^seed
  n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>15),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}
function noise(x:number,y:number,seed:number){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j)
  return lerp(lerp(hash(i,j,seed),hash(i+1,j,seed),u),lerp(hash(i,j+1,seed),hash(i+1,j+1,seed),u),v)
}
function rgba(bytes:Uint8Array,k:number,r:number,g=r,b=r){
  bytes[k]=Math.round(clamp(r,0,255));bytes[k+1]=Math.round(clamp(g,0,255));bytes[k+2]=Math.round(clamp(b,0,255));bytes[k+3]=255
}
function yarn(d:number,t:number,thread:number,seed:number,warp:boolean,up:boolean,cross:number,washed:number){
  const s=seed^Math.imul(thread+31,0x7f4a7c15)^(warp?0xa71f2:0x5abc1)
  const variation=noise(t*17,thread,s), w=.425+(variation-.5)*.06
  const offset=.018*Math.sin(t*75+hash(thread,1,s)*6.28)
  const radius=Math.abs(d-offset)/w, coverage=smooth((1.045-radius)/.23)
  const crown=Math.sqrt(Math.max(0,1-clamp(radius)**2))
  const cotton=noise((d+.5)*34,t*122,s^0x351e)-.5
  const twist=Math.sin((d*3.1+t*64+hash(thread,2,s))*Math.PI*2)
  const fuzz=smooth((noise((d+.5)*37,t*211,s^0x916)-.67)*3)*smooth((radius-.48)*2)
  const shade=(hash(thread,4,s)-.5)*11+cotton*17+twist*4+fuzz*9
  const shoulder=smooth((radius-.63)*2.3), compression=(up?1:-1)*cross
  const z=.072+crown*.095+compression*.071+(variation-.5)*.02+cotton*.011+twist*.006
  // Indigo-dyed lengthwise yarn carries a lightened core where abrasion has
  // exposed cotton; undyed crosswise yarn is natural ivory.
  const dye=washed*18+fuzz*13-shoulder*9+shade
  const tint=warp ? [107+dye,145+dye*.9,183+dye*.75] : [224+shade-washed*4,226+shade-washed*3,216+shade]
  const shadow=up?1:1-.10*cross
  const r=Math.max(94,tint[0]*shadow),g=Math.max(130,tint[1]*shadow),b=Math.max(166,tint[2]*shadow)
  return {coverage,z,r,g,b,rough:warp?222+cotton*17+washed*10:233+cotton*15}
}

export type DenimField={size:number; color:Uint8Array; normal:Uint8Array; roughness:Uint8Array; height:Float32Array; layer:Uint8Array; crossing:Uint8Array}
/** Authentic right-hand 3/1 twill: each dyed warp passes above three
 * ivory wefts, then beneath one. Adjacent warp ends offset one pick, making
 * diagonal twill ribs; yarn profiles and their occlusion share the height,
 * dye and roughness fields rather than printing a decorative stripe. */
export function denimMaps(seed:number,mobile:boolean):DenimField{
  const size=mobile?128:256,n=size*size,threads=16
  const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4),height=new Float32Array(n),layer=new Uint8Array(n),crossing=new Uint8Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,gx=u*threads,gy=v*threads,ix=Math.floor(gx),iy=Math.floor(gy),dx=gx-ix-.5,dy=gy-iy-.5
    const warpUp=((ix-iy)&3)!==0
    const wear=smooth((noise(u*3.4,v*4.6,seed^0x68d)-.34)*1.7)
    const warp=yarn(dx,v,ix,seed,true,warpUp,Math.cos(dy*Math.PI)**2,wear)
    const weft=yarn(dy,u,iy,seed,false,!warpUp,Math.cos(dx*Math.PI)**2,wear)
    const above=warpUp?warp:weft,below=warpUp?weft:warp
    // Opaque compressed fabric behind the minute inter-yarn openings.
    let r=96,g=131,b=168,z=-.015,rough=251
    for(const strand of [below,above]){
      r=lerp(r,strand.r,strand.coverage);g=lerp(g,strand.g,strand.coverage);b=lerp(b,strand.b,strand.coverage)
      z=lerp(z,strand.z,strand.coverage);rough=lerp(rough,strand.rough,strand.coverage)
    }
    const k=y*size+x,p=k*4
    rgba(color,p,r,g,b);rgba(roughness,p,rough);height[k]=z
    layer[k]=above.coverage>=.55?(warpUp?1:2):below.coverage>.55?(warpUp?2:1):0
    crossing[k]=warp.coverage>.88&&weft.coverage>.88?1:0
  }
  const sample=(x:number,y:number)=>height[clamp(y,0,size-1)*size+clamp(x,0,size-1)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const s=2.7*size/128,dx=(sample(x-1,y)-sample(x+1,y))*s,dy=(sample(x,y-1)-sample(x,y+1))*s,l=Math.hypot(dx,dy,1)
    rgba(normal,(y*size+x)*4,127.5*(1+dx/l),127.5*(1+dy/l),127.5*(1+1/l))
  }
  return {size,color,normal,roughness,height,layer,crossing}
}
/** Compressed cut edge: alternating indigo and un-dyed cotton laminations
 * with exposed pale yarn ends, fuzz and a subtle thickness seam. */
function edgeMaps(seed:number,mobile:boolean){
  const size=mobile?64:128,color=new Uint8Array(size*size*4),bump=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    const row=Math.floor(v*5),dy=v*5-row-.5,dx=((u*26+row*.5)%1)-.5
    const bundle=smooth((.65-Math.hypot(dx*1.8,dy*1.5))/.4)
    const grain=(noise(u*127,v*43,seed)-.5)*22
    const r=lerp(87,209,bundle*(row%2===1?.83:.40))+grain
    const g=lerp(122,218,bundle*(row%2===1?.83:.40))+grain
    const b=lerp(163,211,bundle*(row%2===1?.83:.40))+grain
    rgba(color,(y*size+x)*4,r,g,b)
    rgba(bump,(y*size+x)*4,88+bundle*118+grain-smooth((Math.abs(dy)-.36)*8)*22)
  }
  return {size,color,bump}
}
function tex(bytes:Uint8Array,size:number,srgb=false){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true;return t
}
const denim={
  kind:'material',id:'denim',title:'Denim',
  create(ctx){
    const f=denimMaps(ctx.seed,ctx.mobile),e=edgeMaps(ctx.seed^0x347c,ctx.mobile)
    const surface=new THREE.MeshPhysicalMaterial({
      map:tex(f.color,f.size,true),normalMap:tex(f.normal,f.size),roughnessMap:tex(f.roughness,f.size),
      normalScale:new THREE.Vector2(.85,.85),metalness:0,roughness:1,ior:1.46,specularIntensity:.2,
      sheen:.28,sheenColor:new THREE.Color('#cfdeea'),sheenRoughness:.86,envMapIntensity:.28
    })
    const edge=new THREE.MeshPhysicalMaterial({map:tex(e.color,e.size,true),bumpMap:tex(e.bump,e.size),bumpScale:.018,
      metalness:0,roughness:.95,ior:1.46,specularIntensity:.17,sheen:.17,sheenColor:'#dce2ef',sheenRoughness:.92})
    return {surface,edge,ink:'#0b1420',accent:'#142d46',background:'#9bb5cd'}
  }
} satisfies MaterialAsset
export default denim
