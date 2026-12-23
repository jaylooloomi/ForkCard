import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const createBack=ctx=>theme.create({...ctx,mode:'back'})
const contexts=[
 {width:10,height:6.25,mobile:true,seed:194,mode:'front',bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}},
 {width:10,height:6.25,mobile:false,seed:194,mode:'front',bounds:{minX:.9,maxX:3.25,minY:-2.85,maxY:-.48}},
 {width:10,height:6.25,mobile:true,seed:194,mode:'back',bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:-.7}},
 {width:6.25,height:10,mobile:true,seed:194,mode:'front',bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-1.1}}
]
function get(i,n){return i.group.getObjectByName(n)}
function inspect(i){
 let draw=0,tri=0
 const geos=new Set(),mats=new Set()
 i.group.traverse(o=>{
  if(o.geometry) geos.add(o.geometry)
  if(o.material) for(const m of [].concat(o.material)) mats.add(m)
  if(o.isMesh||o.isLine) draw++
  if(o.isMesh)tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
 })
 return {draw,tri,geos,mats}
}
function dispose(i){
 const {geos,mats}=inspect(i)
 for(const g of geos)g.dispose()
 for(const m of mats)m.dispose()
 i.group.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
 i.dispose?.()
}
function signal(i){return Array.from(get(i,'diagnostic-waveform').geometry.attributes.position.array)}
function colors(i){return Array.from(get(i,'ipc-status-leds').instanceColor.array)}
test('physical IPC hardware exists, meets budget and stays inside safe artwork bounds',()=>{
 for(const ctx of contexts){
  const i=createBack(ctx)
  try{
   for(const n of ['fanless-industrial-computer','heat-sink-ribs','din-rail','ethernet-port-shields','ethernet-port-contacts','serial-pins','diagnostic-hmi','diagnostic-waveform','ipc-status-leds'])assert.ok(get(i,n),n)
   assert.ok(get(i,'heat-sink-ribs').count>=30)
   const {draw,tri}=inspect(i)
   assert.ok(draw<=55&&tri<12000,`draw=${draw} triangles=${tri}`)
   for(let k=0;k<120;k++){
    i.update({time:k/24,delta:1/24,motion:true})
    i.group.updateMatrixWorld(true)
    const b=new THREE.Box3().setFromObject(i.group)
    assert.ok(b.min.x>=ctx.bounds.minX-.001 && b.max.x<=ctx.bounds.maxX+.001,`x ${b.min.x}..${b.max.x}`)
    assert.ok(b.min.y>=ctx.bounds.minY-.001 && b.max.y<=ctx.bounds.maxY+.001,`y ${b.min.y}..${b.max.y}`)
   }
  }finally{dispose(i)}
 }
})
test('seeded diagnostic trace and LEDs animate, reduced motion is stable',()=>{
 const ctx=contexts[0],a=createBack(ctx),b=createBack(ctx),c=createBack({...ctx,seed:360})
 try{
  a.update({time:3,delta:.1,motion:true});b.update({time:3,delta:.1,motion:true});c.update({time:3,delta:.1,motion:true})
  assert.deepEqual(signal(a),signal(b))
  assert.notDeepEqual(signal(a),signal(c))
  const prev=signal(a)
  a.update({time:4,delta:.1,motion:true});assert.notDeepEqual(signal(a),prev)
  a.update({time:3,delta:.1,motion:false});const frozen=signal(a),leds=colors(a)
  a.update({time:51,delta:.1,motion:false});assert.deepEqual(signal(a),frozen);assert.deepEqual(colors(a),leds)
  a.update({time:NaN,delta:.1,motion:true});assert.ok(signal(a).every(Number.isFinite))
 }finally{dispose(a);dispose(b);dispose(c)}
})
test('host can dispose all reachable materials and geometries; no hidden resources',()=>{
 const i=createBack(contexts[0]);const {geos,mats,draw,tri}=inspect(i);let disposed=0
 for(const r of [...geos,...mats])r.addEventListener('dispose',()=>disposed++)
 dispose(i)
 assert.equal(disposed,geos.size+mats.size)
 console.log(`mobile estimated draw calls ${draw}; triangle instances ${tri}`)
})
