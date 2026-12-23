import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const createBack=ctx=>asset.create({...ctx,mode:'back'})
import {artworkBounds,disposeArt} from '../../runtime.ts'
const base={mode:'front',width:10,height:6.25,seed:46,mobile:true,bounds:artworkBounds('front','theme',true)}
const contexts=[...['front','back'].flatMap(mode=>[true,false].map(mobile=>({...base,mode,mobile,bounds:artworkBounds(mode,'theme',mobile)}))),{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const gs=new Set(),ms=new Set(),ts=new Set();let draws=0,triangles=0;i.group.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){ms.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)ts.add(v)}if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});return{gs,ms,ts,draws,triangles}}
const pose=i=>['courier','arm--1','arm-1','leg--1','leg-1'].map(n=>{const o=i.group.getObjectByName('cyberpunk:'+n);assert.ok(o,n);return[...o.position.toArray(),...o.rotation.toArray().slice(0,3)]})
test('cyberpunk: layered PBR facades, actual articulated courier, safe animated geometry across five host layouts',()=>{
 assert.equal(asset.id,'cyberpunk');assert.equal(asset.kind,'theme')
 for(const c of contexts){const i=createBack(c)
 try{const r=inspect(i);assert.ok(r.draws<=75,r.draws);if(c.mobile)assert.ok(r.triangles<=25000,r.triangles)
 let old=pose(i),changes=Array(old.length).fill(false)
 for(let k=0;k<240;k++){i.update({time:k*.097-7,delta:.097,motion:true});const box=new THREE.Box3().setFromObject(i.group,true),b=c.bounds
 assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}))
 const a=pose(i);for(let j=0;j<a.length;j++){assert.ok(a[j].every(Number.isFinite));if(JSON.stringify(a[j])!==JSON.stringify(old[j]))changes[j]=true}}
 assert.ok(changes.every(Boolean),'courier body and four joint poses vary')
 assert.ok(i.group.getObjectByName('cyberpunk:window-bank-1').isInstancedMesh)
 assert.ok(i.group.getObjectByName('cyberpunk:fine-rain').isInstancedMesh)
 console.log(c.mode,c.mobile?'mobile':'desktop',r.draws,r.triangles)
 }finally{disposeArt(i.group)}}
 assert.equal(inspect(createBack({...base,bounds:{minX:1,maxX:1,minY:1,maxY:1}})).draws,0)
})
test('cyberpunk: deterministic procedural brick/wetness, bounded texture, reduced-motion and exact-once disposal',()=>{
 const a=createBack(base),b=createBack(base),c=createBack({...base,seed:116})
 try{
 const f={time:2.98,delta:.01,motion:true};a.update(f);b.update({...f,delta:226});c.update(f);assert.deepEqual(pose(a),pose(b));assert.notDeepEqual(pose(a),pose(c))
 const pavement=i=>i.group.getObjectByName('cyberpunk:rain-slick-pavement').material
 assert.deepEqual(pavement(a).map.image.data,pavement(b).map.image.data);assert.notDeepEqual(pavement(a).map.image.data,pavement(c).map.image.data)
 assert.ok(new Set(pavement(a).roughnessMap.image.data).size>70);assert.ok(pavement(a).map.image.width<=128)
 a.update({time:7,delta:1,motion:false});const still=pose(a);a.update({time:90,delta:2,motion:false});assert.deepEqual(pose(a),still);a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(pose(a),still)
 const r=inspect(a),all=[...r.gs,...r.ms,...r.ts],counts=new Map()
 for(const item of all){counts.set(item,0);item.addEventListener('dispose',()=>counts.set(item,counts.get(item)+1))}
 disposeArt(a.group);assert.ok(all.length>=14);assert.ok([...counts.values()].every(n=>n===1))
 }finally{disposeArt(b.group);disposeArt(c.group)}
})
