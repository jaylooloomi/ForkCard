import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const bounds={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const tall={minX:1.14,maxX:2.12,minY:-3.5,maxY:2.77}
const wide={minX:.5,maxX:4.1,minY:-2.3,maxY:-.9}
const make=(options={})=>asset.create({mode:'front',width:10,height:6.25,seed:981,mobile:true,bounds,...options})
const frame=(time,motion=true)=>({time,delta:1/60,motion})
const dispose=inst=>inst.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
const get=inst=>inst.group.children[0].material.uniforms

test('real Three.js single draw translucent vertical sheet, base mist and budgeted spray',()=>{
  const mobile=make(),desktop=make({mobile:false})
  try {
    assert.equal(asset.kind,'effect')
    assert.equal(asset.id,'waterfall-mist')
    for(const inst of [mobile,desktop]){
      assert.equal(inst.group.children.length,1)
      const m=inst.group.children[0]
      assert.ok(m.isMesh&&m.material.isShaderMaterial)
      assert.equal(m.geometry.getAttribute('position').count,4)
      assert.equal(m.geometry.index.count,6)
      assert.equal(m.material.transparent,true)
      assert.equal(m.material.depthWrite,false)
      assert.equal(m.material.depthTest,true)
      assert.equal(m.material.blending,THREE.NormalBlending)
      const frag=m.material.fragmentShader
      assert.match(frag,/float advect=y\*30\.0\+phase\*4\.0/)
      assert.match(frag,/float vapor=/)
      assert.match(frag,/float life=fract/)
      assert.match(frag,/clamp\(current\*\(\.24\+\.35\*flash\)\+vapor\*\.26\+glints\*\.32,0\.0,\.64\)/)
      assert.match(frag,/const int NUM=5;/)
      assert.match(frag,/const int NUM=9;/)
    }
    assert.equal(mobile.group.children[0].material.defines.WATERFALL_LIGHT,1)
    assert.equal(desktop.group.children[0].material.defines.WATERFALL_LIGHT,undefined)
  }finally{dispose(mobile);dispose(desktop)}
})
test('mesh remains wholly inset in all four host bounds through 1,920 frame/layout samples',()=>{
  for(const [mode,b] of [['front',bounds],['back',back],['front',tall],['back',wide]])for(const mobile of [true,false]){
    const inst=make({mode,bounds:b,mobile})
    try {
      const mesh=inst.group.children[0],v=mesh.geometry.getAttribute('position')
      for(let k=0;k<240;k++){
        inst.update(frame(k*.31-3))
        mesh.updateMatrix()
        for(let n=0;n<v.count;n++){
          const p=new THREE.Vector3().fromBufferAttribute(v,n).applyMatrix4(mesh.matrix)
          assert.ok(p.x>b.minX&&p.x<b.maxX&&p.y>b.minY&&p.y<b.maxY)
        }
        const phase=get(inst).uPhase.value
        const scale=get(inst).uWidthFactor.value
        assert.ok(Number.isFinite(phase)&&phase>=0&&phase<=2*Math.PI)
        assert.ok(scale>=.28&&scale<=1.15)
      }
    } finally{dispose(inst)}
  }
})
test('seed, face and periodic animation deterministic; waterfall motion runs continuously down',()=>{
  const a=make(),b=make(),c=make({seed:11}),d=make({mode:'back',bounds:back})
  try{
    for(const i of [a,b,c,d])i.update(frame(11.7))
    assert.equal(get(a).uSeed.value,get(b).uSeed.value)
    assert.notEqual(get(a).uSeed.value,get(c).uSeed.value)
    assert.notEqual(get(a).uSeed.value,get(d).uSeed.value)
    assert.equal(get(a).uPhase.value,get(b).uPhase.value)
    b.update(frame(11.7+9.6*3))
    assert.ok(Math.abs(get(a).uPhase.value-get(b).uPhase.value)<1e-10)
    // A constant-phase streak moves toward smaller vertical position
    // as time advances (UV y increases upward).
    a.update(frame(2));b.update(frame(2.1))
    const ya=(13.4-4*get(a).uPhase.value)/30
    const yb=(13.4-4*get(b).uPhase.value)/30
    assert.ok(yb<ya)
    a.update(frame(9.6-.0001));b.update(frame(.0001))
    for(let n=1;n<=5;n++)assert.ok(Math.abs(Math.sin(n*get(a).uPhase.value)-Math.sin(n*get(b).uPhase.value))<.001)
  }finally{for(const i of [a,b,c,d])dispose(i)}
})
test('reduced motion freezes, invalid time ignored, invalid bounds no geometry',()=>{
  const a=make()
  try{
    a.update(frame(4));const old=get(a).uPhase.value
    a.update(frame(8,false));assert.equal(get(a).uPhase.value,old)
    a.update(frame(Infinity));assert.equal(get(a).uPhase.value,old)
    a.update(frame(8));assert.notEqual(get(a).uPhase.value,old)
    for(const bounds of [{minX:0,maxX:0,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}]){
      assert.equal(make({bounds}).group.children.length,0)
    }
  }finally{dispose(a)}
})
test('host owns every resource; one geometry and one material, no textures or redundant disposal',()=>{
  const a=make(),m=a.group.children[0]
  let disposed=0
  for(const r of [m.material,m.geometry])r.addEventListener('dispose',()=>disposed++)
  dispose(a)
  assert.equal(disposed,2)
  assert.equal(a.dispose,undefined)
  assert.ok(Object.values(m.material.uniforms).every(u=>!u.value?.isTexture))
})
