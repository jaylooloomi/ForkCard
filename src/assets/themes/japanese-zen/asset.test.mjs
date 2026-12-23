import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const base={mode:'front',width:10,height:6.25,seed:4805,mobile:true,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,mode:'back',width:6.25,height:10,bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
const find=(i,n)=>i.group.getObjectByName('zen:'+n)
function inspect(i){const geos=new Set(),mats=new Set(),textures=new Set();let draws=0,tris=0;i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});return{geos,mats,textures,draws,tris}}
function release(i){const r=inspect(i);for(const x of [...r.geos,...r.mats,...r.textures])x.dispose();i.dispose?.()}
test('actual raked sand relief, sculpted asymmetric stones, curved timber shelter and living bamboo fit reserved hosts',()=>{
 for(const ctx of layouts){const i=asset.create(ctx),d=inspect(i);try{
  assert.equal(i.group.name,'theme:japanese-zen')
  const g=find(i,'raked-sand-relief').geometry,p=g.attributes.position
  assert.ok(g.index.count>900); let low=Infinity,high=-Infinity;for(let j=0;j<p.count;j++){low=Math.min(low,p.getY(j));high=Math.max(high,p.getY(j))}assert.ok(high-low>.025)
  assert.ok(find(i,'sand-bed').material.map.isDataTexture)
  assert.equal(find(i,'timber-posts').count,4);assert.ok(find(i,'curved-roof').geometry.index.count>600)
  for(let n=0;n<3;n++)assert.ok(find(i,'stone-'+n).geometry.attributes.color)
  assert.equal(find(i,'bamboo-leaves').count,25)
  assert.ok(d.draws<70,'draws '+d.draws);assert.ok(d.tris<=(ctx.mobile?24000:65000),'tris '+d.tris)
  console.log(ctx.mode,ctx.mobile?'mobile':'desktop',d.draws,d.tris)
  for(let k=0;k<240;k++){i.update({time:k*.137-4,delta:.137,motion:true});const b=new THREE.Box3().setFromObject(i.group,true)
   assert.ok(b.min.x>=ctx.bounds.minX-1e-5,b.min.x);assert.ok(b.max.x<=ctx.bounds.maxX+1e-5,b.max.x);assert.ok(b.min.y>=ctx.bounds.minY-1e-5,b.min.y);assert.ok(b.max.y<=ctx.bounds.maxY+1e-5,b.max.y)
  }
 }finally{release(i)}}
 assert.equal(inspect(asset.create({...base,bounds:{minX:1,maxX:1,minY:0,maxY:1}})).draws,0)
})
test('seeded material, stone profiles and bamboo animation are deterministic, motion freezes, resources release once',()=>{
 const a=asset.create(base),b=asset.create(base),c=asset.create({...base,seed:18})
 const motion=i=>[find(i,'bamboo-grove').rotation.x,find(i,'bamboo-grove').rotation.z]
 const tex=i=>find(i,'sand-bed').material.map.image.data
 try{assert.deepEqual(tex(a),tex(b));assert.notDeepEqual(tex(a),tex(c))
 assert.deepEqual(find(a,'stone-0').geometry.attributes.position.array,find(b,'stone-0').geometry.attributes.position.array)
 a.update({time:4.2,delta:.2,motion:true});b.update({time:4.2,delta:.01,motion:true});c.update({time:4.2,delta:.2,motion:true});assert.deepEqual(motion(a),motion(b));assert.notDeepEqual(motion(a),motion(c))
 a.update({time:7.5,delta:0,motion:true});assert.notDeepEqual(motion(a),motion(b))
 a.update({time:7,delta:.1,motion:false});b.update({time:929,delta:1,motion:false});assert.deepEqual(motion(a),motion(b))
 const r=inspect(a);let n=0;for(const x of [...r.geos,...r.mats,...r.textures])x.addEventListener('dispose',()=>n++);release(a);assert.equal(n,r.geos.size+r.mats.size+r.textures.size)
 }finally{release(b);release(c)}
})
