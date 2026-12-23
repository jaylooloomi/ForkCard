import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
const ids=['autumn-leaves','maple-leaves','butterflies','confetti','dandelion-seeds','floating-feathers','floating-lanterns','lotus-petals','rose-petals','pollen','fireflies','falling-stars','floating-particles','glitter','silver-shimmer']
const bounds={minX:-4.68,maxX:4.68,minY:-2.84,maxY:2.84}
const width=bounds.maxX-bounds.minX,height=bounds.maxY-bounds.minY
const times=[0,.25,.7,1.3,2.1,3,4.2,5.5,7.2,9,12,15,19,24,30,45,90]
const m=new THREE.Matrix4(),p=new THREE.Vector3(),s=new THREE.Vector3(),q=new THREE.Quaternion(),v=new THREE.Vector3()
const dispose=a=>a.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();for(const mat of Array.isArray(o.material)?o.material:[o.material]){if(!mat)continue;for(const x of Object.values(mat))if(x?.isTexture)x.dispose();mat.dispose()}})
const coverage=a=>{
 const union=new THREE.Box3(), active=new THREE.Box3(), cells=new Set()
 let draws=0,triangles=0,frames=0,meanX=0,meanY=0,motion=0,prior=[]
 for(let k=0;k<times.length;k++){
  a.update({time:times[k],delta:.016,motion:true});a.group.updateMatrixWorld(true)
  let frame=new THREE.Box3(),current=[]
  a.group.traverse(o=>{
   if(!o.isInstancedMesh)return
   if(k===0){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)*o.count/3}
   const pos=o.geometry.attributes.position
   const attrs=['aLight','aVisibility','aPulse','grainFade','aReflectance'].map(k=>o.geometry.getAttribute(k)).filter(Boolean)
   for(let n=0;n<o.count;n++){
    o.getMatrixAt(n,m);m.premultiply(o.matrixWorld);m.decompose(p,q,s)
    const visible=Math.max(s.x,s.y)>.008&&attrs.every(attr=>attr.getX(n)>.08)
    current.push(...m.elements)
    for(let j=0;j<pos.count;j++){
     v.fromBufferAttribute(pos,j).applyMatrix4(m)
     assert.ok(v.x>=bounds.minX-.001&&v.x<=bounds.maxX+.001&&v.y>=bounds.minY-.001&&v.y<=bounds.maxY+.001,'vertex escapes full card')
     union.expandByPoint(v)
     if(visible){active.expandByPoint(v);frame.expandByPoint(v)}
    }
    if(visible){const col=Math.min(3,Math.max(0,Math.floor(4*(p.x-bounds.minX)/width))),row=Math.min(2,Math.max(0,Math.floor(3*(p.y-bounds.minY)/height)));cells.add(row*4+col)}
   }
  })
  if(k&&current.some((x,j)=>Math.abs(x-prior[j])>.0002))motion++
  prior=current
  if(!frame.isEmpty()){frames++;meanX+=(frame.max.x-frame.min.x)/width;meanY+=(frame.max.y-frame.min.y)/height}
 }
 return {unionX:(union.max.x-union.min.x)/width,unionY:(union.max.y-union.min.y)/height,activeX:(active.max.x-active.min.x)/width,activeY:(active.max.y-active.min.y)/height,cells:cells.size,meanX:meanX/frames,meanY:meanY/frames,draws,triangles,motion}
}
for(const id of ids)test(id+' actual distributed full-card nature geometry, motion, and device budget',async()=>{
 const asset=(await import('../src/assets/effects/'+id+'/index.ts')).default
 for(const mode of ['front','back'])for(const mobile of [true,false]){
  const a=asset.create({mode,mobile,width:10,height:6.25,seed:2661,bounds})
  try{
   const r=coverage(a)
   console.log(id,mode,mobile?'mobile':'desktop',JSON.stringify(r))
   assert.ok(r.activeX>.65&&r.activeY>.65,id+' insufficient active full-card span')
   assert.ok(r.cells>=8,id+' insufficient 4×3 active field cells')
   assert.ok(r.motion>=times.length-2,id+' motion not evolving')
   assert.ok(r.draws<=2&&(!mobile||r.triangles<10000),id+' budget')
  }finally{dispose(a)}
 }
})
