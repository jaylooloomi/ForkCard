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
function inspect(i){
 const geos=new Set(),mats=new Set();let draws=0,triangles=0
 i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);if(o.isMesh)draws++;if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)})
 return {geos,mats,draws,triangles}
}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();i.dispose?.()}
function pose(i){const a=i.group.getObjectByName('pharmacy:blister-pack');const b=i.group.getObjectByName('pharmacy:sample');const c=i.group.getObjectByName('pharmacy:status');return [a.position.y,a.rotation.z,b.position.y,c.scale.x,c.material.emissiveIntensity]}
test('pharmacy reserved layout, bounded animation and mobile budget',()=>{
 for(const ctx of layouts){const i=theme.create(ctx);try{
 const m=inspect(i);assert.ok(m.draws<=75,m.draws);if(ctx.mobile)assert.ok(m.triangles<=25000,m.triangles)
 for(let n=0;n<240;n++){
 i.update({time:n*.087-5,delta:.087,motion:true})
 const b=new THREE.Box3().setFromObject(i.group,true),r=ctx.bounds
 assert.ok(b.min.x>=r.minX-1e-5&&b.max.x<=r.maxX+1e-5&&b.min.y>=r.minY-1e-5&&b.max.y<=r.maxY+1e-5,JSON.stringify({b,r}))
 assert.ok(pose(i).every(Number.isFinite))
 }
 console.log(ctx.mode,ctx.mobile?'mobile':'desktop',m.draws,m.triangles)
 }finally{release(i)}}
 const empty=theme.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}});assert.equal(inspect(empty).draws,0)
})
test('pharmacy deterministic seed, live motion, reduced motion, finite time and resource cleanup',()=>{
 const a=theme.create(base),b=theme.create(base),c=theme.create({...base,seed:999})
 try{
 a.update({time:12.4,delta:.1,motion:true});b.update({time:12.4,delta:9,motion:true})
 assert.deepEqual(pose(a),pose(b));assert.notDeepEqual(pose(a),pose(c))
 const moving=pose(a);a.update({time:13.2,delta:.1,motion:true});assert.notDeepEqual(pose(a),moving)
 a.update({time:123,delta:10,motion:false});const still=pose(a);a.update({time:-1,delta:-1,motion:false});assert.deepEqual(pose(a),still)
 a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(pose(a),still)
 const s=inspect(a);let disposed=0;for(const g of s.geos)g.addEventListener('dispose',()=>disposed++);for(const m of s.mats)m.addEventListener('dispose',()=>disposed++)
 release(a);assert.equal(disposed,s.geos.size+s.mats.size)
 }finally{release(b);release(c)}
})
