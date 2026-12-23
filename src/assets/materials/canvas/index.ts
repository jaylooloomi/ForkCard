import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const cap=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(x:number)=>{const t=cap(x);return t*t*(3-2*t)}
function rand(i:number,j:number,s:number){let h=Math.imul(i+917,0x45d9f3b)^Math.imul(j+2309,0x27d4eb2d)^s;h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296}
function noise(x:number,y:number,s:number){const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);return mix(mix(rand(i,j,s),rand(i+1,j,s),a),mix(rand(i,j+1,s),rand(i+1,j+1,s),a),b)}
function rgba(a:Uint8Array,p:number,r:number,g=r,b=r){a[p]=Math.round(cap(r,0,255));a[p+1]=Math.round(cap(g,0,255));a[p+2]=Math.round(cap(b,0,255));a[p+3]=255}
const threads=16
type Yarn={coverage:number;z:number;r:number;g:number;b:number;rough:number}
function yarn(d:number,along:number,i:number,seed:number,warp:boolean,raised:boolean,cross:number):Yarn{
  const s=seed^Math.imul(i+37,0x1729)^(warp?0x726d4:0x81fce)
  // Spun coarse cotton yarn is not a flat ribbon: the broad yarn is tightly
  // twisted from many short staple fibres with occasional thicker slubs.
  const slub=smooth((noise(along*15,3,s)-.57)*4.3)
  const wander=.024*Math.sin(along*63+rand(i,0,s)*6.28)+.018*(noise(along*34,4,s)-.5)
  const radius=.385+rand(i,1,s)*.037+slub*.038
  const distance=Math.abs(d-wander)/radius
  const coverage=smooth((1.06-distance)/.15)
  const crown=Math.sqrt(Math.max(0,1-cap(distance)**2))
  const twist=.5+.5*Math.sin((d*4.4+along*66+rand(i,2,s))*Math.PI*2)
  const staple=noise((d+.5)*21+along*2.8,along*61,s^0xa7)
  const fleck=cap((noise((d+.5)*49,along*191,s^0x4c17)-.76)*5)
  const abrasion=smooth((distance-.65)/.35)*fleck
  const z=.076+crown*.112+(raised?.082:-.078)*cross+slub*.015+(twist-.5)*.018+(staple-.5)*.012+abrasion*.006
  const crease=smooth((distance-.72)/.28)
  const tint=(rand(i,5,s)-.5)*16+(staple-.5)*19+(twist-.5)*9+slub*5-crease*18-abrasion*10
  const shadow=raised?1:1-.13*cross
  // Small dye and staple variance; all tones remain neutral undyed canvas.
  const r=(221+tint+(warp?3:-3))*shadow,g=(211+tint*.93+(warp?2:-2))*shadow,b=(191+tint*.8+(warp?4:-1))*shadow
  return {coverage,z,r,g,b,rough:219+(staple-.5)*20+crease*14+abrasion*15}
}

export type CanvasField={size:number;color:Uint8Array;normal:Uint8Array;roughness:Uint8Array;height:Float32Array;layer:Uint8Array;crossing:Uint8Array}
/** Genuine plain weave: one yarn physically rises above the other each
 * intersection. Their rounded profiles, staple twist, slubs and overlap
 * generate correlated maps rather than a printed checkerboard. */
