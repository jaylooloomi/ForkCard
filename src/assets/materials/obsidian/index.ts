import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Obsidian is natural volcanic glass: smooth nonmetal dielectric with subtle,
// curved conchoidal flow lines and a dark brown-black absorption at its thin edge.
const sat=(x:number)=>Math.max(0,Math.min(1,x))
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(t:number)=>t*t*(3-2*t)
function hash(x:number,y:number,s:number){
  let n=Math.imul(x+117,0x9e3779b1)^Math.imul(y+503,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(u:number,v:number,k:number,s:number){
  const x=u*k,y=v*k,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
  return lerp(lerp(hash(i,j,s),hash(i+1,j,s),a),lerp(hash(i,j+1,s),hash(i+1,j+1,s),a),b)
}
function px(a:Uint8Array,i:number,r:number,g=r,b=r){
  a[i]=Math.round(255*sat(r/255));a[i+1]=Math.round(255*sat(g/255));a[i+2]=Math.round(255*sat(b/255));a[i+3]=255
}
export function obsidianOptics(seed:number,mobile:boolean){
  const size=mobile?128:256,n=size*size
  const body=new Uint8Array(4*n),rough=new Uint8Array(4*n),normal=new Uint8Array(4*n)
  const relief=new Float32Array(n),flows=new Float32Array(n),specs=new Uint8Array(n)
  const phase=hash(37,12,seed)*Math.PI*2
  // Two recentreable broad shell arcs originate outside the UV rectangle:
  // they are local interruptions in cooling flow, not repeating stripes or cracks.
  const ox=-.32-.17*hash(15,12,seed),oy=.25+.5*hash(76,15,seed)
  const sx=1.1+.36*hash(45,17,seed),sy=-.16-.24*hash(4,22,seed)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    const warpX=(noise(u,v,4,seed^0x11)-.5)*.056,warpY=(noise(u,v,4,seed^0x22)-.5)*.05
    const d1=Math.hypot(u+warpX-ox,(v+warpY-oy)*1.16)
    const d2=Math.hypot((u+warpX-sx)*.8,v+warpY-sy)
    const arc=(d:number,offset:number,width:number)=>Math.exp(-Math.pow((d-offset)/width,2))
    let a=0
    for(let j=0;j<4;j++)a+=arc(d1,.49+j*.174+.012*Math.sin(phase+j),.011+j*.002)*(1-j*.125)
    let b=0
    for(let j=0;j<3;j++)b+=arc(d2,.62+j*.22,.015+j*.002)*(1-j*.15)
    const cloud=noise(u,v,6,seed^0x52)
    // Gate curvature in patches; most of the card remains glossy black glass.
    const flow=sat((a*.76+b*.38)*smooth(sat((cloud-.22)*1.8)))
    const smoke=noise(u,v,3,seed^0x71)
    const micro=noise(u,v,mobile?51:101,seed^0x72)-.5
    const q=hash(x,y,seed^0x73),speck=q>.9974?1:0
    const k=y*size+x,i=k*4
    flows[k]=flow;specs[k]=speck
    // In contrast to steel, there is no metalness field or directional grind.
    const dark=34+14*smoke+flow*9+micro*2+speck*11
    px(body,i,dark+2*smoke,dark+1,dark+3)
    px(rough,i,90+flow*53+smoke*12+speck*9)
    relief[k]=flow*.055+micro*.02+(smoke-.5)*.015
  }
  const h=(x:number,y:number)=>relief[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=.65*(h(x-1,y)-h(x+1,y)),dy=.65*(h(x,y-1)-h(x,y+1)),l=Math.hypot(dx,dy,1)
    px(normal,(y*size+x)*4,127.5*(1+dx/l),127.5*(1+dy/l),127.5*(1+1/l))
  }
  return {size,body,rough,normal,flows,specs}
}
function map(data:Uint8Array,size:number,color=false){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
/** Two cool, broad studio reflections with an understated warm edge light. */
function studio(mobile:boolean){
  const w=mobile?128:256,h=w/2,rgba=new Uint8Array(w*h*4)
  const dist=(a:number,b:number)=>Math.min(Math.abs(a-b),1-Math.abs(a-b))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h
    const key=Math.exp(-Math.pow(dist(u,.17)/.13,6)-Math.pow((v-.28)/.13,6))
    const rim=Math.exp(-Math.pow(dist(u,.73)/.047,4)-Math.pow((v-.44)/.2,4))
    const soft=Math.exp(-Math.pow(dist(u,.45)/.16,2)-Math.pow((v-.61)/.23,2))
    const base=12+19*Math.sin(Math.PI*v)
    px(rgba,(y*w+x)*4,base+210*key+184*rim+12*soft,base+216*key+163*rim+17*soft,base+228*key+130*rim+24*soft)
  }
  const t=new THREE.DataTexture(rgba,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping
  t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true
  return t
}
const obsidian={
  kind:'material',id:'obsidian',title:'Obsidian',
  create(ctx){
    const p=obsidianOptics(ctx.seed,ctx.mobile)
    const body=map(p.body,p.size,true),rough=map(p.rough,p.size),normal=map(p.normal,p.size),envMap=studio(ctx.mobile)
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#fafafa',map:body,roughnessMap:rough,normalMap:normal,
      normalScale:new THREE.Vector2(.27,.27),envMap,
      metalness:0,roughness:.29,ior:1.5,specularIntensity:1,
      envMapIntensity:1.13,transmission:ctx.mobile?0:.095,
      thickness:.84,attenuationColor:'#3b2927',attenuationDistance:.19
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#382f2e',metalness:0,roughness:.092,ior:1.5,
      envMap,envMapIntensity:1.35,specularIntensity:1,
      transmission:ctx.mobile?0:.18,thickness:.21,
      attenuationColor:'#50372a',attenuationDistance:.23
    })
    // Core owns both materials and the unique reachable textures; no custom disposer.
    return {surface,edge,ink:'#f8f4ed',accent:'#d9c3a3',background:'#1d1d22'}
  }
} satisfies MaterialAsset
export default obsidian
