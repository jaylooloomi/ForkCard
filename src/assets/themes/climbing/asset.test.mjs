import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const createBack=ctx=>asset.create({...ctx,mode:'back'})
const base={mode:'front',width:10,height:6.25,mobile:true,seed:827,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,mode:'back',width:6.25,height:10,bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,bounds:{minX:.9,maxX:3.25,minY:-2.85,maxY:-.48}}]
function inspect(i){const geos=new Set(),materials=new Set(),textures=new Set(),instances=new Set();let draws=0,tris=0;i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);if(o.isInstancedMesh)instances.add(o)}});return {geos,materials,textures,instances,draws,tris}}
function release(i){const r=inspect(i);for(const x of [...r.geos,...r.materials,...r.textures,...r.instances])x.dispose();i.dispose?.()}
const get=(i,n)=>i.group.getObjectByName('climbing:'+n)
test('real relief, coloured grip routes, articulated miniature robot and flexible rope stay in reserved layout',()=>{
 for(const ctx of layouts){const i=createBack(ctx);const r=inspect(i);try{
  const g=get(i,'faceted-limestone-relief').geometry
  assert.ok(g.attributes.position.count>100);assert.ok(g.attributes.color.count>100);assert.equal(g.attributes.uv.count,g.attributes.position.count);assert.equal(get(i,'faceted-limestone-relief').material.roughnessMap.colorSpace,THREE.NoColorSpace);assert.ok(Math.max(...Array.from({length:g.attributes.position.count},(_,k)=>g.attributes.position.getZ(k)))-Math.min(...Array.from({length:g.attributes.position.count},(_,k)=>g.attributes.position.getZ(k)))>.10)
  assert.equal(get(i,'route-holds-3').isInstancedMesh,true);assert.equal(get(i,'gentle-rope').isInstancedMesh,true)
  assert.ok(get(i,'left-arm-joint').isMesh);assert.ok(get(i,'right-leg-joint').isMesh);assert.ok(r.draws<=70);assert.ok(r.tris<=(ctx.mobile?18000:60000),r.tris)
  console.log(ctx.mode,ctx.mobile?'mobile':'desktop',r.draws,r.tris)
  for(let n=0;n<240;n++){i.update({time:n*.137-3,delta:.137,motion:true});const b=new THREE.Box3().setFromObject(i.group,true);assert.ok(b.min.x>=ctx.bounds.minX-1e-5,b.min.x);assert.ok(b.max.x<=ctx.bounds.maxX+1e-5,b.max.x);assert.ok(b.min.y>=ctx.bounds.minY-1e-5,b.min.y);assert.ok(b.max.y<=ctx.bounds.maxY+1e-5,b.max.y)}
 }finally{release(i)}}
 assert.equal(inspect(createBack({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}})).draws,0)
})
test('seeded relief and deterministic climbing reaches, reduced motion, instance disposal',()=>{
 const a=createBack(base),b=createBack(base),c=createBack({...base,seed:18})
 try {
 const tex=i=>get(i,'faceted-limestone-relief').material.roughnessMap.image.data
 assert.deepEqual(tex(a),tex(b));assert.notDeepEqual(tex(a),tex(c))
 const state=i=>[...get(i,'right-arm-end').position.toArray(),...get(i,'left-leg-end').position.toArray(),...get(i,'robot-chassis').position.toArray(),...get(i,'gentle-rope').instanceMatrix.array]
 a.update({time:5,delta:.2,motion:true});b.update({time:5,delta:.01,motion:true});assert.deepEqual(state(a),state(b));a.update({time:8,delta:0,motion:true});assert.notDeepEqual(state(a),state(b))
 a.update({time:7,delta:0,motion:false});b.update({time:900,delta:.8,motion:false});assert.deepEqual(state(a),state(b));a.update({time:NaN,delta:0,motion:true});assert.deepEqual(state(a),state(b))
 const r=inspect(a),resources=[...r.geos,...r.materials,...r.textures,...r.instances];let disposed=0;resources.forEach(x=>x.addEventListener('dispose',()=>disposed++));release(a);assert.equal(disposed,resources.length)
 }finally{release(b);release(c)}
})

