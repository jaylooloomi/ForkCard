import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/**
 * Original procedural brushed titanium. Horizontal polishing marks form
 * coherent tracks rather than noisy speckling. All maps are deterministic,
 * tileable, GPU-ready DataTextures; no DOM canvas or network assets.
 */
function hash(x: number, y: number, seed: number): number {
  let n = Math.imul(x + 1013, 0x1f123bb5) ^ Math.imul(y + 307, 0x6c8e9cf5) ^ seed
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const smooth = (t: number) => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n))
const wrap = (n: number, max: number) => ((n % max) + max) % max

/** Periodic anisotropic value noise, sampled much more slowly along X. */
function noise(u: number, v: number, sx: number, sy: number, seed: number): number {
  const x = u * sx
  const y = v * sy
  const ix = Math.floor(x), iy = Math.floor(y)
  const fx = smooth(x - ix), fy = smooth(y - iy)
  const a = hash(wrap(ix, sx), wrap(iy, sy), seed)
  const b = hash(wrap(ix + 1, sx), wrap(iy, sy), seed)
  const c = hash(wrap(ix, sx), wrap(iy + 1, sy), seed)
  const d = hash(wrap(ix + 1, sx), wrap(iy + 1, sy), seed)
  return lerp(lerp(a, b, fx), lerp(c, d, fx), fy)
}
function grain(u: number, v: number, seed: number, mobile: boolean): number {
  const coarse = noise(u, v, 3, 27, seed) - .5
  const hairline = noise(u, v, 8, mobile ? 112 : 196, seed ^ 0x1ea7) - .5
  const polished = noise(u, v, 19, 55, seed ^ 0x7b81) - .5
  const micro = noise(u, v, 43, mobile ? 96 : 171, seed ^ 0x4f12) - .5
  return .52 * coarse + .35 * hairline + .10 * polished + .03 * micro
}
function rgba(data: Uint8Array, i: number, r: number, g: number, b: number) {
  data[i] = Math.round(clamp(r, 0, 255))
  data[i + 1] = Math.round(clamp(g, 0, 255))
  data[i + 2] = Math.round(clamp(b, 0, 255))
  data[i + 3] = 255
}

/** Exposed for deterministic, renderer-free regression tests. */
export function buildTitaniumPixels(seed: number, mobile: boolean) {
  const width = mobile ? 128 : 256
  const height = mobile ? 256 : 512
  const fields = new Float32Array(width * height)
  const albedo = new Uint8Array(width * height * 4)
  const roughness = new Uint8Array(albedo.length)
  const normal = new Uint8Array(albedo.length)
  const stableSeed = seed | 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) fields[y * width + x] = grain(x / width, y / height, stableSeed, mobile)
  }
  const sample = (x: number, y: number) => fields[wrap(y, height) * width + wrap(x, width)]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const h = sample(x, y)
      const shade = 221 + h * 38
      // Brushed titanium is cool neutral grey, not chrome or black paint.
      rgba(albedo, i, shade - 4, shade - 1, shade + 3)
      const rough = 205 + h * 50
      rgba(roughness, i, rough, rough, rough)
      // The machining relief is microscopic. Periodic convolution creates
      // a smooth tangent-space normal, including at both wrap seams.
      const dx = (sample(x - 1, y) - sample(x + 1, y)) * .42
      const dy = (sample(x, y - 1) - sample(x, y + 1)) * .75
      const length = Math.hypot(dx, dy, 1)
      rgba(normal, i, (dx / length * .5 + .5) * 255, (dy / length * .5 + .5) * 255, (1 / length * .5 + .5) * 255)
    }
  }
  return { width, height, albedo, roughness, normal }
}
function pixelTexture(data: Uint8Array, width: number, height: number, color = false) {
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType)
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.anisotropy = 2
  texture.flipY = false
  texture.needsUpdate = true
  return texture
}

/**
 * A tiny original studio-light rig for physically plausible metal reflections,
 * even when the card scene itself has no HDR environment. Broad strip lights
 * are blurred by the renderer's environment processing and surface roughness.
 */
function studioReflection() {
  const width = 128, height = 64
  const pixels = new Uint8Array(width * height * 4)
  const angularDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b))
  for (let y = 0; y < height; y++) {
    const v = (y + .5) / height
    for (let x = 0; x < width; x++) {
      const u = (x + .5) / width
      const key = Math.exp(-Math.pow(angularDistance(u, .19) / .10, 4) - Math.pow((v - .32) / .11, 4))
      const fill = Math.exp(-Math.pow(angularDistance(u, .72) / .13, 4) - Math.pow((v - .43) / .20, 4))
      const rim = Math.exp(-Math.pow(angularDistance(u, .46) / .065, 4) - Math.pow((v - .22) / .07, 4))
      const baseline = 48 + 47 * Math.sin(v * Math.PI)
      const g = baseline + 149 * key + 66 * fill + 90 * rim
      rgba(pixels, (y * width + x) * 4, g - 7, g - 1, g + 7)
    }
  }
  const env = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.UnsignedByteType)
  env.mapping = THREE.EquirectangularReflectionMapping
  env.colorSpace = THREE.SRGBColorSpace
  env.minFilter = env.magFilter = THREE.LinearFilter
  env.needsUpdate = true
  return env
}

const titanium = {
  kind: 'material',
  id: 'brushed-titanium',
  title: 'Brushed titanium',
  create(ctx) {
    const pixels = buildTitaniumPixels(ctx.seed, ctx.mobile)
    const albedo = pixelTexture(pixels.albedo, pixels.width, pixels.height, true)
    const roughness = pixelTexture(pixels.roughness, pixels.width, pixels.height)
    const normal = pixelTexture(pixels.normal, pixels.width, pixels.height)
    const env = studioReflection()
    // Texture UVs should span the panel once: the hairlines run horizontally.
    const surface = new THREE.MeshPhysicalMaterial({
      color: '#78828b',
      map: albedo,
      metalness: .96,
      roughness: .53,
      roughnessMap: roughness,
      normalMap: normal,
      normalScale: new THREE.Vector2(.42, .53),
      anisotropy: .72,
      anisotropyRotation: 0,
      envMap: env,
      envMapIntensity: 1.38,
      clearcoat: .08,
      clearcoatRoughness: .48
    })
    const edge = new THREE.MeshPhysicalMaterial({
      color: '#adb6bc',
      metalness: .95,
      roughness: .27,
      anisotropy: .2,
      envMap: env,
      envMapIntensity: 1.28
    })
    return {
      surface,
      edge,
      ink: '#f5f8fa',
      accent: '#73f0f0',
      background: '#232c32'
    }
  }
} satisfies MaterialAsset
export default titanium
