import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'

const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(extras={})=>asset.create({mode:'front',width:10,height:6.25,seed:370319,mobile:true,bounds:front,...extras})
const frame=(time,motion=true)=>({time,motion,delta:.016})
const mesh=a=>a.group.children[0]
const read=a=>Array.from(mesh(a).instanceMatrix.array)
function release(a){
  const m=mesh(a)
  if(!m)return
  m.dispose();m.geometry.dispose();m.material.map.dispose();m.material.dispose()
}
test('rounded scalloped velvet rose blade, pigment and mobile mesh budget',()=>{
  const a=make(),d=make({mobile:false})
  try{
    const m=mesh(a),p=m.geometry.attributes.position,n=m.geometry.attributes.normal
    assert.ok(m.isInstancedMesh);assert.equal(m.count,7);assert.equal(mesh(d).count,12)
    assert.equal(m.geometry.index.count/3*m.count,1344)
    assert.equal(mesh(d).geometry.index.count/3*mesh(d).count,5184)
    const tip=12*9,mid=8*9
    assert.ok(p.getX(tip+8)-p.getX(tip)>.9,'broad rounded distal rim not pointed lotus')
    assert.ok(p.getX(8)-p.getX(0)<.03,'small rose heel')
    assert.ok(p.getY(tip+4)>p.getY(tip)+.20,'rim rounds to shoulders')
    assert.ok((p.getZ(mid+8)+p.getZ(mid))/2>p.getZ(mid+4)+.08,'cupped edge')
    assert.ok(new Set(Array.from(n.array).map(x=>Math.round(x*1000))).size>30)
    assert.ok(m.material.isMeshPhysicalMaterial)
    assert.equal(m.material.side,THREE.DoubleSide);assert.ok(m.material.sheen>.6)
    assert.equal(m.material.map.image.width,96);assert.equal(mesh(d).material.map.image.width,160)
    assert.ok(new Set(m.material.map.image.data).size>25)
    const colors=[]
    for(let i=0;i<m.count;i++){const c=new THREE.Color();m.getColorAt(i,c);colors.push(c)}
    assert.ok(colors.some(c=>c.g>.60&&c.b>.40),'cream color')
    assert.ok(colors.some(c=>c.r>c.g*2.5&&c.r>c.b*1.4),'rose red cultivar')
  }finally{release(a);release(d)}
})
test('every rotated vertex remains inside six safe layouts across 1,080 frame samples',()=>{
  const specs=[{bounds:front},{bounds:back,mode:'back'},{bounds:front,mobile:false},{bounds:back,mode:'back',mobile:false},
    {bounds:{minX:2.08,maxX:2.84,minY:-3.4,maxY:2.1},width:6.25,height:10},{bounds:{minX:0,maxX:.061,minY:0,maxY:.07}}]
  const matrix=new THREE.Matrix4(),v=new THREE.Vector3()
  for(const spec of specs){
    const a=make(spec),m=mesh(a),p=m.geometry.attributes.position,b=spec.bounds
    try{for(let i=0;i<180;i++){
      a.update(frame(-10+i*.37))
      for(let k=0;k<m.count;k++){
        m.getMatrixAt(k,matrix)
        for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).applyMatrix4(matrix)
          assert.ok(v.x>=b.minX-1e-5&&v.x<=b.maxX+1e-5&&v.y>=b.minY-1e-5&&v.y<=b.maxY+1e-5&&Number.isFinite(v.z))
        }
      }
    }}finally{release(a)}
  }
})
test('seed and face determinism, slow falling motion and reduced-motion freeze',()=>{
  const a=make(),b=make(),c=make({seed:17}),d=make({mode:'back'})
  try{
    for(const e of [a,b,c,d])e.update(frame(2.5))
    assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
    assert.deepEqual(mesh(a).material.map.image.data,mesh(b).material.map.image.data)
    assert.notDeepEqual(mesh(a).material.map.image.data,mesh(c).material.map.image.data)
    const prev=read(a);a.update(frame(2.9));const next=read(a)
    assert.notDeepEqual(prev,next);assert.ok(next[13]<prev[13])
    a.update(frame(99,false));a.update(frame(Infinity));assert.deepEqual(read(a),next)
  }finally{for(const e of [a,b,c,d])release(e)}
})
test('invalid sizes return empty and reachable resources are host-owned',()=>{
  assert.equal(make({height:0}).group.children.length,0)
  assert.equal(make({bounds:{minX:0,maxX:NaN,minY:0,maxY:1}}).group.children.length,0)
  const a=make(),m=mesh(a);let count=0
  for(const r of [m,m.geometry,m.material,m.material.map])r.addEventListener('dispose',()=>count++)
  release(a);assert.equal(count,4)
})
