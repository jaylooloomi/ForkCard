import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ArtworkContext, ArtworkInstance, AssetFrame } from '../contract.ts'
/** Geometry, materials and safe framing only; every theme owns its composition. */
function kit(root:THREE.Group,mobile:boolean){
 const mat=(color:number,metalness=0,roughness=.53)=>new THREE.MeshStandardMaterial({color,metalness,roughness})
 const mesh=(g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,parent:THREE.Object3D=root,name='')=>{
   const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.name=name;o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
 }
 const group=(x=0,y=0,z=0,parent:THREE.Object3D=root,name='')=>{const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g}
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,p:THREE.Object3D=root,n='',r=0)=>
   mesh(r?new RoundedBoxGeometry(w,h,d,mobile?1:2,Math.min(r,w*.45,h*.45,d*.45)):new THREE.BoxGeometry(w,h,d),m,x,y,z,p,n)
 const ball=(rx:number,ry:number,rz:number,x:number,y:number,z:number,m:THREE.Material,p:THREE.Object3D=root,n='')=>{
   const o=mesh(new THREE.SphereGeometry(1,mobile?12:20,mobile?8:14),m,x,y,z,p,n);o.scale.set(rx,ry,rz);return o
 }
 const cyl=(top:number,bottom:number,h:number,x:number,y:number,z:number,m:THREE.Material,p:THREE.Object3D=root,n='')=>
   mesh(new THREE.CylinderGeometry(top,bottom,h,mobile?16:28),m,x,y,z,p,n)
 const disc=(r:number,d:number,x:number,y:number,z:number,m:THREE.Material,p:THREE.Object3D=root,n='')=>{const o=cyl(r,r,d,x,y,z,m,p,n);o.rotation.x=Math.PI/2;return o}
 const ring=(r:number,t:number,x:number,y:number,z:number,m:THREE.Material,p:THREE.Object3D=root,n='')=>
   mesh(new THREE.TorusGeometry(r,t,mobile?6:10,mobile?24:48),m,x,y,z,p,n)
 const tube=(points:number[][],r:number,m:THREE.Material,p:THREE.Object3D=root,n='')=>
   mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(v[0],v[1],v[2]))),mobile?18:36,r,mobile?6:8,false),m,0,0,0,p,n)
 const shape=(points:number[][],d:number,x:number,y:number,z:number,m:THREE.Material,p:THREE.Object3D=root,n='')=>{
   const s=new THREE.Shape();points.forEach((q,i)=>i?s.lineTo(q[0],q[1]):s.moveTo(q[0],q[1]));s.closePath()
   return mesh(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:1,curveSegments:mobile?6:12,steps:1}),m,x,y,z,p,n)
 }
 return {root,mobile,mat,mesh,group,box,ball,cyl,disc,ring,tube,shape}
}
type Kit=ReturnType<typeof kit>
/** Pose the actual 3D geometry around the entire bounded periodic motion
 * before fitting. The reserved card column, not viewport size, determines
 * the scale; an extra safety inset protects printed text and QR. */
export function frontHero(ctx:ArtworkContext,id:string,build:(k:Kit)=>((phase:number)=>void)):ArtworkInstance{
 const group=new THREE.Group();group.name='theme:'+id+':front-hero'
 const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
 if(![minX,maxX,minY,maxY].every(Number.isFinite)||w<.15||h<.15){group.visible=false;return {group,update(){}}}
 const hero=new THREE.Group();hero.name='front-composition';group.add(hero)
 const pose=build(kit(hero,ctx.mobile))
 const seed=((ctx.seed>>>0)%997)/997*Math.PI*2,env=new THREE.Box3(),sample=new THREE.Box3()
 for(let i=0;i<36;i++){pose(seed+i*Math.PI/18);hero.updateMatrixWorld(true);env.union(sample.setFromObject(hero))}
 if(env.isEmpty()){group.visible=false;return {group,update(){}}}
 const size=env.getSize(new THREE.Vector3()),center=env.getCenter(new THREE.Vector3())
 const scale=Math.min(w*.89/Math.max(.01,size.x),h*.89/Math.max(.01,size.y))
 hero.scale.setScalar(scale);hero.position.set((minX+maxX)/2-center.x*scale,(minY+maxY)/2-center.y*scale,.38-env.min.z*scale)
 pose(seed)
 return {group,update(frame:AssetFrame){if(!frame.motion||!Number.isFinite(frame.time))return;pose(seed+frame.time*.82)}}
}
