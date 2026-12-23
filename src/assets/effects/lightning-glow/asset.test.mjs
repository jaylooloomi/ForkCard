import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const bounds={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const tall={minX:1.14,maxX:2.12,minY:-3.5,maxY:2.77}
const wide={minX:.5,maxX:4.1,minY:-2.3,maxY:-.9}
const make=(options={})=>asset.create({mode:'front',width:10,height:6.25,seed:681,mobile:true,bounds,...options})
const frame=(time,motion=true)=>({time,delta:1/60,motion})
const getPulse=inst=>inst.group.children[0].material.uniforms.uPulse.value
const dispose=inst=>inst.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
test('original branched ribbon and radial glow fit a two-draw geometry budget',()=>{
  const a=make(),b=make({mobile:false})
  try{
    assert.equal(asset.kind,'effect')
    assert.equal(asset.id,'lightning-glow')
    for(const x of [a,b]){
      assert.equal(x.group.children.length,2)
      const [ambient,ribbon]=x.group.children
      assert.ok(ambient.isMesh&&ribbon.isMesh)
      assert.equal(ambient.geometry.index.count,6)
      assert.ok(ribbon.geometry.getAttribute('aAcross'))
      assert.ok(ribbon.geometry.getAttribute('aStrength'))
      assert.equal(ribbon.material.uniforms.uPulse,ambient.material.uniforms.uPulse)
      assert.match(ribbon.material.fragmentShader,/smoothstep\(\.72,1\.0,a\)/)
      assert.match(ribbon.material.fragmentShader,/clamp\(.*0\.0,\.43\)/)
      for(const m of [ambient.material,ribbon.material]){
        assert.ok(m.isShaderMaterial)
        assert.equal(m.transparent,true)
        assert.equal(m.depthWrite,false)
        assert.equal(m.depthTest,true)
        assert.equal(m.blending,THREE.NormalBlending)
      }
    }
    assert.ok(a.group.children[1].geometry.index.count/3<80)
    assert.ok(b.group.children[1].geometry.index.count>a.group.children[1].geometry.index.count)
    assert.ok(b.group.children[1].geometry.index.count/3<120)
    // First fork begins exactly on a main leader point (ribbon midpoint).
    const v=a.group.children[1].geometry.getAttribute('position')
    const center=i=>[(v.getX(i)+v.getX(i+1))/2,(v.getY(i)+v.getY(i+1))/2]
    const c=center(20)
    assert.ok(Array.from({length:10},(_,i)=>center(2*i)).some(p=>Math.hypot(p[0]-c[0],p[1]-c[1])<1e-6))
  }finally{dispose(a);dispose(b)}
})
test('every vertex remains safely inside all four reserved host layouts',()=>{
  for(const [mode,b] of [['front',bounds],['back',back],['front',tall],['back',wide]])for(const mobile of [true,false]){
    const inst=make({mode,bounds:b,mobile})
    try{
      for(let k=0;k<240;k++){
        inst.update(frame(k*.31-3))
        for(const mesh of inst.group.children){
          mesh.updateMatrix()
          const vs=mesh.geometry.getAttribute('position')
          for(let n=0;n<vs.count;n++){
            const p=new THREE.Vector3().fromBufferAttribute(vs,n).applyMatrix4(mesh.matrix)
            assert.ok(p.x>b.minX&&p.x<b.maxX&&p.y>b.minY&&p.y<b.maxY)
          }
        }
        const p=getPulse(inst)
        assert.ok(Number.isFinite(p)&&p>=.22-1e-9&&p<=.70+1e-9)
      }
    }finally{dispose(inst)}
  }
})
test('seed and face deterministic; one slow low-amplitude pulse per 8.4s, no strobe',()=>{
  const a=make(),b=make(),c=make({seed:12}),d=make({mode:'back',bounds})
  try{
    const points=x=>Array.from(x.group.children[1].geometry.getAttribute('position').array)
    assert.deepEqual(points(a),points(b))
    assert.notDeepEqual(points(a),points(c))
    assert.notDeepEqual(points(a),points(d))
    let last=null,max=0,min=1,peaks=0,prevIncreasing=false,first=null
    for(let i=0;i<=840;i++){
      const t=i/100
      a.update(frame(t));b.update(frame(t+8.4*3))
      const p=getPulse(a)
      assert.ok(Math.abs(p-getPulse(b))<1e-10)
      if(last!==null){
        assert.ok(Math.abs(p-last)<.009) // no abrupt brightness changes
        const rising=p>last+1e-6
        if(prevIncreasing&&p<last-1e-6)peaks++
        if(rising||p<last-1e-6)prevIncreasing=rising
      }else first=p
      last=p;max=Math.max(max,p);min=Math.min(min,p)
    }
    assert.equal(peaks,1)
    assert.ok(min<=.2201&&max>=.69&&max<=.70001)
    assert.ok(Math.abs(first-last)<1e-10)
  }finally{for(const x of [a,b,c,d])dispose(x)}
})
test('reduced motion is static and dim; invalid context/time stays safe',()=>{
  const a=make()
  try{
    for(let i=0;i<50;i++)a.update(frame(i*.16,false))
    assert.equal(getPulse(a),.22)
    a.update(frame(4));const before=getPulse(a);a.update(frame(NaN));assert.equal(getPulse(a),before)
    for(const bounds of [{minX:0,maxX:0,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}]){
      assert.equal(make({bounds}).group.children.length,0)
    }
  }finally{dispose(a)}
})
test('all resources owned by host; no textures, duplicate custom teardown or leaks',()=>{
  const a=make()
  let freed=0
  for(const m of a.group.children){
    m.material.addEventListener('dispose',()=>freed++)
    m.geometry.addEventListener('dispose',()=>freed++)
    assert.ok(Object.values(m.material.uniforms).every(x=>!x.value?.isTexture))
  }
  assert.equal(a.dispose,undefined)
  dispose(a);assert.equal(freed,4)
})

