import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import prism from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(options={})=>prism.create({mode:'front',width:10,height:6.25,seed:181,mobile:true,bounds:front,...options})
const frame=(time,motion=true)=>({time,delta:.016,motion})
const uniforms=a=>a.group.children[0].material.uniforms
const dispose=a=>a.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})

test('actual Three.js single draw, ordered spectral split, lower mobile ray count',()=>{
  const a=make(),b=make({mobile:false})
  try{
    assert.equal(prism.id,'rainbow-prism')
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
      assert.match(m.material.fragmentShader,/float fan=\(s-\.5\)\*\.84/)
      assert.match(m.material.fragmentShader,/min\(\.60,total\*edge\)/)
    }
    assert.equal(a.group.children[0].material.defines.MOBILE_PRISM,1)
    assert.equal(b.group.children[0].material.defines.MOBILE_PRISM,undefined)
  }finally{dispose(a);dispose(b)}
})
test('all vertices remain inside text/QR-safe reserved bounds through repeated animation',()=>{
  const portrait={minX:2.1,maxX:2.84,minY:-3.4,maxY:2.1}
  const layouts=[{bounds:front},{bounds:back,mode:'back'},{bounds:front,mobile:false},{bounds:back,mode:'back',mobile:false},{bounds:portrait,width:6.25,height:10}]
  for(const layout of layouts){
    const a=make(layout),m=a.group.children[0],v=m.geometry.getAttribute('position'),b=layout.bounds
    try{
      for(let i=0;i<360;i++){
        a.update(frame(i*.41-8));m.updateMatrix()
        for(let j=0;j<v.count;j++){
          const p=new THREE.Vector3().fromBufferAttribute(v,j).applyMatrix4(m.matrix)
          assert.ok(p.x>=b.minX-1e-6&&p.x<=b.maxX+1e-6)
          assert.ok(p.y>=b.minY-1e-6&&p.y<=b.maxY+1e-6)
        }
        assert.ok(Number.isFinite(uniforms(a).uPhase.value)&&uniforms(a).uPhase.value>=0&&uniforms(a).uPhase.value<Math.PI*2)
      }
    }finally{dispose(a)}
  }
})
test('seeded phase and front/back deterministic; slow 57s periodic motion',()=>{
  const a=make(),b=make(),c=make({seed:99}),d=make({mode:'back',bounds:back})
  try{
    for(const x of [a,b,c,d])x.update(frame(11.2))
    assert.equal(uniforms(a).uSeed.value,uniforms(b).uSeed.value)
    assert.notEqual(uniforms(a).uSeed.value,uniforms(c).uSeed.value)
    assert.notEqual(uniforms(a).uSeed.value,uniforms(d).uSeed.value)
    assert.equal(uniforms(a).uPhase.value,uniforms(b).uPhase.value)
    b.update(frame(11.2+57*3))
    assert.ok(Math.abs(uniforms(a).uPhase.value-uniforms(b).uPhase.value)<1e-10)
    a.update(frame(10));const phase=uniforms(a).uPhase.value
    a.update(frame(10+1/60))
    assert.ok(Math.abs(uniforms(a).uPhase.value-phase)<.002)
  }finally{for(const x of [a,b,c,d])dispose(x)}
})
test('reduced motion freezes and invalid bound/time fail safely',()=>{
  const a=make()
  try{
    a.update(frame(12));const f=uniforms(a).uPhase.value
    a.update(frame(19,false));assert.equal(uniforms(a).uPhase.value,f)
    a.update(frame(Infinity));assert.equal(uniforms(a).uPhase.value,f)
    a.update(frame(19));assert.notEqual(uniforms(a).uPhase.value,f)
    assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
    assert.equal(make({height:0}).group.children.length,0)
    assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  }finally{dispose(a)}
})
test('host can dispose both reachable resources without custom hook',()=>{
  const a=make(),m=a.group.children[0];let count=0
  for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>count++)
  dispose(a)
  assert.equal(count,2)
  assert.equal(a.dispose,undefined)
})
