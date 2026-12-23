import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

const tau = Math.PI * 2
const vertexShader = /* glsl */ `
attribute vec3 aTint;
attribute float aOpacity;
varying vec2 vUv;
varying vec3 vTint;
varying float vOpacity;
void main(){
  vUv=uv; vTint=aTint; vOpacity=aOpacity;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
varying vec2 vUv;
varying vec3 vTint;
varying float vOpacity;
void main(){
  // A crisp square pixel with a tiny raised, softly lit perimeter,
  // not a point sprite, circular dust mote, or glowing cube.
  vec2 d=min(vUv,1.0-vUv);
  float rim=min(d.x,d.y);
  float feather=smoothstep(.0,.065,rim);
  float bevel=1.0-smoothstep(.09,.20,rim);
  float lit=smoothstep(-.27,.61,vUv.y-vUv.x);
  vec3 shade=mix(vTint*.72, vTint, smoothstep(.065,.24,rim));
  shade=mix(shade,mix(vTint,vec3(.85,.96,1.0),.45),bevel*lit*.44);
  gl_FragColor=vec4(shade,clamp(vOpacity*feather,0.0,.46));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

function rng(seed:number) {
  let x=(seed^0x6a9c4d17)>>>0
  return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296}
}
function ease(x:number){return x*x*(3-2*x)}
function steppedPhase(time:number,period:number,phase:number) {
  // 12 discrete positions, held then interpolated with zero slope.
  // No jumps at a cycle boundary; each hold lasts ~1–2 seconds.
  const s=(time/period+phase)*12
  const i=Math.floor(s),f=s-i
  const blend=ease(THREE.MathUtils.clamp((f-.52)/.48,0,1))
  return tau*(i+blend)/12
}
type Cluster={x:number;y:number;phase:number;period:number;driftX:number;driftY:number;
  depth:number;unit:number;turn:number}
type Pixel={cluster:number;gx:number;gy:number;scatter:number;phase:number;brightness:number}
const patterns=[
  [[-1,-1],[0,-1],[-1,0],[0,0],[1,0],[1,1]],
  [[-1,0],[-1,1],[0,0],[0,-1],[1,-1],[0,1]],
  [[-1,-1],[0,-1],[1,-1],[0,0],[0,1],[1,1]],
  [[-1,-1],[-1,0],[0,0],[0,1],[1,0],[1,-1]],
]

export default {
  kind:'effect',id:'pixel-particles',title:'Pixel Particles',
  create(ctx){
    const group=new THREE.Group();group.name='pixel-particles'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
       w<.055||h<.055||ctx.width<=0||ctx.height<=0)
      return {group,update(){}}
    const random=rng(ctx.seed^(ctx.mode==='back'?0x7bbd6311:0))
    const wide=w>5&&h>3,clusterCount=wide?(ctx.mobile?12:20):(ctx.mobile?8:13)
    const count=clusterCount*6
    const geometry=new THREE.PlaneGeometry(1,1)
    const opacity=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage)
    const tint=new THREE.InstancedBufferAttribute(new Float32Array(count*3),3)
    geometry.setAttribute('aOpacity',opacity);geometry.setAttribute('aTint',tint)
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,side:THREE.DoubleSide,toneMapped:true
    })
    material.forceSinglePass=true
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='discrete-pixel-clusters';mesh.renderOrder=7;mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(mesh)
    const palette=[0x70b7c6,0x8aabd5,0x668cc5,0x59b4b0,0xc1d4e8].map(x=>new THREE.Color(x))
    const clusters:Cluster[]=[],pixels:Pixel[]=[]
    const maxUnit=Math.min(w*.060,h*.065,ctx.width*(wide?.011:.0085))
    const cols=wide?4:2,rows=Math.ceil(clusterCount/cols)
    for(let k=0;k<clusterCount;k++){
      const depth=random(),unit=maxUnit*(.62+.38*depth)
      clusters.push({
        x:(k%cols+.18+.64*random())/cols,
        y:(Math.floor(k/cols)+.17+.66*random())/rows,
        phase:random(),period:(wide?10:15)+10*random(),
        driftX:.045+.07*random(),driftY:.040+.045*random(),
        depth,unit,turn:(random()-.5)*.22
      })
      const pattern=patterns[Math.floor(random()*patterns.length)]
      const tone=palette[Math.floor(random()*palette.length)]
      for(let j=0;j<6;j++){
        const [gx,gy]=pattern[j],i=k*6+j
        const color=tone.clone().lerp(palette[(k+j+1)%palette.length],.20*random())
        tint.setXYZ(i,color.r,color.g,color.b)
        pixels.push({cluster:k,gx,gy,scatter:.7+.5*random(),phase:random()*tau,brightness:.72+.28*random()})
      }
    }
    const pose=new THREE.Object3D()
    let lastTime=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))lastTime=frame.time
      for(let i=0;i<count;i++){
        const p=pixels[i],c=clusters[p.cluster]
        const time=((lastTime%c.period)+c.period)%c.period
        const angle=tau*(time/c.period+c.phase)
        const stepped=steppedPhase(time,c.period,c.phase)
        const assemble=ease(.5+.5*Math.cos(angle))
        // Six separated squares converge to one pixel-art cluster;
        // their opacity and size ramp gently rather than blinking.
        const expansion=1.12+(1-assemble)*1.35
        const localX=p.gx*c.unit*expansion*p.scatter
        const localY=p.gy*c.unit*expansion*p.scatter
        const margin=4.9*c.unit
        const nx=THREE.MathUtils.clamp(c.x+c.driftX*Math.sin(stepped),0,1)
        const ny=THREE.MathUtils.clamp(c.y+c.driftY*Math.cos(stepped+c.phase),0,1)
        pose.position.set(minX+margin+(w-2*margin)*nx+localX,
          minY+margin+(h-2*margin)*ny+localY,
          .73+.12*c.depth+.008*Math.sin(angle+p.phase))
        pose.rotation.set(.10*Math.sin(angle),.14*Math.cos(angle),c.turn+.06*Math.sin(stepped))
        const size=c.unit*(.57+.35*assemble+.06*Math.sin(angle+p.phase))
        pose.scale.setScalar(size)
        pose.updateMatrix()
        mesh.setMatrixAt(i,pose.matrix)
        opacity.setX(i,p.brightness*((wide?.27:.22)+.19*assemble+.035*Math.sin(angle+p.phase)))
      }
      mesh.instanceMatrix.needsUpdate=true;opacity.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // Geometry, material and instance buffers belong to the host's cleanup.
    return {group,update}
  }
} satisfies EffectAsset
