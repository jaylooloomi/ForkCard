// Original rear-scene characterization retained; front heroes are tested in front-heroes-b.test.ts.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const base={mode:'back',width:10,height:6.25,mobile:true,seed:813,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},
 {...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},
 {...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},
 {...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(instance){const geos=new Set(),mats=new Set();let draws=0,triangles=0;instance.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});return {geos,mats,draws,triangles}}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();i.dispose?.()}
const pose=i=>[i.group.getObjectByName('dentistry:teaching-model').rotation.y,i.group.getObjectByName('dentistry:crown').rotation.y,i.group.getObjectByName('dentistry:exam-lamp').parent.rotation.y]
test('patient-free original geometry; mobile draw and triangle budget; every sampled pose stays within reserved artwork',()=>{
 for(const ctx of layouts){const i=theme.create(ctx);try{
 const s=inspect(i);assert.ok(s.draws<=75,s.draws);if(ctx.mobile)assert.ok(s.triangles<=25000,s.triangles)
 for(let n=0;n<240;n++){i.update({time:n*.087-5,delta:.087,motion:true});const box=new THREE.Box3().setFromObject(i.group,true);const b=ctx.bounds;assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}));assert.ok(pose(i).every(Number.isFinite))}
 console.log(ctx.mode,ctx.mobile?'mobile':'desktop',s.draws,'draws',s.triangles,'triangles')
 }finally{release(i)}}
 assert.equal(inspect(theme.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}})).draws,0)
})
test('deterministic animation, distinct seeds, reduced motion, invalid time and resource release',()=>{
 const a=theme.create(base),b=theme.create(base),c=theme.create({...base,seed:999})
 try{a.update({time:12.4,delta:.1,motion:true});b.update({time:12.4,delta:9,motion:true});c.update({time:12.4,delta:.1,motion:true});assert.deepEqual(pose(a),pose(b));assert.notDeepEqual(pose(a),pose(c))
 const active=pose(a);a.update({time:13.2,delta:.1,motion:true});assert.notDeepEqual(pose(a),active)
 a.update({time:121,delta:10,motion:false});const still=pose(a);a.update({time:-1,delta:-1,motion:false});assert.deepEqual(pose(a),still);a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(pose(a),still)
 const s=inspect(a);let disposed=0;for(const g of s.geos)g.addEventListener('dispose',()=>disposed++);for(const m of s.mats)m.addEventListener('dispose',()=>disposed++);release(a);assert.equal(disposed,s.geos.size+s.mats.size)
 }finally{release(b);release(c)}
})
