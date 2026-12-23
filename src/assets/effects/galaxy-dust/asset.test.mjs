import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'

const layouts=[
 {minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},
 {minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75},
 {minX:-2.75,maxX:-.8,minY:-3.4,maxY:-2.05},
 {minX:-.5,maxX:.72,minY:-2.2,maxY:2.3},
 {minX:-1.7,maxX:1.5,minY:-2.1,maxY:-.8}
]
const make=(options={})=>asset.create({mode:'front',width:10,height:6.25,seed:199,mobile:true,bounds:layouts[0],...options})
const frame=(time,motion=true)=>({time,delta:.16,motion})
const dispose=inst=>inst.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
test('Galaxy Dust uses one real transparent Two-arm spiral shader draw with separate mobile budget',()=>{
  const a=make(),b=make({mobile:false})
  try{
    for(const i of [a,b]){
      assert.equal(i.group.children.length,1)
      const m=i.group.children[0]
      assert.ok(m.isMesh&&m.material.isShaderMaterial)
      assert.equal(m.geometry.attributes.position.count,4)
      assert.equal(m.geometry.index.count,6)
      assert.equal(m.material.transparent,true)
      assert.equal(m.material.depthWrite,false)
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.match(m.material.fragmentShader,/cos\(2\.\*a\)/)
      assert.match(m.material.fragmentShader,/log\(max\(r/)
      assert.match(m.material.fragmentShader,/min\(edge.*\.59\)/)
    }
    assert.equal(a.group.children[0].material.defines.LIGHT_GALAXY,1)
    assert.equal(b.group.children[0].material.defines.LIGHT_GALAXY,undefined)
  }finally{dispose(a);dispose(b)}
})
test('host bounds contain every real plane vertex for all 5 layouts and each device across 180 sampled frames',()=>{
  for(const bounds of layouts)for(const mobile of [true,false]){
    const inst=make({bounds,mobile,mode:bounds===layouts[1]?'back':'front'})
    try{
      const m=inst.group.children[0], v=m.geometry.attributes.position
      for(let k=0;k<180;k++){
        inst.update(frame(k*1.04-10))
        m.updateMatrix()
        for(let n=0;n<v.count;n++){
          const p=new THREE.Vector3().fromBufferAttribute(v,n).applyMatrix4(m.matrix)
          assert.ok(p.x>=bounds.minX-1e-6&&p.x<=bounds.maxX+1e-6)
          assert.ok(p.y>=bounds.minY-1e-6&&p.y<=bounds.maxY+1e-6)
        }
      }
    }finally{dispose(inst)}
  }
})
test('seed/face-specific dust and stars, periodic smooth precession, and reduced motion are deterministic',()=>{
  const a=make(),b=make(),c=make({seed:11}),d=make({mode:'back'})
  try{
    const uniform=i=>i.group.children[0].material.uniforms
    for(const i of [a,b,c,d])i.update(frame(24.75))
    assert.equal(uniform(a).uSeed.value,uniform(b).uSeed.value)
    assert.notEqual(uniform(a).uSeed.value,uniform(c).uSeed.value)
    assert.notEqual(uniform(a).uSeed.value,uniform(d).uSeed.value)
    assert.equal(uniform(a).uPhase.value,uniform(b).uPhase.value)
    b.update(frame(24.75+126*4))
    assert.ok(Math.abs(uniform(a).uPhase.value-uniform(b).uPhase.value)<1e-10)
    a.update(frame(125.999));b.update(frame(.001))
    assert.ok(Math.abs(Math.sin(uniform(a).uPhase.value)-Math.sin(uniform(b).uPhase.value))<.001)
    const frozen=uniform(a).uPhase.value
    a.update(frame(33,false));assert.equal(uniform(a).uPhase.value,frozen)
    a.update(frame(Infinity));assert.equal(uniform(a).uPhase.value,frozen)
  }finally{for(const i of [a,b,c,d])dispose(i)}
})
test('invalid/degenerate bounds create no assets, and normal assets dispose exactly once by the host',()=>{
  assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
  assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  const a=make(),m=a.group.children[0];let count=0
  for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>count++)
  dispose(a);assert.equal(count,2);assert.equal(a.dispose,undefined)
})
