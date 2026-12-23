import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import oak,{oakMaps} from './index.ts'

test('seeded ring-porous quarter-sawn oak, ray lenses, and cut grain',()=>{
 const a=oakMaps(41,true),b=oakMaps(41,true),c=oakMaps(42,true),d=oakMaps(41,false),e=oakMaps(41,true,true)
 assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.notDeepEqual(a.color,e.color)
 assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
 let pSum=0,earlySum=0,peSum=0,rSum=0,prSum=0,rayCount=0,poreCount=0,rays=0,rr=0,sx=0,sy=0,nx=0,ny=0,normalCount=0
 const n=a.size*a.size
 for(let k=0;k<n;k++){
   const i=k*4,p=a.pores[k],r=a.roughness[i],g=a.rings[k],ray=a.rays[k]
   assert.ok(a.color[i]>=125&&a.color[i]<=255)
   assert.ok(a.color[i]>a.color[i+1]&&a.color[i+1]>a.color[i+2])
   assert.equal(a.color[i+3],255);assert.equal(a.normal[i+3],255)
   assert.equal(a.roughness[i+1],r);assert.equal(a.roughness[i+2],r)
   assert.ok(a.normal[i+2]>=244)
   poreCount+=p>.15;rayCount+=ray>.24;normalCount+=a.normal[i]!==128||a.normal[i+1]!==128
   pSum+=p;earlySum+=g;peSum+=p*g;rSum+=r;prSum+=r*p;rays+=ray;rr+=ray*r
   if(k%a.size<a.size-1){sx+=Math.abs(g-a.rings[k+1]);nx++}
   if(k<n-a.size){sy+=Math.abs(g-a.rings[k+a.size]);ny++}
 }
 assert.ok(poreCount>n*.015&&poreCount<n*.25,{poreCount,n})
 assert.ok(rayCount>n*.02&&rayCount<n*.20,{rayCount,n})
 assert.ok(prSum/n-(pSum/n)*(rSum/n)>.10)
 assert.ok(peSum/n-(pSum/n)*(earlySum/n)>.001)
 assert.ok(rr/n-(rays/n)*(rSum/n)<-.05)
 assert.ok(sx/nx>sy/ny*1.45,{sx,sy})
 assert.ok(normalCount>n*.25)
 assert.ok(e.rays.every(v=>v===0))
})

test('actual dielectric materials, open pore maps, mobile budget, accessible palette, disposal',()=>{
 const ctx={mode:'front',width:10,height:6.25,seed:61,mobile:true},m=oak.create(ctx),d=oak.create({...ctx,mobile:false})
 const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
 for(const {surface:s,edge:e,ink,accent,background,dispose} of [m,d]){
  assert.equal(oak.id,'oak');assert.equal(oak.kind,'material')
  assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
  assert.equal(s.metalness,0);assert.equal(e.metalness,0);assert.equal(s.transmission,0);assert.equal(e.transmission,0)
  assert.ok(s.clearcoat<.12&&s.clearcoat>e.clearcoat);assert.notEqual(s.map,e.map)
  assert.equal(s.map.colorSpace,THREE.SRGBColorSpace);assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace)
  assert.equal(s.envMap,e.envMap);assert.ok((lum(background)+.05)/(lum(ink)+.05)>7)
  assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5);assert.equal(dispose,undefined)
  const resources=new Set([s,e,s.map,s.normalMap,s.roughnessMap,e.map,e.normalMap,e.roughnessMap,s.envMap]);let disposed=0
  for(const r of resources)r.addEventListener('dispose',()=>disposed++)
  for(const r of resources)r.dispose()
  assert.equal(disposed,9)
 }
 assert.equal(m.surface.map.image.width,128);assert.equal(m.edge.map.image.width,64)
 assert.equal(d.surface.map.image.width,256);assert.equal(d.edge.map.image.width,128)
})
