import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const ctx={mode:'front',width:10,height:14,seed:813,mobile:true,bounds:{minX:3.4,maxX:4.7,minY:-5.3,maxY:2.5}}
const make=overrides=>asset.create({...ctx,...overrides})
const free=instance=>instance.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}})
test('underwater bubbles budget, deterministic bounded simulation, motion, disposal',()=>{
 const a=make({}),b=make({}),d=make({mobile:false})
 try {
  assert.equal(a.group.children.length,1);assert.equal(a.group.children[0].count,40);assert.equal(d.group.children[0].count,70)
  const mesh=a.group.children[0],mat=new THREE.Matrix4(),position=new THREE.Vector3(),quat=new THREE.Quaternion(),scale=new THREE.Vector3()
  for(let t=-20;t<250;t+=.13){
   a.update({time:t,delta:.13,motion:true});b.update({time:t,delta:.13,motion:true})
   assert.deepEqual(mesh.instanceMatrix.array,b.group.children[0].instanceMatrix.array)
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,mat);mat.decompose(position,quat,scale)
    const rad=Math.max(scale.x,scale.y),eps=1e-5
    assert.ok(position.x-rad>=ctx.bounds.minX-eps);assert.ok(position.x+rad<=ctx.bounds.maxX+eps)
    assert.ok(position.y-rad>=ctx.bounds.minY-eps);assert.ok(position.y+rad<=ctx.bounds.maxY+eps)
    const opacity=mesh.geometry.getAttribute('aVisibility').getX(i);assert.ok(opacity>=0&&opacity<=1&&Number.isFinite(opacity))
   }
  }
  a.update({time:10,delta:0,motion:false});assert.equal(a.group.visible,false)
  a.update({time:12,delta:0,motion:true});assert.equal(a.group.visible,true)
  const empty=make({bounds:{minX:0,maxX:0,minY:0,maxY:0}});assert.equal(empty.group.children.length,0)
  a.update({time:NaN,delta:0,motion:true});assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  assert.equal(mesh.material.depthWrite,false);assert.ok(mesh.geometry.getAttribute('aTint').array.every(v=>Number.isFinite(v)&&v>=0&&v<=1))
  let disposed=0;mesh.geometry.addEventListener('dispose',()=>disposed++);mesh.material.addEventListener('dispose',()=>disposed++);free(a);assert.equal(disposed,2)
 } finally {free(b);free(d)}
})
