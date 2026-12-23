import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import {createArt,disposeArt} from '../src/assets/runtime.ts'
const ids=['circuit-pulses','comet-trails','data-streams','floating-cubes','holographic-sparks','magic-motes','neon-trails','orbital-rings','pixel-particles','scanlines','laser-sweep','embers','golden-dust','sakura']
const bounds={minX:-4.68,maxX:4.68,minY:-2.84,maxY:2.84}
const modes=['front','back']
const frames=[0,.37,1.2,3.5,6.4,10,16,23,35,55]
const context=(mode,mobile)=>({mode,mobile,width:10,height:6.25,seed:813,bounds})
function sample(root,box,cells){
 root.updateMatrixWorld(true)
 const matrix=new THREE.Matrix4(),local=new THREE.Matrix4(),p=new THREE.Vector3()
 let draws=0,triangles=0
 root.traverse(obj=>{
  if(!obj.geometry||(!obj.isMesh&&!obj.isPoints&&!obj.isLine))return
  draws++
  const geo=obj.geometry,attribute=geo.getAttribute('position'),N=obj.isInstancedMesh?obj.count:1
  triangles+=N*(geo.index?.count??attribute.count)/3
  for(let n=0;n<N;n++){
   if(obj.isInstancedMesh){obj.getMatrixAt(n,local);matrix.multiplyMatrices(obj.matrixWorld,local)}else matrix.copy(obj.matrixWorld)
   for(let i=0;i<attribute.count;i++){
    p.fromBufferAttribute(attribute,i).applyMatrix4(matrix)
    assert.ok(p.x>=bounds.minX-.002&&p.x<=bounds.maxX+.002&&p.y>=bounds.minY-.002&&p.y<=bounds.maxY+.002,'out-of-bounds vertex '+p.toArray())
    box.expandByPoint(p)
    const x=Math.max(0,Math.min(3,Math.floor((p.x+4.68)/9.36*4))),y=Math.max(0,Math.min(2,Math.floor((p.y+2.84)/5.68*3)))
    cells.add(y*4+x)
   }
  }
 }
 )
 return {draws,triangles}
}
function state(group){
 const state=[]
 group.traverse(o=>{
  if(o.isInstancedMesh)state.push(...o.instanceMatrix.array)
  if(o.geometry?.getAttribute('position'))state.push(...o.geometry.getAttribute('position').array)
  for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.uniforms)for(const v of Object.values(m.uniforms))if(typeof v.value==='number')state.push(v.value)
 })
 return state
}
test('all fourteen upgraded tech/celestial/legacy modules occupy a broad field and retain distinct stable motion',async()=>{
 for(const id of ids){
  const asset=(await import(new URL('../src/assets/effects/'+id+'/index.ts',import.meta.url))).default
  for(const mode of modes)for(const mobile of [true,false]){
   const ctx=context(mode,mobile),a=asset.create(ctx),extent=new THREE.Box3(),cells=new Set()
   const before=state(a.group)
   let peak=0,draws=0
   try{
    for(const time of frames){
     a.update({time,delta:.016,motion:true})
     const b=sample(a.group,extent,cells);peak=Math.max(peak,b.triangles);draws=Math.max(draws,b.draws)
    }
    const span=extent.getSize(new THREE.Vector3())
    assert.ok(span.x>=6.5&&span.y>=3.4,id+' geometry envelope insufficient '+span.toArray())
    // Planar shader fields have only four corner vertices, so their envelope
    // is the supported draw field; occupancy count is meaningful for meshes.
    if(!['scanlines','laser-sweep'].includes(id))assert.ok(cells.size>=7,id+' coverage concentrated in '+cells.size+' cells')
    assert.ok(draws<=3&&(!mobile||peak<=15000),id+' budget')
    assert.notDeepEqual(state(a.group),before,id+' failed to animate')
    a.update({time:80,delta:0,motion:false});const frozen=state(a.group);a.update({time:90,delta:0,motion:false});assert.deepEqual(state(a.group),frozen,id+' did not honor reduced motion')
    console.log(id,mode,mobile?'mobile':'desktop','span',span.x.toFixed(2),span.y.toFixed(2),'cells',cells.size,'draws',draws,'triangles',Math.round(peak))
   }finally{a.dispose?.();disposeArt(a.group)}
  }
 }
})
test('new migrated particle assets retain their three different identities and one instanced draw each',async()=>{
 const got=[]
 for(const id of ['embers','golden-dust','sakura']){
  const asset=(await import(new URL('../src/assets/effects/'+id+'/index.ts',import.meta.url))).default
  const a=createArt(asset,context('front',true),'effect'),mesh=a.group.children[0]
  try{
   assert.ok(mesh.isInstancedMesh)
   assert.ok(mesh.count>=(id==='sakura'?10:24))
   if(id==='sakura'){assert.equal(mesh.count,10);assert.equal(mesh.material.opacity,.68);assert.equal(mesh.material.type,'MeshBasicMaterial');assert.equal(mesh.geometry.type,'ShapeGeometry');assert.ok(mesh.geometry.attributes.color);const p=mesh.geometry.attributes.position;assert.ok(Array.from({length:p.count},(_,i)=>p.getZ(i)).some(z=>Math.abs(z)>.05))}
   else assert.ok(mesh.material.isShaderMaterial)
   got.push(mesh.material.isShaderMaterial?mesh.material.fragmentShader:mesh.geometry.type)
  }finally{disposeArt(a.group)}
 }
 assert.equal(new Set(got).size,3)
})