export function canvasMaps(seed:number,mobile:boolean):CanvasField{
  const size=mobile?128:256,n=size*size
  const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4),height=new Float32Array(n),layer=new Uint8Array(n),crossing=new Uint8Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,gx=u*threads,gy=v*threads,ix=Math.floor(gx),iy=Math.floor(gy),dx=gx-ix-.5,dy=gy-iy-.5
    const warpUp=((ix+iy)&1)===0
    const warp=yarn(dx,v,ix,seed,true,warpUp,Math.cos(dy*Math.PI)**2)
    const weft=yarn(dy,u,iy,seed,false,!warpUp,Math.cos(dx*Math.PI)**2)
    const top=warpUp?warp:weft,under=warpUp?weft:warp
    const grain=(noise(u*79,v*83,seed^0xbb13)-.5)*9
    // In the microscopic gaps, coarse compressed backing prevents see-through
    // and supports text. Its height remains below both interlacing yarns.
    let r=153+grain,g=141+grain,b=120+grain,z=-.022,rough=250
    r=mix(r,under.r,under.coverage);g=mix(g,under.g,under.coverage);b=mix(b,under.b,under.coverage);z=mix(z,under.z,under.coverage);rough=mix(rough,under.rough,under.coverage)
    r=mix(r,top.r,top.coverage);g=mix(g,top.g,top.coverage);b=mix(b,top.b,top.coverage);z=mix(z,top.z,top.coverage);rough=mix(rough,top.rough,top.coverage)
    const k=y*size+x,p=k*4
    rgba(color,p,r,g,b);rgba(roughness,p,rough);height[k]=z
    layer[k]=top.coverage>=.5?(warpUp?1:2):under.coverage>=.5?(warpUp?2:1):0
    crossing[k]=warp.coverage>.90&&weft.coverage>.90?1:0
  }
  const h=(x:number,y:number)=>height[cap(y,0,size-1)*size+cap(x,0,size-1)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const slope=2.5*size/128
    const dx=(h(x-1,y)-h(x+1,y))*slope,dy=(h(x,y-1)-h(x,y+1))*slope,m=Math.hypot(dx,dy,1)
    rgba(normal,(y*size+x)*4,127.5*(1+dx/m),127.5*(1+dy/m),127.5*(1+1/m))
  }
  return {size,color,normal,roughness,height,layer,crossing}
}
/** The layered compressed cotton end-grain is lighter and fuzzier than the
 * main face, with individual exposed bundle ends and horizontal seam. */
function edgeMaps(seed:number,mobile:boolean){
  const size=mobile?64:128,color=new Uint8Array(size*size*4),bump=new Uint8Array(color.length)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,f=noise(u*102,v*14,seed)-.5
    const stagger=Math.floor(v*3)*.5,dx=(u*19+stagger)%1-.5,dy=(v*3)%1-.5
    const bundle=1-smooth((Math.hypot(dx*1.5,dy*1.7)-.32)/.62)
    const loose=smooth((noise(u*37,v*72,seed^0x541)-.61)*3)
    const seam=smooth((Math.abs(dy)-.36)/.14)
    const tint=178+bundle*41+f*23+loose*8-seam*12
    rgba(color,(y*size+x)*4,tint,tint*.94-2,tint*.85-5)
    rgba(bump,(y*size+x)*4,94+bundle*100+f*30+loose*15-seam*18)
  }
  return {size,color,bump}
}
function texture(bytes:Uint8Array,size:number,srgb=false){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const canvas={
  kind:'material',id:'canvas',title:'Canvas',
  create(ctx){
    const m=canvasMaps(ctx.seed,ctx.mobile),e=edgeMaps(ctx.seed^0x1252,ctx.mobile)
    const surface=new THREE.MeshPhysicalMaterial({
      map:texture(m.color,m.size,true),normalMap:texture(m.normal,m.size),roughnessMap:texture(m.roughness,m.size),
      normalScale:new THREE.Vector2(.7,.7),metalness:0,roughness:1,ior:1.45,specularIntensity:.25,
      sheen:.24,sheenColor:new THREE.Color('#f4eadd'),sheenRoughness:.89,envMapIntensity:.3
    })
    const edge=new THREE.MeshPhysicalMaterial({map:texture(e.color,e.size,true),bumpMap:texture(e.bump,e.size),bumpScale:.016,metalness:0,roughness:.94,ior:1.45,specularIntensity:.18,sheen:.12,sheenColor:new THREE.Color('#f4eadd'),sheenRoughness:.92})
    return {surface,edge,ink:'#211c13',accent:'#514334',background:'#dcd3c0'}
  }
} satisfies MaterialAsset
export default canvas

