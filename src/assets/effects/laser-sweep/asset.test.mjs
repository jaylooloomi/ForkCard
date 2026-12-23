import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const create=o=>asset.create({mode:'front',width:10,height:6.25,mobile:true,seed:50971,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.1,motion})
const mesh=a=>a.group.children[0]
const u=a=>mesh(a).material.uniforms
const state=a=>[u(a).uScan.value,u(a).uSpot.value,u(a).uDirection.value,u(a).uTint.value.toArray()]
const release=a=>a.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
test('one genuine Three.js bounded optical plane, alpha cap, narrow scan and soft trailing glow',()=>{
  for(const mobile of [true,false]){
    const a=create({mobile}),m=mesh(a)
    try{
      assert.equal(a.group.children.length,1);assert.ok(m.isMesh&&m.material.isShaderMaterial)
      assert.equal(m.geometry.index.count,6)
      assert.equal(m.material.depthWrite,false);assert.equal(m.material.depthTest,true)
      assert.equal(m.material.forceSinglePass,true);assert.equal(m.material.blending,THREE.NormalBlending)
      assert.match(m.material.fragmentShader,/float core=exp/)
      assert.match(m.material.fragmentShader,/float tail=exp/)
      assert.match(m.material.fragmentShader,/spot=exp/)
      assert.match(m.material.fragmentShader,/0\.,\.34/)
      assert.equal(u(a).uHorizontal.value,1)
      assert.ok(u(a).uCore.value<u(a).uTrail.value)
    }finally{release(a)}
  }
})
test('actual quad vertices and spot/scan travel bounds in five layouts',()=>{
  const cases=[{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},
    {bounds:{minX:.04,maxX:.12,minY:.15,maxY:.24}},
    {bounds:{minX:-4,maxX:4,minY:-.15,maxY:.15}}]
  const p=new THREE.Vector3()
  for(const c of cases){
    const a=create(c),m=mesh(a),b=c.bounds
    try{
      for(let k=0;k<360;k++){
        a.update(frame(-20+k*.233))
        m.updateMatrixWorld(true)
        const pos=m.geometry.getAttribute('position')
        for(let j=0;j<pos.count;j++){
          p.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld)
          assert.ok(p.x>=b.minX-1e-6&&p.x<=b.maxX+1e-6)
          assert.ok(p.y>=b.minY-1e-6&&p.y<=b.maxY+1e-6)
          assert.ok(Number.isFinite(p.z))
        }
        assert.ok(u(a).uScan.value>=.18-1e-12&&u(a).uScan.value<=.82+1e-12)
        assert.ok(u(a).uSpot.value>=.33-1e-12&&u(a).uSpot.value<=.69+1e-12)
      }
      assert.equal(u(a).uHorizontal.value,(b.maxY-b.minY)>=(b.maxX-b.minX)?1:0)
    }finally{release(a)}
  }
})
test('slow smooth bidirectional travel and continuous scanner-point drift',()=>{
  const a=create({})
  try{
    let old=state(a),min=old[0],max=old[0],forward=false,backward=false
    for(let i=1;i<=2400;i++){
      a.update(frame(i*.05));const cur=state(a)
      assert.ok(Math.abs(cur[0]-old[0])<.006)
      assert.ok(Math.abs(cur[1]-old[1])<.002)
      assert.ok(Math.abs(cur[2]-old[2])<.019)
      min=Math.min(min,cur[0]);max=Math.max(max,cur[0])
      forward ||= cur[0]>old[0];backward ||= cur[0]<old[0];old=cur
    }
    assert.ok(max-min>.63&&forward&&backward)
  }finally{release(a)}
})
test('deterministic seed/face and invalid/reduced-motion freeze',()=>{
  const a=create({}),b=create({}),c=create({seed:91}),d=create({mode:'back'})
  try{
    for(const x of [a,b,c,d])x.update(frame(13.8))
    assert.deepEqual(state(a),state(b));assert.notDeepEqual(state(a),state(c));assert.notDeepEqual(state(a),state(d))
    const old=state(a);a.update(frame(500,false));assert.deepEqual(state(a),old)
    a.update(frame(Infinity));assert.deepEqual(state(a),old)
    a.update(frame(500));assert.notDeepEqual(state(a),old)
  }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid geometry empty; shared host owns disposal',()=>{
  for(const bounds of [{minX:1,maxX:1,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}])
    assert.equal(create({bounds}).group.children.length,0)
  const a=create({}),m=mesh(a);let released=0
  for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>released++)
  release(a);assert.equal(released,2)
})

