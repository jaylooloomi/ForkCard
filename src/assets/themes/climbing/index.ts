import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { AssetFrame, ThemeAsset } from '../../contract'

const TAU=Math.PI*2
const fract=(a:number)=>a-Math.floor(a)
const rand=(i:number,s:number)=>fract(Math.sin(i*127.1+s*.013+32.91)*43758.5453)
const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
/** A faceted, seeded shallow limestone relief, with coherent warm mineral bands. */
function stoneGeometry(mobile:boolean,seed:number){
 const nx=mobile?11:18,ny=mobile?12:20,pos:number[]=[],colors:number[]=[],uv:number[]=[],idx:number[]=[]
 const colour=new THREE.Color()
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const x=3.76*(i/nx-.5),y=2.98*(j/ny-.5), n=j*(nx+1)+i
  const ridge=.044*Math.sin(x*4.2+y*2.8)+.04*Math.sin(x*6.3-y*2.1)+.035*(rand(n,seed)-.5)
  const jitter=(i===0||i===nx)?0:.09*(rand(n+425,seed)-.5)
  pos.push(x+jitter,y,.11+ridge);uv.push(i/nx,j/ny)
  const vein=Math.pow(.5+.5*Math.sin(y*8.1+.9*Math.sin(x*2.8)),4)
  colour.setRGB(.55+.08*vein,.425+.07*vein,.304+.065*vein)
  colour.multiplyScalar(.92+.14*rand(n+725,seed));colors.push(colour.r,colour.g,colour.b)
  if(i<nx&&j<ny){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;idx.push(a,b,d,a,d,c)}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
function gritTexture(seed:number,n:number){
 const a=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){const r=rand(i+745,seed),coarse=rand(Math.floor(i/n/4)*n+Math.floor(i%n/4),seed+37);const value=Math.round(212+29*r-28*coarse-(r<.035?42:0));a.set([value,value,value,255],i*4)}
 const t=new THREE.DataTexture(a,n,n,THREE.RGBAFormat);t.colorSpace=THREE.NoColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.name='climbing:seeded-mineral-grit';return t
}
const climbing={
 kind:'theme',id:'climbing',title:'Climbing',
 create(ctx){
 if(ctx.mode==='front')return createFront(ctx)
  const group=new THREE.Group();group.name='theme:climbing'
  const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
  if(!(w>0&&h>0&&[minX,maxX,minY,maxY].every(Number.isFinite)))return {group,update(){}}
  const rig=new THREE.Group();rig.name='climbing:stone-route';group.add(rig)
  const mobile=ctx.mobile,round=mobile?1:2,seg=mobile?10:18
  const mat=(c:number,r=.66,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m})
  const stone=new THREE.MeshStandardMaterial({vertexColors:true,map:null,roughness:.94,flatShading:true})
  const gravel=gritTexture(ctx.seed,mobile?64:128);stone.roughnessMap=gravel // granular mineral response; vertex colours provide stratified hue
  const back=mat(0x987e66,.87),base=mat(0xc9b395,.77),trim=mat(0x514c44,.83), bolt=mat(0xa0a5a0,.38,.7)
  const teal=mat(0x2f8e85,.64),ochre=mat(0xd59b36,.66),terracotta=mat(0xb7694c,.7),sage=mat(0x67817b,.73)
  const gripMats=[ochre,terracotta,sage,teal]
  const shell=mat(0xe6d9b8,.46),robot=mat(0x405451,.37,.22),joint=mat(0x6c7671,.34,.5),harness=mat(0x3f7575,.71),shoe=mat(0x504c45,.91),visor=mat(0x32484a,.23,.33),ropeMat=mat(0xd5a54d,.86)
  const eye=new THREE.MeshStandardMaterial({color:0x9dded1,emissive:0x73a9a0,emissiveIntensity:.24,roughness:.35})
  function mesh(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,n=''){
   const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;if(n)o.name='climbing:'+n;p.add(o);return o
  }
  function box(p:THREE.Object3D,W:number,H:number,D:number,r:number,m:THREE.Material,x:number,y:number,z:number,n=''){
   return mesh(p,new RoundedBoxGeometry(W,H,D,round,r),m,x,y,z,n)
  }
  box(rig,3.87,3.10,.17,.09,back,0,0,-.02,'limestone-wall-block')
  mesh(rig,stoneGeometry(mobile,ctx.seed),stone,0,0,0,'faceted-limestone-relief')
  // Thin base and contrasting chalk-pad lip, miniature ceramic display-style.
  box(rig,4.16,.13,.69,.055,base,0,-1.53,.20,'wall-plinth')
  box(rig,3.84,.06,.48,.021,trim,0,-1.435,.22,'chalk-pad')
  // Route holds: convex asymmetrical stones with inset metal screw details.
  const holds:[number,number,number,number,number][]=[
   [-1.48,-1.05,0,.29,.20],[-1.2,-.48,0,.22,.16],[-.91,.05,0,.32,.19],[-1.27,.49,0,.23,.24],[-.86,1.12,0,.34,.20],
   [1.46,-1.03,1,.31,.19],[1.16,-.50,1,.28,.16],[1.37,.02,1,.18,.27],[1.08,.64,1,.36,.16],[1.42,1.17,1,.25,.19],
   [-.60,-1.13,2,.26,.18],[.46,-1.13,3,.26,.19],[-.62,-.45,3,.23,.17],[.55,-.39,3,.27,.18],[-.60,.20,3,.28,.18],[.60,.15,3,.24,.17],[-.57,.76,3,.29,.18],[.50,.88,3,.28,.18],[.03,1.28,3,.35,.17],
   [-1.58,.92,2,.18,.15],[.06,-.70,2,.18,.21],[.03,.54,2,.17,.16]
  ]
  const holdG=new THREE.IcosahedronGeometry(1,mobile?0:1),screwG=new THREE.CylinderGeometry(.031,.031,.018,seg);screwG.rotateX(Math.PI/2)
    for(let k=0;k<4;k++){
   const entries=holds.filter(a=>a[2]===k)
   const o=new THREE.InstancedMesh(holdG,gripMats[k],entries.length);o.name='climbing:route-holds-'+k;rig.add(o);o.castShadow=true;o.receiveShadow=true
   const d=new THREE.Object3D()
   entries.forEach(([x,y,,sx,sy],i)=>{d.position.set(x,y,.19);d.scale.set(sx*.64,sy*.64,.095);d.rotation.set(.18*(rand(i,ctx.seed)-.5),.32*(rand(i+83,ctx.seed)-.5),.8*(rand(i+156,ctx.seed)-.5));d.updateMatrix();o.setMatrixAt(i,d.matrix)})
   o.instanceMatrix.needsUpdate=true
  }
  const screws=new THREE.InstancedMesh(screwG,bolt,holds.length);screws.name='climbing:inset-fasteners';rig.add(screws)
  const d=new THREE.Object3D()
  holds.forEach(([x,y],i)=>{d.position.set(x,y,.282);d.scale.setScalar(1);d.rotation.set(0,0,0);d.updateMatrix();screws.setMatrixAt(i,d.matrix)})
  // Rounded miniature robot, two articulated arms and legs, harness and chalk pouch.
  const automaton=new THREE.Group();automaton.name='climbing:miniature-robot';rig.add(automaton)
  const chassis=new THREE.Group();automaton.add(chassis);chassis.name='climbing:robot-chassis'
  box(chassis,.29,.39,.17,.075,shell,0,.015,0,'rounded-chassis')
  box(chassis,.24,.085,.192,.035,harness,0,-.105,0,'harness-band')
  box(chassis,.075,.13,.115,.032,ochre,.19,-.075,.022,'chalk-pouch')
  const head=box(chassis,.27,.235,.19,.062,shell,0,.29,.008,'helmet')
  const face=box(chassis,.214,.126,.025,.043,visor,0,.278,.107,'visor')
  // Twin pale display dots and tiny indicator; real geometry not texture.
  const dotG=new THREE.SphereGeometry(.025,seg,mobile?6:10)
  mesh(chassis,dotG,eye,-.054,.279,.125,'eye-left')
  mesh(chassis,dotG,eye,.054,.279,.125,'eye-right')
  const sphereG=new THREE.SphereGeometry(1,seg,mobile?7:12),limbG=new THREE.CylinderGeometry(.055,.061,1,seg,1)
  const jointG=new THREE.SphereGeometry(.064,seg,mobile?5:8)
  const yAxis=v(0,1,0),delta=v(0,0,0)
  function limb(n:string){
   const a=mesh(automaton,limbG,robot,0,0,0,n+'-upper')
   const b=mesh(automaton,limbG,shell,0,0,0,n+'-lower')
   const j=mesh(automaton,jointG,joint,0,0,0,n+'-joint')
   const extremity=mesh(automaton,sphereG,n.includes('arm')?robot:shoe,0,0,0,n+'-end')
   extremity.scale.set(.079,.064,.05)
   return {a,b,j,extremity}
  }
  const leftArm=limb('left-arm'),rightArm=limb('right-arm'),leftLeg=limb('left-leg'),rightLeg=limb('right-leg')
  function segment(o:THREE.Mesh,a:THREE.Vector3,b:THREE.Vector3){delta.subVectors(b,a);const L=Math.max(.001,delta.length());o.position.copy(a).addScaledVector(delta,.5);o.scale.set(1,L,1);o.quaternion.setFromUnitVectors(yAxis,delta.normalize())}
  function place(l:ReturnType<typeof limb>,start:THREE.Vector3,middle:THREE.Vector3,end:THREE.Vector3){segment(l.a,start,middle);segment(l.b,middle,end);l.j.position.copy(middle);l.extremity.position.copy(end)}
  // Short flexible decorative rope formed by actual cylinders along smooth curve.
  // It's an abstract display accessory, not a rigging or safety instructional model.
  const ropeCount=mobile?16:25,ropeG=new THREE.CylinderGeometry(.016,.016,1,mobile?5:8),rope=new THREE.InstancedMesh(ropeG,ropeMat,ropeCount)
  rope.name='climbing:gentle-rope';rope.castShadow=true;rope.frustumCulled=false;rig.add(rope)
  const p1=v(0,0,0),p2=v(0,0,0),rDir=v(0,0,0)
  const phase=rand(415,ctx.seed)*TAU
  function update(frame:AssetFrame){
   const active=frame.motion&&Number.isFinite(frame.time),t=active?frame.time:0
   const cycle=active?.5+.5*Math.sin(t*.52+phase):.36
   const reach=active?.5+.5*Math.sin(t*1.04+phase):.5
   const wiggle=active?.06*Math.sin(t*.86+phase):0
   const torsoX=.03+wiggle,torsoY=-.17+.31*cycle
   chassis.position.set(torsoX,torsoY,.51);chassis.rotation.z=-.05+.11*(reach-.5)
   head.rotation.z=.07*(reach-.5);face.rotation.z=.03*(reach-.5)
   // Alternating reach; one arm holds position while the opposite travels to the next visible route hold.
   const high=THREE.MathUtils.smoothstep(reach,.12,.88),rightHigh=1-high
   const lEnd=v(-.58,.20+.54*high,.302),rEnd=v(.56,.15+.70*rightHigh,.302)
   const leftStart=v(torsoX-.14,torsoY+.135,.50),rightStart=v(torsoX+.14,torsoY+.135,.50)
   place(leftArm,leftStart,v((lEnd.x+leftStart.x)*.5-.065,(lEnd.y+leftStart.y)*.52-.08,.55),lEnd)
   place(rightArm,rightStart,v((rEnd.x+rightStart.x)*.5+.065,(rEnd.y+rightStart.y)*.52-.08,.56),rEnd)
   const leftFoot=v(-.40,-.91+.46*rightHigh,.325),rightFoot=v(.42,-.91+.49*high,.325)
   const ls=v(torsoX-.09,torsoY-.16,.49),rs=v(torsoX+.09,torsoY-.16,.49)
   place(leftLeg,ls,v((leftFoot.x+ls.x)*.5-.06,(leftFoot.y+ls.y)*.48+.03,.55),leftFoot)
   place(rightLeg,rs,v((rightFoot.x+rs.x)*.5+.065,(rightFoot.y+rs.y)*.48+.035,.54),rightFoot)
   function curve(q:number,p:THREE.Vector3){
    const tail=q>.66?1:0
    if(!tail){const u=q/.66;p.set(THREE.MathUtils.lerp(.045,torsoX+.12,u)+.07*Math.sin(Math.PI*u)*Math.sin(t*.73+phase),THREE.MathUtils.lerp(1.34,torsoY-.08,u),.33+.19*u)}
    else{const u=(q-.66)/.34;p.set(torsoX+.12+.17*Math.sin(u*Math.PI)+.09*u,THREE.MathUtils.lerp(torsoY-.08,-1.38,u),.52-.10*u)}
   }
   for(let i=0;i<ropeCount;i++){curve(i/ropeCount,p1);curve((i+1)/ropeCount,p2);rDir.subVectors(p2,p1);const len=Math.max(.001,rDir.length());d.position.copy(p1).addScaledVector(rDir,.5);d.quaternion.setFromUnitVectors(yAxis,rDir.normalize());d.scale.set(1,len,1);d.updateMatrix();rope.setMatrixAt(i,d.matrix)}
   rope.instanceMatrix.needsUpdate=true;rope.computeBoundingBox();rope.computeBoundingSphere()
  }
  // Geometry envelope includes all grips, climbing poses and miniature plinth.
  const s=.92*Math.min(w/4.20,h/3.25)
  group.position.set((minX+maxX)/2,(minY+maxY)/2,.55);group.scale.set(s,s,Math.min(s,.43))
  update({time:0,delta:0,motion:false});return {group,update}
 }
} satisfies ThemeAsset
export default climbing

