import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import aramid,{aramidWeaveMaps} from './index.ts'
const lum=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((acc,x,i)=>acc+x*[.2126,.7152,.0722][i],0)
const hex=h=>lum(...h.slice(1).match(/../g).map(x=>parseInt(x,16)))
test('deterministic alternating multifilament tows, crimp and direction maps',()=>{
 const a=aramidWeaveMaps(42,true),b=aramidWeaveMaps(42,true),c=aramidWeaveMaps(43,true),d=aramidWeaveMaps(42,false)
 assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.equal(a.size,128);assert.equal(d.size,256)
 let overW=0,overF=0
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const p=(y*8+4)*128+x*8+4,idx=p*4
  const warp=((x+y)&1)===0
  assert.equal(a.crossings[p],1);assert.equal(a.layer[p],warp?1:2)
  assert.equal(a.anisotropy[idx],warp?128:255);assert.equal(a.anisotropy[idx+1],warp?255:128)
  warp?overW++:overF++
 }
 assert.equal(overW,128);assert.equal(overF,128)
 let relief=0,gaps=0
 for(let i=0;i<a.layer.length;i++){
  relief+=Math.hypot(a.normal[i*4]-128,a.normal[i*4+1]-128)>4?1:0
  gaps+=a.layer[i]===0?1:0
  assert.equal(a.color[i*4+3],255)
 }
 assert.ok(relief>0.5*a.layer.length);assert.ok(gaps>0)
 assert.ok(new Set(a.roughness).size>20)
 assert.ok(Math.max(...a.height)>0.11);assert.ok(Math.min(...a.height)<0)
})
test('actual Three.js dielectric with mobile map budgets and core disposal',()=>{
 for(const mobile of [true,false]){
  const {surface,edge,ink,accent,background,dispose}=aramid.create({seed:42,mobile,mode:'front',width:6.25,height:10})
  assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
  assert.equal(surface.metalness,0);assert.equal(surface.ior,1.53);assert.equal(surface.anisotropy,.72);assert.equal(surface.clearcoat,.19)
  assert.equal(surface.map.image.width,mobile?128:256);assert.equal(edge.map.image.width,mobile?64:128)
  assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace);assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(surface.anisotropyMap.colorSpace,THREE.NoColorSpace)
  assert.ok((hex(background)+.05)/(hex(ink)+.05)>=7);assert.ok((hex(background)+.05)/(hex(accent)+.05)>4.5)
  let low=Infinity,b=surface.map.image.data
  for(let i=0;i<b.length;i+=4)low=Math.min(low,(lum(b[i],b[i+1],b[i+2])+.05)/(hex(ink)+.05))
  assert.ok(low>4.5,'all source-map colours contrast against ink')
  assert.equal(dispose,undefined)
  const resources=[surface,edge,surface.map,surface.normalMap,surface.roughnessMap,surface.anisotropyMap,edge.map,edge.bumpMap]
  assert.ok(new Set(resources).size===8)
  let calls=0
  for(const r of resources)r.addEventListener('dispose',()=>calls++)
  for(const r of resources)r.dispose()
  assert.equal(calls,8)
 }
})

