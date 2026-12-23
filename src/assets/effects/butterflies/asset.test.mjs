import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(overrides={})=>asset.create({mode:'front',width:10,height:6.25,seed:993,mobile:true,bounds:front,...overrides})
const frame=(time,motion=true)=>({time,delta:.016,motion})
const read=i=>i.group.children.map(m=>Array.from(m.instanceMatrix.array))
function release(i){
  const seen=new Set()
  i.group.traverse(o=>{if(o.isInstancedMesh)o.dispose()
    for(const r of [o.geometry,o.material,o.material?.map])if(r&&!seen.has(r)){seen.add(r);r.dispose()}
  })
}
test('original paired 3D fore/hind wings and real segmented bodies in two efficient draws',()=>{
  const a=make(),b=make({mobile:false})
  try{
    for(const [i,n] of [[a,6],[b,10]]){
      const [w,body]=i.group.children
      assert.equal(i.group.children.length,2);assert.ok(w.isInstancedMesh&&body.isInstancedMesh)
      assert.equal(w.count,n*2);assert.equal(body.count,n)
      assert.ok(w.material.isMeshStandardMaterial&&w.material.side===THREE.DoubleSide)
      assert.equal(w.material.emissiveIntensity,1);assert.equal(w.material.emissive.getHex(),0)
      const p=w.geometry.getAttribute('position')
      assert.ok(p.count>=18)
      assert.ok(Math.max(...Array.from({length:p.count},(_,k)=>p.getZ(k)))>.01)
      assert.ok(Math.max(...Array.from({length:p.count},(_,k)=>p.getY(k)))>1)
      assert.ok(Math.min(...Array.from({length:p.count},(_,k)=>p.getY(k)))<-.7)
      const t=w.material.map
      assert.ok(t.isDataTexture);assert.equal(t.image.width,n===6?96:160)
      assert.ok(new Set(t.image.data).size>80)
      assert.ok(new Set(w.instanceColor.array).size>=6)
      assert.ok((w.geometry.index.count*w.count+body.geometry.index.count*body.count)/3<(n===6?1600:2600))
    }
  }finally{release(a);release(b)}
})
test('both wings genuinely flap around a common hinge without mirrored negative scales',()=>{
  const a=make(),w=a.group.children[0],b=a.group.children[1],m=new THREE.Matrix4(),r=new THREE.Vector3(),l=new THREE.Vector3(),br=new THREE.Vector3()
  try{
    const gaps=[]
    for(let k=0;k<100;k++){
      a.update(frame(k*.02))
      w.getMatrixAt(0,m);r.set(1.2,0,0).applyMatrix4(m);assert.ok(m.determinant()>0)
      w.getMatrixAt(1,m);l.set(1.2,0,0).applyMatrix4(m);assert.ok(m.determinant()>0)
      b.getMatrixAt(0,m);br.setFromMatrixPosition(m)
      assert.ok(Math.abs(r.z-l.z)<1e-5)
      assert.ok(Math.hypot((r.x+l.x)/2-br.x,(r.y+l.y)/2-br.y)<1e-5)
      gaps.push(r.distanceTo(l))
    }
    assert.ok(Math.max(...gaps)>Math.min(...gaps)*1.8)
  }finally{release(a)}
})
test('actual world vertices remain safe on both faces, mobile, desktop and portrait strips',()=>{
  const matrix=new THREE.Matrix4(),v=new THREE.Vector3()
  for(const spec of [{bounds:front},{bounds:back,mode:'back'},{bounds:front,mobile:false},{bounds:back,mobile:false,mode:'back'},{bounds:{minX:2.08,maxX:2.84,minY:-3.4,maxY:2.1},width:6.25,height:10},{bounds:{minX:0,maxX:.075,minY:0,maxY:.09}}]){
    const a=make(spec),b=spec.bounds
    try{for(let k=0;k<240;k++){
      a.update(frame(-18+k*.37))
      for(const m of a.group.children){const p=m.geometry.getAttribute('position')
        for(let i=0;i<m.count;i++){m.getMatrixAt(i,matrix);for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j).applyMatrix4(matrix)
          assert.ok(v.x>=b.minX-1e-5&&v.x<=b.maxX+1e-5&&v.y>=b.minY-1e-5&&v.y<=b.maxY+1e-5&&Number.isFinite(v.z))
        }}
      }
    }}finally{release(a)}
  }
})
test('deterministic seed and face; low-motion/nonfinite time freeze exact poses',()=>{
  const a=make(),b=make(),c=make({seed:231}),d=make({mode:'back'})
  try{for(const i of [a,b,c,d])i.update(frame(15.8))
    assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
    const pose=read(a);a.update(frame(40,false));assert.deepEqual(read(a),pose);a.update(frame(Infinity));assert.deepEqual(read(a),pose)
    a.update(frame(41));assert.notDeepEqual(read(a),pose)
  }finally{for(const i of [a,b,c,d])release(i)}
})
test('invalid contexts empty and all reachable resources are disposed by the host exactly once',()=>{
  assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
  assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  const a=make();let disposed=0
  for(const m of a.group.children)for(const r of [m,m.geometry,m.material,m.material.map])if(r)r.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,7)
})
