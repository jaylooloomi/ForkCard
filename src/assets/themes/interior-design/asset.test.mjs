// Original rear-scene characterization retained; front heroes are tested in front-heroes-b.test.ts.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const b={mode:'back',width:10,height:6.25,mobile:true,seed:3571,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[b,{...b,mode:'back',bounds:{...b.bounds,maxY:.55}},{...b,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...b,mode:'back',width:6.25,height:10,bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...b,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const geos=new Set(),mats=new Set(),textures=new Set();let draws=0,tris=0
 i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});return{geos,mats,textures,draws,tris}}
function release(i){const v=inspect(i);for(const o of [...v.geos,...v.mats,...v.textures])o.dispose();i.dispose?.()}
const selector=i=>i.group.getObjectByName('interior-design:finish-picker')
const shade=i=>[...inspect(i).mats].find(m=>m.name==='interior-design:lamp-shade')
test('interior room cutaway stays within reserved artwork and mobile budgets',()=>{
 for(const ctx of layouts){
  const i=asset.create(ctx);const s=inspect(i)
  try{assert.ok(s.draws<=75,'draws '+s.draws);if(ctx.mobile)assert.ok(s.tris<=25000,'triangles '+s.tris)
   for(let n=0;n<240;n++){i.update({time:n*.083-4.1,delta:.083,motion:true});let box=new THREE.Box3().setFromObject(i.group,true);let b=ctx.bounds
    assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}))}
   console.log(ctx.mode,ctx.mobile?'mobile':'desktop',s.draws,s.tris)
  }finally{release(i)}
 }
 const invalid=asset.create({...b,bounds:{minX:0,maxX:0,minY:0,maxY:0}});assert.equal(inspect(invalid).draws,0)
})
test('procedural textiles, finish selector and lamp mood are deterministic; low motion and disposal',()=>{
 const i=asset.create(b),ii=asset.create(b),j=asset.create({...b,seed:9831})
 try{
  const t=[...inspect(i).textures].find(x=>x.name==='interior-design:wood')
  assert.equal(t.image.width,128);assert.deepEqual(t.image.data,[...inspect(ii).textures].find(x=>x.name===t.name).image.data);assert.notDeepEqual(t.image.data,[...inspect(j).textures].find(x=>x.name===t.name).image.data)
  i.update({time:2,delta:.1,motion:true});ii.update({time:2,delta:.2,motion:true});assert.equal(selector(i).position.x,selector(ii).position.x);assert.equal(shade(i).emissiveIntensity,shade(ii).emissiveIntensity)
  let samples=[],levels=[]
  for(let n=0;n<100;n++){i.update({time:n*.18,delta:.18,motion:true});samples.push(selector(i).position.x);levels.push(shade(i).emissiveIntensity)}
  assert.ok(Math.max(...samples)-Math.min(...samples)>1);assert.ok(Math.max(...levels)-Math.min(...levels)>.12)
  i.update({time:999,delta:.1,motion:false});assert.equal(selector(i).position.x,.18);assert.equal(shade(i).emissiveIntensity,.23)
  i.update({time:NaN,delta:NaN,motion:true});assert.equal(selector(i).position.x,.18)
  const s=inspect(i);let count=0;for(const o of [...s.geos,...s.mats,...s.textures])o.addEventListener('dispose',()=>count++)
  release(i);assert.equal(count,s.geos.size+s.mats.size+s.textures.size)
 }finally{release(ii);release(j)}
})

