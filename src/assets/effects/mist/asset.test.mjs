import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'

const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(options={})=>asset.create({mode:'front',width:10,height:6.25,seed:981,mobile:true,bounds:front,...options})
const frame=(time,motion=true)=>({time,delta:.16,motion})
const dispose=inst=>inst.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
test('mist is a single procedural translucent draw, with an inexpensive mobile shader define',()=>{
  const a=make(),b=make({mobile:false})
  try{
    for(const inst of [a,b]){
      assert.equal(inst.group.children.length,1)
      const m=inst.group.children[0]
      assert.ok(m.isMesh&&m.material.isShaderMaterial)
      assert.equal(m.geometry.getAttribute('position').count,4)
      assert.equal(m.geometry.index.count,6)
      assert.equal(m.material.transparent,true)
      assert.equal(m.material.depthWrite,false)
      assert.equal(m.material.depthTest,true)
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.equal(m.material.uniforms.uShade.value.isColor,true)
    }
    assert.equal(a.group.children[0].material.defines.LIGHT_MIST,1)
    assert.equal(b.group.children[0].material.defines.LIGHT_MIST,undefined)
  }finally{dispose(a);dispose(b)}
})
test('host-provided safe bounds contain all four corners, across 4 layout/device modes',()=>{
  for(const b of [front,back])for(const mobile of [true,false]){
    const a=make({mode:b===back?'back':'front',mobile,bounds:b})
    try{
      const m=a.group.children[0];const v=m.geometry.getAttribute('position')
      for(let k=0;k<360;k++){
        a.update(frame(k*.83-8))
        m.updateMatrix()
        for(let n=0;n<v.count;n++){
          const p=new THREE.Vector3().fromBufferAttribute(v,n).applyMatrix4(m.matrix)
          assert.ok(p.x>=b.minX-1e-6&&p.x<=b.maxX+1e-6)
          assert.ok(p.y>=b.minY-1e-6&&p.y<=b.maxY+1e-6)
        }
        const phase=m.material.uniforms.uPhase.value
        assert.ok(Number.isFinite(phase)&&phase>=0&&phase<=2*Math.PI)
      }
    }finally{dispose(a)}
  }
})
test('seeded phase is deterministic, face-specific and loops without a shader-time discontinuity',()=>{
  const a=make(),b=make(),c=make({seed:122}),d=make({mode:'back',bounds:back})
  const u=i=>i.group.children[0].material.uniforms
  try{
    for(const inst of [a,b,c,d])inst.update(frame(35.08))
    assert.equal(u(a).uSeed.value,u(b).uSeed.value)
    assert.notEqual(u(a).uSeed.value,u(c).uSeed.value)
    assert.notEqual(u(a).uSeed.value,u(d).uSeed.value)
    assert.equal(u(a).uPhase.value,u(b).uPhase.value)
    b.update(frame(35.08+148*5))
    assert.ok(Math.abs(u(a).uPhase.value-u(b).uPhase.value)<1e-10)
    a.update(frame(147.999));b.update(frame(.001))
    assert.ok(Math.abs(Math.sin(u(a).uPhase.value)-Math.sin(u(b).uPhase.value))<.0001)
  }finally{for(const inst of [a,b,c,d])dispose(inst)}
})
test('reduced motion freezes phase; non-finite times are ignored, invalid bounds create nothing',()=>{
  const a=make(),m=a.group.children[0],read=()=>m.material.uniforms.uPhase.value
  try{
    a.update(frame(12));const old=read()
    a.update(frame(27,false));assert.equal(read(),old)
    a.update(frame(Infinity));assert.equal(read(),old)
    a.update(frame(27));assert.notEqual(read(),old)
    assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
    assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  }finally{dispose(a)}
})
test('geometry and material have exactly one host disposal each',()=>{
  const a=make(),m=a.group.children[0];let count=0
  for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>count++)
  dispose(a)
  assert.equal(count,2)
  assert.equal(a.dispose,undefined)
})
