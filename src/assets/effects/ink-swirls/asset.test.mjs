import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'

const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const narrow={minX:2.81,maxX:3.06,minY:-2,maxY:1.83}
const create=(over={})=>asset.create({mode:'front',width:10,height:6.25,seed:621,mobile:true,bounds:front,...over})
const only=a=>a.group.children[0]
const uniforms=a=>only(a).material.uniforms
const frame=(time,motion=true)=>({time,delta:.016,motion})
const release=a=>a.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})

test('ink uses one normal-blended procedural draw and ink-specific rolling tendrils',()=>{
  const m=create(),d=create({mobile:false})
  try {
    for(const a of [m,d]){
      const o=only(a),s=o.material.fragmentShader
      assert.equal(a.group.children.length,1)
      assert.ok(o instanceof THREE.Mesh&&o.material instanceof THREE.ShaderMaterial)
      assert.equal(o.geometry.attributes.position.count,4)
      assert.equal(o.geometry.index.count,6)
      assert.equal(o.material.depthWrite,false)
      assert.equal(o.material.depthTest,true)
      assert.equal(o.material.blending,THREE.NormalBlending)
      assert.equal(o.material.transparent,true)
      assert.ok(s.includes('handedness*(4.9-1.25*r)*log(r+.18)'))
      assert.ok(s.includes('vec2(.52,.72), .45,-1.'))
      assert.ok(s.includes('min(.32,'))
      assert.ok(s.includes('exp(-fold*fold'))
      assert.equal(Object.values(o.material.uniforms).some(u=>u.value?.isTexture),false)
    }
    assert.equal(only(m).material.defines.INK_LITE,1)
    assert.equal(only(d).material.defines.INK_LITE,undefined)
    assert.ok(uniforms(m).uMetric.value.y>1)
    assert.equal(uniforms(m).uMetric.value.x,1)
  } finally {release(m);release(d)}
})

test('bounds and finite time throughout 1,800 sampled layout/frame combinations',()=>{
  for(const layout of [
    {mode:'front',mobile:true,bounds:front},
    {mode:'front',mobile:false,bounds:front},
    {mode:'back',mobile:true,bounds:back},
    {mode:'back',mobile:false,bounds:back},
    {mode:'front',mobile:true,bounds:narrow},
  ]){
    const a=create(layout),m=only(a),vertices=m.geometry.attributes.position
    try {
      for(let k=0;k<360;k++){
        a.update(frame(k*.83-42));m.updateMatrix()
        for(let j=0;j<vertices.count;j++){
          const p=new THREE.Vector3().fromBufferAttribute(vertices,j).applyMatrix4(m.matrix)
          assert.ok(p.x>=layout.bounds.minX-1e-6&&p.x<=layout.bounds.maxX+1e-6)
          assert.ok(p.y>=layout.bounds.minY-1e-6&&p.y<=layout.bounds.maxY+1e-6)
        }
        assert.ok(uniforms(a).uPhase.value>=0&&uniforms(a).uPhase.value<1)
      }
    } finally{release(a)}
  }
})

test('seed and side produce deterministic but distinct rolling fields; 76s loop phase wraps',()=>{
  const a=create(),b=create(),c=create({seed:39}),d=create({mode:'back'})
  try {
    for(const x of [a,b,c,d])x.update(frame(9.5))
    assert.equal(uniforms(a).uSeed.value,uniforms(b).uSeed.value)
    assert.notEqual(uniforms(a).uSeed.value,uniforms(c).uSeed.value)
    assert.notEqual(uniforms(a).uSeed.value,uniforms(d).uSeed.value)
    assert.equal(uniforms(a).uPhase.value,9.5/76)
    b.update(frame(9.5+76*11));assert.ok(Math.abs(uniforms(a).uPhase.value-uniforms(b).uPhase.value)<1e-10)
    a.update(frame(75.999));b.update(frame(.001))
    assert.ok(Math.abs(Math.sin(uniforms(a).uPhase.value*2*Math.PI)-Math.sin(uniforms(b).uPhase.value*2*Math.PI))<.001)
  }finally{[a,b,c,d].forEach(release)}
})

test('motion holds phase when disabled, invalid time is ignored, degenerate bounds stay empty',()=>{
  const a=create()
  try {
    a.update(frame(14));const saved=uniforms(a).uPhase.value
    a.update(frame(33,false));assert.equal(uniforms(a).uPhase.value,saved)
    a.update(frame(Infinity));assert.equal(uniforms(a).uPhase.value,saved)
    a.update(frame(33));assert.notEqual(uniforms(a).uPhase.value,saved)
    assert.equal(create({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
    assert.equal(create({bounds:{minX:0,maxX:1,minY:NaN,maxY:1}}).group.children.length,0)
  }finally{release(a)}
})

test('reachable material and geometry dispose through host ownership exactly once',()=>{
  const a=create(),m=only(a)
  let events=0
  for(const resource of [m.geometry,m.material])resource.addEventListener('dispose',()=>events++)
  release(a)
  assert.equal(events,2)
  assert.equal(a.dispose,undefined)
})
