import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

// Milk opal glass: a polished, light-scattering dielectric. The body has
// suspended, diffuse pale ivory/ice-blue clouding rather than etched pits,
// interference foil, hard streaks or mother-of-pearl lamellae.
const mod=(x:number,n:number)=>((x%n)+n)%n
const sat=(n:number)=>Math.min(1,Math.max(0,n))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smoother=(t:number)=>t*t*t*(t*(6*t-15)+10)
function random(x:number,y:number,s:number){
  let h=Math.imul(x+177,0x9e3779b1)^Math.imul(y+311,0x85ebca6b)^s
  h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)/4294967296
}
function value(u:number,v:number,cells:number,seed:number){
  const x=u*cells,y=v*cells,i=Math.floor(x),j=Math.floor(y)
  const a=smoother(x-i),b=smoother(y-j)
  const h=(p:number,q:number)=>random(mod(p,cells),mod(q,cells),seed)
  return mix(mix(h(i,j),h(i+1,j),a),mix(h(i,j+1),h(i+1,j+1),a),b)
}

/** The tint/thickness field is a proxy for varying bulk scattering density,
 * not painted surface relief. A smooth pale scattering body with diffuse
 * luminous islands preserves the contrast of name-card lettering.
 */
export function createOpalMaps(seed:number,mobile:boolean){
  const n=mobile?128:256
  const body=new Uint8Array(n*n*4),optical=new Uint8Array(n*n*4)
  const coarse=new Float32Array(n*n)
  const byte=(v:number)=>Math.round(Math.min(255,Math.max(0,v)))
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,
      du=(value(u,v,4,seed^0x76c)-.5)*.145,
      dv=(value(u,v,4,seed^0x5a1c)-.5)*.145
    const a=.69*value(u+du,v+dv,5,seed^0x4bda)+.23*value(u+du,v+dv,11,seed^0x6cf0)+.08*value(u,v,25,seed^0xce32)
    // Very subtle suspended structure, soft in-focus field rather than
    // surface grit; both color and effective bulk thickness vary together.
    const cloud=sat(.46+(a-.46)*1.37)
    const mote=value(u,v,78,seed^0x31391)-.5
    const cool=value(u+dv,v-du,7,seed^0x10378)
    const ivory=(1-cool)*5.5,ice=cool*7
    const i=(y*n+x)*4
    coarse[y*n+x]=cloud
    body[i]=byte(238+11*cloud+ivory-1.2*mote)
    body[i+1]=byte(240+10*cloud+ivory*.46+.3*mote)
    body[i+2]=byte(239+9*cloud+ice+1.2*mote)
    body[i+3]=255
    // Green channel is consumed by both the stock Three thickness and
    // iridescenceThickness chunks. The latter applies a separate nm range.
    const t=byte(108+126*cloud)
    optical[i]=optical[i+1]=optical[i+2]=t;optical[i+3]=255
  }
  return {size:n,body,optical,coarse}
}
function map(bytes:Uint8Array,n:number,color:boolean){
  const t=new THREE.DataTexture(bytes,n,n,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.name=color?'Opal milk body':'Opal scattering thickness'
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.RepeatWrapping
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
const opalGlass={
  id:'opal-glass',kind:'material',title:'Opal glass',
  create(ctx){
    const data=createOpalMaps(ctx.seed,ctx.mobile)
    const body=map(data.body,data.size,true),optical=map(data.optical,data.size,false)
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ffffff',map:body,
      metalness:0,roughness:.22,ior:1.47,transmission:ctx.mobile?.12:.30,
      thickness:.22,thicknessMap:optical,attenuationColor:'#e1f4ff',
      attenuationDistance:1.35,
      iridescence:ctx.mobile?.10:.22,iridescenceIOR:1.29,
      iridescenceThicknessMap:optical,
      clearcoat:.45,clearcoatRoughness:.125,
      specularIntensity:.85,envMapIntensity:.86,
      // A whisper of milky blue self-light helps maintain pale body color
      // in shadows; modest strength, not literal emissive opal.
      emissive:'#dce8f3',emissiveIntensity:.035
    })
    // Optically polished, slightly denser/tinted perimeter; no mobile
    // second refraction pass. The narrow edge retains the milky glass body.
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#d9e6ed',metalness:0,roughness:.065,ior:1.47,
      transmission:ctx.mobile?0:.25,thickness:.26,
      attenuationColor:'#b9dbe8',attenuationDistance:1.2,
      iridescence:ctx.mobile?.12:.24,iridescenceIOR:1.29,
      clearcoat:.55,clearcoatRoughness:.065,envMapIntensity:1
    })
    // Runtime Three r188 exposes separate thin-film limits while the pinned
    // r183 declaration still exposes the deprecated tuple. Narrow the type
    // here to use the installed runtime API without a legacy warning.
    const setFilm=(mat:THREE.MeshPhysicalMaterial,min:number,max:number)=>{
      const film=mat as THREE.MeshPhysicalMaterial & {
        iridescenceThicknessMinimum:number;iridescenceThicknessMaximum:number
      }
      film.iridescenceThicknessMinimum=min;film.iridescenceThicknessMaximum=max
    }
    setFilm(surface,185,255);setFilm(edge,190,245)
    // Core owns the attached unique textures and materials, including the
    // one optical map shared by two stock physical material channels.
    return {surface,edge,ink:'#243745',accent:'#3b5f74',background:'#eff3f2'}
  }
} satisfies MaterialAsset

export default opalGlass
