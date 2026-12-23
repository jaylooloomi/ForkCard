import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=o=>asset.create({mode:'front',width:10,height:6.25,mobile:true,seed:60514,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.1,motion})
const state=a=>Array.from(a.group.children[1].instanceMatrix.array)
const release=a=>a.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
test('curved links, fine branches and segmented packets are distinct physical geometry; two draws',()=>{
  for(const mobile of [true,false]){
    const a=make({mobile}),[curve,packets]=a.group.children
    try{
      assert.equal(a.group.children.length,2)
      assert.ok(curve.isMesh&&packets.isInstancedMesh)
      assert.equal(packets.count,mobile?24:36)
      assert.ok(curve.geometry.index.count<3000)
      assert.equal(packets.geometry.index.count,24)
      assert.equal(curve.material.opacity,.23)
      assert.equal(packets.material.opacity,.59)
      for(const o of [curve,packets]){
        assert.equal(o.material.blending,THREE.NormalBlending)
        assert.equal(o.material.depthWrite,false)
        assert.equal(o.material.forceSinglePass,true)
      }
      // Real branch and lane positions change laterally as they advance.
      const v=curve.geometry.getAttribute('position')
      assert.ok(Math.abs(v.getX(1)-v.getX(13))>1e-5)
      assert.ok(packets.instanceColor)
    }finally{release(a)}
  }
})
test('every vertex of link and packet geometry stays safe in six device/face/aspect layouts',()=>{
  const cases=[{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},
    {mode:'back',mobile:false,bounds:back},{bounds:{minX:.04,maxX:.12,minY:.15,maxY:.24}},
    {bounds:{minX:-4,maxX:4,minY:-.15,maxY:.15}}]
  const p=new THREE.Vector3(),mat=new THREE.Matrix4()
  for(const c of cases){
    const a=make(c),b=c.bounds
    try{
      for(let k=0;k<240;k++){
        a.update(frame(-20+k*.233));a.group.updateMatrixWorld(true)
        for(const o of a.group.children){
          const pos=o.geometry.getAttribute('position')
          for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
            if(o.isInstancedMesh)o.getMatrixAt(i,mat);else mat.identity()
            for(let j=0;j<pos.count;j++){
              p.fromBufferAttribute(pos,j).applyMatrix4(mat).applyMatrix4(o.matrixWorld)
              assert.ok(p.x>=b.minX-1e-6&&p.x<=b.maxX+1e-6)
              assert.ok(p.y>=b.minY-1e-6&&p.y<=b.maxY+1e-6)
              assert.ok(Number.isFinite(p.z))
            }
          }
        }
      }
    }finally{release(a)}
  }
})
test('packet trains follow slowly moving curves, wrap only when faded',()=>{
  const a=make({}),o=a.group.children[1]
  const m=new THREE.Matrix4(),old=new THREE.Vector3(),cur=new THREE.Vector3(),
    q=new THREE.Quaternion(),s=new THREE.Vector3()
  try{
    a.update(frame(0));o.getMatrixAt(0,m);m.decompose(old,q,s)
    let lastSize=s.x,travelled=0,wraps=0
    for(let k=1;k<2400;k++){
      a.update(frame(k*.035));o.getMatrixAt(0,m);m.decompose(cur,q,s)
      const dist=cur.distanceTo(old)
      if(dist>.07){assert.ok(s.x<.002&&lastSize<.002);wraps++}
      else travelled+=dist
      lastSize=s.x;old.copy(cur)
    }
    assert.ok(travelled>5&&wraps>=2)
  }finally{release(a)}
})
test('repeatable seed and face, invalid or reduced motion freezes',()=>{
  const a=make({}),b=make({}),c=make({seed:123}),d=make({mode:'back'})
  try{
    for(const x of [a,b,c,d])x.update(frame(13.8))
    assert.deepEqual(state(a),state(b));assert.notDeepEqual(state(a),state(c));assert.notDeepEqual(state(a),state(d))
    const old=state(a);a.update(frame(500,false));assert.deepEqual(state(a),old)
    a.update(frame(Infinity));assert.deepEqual(state(a),old)
    a.update(frame(500));assert.notDeepEqual(state(a),old)
  }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid bounds do not create geometry; reachable host resources release once',()=>{
  for(const bounds of [{minX:1,maxX:1,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}])
    assert.equal(make({bounds}).group.children.length,0)
  const a=make({}),n=new Map()
  const add=r=>{n.set(r,0);r.addEventListener('dispose',()=>n.set(r,n.get(r)+1))}
  for(const o of a.group.children){if(o.isInstancedMesh)add(o);add(o.geometry);add(o.material)}
  release(a);assert.deepEqual([...n.values()],[1,1,1,1,1])
})

