import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(x:number)=>x*x*(3-2*x)
function hash(x:number,y:number,s:number){
  let n=Math.imul(x+97,0x9e3779b1)^Math.imul(y-17,0x85ebca77)^s
  n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
function noise(x:number,y:number,s:number){
  const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
  return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b)
}
function rgba(a:Uint8Array,p:number,r:number,g=r,b=r){
  a[p]=Math.round(255*clamp(r/255));a[p+1]=Math.round(255*clamp(g/255));a[p+2]=Math.round(255*clamp(b/255));a[p+3]=255
}
type CorkField={size:number;color:Uint8Array;roughness:Uint8Array;normal:Uint8Array;fissures:Float32Array;pores:Float32Array;height:Float32Array}

/** A pressed natural cork sheet. Warped nearest-cell boundaries resemble torn
 * compressed granules, with a different warm tone in each chip. Dark seams and
 * cellular pores share a height/roughness field instead of unrelated noise. */
export function corkMaps(seed:number,mobile:boolean,cutEdge=false):CorkField{
  const size=cutEdge?(mobile?64:128):(mobile?128:256),n=size*size
  const color=new Uint8Array(n*4),roughness=new Uint8Array(n*4),normal=new Uint8Array(n*4)
  const fissures=new Float32Array(n),pores=new Float32Array(n),height=new Float32Array(n)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const u=(i+.5)/size,v=(j+.5)/size,k=j*size+i,p=k*4
    // Domain warp makes jagged, compressed nonhexagonal granules.
    const x=u*(cutEdge?13:18)+.55*(noise(u*31,v*34,seed^0x91)-.5)+.18*(noise(u*82,v*75,seed^0x82)-.5)
    const y=v*(cutEdge?36:20)+.63*(noise(u*32,v*29,seed^0x16)-.5)+.19*(noise(u*72,v*85,seed^0x37)-.5)
    const ix=Math.floor(x),iy=Math.floor(y)
    let a=Infinity,b=Infinity,cx=ix,cy=iy
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const gx=ix+dx,gy=iy+dy
      const px=gx+.12+.76*hash(gx,gy,seed^0x31),py=gy+.14+.72*hash(gx,gy,seed^0x47)
      const dist=(x-px)**2+(y-py)**2
      if(dist<a){b=a;a=dist;cx=gx;cy=gy}else if(dist<b){b=dist}
    }
    const seam=Math.pow(1-clamp((Math.sqrt(b)-Math.sqrt(a))/.135),1.75)
    const chip=hash(cx,cy,seed^0x98),age=hash(cx,cy,seed^0xa3)
    const coarse=noise(u*10,v*10,seed^0x71)
    const flakes=noise(u*56,v*64,seed^0x29)
    const micro=noise(u*150,v*144,seed^0x42)
    // Tiny cellular pores and long slit-like lenticels in selected bark fragments.
    const cellular=clamp((noise(u*96,v*88,seed^0xcb)-.68)/.26)
    const slit=clamp((noise(u*123,v*57,seed^0x64)-.76)/.24)*clamp((age-.42)/.58)
    const pore=clamp(cellular*.95+slit*.68)
    const grain=hash(i,j,seed^0x7d)
    const tone=203+(chip-.5)*48+(coarse-.5)*16+(flakes-.5)*18+(grain-.5)*8
      -seam*(50+age*19)-pore*42-(cutEdge?10:0)
    // Natural pale honey cork; reddish brown joints and microscopic dark pores.
    rgba(color,p,tone+14,tone*.78+10,tone*.52+9)
    const rough=209+(chip-.5)*15+seam*23+pore*22+(micro-.5)*12+(cutEdge?5:0)
    rgba(roughness,p,rough)
    fissures[k]=seam;pores[k]=pore
    height[k]=.065*(chip-.5)+.033*(flakes-.5)+.018*(micro-.5)-seam*.096-pore*.081
  }
  const z=(x:number,y:number)=>height[Math.max(0,Math.min(size-1,y))*size+Math.max(0,Math.min(size-1,x))]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const nx=(z(x-1,y)-z(x+1,y))*2.2,ny=(z(x,y-1)-z(x,y+1))*2.2,l=Math.hypot(nx,ny,1)
    rgba(normal,(y*size+x)*4,127.5*(1+nx/l),127.5*(1+ny/l),127.5*(1+1/l))
  }
  return {size,color,roughness,normal,fissures,pores,height}
}
function texture(bytes:Uint8Array,size:number,srgb:boolean){
  const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const cork={
  kind:'material',id:'cork',title:'Cork',
  create(ctx){
    const f=corkMaps(ctx.seed,ctx.mobile),e=corkMaps(ctx.seed,ctx.mobile,true)
    const surface=new THREE.MeshPhysicalMaterial({map:texture(f.color,f.size,true),roughnessMap:texture(f.roughness,f.size,false),
      normalMap:texture(f.normal,f.size,false),roughness:1,metalness:0,ior:1.45,normalScale:new THREE.Vector2(.65,.65),
      clearcoat:0,specularIntensity:.38,envMapIntensity:.23})
    const edge=new THREE.MeshPhysicalMaterial({map:texture(e.color,e.size,true),roughnessMap:texture(e.roughness,e.size,false),
      normalMap:texture(e.normal,e.size,false),roughness:1,metalness:0,ior:1.45,normalScale:new THREE.Vector2(.72,.72),
      clearcoat:0,specularIntensity:.30,envMapIntensity:.19})
    // All textures remain reachable from the two core-owned materials.
    return {surface,edge,ink:'#25190e',accent:'#493019',background:'#ceac7c'}
  }
} satisfies MaterialAsset
export default cork
