import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
import {artworkBounds,disposeArt} from '../../runtime.ts'
const base={mode:'front',width:10,height:6.25,seed:375,mobile:true,bounds:artworkBounds('front','theme',true)}
const contexts=[...['front','back'].flatMap(mode=>[true,false].map(mobile=>({...base,mode,mobile,bounds:artworkBounds(mode,'theme',mobile)}))),{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const gs=new Set(),ms=new Set(),ts=new Set();let draws=0,triangles=0;i.group.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){ms.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)ts.add(v)}if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});return{gs,ms,ts,draws,triangles}}
const pose=i=>i.group.children.flatMap(r=>r.children.filter(o=>o.name.startsWith('ocean:fish:')).map(o=>[...o.position.toArray(),...o.rotation.toArray().slice(0,3),o.children.find(o=>o.name.startsWith('ocean:tail:')).rotation.y]))
test('ocean: true closed fish meshes, animated school, all host-safe layouts, mobile rendering budget',()=>{
 assert.equal(asset.kind,'theme');assert.equal(asset.id,'ocean')
 for(const c of contexts){const i=asset.create(c);try{
 const v=inspect(i);assert.ok(v.draws<=75,v.draws);if(c.mobile)assert.ok(v.triangles<=25000,v.triangles)
 assert.equal(pose(i).length,c.mobile?4:5)
 let prev=JSON.stringify(pose(i)),changed=false
 for(let j=0;j<240;j++){i.update({time:j*.093-7,delta:.093,motion:true});const box=new THREE.Box3().setFromObject(i.group,true),b=c.bounds;assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}));if(prev!==JSON.stringify(pose(i)))changed=true}
 assert.ok(changed)
 const g=i.group.getObjectByName('ocean:fish-body').geometry,normal=g.attributes.normal;let mid=Math.floor((c.mobile?12:22)/2)*((c.mobile?12:20)+1)
 assert.ok(normal.getY(mid)>.6,'dorsal outward normal')
 assert.ok(g.attributes.position.count>100);assert.ok(i.group.getObjectByName('ocean:peach-coral').geometry.attributes.position.count>200)
 console.log(c.mode,c.mobile?'mobile':'desktop',v.draws,v.triangles)
 }finally{disposeArt(i.group)}}
 assert.equal(inspect(asset.create({...base,bounds:{minX:1,maxX:1,minY:1,maxY:1}})).draws,0)
})
test('ocean: deterministic seeded fish/grass, reduced motion and host-owned exact-once disposal',()=>{
 const a=asset.create(base),b=asset.create(base),c=asset.create({...base,seed:1944}),frame={time:2.98,delta:.01,motion:true}
 try{a.update(frame);b.update({...frame,delta:99});c.update(frame);assert.deepEqual(pose(a),pose(b));assert.notDeepEqual(pose(a),pose(c))
 a.update({time:8,delta:0,motion:false});const p=pose(a);a.update({time:90,delta:4,motion:false});assert.deepEqual(pose(a),p);a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(pose(a),p)
 const resources=inspect(a),all=[...resources.gs,...resources.ms,...resources.ts],counts=new Map()
 for(const e of all){counts.set(e,0);e.addEventListener('dispose',()=>counts.set(e,counts.get(e)+1))}
 disposeArt(a.group);assert.ok(all.length>15);assert.ok([...counts.values()].every(n=>n===1))
 }finally{disposeArt(b.group);disposeArt(c.group)}
})

