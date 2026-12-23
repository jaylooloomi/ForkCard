import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'

const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(overrides={})=>asset.create({mode:'front',width:10,height:6.25,seed:2039,mobile:true,bounds:front,...overrides})
const frame=(time,motion=true)=>({time,delta:.08,motion})
const release=i=>i.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
const mesh=i=>i.group.children[0]
test('single instanced draw: one quad per separated cloud cluster; mobile shader has fewer lobes',()=>{
  const a=make(),b=make({mobile:false})
  try{
    for(const [i,count] of [[a,3],[b,4]]){
      assert.equal(i.group.children.length,1)
      const m=mesh(i)
      assert.ok(m.isInstancedMesh&&m.material.isShaderMaterial&&m.material.transparent)
      assert.equal(m.count,count);assert.equal(m.material.depthWrite,false);assert.equal(m.material.depthTest,true)
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.equal(m.geometry.getAttribute('position').count,4);assert.equal(m.geometry.index.count,6)
      const attr=m.geometry.getAttribute('aCloud')
      assert.equal(attr.count,count)
      for(let n=0;n<count;n++){
        assert.ok(attr.getX(n)>=0&&attr.getX(n)<1)
        assert.ok(attr.getZ(n)>=.47&&attr.getZ(n)<=.76)
      }
    }
    assert.equal(mesh(a).material.defines.CLOUD_LITE,1)
    assert.equal(mesh(b).material.defines.CLOUD_LITE,undefined)
  }finally{release(a);release(b)}
})
test('every corner stays in the upper safe strip and rows remain separated in 1,440 frame/layout samples',()=>{
  const mx=new THREE.Matrix4(),v=new THREE.Vector3()
  for(const bounds of [front,back])for(const mobile of [true,false]){
    const a=make({bounds,mobile,mode:bounds===back?'back':'front'})
    try{
      const m=mesh(a)
      for(let k=0;k<360;k++){
        a.update(frame(-50+k*.71))
        let previous=-Infinity
        for(let j=0;j<m.count;j++){
          m.getMatrixAt(j,mx);let lo=Infinity,hi=-Infinity
          for(const x of [-.5,.5])for(const y of [-.5,.5]){
            v.set(x,y,0).applyMatrix4(mx)
            assert.ok(v.x>=bounds.minX-1e-6&&v.x<=bounds.maxX+1e-6)
            assert.ok(v.y>=bounds.minY+(bounds.maxY-bounds.minY)*.18-1e-6&&v.y<=bounds.maxY+1e-6)
            lo=Math.min(lo,v.y);hi=Math.max(hi,v.y)
          }
          assert.ok(lo>previous,'cloud lanes must have visual separation');previous=hi
        }
      }
    }finally{release(a)}
  }
})
test('drift and shape evolve slowly, phase and matrices repeat seamlessly and seeds/modes are deterministic',()=>{
  const a=make(),b=make(),c=make({seed:22}),d=make({mode:'back'})
  const pose=i=>Array.from(mesh(i).instanceMatrix.array)
  try{
    for(const i of [a,b,c,d])i.update(frame(12.2))
    assert.deepEqual(pose(a),pose(b));assert.notDeepEqual(pose(a),pose(c));assert.notDeepEqual(pose(a),pose(d))
    const prev=pose(a);a.update(frame(35.3));const next=pose(a)
    assert.notDeepEqual(prev,next)
    assert.ok(next.some((x,j)=>j%16===12&&Math.abs(x-prev[j])>.005),'horizontal drift')
    assert.ok(next.some((x,j)=>j%16===0&&Math.abs(x-prev[j])>.0001),'shape evolution')
    a.update(frame(12.2+116*6))
    assert.ok(pose(a).every((v,j)=>Math.abs(v-pose(b)[j])<1e-6))
    const phase=mesh(a).material.uniforms.uPhase.value
    assert.ok(Math.abs(phase-mesh(b).material.uniforms.uPhase.value)<1e-10)
  }finally{for(const i of [a,b,c,d])release(i)}
})
test('reduced motion and nonfinite clock freeze; malformed layout creates no resources',()=>{
  const a=make(),pose=()=>Array.from(mesh(a).instanceMatrix.array)
  try{
    a.update(frame(12));const before=pose(),phase=mesh(a).material.uniforms.uPhase.value
    a.update(frame(99,false));assert.deepEqual(pose(),before);assert.equal(mesh(a).material.uniforms.uPhase.value,phase)
    a.update(frame(NaN));assert.deepEqual(pose(),before)
    assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
    assert.equal(make({bounds:{minX:0,maxX:1,minY:NaN,maxY:1}}).group.children.length,0)
  }finally{release(a)}
})
test('host disposes reachable geometry, material and instances exactly once',()=>{
  const a=make(),m=mesh(a);let n=0
  for(const r of [m,m.geometry,m.material])r.addEventListener('dispose',()=>n++)
  release(a);assert.equal(n,3);assert.equal(a.dispose,undefined)
})
