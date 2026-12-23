import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
import {artworkBounds,disposeArt} from '../../runtime.ts'
const base={mode:'front',width:10,height:6.25,seed:375,mobile:true,bounds:artworkBounds('front','theme',true)}
const contexts=[...['front','back'].flatMap(mode=>[true,false].map(mobile=>({...base,mode,mobile,bounds:artworkBounds(mode,'theme',mobile)}))),{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const gs=new Set(),ms=new Set(),ts=new Set();let draws=0,triangles=0;i.group.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){ms.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)ts.add(v)}if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});return{gs,ms,ts,draws,triangles}}
const poses=i=>['neck-root','head-joint','tail-root','tail-tip','leg-upper-0','leg-lower-0','leg-upper-1','leg-lower-1'].map(n=>{const o=i.group.getObjectByName('dinosaurs:'+n);assert.ok(o,n);return[...o.position.toArray(),...o.rotation.toArray().slice(0,3)]})
test('dinosaurs: original sculpted anatomy, moving joints, host-safe bounds and mobile geometry budget',()=>{
 assert.equal(asset.id,'dinosaurs');assert.equal(asset.kind,'theme')
 for(const c of contexts){const i=asset.create(c)
 try{const r=inspect(i);assert.ok(r.draws<=75,r.draws);if(c.mobile)assert.ok(r.triangles<=25000,r.triangles)
 const net=i.group.getObjectByName('dinosaurs:sculpted-neck').geometry;assert.ok(net.attributes.position.count>200);assert.ok(net.attributes.normal.array.every(Number.isFinite))
 assert.ok(i.group.getObjectByName('dinosaurs:tail-tip-surface').geometry.attributes.position.count>100)
 let old=poses(i),changes=Array(old.length).fill(false)
 for(let k=0;k<240;k++){i.update({time:k*.097-7,delta:.097,motion:true});const box=new THREE.Box3().setFromObject(i.group,true),b=c.bounds
 assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}))
 const a=poses(i);for(let j=0;j<a.length;j++){assert.ok(a[j].every(Number.isFinite));if(JSON.stringify(a[j])!==JSON.stringify(old[j]))changes[j]=true}}
 assert.ok(changes.every(Boolean),'all separate anatomical hinges animated')
 assert.ok([...r.ts].some(t=>t.name==='dinosaurs:skin-color'));assert.ok([...r.ts].some(t=>t.name==='dinosaurs:skin-relief'))
 console.log(c.mode,c.mobile?'mobile':'desktop',r.draws,r.triangles)
 }finally{disposeArt(i.group)}}
 assert.equal(inspect(asset.create({...base,bounds:{minX:1,maxX:1,minY:1,maxY:1}})).draws,0)
})
test('dinosaurs: deterministic procedural skin, bounded texture, reduced-motion and exact-once host disposal',()=>{
 const a=asset.create(base),b=asset.create(base),c=asset.create({...base,seed:1944})
 try{
 const f={time:2.98,delta:.01,motion:true};a.update(f);b.update({...f,delta:226});c.update(f);assert.deepEqual(poses(a),poses(b));assert.notDeepEqual(poses(a),poses(c))
 const skin=i=>i.group.getObjectByName('dinosaurs:body').material
 assert.deepEqual(skin(a).map.image.data,skin(b).map.image.data);assert.notDeepEqual(skin(a).map.image.data,skin(c).map.image.data)
 const data=skin(a).bumpMap.image.data;assert.ok(new Set(data).size>20);assert.ok(skin(a).map.image.width<=128)
 a.update({time:7,delta:1,motion:false});const still=poses(a);a.update({time:90,delta:2,motion:false});assert.deepEqual(poses(a),still);a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(poses(a),still)
 const r=inspect(a),all=[...r.gs,...r.ms,...r.ts],counts=new Map()
 for(const item of all){counts.set(item,0);item.addEventListener('dispose',()=>counts.set(item,counts.get(item)+1))}
 disposeArt(a.group);assert.ok(all.length>=20);assert.ok([...counts.values()].every(n=>n===1))
 }finally{disposeArt(b.group);disposeArt(c.group)}
})

