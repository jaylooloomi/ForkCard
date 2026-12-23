import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import soft,{softTouchMaps} from './index.ts'
import {disposeArt} from '../../runtime.ts'
const lum=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
const fromHex=h=>lum(...h.slice(1).match(/../g).map(x=>parseInt(x,16)))
test('repeatable non-woven microscopic coating and distinct dark compressed paper core',()=>{
 const a=softTouchMaps(35,true),b=softTouchMaps(35,true),c=softTouchMaps(36,true),e=softTouchMaps(35,true,true),d=softTouchMaps(35,false)
 assert.deepEqual(a,b);assert.notDeepEqual(a.normal,c.normal);assert.notDeepEqual(a.color,c.color)
 assert.equal(a.size,128);assert.equal(e.size,64);assert.equal(d.size,256)
 let min=255,max=0,normal=0,lo=255,hi=0,sm=0,mr=0,cov=0,coh=0,sh=0
 for(let k=0;k<a.heights.length;k++){
   const i=k*4,r=a.color[i],g=a.color[i+1],bl=a.color[i+2],v=a.roughness[i],z=a.beads[k]
   assert.equal(a.color[i+3],255);assert.equal(a.roughness[i+3],255)
   assert.ok((lum(241,241,235)+.05)/(lum(r,g,bl)+.05)>10)
   assert.ok(a.normal[i+2]>=252 && a.normal[i+3]===255)
   min=Math.min(min,r);max=Math.max(max,r);normal+=a.normal[i]!==128||a.normal[i+1]!==128
   lo=Math.min(lo,v);hi=Math.max(hi,v);sm+=z;mr+=v;cov+=z*v;sh+=a.heights[k];coh+=z*a.heights[k]
 }
 const n=a.heights.length
 assert.ok(min>=20&&max<=48&&max-min>7);assert.ok(lo>221&&hi<250&&hi-lo>9)
 assert.ok(normal>n*.65);assert.ok(cov/n-sm*mr/n/n<-.2);assert.ok(coh/n-sm*sh/n/n>.005)
 let gx=0,gy=0
 for(let y=0;y<a.size;y++)for(let x=0;x<a.size;x++){
 const v=a.heights[y*a.size+x];gx+=Math.abs(v-a.heights[y*a.size+(x+1)%a.size]);gy+=Math.abs(v-a.heights[((y+1)%a.size)*a.size+x])
 }
 assert.ok(gx/gy>.85&&gx/gy<1.15,'isotropic coating without directional textile weave')
 let rowContrast=0
 for(let y=0;y<e.size;y++){
 let val=0;for(let x=0;x<e.size;x++)val+=e.color[(y*e.size+x)*4]
 rowContrast=Math.max(rowContrast,val/e.size)
 }
 assert.ok(rowContrast>34)
})
test('physical anti-reflective dielectric coating, layered edge, safe mobile map sizes, high-contrast CSS and disposal',()=>{
 const ctx={mode:'front',width:10,height:6.25,seed:35,mobile:true}
 for(const m of [soft.create(ctx),soft.create({...ctx,mobile:false,mode:'back'})]){
 const {surface:s,edge:e}=m
 assert.equal(soft.kind,'material');assert.equal(soft.id,'soft-touch-black')
 assert.ok(s instanceof THREE.MeshPhysicalMaterial && e instanceof THREE.MeshPhysicalMaterial)
 assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(s.clearcoat,0);assert.equal(s.roughness,1)
 assert.ok(s.specularIntensity<.2 && s.sheen>.1 && s.sheenRoughness>.9)
 assert.notEqual(s.map,e.map);assert.equal(s.map.colorSpace,THREE.SRGBColorSpace);assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace)
 assert.ok((fromHex(m.ink)+.05)/(fromHex(m.background)+.05)>10)
 assert.ok((fromHex(m.accent)+.05)/(fromHex(m.background)+.05)>7)
 assert.equal(m.dispose,undefined)
 const owned=[s,e,s.map,e.map,s.normalMap,e.normalMap,s.roughnessMap,e.roughnessMap]
 const dispose=new Map();for(const obj of owned)obj.addEventListener('dispose',()=>dispose.set(obj,(dispose.get(obj)||0)+1))
 assert.equal(s.map.image.width===128?owned.slice(2).reduce((n,t)=>n+t.image.data.byteLength,0):0,s.map.image.width===128?245760:0)
 disposeArt(new THREE.Group(),[s,e])
 assert.equal(dispose.size,8);assert.ok([...dispose.values()].every(x=>x===1))
 }
})

