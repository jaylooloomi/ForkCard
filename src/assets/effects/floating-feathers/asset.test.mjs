import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(overrides={})=>asset.create({mode:'front',width:10,height:6.25,seed:791,mobile:true,bounds:front,...overrides})
const frame=(time,motion=true)=>({time,delta:.016,motion})
function free(a){for(const m of a.group.children){m.dispose();m.geometry.dispose();m.material.map.dispose();m.material.dispose()}}
test('feather has asymmetrical 3D vane, narrow quill, longitudinal spine and ribbed texels',()=>{
  const a=make(),b=make({mobile:false})
  try{
    const m=a.group.children[0],d=b.group.children[0],p=m.geometry.getAttribute('position')
    assert.ok(m.isInstancedMesh);assert.equal(a.group.children.length,1);assert.equal(m.count,7);assert.equal(d.count,12)
    assert.ok(m.geometry.index.count*m.count/3<=3700)
    const lo=p.getX(0),hi=p.getX(10)
    assert.ok(hi-lo<.03,'quill narrow')
    const row=12*11,left=Math.abs(p.getX(row+5)-p.getX(row)),right=Math.abs(p.getX(row+10)-p.getX(row+5))
    assert.ok(right>left*1.25,'asymmetric vane')
    assert.ok(Math.max(...Array.from({length:p.count},(_,i)=>p.getZ(i)))>.19,'curved true depth')
    assert.equal(m.material.map.image.width,64);assert.equal(m.material.map.image.height,128)
    assert.ok(new Set(m.material.map.image.data).size>40);assert.ok(new Set(m.instanceColor.array).size>5)
  }finally{free(a);free(b)}
})
test('all rotating actual feather vertices safe across all layout variants and time',()=>{
  const specs=[{bounds:front},{bounds:back,mode:'back'},{bounds:front,mobile:false},{bounds:back,mobile:false,mode:'back'},{bounds:{minX:2.08,maxX:2.84,minY:-3.4,maxY:2.1},width:6.25,height:10},{bounds:{minX:0,maxX:.081,minY:0,maxY:.09}}]
  const mtx=new THREE.Matrix4(),v=new THREE.Vector3()
  for(const spec of specs){
    const a=make(spec),b=spec.bounds
    try{for(let k=0;k<180;k++){a.update(frame(-14+k*.31))
      for(const m of a.group.children){const p=m.geometry.getAttribute('position')
       for(let i=0;i<m.count;i++){m.getMatrixAt(i,mtx);for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(mtx)
         assert.ok(v.x>=b.minX-1e-5&&v.x<=b.maxX+1e-5&&v.y>=b.minY-1e-5&&v.y<=b.maxY+1e-5&&Number.isFinite(v.z))}}}
    }}finally{free(a)}
  }
})
test('natural downward drift, changing yaw and seed/face determinism; exact freeze',()=>{
  const a=make(),b=make(),c=make({seed:23}),d=make({mode:'back'})
  try{
    for(const x of [a,b,c,d])x.update(frame(4))
    const read=x=>Array.from(x.group.children[0].instanceMatrix.array)
    assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
    const one=read(a);a.update(frame(4.35));const two=read(a);assert.notDeepEqual(one,two)
    assert.ok(one[13]>two[13],'falling y')
    a.update(frame(45,false));assert.deepEqual(read(a),two)
    a.update(frame(Infinity));assert.deepEqual(read(a),two)
  }finally{for(const x of [a,b,c,d])free(x)}
})
test('invalid bounds empty and host-owned resource cleanup',()=>{
  assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
  assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  const a=make(),m=a.group.children[0];let disposed=0
  for(const r of [m,m.geometry,m.material,m.material.map])r.addEventListener('dispose',()=>disposed++)
  free(a);assert.equal(disposed,4)
})

