import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const createBack=ctx=>theme.create({...ctx,mode:'back'})
const base={mode:'front',width:10,height:6.25,seed:42,mobile:true,bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}}
const modes=[base,{...base,mode:'back'},{...base,mobile:false,bounds:{minX:.9,maxX:3.25,minY:-2.85,maxY:-.48}},{...base,mobile:false,mode:'back',bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:-.7}}]
function inspect(i){
  const geometries=new Set(),materials=new Set(),textures=new Set(),instances=new Set();let draws=0,tris=0
  i.group.traverse(o=>{
    if(!o.isMesh)return
    draws++;geometries.add(o.geometry);if(o.isInstancedMesh)instances.add(o)
    tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
    materials.add(o.material)
    for(const x of Object.values(o.material))if(x instanceof THREE.Texture)textures.add(x)
  })
  return {draws,tris,geometries,materials,textures,instances}
}
function release(i){
  const a=inspect(i);for(const o of a.instances)o.dispose()
  for(const o of a.geometries)o.dispose()
  for(const m of a.materials)m.dispose()
  for(const t of a.textures)t.dispose()
}
test('original miniature architecture scene, geometry and texture, budgets, 4 layouts and animated safe bounds',()=>{
  for(const c of modes){
    const i=createBack(c),d=inspect(i)
    try{
      assert.ok(d.draws<75,d.draws)
      assert.ok(d.tris<(c.mobile?25000:80000),d.tris)
      assert.equal(d.textures.size,1)
      assert.equal([...d.textures][0].image.width,c.mobile?256:512)
      assert.ok(i.group.getObjectByName('exposed-timber-columns').count>=8)
      assert.ok(i.group.getObjectByName('glazing-panels').count>=6)
      console.log(c.mode,c.mobile?'mobile':'desktop',d.draws,'draw calls',d.tris,'triangles')
      for(let k=0;k<240;k++){
        i.update({time:k*.23-4,motion:true,delta:.23})
        const b=new THREE.Box3().setFromObject(i.group,true)
        assert.ok(b.min.x>=c.bounds.minX-1e-4,b.min.x)
        assert.ok(b.max.x<=c.bounds.maxX+1e-4,b.max.x)
        assert.ok(b.min.y>=c.bounds.minY-1e-4,b.min.y)
        assert.ok(b.max.y<=c.bounds.maxY+1e-4,b.max.y)
      }
    }finally{release(i)}
  }
})
test('seeded plan ink, roof/ruler animation deterministic, pause and resource lifecycle',()=>{
  const a=createBack(base),b=createBack(base),c=createBack({...base,seed:71})
  const A=inspect(a),B=inspect(b),C=inspect(c)
  try{
    assert.deepEqual([...A.textures][0].image.data,[...B.textures][0].image.data)
    assert.notDeepEqual([...A.textures][0].image.data,[...C.textures][0].image.data)
    const roof=i=>i.group.getObjectByName('sectional-roof').position.y
    const ruler=i=>i.group.getObjectByName('drafting-scale').position.y
    a.update({time:8,motion:true,delta:.2});b.update({time:8,motion:true,delta:.01})
    assert.equal(roof(a),roof(b));assert.equal(ruler(a),ruler(b))
    a.update({time:4,motion:false,delta:1});const rest=roof(a)
    a.update({time:88,motion:false,delta:0});assert.equal(roof(a),rest)
    a.update({time:8,motion:true,delta:.2});assert.notEqual(roof(a),rest)
    a.update({time:NaN,motion:true,delta:.2});assert.ok(Number.isFinite(roof(a)))
    let disposed=0
    for(const s of [A.geometries,A.materials,A.textures,A.instances])for(const x of s)x.addEventListener('dispose',()=>disposed++)
    release(a)
    assert.equal(disposed,A.geometries.size+A.materials.size+A.textures.size+A.instances.size)
  }finally{release(b);release(c)}
  assert.equal(createBack({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}}).group.children.length,0)
})

