import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const base={mode:'front',width:10,height:6.25,seed:5005,mobile:true,bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}}
const layouts=[base,{...base,mobile:false,bounds:{minX:.9,maxX:3.25,minY:-2.85,maxY:-.48}},{...base,mode:'back',mobile:false,bounds:{...base.bounds,maxY:-.7}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,mode:'back',width:6.25,height:10,bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}}]
const find=(i,n)=>i.group.getObjectByName('origami:'+n)
function inspect(i){const geos=new Set(),mats=new Set(),textures=new Set();let draws=0,tris=0;i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});return{geos,mats,textures,draws,tris}}
function release(i){const r=inspect(i);for(const x of [...r.geos,...r.mats,...r.textures])x.dispose();i.dispose?.()}
test('folded triangular paper facets, true hinges, lotus sheets and fine fibres fit reserved hosts',()=>{
 for(const ctx of layouts){const i=asset.create(ctx),d=inspect(i);try{
  assert.equal(i.group.name,'theme:origami')
  const body=find(i,'crane-diamond-body'),left=find(i,'crane-folded-wing-left'),right=find(i,'crane-folded-wing-right')
  assert.equal(body.geometry.attributes.position.count,24);assert.ok(body.material.map.isDataTexture)
  assert.ok(left.geometry.attributes.normal.count>12)
  const norms=left.geometry.attributes.normal;let variants=new Set();for(let j=0;j<norms.count;j++)variants.add([norms.getX(j).toFixed(3),norms.getY(j).toFixed(3),norms.getZ(j).toFixed(3)].join(','));assert.ok(variants.size>=4)
  assert.equal(left.parent,find(i,'wing-hinge-left'));assert.equal(right.parent,find(i,'wing-hinge-right'))
  assert.equal(find(i,'practice-diagonal-fold').parent,find(i,'diagonal-fold-leaf'));assert.equal(find(i,'diagonal-fold-leaf').parent,find(i,'diagonal-fold-hinge'))
  assert.equal(find(i,'folded-lotus').children.length,12)
  assert.ok(d.draws<65&&d.tris<=(ctx.mobile?24000:65000),'draws '+d.draws+' tris '+d.tris)
  console.log(ctx.mode,ctx.mobile?'mobile':'desktop',d.draws,d.tris)
  for(let k=0;k<240;k++){i.update({time:k*.137-4,delta:.137,motion:true});const b=new THREE.Box3().setFromObject(i.group,true)
   assert.ok(b.min.x>=ctx.bounds.minX-1e-5,b.min.x);assert.ok(b.max.x<=ctx.bounds.maxX+1e-5,b.max.x);assert.ok(b.min.y>=ctx.bounds.minY-1e-5,b.min.y);assert.ok(b.max.y<=ctx.bounds.maxY+1e-5,b.max.y)
  }
 }finally{release(i)}}
 assert.equal(inspect(asset.create({...base,bounds:{minX:1,maxX:1,minY:0,maxY:1}})).draws,0)
})
test('seeded fibres, mirrored wing crease rotation, folding origin, reduced motion and resource release',()=>{
 const a=asset.create(base),b=asset.create(base),c=asset.create({...base,seed:18})
 const motion=i=>[find(i,'wing-hinge-left').rotation.z,find(i,'wing-hinge-right').rotation.z,find(i,'diagonal-fold-leaf').rotation.x]
 const tex=i=>find(i,'crane-diamond-body').material.map.image.data
 try{assert.deepEqual(tex(a),tex(b));assert.notDeepEqual(tex(a),tex(c));assert.equal(tex(a).length,96*96*4)
 a.update({time:4.2,delta:.2,motion:true});b.update({time:4.2,delta:.01,motion:true});c.update({time:4.2,delta:.2,motion:true})
 assert.deepEqual(motion(a),motion(b));assert.notDeepEqual(motion(a),motion(c));assert.equal(motion(a)[0],-motion(a)[1])
 a.update({time:7.5,delta:0,motion:true});assert.notDeepEqual(motion(a),motion(b))
 a.update({time:7,delta:.1,motion:false});b.update({time:929,delta:1,motion:false});assert.deepEqual(motion(a),motion(b))
 const r=inspect(a);let n=0;for(const x of [...r.geos,...r.mats,...r.textures])x.addEventListener('dispose',()=>n++);release(a);assert.equal(n,r.geos.size+r.mats.size+r.textures.size)
 }finally{release(b);release(c)}
})
