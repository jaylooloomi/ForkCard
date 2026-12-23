import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import lacquer,{lacquerMaps,lacquerEdge} from './index.ts'
const lum=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)
const hex=s=>lum(...s.slice(1).match(/../g).map(s=>parseInt(s,16)))
test('seeded static platelets correlate pigment, normals and roughness/metalness',()=>{
 const a=lacquerMaps(47,true),b=lacquerMaps(47,true),c=lacquerMaps(48,true)
 assert.deepEqual(a,b);assert.notDeepEqual(a.coverage,c.coverage)
 assert.equal(a.size,128);assert.equal(lacquerMaps(47,false).size,256)
 let flecks=0,facets=0,total=0
 for(let i=0;i<a.coverage.length;i++){
   const p=i*4,f=a.coverage[i];total+=f
   assert.ok(f>=0&&f<=1)
   if(f>0.6){flecks++;assert.ok(a.orm[p+2]>130);assert.ok(a.orm[p+1]<96);if(Math.hypot(a.normal[p]-128,a.normal[p+1]-128)>10)facets++}
   if(f===0)assert.ok(a.orm[p+2]<20&&Math.hypot(a.normal[p]-128,a.normal[p+1]-128)<5)
   for(const d of [a.color,a.normal,a.orm])assert.equal(d[p+3],255)
 }
 assert.ok(total>400&&total<6000,total)
 assert.ok(flecks>50&&facets>flecks*.75,[flecks,facets])
 const edge=lacquerEdge(47,true)
 assert.equal(edge.size,64)
 assert.notDeepEqual(edge.data,lacquerEdge(48,true).data)
})
test('actual lacquered dielectric/metal flake physical material, mobile budget and host cleanup',()=>{
 for(const mobile of [true,false])for(const mode of ['front','back']){
  const s=lacquer.create({mode,width:6,height:10,seed:47,mobile}),m=s.surface,e=s.edge
  assert.ok(m instanceof THREE.MeshPhysicalMaterial && e instanceof THREE.MeshPhysicalMaterial)
  assert.equal(m.clearcoat,1);assert.equal(m.clearcoatRoughness,.12);assert.equal(m.transmission,0)
  assert.equal(m.roughnessMap,m.metalnessMap)
  assert.equal(m.map.colorSpace,THREE.SRGBColorSpace)
  assert.equal(m.roughnessMap.colorSpace,THREE.NoColorSpace)
  assert.equal(m.normalMap.colorSpace,THREE.NoColorSpace)
  assert.equal(m.envMap,e.envMap);assert.equal(m.envMap.mapping,THREE.EquirectangularReflectionMapping)
  assert.equal(m.map.image.width,mobile?128:256);assert.equal(e.map.image.width,mobile?64:128)
  assert.ok((hex(s.ink)+.05)/(hex(s.background)+.05)>10)
  assert.ok((hex(s.accent)+.05)/(hex(s.background)+.05)>7)
  const d=m.map.image.data
  for(let i=0;i<d.length;i+=4)assert.ok((hex(s.ink)+.05)/(lum(d[i],d[i+1],d[i+2])+.05)>4.5)
  const all=new Set([m,e,m.map,m.normalMap,m.roughnessMap,m.envMap,e.map])
  const bytes=[...all].filter(r=>r instanceof THREE.Texture).reduce((n,t)=>n+t.image.data.byteLength,0)
  if(mobile)assert.ok(bytes<=256*1024)
  let count=0
  for(const r of all)r.addEventListener('dispose',()=>count++)
  for(const r of all)r.dispose()
  assert.equal(count,7);assert.equal(s.dispose,undefined)
 }
})
