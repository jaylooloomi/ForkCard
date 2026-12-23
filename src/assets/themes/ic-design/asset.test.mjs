import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const createBack=ctx=>theme.create({...ctx,mode:'back'})
const mobile={mode:'front',width:10,height:6.25,seed:42,mobile:true,bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}}
const modes=[mobile,{...mobile,mode:'back'},{...mobile,mobile:false,bounds:{minX:.9,maxX:3.25,minY:-2.85,maxY:-.48}},{...mobile,mobile:false,mode:'back',bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:-.7}}]
function inspect(i){
  const geometries=new Set(),materials=new Set(),textures=new Set();let draws=0,tris=0
  i.group.traverse(o=>{
    if(!o.isMesh)return
    draws++;geometries.add(o.geometry)
    tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
    materials.add(o.material)
    for(const x of Object.values(o.material))if(x instanceof THREE.Texture)textures.add(x)
  })
  return {draws,tris,geometries,materials,textures}
}
function release(i){
  const a=inspect(i)
  for(const o of a.geometries)o.dispose()
  for(const m of a.materials)m.dispose()
  for(const t of a.textures)t.dispose()
  i.dispose?.()
}
test('IC engineering bench real geometry, seeded texture, draw budget, and 4 layout-safe animation paths',()=>{
  for(const c of modes){
    const i=createBack(c);const d=inspect(i)
    try{
      assert.ok(d.draws<75,d.draws)
      assert.ok(d.tris<(c.mobile?25000:80000),d.tris)
      assert.equal(d.textures.size,1)
      assert.equal([...d.textures][0].image.width,c.mobile?256:512)
      console.log(c.mode,c.mobile?'mobile':'desktop',d.draws,'draws',d.tris,'tris')
      for(let t=-4;t<65;t+=.23){
        i.update({time:t,motion:true,delta:.23})
        const box=new THREE.Box3().setFromObject(i.group,true)
        assert.ok(box.min.x>=c.bounds.minX-1e-4,box.min.x)
        assert.ok(box.max.x<=c.bounds.maxX+1e-4,box.max.x)
        assert.ok(box.min.y>=c.bounds.minY-1e-4,box.min.y)
        assert.ok(box.max.y<=c.bounds.maxY+1e-4,box.max.y)
      }
    } finally {release(i)}
  }
})
test('determinism and reduced-motion, finite time, reachable resources cleanup',()=>{
  const a=createBack(mobile),b=createBack(mobile),c=createBack({...mobile,seed:77})
  try{
    const A=inspect(a),B=inspect(b),C=inspect(c)
    assert.deepEqual([...A.textures][0].image.data,[...B.textures][0].image.data)
    assert.notDeepEqual([...A.textures][0].image.data,[...C.textures][0].image.data)
    const pos=i=>i.group.getObjectByName('inspection-sled').position.x
    const stripe=i=>i.group.getObjectByName('die-inspection-stripe').position.x
    for(let t=-10;t<100;t+=.7){a.update({time:t,delta:.2,motion:true});b.update({time:t,delta:0,motion:true});assert.equal(pos(a),pos(b));assert.equal(stripe(a),stripe(b))}
    a.update({time:5,delta:0,motion:false})
    const rest=pos(a);a.update({time:47,delta:0,motion:false});assert.equal(pos(a),rest)
    a.update({time:5,delta:0,motion:true});assert.notEqual(pos(a),rest)
    a.update({time:NaN,delta:0,motion:true});assert.ok(Number.isFinite(pos(a)))
    let disposed=0;for(const g of A.geometries)g.addEventListener('dispose',()=>disposed++)
    for(const m of A.materials)m.addEventListener('dispose',()=>disposed++)
    for(const t of A.textures)t.addEventListener('dispose',()=>disposed++)
    release(a);assert.equal(disposed,A.geometries.size+A.materials.size+A.textures.size)
  }finally{release(b);release(c)}
  assert.equal(createBack({...mobile,bounds:{minX:0,maxX:0,minY:0,maxY:0}}).group.children.length,0)
})
