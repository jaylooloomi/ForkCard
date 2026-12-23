import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'

const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const tall={minX:1.14,maxX:2.12,minY:-3.5,maxY:2.77}
const make=(options={})=>asset.create({mode:'front',width:10,height:6.25,seed:981,mobile:true,bounds:front,...options})
const frame=(time,motion=true)=>({time,delta:1/60,motion})
const dispose=inst=>inst.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
const get=inst=>inst.group.children[0].material.uniforms

test('identity and mobile/desktop draw budgets are actual Three.js plane/shader',()=>{
  assert.equal(asset.kind,'effect')
  assert.equal(asset.id,'ocean-ripples')
  const mobile=make(),desktop=make({mobile:false})
  try {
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
      assert.ok(m.material.uniforms.uDeep.value.isColor)
      assert.match(m.material.fragmentShader,/wave\(p,vec2\(/)
      assert.match(m.material.fragmentShader,/min\(\.80,\.67\*network/)
      assert.match(m.material.fragmentShader,/clamp\(\.075\+\.24\*network\+\.20\*glint\+\.11\*fresnel,0\.0,\.48\)/)
    }
    assert.equal(mobile.group.children[0].material.defines.LIGHT_RIPPLES,1)
    assert.equal(desktop.group.children[0].material.defines.LIGHT_RIPPLES,undefined)
  } finally {dispose(mobile);dispose(desktop)}
})
test('all mesh corners stay inside text/QR-separated host bounds over 2,160 frame/layout samples',()=>{
  for(const [mode,bounds] of [['front',front],['back',back],['front',tall]])for(const mobile of [true,false]){
    const inst=make({mode,bounds,mobile})
    try {
      const mesh=inst.group.children[0],v=mesh.geometry.getAttribute('position')
      for(let k=0;k<360;k++){
        inst.update(frame(k*.31-3))
        mesh.updateMatrix()
        for(let n=0;n<v.count;n++){
          const p=new THREE.Vector3().fromBufferAttribute(v,n).applyMatrix4(mesh.matrix)
          assert.ok(p.x>bounds.minX&&p.x<bounds.maxX&&p.y>bounds.minY&&p.y<bounds.maxY)
        }
        const phase=get(inst).uPhase.value
        assert.ok(Number.isFinite(phase)&&phase>=0&&phase<=2*Math.PI)
        const aspect=get(inst).uAspect.value
        assert.ok(aspect.x>=1&&aspect.x<=3.5&&aspect.y>=1&&aspect.y<=3.5)
      }
    } finally{dispose(inst)}
  }
})
test('seed/face are deterministic and all integer-speed waves loop seamlessly',()=>{
  const a=make(),b=make(),c=make({seed:11}),d=make({mode:'back',bounds:back})
  try {
    for(const i of [a,b,c,d])i.update(frame(11.7))
    assert.equal(get(a).uSeed.value,get(b).uSeed.value)
    assert.notEqual(get(a).uSeed.value,get(c).uSeed.value)
    assert.notEqual(get(a).uSeed.value,get(d).uSeed.value)
    assert.equal(get(a).uPhase.value,get(b).uPhase.value)
    b.update(frame(11.7+13.8*3))
    assert.ok(Math.abs(get(a).uPhase.value-get(b).uPhase.value)<1e-10)
    a.update(frame(13.8-.0001));b.update(frame(.0001))
    for(let speed=1;speed<=4;speed++){
      assert.ok(Math.abs(Math.sin(get(a).uPhase.value*speed)-Math.sin(get(b).uPhase.value*speed))<.001)
    }
  } finally{for(const i of [a,b,c,d])dispose(i)}
})
test('reduced motion freezes, invalid time ignored, invalid bounds create nothing',()=>{
  const a=make()
  try {
    a.update(frame(4));const old=get(a).uPhase.value
    a.update(frame(8,false));assert.equal(get(a).uPhase.value,old)
    a.update(frame(Infinity));assert.equal(get(a).uPhase.value,old)
    a.update(frame(8));assert.notEqual(get(a).uPhase.value,old)
    for(const bounds of [{minX:0,maxX:0,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}]){
      assert.equal(make({bounds}).group.children.length,0)
    }
  } finally{dispose(a)}
})
test('host can dispose every resource exactly once; no texture leaks or redundant custom dispose',()=>{
  const a=make(),m=a.group.children[0]
  let disposed=0
  for(const resource of [m.material,m.geometry])resource.addEventListener('dispose',()=>disposed++)
  dispose(a)
  assert.equal(disposed,2)
  assert.equal(a.dispose,undefined)
  assert.ok(Object.values(m.material.uniforms).every(u=>!u.value?.isTexture))
})
