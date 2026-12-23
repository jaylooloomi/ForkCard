// Original rear-scene characterization retained; front heroes are tested in front-heroes-b.test.ts.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'

const base={mode:'back',width:10,height:6.25,mobile:true,seed:813,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[
 base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},
 {...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},
 {...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},
 {...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}
]
function inspect(instance){
 const geos=new Set(),mats=new Set();let draws=0,triangles=0
 instance.group.traverse(o=>{
  if(o.geometry)geos.add(o.geometry)
  if(o.material)for(const m of [].concat(o.material))mats.add(m)
  if(o.isMesh||o.isLine)draws++
  if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
 })
 return {geos,mats,draws,triangles}
}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();i.dispose?.()}
const trace=i=>i.group.getObjectByName('medicine:decorative-trace')
const values=i=>Array.from(trace(i).geometry.attributes.position.array)
const indicator=i=>i.group.getObjectByName('medicine:status')
test('medicine geometry, all reserved layouts, mobile resource budget',()=>{
 for(const ctx of layouts){
  const i=theme.create(ctx)
  try{
   const s=inspect(i)
   assert.ok(s.draws<=75,s.draws)
   if(ctx.mobile)assert.ok(s.triangles<=25000,s.triangles)
   for(let n=0;n<240;n++){
    i.update({time:n*.087-5,delta:.087,motion:true})
    const bbox=new THREE.Box3().setFromObject(i.group,true)
    const b=ctx.bounds
    assert.ok(bbox.min.x>=b.minX-1e-5 && bbox.max.x<=b.maxX+1e-5 && bbox.min.y>=b.minY-1e-5 && bbox.max.y<=b.maxY+1e-5,JSON.stringify({bbox,b}))
    assert.ok(values(i).every(Number.isFinite))
    assert.equal(Math.round(values(i)[0]*100),-69)
    assert.equal(Math.round(values(i).at(-3)*100),69)
   }
   console.log(ctx.mode,ctx.mobile?'mobile':'desktop','draws',s.draws,'triangles',s.triangles)
  }finally{release(i)}
 }
 const empty=theme.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}})
 assert.equal(inspect(empty).draws,0)
})
test('medicine seeded waveform, independent updates, motion preference and resource cleanup',()=>{
 const a=theme.create(base),b=theme.create(base),c=theme.create({...base,seed:999})
 try{
  a.update({time:12.4,delta:.1,motion:true});b.update({time:12.4,delta:9,motion:true})
  assert.deepEqual(values(a),values(b))
  assert.notDeepEqual(values(a),values(c))
  const active=values(a)
  a.update({time:13.2,delta:.1,motion:true})
  assert.notDeepEqual(values(a),active)
  a.update({time:121,delta:10,motion:false})
  const still=values(a),rest=indicator(a).scale.toArray(),em=indicator(a).material.emissiveIntensity
  a.update({time:-1,delta:-1,motion:false})
  assert.deepEqual(values(a),still);assert.deepEqual(indicator(a).scale.toArray(),rest);assert.equal(indicator(a).material.emissiveIntensity,em)
  a.update({time:NaN,delta:NaN,motion:true})
  assert.deepEqual(values(a),still)
  const s=inspect(a);let disposed=0
  for(const g of s.geos)g.addEventListener('dispose',()=>disposed++)
  for(const m of s.mats)m.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,s.geos.size+s.mats.size)
 }finally{release(b);release(c)}
})

