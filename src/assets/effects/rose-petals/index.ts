import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

const TAU=2*Math.PI
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v))
const fract=(v:number)=>v-Math.floor(v)
function rng(seed:number){
  let state=(seed^0x76fb609d)>>>0
  return()=>{state=Math.imul(state,1664525)+1013904223>>>0;return state/4294967296}
}

/** Rounded, broad open rose blade, with a crimped, slightly scalloped rim.
 * Unlike a pointed lotus blade, this one keeps its fan-shaped distal edge. */
function curvedRose(mobile:boolean){
  const rows=mobile?12:18, cols=mobile?8:12
  const vertices:number[]=[],uv:number[]=[],faces:number[]=[]
  for(let j=0;j<=rows;j++){
    const t=j/rows
    const spread=.009+.80*Math.pow(Math.sin(t*Math.PI*.77),.78)*(.64+.36*t)
    for(let i=0;i<=cols;i++){
      const u=i/cols*2-1
      const tip=Math.pow(t,4)
      const scallop=.035*Math.cos(3*Math.PI*u+.22)*tip
      const x=spread*u+.035*Math.sin(Math.PI*t)*t
      const y=-.89+1.78*t-.28*Math.pow(Math.abs(u),2.4)*tip+scallop
      // Cup bends the sides toward the light; rolled lip and small folds read as velvet.
      const fold=.043*Math.sin(4.3*Math.PI*u+.9*t)*Math.pow(t,1.3)*(1-.35*u*u)
      const z=.15*Math.sin(Math.PI*t)+.22*u*u*Math.sin(Math.PI*t*.85)+.20*tip+fold
      vertices.push(x,y,z);uv.push(i/cols,t)
    }
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1
    faces.push(a,b,c,b,d,c)
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(faces)
  g.computeVertexNormals();g.computeBoundingSphere()
  return g
}

/** Naturally uneven neutral petal map; instance pigments create crimson and cream
 * cultivars without relegating the curved geometry to an opaque flat sprite. */
function pigment(seed:number,mobile:boolean){
  const side=mobile?96:160,data=new Uint8Array(side*side*4)
  const rand=rng(seed^0xeabb2c)
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const u=(i+.5)/side*2-1,t=(j+.5)/side
    const rib=.5+.5*Math.sin(15.8*u+2.4*Math.sin(4.3*t+u))
    const shadow=Math.pow(rib,6)*6*Math.sin(Math.PI*t)
    const ripples=1.8*Math.sin(39*t+9*u)*Math.sin(17*t-14*u)
    const velvety=(rand()-.5)*4
    const rim=THREE.MathUtils.smoothstep(t,.75,1)
    const tone=clamp(Math.round(243-12*t-9*Math.abs(u)*t-shadow+ripples+velvety+9*rim),0,255)
    const p=(j*side+i)*4
    data[p]=clamp(tone+5,0,255);data[p+1]=clamp(tone-4,0,255);data[p+2]=clamp(tone-2,0,255);data[p+3]=255
  }
  const texture=new THREE.DataTexture(data,side,side,THREE.RGBAFormat)
  texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=true
  texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter
  texture.needsUpdate=true
  return texture
}

const cultivars=['#ebd5bb','#f9ecdb','#c94b66','#a83254','#ef94a2','#d65b72']
type FallingPetal={phase:number;lane:number;size:number;speed:number;spin:number;axis:number;sway:number;depth:number}

const rosePetals={
  kind:'effect',id:'rose-petals',title:'Rose Petals',
  create(ctx){
    const group=new THREE.Group();group.name='rose-petals'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const width=maxX-minX,height=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||width<.06||height<.06||ctx.width<=0||ctx.height<=0)
      return{group,update(){}}
    const count=ctx.mobile?7:12,random=rng(ctx.seed^(ctx.mode==='back'?0x726be:0))
    const geometry=curvedRose(ctx.mobile)
    const material=new THREE.MeshPhysicalMaterial({map:pigment(ctx.seed,ctx.mobile),color:0xffffff,
      metalness:0,roughness:.86,sheen:.76,sheenColor:0xffeadf,sheenRoughness:.78,side:THREE.DoubleSide})
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='velvet-rose-petal-instances';mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh)
    // Sphere radius plus center distance bounds every rotated vertex, even during trim/curl.
    const radius=(geometry.boundingSphere!.radius+geometry.boundingSphere!.center.length())*1.04
    const broad=width>6,big=Math.min(width*.145,height*.105,ctx.width*(broad?.043:.028))
    const petals:FallingPetal[]=[]
    for(let i=0;i<count;i++){
      const depth=.45+.55*random(),size=big*(.58+.42*depth)
      petals.push({
        phase:fract((i+.53*random())/count), lane:broad?(i+.13+.74*random())/count:random(),size,
        speed:(.045+.019*depth+.011*random())*(broad?1.33:1),spin:(random()<.5?-1:1)*(.18+.27*random()),
        axis:TAU*random(),sway:Math.min(width*.18,size*(broad?3.4:2.2))*(.6+.4*random()),depth
      })
      mesh.setColorAt(i,new THREE.Color(cultivars[(i+Math.floor(random()*3))%cultivars.length]))
    }
    mesh.instanceColor!.needsUpdate=true
    const pose=new THREE.Object3D()
    function paint(time:number){
      for(let i=0;i<count;i++){
        const petal=petals[i]
        const cycle=fract(petal.phase+time*petal.speed)
        const margin=petal.size*radius
        const blend=THREE.MathUtils.smoothstep(cycle,0,.10)*(1-THREE.MathUtils.smoothstep(cycle,.88,1))
        const lane=minX+margin+petal.lane*(width-2*margin)
        const x=lane+petal.sway*(.68*Math.sin(petal.axis+time*.45)+.32*Math.sin(time*.78-petal.axis))
        const y=maxY-margin-cycle*(height-2*margin)+petal.size*.13*Math.sin(petal.axis+time*.49)
        pose.position.set(clamp(x,minX+margin,maxX-margin),clamp(y,minY+margin,maxY-margin),.80+.13*petal.depth)
        pose.rotation.set(.92*Math.sin(time*.36+petal.axis),.68*Math.cos(time*.51+petal.axis),petal.axis+time*petal.spin+.18*Math.sin(time*.63))
        pose.scale.setScalar(petal.size*Math.max(.001,blend))
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    paint(0)
    // No private resources: host's traversal owns the instance, shared geometry, material and map.
    return {group,update(frame){if(frame.motion&&Number.isFinite(frame.time))paint(frame.time)}}
  }
} satisfies EffectAsset
export default rosePetals
