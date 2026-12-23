import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import autumn from './index.ts'

const make=(over={})=>autumn.create({mode:'front',width:10,height:6.25,seed:251,mobile:true,bounds:{minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},...over})
const frame=(time,motion=true)=>({time,delta:.016,motion})
const meshes=a=>a.group.children
function release(a){a.group.traverse(o=>{if(o.isInstancedMesh){o.dispose();o.geometry.dispose();o.material.map.dispose();o.material.dispose()}})}
test('two genuinely different curled species, vein maps and mobile geometry budget',()=>{
 const a=make(),b=make({mobile:false})
 try{
  assert.equal(meshes(a).length,2)
  assert.notDeepEqual(meshes(a)[0].geometry.attributes.position.array,meshes(a)[1].geometry.attributes.position.array)
  assert.notDeepEqual(meshes(a)[0].material.map.image.data,meshes(a)[1].material.map.image.data)
  let mobileTriangles=0,desktopTriangles=0
  for(const [x,expected] of [[a,6],[b,9]]) for(const m of meshes(x)){
   assert.ok(m.isInstancedMesh);assert.equal(m.count,expected);assert.ok(m.material.isMeshStandardMaterial)
   const p=m.geometry.attributes.position,z=Array.from({length:p.count},(_,j)=>p.getZ(j))
   assert.ok(Math.max(...z)-Math.min(...z)>.10)
   const map=m.material.map.image;assert.equal(map.width,x===a?96:144)
   let lo=255,hi=0;for(let i=0;i<map.data.length;i+=4){lo=Math.min(lo,map.data[i]);hi=Math.max(hi,map.data[i])}
   assert.ok(hi-lo>65,'visible organic vein contrast')
   const tris=m.geometry.index.count/3*m.count
   if(x===a)mobileTriangles+=tris;else desktopTriangles+=tris
  }
  assert.ok(mobileTriangles<=6000);assert.ok(desktopTriangles<=18000)
 }finally{release(a);release(b)}
})
test('every transformed blade and stem vertex stays inside reserved bounds',()=>{
 const boxes=[
 {minX:3.43,maxX:4.8,minY:-1.65,maxY:1.65},
 {minX:-4.8,maxX:-3.3,minY:-2.6,maxY:2.6},
 {minX:.38,maxX:.53,minY:-.65,maxY:.31},
 {minX:-4.5,maxX:-2.5,minY:-6.2,maxY:3.1},
 {minX:.10,maxX:.192,minY:0,maxY:.104}
 ]
 const mtx=new THREE.Matrix4(),v=new THREE.Vector3()
 for(const [i,bounds] of boxes.entries()){
  const a=make({bounds,seed:471+i,mobile:i%2===0,mode:i%2?'back':'front'})
  try{
   for(let n=0;n<240;n++){
    a.update(frame(n*.233-8))
    for(const m of meshes(a)){
     const p=m.geometry.attributes.position
     for(let j=0;j<m.count;j++){
      m.getMatrixAt(j,mtx)
      for(let k=0;k<p.count;k++){
       v.fromBufferAttribute(p,k).applyMatrix4(mtx)
       assert.ok(v.x>=bounds.minX-1e-5&&v.x<=bounds.maxX+1e-5)
       assert.ok(v.y>=bounds.minY-1e-5&&v.y<=bounds.maxY+1e-5)
       assert.ok(Number.isFinite(v.z))
      }
     }
    }
   }
  }finally{release(a)}
 }
})
test('deterministic independent drift & motion freeze, invalid time and bounds',()=>{
 const a=make(),b=make(),c=make({seed:252})
 const read=x=>meshes(x).map(m=>Array.from(m.instanceMatrix.array))
 try{
  a.update(frame(3));b.update(frame(3));c.update(frame(3))
  assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c))
  const prev=read(a);a.update(frame(8));assert.notDeepEqual(prev,read(a))
  const stopped=read(a);a.update(frame(12,false));assert.deepEqual(stopped,read(a))
  a.update(frame(NaN));assert.deepEqual(stopped,read(a))
  assert.equal(make({bounds:{minX:1,maxX:1,minY:0,maxY:1}}).group.children.length,0)
 }finally{release(a);release(b);release(c)}
})
test('each reachable geometry, material, map and instanced buffer disposes',()=>{
 const a=make();let disposed=0
 for(const m of meshes(a))for(const t of [m,m.geometry,m.material,m.material.map])t.addEventListener('dispose',()=>disposed++)
 release(a);assert.equal(disposed,8)
})
