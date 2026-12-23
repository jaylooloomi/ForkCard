import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=overrides=>asset.create({mode:'front',width:10,height:6.25,seed:2661,mobile:true,bounds:front,...overrides})
const frame=(time,motion=true)=>({time,delta:.13,motion})
const free=instance=>instance.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
test('floating motes are a single procedural instanced draw within device budget',()=>{
  const mobile=make({}),desktop=make({mobile:false})
  try{
    for(const [instance,count] of [[mobile,40],[desktop,64]]){
      assert.equal(instance.group.children.length,1)
      const mesh=instance.group.children[0]
      assert.ok(mesh.isInstancedMesh)
      assert.equal(mesh.count,count)
      assert.equal(mesh.geometry.index.count,6)
      assert.equal(mesh.geometry.getAttribute('position').count,4)
      assert.ok(mesh.material.isShaderMaterial&&mesh.material.transparent)
      assert.equal(mesh.material.depthWrite,false)
      assert.equal(mesh.material.depthTest,true)
      for(const attr of ['aVisibility','aDepth','aCoolness']){
        const a=mesh.geometry.getAttribute(attr)
        assert.equal(a.count,count)
        assert.ok(a.array.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
      }
    }
  } finally {free(mobile);free(desktop)}
})
test('entire quad and every alpha stay within safe region even when cycling',()=>{
  const cases=[{mode:'front',mobile:true,bounds:front},{mode:'back',mobile:false,bounds:back},
    {mode:'back',mobile:true,bounds:{minX:-4.5,maxX:-2.5,minY:-6.2,maxY:3.1}},
    {mode:'front',mobile:false,bounds:{minX:0,maxX:.071,minY:0,maxY:.088}}]
  const matrix=new THREE.Matrix4(),point=new THREE.Vector3()
  for(const spec of cases){const instance=make(spec),mesh=instance.group.children[0],b=spec.bounds
    try{for(let i=0;i<360;i++){
      instance.update(frame(-32+i*.59))
      for(let j=0;j<mesh.count;j++){
        mesh.getMatrixAt(j,matrix)
        for(const x of [-1,1])for(const y of [-1,1]){
          point.set(x,y,0).applyMatrix4(matrix)
          assert.ok(point.x>=b.minX-1e-5&&point.x<=b.maxX+1e-5)
          assert.ok(point.y>=b.minY-1e-5&&point.y<=b.maxY+1e-5)
          assert.ok(point.z>=.69&&point.z<=.91)
        }
      }
      const a=mesh.geometry.getAttribute('aVisibility').array
      assert.ok(a.every(x=>Number.isFinite(x)&&x>=0&&x<=.8))
    }}finally{free(instance)}
  }
})
test('same seed/face produces same poses while differing seeds and time drift; motion freezes',()=>{
  const a=make({}),b=make({}),c=make({seed:12}),d=make({mode:'back'})
  const read=x=>x.group.children[0].instanceMatrix.array
  try{
    for(const instance of [a,b,c,d])instance.update(frame(1.7))
    assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
    const first=Array.from(read(a));a.update(frame(6.4));assert.notDeepEqual(Array.from(read(a)),first)
    const pose=Array.from(read(a));const alpha=Array.from(a.group.children[0].geometry.getAttribute('aVisibility').array)
    a.update(frame(45,false));assert.deepEqual(Array.from(read(a)),pose)
    assert.deepEqual(Array.from(a.group.children[0].geometry.getAttribute('aVisibility').array),alpha)
    a.update(frame(47,true));assert.notDeepEqual(Array.from(read(a)),pose)
    a.update(frame(NaN));assert.ok(read(a).every(Number.isFinite))
  }finally{for(const i of [a,b,c,d])free(i)}
})
test('invalid safe bounds are inert; each reachable resource can be released once',()=>{
  assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
  assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  assert.equal(make({width:NaN}).group.children.length,0)
  const a=make({}),m=a.group.children[0];let disposed=0
  for(const resource of [m,m.material,m.geometry])resource.addEventListener('dispose',()=>disposed++)
  free(a);assert.equal(disposed,3)
})
