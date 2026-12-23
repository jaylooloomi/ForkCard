import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const hermite=(t:number)=>t*t*(3-2*t)
function hash(x:number,y:number,s:number){
  let n=Math.imul(x+171,0x9e3779b1)^Math.imul(y+79,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(x:number,y:number,s:number){
  const i=Math.floor(x),j=Math.floor(y),u=hermite(x-i),v=hermite(y-j)
  return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v)
}
const ridge=(d:number,w:number)=>{ const q=clamp(1-Math.abs(d)/w);return hermite(q) }
export type EmbossMaps={size:number;color:Uint8Array;normal:Uint8Array;roughness:Uint8Array;height:Float32Array;emboss:Float32Array}
/** Original die-pressed stock. Each tile is a shallow, blind-embossed
 * engraved eight-petal rosette. The two interlocking guilloche curves
 * are pressed into the paper, not colored ink: broad crown and a narrow
 * surrounding deboss are derived from the same height field. */
export function embossedPaperMaps(seed:number,mobile:boolean,cutEdge=false):EmbossMaps{
  const size=cutEdge?(mobile?64:128):(mobile?256:512),n=size*size
  const color=new Uint8Array(n*4),normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4),height=new Float32Array(n),emboss=new Float32Array(n)
  const byte=(v:number)=>Math.max(0,Math.min(255,Math.round(v)))
  const put=(a:Uint8Array,p:number,r:number,g=r,b=r)=>{a[p]=byte(r);a[p+1]=byte(g);a[p+2]=byte(b);a[p+3]=255}
  const anglePhase=(hash(7,5,seed)-.5)*.11
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,k=y*size+x,p=k*4
    // Long underlying pulp strings in multiple orientations, at three scales.
    const fibre=noise(u*150,v*116,seed^79)*.55+noise((u+v*.29)*35,(v-u*.31)*177,seed^91)*.30+noise(u*28,v*45,seed^28)*.15
    const press=noise(u*12,v*10,seed^333),grain=noise(u*87,v*92,seed^51)
    let h=0,pressed=0
    if(cutEdge){
      // Separate laminated edge texture: tightly packed cellulose plies.
      h=.009*Math.sin(v*Math.PI*18+noise(u*16,v*3,seed^77)*.65)+.002*(grain-.5)
    } else {
      const cx=(u*5)%1-.5,cy=(v*5)%1-.5
      const r=Math.hypot(cx,cy),a=Math.atan2(cy,cx)+anglePhase
      const ring1=.28+.054*Math.cos(8*a),ring2=.28-.054*Math.cos(8*a)
      const dl=Math.min(Math.abs(r-ring1),Math.abs(r-ring2))
      const petal=Math.max(ridge(r-ring1,.011),ridge(r-ring2,.011))
      const outer=ridge(r-.387,.010),inner=ridge(r-.115,.009)
      const stem=Math.max(petal,outer*.64,inner*.56)
      const bevel=petal>0?0:ridge(dl-.017,.007)*.43
      const paperSpring=.93+.14*noise(u*5,v*5,seed^15)
      h=(stem*.053-bevel*.020)*paperSpring
      pressed=clamp(Math.max(stem,bevel))
      emboss[k]=stem
    }
    height[k]=h+(fibre-.5)*.009+(press-.5)*.004
    // Blind emboss does not paint a pattern; slight density change from
    // compressed fibres, while real illumination reads from the normal map.
    const tone=238+(press-.5)*5+(fibre-.5)*5+(grain-.5)*2-pressed*.9-(cutEdge?4.5+Math.abs(h)*42:0)
    put(color,p,tone+3,tone+1,tone-6)
    put(roughness,p,237-pressed*28+(fibre-.5)*11-(cutEdge?2:0))
  }
  const get=(x:number,y:number)=>height[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  // Resolution-normalized physical slope gives the same subtle relief in
  // desktop and mobile samples; positive tangent-space Y points upward.
  const factor=size/256*6.8
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(get(x-1,y)-get(x+1,y))*factor,dy=(get(x,y-1)-get(x,y+1))*factor,l=Math.hypot(dx,dy,1)
    put(normal,(y*size+x)*4,127.5*(1+dx/l),127.5*(1+dy/l),127.5*(1+1/l))
  }
  return {size,color,normal,roughness,height,emboss}
}
function texture(data:Uint8Array,size:number,srgb:boolean){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
  t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true
  return t
}
const asset={
  kind:'material',id:'embossed-paper',title:'Embossed paper',
  create(ctx){
    const create=(m:EmbossMaps,edge:boolean)=>new THREE.MeshPhysicalMaterial({
      map:texture(m.color,m.size,true),normalMap:texture(m.normal,m.size,false),roughnessMap:texture(m.roughness,m.size,false),
      roughness:1,normalScale:new THREE.Vector2(edge?.47:.82,edge?.47:.82),metalness:0,ior:1.46,
      clearcoat:0,transmission:0,specularIntensity:.23,envMapIntensity:.17,
      sheen:.10,sheenColor:new THREE.Color('#f0ede2'),sheenRoughness:1
    })
    return {surface:create(embossedPaperMaps(ctx.seed,ctx.mobile),false),edge:create(embossedPaperMaps(ctx.seed,ctx.mobile,true),true),
      ink:'#262620',accent:'#746341',background:'#f0eee5'}
  }
} satisfies MaterialAsset
// Materials and reachable maps are disposed by the shared renderer.
export default asset
