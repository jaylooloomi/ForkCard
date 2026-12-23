import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Original honed cast concrete. Procedural cement paste, pinholes, sand and
// angular mineral fragments; no image downloads or borrowed patterns.
const clamp=(n:number,min=0,max=1)=>Math.max(min,Math.min(max,n))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const ease=(x:number)=>x*x*(3-2*x)
function hash(x:number,y:number,s:number){
  let v=Math.imul(x+173,0x9e3779b1)^Math.imul(y+643,0x85ebca6b)^s
  v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b)
  return ((v^(v>>>16))>>>0)/4294967296
}
function noise(u:number,v:number,nx:number,ny:number,s:number){
  const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),a=ease(x-ix),b=ease(y-iy)
  return mix(mix(hash(ix,iy,s),hash(ix+1,iy,s),a),mix(hash(ix,iy+1,s),hash(ix+1,iy+1,s),a),b)
}
function stamp(u:number,v:number,n:number,s:number,edge:boolean){
  const gx=u*n,gy=v*n,ix=Math.floor(gx),iy=Math.floor(gy)
  let voidDepth=0,sand=0,stoneHue=0
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const x=ix+i,y=iy+j
    const cx=x+.09+.82*hash(x,y,s^0x178b),cy=y+.09+.82*hash(x,y,s^0xe327)
    const t=hash(x,y,s^0x9d4c),strength=.42+.58*hash(x,y,s^0xac59)
    const r=.035+(edge?.18:.133)*Math.pow(hash(x,y,s^0x5e),1.25)
    const theta=hash(x,y,s^0x42)*6.283185307
    const xx=gx-cx,yy=gy-cy,dx=(xx*Math.cos(theta)-yy*Math.sin(theta))/r
    const dy=(xx*Math.sin(theta)+yy*Math.cos(theta))/(r*(.58+.42*hash(x,y,s^0xe7)))
    if(t<.37){
      const d2=dx*dx+dy*dy
      if(d2<1.2)voidDepth=Math.max(voidDepth,ease(clamp(1-d2/1.2))*strength)
    }else if(t>(edge?.60:.78)){
      // Angular sand / mineral chips viewed in section, not Voronoi granite.
      const d=Math.max(Math.abs(dx),Math.abs(dy),.72*(Math.abs(dx)+Math.abs(dy)))
      if(d<1.0){
        const coverage=ease(clamp((1-d)/.42))*strength
        if(coverage>sand){sand=coverage;stoneHue=hash(x,y,s^0x3bc9)*2-1}
      }
    }
  }
  return {voidDepth,sand,stoneHue}
}
function put(out:Uint8Array,i:number,r:number,g=r,b=r){
  out[i]=Math.round(clamp(r,0,255));out[i+1]=Math.round(clamp(g,0,255));out[i+2]=Math.round(clamp(b,0,255));out[i+3]=255
}
export function concreteMaps(seed:number,mobile:boolean,edge=false){
  const size=edge?(mobile?64:128):(mobile?128:256),n=size*size
  const body=new Uint8Array(n*4),rough=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const height=new Float32Array(n),voids=new Float32Array(n),aggregate=new Float32Array(n)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,k=y*size+x,i=k*4
    const cloud=.62*noise(u,v,5,4,seed^0x9381)+.38*noise(u,v,15,17,seed^0x687c)-.5
    const warmth=noise(u,v,4,7,seed^0x8f4d)-.5
    const sandGrain=noise(u,v,101,113,seed^0x7ba9)-.5
    const trowel=noise(u,v,3,39,seed^0x9427)-.5
    // Faint cast/formwork grain, not coarse timber board imprint.
    const band=Math.sin(2*Math.PI*(v*11+.035*Math.sin(u*6.28+seed*.0001)))
    const c=stamp(u,v,edge?26:39,seed^0x13da,edge)
    voids[k]=c.voidDepth;aggregate[k]=c.sand
    const base=(edge?157:186)+cloud*31+trowel*7+band*1.8+sandGrain*6-47*c.voidDepth+22*c.sand*c.stoneHue
    put(body,i,clamp(base+warmth*7+1,edge?100:133,edge?184:220),clamp(base+warmth*2,edge?100:133,edge?184:220),clamp(base-warmth*8-3,edge?98:132,edge?182:219))
    const rr=(edge?234:205)+cloud*15+sandGrain*12+31*c.voidDepth-19*c.sand+trowel*8
    put(rough,i,clamp(rr,170,255))
    height[k]=cloud*.025+trowel*.012+band*.003+sandGrain*.032-c.voidDepth*(edge?.21:.14)+c.sand*(edge?.056:.034)
  }
  const at=(x:number,y:number)=>height[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(at(x-1,y)-at(x+1,y))*3.1,dy=(at(x,y-1)-at(x,y+1))*3.1,d=Math.hypot(dx,dy,1)
    put(normal,(y*size+x)*4,127.5*(1+dx/d),127.5*(1+dy/d),127.5*(1+1/d))
  }
  return {size,body,rough,normal,height,voids,aggregate}
}
function texture(data:Uint8Array,size:number,srgb=false){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.name=srgb?'Honed concrete cement pigment':'Concrete linear microstructure'
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const concrete={
  id:'concrete',kind:'material',title:'Concrete',
  create(ctx){
    const face=concreteMaps(ctx.seed,ctx.mobile),cut=concreteMaps(ctx.seed^0x7d52,ctx.mobile,true)
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:texture(face.body,face.size,true),roughnessMap:texture(face.rough,face.size),normalMap:texture(face.normal,face.size),
      metalness:0,roughness:1,normalScale:new THREE.Vector2(.74,.74),ior:1.48,specularIntensity:.32,envMapIntensity:.42,clearcoat:0
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:texture(cut.body,cut.size,true),roughnessMap:texture(cut.rough,cut.size),normalMap:texture(cut.normal,cut.size),
      metalness:0,roughness:1,normalScale:new THREE.Vector2(.95,.95),ior:1.47,specularIntensity:.21,envMapIntensity:.32,clearcoat:0
    })
    return {surface,edge,ink:'#141a1d',accent:'#253f41',background:'#bbb9b6'}
  }
} satisfies MaterialAsset
export default concrete
