import * as THREE from 'three'
import type {MaterialAsset} from '../../contract'

// Natural nacre comprises a layered field of overlapping growth lamellae.
// Rather than a rainbow decal, irregular, curved terraces set the phase of
// a pale body, relief, roughness and varying thin-film optical thickness.
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(t:number)=>t*t*(3-2*t)
const byte=(v:number)=>Math.round(clamp(v,0,255))
const tau=2*Math.PI
function rnd(x:number,y:number,s:number){
  let h=Math.imul(x+71,0x9e3779b1)^Math.imul(y+149,0x85ebca6b)^s
  h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function fnoise(u:number,v:number,scale:number,seed:number){
  const x=u*scale,y=v*scale,i=Math.floor(x),j=Math.floor(y)
  const a=smooth(x-i),b=smooth(y-j)
  return mix(mix(rnd(i,j,seed),rnd(i+1,j,seed),a),mix(rnd(i,j+1,seed),rnd(i+1,j+1,seed),a),b)
}

/** All maps share a coherent organic shell structure, with gentle curvature,
 * branching bands from warped growth fronts and microscopic platelet relief.
 * Film thickness varies independently of the angle-dependent shader response.
 */
export function createNacreMaps(seed:number,mobile:boolean){
  const n=mobile?128:256, size=n*n
  const base=new Uint8Array(size*4),normal=new Uint8Array(size*4),roughness=new Uint8Array(size*4),film=new Uint8Array(size*4)
  const height=new Float32Array(size),lamella=new Float32Array(size)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/(n-1),v=y/(n-1)
    const wx=(fnoise(u,v,3,seed^0x7f9)-.5)*.28
    const wy=(fnoise(u,v,4,seed^0x19a)-.5)*.17
    // Offset growth origin varies with seed; texture never uses radial
    // concentric straight rings, but asymmetric shell-like swept ribbons.
    const ax=(u-.30+wx)*.93,ay=(v+.09+wy)*1.19
    const radius=Math.hypot(ax,ay)
    const direction=Math.atan2(ay,ax)
    const broad=.52*fnoise(u+wx,v+wy,4,seed^0x581)+.34*fnoise(u,v,9,seed^0xb8a)+.14*fnoise(u,v,21,seed^0x23)
    const wave=radius*10.7+1.8*broad+.36*Math.sin(direction*4.1)+.18*Math.sin(u*12.6+v*9)
    const phase=wave-Math.floor(wave)
    // A gradual terrace followed by a soft ridge/cusp evokes nacre growth.
    const ridge=Math.exp(-((phase-.77)**2)/.008)
    const contour=(.5+.5*Math.sin(tau*wave))*.43+ridge*.57
    const micro=fnoise(u,v,67,seed^0x19a3)-.5
    const grain=fnoise(u+wx,v+wy,24,seed^0xcb)-.5
    const gleam=clamp(.27+.57*contour+.31*(broad-.5))
    // Broad color tone is deliberately understated. Angle-dependent
    // iridescence in the physical shader supplies the real changing color.
    const hue=fnoise(u+wx-.03,v+wy,4,seed^0x3d6)
    const pink=clamp(1-3*Math.abs(hue-.22)),green=clamp(1-3*Math.abs(hue-.52)),blue=clamp(1-3*Math.abs(hue-.82))
    const l=235+11*gleam+grain*2
    const i=(y*n+x)*4
    base[i]=byte(l+5*pink-3*green)
    base[i+1]=byte(l+5*green+1.5*blue-3*pink)
    base[i+2]=byte(l+5*blue+2.5*pink-2*green)
    base[i+3]=255
    const r=byte(176-58*ridge+20*(1-broad)+6*micro)
    roughness[i]=roughness[i+1]=roughness[i+2]=r;roughness[i+3]=255
    // Three's iridescence/thickness texture reads its green channel.
    const t=byte(48+154*gleam+28*(broad-.5))
    film[i]=film[i+1]=film[i+2]=t;film[i+3]=255
    height[y*n+x]=.22*ridge+.26*contour+.2*broad+.05*micro
    lamella[y*n+x]=ridge
  }
  // Central differences; non-wrapped clamping avoids false seam slopes.
  const at=(x:number,y:number)=>height[Math.min(n-1,Math.max(0,y))*n+Math.min(n-1,Math.max(0,x))]
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=(at(x+1,y)-at(x-1,y))*(n/128)*.70,dy=(at(x,y+1)-at(x,y-1))*(n/128)*.70
    const k=1/Math.hypot(dx,dy,1),i=(y*n+x)*4
    normal[i]=byte((-.5*dx*k+.5)*255)
    normal[i+1]=byte((-.5*dy*k+.5)*255)
    normal[i+2]=byte((.5*k+.5)*255);normal[i+3]=255
  }
  return {size:n,base,normal,roughness,film,height,lamella}
}

function texture(data:Uint8Array,n:number,name:string,color=false){
  const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.name=name;t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
function filmBounds(mat:THREE.MeshPhysicalMaterial,min:number,max:number){
  const newer=mat as THREE.MeshPhysicalMaterial & {
    iridescenceThicknessMinimum?:number;iridescenceThicknessMaximum?:number
  }
  if('iridescenceThicknessMinimum' in newer){
    newer.iridescenceThicknessMinimum=min;newer.iridescenceThicknessMaximum=max
  }else mat.iridescenceThicknessRange=[min,max]
}
const motherOfPearl={
  id:'mother-of-pearl',kind:'material',title:'Mother-of-pearl',
  create(ctx){
    const maps=createNacreMaps(ctx.seed,ctx.mobile)
    const base=texture(maps.base,maps.size,'Nacre ivory body',true)
    const normal=texture(maps.normal,maps.size,'Organic nacre lamella relief')
    const roughness=texture(maps.roughness,maps.size,'Nacre terrace polish')
    const film=texture(maps.film,maps.size,'Variable nacre optical film')
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:base,metalness:0,roughness:.42,
      roughnessMap:roughness,normalMap:normal,normalScale:new THREE.Vector2(.34,.34),
      ior:1.53,transmission:0,iridescence:ctx.mobile?.58:.77,
      iridescenceIOR:1.43,iridescenceThicknessMap:film,
      clearcoat:.52,clearcoatRoughness:.22,specularIntensity:1,envMapIntensity:1.08,
      emissive:'#e9e4de',emissiveIntensity:.025
    })
    filmBounds(surface,145,380)
    // Shell presents a creamy, polished section at the bevel, not a second
    // glass refraction pass. A muted pearlescent highlight follows the edge.
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#e5d8c5',metalness:0,ior:1.53,roughness:.19,transmission:0,
      iridescence:ctx.mobile?.27:.42,iridescenceIOR:1.43,
      clearcoat:.62,clearcoatRoughness:.12,specularIntensity:1,envMapIntensity:1.05
    })
    filmBounds(edge,210,275)
    return {surface,edge,ink:'#263238',accent:'#60516d',background:'#f3eee8'}
  }
} satisfies MaterialAsset
export default motherOfPearl
