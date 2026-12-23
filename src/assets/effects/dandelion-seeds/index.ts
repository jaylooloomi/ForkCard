import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

const tau = Math.PI * 2
const fract = (x:number) => x - Math.floor(x)
const clamp = THREE.MathUtils.clamp
const smooth = THREE.MathUtils.smoothstep
function seeded(seed:number) {
  let s=(seed^0xa9d40b3f)>>>0
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}

// Original three-dimensional achene and pappus. Each radiating silky ray
// consists of tapered triangular tubes with progressively ivory tips.
// The pappus rises from a slim stalk rather than being a fluffy sphere.
function seedGeometry(mobile:boolean) {
  const positions:number[]=[], colors:number[]=[]
  function triangle(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,color:THREE.Color) {
    for(const p of [a,b,c]) {positions.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b)}
  }
  function taperedSegment(a:THREE.Vector3,b:THREE.Vector3,ra:number,rb:number,color:THREE.Color) {
    const u=b.clone().sub(a).normalize()
    const reference=Math.abs(u.y)>.93?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)
    const e=new THREE.Vector3().crossVectors(u,reference).normalize(),f=new THREE.Vector3().crossVectors(u,e).normalize()
    function radial(center:THREE.Vector3,r:number,j:number) {
      const angle=j*tau/3
      return center.clone().addScaledVector(e,r*Math.cos(angle)).addScaledVector(f,r*Math.sin(angle))
    }
    for(let j=0;j<3;j++) {
      const a0=radial(a,ra,j),a1=radial(a,ra,j+1),b0=radial(b,rb,j),b1=radial(b,rb,j+1)
      triangle(a0,b0,a1,color);triangle(a1,b0,b1,color)
    }
  }
  const brown=new THREE.Color('#80654a'), ochre=new THREE.Color('#b8a17e'), throat=new THREE.Color('#bfaf93')
  const origin=new THREE.Vector3(0,-.64,0),mid=new THREE.Vector3(0,-.46,0),neck=new THREE.Vector3(.035,-.22,0)
  const crown=new THREE.Vector3(.035,.18,0),knob=new THREE.Vector3(.035,.21,0)
  taperedSegment(origin,mid,.018,.073,brown)
  taperedSegment(mid,neck,.073,.025,brown)
  taperedSegment(neck,crown,.014,.011,ochre)
  taperedSegment(crown,knob,.032,.028,throat)
  const hairs=mobile?16:25
  for(let i=0;i<hairs;i++) {
    // Angularly offset pappus rays with upward curvature and softly varied height.
    const angle=i*tau/hairs+.055*Math.sin(i*7.37)
    const length=.66+.15*(.5+.5*Math.cos(i*2.38))
    const y=.35+.17*(.5+.5*Math.sin(i*1.77))
    function point(r:number,h:number) {return new THREE.Vector3(crown.x+r*Math.cos(angle),crown.y+h,r*Math.sin(angle))}
    const joint=point(length*.52,y*.64)
    const tip=point(length,y)
    const inner=new THREE.Color('#e0d3b8').lerp(new THREE.Color('#f0e9db'),(i%5)/6)
    taperedSegment(knob,joint,.012,.008,inner)
    taperedSegment(joint,tip,.007,.0014,new THREE.Color('#faf2df'))
    // Delicate, sparse outer barbules; actual narrow taper, not sprite texture.
    if(i%2===0) {
      const side=new THREE.Vector3(-Math.sin(angle),0,Math.cos(angle))
      const twig=joint.clone().lerp(tip,.38)
      const twigEnd=twig.clone().lerp(tip,.53).addScaledVector(side,.066).add(new THREE.Vector3(0,.043,0))
      taperedSegment(twig,twigEnd,.005,.0008,new THREE.Color('#f4ecd4'))
    }
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals();geometry.computeBoundingSphere()
  return geometry
}
type Seed={phase:number;lane:number;speed:number;size:number;depth:number;angle:number;drift:number;twist:number}
export default {
  kind:'effect',id:'dandelion-seeds',title:'Dandelion Seeds',
  create(ctx){
    const group=new THREE.Group();group.name='dandelion-seeds'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.075||h<.075||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const random=seeded(ctx.seed^(ctx.mode==='back'?0x63ade2:0))
    const count=ctx.mobile?8:13
    const geometry=seedGeometry(ctx.mobile)
    const material=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:0,roughness:.88,side:THREE.DoubleSide})
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='achene-pappus-instances';mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh)
    const envelope=(geometry.boundingSphere!.radius+geometry.boundingSphere!.center.length())*1.04
    const broad=w>6,size=Math.min(w*.145,h*.10,ctx.width*(broad?.044:.029))
    const seeds:Seed[]=[]
    for(let i=0;i<count;i++) {
      const depth=.2+.8*random()
      seeds.push({phase:fract((i+.40*random())/count),lane:broad?(i+.12+.76*random())/count:random(),
        speed:(.022+.018*depth+.007*random())*(broad?1.42:1),size:size*(.68+.32*depth),depth,
        angle:random()*tau,drift:Math.min(w*.19,size*(broad?3.8:2.8))*(.55+.45*random()),twist:(random()-.5)*.72})
      mesh.setColorAt(i,new THREE.Color(['#f4e0a8','#fff3cc','#b7b6a7','#e8dfc8'][i%4]))
    }
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    const pose=new THREE.Object3D()
    function paint(time:number) {
      for(let i=0;i<count;i++) {
        const s=seeds[i],p=fract(s.phase+time*s.speed),margin=s.size*envelope
        // Very gentle buoyant rise, lateral wind and depth-dependent parallax.
        // Shrinking at both loop boundaries conceals recycling without strobe.
        const fade=smooth(p,0,.15)*(1-smooth(p,.82,1))
        const x0=minX+margin+s.lane*(w-2*margin)
        const x=x0+s.drift*(.68*Math.sin(time*.37+s.angle)+.32*Math.cos(time*.58+s.angle*1.6))
        const y0=minY+margin+p*(h-2*margin)
        const y=y0+Math.min(h*.018,s.size*.26)*Math.sin(time*.51+s.angle)
        pose.position.set(clamp(x,minX+margin,maxX-margin),clamp(y,minY+margin,maxY-margin),.79+.17*s.depth)
        pose.rotation.set(.42*Math.sin(time*.41+s.angle),time*s.twist+s.angle,.26*Math.sin(time*.33+s.angle)+.10)
        pose.scale.setScalar(s.size*Math.max(.001,fade))
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    paint(0)
    // Host disposes the sole instanced buffer, material and geometry.
    return {group,update(frame){if(frame.motion&&Number.isFinite(frame.time))paint(frame.time)}}
  }
} satisfies EffectAsset

