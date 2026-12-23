// Original rear-scene characterization retained; front heroes are tested in front-heroes-b.test.ts.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import theme from './index.ts'

const contexts = [
  {mode:'back', mobile:true, seed:31,width:6,height:10,bounds:{minX:-2.7,maxX:2.7,minY:-4.3,maxY:-.4}},
  {mode:'back', mobile:true, seed:32,width:6,height:10,bounds:{minX:-2.7,maxX:1.1,minY:-4.3,maxY:-.4}},
  {mode:'back', mobile:false,seed:31,width:10,height:6.25,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}},
  {mode:'back', mobile:false,seed:32,width:10,height:6.25,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.55}},
]
function count(group) {
  let calls=0,triangles=0
  group.traverse(o=>{
    if(o.isMesh){
      calls+=Array.isArray(o.material)?o.material.length:1
      triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3 * (o.isInstancedMesh?o.count:1)
    }
  })
  return {calls,triangles}
}
function snapshot(group){
  group.updateMatrixWorld(true)
  const m=[]; group.traverse(o=>m.push(o.matrixWorld.elements.join(','))); return m.join(';')
}
function cleanup(group) {
  const geometries=new Set(), materials=new Set(), textures=new Set()
  group.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry)
    for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
      materials.add(m); for(const v of Object.values(m))if(v?.isTexture)textures.add(v)
    }
  })
  const seen=new Set()
  for(const r of [...geometries,...materials,...textures]){
    r.addEventListener('dispose',()=>seen.add(r));r.dispose()
  }
  assert.equal(seen.size,geometries.size+materials.size+textures.size)
  return textures.size
}
for(const ctx of contexts)test('accounting bounds and GPU work '+ctx.mode+' '+ctx.mobile,()=>{
  const inst=theme.create(ctx), budget=count(inst.group)
  assert.ok(budget.calls<=75,JSON.stringify(budget))
  if(ctx.mobile)assert.ok(budget.triangles<=25000,JSON.stringify(budget))
  assert.ok(inst.group.getObjectByName('Double-entry ledger'))
  assert.ok(inst.group.getObjectByName('reconcile key'))
  assert.ok(inst.group.getObjectByName('Working mechanical pencil'))
  for(let i=0;i<120;i++){
    inst.update({time:i/16,delta:1/16,motion:true})
    inst.group.updateMatrixWorld(true)
    const box=new THREE.Box3().setFromObject(inst.group)
    const {bounds:b}=ctx
    assert.ok(box.min.x>=b.minX-1e-6&&box.max.x<=b.maxX+1e-6,JSON.stringify(box))
    assert.ok(box.min.y>=b.minY-1e-6&&box.max.y<=b.maxY+1e-6,JSON.stringify(box))
  }
  inst.update({time:0,delta:0,motion:false})
  const still=snapshot(inst.group)
  inst.update({time:500,delta:1,motion:false})
  assert.equal(snapshot(inst.group),still)
  inst.update({time:1.4,delta:.1,motion:true})
  assert.notEqual(snapshot(inst.group),still)
  inst.update({time:Infinity,delta:.01,motion:true})
  assert.equal(snapshot(inst.group),still)
  assert.equal(cleanup(inst.group),2)
  console.log(ctx.mode,ctx.mobile,budget)
})
test('accounting deterministic texture & frame, no accidental external image',()=>{
  const a=theme.create(contexts[0]),b=theme.create(contexts[0])
  a.update({time:2.7,delta:.2,motion:true});b.update({time:2.7,delta:.9,motion:true})
  assert.equal(snapshot(a.group),snapshot(b.group))
  const data=inst=>inst.group.getObjectByName('walnut top grain').material.bumpMap.image.data
  assert.deepEqual(data(a),data(b))
  assert.ok(data(a).length>0)
  cleanup(a.group);cleanup(b.group)
})
test('accounting invalid or zero safe bounds produce no meshes',()=>{
  for(const bounds of [
    {minX:0,maxX:0,minY:-2,maxY:1},
    {minX:0,maxX:NaN,minY:-2,maxY:1}
  ]){
    const inst=theme.create({...contexts[0],bounds})
    assert.equal(inst.group.visible,false)
    assert.equal(count(inst.group).calls,0)
    inst.update({time:1,delta:.1,motion:true})
  }
})
