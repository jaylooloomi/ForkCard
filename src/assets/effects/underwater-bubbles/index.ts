import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

// Procedural optical approximation of a thin submerged air/water interface.
// No external sprites, textures, framebuffer sampling or scene dependencies.
const vertexShader = /* glsl */ `
attribute float aVisibility;
attribute float aTint;
varying vec2 vUv;
varying float vVisibility;
varying float vTint;
void main() {
  vUv = uv * 2.0 - 1.0;
  vVisibility = aVisibility;
  vTint = aTint;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}
`

const fragmentShader = /* glsl */ `
uniform vec3 coolWater;
uniform vec3 warmRim;
uniform vec3 pearl;
uniform vec3 shadowWater;
varying vec2 vUv;
varying float vVisibility;
varying float vTint;
void main() {
  vec2 p = vUv;
  float r = length(p);
  if (r > 1.0 || vVisibility < 0.001) discard;
  float nz = sqrt(max(0.0, 1.0 - r*r));
  vec3 n = normalize(vec3(p, nz));
  // Fresnel at the curved interface: almost clear head-on, reflective at the rim.
  float fresnel = pow(1.0 - nz, 2.6);
  vec3 topLight = normalize(vec3(-0.43, 0.62, 0.80));
  float broadArc = pow(max(0.0, dot(n, topLight)), 10.0);
  float pin = pow(max(0.0, dot(n, topLight)), 68.0);
  vec3 secondLight = normalize(vec3(0.58, -0.48, 0.64));
  float bottomArc = pow(max(0.0, dot(n, secondLight)), 24.0);
  float ring = smoothstep(0.72, 0.94, r) * (1.0 - smoothstep(0.955, 1.0, r));
  float outer = 1.0 - smoothstep(0.94, 1.0, r);
  float film = 0.5 + 0.5 * sin(8.0 * nz + 4.0 * p.y + 6.283 * vTint);
  vec3 rimColor = mix(coolWater, warmRim, film);
  float lower = (1.0 - smoothstep(-0.88, -0.20, p.y)) * ring;
  vec3 tint = mix(coolWater, shadowWater, lower * 0.65);
  vec3 rgb = mix(tint, rimColor, min(1.0, 0.25 + 0.75 * fresnel + ring * 0.36));
  rgb = mix(rgb, pearl, min(1.0, 0.68 * pin + 0.40 * broadArc + 0.38 * bottomArc));
  float alpha = outer * vVisibility *
    (0.023 + 0.24 * ring + 0.32 * fresnel + 0.13 * broadArc + 0.48 * pin + 0.18 * bottomArc);
  gl_FragColor = vec4(rgb, clamp(alpha, 0.0, 0.92));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

type Bubble = {
  lane: number
  phase: number
  speed: number
  radius: number
  sway: number
  wobble: number
  depth: number
}

const clamp = (n:number, lo:number, hi:number) => Math.max(lo, Math.min(hi, n))
function random(seed:number) {
  let state = (seed ^ 0x57c4b6a9) >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

const underwaterBubbles = {
  kind: 'effect',
  id: 'underwater-bubbles',
  title: 'Underwater bubbles',

  create(ctx) {
    const group = new THREE.Group()
    group.name = 'underwater-bubbles'
    const { minX, maxX, minY, maxY } = ctx.bounds
    const spanX = maxX - minX, spanY = maxY - minY
    // The host owns the safe region, so malformed/empty spans never draw.
    if (![minX,maxX,minY,maxY].every(Number.isFinite) || spanX < 0.10 || spanY < 0.10) {
      return { group, update() {} }
    }

    const rand = random(ctx.seed ^ (ctx.mode === 'back' ? 0x862bb091 : 0))
    const count = ctx.mobile ? 24 : 44
    const geometry = new THREE.PlaneGeometry(2, 2)
    const visibility = new THREE.InstancedBufferAttribute(new Float32Array(count), 1)
    visibility.setUsage(THREE.DynamicDrawUsage)
    const tint = new THREE.InstancedBufferAttribute(new Float32Array(count), 1)
    geometry.setAttribute('aVisibility', visibility)
    geometry.setAttribute('aTint', tint)

    const material = new THREE.ShaderMaterial({
      uniforms: {
        coolWater: { value: new THREE.Color('#71c9e4') },
        warmRim: { value: new THREE.Color('#cfb9ee') },
        pearl: { value: new THREE.Color('#f7fffe') },
        shadowWater: { value: new THREE.Color('#234563') }
      },
      vertexShader, fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      toneMapped: true,
      side: THREE.FrontSide
    })

    const bubbles:Bubble[] = []
    const mesh = new THREE.InstancedMesh(geometry, material, count)
    mesh.name = 'underwater-bubbles-surface'
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    // The host confines us to an explicit decorative region; prevent stale instance
    // bounding spheres from causing bubbles to disappear mid-cycle.
    mesh.frustumCulled = false
    mesh.renderOrder = 8
    group.add(mesh)

    const maxRadius = Math.min(spanX * 0.16, spanY * 0.075, ctx.width * 0.018)
    const travelScale = Math.max(0.45, Math.min(1.4, spanY / 2.8))
    for (let i=0; i<count; i++) {
      const depth = rand()
      // A handful of larger foreground bubbles; many unobtrusive fine bubbles.
      const radius = maxRadius * (0.23 + 0.77 * Math.pow(rand(), 1.8)) * (0.74 + 0.26 * depth)
      bubbles.push({
        lane: rand(),
        phase: (i/count + rand()*0.17) % 1,
        speed: (0.095 + 0.095 * rand()) / travelScale,
        radius,
        sway: (0.35 + rand() * 0.7) * Math.min(spanX*0.13, radius*2.8),
        wobble: rand()*Math.PI*2,
        depth
      })
      tint.setX(i, rand())
    }
    tint.needsUpdate = true
    const temp = new THREE.Object3D()
    let hidden = false
    function update(frame:{time:number;delta:number;motion:boolean}) {
      if (!frame.motion) {
        if (!hidden) group.visible = false
        hidden = true
        return
      }
      group.visible = true
      hidden = false
      const time = Number.isFinite(frame.time) ? frame.time : 0
      for (let i=0; i<count; i++) {
        const b = bubbles[i]
        const phase = ((b.phase + time*b.speed)%1 + 1)%1
        const lift = phase
        const wobble = Math.sin(time*(1.16 + b.depth*0.72) + b.wobble)
        // The radius plus deformation is kept inside the exclusion-safe bounds.
        const envelope = b.radius * 1.20
        const x0 = minX + envelope + b.lane * (spanX - envelope*2)
        const x = clamp(x0 + b.sway * Math.sin(phase*Math.PI*2 + b.wobble + time*0.48), minX+envelope, maxX-envelope)
        const y = minY + envelope + lift*(spanY - envelope*2)
        const enter = THREE.MathUtils.smoothstep(phase, 0, 0.12)
        const exit = 1 - THREE.MathUtils.smoothstep(phase, 0.82, 1.0)
        const breathe = 1 + wobble * 0.035
        temp.position.set(x, y, 0.69 + b.depth*0.21)
        temp.rotation.set(0, 0, 0.12 * wobble)
        temp.scale.set(b.radius*breathe, b.radius/breathe, 1)
        temp.updateMatrix()
        mesh.setMatrixAt(i, temp.matrix)
        visibility.setX(i, enter * exit * (0.46 + 0.44*b.depth))
      }
      visibility.needsUpdate = true
      mesh.instanceMatrix.needsUpdate = true
    }

    update({time:0, delta:0, motion:true})
    // The core owns every geometry/material/texture attached to the returned group.
    return { group, update }
  }
} satisfies EffectAsset

export default underwaterBubbles
