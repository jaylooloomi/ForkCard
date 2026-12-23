import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'

const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const ultraNarrow={minX:2.81,maxX:3.06,minY:-2,maxY:1.83}
const make=(overrides={})=>asset.create({mode:'front',width:10,height:6.25,seed:780,mobile:true,bounds:front,...overrides})
const frame=(time,motion=true)=>({time,delta:.016,motion})
const mesh=inst=>inst.group.children[0]
const release=inst=>inst.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})

test('one inexpensive transparent soft smoke draw, no sprites or textures',()=>{
  const a=make(),b=make({mobile:false})
  try{
    for(const i of [a,b]){
      assert.equal(i.group.children.length,1)
      const m=mesh(i)
      assert.ok(m.isMesh&&m.material.isShaderMaterial)
      assert.equal(m.geometry.getAttribute('position').count,4)
      assert.equal(m.geometry.index.count,6)
      assert.equal(m.material.transparent,true)
      assert.equal(m.material.depthWrite,false)
      assert.equal(m.material.depthTest,true)
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.ok(m.material.fragmentShader.includes('y*7.5-16.*uPhase'))
      assert.ok(m.material.fragmentShader.includes('float width=.034+.089*pow(y,.87)'))
      assert.ok(m.material.fragmentShader.includes('min(.42,'))
    }
    assert.equal(mesh(a).material.defines.SMOKE_LITE,1)
    assert.equal(mesh(b).material.defines.SMOKE_LITE,undefined)
  }finally{release(a);release(b)}
})
test('each corner stays inside every reserved area throughout 1,800 sampled frames',()=>{
  const layouts=[{bounds:front,mobile:true},{bounds:front,mobile:false},
    {bounds:back,mode:'back',mobile:true},{bounds:back,mode:'back',mobile:false},
    {bounds:ultraNarrow,mobile:true}]
  for(const layout of layouts){
    const a=make(layout),m=mesh(a),vertices=m.geometry.getAttribute('position')
    try{
      for(let k=0;k<360;k++){
        a.update(frame(k*.83-40));m.updateMatrix()
        for(let n=0;n<vertices.count;n++){
          const p=new THREE.Vector3().fromBufferAttribute(vertices,n).applyMatrix4(m.matrix)
          assert.ok(p.x>=layout.bounds.minX-1e-6&&p.x<=layout.bounds.maxX+1e-6)
          assert.ok(p.y>=layout.bounds.minY-1e-6&&p.y<=layout.bounds.maxY+1e-6)
        }
        const phase=m.material.uniforms.uPhase.value
        assert.ok(Number.isFinite(phase)&&phase>=0&&phase<1)
      }
    }finally{release(a)}
  }
})
test('upward flow phase repeats at 44 seconds, independent seed and face',()=>{
  const a=make(),b=make(),c=make({seed:132}),d=make({mode:'back'})
  const uniform=i=>mesh(i).material.uniforms
  try{
    for(const i of [a,b,c,d])i.update(frame(13.75))
    assert.equal(uniform(a).uPhase.value,13.75/44)
    assert.equal(uniform(a).uSeed.value,uniform(b).uSeed.value)
    assert.notEqual(uniform(a).uSeed.value,uniform(c).uSeed.value)
    assert.notEqual(uniform(a).uSeed.value,uniform(d).uSeed.value)
    b.update(frame(13.75+44*5))
    assert.ok(Math.abs(uniform(a).uPhase.value-uniform(b).uPhase.value)<1e-10)
    a.update(frame(43.999));b.update(frame(.001))
    assert.ok(Math.abs(Math.sin(uniform(a).uPhase.value*Math.PI*2)-
      Math.sin(uniform(b).uPhase.value*Math.PI*2))<.001)
  }finally{for(const i of [a,b,c,d])release(i)}
})
test('reduced motion holds the last phase; invalid input and degenerate bounds do not render',()=>{
  const a=make(),read=()=>mesh(a).material.uniforms.uPhase.value
  try{
    assert.equal(read(),0);a.update(frame(12));const old=read()
    a.update(frame(27,false));assert.equal(read(),old)
    a.update(frame(Infinity));assert.equal(read(),old)
    a.update(frame(27));assert.notEqual(read(),old)
    assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
    assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  }finally{release(a)}
})
test('reachable geometry and shader material each dispose exactly once',()=>{
  const a=make(),m=mesh(a);let events=0
  for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>events++)
  release(a);assert.equal(events,2);assert.equal(a.dispose,undefined)
})
