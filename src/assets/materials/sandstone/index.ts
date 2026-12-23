import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Original fine-grained sedimentary sandstone, formed from a warped sequence
// of bedding strata, sand grains, intergranular pores and cement binder.
const clamp=(x:number,min=0,max=1)=>Math.min(max,Math.max(min,x))
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(x:number)=>x*x*(3-2*x)
function hash(x:number,y:number,s:number){
  let h=Math.imul(x+109,0x9e3779b1)^Math.imul(y+667,0x85ebca6b)^s
  h=Math.imul(h^(h>>>16),0x7feb352d); h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function noise(u:number,v:number,nx:number,ny:number,s:number){
  const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),a=smooth(x-ix),b=smooth(y-iy)
  return lerp(lerp(hash(ix,iy,s),hash(ix+1,iy,s),a),lerp(hash(ix,iy+1,s),hash(ix+1,iy+1,s),a),b)
}
function sandField(u:number,v:number,count:number,seed:number){
  const x=u*count,y=v*count,ix=Math.floor(x),iy=Math.floor(y)
  let closest=Infinity,next=Infinity,gx=0,gy=0
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const cx=ix+i,cy=iy+j
    const dx=x-(cx+.12+.76*hash(cx,cy,seed)),dy=y-(cy+.12+.76*hash(cx,cy,seed^0x2839))
    const d=dx*dx+dy*dy
    if(d<closest){next=closest;closest=d;gx=cx;gy=cy}else if(d<next){next=d}
  }
  const boundary=Math.max(0,Math.sqrt(next)-Math.sqrt(closest))
  const pore=(1-smooth(clamp(boundary/.105)))*Math.max(0,hash(gx,gy,seed^0x9a65)-.25)*1.333
  // Value and mineral tint vary with each sand grain, not each pixel.
  return {pore,grain:hash(gx,gy,seed^0x5671)-.5,quartz:hash(gx,gy,seed^0xac13)}
}
function put(out:Uint8Array,i:number,r:number,g=r,b=r){
  out[i]=Math.round(clamp(r,0,255));out[i+1]=Math.round(clamp(g,0,255));out[i+2]=Math.round(clamp(b,0,255));out[i+3]=255
}
export function sandstoneMaps(seed:number,mobile:boolean,edge=false){
  const size=edge?(mobile?64:128):(mobile?128:256),n=size*size
  const body=new Uint8Array(n*4),rough=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const height=new Float32Array(n),pores=new Float32Array(n),strata=new Float32Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x,i=k*4,u=(x+.5)/size,v=(y+.5)/size
    // Thin, irregular bedding follows a shared continuous undulation field.
    const warped=v+.019*Math.sin(u*6.283+seed*.002)+.009*Math.sin(u*16.4+v*7.2)+.014*(noise(u,v,3,5,seed^0xfaa3)-.5)
    const layer=warped*(edge?19:15)
    const layerId=Math.floor(layer),phase=layer-layerId
    const lamina=hash(0,layerId,seed^0xa87b)-.5
    const saltation=1-smooth(clamp(Math.min(phase,1-phase)/(.07+.08*hash(0,layerId,seed^0x8af2))))
    const subBeds=Math.sin(layer*Math.PI*4+.9*Math.sin(u*11.5+layerId*.27))
    const bed=.74*lamina + .12*subBeds - .19*saltation
    strata[k]=bed
    const cloud=noise(u,v,7,5,seed^0x8d76)-.5
    const g=sandField(u,v,edge?31:65,seed^0x7bb1)
    const mineral=(g.quartz>.67?1:g.quartz<.13?-.9:0)*4
    const micro=noise(u,v,111,103,seed^0xbb4e)-.5
    pores[k]=g.pore
    const tone=(edge?179:201)+bed*25+g.grain*13+mineral+cloud*12+micro*5-20*g.pore
    const ochre=lamina*3.4+cloud*4.5
    put(body,i,clamp(tone+7+ochre,145,231),clamp(tone-3,138,219),clamp(tone-19-ochre,119,203))
    put(rough,i,clamp((edge?243:220)+g.pore*20-g.quartz*12+micro*10+bed*9,185,255))
    height[k]=bed*.045 + cloud*.01 + g.grain*.038 + micro*.019-g.pore*(edge?.14:.103)
  }
  const at=(x:number,y:number)=>height[clamp(y,0,size-1)*size+clamp(x,0,size-1)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(at(x-1,y)-at(x+1,y))*3.7,dy=(at(x,y-1)-at(x,y+1))*3.7,d=Math.hypot(dx,dy,1)
    put(normal,(y*size+x)*4,127.5*(1+dx/d),127.5*(1+dy/d),127.5*(1+1/d))
  }
  return {size,body,rough,normal,height,pores,strata}
}
function texture(data:Uint8Array,size:number,srgb=false){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.name=srgb?'Sandstone mineral pigment':'Sandstone linear microstructure'
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true;return t
}
const sandstone={
  id:'sandstone',kind:'material',title:'Sandstone',
  create(ctx){
    const face=sandstoneMaps(ctx.seed,ctx.mobile),cut=sandstoneMaps(ctx.seed^0x5743,ctx.mobile,true)
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:texture(face.body,face.size,true),roughnessMap:texture(face.rough,face.size),normalMap:texture(face.normal,face.size),
      metalness:0,roughness:1,normalScale:new THREE.Vector2(.8,.8),ior:1.48,specularIntensity:.29,envMapIntensity:.32,clearcoat:0
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:texture(cut.body,cut.size,true),roughnessMap:texture(cut.rough,cut.size),normalMap:texture(cut.normal,cut.size),
      metalness:0,roughness:1,normalScale:new THREE.Vector2(1,1),ior:1.46,specularIntensity:.16,envMapIntensity:.24,clearcoat:0
    })
    return {surface,edge,ink:'#211a13',accent:'#69411e',background:'#d4c4a8'}
  }
} satisfies MaterialAsset
export default sandstone
