import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import aurora from './index.ts'

const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const frame=(time,motion=true)=>({time,delta:.016,motion})
const make=(options={})=>aurora.create({mode:'front',width:10,height:6.25,seed:181,mobile:true,bounds:front,...options})
const uniforms=a=>a.group.children[0].material.uniforms
const dispose=a=>a.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})

test('aurora uses one safe programmable translucent draw on each device, reducing shader layers on mobile',()=>{
  const a=make(),b=make({mobile:false})
  try{
    assert.equal(aurora.id,'aurora')
    for(const i of [a,b]){
      assert.equal(i.group.children.length,1)
      const m=i.group.children[0]
      assert.ok(m.isMesh&&m.material.isShaderMaterial)
      assert.equal(m.geometry.getAttribute('position').count,4)
      assert.equal(m.geometry.index.count,6)
      assert.equal(m.material.transparent,true)
      assert.equal(m.material.depthWrite,false)
      assert.equal(m.material.depthTest,true)
      assert.equal(m.material.blending,THREE.NormalBlending)
      const u=uniforms(i)
      for(const name of ['uGreen','uTeal','uViolet'])assert.ok(u[name].value.isColor)
      assert.notEqual(u.uGreen.value.getHex(),u.uViolet.value.getHex())
    }
    assert.equal(a.group.children[0].material.defines.MOBILE_AURORA,1)
    assert.equal(b.group.children[0].material.defines.MOBILE_AURORA,undefined)
  }finally{dispose(a);dispose(b)}
})
test('reserved effect bounds contain all mesh vertices on 5 mobile, desktop and face layouts through repeated animation',()=>{
  const portrait={minX:2.10,maxX:2.84,minY:-3.4,maxY:2.1}
  const layouts=[{bounds:front},{bounds:back,mode:'back'},{bounds:front,mobile:false},{bounds:back,mode:'back',mobile:false},{bounds:portrait,width:6.25,height:10}]
  for(const layout of layouts){
    const a=make(layout),m=a.group.children[0],v=m.geometry.getAttribute('position'),b=layout.bounds
    try{
      for(let i=0;i<360;i++){
        a.update(frame(i*.41-8))
        m.updateMatrix()
        for(let j=0;j<v.count;j++){
          const p=new THREE.Vector3().fromBufferAttribute(v,j).applyMatrix4(m.matrix)
          assert.ok(p.x>=b.minX-1e-6&&p.x<=b.maxX+1e-6)
          assert.ok(p.y>=b.minY-1e-6&&p.y<=b.maxY+1e-6)
        }
        const p=uniforms(a).uPhase.value
        assert.ok(Number.isFinite(p)&&p>=0&&p<Math.PI*2)
      }
    }finally{dispose(a)}
  }
})
test('deterministic seeded variation, face-specific palette phase and smooth slow periodic animation',()=>{
  const a=make(),b=make(),c=make({seed:99}),d=make({mode:'back',bounds:back})
  try{
    for(const i of [a,b,c,d])i.update(frame(31.22))
    assert.equal(uniforms(a).uSeed.value,uniforms(b).uSeed.value)
    assert.notEqual(uniforms(a).uSeed.value,uniforms(c).uSeed.value)
    assert.notEqual(uniforms(a).uSeed.value,uniforms(d).uSeed.value)
    assert.equal(uniforms(a).uPhase.value,uniforms(b).uPhase.value)
    b.update(frame(31.22+92*3))
    assert.ok(Math.abs(uniforms(a).uPhase.value-uniforms(b).uPhase.value)<1e-10)
    a.update(frame(91.999));b.update(frame(.001))
    assert.ok(Math.abs(Math.sin(uniforms(a).uPhase.value)-Math.sin(uniforms(b).uPhase.value))<.001)
    // 1/60 sec increments remain far below a sudden visible glow change.
    a.update(frame(10));const phase=uniforms(a).uPhase.value
    a.update(frame(10+1/60))
    assert.ok(Math.abs(uniforms(a).uPhase.value-phase)<.002)
  }finally{for(const i of [a,b,c,d])dispose(i)}
})
test('disabled/reduced motion freezes phase and malformed times or bounds are rejected safely',()=>{
  const a=make(),read=()=>uniforms(a).uPhase.value
  try{
    a.update(frame(14))
    const frozen=read()
    a.update(frame(25,false));assert.equal(read(),frozen)
    a.update(frame(Infinity));assert.equal(read(),frozen)
    a.update(frame(25));assert.notEqual(read(),frozen)
    assert.equal(make({bounds:{minX:1,maxX:1,minY:0,maxY:1}}).group.children.length,0)
    assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
    assert.equal(make({height:0}).group.children.length,0)
  }finally{dispose(a)}
})
test('all GPU resources are reachable and host disposal releases geometry and material once',()=>{
  const a=make(),m=a.group.children[0]
  let count=0
  for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>count++)
  dispose(a)
  assert.equal(count,2)
  assert.equal(a.dispose,undefined)
})
