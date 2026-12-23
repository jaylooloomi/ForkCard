// Original rear-scene characterization retained; front heroes are tested in front-heroes-b.test.ts.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const base={mode:'back',width:10,height:6.25,mobile:true,seed:813,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[
 base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},
 {...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},
 {...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},
 {...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}
]
function inspect(i){
 const geos=new Set(),mats=new Set(),textures=new Set(),instances=new Set()
 let draws=0,triangles=0
 i.group.traverse(o=>{
  if(!o.isMesh)return
  draws++;geos.add(o.geometry)
  for(const m of [].concat(o.material)){mats.add(m);for(const x of Object.values(m)) if(x instanceof THREE.Texture)textures.add(x)}
  triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
  if(o.isInstancedMesh)instances.add(o)
 })
 return {geos,mats,textures,instances,draws,triangles}
}
function release(i){
 const a=inspect(i)
 for(const o of a.instances)o.dispose()
 for(const g of a.geos)g.dispose()
 for(const m of a.mats)m.dispose()
 for(const t of a.textures)t.dispose()
 i.dispose?.()
}
test('true cinema equipment, physical assembled geometry and five safe layouts across 1200 sampled frames',()=>{
 for(const c of layouts){
  const i=asset.create(c)
  try{
   const a=inspect(i)
   assert.ok(a.draws<=75,a.draws)
   assert.ok(a.triangles<=(c.mobile?25000:80000),a.triangles)
   assert.equal(a.textures.size,0)
   assert.equal(i.group.getObjectByName('rail-wheels').count,4)
   assert.equal(i.group.getObjectByName('focus-gear-ridges').count,32)
   assert.equal(i.group.getObjectByName('slate-moving-chevron-inlays').count,6)
   assert.equal(i.group.getObjectByName('practical-cooling-fins').count,7)
   assert.ok(i.group.getObjectByName('cinema-optical-front-element').material.isMeshPhysicalMaterial)
   assert.ok([...a.mats].every(m=>!m.emissive||m.emissiveIntensity<=.24||m.emissive.getHex()===0),'no high-intensity practical strobe')
   for(let k=0;k<240;k++){
    i.update({time:k*.17-4,motion:true,delta:.17})
    const box=new THREE.Box3().setFromObject(i.group,true), b=c.bounds
    assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}))
   }
   console.log(c.mode,c.mobile?'mobile':'desktop','draws',a.draws,'triangles',a.triangles)
  } finally{release(i)}
 }
 const empty=asset.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}})
 assert.equal(inspect(empty).draws,0)
})
test('seeded independent dolly, focus and hinged slate motion; steady reduced motion and core disposal',()=>{
 const a=asset.create(base),b=asset.create(base),c=asset.create({...base,seed:76})
 const inspectPose=i=>{
  const d=i.group.getObjectByName('filmmaking:dolly')
  const f=i.group.getObjectByName('filmmaking:focus')
  const s=i.group.getObjectByName('filmmaking:clapper')
  return [d.position.x,f.position.z,s.rotation.z]
 }
 try {
  a.update({time:2,motion:true,delta:.1});b.update({time:2,motion:true,delta:12});c.update({time:2,motion:true,delta:12})
  assert.deepEqual(inspectPose(a),inspectPose(b));assert.notDeepEqual(inspectPose(a),inspectPose(c))
  const old=inspectPose(a);a.update({time:8,motion:true,delta:.1})
  inspectPose(a).forEach((x,i)=>assert.notEqual(x,old[i],'each element should animate'))
  a.update({time:15,motion:false,delta:1});const still=inspectPose(a)
  a.update({time:-1,motion:false,delta:-1});assert.deepEqual(inspectPose(a),still)
  a.update({time:NaN,motion:true,delta:NaN});assert.deepEqual(inspectPose(a),still)
  assert.ok(still.every(Number.isFinite))
  const p=inspect(a);let disposed=0
  for(const set of [p.instances,p.geos,p.mats,p.textures])for(const x of set)x.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,p.instances.size+p.geos.size+p.mats.size+p.textures.size)
 }finally{release(b);release(c)}
})
