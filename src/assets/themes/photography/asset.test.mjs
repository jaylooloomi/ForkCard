
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const createBack=ctx=>theme.create({...ctx,mode:'back'})

const base={mode:'front',width:10,height:6.25,mobile:true,seed:813,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[
 base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},
 {...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},
 {...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},
 {...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}
]
function inspect(i){const geos=new Set(),mats=new Set();let draws=0,triangles=0
 i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);if(o.isMesh||o.isLine)draws++;if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)})
 return {geos,mats,draws,triangles}}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();i.dispose?.()}
const focus=i=>i.group.getObjectByName('photography:focus')
const iris=i=>i.group.getObjectByName('photography:aperture')
test('photography actual 3D safe bounds and mobile budget',()=> {
 for(const ctx of layouts){
  const i=createBack(ctx)
  try{
   const s=inspect(i);assert.ok(s.draws<=80,s.draws);if(ctx.mobile)assert.ok(s.triangles<=25000,s.triangles);
   for(let n=0;n<240;n++){
    i.update({time:n*.087-4,delta:.087,motion:true})
    const box=new THREE.Box3().setFromObject(i.group,true),b=ctx.bounds
    assert.ok(box.min.x>=b.minX-1e-5&&box.max.x<=b.maxX+1e-5&&box.min.y>=b.minY-1e-5&&box.max.y<=b.maxY+1e-5,JSON.stringify({box,b}))
   }
   assert.equal(iris(i).children.length,6)
   assert.ok([...s.mats].some(m=>m.transparent&&m.opacity===.55))
   console.log(ctx.mode,ctx.mobile?'mobile':'desktop','draws',s.draws,'triangles',s.triangles)
  }finally{release(i)}
 }
 const empty=createBack({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}})
 assert.equal(inspect(empty).draws,0)
})
test('deterministic lens focus and reduced motion, proper core disposal',()=> {
 const a=createBack(base),b=createBack(base),c=createBack({...base,seed:999})
 try{
  a.update({time:1.4,delta:.1,motion:true});b.update({time:1.4,delta:9,motion:true});c.update({time:1.4,delta:.1,motion:true})
  assert.equal(focus(a).position.z,focus(b).position.z);assert.notEqual(focus(a).position.z,focus(c).position.z)
  const z=focus(a).position.z;a.update({time:4.2,delta:.1,motion:true});assert.notEqual(focus(a).position.z,z)
  a.update({time:121,delta:10,motion:false});const still=focus(a).position.z;const angle=iris(a).rotation.z;
  a.update({time:-1,delta:-1,motion:false});assert.equal(focus(a).position.z,still);assert.equal(iris(a).rotation.z,angle)
  a.update({time:NaN,delta:NaN,motion:true});assert.equal(focus(a).position.z,still)
  const s=inspect(a);let n=0;for(const g of s.geos)g.addEventListener('dispose',()=>n++);for(const m of s.mats)m.addEventListener('dispose',()=>n++)
  release(a);assert.equal(n,s.geos.size+s.mats.size)
 }finally{release(b);release(c)}
})

