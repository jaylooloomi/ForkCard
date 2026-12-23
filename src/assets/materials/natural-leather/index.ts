import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(v:number)=>v*v*(3-2*v)
function hash(x:number,y:number,s:number){
  let n=Math.imul(x+113,0x9e3779b1)^Math.imul(y-71,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(x:number,y:number,s:number){
  const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b)
  return mix(mix(hash(a,b,s),hash(a+1,b,s),u),mix(hash(a,b+1,s),hash(a+1,b+1,s),u),v)
}
function rgba(a:Uint8Array,p:number,r:number,g=r,b=r){
  a[p]=Math.round(255*clamp(r/255));a[p+1]=Math.round(255*clamp(g/255));a[p+2]=Math.round(255*clamp(b/255));a[p+3]=255
}
type LeatherField={size:number;color:Uint8Array;roughness:Uint8Array;normal:Uint8Array;height:Float32Array;creases:Float32Array;follicles:Float32Array}

/** Full-grain aniline leather: dermal pebbles separated by fine creases,
 * individual shallow hair follicles and softly varying dye. Creases and pores
 * modulate the same color, height and roughness field. The cut edge exposes
 * compressed leather fibers instead of the same stamped grain. */
export function leatherMaps(seed:number,mobile:boolean,cutEdge=false):LeatherField{
  const size=cutEdge?(mobile?64:128):(mobile?128:256),n=size*size
  const color=new Uint8Array(n*4),roughness=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const height=new Float32Array(n),creases=new Float32Array(n),follicles=new Float32Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,k=y*size+x,p=k*4
    const dye=noise(u*4.3,v*4.7,seed^0x29)*.65+noise(u*12,v*11,seed^0x504)*.35
    const grain=noise(u*160,v*154,seed^0x53)
    if(cutEdge){
      // A compacted edge shows torn fiber strands beneath the finished outer grain.
      const fib=noise(u*41,v*8+u*.45,seed^0x7a)
      const fine=noise(u*155,v*20,seed^0x9a)
      const layers=noise(u*8,v*64,seed^0x1e)
      const tone=128+(dye-.5)*24+(fib-.5)*24+(fine-.5)*19+(layers-.5)*11
      rgba(color,p,tone,tone*.69,tone*.48)
      rgba(roughness,p,208+(grain-.5)*23)
      height[k]=fib*.025+fine*.04+layers*.016
      continue
    }
    // Elongated, irregularly warped dermal grain. Rounded high plateaus and
    // hairline crease troughs, not cork-style separate, high-contrast chips.
    const px=u*31+.62*(noise(u*7,v*6,seed^0x51)-.5)+.52*(noise(u*27,v*30,seed^0x96)-.5)
    const py=v*35+.58*(noise(u*8,v*7,seed^0x35)-.5)+.44*(noise(u*33,v*25,seed^0x7d)-.5)
    const ix=Math.floor(px),iy=Math.floor(py)
    let a=Infinity,b=Infinity,cx=ix,cy=iy
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const gx=ix+i,gy=iy+j
      const sx=gx+.18+.64*hash(gx,gy,seed^0x31),sy=gy+.18+.64*hash(gx,gy,seed^0x42)
      const d=(px-sx)**2+(py-sy)**2
      if(d<a){b=a;a=d;cx=gx;cy=gy}else if(d<b)b=d
    }
    const crease=Math.pow(1-clamp((Math.sqrt(b)-Math.sqrt(a))/.22),2.1)
    const dome=1-clamp(Math.sqrt(a)*.76)
    const px2=u*53+.46*(noise(u*18,v*21,seed^0x755)-.5)
    const py2=v*59+.35*(noise(u*19,v*16,seed^0x47a)-.5)
    const ii=Math.floor(px2),jj=Math.floor(py2)
    let pore=0
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const f=ii+i,g=jj+j
      if(hash(f,g,seed^0x71)<.55)continue
      const xx=f+.15+.7*hash(f,g,seed^0x83),yy=g+.15+.7*hash(f,g,seed^0x93)
      const dx=px2-xx,dy=py2-yy
      const oval=Math.sqrt((dx+.25*dy)**2+(dy*1.75)**2)
      pore=Math.max(pore,Math.pow(1-clamp(oval/.22),2))
    }
    const micro=noise(u*88,v*98,seed^0xa7)
    // Rare narrow curving compressed wrinkles across several grain cells.
    const wrinkleField=noise(u*20+1.15*noise(u*5,v*8,seed^0x62),v*6.5,seed^0x52)
    const fold=Math.pow(1-clamp(Math.abs(wrinkleField-.51)/.065),2)*clamp((noise(u*8,v*9,seed^0x94)-.46)*2.5)
    const inner=hash(cx,cy,seed^0x11)
    const tone=99+(dye-.5)*36+(inner-.5)*9+(micro-.5)*13+(grain-.5)*8
      +dome*8-crease*17-pore*25-fold*10
    rgba(color,p,tone+7,tone*.59+3,tone*.36+5)
    rgba(roughness,p,161+(micro-.5)*20+(dye-.5)*17+crease*32+pore*45+fold*18)
    creases[k]=crease;follicles[k]=pore
    height[k]=.04*dome+.018*micro+.011*grain-crease*.075-pore*.057-fold*.046
  }
  const h=(x:number,y:number)=>height[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  const scale=(size/128)*1.75
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const nx=(h(x-1,y)-h(x+1,y))*scale,ny=(h(x,y-1)-h(x,y+1))*scale,l=Math.hypot(nx,ny,1)
    rgba(normal,(y*size+x)*4,127.5*(1+nx/l),127.5*(1+ny/l),127.5*(1+1/l))
  }
  return {size,color,roughness,normal,height,creases,follicles}
}
function texture(bytes:Uint8Array,size:number,color:boolean){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const leather={
  kind:'material',id:'natural-leather',title:'Natural Leather',
  create(ctx){
    const f=leatherMaps(ctx.seed,ctx.mobile),e=leatherMaps(ctx.seed,ctx.mobile,true)
    const surface=new THREE.MeshPhysicalMaterial({map:texture(f.color,f.size,true),roughnessMap:texture(f.roughness,f.size,false),
      normalMap:texture(f.normal,f.size,false),roughness:1,metalness:0,ior:1.46,normalScale:new THREE.Vector2(.78,.78),
      clearcoat:.14,clearcoatRoughness:.55,specularIntensity:.52,envMapIntensity:.38,sheen:.12,sheenColor:'#a66f4c',sheenRoughness:.63})
    const edge=new THREE.MeshPhysicalMaterial({map:texture(e.color,e.size,true),roughnessMap:texture(e.roughness,e.size,false),
      normalMap:texture(e.normal,e.size,false),roughness:1,metalness:0,ior:1.45,normalScale:new THREE.Vector2(.88,.88),
      clearcoat:0,specularIntensity:.28,envMapIntensity:.18})
    // All textures are reachable from the materials and are core-owned.
    return {surface,edge,ink:'#fff4df',accent:'#f2d4a3',background:'#623c2a'}
  }
} satisfies MaterialAsset
export default leather
