import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

const sat=(x:number)=>Math.max(0,Math.min(1,x))
const byte=(x:number)=>Math.round(Math.max(0,Math.min(255,x)))
type Line={x:number;y:number;a:number;b:number;width:number;opacity:number}
type Bubble={x:number;y:number;r:number;flat:number;opacity:number}
function segmentDist(x:number,y:number,l:Line){
  const dx=l.a-l.x,dy=l.b-l.y
  const t=sat(((x-l.x)*dx+(y-l.y)*dy)/(dx*dx+dy*dy+1e-9))
  return Math.hypot(x-l.x-t*dx,y-l.y-t*dy)
}

/** Ice is a dielectric, with internal fractures and trapped bubbles; none of the
 * fracture projections displaces the smooth external surface. */
export function iceOptics(seed:number,mobile:boolean){
  const size=mobile?128:256
  let s=(seed^0x3aee72d1)>>>0||1
  const rand=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}
  const lines:Line[]=[]
  for(let i=0;i<6;i++){
    let x=.06+rand()*.88,y=.06+rand()*.88
    let angle=rand()*Math.PI*2
    for(let j=0;j<4;j++){
      const len=.065+rand()*.09
      const a=x+Math.cos(angle)*len,b=y+Math.sin(angle)*len
      lines.push({x,y,a,b,width:.0024+rand()*.0025,opacity:.22+rand()*.36})
      if(j===1||j===2){
        const t=angle+(j===1?1:-1)*(.7+rand()*.65)
        lines.push({x:a,y:b,a:a+Math.cos(t)*len*.62,b:b+Math.sin(t)*len*.62,width:.0019,opacity:.29})
      }
      x=a;y=b;angle+=(rand()-.5)*.85
    }
  }
  const bubbles:Bubble[]=Array.from({length:32},()=>({x:.03+rand()*.94,y:.03+rand()*.94,r:.006+rand()**2*.013,flat:.78+rand()*.45,opacity:.25+rand()*.55}))
  const phase=rand()*Math.PI*2
  const body=new Uint8Array(size*size*4),depth=new Uint8Array(body.length),rough=new Uint8Array(body.length)
  const fracture=new Uint8Array(size*size),bubbleMask=new Uint8Array(size*size)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size,j=y*size+x,k=j*4
    // Broad frozen translucent volume; thin white fracture planes and
    // offset ring/glint bubbles are projected into the optical depth field.
    const blue=.5+.22*Math.sin(6.28*(u+v)+phase)+.16*Math.sin(13*v+phase)*Math.cos(9*u)
    let f=0,ring=0,glint=0
    for(const l of lines){
      const z=segmentDist(u,v,l)/(l.width+1/(size*2))
      f=Math.max(f,Math.exp(-z*z)*l.opacity)
    }
    for(const p of bubbles){
      const dx=(u-p.x)/p.r,dy=(v-p.y)/(p.r*p.flat)
      if(Math.abs(dx)>1.7||Math.abs(dy)>1.7)continue
      const r=Math.hypot(dx,dy)
      ring=Math.max(ring,Math.exp(-((r-.81)**2)/.045)*p.opacity)
      glint=Math.max(glint,Math.exp(-((dx+.28)**2+(dy+.32)**2)/.14)*p.opacity)
    }
    const mask=rand()
    // Sparse frost around perimeter plus microgranular surface scatter.
    const dist=Math.min(u,v,1-u,1-v)
    const frost=Math.exp(-dist*19)*(.25+.6*mask)
    fracture[j]=byte(f*255);bubbleMask[j]=byte(Math.max(ring,glint)*255)
    body[k]=byte(209+21*blue+31*f-13*ring+19*glint+13*frost)
    body[k+1]=byte(231+13*blue+19*f-11*ring+17*glint+8*frost)
    body[k+2]=byte(240+9*blue+13*f-8*ring+10*glint+4*frost)
    body[k+3]=255
    const d=byte(144+65*blue-65*f-38*ring+18*glint)
    depth[k]=depth[k+1]=depth[k+2]=d;depth[k+3]=255
    const r=byte(45+115*frost+27*mask)
    rough[k]=rough[k+1]=rough[k+2]=r;rough[k+3]=255
  }
  return {size,body,depth,rough,fracture,bubbleMask}
}
function texture(data:Uint8Array,size:number,color:boolean){
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true
  t.needsUpdate=true
  return t
}
const iceCrystal={
  kind:'material',id:'ice-crystal',title:'Ice crystal',
  create(ctx){
    const a=iceOptics(ctx.seed,ctx.mobile)
    const map=texture(a.body,a.size,true),thicknessMap=texture(a.depth,a.size,false),roughnessMap=texture(a.rough,a.size,false)
    // The card face has frozen micro-scatter. The actual dielectric IOR and
    // pale bulk absorption distinguish ice from resin and borosilicate glass.
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#f4fcff',map,roughness:.52,roughnessMap,metalness:0,
      transmission:ctx.mobile?.23:.55,thickness:.38,thicknessMap,
      ior:1.31,attenuationColor:'#c2e6f4',attenuationDistance:2.8,
      clearcoat:.16,clearcoatRoughness:.08,specularIntensity:1,envMapIntensity:1.1
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#d5edf7',roughness:.065,metalness:0,
      transmission:ctx.mobile?0:.63,thickness:.51,ior:1.31,
      attenuationColor:'#b7e0ef',attenuationDistance:2.3,
      clearcoat:.26,clearcoatRoughness:.035,envMapIntensity:1.18
    })
    // Scene traverses both materials and attached textures to dispose resources.
    return {surface,edge,ink:'#132b3d',accent:'#21556d',background:'#e3f2f9'}
  }
} satisfies MaterialAsset
export default iceCrystal
