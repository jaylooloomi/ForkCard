import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

/** A miniature basalt caldera, luminous lava channels and a deterministic eruption.
 * All positions and sizes are normalized to a reserved, text-safe rectangle.
 * Original procedural geometry and textures; no external assets. */
const TWO_PI = Math.PI * 2
const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x))
function random(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
type Particle = { delay: number; life: number; drift: number; height: number; size: number; phase: number }
export function eruptionParticles(seed: number, count: number, smoke: boolean): Particle[] {
  const rand = random(seed)
  return Array.from({ length: count }, () => ({
    delay: rand() * 4.4,
    life: smoke ? 2.9 + rand() * 1.6 : 1.0 + rand() * 1.55,
    drift: (rand() - .5) * (smoke ? .54 : .76),
    height: smoke ? .30 + rand() * .22 : .24 + rand() * .30,
    size: smoke ? .038 + rand() * .035 : .007 + rand() * .012,
    phase: rand() * TWO_PI,
  }))
}
export function sampleEruption(p: Particle, seconds: number, smoke: boolean) {
  const phase = ((seconds + p.delay) % p.life + p.life) % p.life / p.life
  const envelope = Math.sin(Math.PI * phase)
  const x = p.drift * phase + Math.sin(phase * 6 + p.phase) * (smoke ? .036 : .013) * envelope
  const y = smoke ? -.065 + p.height * phase : -.055 + p.height * 4 * phase * (1 - phase) - .17 * phase
  const size = smoke ? p.size * (.48 + phase * .85) * Math.pow(envelope, .55) : p.size * Math.pow(envelope, .60)
  return { x, y, size, phase }
}

function mountain(seed: number) {
  // Multiple stepped, irregular radial contours. The final rings sink into the caldera.
  const rand = random(seed)
  const geometry = new THREE.BufferGeometry()
  const spec = [
    { radius: .39, y: -.39, rough: .12 },
    { radius: .32, y: -.30, rough: .16 },
    { radius: .235, y: -.205, rough: .22 },
    { radius: .141, y: -.095, rough: .11 },
    { radius: .094, y: -.058, rough: .12 },
    { radius: .068, y: -.114, rough: .06 },
    { radius: .009, y: -.123, rough: 0 },
  ]
  const count = 32
  const rings = spec.map((ring, i) => Array.from({ length: count }, (_, n) => {
    const a = n / count * TWO_PI
    const radius = ring.radius * (1 + Math.sin(a * 5 + i * .65) * ring.rough * .52 + (rand() - .5) * ring.rough)
    const y = ring.y + (i === 0 ? 0 : (rand() - .5) * .019)
    return new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius * .82)
  }))
  const positions: number[] = [], colors: number[] = []
  const cool = new THREE.Color(0x49322a), dark = new THREE.Color(0x291e1d)
  const ash = new THREE.Color(0x79604d), heated = new THREE.Color(0xa6492c)
  function triangle(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ring: number) {
    const tint = cool.clone().lerp(dark, rand() * .65).lerp(ash, rand() * .27)
    if (ring >= 3 && rand() > .45) tint.lerp(heated, ring === 3 ? .34 : .60)
    for (const v of [a, b, c]) { positions.push(v.x, v.y, v.z); colors.push(tint.r, tint.g, tint.b) }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let n = 0; n < count; n++) {
      const next = (n + 1) % count
      const a = rings[i][n], b = rings[i + 1][n], c = rings[i + 1][next], d = rings[i][next]
      triangle(a, b, c, i); triangle(a, c, d, i)
    }
  }
  // Closed flat underside.
  const center = new THREE.Vector3(0, spec[0].y, 0)
  for (let n = 0; n < count; n++) triangle(center, rings[0][n], rings[0][(n + 1) % count], 0)
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .96 }))
}

function makeSmokeTexture() {
  const size = 32, rgba = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) * 2 / size - 1, v = (y + .5) * 2 / size - 1
    const angle = Math.atan2(v, u)
    const radius = Math.hypot(u, v) * (1 + .12 * Math.sin(angle * 5) + .08 * Math.cos(angle * 9))
    const alpha = Math.pow(clamp(1 - radius), 1.8) * (.91 + .09 * Math.cos(u * 18 + v * 16))
    const i = 4 * (y * size + x)
    rgba[i] = rgba[i + 1] = rgba[i + 2] = 255
    rgba[i + 3] = Math.round(alpha * 255)
  }
  const tex = new THREE.DataTexture(rgba, size, size)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.minFilter = tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}

