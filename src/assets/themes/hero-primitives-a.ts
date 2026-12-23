import * as THREE from 'three'
import type { ArtworkContext, AssetFrame, ArtworkInstance } from '../contract'
const TAU=Math.PI*2
type P=[number,number,number]
type Move=(t:number)=>void
/** Primitive geometry only; each theme composes and animates its own bespoke scene. */
export function hero(ctx:ArtworkContext,id:string,compose:(h:Hero)=>Move):ArtworkInstance{
 const group=new THREE.Group();group.name=`theme:${id}:front-hero`
 const bounds=ctx.bounds,w=bounds.maxX-bounds.minX,h=bounds.maxY-bounds.minY
 if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
 const rig=new THREE.Group();group.add(rig)
 const shape=new Hero(rig,ctx.mobile)
 const motion=compose(shape)
 // Sample every movement trajectory over a long interval and reserve 12% margins.
 const envelope=new THREE.Box3()
 for(let i=0;i<=48;i++){motion(i*.25);rig.updateMatrixWorld(true);envelope.union(new THREE.Box3().setFromObject(rig,true))}
 motion(0)
 const center=envelope.getCenter(new THREE.Vector3()),size=envelope.getSize(new THREE.Vector3())
 const s=.84*Math.min(w/size.x,h/size.y)
 rig.position.set(-center.x,-center.y,-center.z*.3)
 group.scale.set(s,s,Math.min(s,.50));group.position.set((bounds.minX+bounds.maxX)/2,(bounds.minY+bounds.maxY)/2,.58)
 return {group,update(frame:AssetFrame){motion(frame.motion&&Number.isFinite(frame.time)?frame.time:0)}}
}
export class Hero{
 readonly seg:number; readonly matCache=new Map<string,THREE.Material>()
 readonly root:THREE.Group;readonly mobile:boolean
 constructor(root:THREE.Group,mobile:boolean){this.root=root;this.mobile=mobile;this.seg=mobile?12:24}
 m(c:number,metal=0,rough=.62){let k=[c,metal,rough].join(); if(!this.matCache.has(k))this.matCache.set(k,new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:rough}));return this.matCache.get(k)!}
 node(name:string,x=0,y=0,z=0,p:THREE.Object3D=this.root){let g=new THREE.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g}
 mesh(name:string,g:THREE.BufferGeometry,c:number,x=0,y=0,z=0,p:THREE.Object3D=this.root,metal=0){let o=new THREE.Mesh(g,this.m(c,metal));o.name=name;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
 box(name:string,w:number,h:number,d:number,c:number,x=0,y=0,z=0,p:THREE.Object3D=this.root,metal=0){return this.mesh(name,new THREE.BoxGeometry(w,h,d),c,x,y,z,p,metal)}
 ball(name:string,r:number,c:number,x=0,y=0,z=0,p:THREE.Object3D=this.root){return this.mesh(name,new THREE.SphereGeometry(r,this.seg,Math.max(6,this.seg/2)),c,x,y,z,p)}
 disk(name:string,r:number,d:number,c:number,x=0,y=0,z=0,p:THREE.Object3D=this.root,metal=0){let g=new THREE.CylinderGeometry(r,r,d,this.seg);g.rotateX(Math.PI/2);return this.mesh(name,g,c,x,y,z,p,metal)}
 ring(name:string,r:number,t:number,c:number,x=0,y=0,z=0,p:THREE.Object3D=this.root,metal=0){return this.mesh(name,new THREE.TorusGeometry(r,t,this.mobile?5:8,this.seg*2),c,x,y,z,p,metal)}
 line(name:string,a:P,b:P,r:number,c:number,p:THREE.Object3D=this.root,metal=0){const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),d=to.clone().sub(from),mid=from.clone().add(to).multiplyScalar(.5);let o=this.mesh(name,new THREE.CylinderGeometry(r,r,d.length(),this.mobile?5:8),c,mid.x,mid.y,mid.z,p,metal);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o}
 poly(name:string,pts:[number,number][],depth:number,c:number,x=0,y=0,z=0,p:THREE.Object3D=this.root){const shape=new THREE.Shape();pts.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();return this.mesh(name,new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:6}),c,x,y,z,p)}
 path(name:string,points:P[],r:number,c:number,p:THREE.Object3D=this.root){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));return this.mesh(name,new THREE.TubeGeometry(curve,this.mobile?20:40,r,this.mobile?5:8,false),c,0,0,0,p)}
 marker(name:string,c:number,x:number,y:number,z:number,p:THREE.Object3D=this.root){return this.mesh(name,new THREE.OctahedronGeometry(.12,0),c,x,y,z,p)}
}
export const C={ink:0x263b40,cream:0xf3e2bf,teal:0x3c817d,blue:0x345c85,gold:0xcfa35d,copper:0xb76442,moss:0x67956e,steel:0x9ba9ab,white:0xf6f1e8,black:0x19262b,red:0xcd603f,night:0x20364d}
export {TAU}
