import * as THREE from 'three'
import type { MaterialAsset } from '../../contract'

/*
 * Smoked teal optical glass with an absorbing body and polished faintly cyan
 * edge. All texture data is original, repeatable, DOM-free and network-free.
 * The microtexture describes sparse, smooth manufacturing haze, not dirt/noise.
 */
const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n))
const fract = (n: number) => n - Math.floor(n)
const wrap = (n: number, period: number) => ((n % period) + period) % period

function hash(x: number, y: number, seed: number) {
  let a = Math.imul(x + 17, 0x1f123bb5) ^ Math.imul(y + 97, 0x5f356495) ^ (seed | 0)
  a = Math.imul(a ^ (a >>> 16), 0x45d9f3b)
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296
}
function smooth(t: number) { return t * t * (3 - 2 * t) }
function noise(u: number, v: number, n: number, seed: number) {
  const x = u * n, y = v * n
  const ix = Math.floor(x), iy = Math.floor(y)
  const tx = smooth(fract(x)), ty = smooth(fract(y))
  const a = hash(wrap(ix, n), wrap(iy, n), seed)
  const b = hash(wrap(ix + 1, n), wrap(iy, n), seed)
  const c = hash(wrap(ix, n), wrap(iy + 1, n), seed)
  const d = hash(wrap(ix + 1, n), wrap(iy + 1, n), seed)
  const l = a + (b - a) * tx, r = c + (d - c) * tx
  return l + (r - l) * ty
}

/** Three smooth periodic spatial frequencies make long-wave polishing haze. */
export function buildGlassRoughness(seed: number, mobile: boolean) {
  const size = mobile ? 64 : 128
  const rgba = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size
    const haze = .58 * noise(u, v, 4, seed) + .29 * noise(u, v, 11, seed ^ 0x137a) + .13 * noise(u, v, 27, seed ^ 0x5d83)
    // Roughness map green channel modulates 0.26 base: ~0.17–0.24.
    const value = Math.round(255 * (0.64 + 0.28 * clamp(haze)))
    const i = (y * size + x) * 4
    rgba[i] = rgba[i + 1] = rgba[i + 2] = value
    rgba[i + 3] = 255
  }
  return { size, rgba }
}

function roughnessTexture(seed: number, mobile: boolean) {
  const { size, rgba } = buildGlassRoughness(seed, mobile)
  const map = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat, THREE.UnsignedByteType)
  map.colorSpace = THREE.NoColorSpace
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// Small, procedural studio softboxes: broad neutral reflections and subtle
// cold rim light provide the physically-based Fresnel cue even when the parent
// scene has no environment map. No image, camera permissions, or network.
function studioEnvironment() {
  const width = 128, height = 64
  const data = new Uint8Array(width * height * 4)
  const ang = (u: number, a: number) => Math.min(Math.abs(u - a), 1 - Math.abs(u - a))
  const panel = (u: number, v: number, cx: number, cy: number, rx: number, ry: number) =>
    Math.exp(-Math.pow(ang(u, cx) / rx, 4) - Math.pow((v - cy) / ry, 4))
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const u = (x + .5) / width, v = (y + .5) / height
    const key = panel(u, v, .17, .33, .11, .17)
    const rim = panel(u, v, .69, .38, .045, .23)
    const horizon = Math.exp(-Math.pow((v - .60) / .19, 2))
    const floor = Math.exp(-Math.pow((v - .83) / .13, 2))
    const base = 23 + horizon * 23 + floor * 19
    const i = (y * width + x) * 4
    data[i] = Math.round(clamp((base + 208 * key + 52 * rim) / 255) * 255)
    data[i+1] = Math.round(clamp((base + 209 * key + 103 * rim) / 255) * 255)
    data[i+2] = Math.round(clamp((base + 206 * key + 116 * rim) / 255) * 255)
    data[i+3] = 255
  }
  const env = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType)
  env.mapping = THREE.EquirectangularReflectionMapping
  env.colorSpace = THREE.SRGBColorSpace
  env.minFilter = env.magFilter = THREE.LinearFilter
  env.needsUpdate = true
  return env
}

const smokyTealGlass = {
  kind: 'material',
  id: 'smoky-teal-glass',
  title: 'Smoky teal glass',
  create(ctx) {
    const env = studioEnvironment()
    const roughnessMap = roughnessTexture(ctx.seed, ctx.mobile)
    // The base is a dyed dielectric (not a metal). A restrained transmission
    // coefficient preserves the dark reading field despite arbitrary themes.
    // Beer-Lambert attenuation darkens the thicker interior and bevel.
    const surface = new THREE.MeshPhysicalMaterial({
      color: '#17474b',
      metalness: 0,
      roughness: .26,
      roughnessMap,
      transmission: ctx.mobile ? .32 : .58,
      thickness: .21,
      attenuationColor: '#0f676a',
      attenuationDistance: .46,
      ior: 1.49,
      specularIntensity: 1,
      clearcoat: .36,
      clearcoatRoughness: .15,
      envMap: env,
      envMapIntensity: .92
    })
    // The polished bevel shows narrower highlights than the lightly frosted
    // face. On a mobile card, keep the edge opaque to avoid a second refraction
    // surface. This is the cut edge of the same material, not a metal frame.
    const edge = new THREE.MeshPhysicalMaterial({
      color: '#467b7d',
      metalness: 0,
      roughness: .085,
      transmission: ctx.mobile ? 0 : .48,
      thickness: .28,
      attenuationColor: '#11626a',
      attenuationDistance: .45,
      ior: 1.49,
      specularIntensity: 1,
      clearcoat: .65,
      clearcoatRoughness: .075,
      envMap: env,
      envMapIntensity: 1.25
    })
    // Shared scene cleanup owns both materials and their (shared) maps.
    return { surface, edge, ink: '#f4ffff', accent: '#9ee6e3', background: '#10282b' }
  }
} satisfies MaterialAsset

export default smokyTealGlass
