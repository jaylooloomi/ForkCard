import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const portrait={minX:2.1,maxX:2.84,minY:-3.4,maxY:2.1}
const make=(overrides={})=>asset.create({mode:'front',width:10,height:6.25,seed:127,mobile:true,bounds:front,...overrides})
const frame=(time,motion=true)=>({time,delta:.016,motion})
const read=a=>a.group.children.map(m=>Array.from(m.instanceMatrix.array))
function release(a){
  const seen=new Set()
  a.group.traverse(o=>{
    if(o.isInstancedMesh)o.dispose()
    for(const r of [o.geometry,o.material])if(r&&!seen.has(r)){seen.add(r);r.dispose()}
  })
}
test('two distinct genuinely bent paper meshes with individual colors and modest mobile geometry',()=>{
  const a=make(),b=make({mobile:false})
  try{
    assert.equal(asset.id,'confetti')
    assert.deepEqual(a.group.children.map(m=>m.count),[14,5])
    assert.deepEqual(b.group.children.map(m=>m.count),[22,9])
    let triangles=0
    for(const m of a.group.children){
      assert.ok(m.isInstancedMesh)
      const p=m.geometry.getAttribute('position'),n=m.geometry.getAttribute('normal')
      const z=Array.from({length:p.count},(_,i)=>p.getZ(i))
      assert.ok(Math.max(...z)-Math.min(...z)>.14)
      assert.equal(n.count,p.count)
      assert.ok(n.array.every(Number.isFinite))
      triangles+=m.geometry.index.count/3*m.count
      assert.ok(new Set(m.instanceColor.array).size>=7)
      assert.equal(m.material.isMeshStandardMaterial,true)
      assert.equal(m.material.side,THREE.DoubleSide)
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.ok(m.material.opacity<.93)
      assert.equal(m.material.depthWrite,false)
    }
    assert.ok(triangles<=800)
    assert.notEqual(a.group.children[0].geometry.getAttribute('position').count,a.group.children[1].geometry.getAttribute('position').count)
  }finally{release(a);release(b)}
})
test('every geometric vertex stays within safe perimeter over 1,440 sampled frame/layout pairs',()=>{
  const layouts=[{bounds:front},{bounds:back,mode:'back'},{bounds:front,mobile:false},{bounds:back,mode:'back',mobile:false},{bounds:portrait,width:6.25,height:10}]
  const matrix=new THREE.Matrix4(),v=new THREE.Vector3()
  for(const opts of layouts){
    const a=make(opts),b=opts.bounds
    try{for(let k=0;k<288;k++){
      a.update(frame(k*.37-32))
      for(const m of a.group.children){
        const p=m.geometry.getAttribute('position')
        for(let i=0;i<m.count;i++){
          m.getMatrixAt(i,matrix)
          for(let j=0;j<p.count;j++){
            v.fromBufferAttribute(p,j).applyMatrix4(matrix)
            assert.ok(v.x>=b.minX-1e-5&&v.x<=b.maxX+1e-5&&v.y>=b.minY-1e-5&&v.y<=b.maxY+1e-5)
            assert.ok(Number.isFinite(v.z))
          }
        }
      }
    }}finally{release(a)}
  }
})
test('individual bits gently fall and tumble, and wrap by vanishing at edges',()=>{
  const a=make()
  try{
    const m=a.group.children[0],prior=new THREE.Matrix4(),next=new THREE.Matrix4()
    const v1=new THREE.Vector3(),v2=new THREE.Vector3(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),s=new THREE.Vector3()
    a.update(frame(2));m.getMatrixAt(5,prior);prior.decompose(v1,q1,s)
    a.update(frame(2+1/60));m.getMatrixAt(5,next);next.decompose(v2,q2,s)
    assert.ok(v2.y<v1.y)
    assert.ok(q1.angleTo(q2)<.04)
    a.update(frame(3));m.getMatrixAt(5,next);next.decompose(v2,q2,s)
    assert.ok(q1.angleTo(q2)>.08)
    let minScale=Infinity,maxScale=0
    for(let i=0;i<1200;i++){
      a.update(frame(i*.01));m.getMatrixAt(5,next);next.decompose(v2,q2,s)
      minScale=Math.min(minScale,s.x);maxScale=Math.max(maxScale,s.x)
    }
    assert.ok(minScale<maxScale*.02,'edge transition fades by shrinking')
  }finally{release(a)}
})
test('seed/face deterministic, reduced motion and nonfinite time hold last pose',()=>{
  const a=make(),b=make(),c=make({seed:4}),d=make({mode:'back'})
  try{
    for(const x of [a,b,c,d])x.update(frame(5.21))
    assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
    const before=read(a)
    a.update(frame(99,false));assert.deepEqual(read(a),before)
    a.update(frame(Infinity));assert.deepEqual(read(a),before)
    a.update(frame(99));assert.notDeepEqual(read(a),before)
  }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid context safely empty, host can dispose all five reachable resources',()=>{
  for(const overrides of [{bounds:{...front,maxX:front.minX}},{width:0},{bounds:{...front,minY:NaN}}])
    assert.equal(make(overrides).group.children.length,0)
  const a=make(),[m,r]=a.group.children
  let disposed=0
  for(const x of [m,r,m.geometry,r.geometry,m.material])x.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,5)
})
