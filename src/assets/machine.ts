import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {V3,World} from './kit/world.ts'

// Bake rigid parts into their joint's coordinates. Keep pivots, lamps and
// instanced parts independent so the animation never needs to rebuild a mesh.
export function assemble(root:THREE.Group,...joints:THREE.Group[]){
 const moving=new Set(joints)
 root.updateWorldMatrix(true,true)
 for(const group of [root,...joints]){
  const parts=new Map<THREE.Material,THREE.BufferGeometry[]>()
  const inverse=group.matrixWorld.clone().invert()
  const visit=(o:THREE.Object3D)=>{
   if(moving.has(o as THREE.Group)||o instanceof THREE.InstancedMesh)return
   if(o instanceof THREE.Mesh){
    const g:THREE.BufferGeometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry
    if(g!==o.geometry)o.geometry.dispose()
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
    const batch=parts.get(o.material)??[]
    batch.push(g);parts.set(o.material,batch);o.removeFromParent()
   }else for(const child of [...o.children])visit(child)
  }
  for(const child of [...group.children])visit(child)
  for(const [mat,batch] of parts){
   const mesh=new THREE.Mesh(mergeGeometries(batch),mat)
   mesh.castShadow=mesh.receiveShadow=true
   group.add(mesh)
   for(const g of batch)g.dispose()
  }
 }
}

export function machine(w:World){
 const plate=(g:THREE.Object3D,m:THREE.Material,z:number,d:number,xy:number[][],bevel=.018)=>{
  const shape=new THREE.Shape(xy.map(([x,y])=>new THREE.Vector2(x,y)))
  return w.extrude(shape,d,m,[0,0,z-d],g,bevel)
 }
 const disc=(g:THREE.Object3D,m:THREE.Material,r:number,h:number,p:V3,n=32)=>{
  const mesh=w.cyl(r,r,h,m,p,g,n);mesh.rotation.x=Math.PI/2;return mesh
 }
 const bar=(g:THREE.Object3D,m:THREE.Material,a:V3,b:V3,r:number,r2=r)=>{
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start)
  const mesh=w.cyl(r2,r,delta.length(),m,start.lerp(end,.5).toArray(),g,12)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize())
  return mesh
 }
 const block=(g:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number,rz=0)=>{
  const mesh=w.add(new THREE.BoxGeometry(sx,sy,sz),m,[x,y,z],g);mesh.rotation.z=rz;return mesh
 }
 return {plate,disc,bar,block}
}