const effect = {
  kind: 'effect', id: 'volcanic-eruption', title: 'Volcanic eruption',
  create(ctx) {
    const group = new THREE.Group()
    group.name = 'volcanic-eruption'
    const { minX, maxX, minY, maxY } = ctx.bounds
    const span = .88 * Math.max(0, Math.min(maxX - minX, maxY - minY))
    const lateralReach=span>0?Math.max(1,Math.min(2.5,(maxX-minX)/span*1.1)):1
    group.position.set((minX + maxX) * .5, (minY + maxY) * .5, .74)
    group.scale.set(span, span, Math.min(span, .45))
    group.visible = span > .001

    const model = new THREE.Group()
    model.rotation.x = .23 // slightly expose the crater to the card camera
    group.add(model)
    model.add(mountain(ctx.seed ^ 0x31e199b9))
    const lava = new THREE.MeshStandardMaterial({ color: 0xf06323, emissive: 0xff5217, emissiveIntensity: 1.8, roughness: .54 })
    const hot = new THREE.MeshBasicMaterial({ color: 0xffd06c, toneMapped: false })
    const crust = new THREE.MeshStandardMaterial({ color: 0x3f2019, roughness: .96 })
    const pool = new THREE.Mesh(new THREE.CircleGeometry(.066, 28), lava)
    pool.rotation.x = -Math.PI / 2; pool.position.set(0, -.108, 0)
    model.add(pool)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.048, .005, 6, 26), hot)
    rim.rotation.x = -Math.PI / 2; rim.position.y = -.104
    model.add(rim)
    // Two branching molten rivulets on the camera-facing slope. The wider cooled
    // outer crust gives the luminous core visible contrast on pale cards.
    const paths = [
      [[-.035,-.080,.100],[-.068,-.140,.154],[-.030,-.202,.201],[-.074,-.266,.259],[-.111,-.368,.307]],
      [[.049,-.097,.106],[.095,-.154,.160],[.075,-.202,.202],[.142,-.276,.225]],
      [[-.030,-.202,.201],[.028,-.244,.235],[.030,-.303,.275]]
    ]
    for (const route of paths) {
      const curve = new THREE.CatmullRomCurve3(route.map(([x,y,z]) => new THREE.Vector3(x,y,z)))
      for (const [radius, material, offset] of [[.014, crust, 0], [.0085, lava, .004], [.0035, hot, .007]] as const) {
        const vein = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, radius, 6, false), material)
        vein.position.z = offset
        model.add(vein)
      }
    }

    // Two draw calls for all airborne particles; mobile count is 36 total.
    const emberParams = eruptionParticles(ctx.seed ^ 0xaf793c2d, ctx.mobile ? 32 : 48, false)
    const smokeParams = eruptionParticles(ctx.seed ^ 0x69be781f, ctx.mobile ? 20 : 32, true)
    const embers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), emberParams.length)
    const smokeTex = makeSmokeTexture()
    const smoke = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({
      map: smokeTex, transparent: true, opacity: .60, depthWrite: false, color: 0xffffff, side: THREE.DoubleSide
    }), smokeParams.length)
    for (const obj of [embers, smoke]) {
      obj.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      obj.frustumCulled = false
      group.add(obj)
    }
    smoke.renderOrder = 12; embers.renderOrder = 13
    const dummy = new THREE.Object3D()
    const initial = new THREE.Color(0xffdc89), fading = new THREE.Color(0xb92f16)
    const darkSmoke = new THREE.Color(0x6c5043), paleSmoke = new THREE.Color(0xb69a86)
    const tint = new THREE.Color()
    let disposed = false
    function drawParticles(params: Particle[], obj: THREE.InstancedMesh, seconds: number, isSmoke: boolean) {
      for (let i = 0; i < params.length; i++) {
        const { x, y, size, phase } = sampleEruption(params[i], seconds, isSmoke)
        const spread=x*lateralReach
        const xMargin=Math.max(0,(maxX-minX)/Math.max(span,.001)*.5-size*1.55)
        dummy.position.set(clamp(spread,-xMargin,xMargin), y, isSmoke ? .20 : .24)
        dummy.rotation.set(0, 0, params[i].phase + phase * 1.2)
        dummy.scale.set(size, size * (isSmoke ? 1.17 : 1.35), size)
        dummy.updateMatrix()
        obj.setMatrixAt(i, dummy.matrix)
        tint.copy(isSmoke ? darkSmoke : initial).lerp(isSmoke ? paleSmoke : fading, phase)
        obj.setColorAt(i, tint)
      }
      obj.instanceMatrix.needsUpdate = true
      if (obj.instanceColor) obj.instanceColor.needsUpdate = true
    }
    // Initialized before first render, even if updates are paused.
    drawParticles(emberParams, embers, 0, false)
    drawParticles(smokeParams, smoke, 0, true)
    return {
      group,
      update(frame) {
        if (disposed) return
        embers.visible = smoke.visible = frame.motion
        lava.emissiveIntensity = frame.motion ? 1.72 + Math.sin(frame.time * 2.4) * .30 : 1.65
        if (!frame.motion) return // Reduced motion: still caldera, no airborne animation.
        drawParticles(emberParams, embers, frame.time, false)
        drawParticles(smokeParams, smoke, frame.time, true)
      },
      dispose() {
        if (disposed) return
        disposed = true
        // Core disposes reachable meshes, materials, textures and instance buffers.
      }
    }
  }
} satisfies EffectAsset

export default effect
