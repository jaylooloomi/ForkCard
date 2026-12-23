import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import foil,{foilMaps,foilEdge} from './index.ts'
const lum=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)
const hex=s=>lum(...s.slice(1).match(/../g).map(s=>parseInt(s,16)))
test('seeded embossed grating, neutral albedo, physical film and tangent field',()=>{
 const a=foilMaps(46,true),b=foilMaps(46,true),c=foilMaps(47,true)
 assert.deepEqual(a,b);assert.notDeepEqual(a.relief,c.relief)
 assert.equal(a.size,128);assert.equal(foilMaps(46,false).size,256)
 let grooves=0,normalVariation=0,thMin=255,thMax=0,roughVariation=0
 for(let y=0;y<a.size;y++)for(let x=0;x<a.size;x++){
  const i=y*a.size+x,p=i*4
  if(x>0&&a.relief[i]*a.relief[i-1]<0)grooves++
  assert.equal(a.color[p],a.color[p+1]);assert.equal(a.color[p],a.color[p+2])
  assert.equal(a.thickness[p],a.thickness[p+1]);assert.equal(a.thickness[p],a.thickness[p+2])
  const tx=a.anisotropy[p]/127.5-1,ty=a.anisotropy[p+1]/127.5-1
  assert.ok(Math.abs(Math.hypot(tx,ty)-1)<.009)
  assert.equal(a.anisotropy[p+2],229)
  if(Math.hypot(a.normal[p]-128,a.normal[p+1]-128)>4)normalVariation++
  if(a.roughness[p]<175)roughVariation++
  thMin=Math.min(thMin,a.thickness[p]);thMax=Math.max(thMax,a.thickness[p])
  for(const m of [a.color,a.normal,a.roughness,a.anisotropy,a.thickness])assert.equal(m[p+3],255)
 }
 assert.ok(grooves>128*40); assert.ok(normalVariation>128*128*.6); assert.ok(roughVariation>128*128*.18)
 assert.ok(thMax-thMin>90)
 const e=foilEdge(46,true)
 assert.equal(e.size,32);assert.ok(e.data[0]>e.data[(16*32)*4]+40)
})
test('actual metallic laminate, anisotropy, thickness, contrast and bounded mobile maps',()=>{
 for(const mobile of [true,false])for(const mode of ['front','back']){
  const s=foil.create({mode,width:10,height:6.25,seed:46,mobile})
  assert.ok(s.surface instanceof THREE.MeshPhysicalMaterial&&s.edge instanceof THREE.MeshPhysicalMaterial)
  const m=s.surface,e=s.edge
  assert.equal(m.metalness,.93);assert.equal(m.transmission,0)
  assert.equal(m.iridescence,.88);assert.equal(m.anisotropy,.74)
  assert.deepEqual([m.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum],[180,495])
  assert.equal(m.normalMap.colorSpace,THREE.NoColorSpace)
  assert.equal(m.anisotropyMap.colorSpace,THREE.NoColorSpace)
  assert.equal(m.iridescenceThicknessMap.colorSpace,THREE.NoColorSpace)
  assert.equal(m.map.colorSpace,THREE.SRGBColorSpace)
  assert.equal(m.envMap,e.envMap);assert.equal(m.envMap.mapping,THREE.EquirectangularReflectionMapping)
  assert.equal(m.map.image.width,mobile?128:256);assert.equal(e.map.image.width,mobile?32:64)
  assert.ok((hex(s.background)+.05)/(hex(s.ink)+.05)>12)
  assert.ok((hex(s.background)+.05)/(hex(s.accent)+.05)>7)
  const d=m.map.image.data
  for(let i=0;i<d.length;i+=4)assert.ok((lum(d[i],d[i+1],d[i+2])+.05)/(hex(s.ink)+.05)>11)
  const resources=new Set([m,e,m.map,m.normalMap,m.roughnessMap,m.anisotropyMap,m.iridescenceThicknessMap,m.envMap,e.map])
  const bytes=[...resources].filter(r=>r instanceof THREE.Texture).reduce((n,t)=>n+t.image.data.byteLength,0)
  if(mobile)assert.ok(bytes<=384*1024)
  let count=0
  for(const r of resources)r.addEventListener('dispose',()=>count++)
  for(const r of resources)r.dispose()
  assert.equal(count,9);assert.equal(s.dispose,undefined)
 }
})
