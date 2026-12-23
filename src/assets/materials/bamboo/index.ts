import * as THREE from 'three'
import type {MaterialAsset} from '../../contract'

// Edge-laminated bamboo: slender straight strips, staggered culm nodes,
// continuous vascular fibres and a fine endgrain. All maps share one relief
// field. No external images or camera-dependent baked highlights.
const clamp=(n:number,a=0,b=1)=>Math.min(b,Math.max(a,n))
const mix=(a:number,b:number,f:number)=>a+(b-a)*f
const smooth=(n:number)=>{n=clamp(n);return n*n*(3-2*n)}
const gaussian=(x:number,s:number)=>Math.exp(-.5*(x/s)**2)
function hash(x:number,y:number,s:number){
  let n=Math.imul(x+693,0x9e3779b1)^Math.imul(y+731,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(x:number,y:number,s:number){
  const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
  return mix(mix(hash(a,b,s),hash(a+1,b,s),u),mix(hash(a,b+1,s),hash(a+1,b+1,s),u),v)
}
function put(a:Uint8Array,i:number,r:number,g=r,b=r){
  for(const [j,v] of [r,g,b].entries())a[i+j]=Math.round(clamp(v,0,255))
  a[i+3]=255
}
export function bambooOptics(seed:number,mobile:boolean){
  const size=mobile?128:256,n=size*size,slatCount=9
  const color=new Uint8Array(n*4),roughness=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const relief=new Float32Array(n),nodeStrength=new Float32Array(n),jointStrength=new Float32Array(n)
  // Construct individual laminated strips, offset crosswise node positions;
  // varying culm maturity gives alternating slightly different honey tones.
  const strips=Array.from({length:slatCount},(_,i)=>{
    const node0=.12+.37*hash(i,8,seed^0x34e)
    return {tone:(hash(i,5,seed^0x4e2)-.5)*21,phase:hash(i,6,seed^0x10e)*Math.PI*2,
      nodes:[node0,node0+.38+.15*hash(i,9,seed^0x6ef)]}
  })
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    const su=u*slatCount,strip=Math.min(slatCount-1,Math.floor(su)),local=su-strip
    const p=strips[strip],s=seed^Math.imul(strip+23,0x12d9)
    const joint=gaussian(Math.min(local,1-local),.044)
    // Faint inner lamellae run straight along the culm. Fine widthwise noise
    // with slowly varying vertical position creates actual longitudinal fibers.
    const wu=local+.014*Math.sin(v*10+p.phase)+.012*noise(local*3,v*4,s)
    const fiber=noise(wu*43,v*2.75,s^0x823)
    const bundle=noise(wu*15,v*1.7,s^0x8ee)
    const fine=noise(wu*96,v*8,s^0x122)
    const pore=Math.max(0,(noise(wu*47,v*42,s^0x77)-.76)*4.16)
    let node=0,lip=0
    for(const pos of p.nodes){
      // A culm node is a shallow double belt, darker and feathered at fibres;
      // the slight curvature and independent jaggedness avoid a printed grid.
      const warp=.008*Math.sin(local*5+p.phase)+.004*(noise(local*7,pos*9,s)-.5)
      const d=v-pos-warp
      node+=.79*gaussian(d,.014)+.34*gaussian(d+.019,.0065)+.31*gaussian(d-.019,.007)
      lip+=.75*gaussian(d+.010,.005)+.56*gaussian(d-.012,.005)
    }
    node=clamp(node);lip=clamp(lip)
    const cloud=noise(local*3,v*5,s^0x462)-.5
    const striation=(fiber-.5)*13+(bundle-.5)*11+(fine-.5)*5-cloud*4
    const darkness=joint*15+node*(31+6*(fiber-.5))+pore*10
    const tint=p.tone+striation-darkness
    const k=y*size+x,i=k*4
    put(color,i,222+tint,188+tint,133+tint*.94)
    put(roughness,i,142+joint*18+node*14+pore*16+(fiber-.5)*29+(fine-.5)*13)
    // Coherent relief: fibres, compressed culm ridge, open vascular pores,
    // and very shallow seams. Keep relief scaled for a finish-sanded surface.
    relief[k]=.017*(fiber-.5)+.012*(bundle-.5)+.0035*(fine-.5)-.009*joint+.0075*lip-.004*pore
    nodeStrength[k]=node;jointStrength[k]=joint
  }
  const h=(x:number,y:number)=>relief[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const scale=size/128
    const dx=3.1*scale*(h(x-1,y)-h(x+1,y)),dy=3.1*scale*(h(x,y-1)-h(x,y+1))
    const len=Math.hypot(dx,dy,1)
    put(normal,(y*size+x)*4,127.5*(1+dx/len),127.5*(1+dy/len),127.5*(1+1/len))
  }
  return {size,color,roughness,normal,nodeStrength,jointStrength}
}
function cutEdge(seed:number,mobile:boolean){
  const size=mobile?64:128,color=new Uint8Array(size*size*4),bump=new Uint8Array(color.length)
  // Cut transverse end: closely packed darker elliptical vascular bundles
  // through the paler bamboo matrix, with visible adhesive laminate seams.
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,sx=u*22,sy=v*22
    const ix=Math.floor(sx),iy=Math.floor(sy)
    let pore=0
    for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
      const cx=i+.14+.72*hash(i,j,seed^0x327),cy=j+.14+.72*hash(i,j,seed^0x192)
      const d=((sx-cx)/.15)**2+((sy-cy)/.235)**2
      pore=Math.max(pore,Math.exp(-d*1.7)*(.6+.4*hash(i,j,seed^0x897)))
    }
    const lu=u*9-Math.floor(u*9),seam=gaussian(Math.min(lu,1-lu),.036)
    const m=noise(u*24,v*23,seed^0x923)-.5,shade=m*9-pore*34-seam*16
    const at=(y*size+x)*4
    put(color,at,190+shade,148+shade,96+shade*.94)
    put(bump,at,138+7*m-pore*26-seam*8)
  }
  return {size,color,bump}
}
function map(bytes:Uint8Array,size:number,isColor=false){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=isColor?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const bamboo={
  kind:'material',id:'bamboo',title:'Bamboo',
  create(ctx){
    const p=bambooOptics(ctx.seed,ctx.mobile),e=cutEdge(ctx.seed^0x29aa,ctx.mobile)
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:map(p.color,p.size,true),normalMap:map(p.normal,p.size),
      roughnessMap:map(p.roughness,p.size),normalScale:new THREE.Vector2(.57,.57),
      roughness:.86,metalness:0,ior:1.47,clearcoat:.22,clearcoatRoughness:.4,
      specularIntensity:.74
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:map(e.color,e.size,true),bumpMap:map(e.bump,e.size),
      bumpScale:.022,roughness:.62,metalness:0,ior:1.47,clearcoat:.12,clearcoatRoughness:.48
    })
    return {surface,edge,ink:'#322612',accent:'#63441d',background:'#e5c78f'}
  }
} satisfies MaterialAsset
export default bamboo
