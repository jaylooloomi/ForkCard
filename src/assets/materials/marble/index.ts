import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Honed ivory marble, with warped, irregular mineral seams interrupted by
// quieter calcite clouds. All maps are generated from the same seeded field.
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const blend=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(x:number)=>x*x*(3-2*x)
function hash(i:number,j:number,s:number){
  let n=Math.imul(i+53,0x9e3779b1)^Math.imul(j-107,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad); n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(u:number,v:number,f:number,s:number){
  const x=u*f,y=v*f,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
  return blend(blend(hash(i,j,s),hash(i+1,j,s),a),blend(hash(i,j+1,s),hash(i+1,j+1,s),a),b)
}
function cloud(u:number,v:number,s:number){
  return .56*noise(u,v,3,s)+.28*noise(u,v,7,s^0x29)+.11*noise(u,v,15,s^0x91)+.05*noise(u,v,37,s^0x52)
}
function band(d:number,w:number){return Math.exp(-Math.pow(d/w,2))}
function rgba(data:Uint8Array,i:number,r:number,g=r,b=r){
  data[i]=Math.round(255*clamp(r/255));data[i+1]=Math.round(255*clamp(g/255))
  data[i+2]=Math.round(255*clamp(b/255));data[i+3]=255
}
export function marbleMaps(seed:number,mobile:boolean){
  const size=mobile?128:256,n=size*size
  const color=new Uint8Array(n*4),roughness=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const veinField=new Float32Array(n),cloudField=new Float32Array(n),relief=new Float32Array(n)
  // Nonperiodic, seeded seam directions/positions; branch sites are stable
  // along the main seam so the thinner strands physically rejoin it.
  const flip=hash(5,2,seed)>.5?1:-1
  const tilt=(.60+.24*hash(7,9,seed))*flip
  const offsets=[.07+.17*hash(29,7,seed),.56+.18*hash(41,5,seed),1.03+.13*hash(53,3,seed)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    // Three scales of lateral displacement: broad fold, meander, granular boundary.
    const broad=(noise(u,v,2.1,seed^0x45)-.5)*.36
    const medium=(noise(u,v,6.4,seed^0x56)-.5)*.111
    const fine=(noise(u,v,24,seed^0x67)-.5)*.024
    const h=(v-.5)-tilt*(u-.5)+.52+broad+medium+fine
    const stone=cloud(u,v,seed^0x89)
    const grain=noise(u,v,mobile?68:125,seed^0x8a)-.5
    let seam=0,halo=0,minor=0
    for(let j=0;j<offsets.length;j++){
      const o=offsets[j],localWidth=.006+.013*noise(u,v,8,seed^(0x9d+j*67))
      const distance=h-o
      // Broad translucent mineral halo and narrow darker seam are separate.
      const interruption=.59+.41*noise(u,v,10,seed^(0x12+j*45))
      seam=Math.max(seam,band(distance,localWidth)*interruption)
      halo=Math.max(halo,.66*band(distance,localWidth*3.3))
      // At each join the branch distance is exactly the primary vein distance.
      // A tapered arch opens on one side and rejoins the parent a short way away.
      const join=.10+.18*hash(j,17,seed)
      const len=.47+.28*hash(j,21,seed)
      const t=clamp((u-join)/len)
      const arch=Math.pow(Math.sin(Math.PI*t),1.18)*(.055+.095*hash(j,28,seed))*(j%2?-1:1)
      const joinGate=Math.sin(Math.PI*t)
      minor=Math.max(minor,band(distance-arch,localWidth*.43)*joinGate*.82)
      if(j===1){
        const t2=clamp((v-(.26+.09*hash(11,3,seed)))/.58)
        minor=Math.max(minor,band(distance+.085*Math.sin(Math.PI*t2),localWidth*.37)*Math.sin(Math.PI*t2)*.61)
      }
    }
    const vein=clamp(seam*.83+minor*.76)
    // Mostly ivory calcite, cooler grey mineral seam, selective muted taupe.
    const calcite=stone-.5
    const warmer=noise(u,v,5,seed^0x33)
    const darkening=vein*(74+28*warmer)+halo*24
    const tone=241+calcite*23+grain*3.9-darkening
    const i=(y*size+x)*4,k=y*size+x
    rgba(color,i,tone+4.1+vein*4.5,tone+1.3,tone-7.2-vein*(1.7+warmer*5))
    const r=151+vein*39+halo*11+(stone-.5)*22+grain*5
    rgba(roughness,i,r)
    veinField[k]=vein;cloudField[k]=stone
    // Microscopic relief only: honed stone is not deeply cracked.
    relief[k]=stone*.032+grain*.013-vein*.045-halo*.012
  }
  const at=(x:number,y:number)=>relief[Math.min(size-1,Math.max(0,y))*size+Math.min(size-1,Math.max(0,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(at(x-1,y)-at(x+1,y))*.85,dy=(at(x,y-1)-at(x,y+1))*.85,l=Math.hypot(dx,dy,1)
    rgba(normal,(y*size+x)*4,127.5*(1+dx/l),127.5*(1+dy/l),127.5*(1+1/l))
  }
  return {size,color,roughness,normal,veinField,cloudField}
}
function texture(data:Uint8Array,size:number,srgb:boolean){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true;return t
}
function studio(mobile:boolean){
  const w=mobile?128:256,h=w/2,bytes=new Uint8Array(w*h*4)
  const wrap=(u:number,v:number)=>Math.min(Math.abs(u-v),1-Math.abs(u-v))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h
    const window=Math.exp(-Math.pow(wrap(u,.16)/.16,6)-Math.pow((v-.24)/.17,4))
    const rim=Math.exp(-Math.pow(wrap(u,.72)/.041,4)-Math.pow((v-.47)/.22,4))
    const fill=34+47*Math.sin(Math.PI*v)
    rgba(bytes,(y*w+x)*4,fill+164*window+124*rim,fill+169*window+106*rim,fill+176*window+92*rim)
  }
  const t=new THREE.DataTexture(bytes,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping
  t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t
}
const marble={
  kind:'material',id:'marble',title:'Marble',
  create(ctx){
    const p=marbleMaps(ctx.seed,ctx.mobile),map=texture(p.color,p.size,true),roughnessMap=texture(p.roughness,p.size,false),normalMap=texture(p.normal,p.size,false),envMap=studio(ctx.mobile)
    // Honed face diffuses highlights; the bevel is more polished yet still stone.
    const surface=new THREE.MeshPhysicalMaterial({map,roughnessMap,normalMap,envMap,color:'#fffdf8',roughness:.74,metalness:0,ior:1.56,
      normalScale:new THREE.Vector2(.50,.50),envMapIntensity:.53,clearcoat:.10,clearcoatRoughness:.54})
    const edge=new THREE.MeshPhysicalMaterial({map,roughnessMap,normalMap,envMap,color:'#f7f2e8',roughness:.32,metalness:0,ior:1.56,
      normalScale:new THREE.Vector2(.21,.21),envMapIntensity:.72,clearcoat:.24,clearcoatRoughness:.22})
    // Shared scene discovers and disposes unique resources; no second owner.
    return {surface,edge,ink:'#292724',accent:'#605750',background:'#eee9e0'}
  }
} satisfies MaterialAsset
export default marble
