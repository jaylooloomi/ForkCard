import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const base={mode:'front',width:10,height:6.25,mobile:true,seed:813,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},
 {...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},
 {...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},
 {...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const geos=new Set(),mats=new Set();let draws=0,triangles=0
 i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);if(o.isMesh||o.isLine)draws++;if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)})
 return {geos,mats,draws,triangles}}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();i.dispose?.()}
const keys=i=>i.group.getObjectByName('music:white-keys')
function matrix(o,n=0){const m=new THREE.Matrix4();o.getMatrixAt(n,m);return m.toArray()}
test('music authentic 3D keyboard, strings, safe bounds and mobile budget',()=>{
 for(const ctx of layouts){const i=theme.create(ctx);try{
 const s=inspect(i);assert.ok(s.draws<=80,s.draws);if(ctx.mobile)assert.ok(s.triangles<=25000,s.triangles)
 assert.equal(keys(i).count,14);assert.equal(i.group.getObjectByName('music:black-keys').count,10)
 assert.equal(i.group.getObjectByName('music:guitar-strings').count,6)
 for(let n=0;n<240;n++){
  i.update({time:n*.087-4,delta:.087,motion:true})
  const box=new THREE.Box3().setFromObject(i.group,true),b=ctx.bounds
  assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}))
 }
 console.log(ctx.mode,ctx.mobile?'mobile':'desktop','draws',s.draws,'triangles',s.triangles)
 }finally{release(i)}}
 const empty=theme.create({...base,bounds:{minX:0,minY:0,maxX:0,maxY:0}});assert.equal(inspect(empty).draws,0)
})
test('deterministic animated keys and meters, reduced-motion freeze and core disposal',()=>{
 const a=theme.create(base),b=theme.create(base),c=theme.create({...base,seed:999});try {
 a.update({time:1.4,delta:.1,motion:true});b.update({time:1.4,delta:9,motion:true});c.update({time:1.4,delta:.1,motion:true})
 assert.deepEqual(matrix(keys(a)),matrix(keys(b)));assert.notDeepEqual(matrix(a.group.getObjectByName('music:meters')),matrix(c.group.getObjectByName('music:meters')))
 const before=matrix(keys(a));a.update({time:4.2,delta:.1,motion:true});assert.notDeepEqual(matrix(keys(a)),before)
 const held=matrix(keys(a));a.update({time:121,delta:10,motion:false});assert.deepEqual(matrix(keys(a)),held)
 a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(matrix(keys(a)),held)
 const s=inspect(a);let n=0;for(const g of s.geos)g.addEventListener('dispose',()=>n++);for(const m of s.mats)m.addEventListener('dispose',()=>n++);release(a);assert.equal(n,s.geos.size+s.mats.size)
 }finally{release(b);release(c)}
});
