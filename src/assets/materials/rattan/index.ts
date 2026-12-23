import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(a:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,a))
const mix=(a:number,b:number,f:number)=>a+(b-a)*f
const ease=(a:number)=>{a=clamp(a);return a*a*(3-2*a)}
function hash(x:number,y:number,s:number){
  let n=Math.imul(x+731,0x9e3779b1)^Math.imul(y+197,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(x:number,y:number,s:number){
  const i=Math.floor(x),j=Math.floor(y),a=ease(x-i),b=ease(y-j)
  return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b)
}
function rgba(a:Uint8Array,p:number,r:number,g=r,b=r){
  a[p]=Math.round(clamp(r,0,255));a[p+1]=Math.round(clamp(g,0,255));a[p+2]=Math.round(clamp(b,0,255));a[p+3]=255
}

type Strip={mask:number;relief:number;tone:number;rough:number;fray:number}
function strand(trans:number,long:number,i:number,seed:number,vertical:boolean,over:boolean,cross:number):Strip{
  const s=seed^Math.imul(i+31,0x63d1)^(vertical?0x7c105:0x543d)
  // Cane is split into long, broad, flattened individual ribbons. The
  // strip's asymmetrical edge is irregular from split fibers, not a fabric grid.
  const jag=.012*Math.sin(long*58+4*hash(i,7,s))+.011*(noise(long*61,8,s)-.5)
  const center=.021*Math.sin(long*(11+3*hash(i,3,s))+hash(i,5,s)*6.28)
  const half=.397+(hash(i,4,s)-.5)*.065+jag
  const d=Math.abs(trans-center)/half
  const mask=ease((1.045-d)/.087)
  const edge=ease((d-.75)/.31)
  const grain=noise((trans+.51)*39,long*4.7,s^0x93)
  const broad=noise((trans+.51)*14,long*3.5,s^0x54)
  const splinter=noise((trans+.51)*91,long*6,s^0x473)
  const fray=edge*clamp((splinter-.46)*2.4)
  const pore=clamp((noise((trans+.51)*65,long*57,s^0xe1)-.76)*3.8)
  const stem=1-Math.pow(clamp(d),1.85)
  // Strands are alternately lifted and depressed at intersections. They
  // bend gradually until the next crossing; their soft crown remains rounded.
  const lift=over?.094*cross:-.077*cross
  const relief=.112+.105*stem+lift+.012*(grain-.5)+.008*(broad-.5)-.016*fray-.012*pore
  const tone=(hash(i,6,s)-.5)*27+(grain-.5)*26+(broad-.5)*18+(splinter-.5)*8
    -edge*14-fray*19-pore*11+(vertical?6:-3)
  return {mask,relief,tone,rough:174+(broad-.5)*25+edge*25+pore*16+fray*20,fray}
}

type RattanField={size:number;color:Uint8Array;normal:Uint8Array;roughness:Uint8Array;height:Float32Array;layer:Int8Array;crossing:Uint8Array}
/** Procedural plain-woven natural rattan. Layer IDs 1=warp, 2=weft,
 * 0=recessed cane backing. A checkerboard controls the actual over/under
 * occlusion, not alternating printed color. Relief and maps remain correlated. */
export function rattanMaps(seed:number,mobile:boolean):RattanField{
  const size=mobile?128:256,n=size*size,cells=8
  const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4)
  const height=new Float32Array(n),layer=new Int8Array(n),crossing=new Uint8Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,gx=u*cells,gy=v*cells
    const ix=Math.floor(gx),iy=Math.floor(gy),dx=gx-ix-.5,dy=gy-iy-.5
    const verticalOver=((ix+iy)&1)===0
    // A soft periodic hump keeps the cane curving even before it touches another strip.
    const cx=Math.cos(dx*Math.PI),cy=Math.cos(dy*Math.PI)
    const vert=strand(dx,v,ix,seed,true,verticalOver,cy*cy)
    const horiz=strand(dy,u,iy,seed,false,!verticalOver,cx*cx)
    const top=verticalOver?vert:horiz,bot=verticalOver?horiz:vert
    const topID=verticalOver?1:2,botID=verticalOver?2:1
    const shade=noise(u*60,v*60,seed^0x4a)-.5
    // Solid backing is recessed through open holes, preserving a physical card
    // rather than punching transparent holes through its lettering.
    let r=170+shade*8,g=129+shade*7,b=80+shade*4,z=-.038,rough=231
    const litBottom=1-(.14*crossShadow(top.mask,bot.mask))
    const B=bot.tone
    r=mix(r,(214+B)*litBottom,bot.mask);g=mix(g,(171+B*.91)*litBottom,bot.mask);b=mix(b,(105+B*.73)*litBottom,bot.mask)
    z=mix(z,bot.relief,bot.mask);rough=mix(rough,bot.rough,bot.mask)
    const T=top.tone
    r=mix(r,222+T,top.mask);g=mix(g,179+T*.91,top.mask);b=mix(b,112+T*.73,top.mask)
    z=mix(z,top.relief,top.mask);rough=mix(rough,top.rough,top.mask)
    const k=y*size+x,p=k*4
    rgba(color,p,Math.max(r,163),Math.max(g,123),Math.max(b,76));rgba(roughness,p,rough);height[k]=z
    layer[k]=top.mask>=.5?topID:bot.mask>=.5?botID:0
    crossing[k]=top.mask>.9&&bot.mask>.9?1:0
  }
  const h=(x:number,y:number)=>height[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  // Finite differences retain the true relief of the ribbon crests, descending
  // edges and the holes; reduce intensity on large resolution textures.
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const slope=2.6*size/128
    const dx=slope*(h(x-1,y)-h(x+1,y)),dy=slope*(h(x,y-1)-h(x,y+1)),l=Math.hypot(dx,dy,1)
    rgba(normal,(y*size+x)*4,127.5*(1+dx/l),127.5*(1+dy/l),127.5*(1+1/l))
  }
  return {size,color,normal,roughness,height,layer,crossing}
}
function crossShadow(top:number,bottom:number){return Math.sin(Math.PI*clamp(top))*bottom}

