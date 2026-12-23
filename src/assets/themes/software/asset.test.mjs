import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const createBack=ctx=>theme.create({...ctx,mode:'back'})

const common={width:10,height:6.25,mobile:true,seed:194,mode:'front'}
const ctxs=[
 {...common,bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}},
 {...common,mobile:false,bounds:{minX:.9,maxX:3.25,minY:-2.85,maxY:-.48}},
 {...common,mode:'back',bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:-.70}},
 {...common,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-1.1}},
]
const named=(i,name)=>i.group.getObjectByName(name)
function inspect(i) {
 let draw=0,tri=0
 const geos=new Set(),mats=new Set()
 i.group.traverse(o=>{
  if(o.geometry)geos.add(o.geometry)
  if(o.material)for(const m of [].concat(o.material))mats.add(m)
  if(o.isMesh) {
   draw++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
  }
 })
 return {draw,tri,geos,mats}
}
function dispose(i) {
 const {geos,mats}=inspect(i)
 for(const g of geos)g.dispose()
 for(const m of mats)m.dispose()
 i.group.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
 i.dispose?.()
}
function barColors(i){return Array.from(named(i,'build-progress').instanceColor.array)}
function codeSignature(i){return Array.from(named(i,'procedural-code-marks').instanceMatrix.array)}
test('studio contains physical objects and remains within visual/mobile budgets',()=>{
 for(const ctx of ctxs){
  const i=createBack(ctx)
  const {draw,tri}=inspect(i)
  try{
   assert.ok(draw<75&&tri<25000,`draw=${draw}; tris=${tri}`)
   for(const n of ['primary-monitor','secondary-monitor','procedural-code-marks','keyboard-keys','build-progress','software-architecture','pipeline-pulse'])assert.ok(named(i,n),n)
   for(let k=0;k<120;k++){
    i.update({time:k/20,delta:.05,motion:true})
    i.group.updateMatrixWorld(true)
    const b=new THREE.Box3().setFromObject(i.group)
    assert.ok(b.min.x>=ctx.bounds.minX-.001 && b.max.x<=ctx.bounds.maxX+.001,`x ${b.min.x}..${b.max.x}`)
    assert.ok(b.min.y>=ctx.bounds.minY-.001 && b.max.y<=ctx.bounds.maxY+.001,`y ${b.min.y}..${b.max.y}`)
   }
  }finally{dispose(i)}
 }
})
test('build pipeline animates and reduced-motion forces a deterministic static state',()=>{
 const i=createBack(ctxs[0]);try{
  i.update({time:.5,delta:.05,motion:true});let p=named(i,'pipeline-pulse').position.x,b=barColors(i)
  i.update({time:4.8,delta:.05,motion:true});assert.notEqual(p,named(i,'pipeline-pulse').position.x);assert.notDeepEqual(b,barColors(i))
  i.update({time:18,delta:.5,motion:false});p=named(i,'pipeline-pulse').position.x;b=barColors(i)
  i.update({time:80,delta:0,motion:false});assert.equal(p,named(i,'pipeline-pulse').position.x);assert.deepEqual(b,barColors(i))
  i.update({time:NaN,delta:.1,motion:true});assert.ok(Number.isFinite(named(i,'pipeline-pulse').position.x))
 }finally{dispose(i)}
})
test('procedural code content is seeded, and host disposes all reachable resources',()=>{
 const a=createBack(ctxs[0]),b=createBack(ctxs[0]),c=createBack({...ctxs[0],seed:345})
 assert.deepEqual(codeSignature(a),codeSignature(b));assert.notDeepEqual(codeSignature(a),codeSignature(c))
 const {geos,mats}=inspect(a);let disposed=0
 for(const r of [...geos,...mats])r.addEventListener('dispose',()=>disposed++)
 dispose(a);assert.equal(disposed,geos.size+mats.size);dispose(b);dispose(c)
})
