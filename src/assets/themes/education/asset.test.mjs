// Original rear-scene characterization retained; front heroes are tested in front-heroes-b.test.ts.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import education from './index.ts'
const base={mode:'back',width:10,height:6.25,mobile:true,seed:8047,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){
 const geos=new Set(),mats=new Set(),textures=new Set();let draws=0,tris=0
 i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}
 if(o.isMesh||o.isLine)draws++;if(o.isMesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)})
 return {geos,mats,textures,draws,tris}
}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();for(const t of s.textures)t.dispose();i.dispose?.()}
const globe=i=>i.group.getObjectByName('education:atlas')
const diagram=i=>i.group.getObjectByName('education:chalk-diagram')
const pencil=i=>i.group.getObjectByName('education:chalk-pointer')
test('education physical learning desk stays in safe artwork and QR/text margin',()=>{
 for(const ctx of layouts){
  const i=education.create(ctx)
  try{
   const s=inspect(i);assert.ok(s.draws<=75,'draws '+s.draws);if(ctx.mobile)assert.ok(s.tris<=25000,'triangles '+s.tris)
   for(let n=0;n<240;n++){
    i.update({time:n*.083-4.1,delta:.083,motion:true})
    const b=ctx.bounds,box=new THREE.Box3().setFromObject(i.group,true)
    assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}))
    assert.ok(diagram(i).geometry.drawRange.count>=6)
    assert.ok(diagram(i).geometry.drawRange.count<=diagram(i).geometry.attributes.position.count)
   }
   console.log(ctx.mode,ctx.mobile?'mobile':'desktop','draws',s.draws,'triangles',s.tris)
  }finally{release(i)}
 }
 const empty=education.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}});assert.equal(inspect(empty).draws,0)
})
test('atlas rotation and chalk lesson are deterministic and motion-safe, resources group-owned',()=>{
 const a=education.create(base),b=education.create(base),c=education.create({...base,seed:9121})
 try{
  a.update({time:4.43,delta:.12,motion:true});b.update({time:4.43,delta:.09,motion:true});c.update({time:4.43,delta:.1,motion:true})
  assert.equal(globe(a).rotation.y,globe(b).rotation.y);assert.notEqual(globe(a).rotation.y,globe(c).rotation.y)
  assert.deepEqual(diagram(a).geometry.drawRange,diagram(b).geometry.drawRange)
  assert.deepEqual([...inspect(a).textures][0].image.data,[...inspect(b).textures][0].image.data)
  const start=globe(a).rotation.y
  a.update({time:10.43,delta:.11,motion:true});assert.notEqual(globe(a).rotation.y,start)
  a.update({time:900,delta:1,motion:false});
  assert.equal(diagram(a).geometry.drawRange.count,diagram(a).geometry.attributes.position.count);assert.equal(pencil(a).visible,false)
  const still=globe(a).rotation.y;a.update({time:NaN,delta:NaN,motion:true});assert.equal(globe(a).rotation.y,still)
  const s=inspect(a);assert.equal(s.textures.size,1);assert.equal([...s.textures][0].image.width,256)
  let disposed=0;for(const resource of [...s.geos,...s.mats,...s.textures])resource.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,s.geos.size+s.mats.size+s.textures.size)
 }finally{release(b);release(c)}
})
