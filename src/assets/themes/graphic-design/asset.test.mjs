// Original rear-scene characterization retained; front heroes are tested in front-heroes-b.test.ts.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import graphicDesign from './index.ts'
const base={mode:'back',width:10,height:6.25,mobile:true,seed:7717,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){
 const geos=new Set(),mats=new Set(),textures=new Set();let draws=0,tris=0
 i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}
 if(o.isMesh||o.isLine)draws++;if(o.isMesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)})
 return {geos,mats,textures,draws,tris}
}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();for(const t of s.textures)t.dispose();i.dispose?.()}
const a=i=>i.group.getObjectByName('graphic-design:glyph-a')
const c=i=>i.group.getObjectByName('graphic-design:glyph-c')
test('graphic design miniature fits reserved artwork on each layout with mobile limits',()=>{
 for(const ctx of layouts){
  const i=graphicDesign.create(ctx)
  try{
   const s=inspect(i);assert.ok(s.draws<=75,'draws '+s.draws);if(ctx.mobile)assert.ok(s.tris<=25000,'triangles '+s.tris)
   for(let n=0;n<240;n++){
    i.update({time:n*.083-4.1,delta:.083,motion:true})
    const b=ctx.bounds,box=new THREE.Box3().setFromObject(i.group,true)
    assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}))
   }
   console.log(ctx.mode,ctx.mobile?'mobile':'desktop','draws',s.draws,'triangles',s.tris)
  }finally{release(i)}
 }
 const empty=graphicDesign.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}});assert.equal(inspect(empty).draws,0)
})
test('typographic snap is deterministic, visibly moves and settles for reduced motion',()=>{
 const i=graphicDesign.create(base),ii=graphicDesign.create(base),j=graphicDesign.create({...base,seed:1490})
 try{
  i.update({time:0,delta:.1,motion:true});ii.update({time:0,delta:.2,motion:true})
  assert.deepEqual(a(i).position,a(ii).position);assert.deepEqual(c(i).rotation.toArray(),c(ii).rotation.toArray())
  const samples=[]
  for(let n=0;n<80;n++){i.update({time:n*.12,delta:.12,motion:true});samples.push(a(i).position.x)}
  assert.ok(Math.max(...samples)-Math.min(...samples)>.12)
  const tex=[...inspect(i).textures][0]
  assert.equal(tex.image.width,256);assert.equal(tex.image.height,192)
  assert.deepEqual(tex.image.data,[...inspect(ii).textures][0].image.data)
  assert.notDeepEqual(tex.image.data,[...inspect(j).textures][0].image.data)
  i.update({time:999,delta:.2,motion:false});assert.equal(a(i).position.x,-.73);assert.equal(c(i).position.x,.24)
  i.update({time:NaN,delta:NaN,motion:true});assert.equal(a(i).position.x,-.73)
  const s=inspect(i);let disposed=0
  for(const o of [...s.geos,...s.mats,...s.textures])o.addEventListener('dispose',()=>disposed++)
  release(i);assert.equal(disposed,s.geos.size+s.mats.size+s.textures.size)
 }finally{release(ii);release(j)}
})
