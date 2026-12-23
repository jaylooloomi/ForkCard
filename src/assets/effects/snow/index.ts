import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

/** Soft snowfall, rather than crystallized ornament. Radius/rotation and opacity
 * vary by depth; no downloaded sprite or browser-dependent Canvas texture. */
const vertexShader = /* glsl */ `
attribute float aVisibility;
attribute float aShape;
varying vec2 vP;
varying float vVisibility;
varying float vShape;
void main() {
  vP = uv * 2.0 - 1.0;
  vVisibility = aVisibility;
  vShape = aShape;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}
`
const fragmentShader = /* glsl */ `
uniform vec3 snowWhite;
uniform vec3 iceGrey;
varying vec2 vP;
varying float vVisibility;
varying float vShape;
void main() {
  float r = length(vP);
  if (r > 0.99 || vVisibility < 0.001) discard;
  // Broad, irregular aggregate snow silhouette rather than sharp six-arm crystals.
  float angle = atan(vP.y, vP.x);
  float contour = 0.74 + 0.09 * sin(angle*3.0 + vShape*6.283)
                      + 0.055 * cos(angle*5.0 - vShape*5.0);
  float softEdge = 1.0 - smoothstep(contour-0.17, contour+0.08, r);
  float softCore = exp(-4.2 * r*r);
  float light = 0.72 + 0.28 * smoothstep(-0.65, 0.62, vP.y);
  float rim = softEdge * (1.0 - smoothstep(contour-0.24, contour-0.09, r));
  // Cool silhouette reads on pale paper and white snow reads on dark materials.
  vec3 rgb = mix(iceGrey, snowWhite, clamp(softCore*0.81 + light*0.63 - rim*0.20,0.0,1.0));
  float alpha = vVisibility * softEdge * (0.62 + 0.38 * softCore);
  gl_FragColor = vec4(rgb, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

type Flake = {
  phase:number; speed:number; lane:number; radius:number;
  sway:number; wind:number; rotation:number; depth:number;
}
const clamp = (x:number,lo:number,hi:number) => Math.max(lo, Math.min(hi,x))
const unit = (x:number) => ((x%1)+1)%1
function seeded(seed:number) {
  let s = (seed ^ 0x6b2c9e57) >>> 0
  return () => {
    s = (Math.imul(s,1664525)+1013904223) >>> 0
    return s/4294967296
  }
}

const snow = {
  kind:'effect', id:'snow', title:'Snow',
  create(ctx) {
    const group = new THREE.Group()
    group.name = 'snowfall'
    const {minX,maxX,minY,maxY} = ctx.bounds
    const spanX = maxX-minX, spanY = maxY-minY
    if (![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite) ||
        spanX < 0.10 || spanY < 0.10 || ctx.width <= 0 || ctx.height <= 0) {
      return {group,update(){}}
    }
    const rand = seeded(ctx.seed ^ (ctx.mode==='back'?0xb7609e33:0))
    const count = ctx.mobile ? 72 : 112
    const geometry = new THREE.PlaneGeometry(2,2)
    const alpha = new THREE.InstancedBufferAttribute(new Float32Array(count),1)
      .setUsage(THREE.DynamicDrawUsage)
    const shape = new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    geometry.setAttribute('aVisibility',alpha)
    geometry.setAttribute('aShape',shape)
    const material = new THREE.ShaderMaterial({
      uniforms: {
        snowWhite: {value:new THREE.Color('#f9feff')},
        iceGrey: {value:new THREE.Color('#94aabb')}
      },
      vertexShader,fragmentShader,transparent:true,
      depthWrite:false,depthTest:true,toneMapped:true,side:THREE.FrontSide
    })
    const mesh = new THREE.InstancedMesh(geometry,material,count)
    mesh.name='snowfall-flakes'
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.renderOrder=7
    group.add(mesh)
    const maxRadius = Math.min(spanX*0.10,spanY*0.065,ctx.width*0.0155)
    const flakes:Flake[]=[]
    for(let i=0;i<count;i++){
      // Three depth bands: softly drifting distant specks, mid-field, a few larger flakes.
      const roll=rand()
      const depth=roll<0.48?0.12+rand()*0.22:roll<0.88?0.44+rand()*0.20:0.80+rand()*0.20
      const radius=maxRadius*(0.31+0.69*depth)*(0.72+0.28*rand())
      flakes.push({
        phase:unit(i/count+rand()*0.09),
        speed:0.049+0.043*depth+0.016*rand(),
        lane:rand(),
        radius,
        sway:Math.min(spanX*0.18, radius*3.2)*(0.50+rand()*0.5),
        wind:rand()*2*Math.PI,
        rotation:rand()*Math.PI*2,
        depth
      })
      shape.setX(i,rand())
    }
    shape.needsUpdate=true
    const temp=new THREE.Object3D()
    function update(frame:{time:number;delta:number;motion:boolean}){
      // A still winter composition for reduced motion; positions remain unchanged
      // regardless of host time, but the effect remains visually recognizable.
      const time=frame.motion && Number.isFinite(frame.time)?frame.time:1.35
      for(let i=0;i<count;i++){
        const f=flakes[i]
        const phase=unit(f.phase+time*f.speed)
        // Contract local coordinates: support quad corners too, not just disc.
        const radius=f.radius
        const margin=radius*Math.SQRT2*1.12
        const x0=minX+margin+f.lane*(spanX-2*margin)
        const breeze=f.sway*(0.76*Math.sin(time*(0.57+0.28*f.depth)+f.wind)
                               +0.24*Math.sin(time*1.21+f.rotation))
        const x=clamp(x0+breeze,minX+margin,maxX-margin)
        const y=maxY-margin-phase*(spanY-2*margin)
        const flutter=1+0.055*Math.sin(time*0.83+f.wind)
        temp.position.set(x,y,0.65+0.30*f.depth)
        temp.rotation.set(0,0,f.rotation+0.18*Math.sin(time*0.6+f.wind))
        temp.scale.set(radius*flutter,radius/flutter,1)
        temp.updateMatrix()
        mesh.setMatrixAt(i,temp.matrix)
        const fadeIn=THREE.MathUtils.smoothstep(phase,0,0.12)
        const fadeOut=1-THREE.MathUtils.smoothstep(phase,0.84,1)
        alpha.setX(i,fadeIn*fadeOut*(0.64+0.32*f.depth))
      }
      mesh.instanceMatrix.needsUpdate=true
      alpha.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // Core disposes this group's reachable geometry, material and instance buffers.
    return {group,update}
  }
} satisfies EffectAsset

export default snow
