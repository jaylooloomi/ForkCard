import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const createBack=ctx=>theme.create({...ctx,mode:'back'})
const contexts=[
 {width:10,height:6.25,mobile:true,seed:481,mode:'front',bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}},
 {width:10,height:6.25,mobile:false,seed:481,mode:'front',bounds:{minX:.9,maxX:3.25,minY:-2.85,maxY:-.48}},
 {width:10,height:6.25,mobile:true,seed:481,mode:'back',bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:-.7}},
 {width:6.25,height:10,mobile:true,seed:481,mode:'front',bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-1.1}}
]
function get(i,n){const o=i.group.getObjectByName(n);assert.ok(o,n);return o}
function inspect(i){
 const gs=new Set(),ms=new Set();let draws=0,tris=0
 i.group.traverse(o=>{
   if(o.geometry)gs.add(o.geometry)
   if(o.material)for(const m of [].concat(o.material))ms.add(m)
   if(o.isMesh||o.isLine)draws++
   if(o.isMesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
 })
 return {gs,ms,draws,tris}
}
function dispose(i){const {gs,ms}=inspect(i);for(const g of gs)g.dispose();for(const m of ms)m.dispose();i.group.traverse(o=>{if(o.isInstancedMesh)o.dispose()});i.dispose?.()}
function position(i){return get(i,'transferred-workpiece').position}
test('three-dimensional transfer cell and animation remain inside each artwork-safe rectangle',()=>{
 for(const c of contexts){
   const i=createBack(c)
   try{
     for(const n of ['robot-pick-and-place','shoulder-joint','elbow-joint','wrist-joint','upper-servo-link','lower-servo-link','left-gripper-jaw','conveyor-rollers','moving-belt-treads','transferred-workpiece','cell-status-lights'])get(i,n)
     const {draws,tris}=inspect(i);assert.ok(draws<=55&&tris<12000,`draws ${draws} triangles ${tris}`)
     for(let k=0;k<360;k++){
       i.update({time:k/30,delta:1/30,motion:true});i.group.updateMatrixWorld(true)
       const b=new THREE.Box3().setFromObject(i.group,true)
       assert.ok(b.min.x>=c.bounds.minX-.001&&b.max.x<=c.bounds.maxX+.001,`x ${b.min.x}..${b.max.x}`)
       assert.ok(b.min.y>=c.bounds.minY-.001&&b.max.y<=c.bounds.maxY+.001,`y ${b.min.y}..${b.max.y}`)
     }
   }finally{dispose(i)}
 }
})
test('deterministic cycle picks and transfers the actual workpiece, and wrist stays upright',()=>{
 const c=contexts[0],i=createBack(c),same=createBack(c),diff=createBack({...c,seed:c.seed+12345})
 try{
  i.update({time:1.5,delta:.03,motion:true});same.update({time:1.5,delta:.03,motion:true});diff.update({time:1.5,delta:.03,motion:true})
  assert.deepEqual(position(i).toArray(),position(same).toArray())
  assert.notDeepEqual(position(i).toArray(),position(diff).toArray())
  let lo=Infinity,hi=-Infinity,carried=0
  for(let k=0;k<220;k++){
   i.update({time:k/30,delta:1/30,motion:true});i.group.updateMatrixWorld(true)
   const part=get(i,'transferred-workpiece'),p=part.position
   lo=Math.min(lo,p.x);hi=Math.max(hi,p.x)
   const w=get(i,'wrist-joint'),angle=get(i,'shoulder-joint').rotation.z+get(i,'elbow-joint').rotation.z+w.rotation.z
   assert.ok(Math.abs(angle)<1e-7)
   if(p.y>-.6999){
    const wp=w.getWorldPosition(new THREE.Vector3()),pp=part.getWorldPosition(new THREE.Vector3()),s=i.group.children[0].scale.x
    assert.ok(Math.abs(wp.x-pp.x)<1e-6);assert.ok(Math.abs(wp.y-pp.y-.25*s)<1e-6);carried++
   }
  }
  assert.ok(lo<-2.7&&hi>2.7&&carried>15,`travel ${lo}..${hi}, carried=${carried}`)
  i.update({time:1,delta:0,motion:false});const p=position(i).toArray(),w=get(i,'shoulder-joint').rotation.z
  i.update({time:93,delta:0,motion:false});assert.deepEqual(position(i).toArray(),p);assert.equal(get(i,'shoulder-joint').rotation.z,w)
  i.update({time:NaN,delta:0,motion:true});assert.ok(position(i).toArray().every(Number.isFinite))
 }finally{dispose(i);dispose(same);dispose(diff)}
})
test('all reachable resources can be disposed once by the host',()=>{
 const i=createBack(contexts[0]),{gs,ms,draws,tris}=inspect(i);let n=0
 for(const r of [...gs,...ms])r.addEventListener('dispose',()=>n++)
 dispose(i);assert.equal(n,gs.size+ms.size)
 console.log(`mobile estimated draw calls ${draws}; triangles ${tris}`)
})