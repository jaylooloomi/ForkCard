import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(overrides={})=>asset.create({mode:'front',width:10,height:6.25,seed:36288,mobile:true,bounds:front,...overrides})
const frame=(time,motion=true)=>({time,delta:.016,motion})
const mesh=a=>a.group.children[0],read=a=>Array.from(mesh(a).instanceMatrix.array)
function release(a){const m=mesh(a);if(!m)return;m.dispose();m.geometry.dispose();m.material.map.dispose();m.material.dispose()}

test('original tapered actual petal geometry, cupped surfaces, cream to pink and vein texture, budget',()=>{
  const a=make(),b=make({mobile:false})
  try{
    assert.equal(a.group.children.length,1)
    const m=mesh(a),d=mesh(b),g=m.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
    assert.ok(m.isInstancedMesh);assert.equal(m.count,7);assert.equal(d.count,12)
    assert.equal(g.index.count/3*m.count,1568)
    assert.equal(d.geometry.index.count/3*d.count,5760)
    assert.equal(m.material.side,THREE.DoubleSide);assert.ok(m.material.isMeshStandardMaterial)
    assert.equal(uv.count,p.count)
    assert.ok(Math.abs(p.getX(0))<.02&&Math.abs(p.getX(p.count-1))<.02)
    const centerRow=7*9
    assert.ok(p.getX(centerRow+8)-p.getX(centerRow)>.95)
    assert.ok(p.getZ(centerRow)-p.getZ(centerRow+4)>.20,'cupped cross section')
    for(const value of n.array)assert.ok(Number.isFinite(value))
    const tex=m.material.map
    assert.equal(tex.image.width,96);assert.equal(d.material.map.image.width,160)
    const pixel=(x,y)=>Array.from(tex.image.data.slice((y*96+x)*4,(y*96+x)*4+3))
    const base=pixel(47,4),tip=pixel(47,91)
    assert.ok(base[1]>225&&tip[1]<165)
    assert.ok(pixel(47,52)[1]<pixel(43,52)[1]-6,'visible center vein')
    assert.ok(new Set(m.instanceColor.array).size>6)
  }finally{release(a);release(b)}
})
test('actual rotated vertices remain inside all six safe layouts across time',()=>{
  const specs=[{bounds:front},{bounds:back,mode:'back'},{bounds:front,mobile:false},{bounds:back,mobile:false,mode:'back'},
    {bounds:{minX:2.08,maxX:2.84,minY:-3.4,maxY:2.1},width:6.25,height:10},{bounds:{minX:0,maxX:.076,minY:0,maxY:.08}}]
  const mat=new THREE.Matrix4(),p=new THREE.Vector3()
  for(const spec of specs){
    const a=make(spec),m=mesh(a),v=m.geometry.attributes.position,b=spec.bounds
    try{for(let k=0;k<180;k++){
      a.update(frame(-11+k*.31))
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,mat)
        for(let j=0;j<v.count;j++){
          p.fromBufferAttribute(v,j).applyMatrix4(mat)
          assert.ok(p.x>=b.minX-1e-5&&p.x<=b.maxX+1e-5&&p.y>=b.minY-1e-5&&p.y<=b.maxY+1e-5&&Number.isFinite(p.z))
        }
      }
    }}finally{release(a)}
  }
})
test('seeded per-face deterministic drift, descending motion, motion disable freezes last pose',()=>{
  const a=make(),b=make(),c=make({seed:1}),d=make({mode:'back'})
  try{
    for(const q of [a,b,c,d])q.update(frame(2.5))
    assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
    assert.deepEqual(mesh(a).material.map.image.data,mesh(b).material.map.image.data)
    assert.notDeepEqual(mesh(a).material.map.image.data,mesh(c).material.map.image.data)
    const before=read(a);a.update(frame(2.9));const after=read(a)
    assert.notDeepEqual(before,after);assert.ok(after[13]<before[13])
    a.update(frame(400,false));assert.deepEqual(read(a),after)
    a.update(frame(Infinity));assert.deepEqual(read(a),after)
  }finally{for(const a0 of [a,b,c,d])release(a0)}
})
test('invalid dimensions and host-owned disposal',()=>{
  assert.equal(make({width:0}).group.children.length,0)
  assert.equal(make({bounds:{minX:0,maxX:NaN,minY:0,maxY:1}}).group.children.length,0)
  const a=make(),m=mesh(a);let releases=0
  for(const r of [m,m.geometry,m.material,m.material.map])r.addEventListener('dispose',()=>releases++)
  release(a);assert.equal(releases,4)
})
