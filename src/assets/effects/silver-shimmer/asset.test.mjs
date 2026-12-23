import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const portrait={minX:2.1,maxX:2.84,minY:-3.4,maxY:2.1}
const make=(overrides={})=>asset.create({mode:'front',width:10,height:6.25,seed:127,mobile:true,bounds:front,...overrides})
const frame=(time,motion=true)=>({time,delta:.016,motion})
const mesh=a=>a.group.children[0]
const release=a=>a.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
test('closed bevelled physical fragments reflect from facet normals in one instanced draw',()=>{
  const a=make(),b=make({mobile:false})
  try{
    assert.equal(asset.id,'silver-shimmer')
    for(const [x,count] of [[a,16],[b,26]]){
      assert.equal(x.group.children.length,1)
      const m=mesh(x),p=m.geometry.getAttribute('position'),n=m.geometry.getAttribute('normal')
      assert.ok(m.isInstancedMesh&&m.material.isShaderMaterial)
      assert.equal(m.count,count);assert.equal(p.count,108);assert.equal(n.count,108)
      const z=Array.from({length:p.count},(_,i)=>p.getZ(i))
      assert.ok(Math.max(...z)>.15&&Math.min(...z)<-.1)
      for(let i=0;i<p.count;i++){
        assert.ok(new THREE.Vector3().fromBufferAttribute(p,i).length()<1)
        assert.ok(Math.abs(new THREE.Vector3().fromBufferAttribute(n,i).length()-1)<1e-5)
      }
      assert.match(m.material.vertexShader,/normalMatrix\*mat3\(instanceMatrix\)\*normal/)
      assert.match(m.material.fragmentShader,/reflect\(-v,n\)/)
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.equal(m.material.depthWrite,false);assert.equal(m.material.depthTest,true)
      assert.ok(m.geometry.getAttribute('aPolish').array.every(v=>v>=.56&&v<=1))
    }
  }finally{release(a);release(b)}
})
test('every physical vertex remains inside text and QR-safe reserved bounds',()=>{
  const layouts=[{bounds:front},{bounds:back,mode:'back'},{bounds:front,mobile:false},{bounds:back,mode:'back',mobile:false},{bounds:portrait,width:6.25,height:10}]
  const matrix=new THREE.Matrix4(),v=new THREE.Vector3()
  for(const opts of layouts){
    const a=make(opts),m=mesh(a),p=m.geometry.getAttribute('position'),b=opts.bounds
    try{for(let k=0;k<288;k++){
      a.update(frame(k*.73-30))
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,matrix)
        for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).applyMatrix4(matrix)
          assert.ok(v.x>=b.minX-1e-5&&v.x<=b.maxX+1e-5&&v.y>=b.minY-1e-5&&v.y<=b.maxY+1e-5)
        }
      }
    }}finally{release(a)}
  }
})
test('rotation changes actual facet normals slowly and smoothly',()=>{
  const a=make()
  try{
    const m=mesh(a),old=new THREE.Matrix4(),next=new THREE.Matrix4()
    a.update(frame(0));m.getMatrixAt(0,old)
    const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),v=new THREE.Vector3(),s=new THREE.Vector3()
    old.decompose(v,q1,s)
    a.update(frame(1/60));m.getMatrixAt(0,next);next.decompose(v,q2,s)
    assert.ok(q1.angleTo(q2)<.02)
    a.update(frame(6));m.getMatrixAt(0,next);next.decompose(v,q2,s)
    assert.ok(q1.angleTo(q2)>.08)
    // Flakes are independently oriented instead of globally flashing.
    m.getMatrixAt(1,next);next.decompose(v,q2,s)
    assert.ok(q1.angleTo(q2)>.08)
  }finally{release(a)}
})
test('seed/face deterministic, reduced-motion and nonfinite time freeze',()=>{
  const a=make(),b=make(),c=make({seed:19}),d=make({mode:'back'})
  const read=x=>Array.from(mesh(x).instanceMatrix.array)
  try{
    for(const x of [a,b,c,d])x.update(frame(4.3))
    assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
    const before=read(a)
    a.update(frame(99,false));assert.deepEqual(read(a),before)
    a.update(frame(Infinity));assert.deepEqual(read(a),before)
    a.update(frame(99));assert.notDeepEqual(read(a),before)
  }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid context safely empty; host can dispose every reachable resource',()=>{
  assert.equal(make({bounds:{...front,maxX:front.minX}}).group.children.length,0)
  assert.equal(make({width:0}).group.children.length,0)
  const a=make(),m=mesh(a);let seen=0
  for(const r of [m,m.geometry,m.material])r.addEventListener('dispose',()=>seen++)
  release(a);assert.equal(seen,3)
})
