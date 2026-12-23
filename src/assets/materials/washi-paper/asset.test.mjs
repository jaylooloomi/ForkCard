import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import washi,{washiMaps} from './index.ts'
const lum=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
const hex=h=>lum(...h.slice(1).match(/../g).map(x=>parseInt(x,16)))
test('individual long fibres form a deterministic overlapping, subtle handmade pulp web',()=>{
 const a=washiMaps(33,true),b=washiMaps(33,true),c=washiMaps(34,true),d=washiMaps(33,false),e=washiMaps(33,true,true)
 assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.notDeepEqual(a.normal,c.normal)
 assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
 let count=0,overlap=0,p=0,h=0,ph=0,r=0,pr=0,lo=255,hi=0,tilted=0
 for(let i=0;i<a.relief.length;i++){
   const f=a.fiber[i],z=a.relief[i],j=i*4,R=a.color[j],G=a.color[j+1],B=a.color[j+2]
   assert.ok(R>=G&&G>B);assert.equal(a.color[j+3],255)
   assert.ok((lum(R,G,B)+.05)/(hex('#282821')+.05)>7);assert.ok(a.normal[j+2]>240)
   count+=f>.15;overlap+=f>1;tilted+=Math.abs(a.normal[j]-128)>2||Math.abs(a.normal[j+1]-128)>2
   p+=f;h+=z;ph+=f*z;r+=a.roughness[j];pr+=f*a.roughness[j]
   lo=Math.min(lo,R);hi=Math.max(hi,R)
 }
 const n=a.relief.length;assert.ok(count>n*.06&&count<n*.8,{count,n});assert.ok(overlap>0);assert.ok(hi-lo>10);assert.ok(tilted>n*.06)
 assert.ok(ph/n-p/n*h/n>.0007);assert.ok(pr/n-p/n*r/n>.4)
 assert.ok(e.layers.some(x=>x>.9));assert.ok(e.layers.some(x=>x<.02));assert.ok(a.layers.every(x=>x===0))
})
test('real physical matte paper material, bounded mobile maps, palette and core-owned disposal',()=>{
 const ctx={mode:'front',width:10,height:6.25,seed:33,mobile:true}
 const m=washi.create(ctx),d=washi.create({...ctx,mobile:false,mode:'back'})
 assert.equal(washi.kind,'material');assert.equal(washi.id,'washi-paper')
 for(const {surface:s,edge:e,ink,accent,background,dispose} of [m,d]){
  assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
  assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(s.clearcoat,0);assert.equal(s.roughness,1);assert.ok(s.specularIntensity<.25)
  assert.equal(s.map.colorSpace,THREE.SRGBColorSpace);assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace);assert.notEqual(s.map,e.map)
  assert.ok((hex(background)+.05)/(hex(ink)+.05)>7);assert.ok((hex(background)+.05)/(hex(accent)+.05)>4.5)
  assert.equal(dispose,undefined)
  const owned=new Set([s,e,s.map,e.map,s.normalMap,e.normalMap,s.roughnessMap,e.roughnessMap]);let released=0
  for(const x of owned)x.addEventListener('dispose',()=>released++)
  for(const x of owned)x.dispose()
  assert.equal(released,8)
 }
 assert.equal(m.surface.map.image.width,128);assert.equal(m.edge.map.image.width,64);assert.equal(d.surface.map.image.width,256);assert.equal(d.edge.map.image.width,128)
})
