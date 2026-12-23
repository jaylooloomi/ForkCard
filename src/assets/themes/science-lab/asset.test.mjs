import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const createBack=ctx=>theme.create({...ctx,mode:'back'})

const front={mode:'front',width:10,height:6.25,mobile:true,seed:813,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const stages=[front,{...front,mode:'back',bounds:{...front.bounds,maxY:.55}},
 {...front,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},
 {...front,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}}]
function inspect(instance) {
  const geos=new Set(),mats=new Set();let draws=0,tris=0,bubbles
  instance.group.traverse(o=>{
    if(o.geometry) geos.add(o.geometry)
    if(o.material)for(const m of [].concat(o.material))mats.add(m)
    if(o.isMesh||o.isLine)draws++
    if(o.isMesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
    if(o.isInstancedMesh)bubbles=o
  })
  return {geos,mats,draws,tris,bubbles}
}
function release(i) {
  const {geos,mats}=inspect(i)
  for(const g of geos)g.dispose()
  for(const m of mats)m.dispose()
  i.dispose?.()
}
test('science-lab is deterministic, bounded and mobile-efficient',()=>{
  for(const c of stages) {
    const i=createBack(c), summary=inspect(i)
    try {
      assert.equal(summary.bubbles.count,7)
      assert.ok(summary.draws<=75,summary.draws)
      assert.ok(summary.tris<=25000,summary.tris)
      for(let t=-10;t<70;t+=.39){
        i.update({time:t,delta:.39,motion:true})
        summary.bubbles.computeBoundingBox()
        const bbox=new THREE.Box3().setFromObject(i.group,true)
        const {minX,maxX,minY,maxY}=c.bounds
        assert.ok(bbox.min.x>=minX-1e-4&&bbox.max.x<=maxX+1e-4)
        assert.ok(bbox.min.y>=minY-1e-4&&bbox.max.y<=maxY+1e-4)
        const m=new THREE.Matrix4(),pos=new THREE.Vector3(),quat=new THREE.Quaternion(),s=new THREE.Vector3()
        for(let n=0;n<summary.bubbles.count;n++){
          summary.bubbles.getMatrixAt(n,m);m.decompose(pos,quat,s)
          const r=Math.max(s.x,s.y,s.z)
          assert.ok(pos.y-r>=.082-1e-5&&pos.y+r<=.56+1e-5,'bubble stays within liquid')
          assert.ok(Math.hypot(pos.x,pos.z)+r<.329+1e-5,'bubble stays within glass')
        }
      }
    } finally {release(i)}
  }
})
test('science-lab seeded motion, reduced motion, desktop and resource lifecycle',()=>{
  const a=createBack(front),b=createBack({...front}),desktop=createBack({...front,mobile:false})
  const aa=inspect(a),bb=inspect(b),dd=inspect(desktop)
  try{
    assert.equal(dd.bubbles.count,14);assert.ok(dd.draws<=75)
    for(let t=-1;t<40;t+=.47){
      a.update({time:t,delta:1,motion:true});b.update({time:t,delta:.47,motion:true})
      assert.deepEqual(aa.bubbles.instanceMatrix.array,bb.bubbles.instanceMatrix.array)
    }
    a.update({time:12,delta:0,motion:false})
    const resting=aa.bubbles.instanceMatrix.array.slice()
    a.update({time:125,delta:.5,motion:false})
    assert.deepEqual(aa.bubbles.instanceMatrix.array,resting)
    a.update({time:12,delta:.5,motion:true})
    assert.notDeepEqual(aa.bubbles.instanceMatrix.array,resting)
    a.update({time:NaN,delta:.5,motion:true})
    assert.ok(aa.bubbles.instanceMatrix.array.every(Number.isFinite))
    let disposed=0
    for(const geo of aa.geos)geo.addEventListener('dispose',()=>disposed++)
    for(const mat of aa.mats)mat.addEventListener('dispose',()=>disposed++)
    release(a);assert.equal(disposed,aa.geos.size+aa.mats.size)
    console.log('Mobile',aa.draws,aa.tris,'Desktop',dd.draws,dd.tris)
  } finally {release(b);release(desktop)}
  const empty=createBack({...front,bounds:{minX:0,maxX:0,minY:0,maxY:0}})
  assert.equal(inspect(empty).draws,0)
})
