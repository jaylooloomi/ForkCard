import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(o={})=>asset.create({mode:'front',width:10,height:6.25,seed:39,mobile:true,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.016,motion})
const mesh=a=>a.group.children[0]
const read=a=>Array.from(mesh(a).instanceMatrix.array)
function free(a){a.group.traverse(o=>{if(o.isInstancedMesh){o.dispose();o.geometry.dispose();o.material.dispose()}})}
test('genuine hexagonal branch geometry, facets and bounded mobile load',()=>{
 const a=make(),b=make({mobile:false})
 try {
   const m=mesh(a),d=mesh(b),p=m.geometry.attributes.position
   assert.ok(m.isInstancedMesh);assert.equal(a.group.children.length,1);assert.equal(m.count,6);assert.equal(d.count,10)
   assert.equal(m.material.isMeshPhysicalMaterial,true);assert.equal(m.material.transparent,true);assert.equal(m.material.ior,1.31)
   assert.ok(m.material.opacity<.9&&m.material.opacity>0);assert.equal(m.material.depthWrite,false)
   assert.ok(p.count/3*m.count<5500);assert.ok(d.geometry.attributes.position.count/3*d.count<17000)
   assert.ok(m.geometry.attributes.normal.count===p.count)
   for(let j=0;j<6;j++) {
     const x=Math.cos(j*Math.PI/3),y=Math.sin(j*Math.PI/3)
     let tip=false,branchLeft=false,branchRight=false,depth=false
     for(let i=0;i<p.count;i++) {
       const u=x*p.getX(i)+y*p.getY(i),v=-y*p.getX(i)+x*p.getY(i)
       if(u>.98&&Math.abs(v)<.005)tip=true
       if(u>.42&&u<.59&&v>.12&&v<.22)branchLeft=true
       if(u>.42&&u<.59&&v<-.12&&v>-.22)branchRight=true
       if(Math.abs(p.getZ(i))>.01)depth=true
     }
     assert.ok(tip&&branchLeft&&branchRight&&depth)
   }
 } finally{free(a);free(b)}
})
test('all rotated vertices remain inside reserved mobile and desktop layouts',()=>{
 const layouts=[{bounds:front},{bounds:back,mode:'back'},{bounds:front,mobile:false},{bounds:back,mobile:false,mode:'back'},
   {bounds:{minX:2.08,maxX:2.84,minY:-3.4,maxY:2.1},width:6.25,height:10},{bounds:{minX:0,maxX:.076,minY:0,maxY:.08}}]
 const matrix=new THREE.Matrix4(),v=new THREE.Vector3()
 for(const spec of layouts) {
   const a=make(spec),m=mesh(a),p=m.geometry.attributes.position,b=spec.bounds
   try {
     for(let n=0;n<180;n++) {
       a.update(frame(-19+n*.41))
       for(let i=0;i<m.count;i++) {m.getMatrixAt(i,matrix);for(let j=0;j<p.count;j++){
         v.fromBufferAttribute(p,j).applyMatrix4(matrix)
         assert.ok(Number.isFinite(v.z)&&v.x>=b.minX-2e-5&&v.x<=b.maxX+2e-5&&v.y>=b.minY-2e-5&&v.y<=b.maxY+2e-5)
       }}
     }
   } finally{free(a)}
 }
})
test('seeded face-specific slow fall, rotation and nonflashing constant alpha; reduced motion freezes',()=>{
 const a=make(),b=make(),c=make({seed:45}),d=make({mode:'back'})
 try{
   for(const s of [a,b,c,d])s.update(frame(5))
   assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
   const before=read(a),alpha=mesh(a).material.opacity
   a.update(frame(6));const after=read(a);assert.notDeepEqual(before,after);assert.ok(after[13]<before[13])
   assert.equal(mesh(a).material.opacity,alpha)
   a.update(frame(9,false));assert.deepEqual(read(a),after)
   a.update(frame(NaN));assert.deepEqual(read(a),after)
 } finally{for(const s of [a,b,c,d])free(s)}
})
test('invalid layout creates no resources, host-owned geometry/material/instance disposed exactly once',()=>{
 assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
 assert.equal(make({bounds:{minX:0,maxX:NaN,minY:0,maxY:1}}).group.children.length,0)
 const a=make(),m=mesh(a);let disposals=0
 for(const r of [m,m.geometry,m.material])r.addEventListener('dispose',()=>disposals++)
 free(a);assert.equal(disposals,3)
})

