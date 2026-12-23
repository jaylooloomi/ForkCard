// Original rear-scene characterization retained; front heroes are tested in front-heroes-b.test.ts.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as THREE from 'three'
import asset from './index.ts'

const layouts=[
  {mode:'back',mobile:true,width:6,height:10,bounds:{minX:-2.70,maxX:2.70,minY:-4.3,maxY:-.40}},
  {mode:'back',mobile:true,width:6,height:10,bounds:{minX:-2.70,maxX:1.10,minY:-4.3,maxY:-.40}},
  {mode:'back',mobile:false,width:10,height:6.25,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}},
  {mode:'back',mobile:false,width:10,height:6.25,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.55}},
  {mode:'back',mobile:true,width:5,height:9,bounds:{minX:-2,maxX:-.8,minY:-2,maxY:-.2}}
].map(v=>({...v,seed:1701}))

function budget(g){
  let draws=0,tris=0
  g.traverse(o=>{
    if(o.isMesh){
      draws+=Array.isArray(o.material)?o.material.length:1
      tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)
    }else if(o.isLine)draws++
  })
  return{draws,tris}
}
function snapshot(g){
  g.updateMatrixWorld(true);const a=[];g.traverse(o=>a.push(o.matrixWorld.elements.join(',')));return a.join(';')
}
function dispose(g){
  const r=new Set();g.traverse(o=>{
    if(o.geometry)r.add(o.geometry)
    for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){
      r.add(m)
      for(const v of Object.values(m))if(v?.isTexture)r.add(v)
    }
  })
  const seen=new Set()
  for(const o of r){o.addEventListener('dispose',()=>seen.add(o));o.dispose()}
  assert.equal(r.size,seen.size)
}
test('finance real scene and moving scenario bars fit all reserved card layouts',()=>{
  assert.equal(asset.id,'finance')
  for(const ctx of layouts){
    const a=asset.create(ctx), b=budget(a.group)
    assert.ok(b.draws<=75,JSON.stringify(b))
    if(ctx.mobile)assert.ok(b.tris<25000,JSON.stringify(b))
    for(const name of ['analysis-terminal','allocation-donut','abstract budget signal','planning-bar-sculpture','savings-coin-stacks','handheld-calculator'])assert.ok(a.group.getObjectByName(name),name)
    for(let j=0;j<240;j++){
      a.update({time:j/24,delta:1/24,motion:true});a.group.updateMatrixWorld(true)
      const r=new THREE.Box3().setFromObject(a.group)
      assert.ok(r.min.x>=ctx.bounds.minX-1e-6&&r.max.x<=ctx.bounds.maxX+1e-6,JSON.stringify(r))
      assert.ok(r.min.y>=ctx.bounds.minY-1e-6&&r.max.y<=ctx.bounds.maxY+1e-6,JSON.stringify(r))
    }
    console.log(ctx.mode,ctx.mobile,b)
    dispose(a.group)
  }
})
test('finance seed, motion, reduced motion, nonfinite guard, texture, disposal',()=>{
  const ctx=layouts[0],a=asset.create(ctx),b=asset.create(ctx)
  const bytes=instance=>instance.group.getObjectByName('slate-grain-worktop').material.map.image.data
  assert.deepEqual(bytes(a),bytes(b))
  a.update({time:0,delta:0,motion:false});const still=snapshot(a.group)
  a.update({time:500,delta:.1,motion:false});assert.equal(snapshot(a.group),still)
  a.update({time:Infinity,delta:.1,motion:true});assert.equal(snapshot(a.group),still)
  a.update({time:3,delta:.1,motion:true});b.update({time:3,delta:.8,motion:true})
  assert.equal(snapshot(a.group),snapshot(b.group));assert.notEqual(snapshot(a.group),still)
  const invalid=asset.create({...ctx,bounds:{minX:5,maxX:5,minY:-1,maxY:1}})
  assert.equal(invalid.group.visible,false);assert.equal(budget(invalid.group).draws,0)
  dispose(a.group);dispose(b.group)
})

