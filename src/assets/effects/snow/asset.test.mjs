import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import snow from './index.ts'

const make = (overrides={}) => snow.create({mode:'front',width:10,height:14,seed:991,mobile:true,bounds:{minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},...overrides})
const frame=(time,motion=true)=>({time,delta:.1,motion})
const free=x=>x.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
test('soft snow is one instanced draw with bounded device budgets',()=>{
 const a=make(), b=make({mobile:false})
 try {
  assert.equal(a.group.children.length,1)
  assert.ok(a.group.children[0].isInstancedMesh)
  assert.equal(a.group.children[0].count,72)
  assert.equal(b.group.children[0].count,112)
  assert.equal(a.group.children[0].material.transparent,true)
  assert.equal(a.group.children[0].material.depthWrite,false)
  assert.equal(a.group.children[0].geometry.index.count,6)
 } finally {free(a);free(b)}
})
test('all four billboard corners stay in safe bounds across time/device/face',()=>{
 const scenarios=[
  {mobile:true,mode:'front',bounds:{minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}},
  {mobile:false,mode:'back',bounds:{minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}},
  {mobile:true,mode:'back',bounds:{minX:-4.5,maxX:-2.5,minY:-6.2,maxY:3.1}},
  {mobile:false,mode:'front',bounds:{minX:0,maxX:.105,minY:0,maxY:.23}}
 ]
 const matrix=new THREE.Matrix4(),point=new THREE.Vector3()
 for(const spec of scenarios){
  const a=make(spec),mesh=a.group.children[0],bounds=spec.bounds
  try {
   for(let i=0;i<360;i++){
    a.update(frame(i*.173-14))
    for(let j=0;j<mesh.count;j++){
     mesh.getMatrixAt(j,matrix)
     for(const x of [-1,1])for(const y of [-1,1]){
      point.set(x,y,0).applyMatrix4(matrix)
      assert.ok(point.x>=bounds.minX-1e-5 && point.x<=bounds.maxX+1e-5)
      assert.ok(point.y>=bounds.minY-1e-5 && point.y<=bounds.maxY+1e-5)
      assert.ok(point.z>=.64 && point.z<=.96)
     }
     const alpha=mesh.geometry.getAttribute('aVisibility').getX(j)
     assert.ok(Number.isFinite(alpha)&&alpha>=0&&alpha<=1)
    }
   }
  } finally {free(a)}
 }
})
test('seed determinism, different seeds, motion and graceful malformed/time handling',()=>{
 const a=make(),b=make(),c=make({seed:992})
 try {
  const get=x=>x.group.children[0]
  a.update(frame(2)); b.update(frame(2));c.update(frame(2))
  assert.deepEqual(get(a).instanceMatrix.array,get(b).instanceMatrix.array)
  assert.notDeepEqual(get(a).instanceMatrix.array,get(c).instanceMatrix.array)
  const moving=Array.from(get(a).instanceMatrix.array)
  a.update(frame(4));assert.notDeepEqual(moving,Array.from(get(a).instanceMatrix.array))
  a.update(frame(1,false)); const frozen=Array.from(get(a).instanceMatrix.array)
  a.update(frame(90,false)); assert.deepEqual(frozen,Array.from(get(a).instanceMatrix.array))
  a.update(frame(NaN));assert.ok(get(a).instanceMatrix.array.every(Number.isFinite))
  assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:2}}).group.children.length,0)
  assert.equal(make({bounds:{minX:0,maxX:2,minY:0,maxY:NaN}}).group.children.length,0)
  let disposed=0
  get(a).geometry.addEventListener('dispose',()=>disposed++)
  get(a).material.addEventListener('dispose',()=>disposed++)
  get(a).addEventListener('dispose',()=>disposed++)
  free(a);assert.equal(disposed,3)
 } finally {free(b);free(c)}
})
