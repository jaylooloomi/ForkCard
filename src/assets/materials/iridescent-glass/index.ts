import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/** Vapor-deposited dichroic oxide film on clear borosilicate glass.
 * The film map is in optical nanometres, not painted RGB rainbow bands.
 * Three.js evaluates physical thin-film interference as the view turns.
 */
const tau = Math.PI * 2
const fract = (x: number) => x - Math.floor(x)
const wrapped = (x: number) => x - Math.round(x)
function hash(x: number, y: number, seed: number) {
  let h = Math.imul(x + 11, 0x27d4eb2d) ^ Math.imul(y + 31, 0x9e3779b9) ^ (seed | 0)
  h = Math.imul(h ^ h >>> 16, 0x21f0aaad)
  return ((h ^ h >>> 15) >>> 0) / 4294967296
}
const smooth = (x: number) => x * x * (3 - 2 * x)
function noise(u: number, v: number, f: number, seed: number) {
  const x = u*f, y = v*f, ix = Math.floor(x), iy = Math.floor(y)
  const w = (i: number) => ((i%f)+f)%f
  const a = hash(w(ix),w(iy),seed), b = hash(w(ix+1),w(iy),seed)
  const c = hash(w(ix),w(iy+1),seed), d = hash(w(ix+1),w(iy+1),seed)
  const tx = smooth(fract(x)), ty = smooth(fract(y))
  return (a+(b-a)*tx)*(1-ty)+(c+(d-c)*tx)*ty
}
function writeGray(data: Uint8Array, i: number, value: number) {
  data[i]=data[i+1]=data[i+2]=Math.round(Math.max(0, Math.min(255, value)))
  data[i+3]=255
}

export function dichroicFilm(seed: number, mobile: boolean) {
  const size=mobile? 64:128
  const thickness = new Uint8Array(size*size*4)
  const rough = new Uint8Array(thickness.length)
  const phase = hash(7,11,seed)*tau
  const drift = hash(41,5,seed)*tau
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const u=(x+.5)/size, v=(y+.5)/size
    // Slow gentle deposition contours with warped axes, rather than hard edges.
    const deposition = Math.sin(tau*(u+v)+phase+.56*Math.sin(tau*v+drift))
    const secondary = Math.sin(tau*(u-2*v)+drift)
    const broad = noise(u,v,4,seed^0x7f79)
    // Physical film is 110–435 nm; normalized values keep coverage smooth.
    const film = .49 + .23*deposition + .075*secondary + .14*(broad-.5)
    const n = noise(u,v,16,seed^0x475d)
    const i=4*(y*size+x)
    writeGray(thickness,i,film*255)
    // Smooth glass: only slight polishing variation correlated with deposition.
    writeGray(rough,i,185+35*n+10*(1-deposition)/2)
  }
  return {size,thickness,rough}
}

function map(data: Uint8Array, size: number) {
  const t = new THREE.DataTexture(data,size,size,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.colorSpace=THREE.NoColorSpace
  t.wrapS=t.wrapT=THREE.RepeatWrapping
  t.minFilter=THREE.LinearMipmapLinearFilter
  t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true
  t.needsUpdate=true
  return t
}

/** Neutral long stripboxes and broad diffuse bounce; no rainbow baked into
 * the environment. Reflective interference remains genuinely angle dependent.
 */
function opticalStudio() {
  const width=128, height=64
  const data=new Uint8Array(width*height*4)
  const panel=(u:number,v:number,x:number,y:number,w:number,h:number)=>
    Math.exp(-((wrapped(u-x)/w)**4)-(((v-y)/h)**4))
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const u=(x+.5)/width,v=(y+.5)/height
    const key=panel(u,v,.17,.37,.084,.24)
    const rim=panel(u,v,.72,.41,.023,.22)
    const fill=panel(u,v,.43,.38,.16,.15)
    const bounce=Math.exp(-(((v-.79)/.17)**2))
    const i=4*(y*width+x)
    writeGray(data,i,27+208*key+174*rim+59*fill+52*bounce)
  }
  const t=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.UnsignedByteType)
  t.mapping=THREE.EquirectangularReflectionMapping
  t.colorSpace=THREE.SRGBColorSpace
  t.minFilter=t.magFilter=THREE.LinearFilter
  t.needsUpdate=true
  return t
}

// r188 has separate optical bounds; the project's older @types/three
// still exposes only the deprecated tuple. Support both without warnings.
function filmBounds(mat: THREE.MeshPhysicalMaterial, min: number, max: number) {
  const physical = mat as THREE.MeshPhysicalMaterial & {
    iridescenceThicknessMinimum?: number
    iridescenceThicknessMaximum?: number
  }
  if ('iridescenceThicknessMinimum' in physical) {
    physical.iridescenceThicknessMinimum=min
    physical.iridescenceThicknessMaximum=max
  } else {
    mat.iridescenceThicknessRange=[min,max]
  }
}

const iridescentGlass = {
  kind:'material',
  id:'iridescent-glass',
  title:'Iridescent glass',
  create(ctx) {
    const film=dichroicFilm(ctx.seed,ctx.mobile)
    const thicknessMap=map(film.thickness,film.size)
    const roughnessMap=map(film.rough,film.size)
    const env=opticalStudio()
    const surface=new THREE.MeshPhysicalMaterial({
      color:'#e0edf2', metalness:0, roughness:.17, roughnessMap,
      transmission:ctx.mobile ? .22 : .43, thickness:.21, ior:1.47,
      attenuationColor:'#d0ecee', attenuationDistance:2.8,
      specularIntensity:1, clearcoat:.22, clearcoatRoughness:.045,
      iridescence:1, iridescenceIOR:1.82,
      iridescenceThicknessMap:thicknessMap,
      envMap:env, envMapIntensity:1.13
    })
    const edge=new THREE.MeshPhysicalMaterial({
      color:'#b0d4dd', metalness:0, roughness:.04,
      transmission:ctx.mobile ? 0 : .54, thickness:.3, ior:1.47,
      attenuationColor:'#bce6e1', attenuationDistance:1.7,
      specularIntensity:1, iridescence:.68, iridescenceIOR:1.7,
      envMap:env, envMapIntensity:1.22
    })
    filmBounds(surface,110,435)
    filmBounds(edge,260,260)
    // Scene owns materials and all attached textures (including shared env).
    // The QR retains its own opaque quiet zone; the pale reading field and
    // strong-contrast dark ink are independent of the chosen theme/effect.
    return {surface,edge,ink:'#132b39',accent:'#285d70',background:'#e7f2f4'}
  }
} satisfies MaterialAsset

export default iridescentGlass
