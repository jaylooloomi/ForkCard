import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import maple from './index.ts'

const make=(overrides={})=>maple.create({
  mode:'front',width:10,height:6.25,seed:71,mobile:true,
  bounds:{minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},...overrides
})
const frame=(time,motion=true)=>({time,delta:.016,motion})
function free(a){
  a.group.traverse(o=>{if(o.isInstancedMesh){o.dispose();o.geometry.dispose();o.material.map.dispose();o.material.dispose()}})
}
test('original solid curled leaf geometry, changing autumn palette and one instanced draw',()=>{
  const a=make(),b=make({mobile:false})
  try {
    assert.equal(a.group.children.length,1)
    const m=a.group.children[0]
    assert.ok(m.isInstancedMesh)
    assert.equal(m.count,11)
    assert.equal(b.group.children[0].count,18)
    const positions=m.geometry.getAttribute('position'),normals=m.geometry.getAttribute('normal')
    assert.ok(positions.count>500 && positions.count/3<650)
    let hi=-Infinity,lo=Infinity
    for(let i=0;i<positions.count;i++){
      hi=Math.max(hi,positions.getZ(i));lo=Math.min(lo,positions.getZ(i))
      assert.ok(Number.isFinite(normals.getZ(i)))
    }
    assert.ok(hi-lo>.15,'leaf must have genuine curved depth')
    assert.equal(m.material.side,THREE.DoubleSide)
    assert.equal(m.material.isMeshStandardMaterial,true)
    assert.equal(m.material.map.image.width,96)
    assert.equal(b.group.children[0].material.map.image.width,128)
    assert.ok(new Set(m.instanceColor.array).size>6,'individually varied colors')
    const data=m.material.map.image.data
    let darkest=255,brightest=0
    for(let i=0;i<data.length;i+=4){darkest=Math.min(darkest,data[i]);brightest=Math.max(brightest,data[i])}
    assert.ok(brightest-darkest>55,'vein and tissue contrasts')
  } finally {free(a);free(b)}
})
test('curled leaf vertices stay in prescribed artwork region across time and pose',()=>{
  const boundsCases=[
    {minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},
    {minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75},
    {minX:-.55,maxX:-.42,minY:.27,maxY:.37},
    {minX:-4.5,maxX:-2.5,minY:-6.2,maxY:3.1}
  ]
  const matrix=new THREE.Matrix4(),point=new THREE.Vector3()
  for(const [n,bounds] of boundsCases.entries()){
    const a=make({bounds,mode:n%2?'back':'front',mobile:n%2===0,seed:n+891})
    try {
      const m=a.group.children[0],g=m.geometry.getAttribute('position')
      for(let i=0;i<140;i++){
        a.update(frame(i*.219-6))
        for(let j=0;j<m.count;j++){
          m.getMatrixAt(j,matrix)
          for(let k=0;k<g.count;k++){
            point.set(g.getX(k),g.getY(k),g.getZ(k)).applyMatrix4(matrix)
            assert.ok(point.x>=bounds.minX-1e-5 && point.x<=bounds.maxX+1e-5)
            assert.ok(point.y>=bounds.minY-1e-5 && point.y<=bounds.maxY+1e-5)
            assert.ok(Number.isFinite(point.z) && point.z>.52&&point.z<1.3)
          }
        }
      }
    } finally{free(a)}
  }
})
test('seed, still motion, invalid bounds, non-finite time and reachable resource cleanup',()=>{
  const a=make(),b=make(),c=make({seed:72})
  const get=x=>x.group.children[0]
  try {
    a.update(frame(3));b.update(frame(3));c.update(frame(3))
    assert.deepEqual(get(a).instanceMatrix.array,get(b).instanceMatrix.array)
    assert.notDeepEqual(get(a).instanceMatrix.array,get(c).instanceMatrix.array)
    a.update(frame(2));const moving=Array.from(get(a).instanceMatrix.array)
    a.update(frame(5));assert.notDeepEqual(moving,Array.from(get(a).instanceMatrix.array))
    a.update(frame(4,false));const still=Array.from(get(a).instanceMatrix.array)
    a.update(frame(100,false));assert.deepEqual(still,Array.from(get(a).instanceMatrix.array))
    a.update(frame(NaN));assert.ok(get(a).instanceMatrix.array.every(Number.isFinite))
    assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
    assert.equal(make({bounds:{minX:0,maxX:2,minY:0,maxY:NaN}}).group.children.length,0)
    let disposed=0
    for(const resource of [get(a),get(a).geometry,get(a).material,get(a).material.map])resource.addEventListener('dispose',()=>disposed++)
    free(a);assert.equal(disposed,4)
  }finally{free(b);free(c)}
})
