import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(t:number)=>t*t*(3-2*t)
function hash(x:number,y:number,s:number){
  let n=Math.imul(x+103,0x9e3779b1)^Math.imul(y+37,0x85ebca6b)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(x:number,y:number,s:number){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j)
  return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v)
}
function rng(seed:number){
  let s=seed>>>0
  return ()=>{s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}
}
const pigments=[
  [177,163,141], // recovered unbleached kraft
  [170,175,166], // gray-green mixed newsprint
  [164,173,181], // fragments of cool blue printed fibre
  [182,155,151], // rare residual terracotta ink
  [238,232,218], // uninked offwhite cellulose
  [193,190,182]  // gray paper pulp
]
type PaperField={size:number;color:Uint8Array;roughness:Uint8Array;normal:Uint8Array;relief:Float32Array;fibres:Float32Array;inclusions:Float32Array;pigmentCounts:number[];longFibres:number;shortFibres:number}
/** Reprocessed rag pulp: original randomized, curved and overlapping fibres are
 * composited as subpixel capsules with shared height, pigment and roughness.
 * Short colored inclusions remain sparse and are pressed into the sheet. */
export function recycledPaperMaps(seed:number,mobile:boolean,cutEdge=false):PaperField{
  const size=cutEdge?(mobile?64:128):(mobile?128:256),n=size*size
  const c=new Float32Array(n*3),relief=new Float32Array(n),fibres=new Float32Array(n),inclusions=new Float32Array(n)
  const color=new Uint8Array(n*4),roughness=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const pigmentCounts=Array(pigments.length).fill(0) as number[]
  let longFibres=0,shortFibres=0
  const r=rng(seed^(cutEdge?0x37ac921c:0x716a4f19))
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,k=y*size+x
    const pulp=noise(u*12,v*13,seed^0x6e1),press=noise(u*42,v*49,seed^0x21)
    // The edge exposes pressed fibrous strata instead of repeating the face.
    const strata=cutEdge?.5+.5*Math.sin(v*82+noise(u*8,v*4,seed^0xd2)*2.5):.5
    const t=219+(pulp-.5)*15+(press-.5)*9+(strata-.5)*11-(cutEdge?7:0)
    c[k*3]=t+3;c[k*3+1]=t+1;c[k*3+2]=t-7
    relief[k]=(press-.5)*.013+(pulp-.5)*.005+(strata-.5)*.012
  }
  // A distance field for individual strokes retains long/short morphology when
  // mipmapped; pigmentation and height are composited together.
  const stroke=(ax:number,ay:number,bx:number,by:number,radius:number,rgb:number[],opacity:number,lift:number,isInclusion:boolean)=>{
    const dx=bx-ax,dy=by-ay,len2=dx*dx+dy*dy
    const f=Math.max(.6/size,radius)
    const x0=Math.max(0,Math.floor((Math.min(ax,bx)-f*1.4)*size)),x1=Math.min(size-1,Math.ceil((Math.max(ax,bx)+f*1.4)*size))
    const y0=Math.max(0,Math.floor((Math.min(ay,by)-f*1.4)*size)),y1=Math.min(size-1,Math.ceil((Math.max(ay,by)+f*1.4)*size))
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const px=(x+.5)/size-ax,py=(y+.5)/size-ay
      const t=len2>1e-9?clamp((px*dx+py*dy)/len2):0
      const d=Math.hypot(px-t*dx,py-t*dy)/f
      if(d>1.35)continue
      const cover=1-smooth(clamp((d-.12)/1.23)), k=y*size+x
      const a=cover*opacity
      for(let p=0;p<3;p++)c[k*3+p]=mix(c[k*3+p],rgb[p],a)
      if(isInclusion){inclusions[k]=Math.max(inclusions[k],cover*opacity);relief[k]-=cover*lift}
      else{fibres[k]=Math.max(fibres[k],cover*opacity);relief[k]+=cover*lift}
    }
  }
  // Thousands of short cellulose remnants and longer faint bent fibres.
  // Favor near-horizontal orientation for compressed cut edge only.
  for(let i=0;i<(cutEdge?650:1560);i++){
    const x=r(),y=r(),long=r()<.21
    const len=long?.027+.043*r():.004+.016*r()
    const angle=cutEdge?(r()-.5)*.36:r()*Math.PI*2
    const dx=Math.cos(angle)*len,dy=Math.sin(angle)*len
    const bend=(r()-.5)*len*.55
    const mx=x+dx*.53-Math.sin(angle)*bend,my=y+dy*.53+Math.cos(angle)*bend
    const p=r(),index=p<.38?4:p<.62?5:p<.81?0:p<.91?1:p<.97?2:3
    pigmentCounts[index]++;long?longFibres++:shortFibres++
    const opacity=.12+.34*r(),radius=.0012+.0019*r(),lift=.013+.012*r()
    // Two connected segments form a slightly curved cellulose fragment.
    stroke(x,y,mx,my,radius,pigments[index],opacity,lift,false)
    stroke(mx,my,x+dx,y+dy,radius*.91,pigments[index],opacity*.8,lift*.75,false)
  }
  // Sparse dark remnants of recycled ink/other paper grains. These small
  // irregular flecks are pressed flat and do not read as dirt or confetti.
  for(let i=0;i<(cutEdge?48:108);i++){
    const x=r(),y=r(),angle=r()*Math.PI*2,len=.0015+r()*.007
    const index=Math.floor(r()*4);pigmentCounts[index]++
    stroke(x,y,x+Math.cos(angle)*len,y+Math.sin(angle)*len,.0017+r()*.0025,
      pigments[index],.52+.22*r(),.017,true)
  }
  const put=(arr:Uint8Array,p:number,a:number,b=a,d=a)=>{
    arr[p]=Math.round(255*clamp(a/255));arr[p+1]=Math.round(255*clamp(b/255));arr[p+2]=Math.round(255*clamp(d/255));arr[p+3]=255
  }
  const h=(x:number,y:number)=>relief[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x,p=k*4
    put(color,p,c[k*3],c[k*3+1],c[k*3+2])
    // Raised fibre tips are drier, pressed inclusions slightly smoother.
    put(roughness,p,224+fibres[k]*24-inclusions[k]*11+(noise(x/4,y/4,seed^0xaa)-.5)*8)
    const nx=(h(x-1,y)-h(x+1,y))*4.6,ny=(h(x,y-1)-h(x,y+1))*4.6,l=Math.hypot(nx,ny,1)
    put(normal,p,127.5*(1+nx/l),127.5*(1+ny/l),127.5*(1+1/l))
  }
  return {size,color,roughness,normal,relief,fibres,inclusions,pigmentCounts,longFibres,shortFibres}
}
function texture(bytes:Uint8Array,size:number,srgb:boolean){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const recycledPaper={
  kind:'material',id:'recycled-paper',title:'Recycled paper',
  create(ctx){
    const f=recycledPaperMaps(ctx.seed,ctx.mobile),e=recycledPaperMaps(ctx.seed,ctx.mobile,true)
    const make=(m:PaperField,edge:boolean)=>new THREE.MeshPhysicalMaterial({
      map:texture(m.color,m.size,true),normalMap:texture(m.normal,m.size,false),roughnessMap:texture(m.roughness,m.size,false),
      roughness:1,metalness:0,ior:1.46,normalScale:new THREE.Vector2(edge?.73:.59,edge?.73:.59),
      clearcoat:0,specularIntensity:.23,envMapIntensity:.18,sheen:.14,sheenColor:new THREE.Color('#eee9df'),sheenRoughness:1
    })
    // Reachable maps and both materials are owned/disposed by the card core.
    return {surface:make(f,false),edge:make(e,true),ink:'#292722',accent:'#51493c',background:'#dedbd1'}
  }
} satisfies MaterialAsset
export default recycledPaper
