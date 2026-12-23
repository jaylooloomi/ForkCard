import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

/** Paper-scale Japanese maple: actual serrated, curled palmate leaf geometry,
 * not a flat particle circle or downloaded image. All dimensions use artwork space. */
const outline: [number, number][] = [
  [0,1], [.09,.79],[.15,.68],[.23,.72],[.19,.50],[.31,.38],
  [.48,.55],[.47,.64],[.70,.77],[.65,.57],[.77,.62],[.67,.43],
  [.80,.48],[.69,.25],[.56,.12],[.72,.14],[.80,.26],[.83,.15],
  [1,.12],[.88,.02],[.93,-.09],[.75,-.12],[.81,-.23],[.61,-.27],
  [.53,-.42],[.28,-.43],[.08,-.50],[.04,-.90],[-.015,-.95],
  [-.05,-.52],[-.28,-.44],[-.49,-.48],[-.59,-.31],[-.72,-.32],
  [-.70,-.20],[-.89,-.14],[-.84,-.04],[-1,.05],[-.83,.14],
  [-.82,.25],[-.68,.15],[-.53,.08],[-.68,.27],[-.77,.48],
  [-.63,.42],[-.73,.64],[-.60,.56],[-.67,.77],[-.46,.66],
  [-.46,.56],[-.31,.37],[-.20,.51],[-.22,.69],[-.13,.65],[-.08,.82],
]
const palette = ['#bb3527','#db6332','#d99a36','#a84925','#c64a30','#e0b247','#932b24']
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x))
const unit=(x:number)=>((x%1)+1)%1
function random(seed:number){
  let s=(seed^0x72d819ab)>>>0
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
function leafGeometry() {
  const points=outline.map(([x,y])=>new THREE.Vector2(x,y))
  const faces=THREE.ShapeUtils.triangulateShape(points,[])
  const positions:number[]=[],uv:number[]=[],normals:number[]=[]
  // A gentle three-dimensional curl down the midrib and two bowed shoulders.
  // Analytic normals are continuous through subdivided ear-clipped triangles.
  function vertex(x:number,y:number) {
    const z=.09*x*x+.09*Math.sin(y*2.5)+.065*x*y
    const normal=new THREE.Vector3(-(.18*x+.065*y),-(.225*Math.cos(y*2.5)+.065*x),1).normalize()
    positions.push(x,y,z);uv.push((x+1)/2,(y+1)/2);normals.push(normal.x,normal.y,normal.z)
  }
  const div=3
  for(const [ia,ib,ic] of faces){
    const a=points[ia],b=points[ib],c=points[ic]
    function p(i:number,j:number){
      const u=i/div,v=j/div
      return [a.x+(b.x-a.x)*u+(c.x-a.x)*v,a.y+(b.y-a.y)*u+(c.y-a.y)*v] as const
    }
    function tri(i:number,j:number,ii:number,jj:number,iii:number,jjj:number){
      const [x1,y1]=p(i,j),[x2,y2]=p(ii,jj),[x3,y3]=p(iii,jjj)
      vertex(x1,y1)
      if((x2-x1)*(y3-y1)-(y2-y1)*(x3-x1)>0){vertex(x2,y2);vertex(x3,y3)}
      else {vertex(x3,y3);vertex(x2,y2)}
    }
    for(let i=0;i<div;i++) for(let j=0;j<div-i;j++){
      tri(i,j,i+1,j,i,j+1)
      if(i+j<div-1)tri(i+1,j,i+1,j+1,i,j+1)
    }
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  g.computeBoundingSphere()
  return g
}
type Vein=[number,number,number,number,number]
function distanceToSegment(x:number,y:number,v:Vein){
  const [x1,y1,x2,y2]=v,dx=x2-x1,dy=y2-y1
  const t=clamp(((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy),0,1)
  return Math.hypot(x-x1-t*dx,y-y1-t*dy)
}
function leafTexture(seed:number,mobile:boolean){
  const size=mobile?96:128, data=new Uint8Array(size*size*4),rand=random(seed)
  const veins:Vein[]=[[0,-.91,0,-.38,.017]]
  const tips:[[number,number],number][]=[[[0,.94],.019],[[.67,.69],.018],[[.93,.115],.017],[[-.65,.70],.018],[[-.92,.055],.017]]
  const bx=.012,by=-.43
  for(const [[tx,ty],weight] of tips) {
    veins.push([bx,by,tx,ty,weight])
    // Branches split off the radiating primary veins into the five lobes.
    for(const t of [.34,.56,.73]){
      const x=bx+(tx-bx)*t,y=by+(ty-by)*t
      const length=Math.hypot(tx-bx,ty-by)
      const nx=-(ty-by)/length,ny=(tx-bx)/length
      const breadth=(.19-.13*t)*(tx===0? .9:1)
      for(const side of [-1,1])veins.push([x,y,x+side*nx*breadth+(tx-x)*.14,y+side*ny*breadth+(ty-y)*.14,.0055])
    }
  }
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    const x=2*(col+.5)/size-1,y=2*(row+.5)/size-1
    let ridge=0
    for(const v of veins) {
      const d=distanceToSegment(x,y,v)
      ridge=Math.max(ridge,Math.exp(-Math.pow(d/v[4],2)))
    }
    const speck=rand()-.5, mottling=Math.sin(x*18+y*13)*Math.sin(y*20-x*4)*.035
    const v=clamp(.87-ridge*.29+mottling+speck*.048,0,1)
    const offset=(row*size+col)*4
    data[offset]=Math.round(v*255);data[offset+1]=Math.round(v*250);data[offset+2]=Math.round(v*240);data[offset+3]=255
  }
  const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat)
  texture.colorSpace=THREE.SRGBColorSpace
  texture.magFilter=THREE.LinearFilter
  texture.minFilter=THREE.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

type Flier={phase:number;speed:number;lane:number;radius:number;drift:number;spin:number;depth:number;tilt:number;offset:number}
const mapleLeaves = {
  kind:'effect',id:'maple-leaves',title:'Maple Leaves',
  create(ctx) {
    const group=new THREE.Group();group.name='maple-leaves'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const spanX=maxX-minX,spanY=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||spanX<.08||spanY<.08||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const rng=random(ctx.seed^(ctx.mode==='back'?0x92aa45:0))
    const count=ctx.mobile?11:18, geometry=leafGeometry()
    const material=new THREE.MeshStandardMaterial({color:0xffffff,map:leafTexture(ctx.seed,ctx.mobile),roughness:.83,metalness:0,side:THREE.DoubleSide})
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='curled-five-lobe-maple-leaves'
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.renderOrder=7
    group.add(mesh)
    const shell=geometry.boundingSphere!.radius+geometry.boundingSphere!.center.length()
    const broad=spanX>6,limit=Math.min(spanX*.19,spanY*.12,ctx.width*(broad?.037:.021))
    const fliers:Flier[]=[]
    for(let i=0;i<count;i++){
      const depth=.18+.82*rng()
      const radius=limit*(.55+.45*depth)*(.76+.24*rng())
      fliers.push({phase:unit((i+.3*rng())/count),speed:(.075+.036*depth+.018*rng())*(broad?1.18:1),lane:broad?(i+.1+.8*rng())/count:rng(),radius,drift:Math.min(spanX*.17,radius*(broad?3.05:2.2))*(.55+.45*rng()),spin:(rng()>.5?1:-1)*(.48+.60*rng()),depth,tilt:rng()*Math.PI*2,offset:rng()*Math.PI*2})
      mesh.setColorAt(i,new THREE.Color(palette[Math.floor(rng()*palette.length)]))
    }
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    const pose=new THREE.Object3D()
    function update(frame:{time:number;delta:number;motion:boolean}){
      const t=frame.motion&&Number.isFinite(frame.time)?frame.time:2.4
      for(let i=0;i<count;i++) {
        const f=fliers[i]
        const phase=unit(f.phase+t*f.speed)
        const margin=f.radius*shell*1.08
        const edgeIn=THREE.MathUtils.smoothstep(phase,0,.10)
        const edgeOut=1-THREE.MathUtils.smoothstep(phase,.87,1)
        const size=f.radius*Math.max(.001,edgeIn*edgeOut)
        const baseline=minX+margin+f.lane*(spanX-2*margin)
        const breeze=f.drift*(.76*Math.sin(t*(.70+.22*f.depth)+f.offset)+.24*Math.cos(t*1.35+f.tilt))
        pose.position.set(clamp(baseline+breeze,minX+margin,maxX-margin),maxY-margin-phase*(spanY-2*margin),.8+.2*f.depth)
        pose.rotation.set(.75*Math.sin(t*f.spin+f.tilt),.92*Math.sin(t*f.spin*.79+f.offset),f.offset+t*f.spin+.32*Math.sin(t*.9+f.tilt))
        pose.scale.setScalar(size)
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // Core owns all reachable geometry, material, texture and instance buffers.
    return {group,update}
  }
} satisfies EffectAsset
export default mapleLeaves
