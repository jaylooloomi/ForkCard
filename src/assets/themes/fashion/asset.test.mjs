import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import fashion from './index.ts'
const base={mode:'front',width:10,height:6.25,mobile:true,seed:8047,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){
 const gs=new Set(),ms=new Set();let draws=0,tris=0
 i.group.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material))ms.add(m)
 if(o.isMesh||o.isLine)draws++;if(o.isMesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)})
 return {gs,ms,draws,tris}
}
function release(i){const s=inspect(i);for(const g of s.gs)g.dispose();for(const m of s.ms)m.dispose();i.dispose?.()}
test('fashion scene stays within reserved artwork area and mobile geometry budget',()=>{
 for(const ctx of layouts){
  const i=fashion.create(ctx)
  try{const s=inspect(i);assert.ok(s.draws<=75,'draws '+s.draws);if(ctx.mobile)assert.ok(s.tris<=25000,'triangles '+s.tris)
  for(let n=0;n<240;n++){i.update({time:n*.089-4.1,delta:.089,motion:true});const b=ctx.bounds,box=new THREE.Box3().setFromObject(i.group,true)
   assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}))
  }console.log(ctx.mode,ctx.mobile?'mobile':'desktop','draws',s.draws,'triangles',s.tris)
  }finally{release(i)}
 }
 const empty=fashion.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}});assert.equal(inspect(empty).draws,0)
})
test('tailored pleats have actual mesh depth, fitting pose deterministic and reduced-motion safe',()=>{
 const a=fashion.create(base),b=fashion.create(base),c=fashion.create({...base,seed:9121})
 const form=i=>i.group.getObjectByName('fashion:dress-form'),skirt=i=>i.group.getObjectByName('fashion:pleated-skirt')
 try{const s=skirt(a).children[0],p=s.geometry.attributes.position
  assert.ok(p.count>100);assert.ok(s.geometry.index.count>400)
  const r0=Math.hypot(p.getX(0),p.getZ(0)),r1=Math.hypot(p.getX(1),p.getZ(1));assert.ok(Math.abs(r0-r1)>.01)
  a.update({time:4.43,delta:.12,motion:true});b.update({time:4.43,delta:.09,motion:true});c.update({time:4.43,delta:.1,motion:true})
  assert.equal(form(a).rotation.y,form(b).rotation.y);assert.notEqual(form(a).rotation.y,form(c).rotation.y)
  assert.equal(skirt(a).rotation.y,skirt(b).rotation.y)
  const start=form(a).rotation.y;a.update({time:10.43,delta:.11,motion:true});assert.notEqual(form(a).rotation.y,start)
  a.update({time:900,delta:1,motion:false});const still=form(a).rotation.y;const hem=skirt(a).rotation.y
  a.update({time:NaN,delta:NaN,motion:true});assert.equal(form(a).rotation.y,still);assert.equal(skirt(a).rotation.y,hem)
  const d=inspect(a);let disposed=0;for(const r of [...d.gs,...d.ms])r.addEventListener('dispose',()=>disposed++);release(a);assert.equal(disposed,d.gs.size+d.ms.size)
 }finally{release(b);release(c)}
})

