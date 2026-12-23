import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const clamp = (x:number, a=0,b=1) => Math.min(b,Math.max(a,x))
const lerp = (a:number,b:number,t:number) => a+(b-a)*t
const smooth=(x:number)=>x*x*(3-2*x)
const hash=(n:number,s:number) => {
  let a=(Math.imul(n+317,0x85ebca6b)^s)|0
  a=Math.imul(a^(a>>>16),0x7feb352d)
  a=Math.imul(a^(a>>>15),0x846ca68b)
  return ((a^(a>>>16))>>>0)/4294967296
}
const noise=(x:number,y:number,s:number) => {
  const p=Math.floor(x),q=Math.floor(y),u=smooth(x-p),v=smooth(y-q)
  const n=(i:number,j:number)=>hash(Math.imul(i,17389)^Math.imul(j,69793),s)
  return lerp(lerp(n(p,q),n(p+1,q),u),lerp(n(p,q+1),n(p+1,q+1),u),v)
}
const pixel=(array:Uint8Array,i:number,r:number,g=r,b=r)=>{
  array[i]=Math.round(clamp(r,0,255));array[i+1]=Math.round(clamp(g,0,255))
  array[i+2]=Math.round(clamp(b,0,255));array[i+3]=255
}

/** Fine elliptical polishing arcs from a circular satin tool, positioned
 * off the visible face. The arc field varies in pitch and depth with seed,
 * avoiding an artificial repeating stripe. Normal and roughness respond
 * to the same measurable relief, not independently coloured fake scratches. */
export function roseGoldMaps(seed:number,mobile:boolean) {
  const width=mobile?128:256,height=width
  const total=width*height
  const albedo=new Uint8Array(total*4),roughness=new Uint8Array(total*4),normal=new Uint8Array(total*4),anisotropy=new Uint8Array(total*4)
  const relief=new Float32Array(total),polish=new Float32Array(total)
  const s=seed|0, centerX=-.40+hash(23,s)*.19,centerY=-.46-hash(47,s)*.20
  const rx=1.08+hash(59,s)*.17,ry=1.0
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const u=x/(width-1),v=y/(height-1),i=y*width+x,j=i*4
    const xx=(u-centerX)/rx, yy=(v-centerY)/ry
    const radius=Math.hypot(xx,yy)
    const ring=(radius*(mobile?59:118)+noise(u*7,v*7,s^0xc3f)*.45)
    const periodic=.5+.5*Math.cos(ring*2*Math.PI)
    // Most micro-polishing tracks are subtle; shallow coincident arcs vary
    // softly around the tool axis, not like deep engraved grooves.
    const modulation=.35+.65*noise(u*12,v*12,s^0xbe19)
    const cut=Math.pow(periodic,4)*modulation
    const micro=noise(u*(width-1)*.55,v*(height-1)*.55,s^0x21a5)-.5
    const gentle=noise(u*7,v*9,s^0x3134)-.5
    polish[i]=cut
    relief[i]=-.036*cut+.021*micro+.012*gentle
    // Copper contribution to gold alloy: warm blush, but still bright
    // and far less red/orange or saturated than raw copper.
    const tone=gentle*7+micro*4-cut*1.5
    pixel(albedo,j,238+tone,187+tone*.93,171+tone*.92)
    pixel(roughness,j,119+48*cut+7*micro)
    // Anisotropy direction tangent to the elliptical arc, using Three.js
    // map Red/Green signed direction and Blue magnitude.
    const gx=xx/rx,gy=yy/ry, len=Math.hypot(gx,gy)||1
    pixel(anisotropy,j,255*(.5-.5*gy/len),255*(.5+.5*gx/len),182+cut*48)
  }
  const at=(x:number,y:number)=>relief[Math.max(0,Math.min(height-1,y))*width+Math.max(0,Math.min(width-1,x))]
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const nx=(at(x-1,y)-at(x+1,y))*.95,ny=(at(x,y-1)-at(x,y+1))*.95
    const len=Math.hypot(nx,ny,1)
    pixel(normal,(y*width+x)*4,255*(.5+.5*nx/len),255*(.5+.5*ny/len),255*(.5+.5/len))
  }
  return {width,height,albedo,roughness,normal,anisotropy,polish}
}
function texture(data:Uint8Array,w:number,h:number,color=false) {
  const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.generateMipmaps=true
  t.minFilter=THREE.LinearMipmapLinearFilter
  t.magFilter=THREE.LinearFilter
  t.anisotropy=2
  t.needsUpdate=true
  return t
}
// Neutral photographic studio strips backed by an illuminated gray room.
// Reflection is procedural, not painted into the card's face.
function makeStudio() {
  const w=128,h=64,data=new Uint8Array(w*h*4)
  const distance=(a:number,b:number)=>Math.min(Math.abs(a-b),1-Math.abs(a-b))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const u=(x+.5)/w,v=(y+.5)/h
    const panel=(a:number,b:number,sx:number,sy:number)=>Math.exp(-((distance(u,a)/sx)**4)-(((v-b)/sy)**4))
    const lum=100+34*Math.sin(v*Math.PI)+122*panel(.23,.40,.082,.34)+102*panel(.72,.42,.06,.35)+38*panel(.42,.77,.16,.18)
    pixel(data,(y*w+x)*4,lum,lum*.997,lum*.992)
  }
  const map=texture(data,w,h,true)
  map.mapping=THREE.EquirectangularReflectionMapping
  map.generateMipmaps=false;map.minFilter=map.magFilter=THREE.LinearFilter
  return map
}
const roseGold={
  kind:'material',id:'rose-gold',title:'Rose gold',
  create(ctx) {
    const p=roseGoldMaps(ctx.seed,ctx.mobile),env=makeStudio()
    const surface=new THREE.MeshPhysicalMaterial({
      color:0xffffff,metalness:1,roughness:.54,
      map:texture(p.albedo,p.width,p.height,true),
      roughnessMap:texture(p.roughness,p.width,p.height),
      normalMap:texture(p.normal,p.width,p.height),
      normalScale:new THREE.Vector2(.61,.61),
      anisotropy:.63,anisotropyMap:texture(p.anisotropy,p.width,p.height),anisotropyRotation:0,
      envMap:env,envMapIntensity:1.4
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#efb8aa',metalness:1,roughness:.13,envMap:env,envMapIntensity:1.55
    })
    // Host core releases all textures and materials reachable from surface/edge.
    return {surface,edge,ink:'#30201f',accent:'#623631',background:'#eac2b9'}
  }
} satisfies MaterialAsset
export default roseGold
