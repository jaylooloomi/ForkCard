import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import velvet,{velvetMaps} from './index.ts'
const lum=(r,g,b)=>[r,g,b].map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
const hex=s=>s.slice(1).match(/../g).map(x=>parseInt(x,16))
test('upright velvet pile, broad directional brush swathes and distinct fluffy edge',()=>{
 const a=velvetMaps(36,true),b=velvetMaps(36,true),c=velvetMaps(37,true),e=velvetMaps(36,true,true),d=velvetMaps(36,false)
 assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
 let lo=255,hi=0,normalCount=0,contrast=Infinity,brushLo=1,brushHi=0
 const n=a.size*a.size
 let sx=0,sy=0,sxy=0
 for(let i=0;i<n;i++){
   const p=i*4,r=a.color[p],g=a.color[p+1],b=a.color[p+2]
   assert.ok(r>b&&b>g);assert.ok(r<112);assert.equal(a.color[p+3],255)
   lo=Math.min(lo,r);hi=Math.max(hi,r);brushLo=Math.min(brushLo,a.brush[i]);brushHi=Math.max(brushHi,a.brush[i])
   normalCount+=a.normal[p]!==128||a.normal[p+1]!==128
   contrast=Math.min(contrast,(lum(...hex('#fff3e0'))+.05)/(lum(r,g,b)+.05),(lum(...hex('#ecd5a7'))+.05)/(lum(r,g,b)+.05))
   sx+=a.brush[i];sy+=r;sxy+=a.brush[i]*r
 }
 assert.ok(hi-lo>26&&hi-lo<57,{lo,hi});assert.ok(brushHi-brushLo>.7);assert.ok(sxy/n-(sx/n)*(sy/n)>1)
 assert.ok(normalCount>n*.48,{normalCount,n});assert.ok(contrast>7,{contrast})
 assert.notDeepEqual(a.normal,e.normal)
})
test('physical cloth sheen, matte body, palette and resource ownership',()=>{
 const ctx={mode:'front',width:10,height:6.25,seed:36,mobile:true}
 const m=velvet.create(ctx),d=velvet.create({...ctx,mobile:false})
 assert.equal(velvet.kind,'material');assert.equal(velvet.id,'velvet')
 for(const {surface:s,edge:e,ink,accent,background,dispose} of [m,d]){
   assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
   assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(s.clearcoat,0)
   assert.ok(s.sheen>.85&&s.sheenRoughness<.65);assert.ok(e.sheen<s.sheen&&e.sheenRoughness>s.sheenRoughness)
   assert.notEqual(s.map,e.map);assert.equal(s.map.colorSpace,THREE.SRGBColorSpace)
   assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(s.roughnessMap.colorSpace,THREE.NoColorSpace)
   assert.ok((lum(...hex(ink))+.05)/(lum(...hex(background))+.05)>7)
   assert.ok((lum(...hex(accent))+.05)/(lum(...hex(background))+.05)>7)
   assert.equal(dispose,undefined)
   assert.equal(s.map.minFilter,THREE.LinearMipmapLinearFilter)
   const resources=new Set([s,e,s.map,s.normalMap,s.roughnessMap,e.map,e.normalMap,e.roughnessMap]);let count=0
   for(const x of resources)x.addEventListener('dispose',()=>count++)
   for(const x of resources)x.dispose();assert.equal(count,8)
 }
 assert.equal(m.surface.map.image.width,128);assert.equal(d.surface.map.image.width,256)
 assert.equal(m.edge.map.image.width,64);assert.equal(d.edge.map.image.width,128)
})
