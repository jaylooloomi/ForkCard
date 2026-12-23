import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
const blend=(a:number,b:number,t:number)=>a+(b-a)*t
function hash(x:number,y:number,seed:number){
  let n=Math.imul(x+317,0x85ebca77)^Math.imul(y-113,0x9e3779b1)^seed
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(u:number,v:number,seed:number){
  const x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y
  const i=a*a*(3-2*a),j=b*b*(3-2*b)
  return blend(blend(hash(x,y,seed),hash(x+1,y,seed),i),blend(hash(x,y+1,seed),hash(x+1,y+1,seed),i),j)
}
function rgba(a:Uint8Array,i:number,r:number,g=r,b=r){
  a[i]=Math.round(clamp(r,0,255));a[i+1]=Math.round(clamp(g,0,255));a[i+2]=Math.round(clamp(b,0,255));a[i+3]=255
}
type PaperMaps={size:number;color:Uint8Array;normal:Uint8Array;roughness:Uint8Array;height:Float32Array;fibers:Float32Array;flecks:Float32Array}
/** Unsized, unbleached kraft stock: a pressed cellulose web, not flat color or
 * a repeated woven fabric. Short randomly curved wood fibers are individually
 * rasterized, including sparse darker residual lignin flecks. */
export function kraftMaps(seed:number,mobile:boolean,cutEdge=false):PaperMaps {
  const size=cutEdge?(mobile?64:128):(mobile?128:256), count=size*size
  const color=new Uint8Array(count*4),normal=new Uint8Array(count*4),roughness=new Uint8Array(count*4)
  const height=new Float32Array(count),fibers=new Float32Array(count),flecks=new Float32Array(count),warm=new Float32Array(count)
  // Each fibre is a tapered, gently curved capsule in a sparse random network.
  // A mild machine-direction preference is deliberately not a perfectly aligned weave.
  const nFiber=cutEdge?610:1750
  for(let k=0;k<nFiber;k++){
    const u=hash(k,7,seed^0x41)*size,v=hash(k,8,seed^0x72)*size
    const theta=cutEdge ? (hash(k,9,seed^0x12)-.5)*.35 : hash(k,9,seed^0x13)*Math.PI*2
    const len=(cutEdge?.012:.005)+(cutEdge?.046:.025)*Math.pow(hash(k,11,seed^0x95),1.45)
    const radius=(.0017+.0021*hash(k,10,seed^0x80))*size
    const half=len*size/2,dx=Math.cos(theta),dy=Math.sin(theta)
    const curl=(hash(k,12,seed^0x66)-.5)*half*.55
    const spread=half+Math.abs(curl)+radius*2+1
    const pigment=(hash(k,13,seed^0xa9)-.54)*2
    for(let y=Math.floor(v-spread);y<=Math.ceil(v+spread);y++)for(let x=Math.floor(u-spread);x<=Math.ceil(u+spread);x++){
      if(x<0||y<0||x>=size||y>=size)continue
      const px=x+.5-u,py=y+.5-v,along=px*dx+py*dy,normalOffset=-px*dy+py*dx
      const t=clamp(along/(half||1),-1,1),bend=curl*(1-t*t)
      const taper=.45+.55*(1-Math.abs(t))
      const d=Math.hypot(along-half*t,normalOffset-bend)
      const a=Math.exp(-2.2*(d/Math.max(.4,radius*taper))**2)
      const i=y*size+x
      fibers[i]+=a*.55
      warm[i]+=a*pigment*.85
    }
  }
  // Lignin remnants and small irregular woody fragments; sparse and lower contrast than black ink.
  const nFleck=cutEdge?92:145
  for(let k=0;k<nFleck;k++){
    const px=hash(k,20,seed^0x18)*size,py=hash(k,21,seed^0x27)*size
    const rx=(.002+hash(k,22,seed^0x35)*.005)*size,ry=rx*(.5+hash(k,23,seed^0x39))
    for(let y=Math.max(0,Math.floor(py-ry*2));y<=Math.min(size-1,Math.ceil(py+ry*2));y++)for(let x=Math.max(0,Math.floor(px-rx*2));x<=Math.min(size-1,Math.ceil(px+rx*2));x++){
      const d=((x+.5-px)/(rx||1))**2+((y+.5-py)/(ry||1))**2
      const jag=.65+.35*hash(x,y,seed^k^0x42)
      flecks[y*size+x]=Math.max(flecks[y*size+x],Math.exp(-d*2.1)*jag)
    }
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,u=(x+.5)/size,v=(y+.5)/size,j=i*4
    const pulp=noise(u*18,v*22,seed^0x61)-.5
    const pressure=noise(u*5,v*12,seed^0x65)-.5
    const roll=Math.sin((v+.008*Math.sin(u*12))*Math.PI*2*(cutEdge?30:7)+seed*.07)
    const layer=cutEdge? Math.pow(.5+.5*Math.cos((v+.002*Math.sin(u*15))*Math.PI*2*36),3):0
    const micro=hash(x,y,seed^0x8f)-.5
    let f=clamp(fibers[i]),d=clamp(flecks[i])
    const pulpColor=192+pulp*18+pressure*12+roll*2.8+micro*7+clamp(warm[i],-1,1)*26-d*48-layer*13
    const tan=pulpColor-(cutEdge?8:0)
    rgba(color,j,tan+16,tan*.823+8,tan*.60+6)
    // Individual visible fibers remain tactile; fragment recesses have correlated pigment and roughness.
    height[i]=.038*pulp+.025*pressure+.011*micro+f*.045-d*.017-layer*.032+roll*.004
    rgba(roughness,j,222+f*15+d*12+pulp*8+pressure*10+layer*10)
  }
  const h=(x:number,y:number)=>height[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(h(x-1,y)-h(x+1,y))*2.45,dy=(h(x,y-1)-h(x,y+1))*2.45,l=Math.hypot(dx,dy,1)
    rgba(normal,(y*size+x)*4,127.5*(1+dx/l),127.5*(1+dy/l),127.5*(1+1/l))
  }
  return {size,color,normal,roughness,height,fibers,flecks}
}
function texture(bytes:Uint8Array,size:number,srgb:boolean){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
function material(f:PaperMaps,isEdge:boolean){
  return new THREE.MeshPhysicalMaterial({map:texture(f.color,f.size,true),
    roughnessMap:texture(f.roughness,f.size,false),normalMap:texture(f.normal,f.size,false),
    roughness:1,metalness:0,ior:1.47,specularIntensity:.22,envMapIntensity:.18,
    normalScale:new THREE.Vector2(isEdge?.8:.68,isEdge?.8:.68),clearcoat:0,
    sheen:.1,sheenColor:new THREE.Color(0xe5b77e),sheenRoughness:1})
}
const kraft={kind:'material',id:'kraft-paper',title:'Kraft Paper',
  create(ctx){
    return {surface:material(kraftMaps(ctx.seed,ctx.mobile),false),
      edge:material(kraftMaps(ctx.seed,ctx.mobile,true),true),
      ink:'#2a1a0c',accent:'#493119',background:'#d0aa77'}
  }
} satisfies MaterialAsset
export default kraft

