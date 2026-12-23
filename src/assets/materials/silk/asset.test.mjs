import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import silk,{silkMaps,satinBinding} from './index.ts'
const lum=(r,g,b)=>[r,g,b].map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
const hex=s=>s.slice(1).match(/../g).map(x=>parseInt(x,16))
test('five-harness satin, coherent warp direction and delicate fold height',()=>{
 const tile=[]
 for(let pick=0;pick<5;pick++){
   const row=Array.from({length:5},(_,warp)=>satinBinding(warp,pick))
   assert.equal(row.filter(Boolean).length,1);tile.push(row.indexOf(true))
 }
 assert.equal(new Set(tile).size,5)
 const a=silkMaps(37,true),b=silkMaps(37,true),c=silkMaps(38,true),e=silkMaps(37,true,true),d=silkMaps(37,false)
 assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
 let count=0,normalCount=0,contrast=Infinity,lo=1,hi=-1,range=0
 for(let i=0;i<a.size*a.size;i++){
  let p=i*4
  count+=a.binding[i]
  const tangentX=a.anisotropy[p]/127.5-1,tangentY=a.anisotropy[p+1]/127.5-1
  assert.ok(Math.abs(Math.hypot(tangentX,tangentY)-1)<.008)
  assert.ok(a.binding[i]?tangentX>.97:tangentY>.97)
  assert.equal(a.anisotropy[p+2],a.binding[i]?132:239)
  const r=a.color[p],g=a.color[p+1],b=a.color[p+2]
  assert.ok(r>=g&&g>b)
  contrast=Math.min(contrast,(lum(r,g,b)+.05)/(lum(...hex('#392d23'))+.05),(lum(r,g,b)+.05)/(lum(...hex('#674c32'))+.05))
  lo=Math.min(lo,a.fold[i]);hi=Math.max(hi,a.fold[i]);range=Math.max(range,Math.abs(a.height[i]))
  normalCount+=a.normal[p]!==128||a.normal[p+1]!==128
 }
 assert.ok(count/a.binding.length>.18&&count/a.binding.length<.22)
 assert.ok(contrast>4.5,{contrast});assert.ok(hi-lo>1.1);assert.ok(range>.015)
 assert.ok(normalCount>a.binding.length*.6);assert.notDeepEqual(a.normal,e.normal)
})
test('physical silk anisotropy and sheen, optical palette, texture budget and core ownership',()=>{
 const ctx={mode:'front',width:10,height:6.25,seed:37,mobile:true}
 const a=silk.create(ctx),b=silk.create({...ctx,mobile:false})
 assert.equal(silk.kind,'material');assert.equal(silk.id,'silk')
 for(const {surface:s,edge:e,ink,accent,background,dispose} of [a,b]){
  assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
  assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(s.clearcoat,0)
  assert.ok(s.anisotropy>.5&&s.sheen>.5&&s.sheenRoughness<.5)
  assert.ok(e.anisotropy<s.anisotropy&&e.sheen<s.sheen)
  assert.equal(s.map.colorSpace,THREE.SRGBColorSpace)
  for(const t of [s.normalMap,s.roughnessMap,s.anisotropyMap,e.normalMap,e.roughnessMap,e.anisotropyMap]) assert.equal(t.colorSpace,THREE.NoColorSpace)
  assert.ok((lum(...hex(background))+.05)/(lum(...hex(ink))+.05)>4.5)
  assert.ok((lum(...hex(background))+.05)/(lum(...hex(accent))+.05)>4.5)
  assert.equal(dispose,undefined)
  const owned=new Set([s,e,s.map,s.normalMap,s.roughnessMap,s.anisotropyMap,e.map,e.normalMap,e.roughnessMap,e.anisotropyMap])
  let count=0
  for(const x of owned)x.addEventListener('dispose',()=>count++)
  for(const x of owned)x.dispose()
  assert.equal(count,10)
 }
 assert.equal(a.surface.map.image.width,128);assert.equal(b.surface.map.image.width,256)
 assert.equal(a.edge.map.image.width,64);assert.equal(b.edge.map.image.width,128)
})