/** Compressed cane cross section: rounded structural strands over a darker
 * backing, fine fibrous cross sections and intermittent thin gaps. */
function cutEdge(seed:number,mobile:boolean){
  const size=mobile?64:128,color=new Uint8Array(size*size*4),bump=new Uint8Array(color.length)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,px=u*12,strip=Math.floor(px),local=px-strip-.5
    const s=seed^Math.imul(strip+11,0x53)
    const seam=ease((Math.abs(local)-.36)/.11)
    const pulse=(hash(strip,9,s)-.5)*22,fiber=noise(u*95,v*10,s^0x129)-.5
    const pore=clamp((noise(u*94,v*46,s^0xf8)-.72)*3.5)
    const thinBacking=ease((.24-v)/.16)
    const center=1-Math.pow(clamp(Math.abs(local)/.45),1.9)
    const tone=206+pulse+fiber*23-pore*24-seam*63-thinBacking*51
    rgba(color,(y*size+x)*4,tone,tone*.79+6,tone*.48+11)
    rgba(bump,(y*size+x)*4,126+center*58+fiber*25-pore*20-seam*45-thinBacking*30)
  }
  return {size,color,bump}
}
function texture(bytes:Uint8Array,size:number,srgb=false){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const rattan={
  kind:'material',id:'rattan',title:'Rattan',
  create(ctx){
    const p=rattanMaps(ctx.seed,ctx.mobile),e=cutEdge(ctx.seed^0x1303,ctx.mobile)
    const surface=new THREE.MeshPhysicalMaterial({
      map:texture(p.color,p.size,true),normalMap:texture(p.normal,p.size),roughnessMap:texture(p.roughness,p.size),
      normalScale:new THREE.Vector2(.73,.73),roughness:1,metalness:0,ior:1.45,
      clearcoat:.06,clearcoatRoughness:.72,specularIntensity:.47,envMapIntensity:.45
    })
    const edge=new THREE.MeshPhysicalMaterial({
      map:texture(e.color,e.size,true),bumpMap:texture(e.bump,e.size),bumpScale:.028,
      roughness:.79,metalness:0,ior:1.45,clearcoat:.04,specularIntensity:.36
    })
    return {surface,edge,ink:'#160e06',accent:'#4b2b12',background:'#d7b47f'}
  }
} satisfies MaterialAsset
export default rattan
