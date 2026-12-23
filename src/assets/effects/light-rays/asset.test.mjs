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
const make=(o={})=>asset.create({mode:'front',width:10,height:6.25,seed:199,mobile:true,bounds:layouts[0],...o})
const f=(time,motion=true)=>({time,delta:.16,motion})
const dispose=i=>i.group.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
test('light rays are one true shader draw, convergent feathered shafts, mobile budget and modest opacity',()=>{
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
      assert.match(m.material.fragmentShader,/source=vec2\(-\.23/)
      assert.match(m.material.fragmentShader,/angular=d\.x\/travel/)
      assert.match(m.material.fragmentShader,/float beam\(/)
      assert.match(m.material.fragmentShader,/exp\(-travel\*\.81\)/)
      assert.match(m.material.fragmentShader,/float alpha=min\(.*\.35\)/)
    }
    assert.equal(a.group.children[0].material.defines.MOBILE_RAYS,1)
    assert.equal(b.group.children[0].material.defines.MOBILE_RAYS,undefined)
  }finally{dispose(a);dispose(b)}
})
test('every visible plane vertex remains in the exact safe rectangle, 5 layouts × 2 budgets × 180 frames',()=>{
  for(const bounds of layouts)for(const mobile of [true,false]){
    const a=make({bounds,mobile,mode:bounds===layouts[1]?'back':'front'})
    try{
      const m=a.group.children[0],v=m.geometry.attributes.position
      for(let k=0;k<180;k++){
        a.update(f(k*1.07-19))
        m.updateMatrix()
        for(let n=0;n<v.count;n++){
          const p=new THREE.Vector3().fromBufferAttribute(v,n).applyMatrix4(m.matrix)
          assert.ok(p.x>=bounds.minX-1e-6&&p.x<=bounds.maxX+1e-6)
          assert.ok(p.y>=bounds.minY-1e-6&&p.y<=bounds.maxY+1e-6)
        }
      }
    }finally{dispose(a)}
  }
})
test('seed and face variation are deterministic and phase is slow, seamless and frozen for reduced motion',()=>{
  const a=make(),b=make(),c=make({seed:12}),d=make({mode:'back'})
  try{
    const u=i=>i.group.children[0].material.uniforms
    for(const i of [a,b,c,d])i.update(f(24.75))
    assert.equal(u(a).uSeed.value,u(b).uSeed.value)
    assert.notEqual(u(a).uSeed.value,u(c).uSeed.value)
    assert.notEqual(u(a).uSeed.value,u(d).uSeed.value)
    assert.equal(u(a).uPhase.value,u(b).uPhase.value)
    b.update(f(24.75+112*4))
    assert.ok(Math.abs(u(a).uPhase.value-u(b).uPhase.value)<1e-10)
    a.update(f(111.999));b.update(f(.001))
    assert.ok(Math.abs(Math.sin(u(a).uPhase.value)-Math.sin(u(b).uPhase.value))<.001)
    a.update(f(51));const phase=u(a).uPhase.value
    a.update(f(51.016));assert.ok(u(a).uPhase.value-phase<.001)
    const freeze=u(a).uPhase.value
    a.update(f(75,false));assert.equal(u(a).uPhase.value,freeze)
    a.update(f(Infinity));assert.equal(u(a).uPhase.value,freeze)
  }finally{for(const i of [a,b,c,d])dispose(i)}
})
test('invalid geometry is empty and normal instances have exactly-once group-owned cleanup',()=>{
  for(const bounds of [{minX:0,maxX:0,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1},{minX:1,maxX:0,minY:0,maxY:1}]){
    assert.equal(make({bounds}).group.children.length,0)
  }
  const a=make(),m=a.group.children[0];let count=0
  for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>count++)
  dispose(a);assert.equal(count,2);assert.equal(a.dispose,undefined)
})
