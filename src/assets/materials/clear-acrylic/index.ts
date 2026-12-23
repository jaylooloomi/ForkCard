import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/** Optical PMMA, clear and highly polished. Fine handling marks remain sparse. */
export function acrylicPolish(seed: number, mobile: boolean) {
  const size = mobile ? 128 : 256
  let state = (seed ^ 0x6b82a71d) >>> 0 || 1
  const random = () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5
    return (state >>> 0) / 4294967296
  }
  const strokes = Array.from({ length: 17 }, () => {
    const x = random(), y = random()
    const angle = random() * Math.PI * 2
    const length = .045 + random() * .12
    return {
      x, y, dx: Math.cos(angle) * length, dy: Math.sin(angle) * length,
      strength: .22 + random() * .42, radius: .0022 + random() * .0015
    }
  })
  const rough = new Uint8Array(size * size * 4)
  const bump = new Uint8Array(rough.length)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size, v = (y + .5) / size
    let mark = 0
    for (const s of strokes) {
      // Periodic nearest point to a short stroke. Rounded, gently fading ends.
      const px = u - s.x - Math.round(u - s.x)
      const py = v - s.y - Math.round(v - s.y)
      const t = (px * s.dx + py * s.dy) / (s.dx * s.dx + s.dy * s.dy)
      if (t <= 0 || t >= 1) continue
      const d = Math.hypot(px - t * s.dx, py - t * s.dy)
      if (d > 3 * s.radius) continue
      mark = Math.max(mark, s.strength * Math.pow(Math.sin(Math.PI * t), .7) * Math.exp(-.5 * (d / s.radius) ** 2))
    }
    const i = 4 * (y * size + x)
    const polish = Math.round(166 + 110 * mark)
    const relief = Math.round(128 - 64 * mark)
    rough[i] = rough[i+1] = rough[i+2] = polish; rough[i+3] = 255
    bump[i] = bump[i+1] = bump[i+2] = relief; bump[i+3] = 255
  }
  return { size, rough, bump }
}

function texture(data: Uint8Array, size: number) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType)
  t.colorSpace = THREE.NoColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

/** Neutral photographic stripboxes create clear specular light bands. */
function opticalStudio() {
  const width = 128, height = 64
  const data = new Uint8Array(width * height * 4)
  function box(u: number, v: number, x: number, y: number, w: number, h: number) {
    const d = u - x - Math.round(u - x)
    return Math.exp(-Math.pow(d / w, 6) - Math.pow((v - y) / h, 4))
  }
  for (let y=0; y<height; y++) for (let x=0; x<width; x++) {
    const u=(x+.5)/width,v=(y+.5)/height
    const panel = box(u,v,.16,.36,.052,.24)
    const rim = box(u,v,.68,.42,.023,.20)
    const fill = box(u,v,.39,.34,.13,.16)
    const floor = Math.exp(-(((v-.81)/.15)**2))
    const base = 24 + 69*fill + 38*floor
    const values = [base+220*panel+140*rim, base+224*panel+154*rim, base+226*panel+181*rim]
    const i=4*(y*width+x)
    for (let c=0;c<3;c++) data[i+c]=Math.round(Math.min(255,values[c]))
    data[i+3]=255
  }
  const env=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.UnsignedByteType)
  env.mapping=THREE.EquirectangularReflectionMapping
  env.colorSpace=THREE.SRGBColorSpace
  env.minFilter=env.magFilter=THREE.LinearFilter
  env.needsUpdate=true
  return env
}

const acrylic = {
  kind: 'material',
  id: 'clear-acrylic',
  title: 'Clear acrylic',
  create(ctx) {
    const maps = acrylicPolish(ctx.seed, ctx.mobile)
    const roughnessMap=texture(maps.rough,maps.size)
    const bumpMap=texture(maps.bump,maps.size)
    const env=opticalStudio()
    const surface = new THREE.MeshPhysicalMaterial({
      color: '#f7fcfe', roughness: .085, metalness: 0,
      transmission: ctx.mobile ? .67 : .94,
      ior: 1.49, thickness: .22,
      attenuationColor: '#f6fcff', attenuationDistance: 4,
      specularIntensity: 1, envMap: env, envMapIntensity: 1.08,
      roughnessMap, bumpMap, bumpScale: .0027
    })
    // Desktop cut edge is optically clear. Mobile uses a glossy, very pale
    // solid edge to avoid a second screen-space transmission surface.
    const edge = new THREE.MeshPhysicalMaterial({
      color: '#e5f4fb', roughness: .025, metalness: 0,
      transmission: ctx.mobile ? 0 : .95,
      ior: 1.49, thickness: .32,
      attenuationColor: '#f5fbff', attenuationDistance: 3,
      specularIntensity: 1, envMap: env, envMapIntensity: 1.32
    })
    // Shared scene owns material and attached texture disposal, including env.
    return { surface, edge, ink: '#18333b', accent: '#276473', background: '#eff8fa' }
  }
} satisfies MaterialAsset

export default acrylic
