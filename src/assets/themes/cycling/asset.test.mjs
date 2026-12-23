import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const createBack=ctx=>asset.create({...ctx,mode:'back'})
const base={mode:'front',width:10,height:6.25,mobile:true,seed:237,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},
 {...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},
 {...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},
 {...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){
 const geos=new Set(),mats=new Set();let draws=0,triangles=0
 i.group.traverse(o=>{
  if(o.geometry)geos.add(o.geometry)
  if(o.material)for(const m of [].concat(o.material))mats.add(m)
  if(o.isMesh||o.isLine)draws++
  if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
 })
 return {geos,mats,draws,triangles}
}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();i.dispose?.()}
function named(i,n){const o=i.group.getObjectByName('cycling:'+n);assert.ok(o,n);return o}
function pose(i){return ['front-wheel','rear-wheel','crank','rear-cassette','near-pedal','far-pedal'].map(n=>named(i,n).rotation.z)}
test('cycling: real THREE geometry, five safe card layouts and mobile rendering budget',()=>{
 assert.equal(asset.id,'cycling');assert.equal(asset.kind,'theme')
 for(const ctx of layouts){const i=createBack(ctx)
  try{const s=inspect(i);assert.ok(s.draws<=75,s.draws);if(ctx.mobile)assert.ok(s.triangles<=25000,s.triangles)
   let first=pose(i),changed=false
   for(let n=0;n<240;n++){
    i.update({time:n*.09-5,delta:.09,motion:true});i.group.updateMatrixWorld(true)
    const bbox=new THREE.Box3().setFromObject(i.group,true),b=ctx.bounds
    assert.ok(bbox.min.x>=b.minX-1e-5&&bbox.max.x<=b.maxX+1e-5&&bbox.min.y>=b.minY-1e-5&&bbox.max.y<=b.maxY+1e-5,JSON.stringify({bbox,b}))
    if(JSON.stringify(first)!==JSON.stringify(pose(i)))changed=true
   }
   assert.ok(changed)
   console.log(ctx.mode,ctx.mobile?'mobile':'desktop','draws',s.draws,'triangles',s.triangles)
  }finally{release(i)}
 }
 const empty=createBack({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}})
 assert.equal(inspect(empty).draws,0)
})
test('cycling: true tubular/spoked wheel geometry and mechanical drive ratio',()=>{
 const i=createBack(base)
 try{
  assert.ok(named(i,'top-tube').geometry instanceof THREE.CylinderGeometry)
  assert.ok(named(i,'front-tire').geometry instanceof THREE.TorusGeometry)
  assert.ok(named(i,'front-spokes') instanceof THREE.InstancedMesh)
  assert.equal(named(i,'front-spokes').count,24)
  assert.equal(named(i,'rear-spokes').count,24)
  assert.equal(named(i,'chainring-teeth').count,32)
  assert.equal(named(i,'cassette-teeth').count,14)
  const mat=new THREE.Matrix4(),links=named(i,'chain-links')
  links.getMatrixAt(0,mat);const before=mat.clone()
  i.update({time:3.14,delta:.016,motion:true})
  const [f,r,c,s,p1,p2]=pose(i)
  assert.equal(f,r);assert.equal(r,s);assert.ok(Math.abs(c-r*14/32)<1e-9)
  assert.equal(p1,-c);assert.equal(p2,-c)
  links.getMatrixAt(0,mat);assert.notDeepEqual(mat.toArray(),before.toArray())
  i.group.updateMatrixWorld(true)
  const tire=named(i,'front-tire')
  const road=named(i,'road')
  const a=new THREE.Box3().setFromObject(tire,true),b=new THREE.Box3().setFromObject(road,true)
  assert.ok(Math.abs(a.min.y-b.max.y)<.004,`Tire should contact road plane; ${a.min.y-b.max.y}`)
 }finally{release(i)}
})
test('cycling: deterministic seeded pose, reduced motion and exactly once owned resource cleanup',()=>{
 const a=createBack(base),b=createBack(base),c=createBack({...base,seed:921})
 try{
  a.update({time:3.2,delta:.02,motion:true});b.update({time:3.2,delta:100,motion:true});c.update({time:3.2,delta:.02,motion:true})
  assert.deepEqual(pose(a),pose(b));assert.notDeepEqual(pose(a),pose(c))
  a.update({time:18,delta:1,motion:false});const still=pose(a)
  a.update({time:27,delta:2,motion:false});assert.deepEqual(pose(a),still)
  a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(pose(a),still)
  const s=inspect(a);let disposed=0
  for(const g of s.geos)g.addEventListener('dispose',()=>disposed++)
  for(const m of s.mats)m.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,s.geos.size+s.mats.size)
 }finally{release(b);release(c)}
})
