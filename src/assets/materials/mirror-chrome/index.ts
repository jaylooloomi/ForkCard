import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/** Mirror-polished chrome, with a deterministic procedural photography studio.
 * This is a reflection material, not a prepainted gradient on the card.
 */
const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
function smoothstep(a:number,b:number,v:number){const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
function hash(x:number,y:number,seed:number):number {
  let n=Math.imul(x+887,0x45d9f3b)^Math.imul(y+619,0x27d4eb2d)^seed
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}
const angular=(u:number,c:number)=>Math.abs(((u-c+1.5)%1)-.5)
function softBox(u:number,v:number,cx:number,cy:number,halfW:number,halfH:number,feather:number){
  return (1-smoothstep(halfW-feather,halfW+feather,angular(u,cx)))*
    (1-smoothstep(halfH-feather,halfH+feather,Math.abs(v-cy)))
}
function rgba(data:Uint8Array,i:number,r:number,g:number,b:number){
  data[i]=Math.round(clamp(r,0,255));data[i+1]=Math.round(clamp(g,0,255))
  data[i+2]=Math.round(clamp(b,0,255));data[i+3]=255
}
/** The reflected studio has broad neutral silver walls, sharp panel highlights,
 * a charcoal flag, and a muted blue-grey floor. No licensed HDRI required. */
export function buildChromeStudio(mobile:boolean) {
  const width=mobile?256:512,height=width/2
  const data=new Uint8Array(width*height*4)
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const u=(x+.5)/width,v=(y+.5)/height
    const floor=smoothstep(.54,.86,v)
    const base=188-46*floor+12*Math.sin(v*Math.PI)
    // Rectangular architectural softboxes create sharp reflections and moving
    // edges when the underlying geometry or view direction changes.
    const key=softBox(u,v,.16,.27,.118,.17,.006)
    const fill=softBox(u,v,.72,.38,.16,.21,.009)
    const strip=softBox(u,v,.40,.28,.034,.28,.004)
    const rim=softBox(u,v,.93,.37,.025,.22,.004)
    const blackFlag=softBox(u,v,.51,.43,.075,.24,.009)
    const topFlag=softBox(u,v,.02,.11,.10,.045,.007)
    const tone=base+68*key+51*fill+88*strip+85*rim-122*blackFlag-68*topFlag
    // Very gently distinguish cool studio fill from neutral white key.
    const cool=5*fill+6*floor
    rgba(data,(y*width+x)*4,tone-cool,tone-cool*.25,tone+cool)
  }
  return {width,height,data}
}
/** Polishing swirl maps use tiny circular arcs and isotropic microvariation.
 * They never form the long directional grain of brushed titanium. */
export function buildChromePolish(seed:number,mobile:boolean){
  const size=mobile?128:256
  const data=new Uint8Array(size*size*4)
  const s=seed|0
  const cx=.36+.25*hash(17,23,s),cy=.32+.35*hash(89,17,s)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    const radius=Math.hypot(u-cx,v-cy)
    const ring=.5+.5*Math.sin(radius*2*Math.PI*35+2.5*Math.sin(Math.atan2(v-cy,u-cx)*4))
    // Lower-contrast roughness variation, subtle enough not to blur the chrome.
    const grain=hash(x,y,s)-.5
    const rough=235+10*ring+6*grain
    rgba(data,(y*size+x)*4,rough,rough,rough)
  }
  return {width:size,height:size,data}
}
function texture(data:Uint8Array,width:number,height:number,color:boolean) {
  const t=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
  t.magFilter=THREE.LinearFilter
  t.needsUpdate=true
  return t
}
const chrome={
  kind:'material',id:'mirror-chrome',title:'Mirror chrome',
  create(ctx){
    const studio=buildChromeStudio(ctx.mobile)
    const env=texture(studio.data,studio.width,studio.height,true)
    env.mapping=THREE.EquirectangularReflectionMapping
    env.minFilter=THREE.LinearFilter
    env.wrapS=THREE.RepeatWrapping
    const polish=buildChromePolish(ctx.seed,ctx.mobile)
    const roughnessMap=texture(polish.data,polish.width,polish.height,false)
    roughnessMap.generateMipmaps=true
    roughnessMap.minFilter=THREE.LinearMipmapLinearFilter
    roughnessMap.wrapS=roughnessMap.wrapT=THREE.ClampToEdgeWrapping
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#ecf0f4',metalness:1,roughness:.082,roughnessMap,
      envMap:env,envMapIntensity:1.28,
      clearcoat:.30,clearcoatRoughness:.035,anisotropy:0
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#c3ccd1',metalness:1,roughness:.045,
      envMap:env,envMapIntensity:1.38,clearcoat:.22,clearcoatRoughness:.025
    })
    // Bright satin backing and graphite ink preserve contrast in the CSS fallback;
    // decorative cobalt accent remains restrained and readable.
    return {surface,edge,ink:'#111922',accent:'#144e74',background:'#dfe6ea'}
  }
} satisfies MaterialAsset
export default chrome
