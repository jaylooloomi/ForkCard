import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const createBack=ctx=>theme.create({...ctx,mode:'back'})
const layouts=[
  {mode:'front',width:10,height:6.25,mobile:true,bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}},
  {mode:'back',width:10,height:6.25,mobile:true,bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}},
  {mode:'front',width:10,height:6.25,mobile:false,bounds:{minX:.9,maxX:3.25,minY:-2.85,maxY:-.48}},
  {mode:'back',width:10,height:6.25,mobile:false,bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:-.7}},
  {mode:'front',width:6.25,height:10,mobile:true,bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}}
].map(c=>({...c,seed:204}))
function inspect(i){
  const geos=new Set(), mats=new Set(), textures=new Set()
  let draws=0,tris=0
  i.group.traverse(o=>{
    if(!(o instanceof THREE.Mesh||o instanceof THREE.Line))return
    geos.add(o.geometry);mats.add(o.material);draws++
    if(o instanceof THREE.Mesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
    for(const v of Object.values(o.material))if(v instanceof THREE.Texture)textures.add(v)
  })
  return {geos,mats,textures,draws,tris}
}
function release(i){
  const a=inspect(i)
  for(const o of a.geos)o.dispose()
  for(const o of a.mats)o.dispose()
  for(const o of a.textures)o.dispose()
  i.dispose?.()
}
test('Mechanical CAD has actual hole contours, moving assembly, safe layouts and mobile limits',()=>{
  for(const c of layouts){
    const i=createBack(c), d=inspect(i)
    try{
      assert.ok(d.draws<70,d.draws)
      assert.ok(d.tris<(c.mobile?20000:70000),d.tris)
      assert.equal(d.textures.size,1)
      assert.equal([...d.textures][0].image.width,c.mobile?128:256)
      const assembly=i.group.getObjectByName('cad-assembly')
      const plate=assembly.children.find(o=>o.geometry?.type==='ExtrudeGeometry')
      assert.equal(plate.geometry.parameters.shapes.holes.length,3)
      const slider=i.group.getObjectByName('vernier-slider')
      const bolt=i.group.getObjectByName('exploded-fastener-0')
      let min=100,max=-100,minZ=100,maxZ=-100
      for(let t=-4;t<62;t+=.23){
        i.update({time:t,motion:true,delta:.23});const b=new THREE.Box3().setFromObject(i.group,true)
        assert.ok(b.min.x>=c.bounds.minX-1e-4,b.min.x);assert.ok(b.max.x<=c.bounds.maxX+1e-4,b.max.x)
        assert.ok(b.min.y>=c.bounds.minY-1e-4,b.min.y);assert.ok(b.max.y<=c.bounds.maxY+1e-4,b.max.y)
        min=Math.min(min,slider.position.x);max=Math.max(max,slider.position.x)
        minZ=Math.min(minZ,bolt.position.z);maxZ=Math.max(maxZ,bolt.position.z)
      }
      assert.ok(max-min>.30);assert.ok(maxZ-minZ>.35)
      console.log(c.mode,c.mobile?'mobile':'desktop',d.draws,'draw calls',d.tris,'triangles')
    }finally{release(i)}
  }
})
test('seeded textures, deterministic animation, reduced motion and traversal cleanup',()=>{
  const a=createBack(layouts[0]),b=createBack(layouts[0]),c=createBack({...layouts[0],seed:987})
  const A=inspect(a),B=inspect(b),C=inspect(c)
  try{
    assert.deepEqual([...A.textures][0].image.data,[...B.textures][0].image.data)
    assert.notDeepEqual([...A.textures][0].image.data,[...C.textures][0].image.data)
    const pos=i=>i.group.getObjectByName('exploded-fastener-1').position.clone()
    for(let t=0;t<78;t+=.73){
      a.update({time:t,motion:true,delta:.3});b.update({time:t,motion:true,delta:0})
      assert.deepEqual(pos(a),pos(b))
    }
    a.update({time:11,motion:false,delta:0});const still=pos(a)
    a.update({time:44,motion:false,delta:.7});assert.deepEqual(pos(a),still)
    a.update({time:NaN,motion:true,delta:0});assert.ok(Number.isFinite(pos(a).z))
    let count=0;for(const x of [...A.geos,...A.mats,...A.textures])x.addEventListener('dispose',()=>count++)
    release(a);assert.equal(count,A.geos.size+A.mats.size+A.textures.size)
  }finally{release(b);release(c)}
  assert.equal(createBack({...layouts[0],bounds:{minX:0,maxX:0,minY:0,maxY:0}}).group.children.length,0)
})
