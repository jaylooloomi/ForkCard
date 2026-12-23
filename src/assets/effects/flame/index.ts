import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

/* A small, procedural decorative flame. The two warm tongues are continuous
 * combustion-shaped silhouettes; no sparks, explosion, smoke or image sprites. */
const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform float uPhase;
uniform vec3 uEmber;
uniform vec3 uOrange;
uniform vec3 uHoney;
uniform vec3 uIvory;
uniform vec3 uBlue;
varying vec2 vUv;

// Flame tongues expand above the wick and taper towards a dancing point.
float plume(vec2 p, float t, float width, float bend) {
  float y = p.y;
  float tip = clamp(1.0 - y, 0.0, 1.0);
  float thickness = width * pow(tip, 0.58) * (0.45 + 0.85 * smoothstep(0.02, 0.25, y));
  float center = y*y*(bend + 0.12*sin(3.1*y - 2.1*t) + 0.04*sin(7.0*y - 3.8*t));
  float soft = 0.024 + 0.012*y;
  float silhouette = 1.0 - smoothstep(thickness-soft, thickness+soft, abs(p.x-center));
  return silhouette * smoothstep(0.0, 0.07, y) * (1.0-smoothstep(0.90,1.0,y));
}

void main() {
  float t = uTime + uPhase;
  // The plane includes generous empty space around the plume for a soft halo.
  vec2 p = vec2((vUv.x-0.5)*2.0, (vUv.y-0.08)/0.86);
  float rise = 0.94 + 0.055*sin(t*2.0) + 0.025*sin(t*3.7+1.2);
  float bend = 0.12*sin(t*1.7+0.8);
  vec2 q = vec2(p.x, p.y/rise);
  float outer = plume(q,t,0.48,bend);
  // A separate curling orange tongue occasionally peels up inside the silhouette.
  float lobe = plume(vec2(q.x+0.16*(1.0-q.y),q.y/0.78),t+2.1,0.30,-bend*1.2);
  float inner = plume(vec2(q.x*1.08,q.y/0.72),t+0.8,0.28,bend*0.68);
  float core = plume(vec2(q.x,q.y/0.47),t+0.25,0.195,bend*0.46);
  float blueRoot = plume(vec2(q.x,q.y/0.20),t,0.19,0.0) * 0.72;
  float halo = exp(-dot(vec2(p.x*1.5,(p.y-0.29)*1.42),
                        vec2(p.x*1.5,(p.y-0.29)*1.42))*4.8)*0.18;
  // Everything fades before the rectangle edge; no visible sprite border.
  float border = smoothstep(0.0,0.13,vUv.x)*smoothstep(0.0,0.13,1.0-vUv.x)
               *smoothstep(0.0,0.09,vUv.y)*smoothstep(0.0,0.09,1.0-vUv.y);
  float body = max(outer,lobe*0.85);
  float alpha = border * clamp(halo + body*0.79 + inner*0.16 + core*0.12,0.0,0.96);
  if (alpha < 0.003) discard;

  vec3 color = mix(uEmber,uOrange,clamp(body*0.82+lobe*0.17,0.0,1.0));
  color = mix(color,uHoney,inner*0.93);
  color = mix(color,uIvory,core*0.92);
  color = mix(color,uBlue,blueRoot*0.40);
  gl_FragColor = vec4(color,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

function random(seed: number) {
  let state = (seed ^ 0x9dd7b52b) >>> 0
  return () => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

const flame = {
  kind: 'effect',
  id: 'flame',
  title: 'Flame',

  create(ctx) {
    const group = new THREE.Group()
    group.name = 'flame'
    const {minX,maxX,minY,maxY} = ctx.bounds
    const sx = maxX-minX, sy = maxY-minY
    if (![minX,maxX,minY,maxY].every(Number.isFinite) || sx < 0.10 || sy < 0.12) {
      return {group,update() {}}
    }

    const rand = random(ctx.seed ^ (ctx.mode === 'back' ? 0x67db12e7 : 0))
    const layers: {mesh: THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>; phase: number}[] = []
    // Fit the entire decorative effect, including its soft halo, in the lower
    // portion of the host safe rectangle. Never place overlays outside it.
    const count = !ctx.mobile && sx >= 0.65 && sy >= 0.68 ? 2 : 1
    const unit = Math.min(sx*0.77,sy*0.63,1.12)
    const geometry = new THREE.PlaneGeometry(2,2)
    for (let i = 0; i < count; i++) {
      const size = i === 0 ? 1 : 0.68
      const planeW = unit * size * 0.77
      const planeH = unit * size
      const posX = minX + sx*(count === 1 ? 0.56 : i === 0 ? 0.39 : 0.68)
      const posY = minY + sy*0.10 + planeH*0.5
      const phase = rand()*Math.PI*2
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: {value: 0},
          uPhase: {value: phase},
          uEmber: {value: new THREE.Color('#b13719')},
          uOrange: {value: new THREE.Color('#ef7626')},
          uHoney: {value: new THREE.Color('#ffc96a')},
          uIvory: {value: new THREE.Color('#fff3c9')},
          uBlue: {value: new THREE.Color('#72c7ef')}
        },
        vertexShader, fragmentShader,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        side: THREE.FrontSide
      })
      const mesh = new THREE.Mesh(geometry,material)
      mesh.name = 'decorative-flame-tongue-'+i
      mesh.scale.set(planeW/2,planeH/2,1)
      mesh.position.set(
        Math.min(maxX-planeW/2,Math.max(minX+planeW/2,posX)),
        Math.min(maxY-planeH/2,Math.max(minY+planeH/2,posY)),
        0.92 + 0.015*i
      )
      mesh.renderOrder = 3+i
      group.add(mesh)
      layers.push({mesh,phase})
    }

    return {
      group,
      update(frame) {
        // Freeze to the seeded composition when motion reduction is requested.
        // No high-frequency intensity modulation or strobing.
        const t = frame.motion && Number.isFinite(frame.time) ? frame.time : 0
        for (const {mesh,phase} of layers) {
          mesh.material.uniforms.uTime.value = t
          mesh.material.uniforms.uPhase.value = phase
        }
      }
      // The host owns reachable geometry / shader material disposal.
    }
  }
} satisfies EffectAsset

export default flame

