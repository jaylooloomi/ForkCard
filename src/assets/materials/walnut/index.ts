import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(x:number)=>x*x*(3-2*x)
const gauss=(x:number)=>Math.exp(-x*x)
const pulse=(p:number,w:number)=>gauss(Math.sin(Math.PI*p)/w)

function hash(i:number,j:number,s:number){
  let n=Math.imul(i+17,0x9e3779b1)^Math.imul(j-29,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(u:number,v:number,fx:number,fy:number,s:number){
  const x=u*fx,y=v*fy,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
  return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b)
}
function rgba(data:Uint8Array,k:number,r:number,g=r,b=r){
  data[k]=Math.round(255*clamp(r/255));data[k+1]=Math.round(255*clamp(g/255));data[k+2]=Math.round(255*clamp(b/255));data[k+3]=255
}
type Field={size:number;color:Uint8Array;roughness:Uint8Array;normal:Uint8Array;grain:Float32Array;pores:Float32Array;knot:Float32Array}

/** Longitudinal walnut veneer, with a cathedral figure opening along the
 * board's length and two small, non-repeating sound knots. Tangent-aligned
 * vessel pores, annual latewood, relief and oil uptake share one field. */
export function walnutMaps(seed:number,mobile:boolean,endgrain=false):Field{
  const size=endgrain?(mobile?64:128):(mobile?128:256),n=size*size
  const color=new Uint8Array(n*4),roughness=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const grain=new Float32Array(n),pores=new Float32Array(n),knot=new Float32Array(n),relief=new Float32Array(n)
  const center=.42+hash(4,2,seed)*.15
  const knots=[{x:.15+hash(22,8,seed)*.11,y:.58+hash(7,13,seed)*.20,r:.018+hash(1,3,seed)*.013},
    {x:.77+hash(11,9,seed)*.09,y:.15+hash(9,8,seed)*.17,r:.011+hash(7,5,seed)*.009}]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,k=y*size+x,i=k*4
    const drift=.034*Math.sin(v*6.4+seed*.012)+.064*(noise(u,v,3,1.8,seed^0x54)-.5)+.013*(noise(u,v,10,5,seed^0x21)-.5)
    const warped=u-center+drift
    // A radial cross-section cut along the tree axis produces elongated U/cathedral
    // bands: more movement transverse to the grain than along it.
    const arch=Math.sqrt(warped*warped+Math.pow(.17*(v+.24),2))
    let phase=arch*22+(noise(u,v,5,2,seed^0x19)-.5)*.86
    let knotDark=0,knotBand=0,knotInfluence=0
    for(const p of knots){
      const dx=u-p.x,dy=(v-p.y)*.48,r=Math.hypot(dx,dy),influence=gauss(r/(p.r*2.8))
      // Continuous local deflection wraps nearby growth lines around the knot.
      phase-=Math.sign(dx)*influence*1.20
      knotInfluence=Math.max(knotInfluence,influence)
      knotBand=Math.max(knotBand,pulse(r/p.r*2.65,.27)*influence)
      knotDark=Math.max(knotDark,gauss(r/(p.r*.65)))
    }
    if(endgrain){
      // Cut edge exposes concentric annual growth arcs, rather than varnishing
      // the longitudinal face around the bevel.
      const cx=.14+hash(7,6,seed)*.72,cy=-.64
      phase=Math.hypot(u-cx,(v-cy)*.42)*19+noise(u,v,7,5,seed^0xc2)*.42
      knotDark=0;knotBand=0;knotInfluence=0
    }
    const early=pulse(phase+.32,.43)*.31
    const late=pulse(phase,.22)*(.67+.33*noise(u,v,7,3,seed^0x31))
    const striation=noise(u+drift,v,endgrain?88:91,endgrain?75:12,seed^0x13)
    const fine=pulse(phase*2.7+.16+striation*.30,.16)*.24
    const vessel=noise(u+drift,v,endgrain?size*.85:size*.78,endgrain?size*.85:size*.26,seed^0x5c)
    // Pores sit preferentially in earlywood; rare elongated vessels form fine
    // dark dashes. Their relief and roughness arise from the same pore mask.
    const pore=clamp((vessel-.63)/.32)*(.38+.62*early/.31)
    const band=clamp(late*.73+fine+early*.32+knotBand*.55)
    const colorCloud=noise(u,v,3,2,seed^0xa7)*.67+noise(u,v,8,4,seed^0x81)*.33
    const waviness=noise(u+drift,v,23,4,seed^0x32)-.5
    const dark=band*23+pore*17+knotDark*28
    const tone=100+(colorCloud-.5)*40+waviness*10-dark-(endgrain?8:0)
    // Warm brown heartwood, pale chocolate earlywood and deeper reddish latewood.
    rgba(color,i,tone+13,tone*.68+4.5,tone*.45+5)
    const r=(endgrain?133:117)+band*22+pore*33+knotInfluence*12+(colorCloud-.5)*14+striation*8
    rgba(roughness,i,r)
    grain[k]=band;pores[k]=pore;knot[k]=knotDark
    // Oil-polished wood retains shallow grain and recessed vessel openings.
    relief[k]=band*.025-pore*.045-knotDark*.018+striation*.018+colorCloud*.022
  }
  const at=(x:number,y:number)=>relief[Math.max(0,Math.min(y,size-1))*size+Math.max(0,Math.min(x,size-1))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(at(x-1,y)-at(x+1,y))*1.5,dy=(at(x,y-1)-at(x,y+1))*1.5,l=Math.hypot(dx,dy,1)
    rgba(normal,(y*size+x)*4,127.5*(1+dx/l),127.5*(1+dy/l),127.5*(1+1/l))
  }
  return {size,color,roughness,normal,grain,pores,knot}
}
function texture(bytes:Uint8Array,size:number,srgb:boolean){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
function studio(mobile:boolean){
  const w=mobile?128:256,h=w/2,bytes=new Uint8Array(w*h*4)
  const angular=(a:number,b:number)=>Math.min(Math.abs(a-b),1-Math.abs(a-b))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h
    const broad=Math.exp(-Math.pow(angular(u,.18)/.17,6)-Math.pow((v-.24)/.18,4))
    const rim=Math.exp(-Math.pow(angular(u,.69)/.052,4)-Math.pow((v-.44)/.25,4))
    const fill=26+48*Math.sin(Math.PI*v)
    rgba(bytes,(y*w+x)*4,fill+155*broad+100*rim,fill+152*broad+84*rim,fill+147*broad+62*rim)
  }
  const t=new THREE.DataTexture(bytes,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping
  t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true
  return t
}
const walnut={
  kind:'material',id:'walnut',title:'Walnut',
  create(ctx){
    const f=walnutMaps(ctx.seed,ctx.mobile),e=walnutMaps(ctx.seed,ctx.mobile,true),envMap=studio(ctx.mobile)
    const map=texture(f.color,f.size,true),roughnessMap=texture(f.roughness,f.size,false),normalMap=texture(f.normal,f.size,false)
    const edgeMap=texture(e.color,e.size,true),edgeRoughnessMap=texture(e.roughness,e.size,false),edgeNormalMap=texture(e.normal,e.size,false)
    const surface=new THREE.MeshPhysicalMaterial({map,roughnessMap,normalMap,envMap,roughness:.82,metalness:0,ior:1.48,
      normalScale:new THREE.Vector2(.46,.46),envMapIntensity:.48,clearcoat:.20,clearcoatRoughness:.40})
    const edge=new THREE.MeshPhysicalMaterial({map:edgeMap,roughnessMap:edgeRoughnessMap,normalMap:edgeNormalMap,envMap,
      roughness:.96,metalness:0,ior:1.48,normalScale:new THREE.Vector2(.42,.42),envMapIntensity:.40,clearcoat:.08,clearcoatRoughness:.63})
    // All resources are reachable through the materials and core-owned.
    return {surface,edge,ink:'#fff7e9',accent:'#eed6b3',background:'#422819'}
  }
} satisfies MaterialAsset
export default walnut

