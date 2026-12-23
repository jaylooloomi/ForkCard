import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/** Seeded cast polymer: internal resin flow and trapped air, not exterior scratches. */
export function amberOptics(seed: number, mobile: boolean) {
  const size = mobile ? 128 : 256
  let state = (seed ^ 0x5e191cb3) >>> 0 || 1
  function rnd() {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5
    return (state >>> 0) / 4294967296
  }
  const phase = rnd() * Math.PI * 2
  const inclusions = Array.from({length: 48}, (_,i) => ({
    x:rnd(), y:rnd(), r: .0045 + rnd() ** 2 * .017,
    ellipticity: .78 + rnd()*.44, strength: .2 + rnd()*.65, fleck: i % 7 === 0
  }))
  const body = new Uint8Array(size*size*4)
  const optical = new Uint8Array(body.length)
  const bubbleMask = new Uint8Array(size*size)
  const flowField = new Float32Array(size*size)
  const byte = (v:number) => Math.round(Math.max(0,Math.min(255,v)))
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    // Soft marbled currents are broad, intertwined and periodic across UV seams.
    const a=2*Math.PI*u + .57*Math.sin(2*Math.PI*v+phase)
    const b=2*Math.PI*v + .35*Math.sin(2*Math.PI*u-phase)
    const flow=.5+.29*Math.sin(a*2+b+phase)+.13*Math.sin(b*3-a)+.08*Math.sin(a*4+2*b)
    let rim=0, glint=0, dark=0
    for(const p of inclusions){
      const dx=(u-p.x-Math.round(u-p.x))/p.r,dy=(v-p.y-Math.round(v-p.y))/(p.r*p.ellipticity)
      if(Math.abs(dx)>1.42||Math.abs(dy)>1.42)continue
      const d=Math.hypot(dx,dy)
      if(p.fleck){
        // Sparse irregular organic debris with feathered edges.
        dark=Math.max(dark,p.strength*.7*Math.exp(-4*d*d)*(.8+.2*Math.cos(dx*9+dy*5)))
      }else{
        const ring=Math.exp(-((d-.72)**2)/.032)
        rim=Math.max(rim,p.strength*ring*.65)
        glint=Math.max(glint,p.strength*Math.exp(-((dx+.28)**2+(dy-.27)**2)/.11))
      }
    }
    const j=y*size+x,i=j*4
    flowField[j]=flow
    bubbleMask[j]=byte(255*Math.max(rim,glint,dark))
    // A body-color map evokes light transmitted through warm amber.
    // Dark ring / offset pale glint are projections of internal bubble strata,
    // deliberately not a normal map or bumps on the clear surface.
    body[i]=byte(248-15*flow-25*rim-54*dark+8*glint)
    body[i+1]=byte(190-52*flow-32*rim-72*dark+48*glint)
    body[i+2]=byte(91-42*flow-23*rim-38*dark+74*glint)
    body[i+3]=255
    const depth=byte(77+116*flow+38*dark-25*rim)
    optical[i]=optical[i+1]=optical[i+2]=depth; optical[i+3]=255
  }
  return {size, body, optical, bubbleMask, flowField}
}
function texture(data:Uint8Array,size:number,srgb:boolean) {
  const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.RepeatWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}

const amber = {
  kind:'material',id:'amber-resin',title:'Amber resin',
  create(ctx) {
    const maps=amberOptics(ctx.seed,ctx.mobile)
    const map=texture(maps.body,maps.size,true)
    const thicknessMap=texture(maps.optical,maps.size,false)
    // Cast optical epoxy: glossy, gently warm absorption through the bulk, and
    // polished nonmetallic skin over internal flow/inclusions. Scene supplies IBL.
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#fff0d5',map,metalness:0,roughness:.17,
      ior:1.52,transmission:ctx.mobile?.26:.52,
      thickness: .44,thicknessMap, attenuationColor:'#d98b28',attenuationDistance:1.6,
      clearcoat:.72,clearcoatRoughness:.095,specularIntensity:1,envMapIntensity:.94
    })
    // Use scene's existing bevel geometry; a richer translucent edge shows
    // resin depth. Mobile intentionally omits a second transmission pass.
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#d99332',metalness:0,roughness:.065,
      ior:1.52,transmission:ctx.mobile?0:.65,
      thickness:.55,attenuationColor:'#bd681b',attenuationDistance:1.4,
      clearcoat:.85,clearcoatRoughness:.035,specularIntensity:1,envMapIntensity:1.14
    })
    // Core owns surface, edge, map, thickness map and their disposal.
    return {surface,edge,ink:'#2e1b0d',accent:'#5c3410',background:'#efba66'}
  }
} satisfies MaterialAsset
export default amber

