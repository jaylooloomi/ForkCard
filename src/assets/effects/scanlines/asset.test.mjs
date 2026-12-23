import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const layouts=[
  {minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},
  {minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75},
  {minX:-2.75,maxX:-.8,minY:-3.4,maxY:-2.05},
  {minX:-.5,maxX:.72,minY:-2.2,maxY:2.3},
  {minX:-1.7,maxX:1.5,minY:-2.1,maxY:-.8},
]
const make=(over={})=>asset.create({mode:'front',width:10,height:6.25,seed:91,mobile:true,bounds:layouts[0],...over})
const tick=(time,motion=true)=>({time,delta:.08,motion})
const mesh=i=>i.group.children[0],u=i=>mesh(i).material.uniforms
function dispose(i){i.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
test('real Three.js single draw contains fine stationary horizontal scan lines and an antialiasing mobile budget',()=>{
  const a=make(),b=make({mobile:false})
  try{
    for(const i of [a,b]){
      assert.equal(i.group.children.length,1)
      assert.ok(mesh(i).isMesh&&mesh(i).material.isShaderMaterial)
      assert.equal(mesh(i).geometry.index.count,6)
      assert.equal(mesh(i).material.transparent,true)
      assert.equal(mesh(i).material.depthWrite,false)
      assert.equal(mesh(i).material.blending,THREE.NormalBlending)
      const s=mesh(i).material.fragmentShader
      assert.match(s,/vUv\.y\*uLines\+uOffset/)
      assert.match(s,/fwidth\(coord\)/)
      assert.match(s,/\.14\)/)
      assert.ok(u(i).uLines.value>=4)
    }
    assert.ok(u(a).uLines.value<u(b).uLines.value&&u(a).uLines.value<=32)
    assert.ok(u(b).uLines.value<=56)
  }finally{dispose(a);dispose(b)}
})
test('1,800 sampled frames keep every actual plane vertex inside the supplied safe region',()=>{
  for(const bounds of layouts)for(const mobile of [true,false]){
    const i=make({bounds,mobile,mode:bounds===layouts[1]?'back':'front'})
    try{
      const m=mesh(i),v=m.geometry.attributes.position
      for(let k=0;k<180;k++){
        i.update(tick(k*.41-7));m.updateMatrix()
        for(let n=0;n<v.count;n++){
          const p=new THREE.Vector3().fromBufferAttribute(v,n).applyMatrix4(m.matrix)
          assert.ok(p.x>=bounds.minX-1e-6&&p.x<=bounds.maxX+1e-6)
          assert.ok(p.y>=bounds.minY-1e-6&&p.y<=bounds.maxY+1e-6)
        }
      }
    }finally{dispose(i)}
  }
})
test('rows are static, slow sweep is bounded with no frame-sized jumps; seed and face determine phase',()=>{
  const a=make(),b=make(),c=make({seed:512}),d=make({mode:'back'})
  try{
    for(const i of [a,b,c,d])i.update(tick(22))
    assert.equal(u(a).uOffset.value,u(b).uOffset.value)
    assert.equal(u(a).uSweep.value,u(b).uSweep.value)
    assert.notEqual(u(a).uOffset.value,u(c).uOffset.value)
    assert.notEqual(u(a).uOffset.value,u(d).uOffset.value)
    a.update(tick(0))
    const offset=u(a).uOffset.value
    let previous=u(a).uSweep.value
    for(let k=1;k<=1800;k++){
      a.update(tick(k/60))
      const s=u(a).uSweep.value
      assert.ok(s>=.12-1e-8&&s<=.88+1e-8)
      assert.ok(Math.abs(s-previous)<.002)
      assert.equal(u(a).uOffset.value,offset)
      previous=s
    }
    const values=[u(a).uSweep.value,u(a).uColorPhase.value]
    a.update(tick(400,false))
    assert.deepEqual([u(a).uSweep.value,u(a).uColorPhase.value],values)
    a.update(tick(Infinity))
    assert.deepEqual([u(a).uSweep.value,u(a).uColorPhase.value],values)
  }finally{for(const i of [a,b,c,d])dispose(i)}
})
test('empty/invalid reserved regions are harmless; host owns actual geometry and material exactly once',()=>{
  assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
  assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  const a=make(),m=mesh(a);let count=0
  for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>count++)
  dispose(a);assert.equal(count,2);assert.equal(a.dispose,undefined)
})
