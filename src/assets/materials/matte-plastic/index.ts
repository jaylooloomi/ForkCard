import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Premium injection-molded ABS-style shell: a fine mold-etched stipple with
// faint, low-frequency flow lines and a cleaner, smooth machined cutoff edge.
// Actual material is a non-metal, opaque dielectric rather than rubber/silicone.
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const wrap=(i:number,n:number)=>(i%n+n)%n
const smooth=(t:number)=>t*t*(3-2*t)
function hash(x:number,y:number,s:number){
 let h=Math.imul(x+2071,0x9e3779b1)^Math.imul(y+101,0x85ebca6b)^(s|0)
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b)
 return ((h^(h>>>16))>>>0)/4294967296
}
function noise(u:number,v:number,nx:number,ny:number,s:number){
 const x=u*nx,y=v*ny,ix=Math.floor(x),iy=Math.floor(y),tx=smooth(x-ix),ty=smooth(y-iy)
 const f=(a:number,b:number)=>hash(wrap(a,nx),wrap(b,ny),s)
 return mix(mix(f(ix,iy),f(ix+1,iy),tx),mix(f(ix,iy+1),f(ix+1,iy+1),tx),ty)
}
function finish(u:number,v:number,s:number,n:number,edge:boolean){
 // Slightly irregular evenly distributed mold-etch micro-pits, correlated
 // with roughness. They are shallower and much less macroscopic than rubber tread.
 const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y)
 let near=10
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const gx=ix+a,gy=iy+b,k=wrap(gx,n),l=wrap(gy,n)
   const px=gx+.26+.48*hash(k,l,s^0x91),py=gy+.26+.48*hash(k,l,s^0x52)
   near=Math.min(near,(x-px)**2+(y-py)**2)
 }
 const pit=Math.exp(-near*19)
 const grain=noise(u,v,n*2,n*2,s^0x37)
 const broad=noise(u,v,3,4,s^0xa1)
 // Faint flow/weld mark bends gently across the molded surface, not an
 // artificial embossed stripe. The edge is independent, with cutoff tracing.
 const bend=.52+.014*Math.sin(2*Math.PI*u)+.008*Math.sin(4*Math.PI*u)
 const seam=Math.exp(-(((v-bend)/.006)**2))
 const flow=.5+.5*Math.sin(2*Math.PI*(v*3+u+.10*Math.sin(2*Math.PI*u)))
 const edgeTrack=(.5+.5*Math.cos(2*Math.PI*(v*10+.12*Math.sin(2*Math.PI*u))))**5
 const shade=edge?185+4*broad+4*edgeTrack:222-4.7*pit+2.1*grain+4*broad-2*seam+1.5*flow
 const h=edge?.035*edgeTrack+.012*(grain-.5):-.15*pit+.04*(grain-.5)+.012*flow-.020*seam
 const rough=edge?.55+.04*edgeTrack:.76+.10*pit+.035*(grain-.5)-.028*seam
 return {shade,h,rough,pit,seam}
}
function put(a:Uint8Array,i:number,r:number,g=r,b=r){
 a[i]=Math.round(clamp(r,0,255));a[i+1]=Math.round(clamp(g,0,255));a[i+2]=Math.round(clamp(b,0,255));a[i+3]=255
}
export function mattePlasticMaps(seed:number,mobile:boolean,edge=false){
 const size=edge?(mobile?64:128):(mobile?128:256),n=mobile?44:86,count=size*size
 const color=new Uint8Array(count*4),normal=new Uint8Array(count*4),roughness=new Uint8Array(count*4)
 const height=new Float32Array(count),pits=new Float32Array(count),seams=new Float32Array(count)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const k=y*size+x,p=finish(x/size,y/size,seed|0,n,edge)
   height[k]=p.h;pits[k]=p.pit;seams[k]=p.seam
   put(color,k*4,p.shade-5,p.shade,p.shade+5)
   put(roughness,k*4,p.rough*255)
 }
 const get=(x:number,y:number)=>height[wrap(y,size)*size+wrap(x,size)]
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const dx=(get(x-1,y)-get(x+1,y))*.48,dy=(get(x,y-1)-get(x,y+1))*.48,L=Math.hypot(dx,dy,1)
   put(normal,(y*size+x)*4,(.5+.5*dx/L)*255,(.5+.5*dy/L)*255,(.5+.5/L)*255)
 }
 return {size,color,normal,roughness,height,pits,seams}
}
function texture(bytes:Uint8Array,size:number,color=false){
 const t=new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
 t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
 t.wrapS=t.wrapT=THREE.RepeatWrapping
 t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
 t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true
 return t
}
function make(seed:number,mobile:boolean,edge=false){
 const m=mattePlasticMaps(seed,mobile,edge)
 return new THREE.MeshPhysicalMaterial({
   color:'#ffffff',map:texture(m.color,m.size,true),normalMap:texture(m.normal,m.size),
   roughnessMap:texture(m.roughness,m.size),normalScale:new THREE.Vector2(edge?.45:.62,edge?.45:.62),
   roughness:1,metalness:0,ior:1.53,transmission:0,specularIntensity:.65,clearcoat:0,
   sheen:0
 })
}
const mattePlastic={
 kind:'material',id:'matte-plastic',title:'Matte Plastic',
 create(ctx){
   return {surface:make(ctx.seed,ctx.mobile),edge:make(ctx.seed,ctx.mobile,true),
     ink:'#172936',accent:'#315d73',background:'#dce1e6'}
 }
} satisfies MaterialAsset
export default mattePlastic
