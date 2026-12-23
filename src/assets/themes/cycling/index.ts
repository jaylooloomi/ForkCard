import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { AssetFrame, ThemeAsset } from '../../contract'

const TAU=Math.PI*2
const v=(x:number,y:number,z=0)=>new THREE.Vector3(x,y,z)
const fract=(x:number)=>x-Math.floor(x)
const rand=(seed:number)=>fract(Math.sin(seed*.0183+22.813)*43758.545312)
const cycling={
 kind:'theme',id:'cycling',title:'Cycling',
 create(ctx){
 if(ctx.mode==='front')return createFront(ctx)
  const group=new THREE.Group();group.name='theme:cycling'
  const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
  if(!(w>0&&h>0&&[minX,maxX,minY,maxY].every(Number.isFinite)))return {group,update(){}}
  const rig=new THREE.Group();rig.name='cycling:mini-road-stage';group.add(rig)
  const mobile=ctx.mobile,rad=mobile?8:14,round=mobile?1:2
  const mat=(c:number,roughness=.57,metalness=0)=>new THREE.MeshStandardMaterial({color:c,roughness,metalness})
  const paint=new THREE.MeshPhysicalMaterial({color:0x247e80,metalness:.52,roughness:.35,clearcoat:.4,clearcoatRoughness:.29})
  const steel=mat(0xb7c2c1,.27,.87),titanium=mat(0x647775,.34,.77),carbon=mat(0x242b2f,.58,.24)
  const rubber=mat(0x25272b,.92),sidewall=mat(0x494746,.8),saddleMat=mat(0x332e2a,.82),tape=mat(0xcba88c,.86)
  const asphalt=new THREE.MeshStandardMaterial({color:0x737777,roughness:.96}),sand=mat(0xd0b99c,.8),edge=mat(0x606d6d,.83),roadPaint=mat(0xf3e5bd,.74)
  const gold=mat(0xbda26c,.42,.65)
  const pale=mat(0xeee1ba,.77)
  const yAxis=v(0,1,0)
  function mesh(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,n=''){
   const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true
   if(n)o.name='cycling:'+n;p.add(o);return o
  }
  function box(p:THREE.Object3D,W:number,H:number,D:number,r:number,m:THREE.Material,x:number,y:number,z:number,n=''){
   return mesh(p,new RoundedBoxGeometry(W,H,D,round,r),m,x,y,z,n)
  }
  function tube(p:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r0:number,r1:number,m:THREE.Material,n=''){
   const d=b.clone().sub(a),o=mesh(p,new THREE.CylinderGeometry(r1,r0,d.length(),rad),m,...a.clone().addScaledVector(d,.5).toArray(),n)
   o.quaternion.setFromUnitVectors(yAxis,d.normalize());return o
  }
  function pathTube(p:THREE.Object3D,points:THREE.Vector3[],r:number,m:THREE.Material,n='',closed=false){
   return mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,closed,'centripetal'),mobile?18:32,r,mobile?5:8,closed),m,0,0,0,n)
  }
  // Display plinth and textured miniature asphalt strip.
  box(rig,4.52,.15,.82,.055,sand,0,-1.645,-.03,'plinth')
  box(rig,4.37,.07,.73,.018,asphalt,0,-1.535,-.03,'road')
  box(rig,4.33,.012,.067,.005,edge,0,-1.493,-.34,'shoulder')
  const dashGeo=new THREE.BoxGeometry(.29,.009,.028),dashes=new THREE.InstancedMesh(dashGeo,roadPaint,9)
  dashes.name='cycling:road-markings';rig.add(dashes)
  const dummy=new THREE.Object3D()
  for(let i=0;i<9;i++){dummy.position.set(-1.97+i*.49,-1.492,.246);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);dummy.updateMatrix();dashes.setMatrixAt(i,dummy.matrix)}
  // Spoked wheels, true XY-plane toroidal rubber tires; flanged hubs have depth.
  const R=.84,hubY=-.66,rear=v(-1.23,hubY),front=v(1.23,hubY)
  const tireG=new THREE.TorusGeometry(R-.044,.044,mobile?8:12,mobile?48:80)
  const rimG=new THREE.TorusGeometry(R-.097,.037,mobile?6:10,mobile?48:80)
  const stripG=new THREE.TorusGeometry(R-.051,.006,mobile?5:7,mobile?48:80)
  const spokeG=new THREE.CylinderGeometry(.005,.005,1,mobile?5:8,1)
  function axial(p:THREE.Object3D,r:number,H:number,m:THREE.Material,x:number,y:number,z:number,n=''){
   const o=mesh(p,new THREE.CylinderGeometry(r,r,H,mobile?16:24),m,x,y,z,n)
   o.rotation.x=Math.PI/2;return o
  }
  function wheel(c:THREE.Vector3,n:string){
   const o=new THREE.Group();o.name='cycling:'+n+'-wheel';o.position.copy(c);rig.add(o)
   mesh(o,tireG,rubber,0,0,0,n+'-tire')
   mesh(o,rimG,carbon,0,0,0,n+'-rim')
   mesh(o,stripG,sidewall,0,0,.035,n+'-sidewall')
   const count=mobile?24:32,spokes=new THREE.InstancedMesh(spokeG,steel,count);spokes.name='cycling:'+n+'-spokes';o.add(spokes)
   for(let i=0;i<count;i++){
    const a=i*TAU/count,sgn=(i%2===0?1:-1)
    const start=v(.069*Math.cos(a+sgn*.39),.069*Math.sin(a+sgn*.39),sgn*.081)
    const stop=v((R-.100)*Math.cos(a),(R-.100)*Math.sin(a),0)
    const d=stop.clone().sub(start)
    dummy.position.copy(start).addScaledVector(d,.5);dummy.scale.set(1,d.length(),1);dummy.quaternion.setFromUnitVectors(yAxis,d.normalize());dummy.updateMatrix();spokes.setMatrixAt(i,dummy.matrix)
   }
   spokes.computeBoundingBox();spokes.computeBoundingSphere()
   axial(o,.079,.19,steel,0,0,0,n+'-hub')
   // Brushed hub-end cap and two paired valve stem details, all rotate with wheel.
   axial(o,.039,.034,titanium,0,0,.107,n+'-hub-end')
   tube(o,v(0,R-.14,0),v(0,R-.085,0),.009,.004,steel,n+'-valve')
   return o
  }
  const rearWheel=wheel(rear,'rear'),frontWheel=wheel(front,'front')
  // Real diamond road frame: top/down/seat tubes with slanted steering head.
  const bb=v(-.23,-.46),seat=v(-.65,.74),headTop=v(.78,.66),headBot=v(.86,.29)
  tube(rig,seat,headTop,.054,.052,paint,'top-tube')
  tube(rig,bb,headBot,.068,.064,paint,'down-tube')
  tube(rig,bb,seat,.050,.052,paint,'seat-tube')
  tube(rig,headBot,headTop,.068,.068,paint,'head-tube')
  for(const sign of [-1,1]){
   const dropout=v(rear.x,rear.y,sign*.105)
   tube(rig,bb.clone().add(v(0,0,sign*.074)),dropout,.034,.025,paint,'chainstay'+sign)
   tube(rig,seat.clone().add(v(0,0,sign*.047)),dropout,.027,.023,paint,'seatstay'+sign)
   pathTube(rig,[headBot.clone().add(v(0,0,sign*.059)),v(.97,.06,sign*.094),v(1.08,-.25,sign*.103),front.clone().add(v(0,0,sign*.105))],.035,paint,'curved-fork'+sign)
  }
  // Seatpost and layered saddle with real curved top rails.
  const saddleTop=v(-.74,1.01)
  tube(rig,seat,v(-.74,.96),.034,.031,carbon,'seatpost')
  tube(rig,v(-.83,.93,-.055),v(-.56,.94,-.055),.011,.011,steel,'saddle-rail-far')
  tube(rig,v(-.83,.93,.055),v(-.56,.94,.055),.011,.011,steel,'saddle-rail-near')
  const saddle=box(rig,.47,.105,.247,.044,saddleMat,saddleTop.x,saddleTop.y,0,'saddle')
  saddle.rotation.z=-.045
  // Aerodynamic stem and two drop-bar curves in front of steering head.
  tube(rig,headTop,v(.743,.81),.038,.035,carbon,'steerer')
  tube(rig,v(.743,.81),v(.99,.84),.035,.031,titanium,'stem')
  for(const sign of [-1,1]){
   pathTube(rig,[v(.98,.84,0),v(.99,.84,sign*.13),v(1.04,.81,sign*.22),v(1.14,.74,sign*.24),v(1.18,.58,sign*.25),v(1.08,.49,sign*.25),v(.95,.52,sign*.25)],.026,tape,'drop-bar'+sign)
   box(rig,.072,.105,.06,.018,carbon,1.10,.766,sign*.237,'brake-hood'+sign).rotation.z=-.37
   pathTube(rig,[v(1.12,.73,sign*.24),v(1.17,.63,sign*.245),v(1.15,.58,sign*.25)],.008,steel,'brake-lever'+sign)
  }
  pathTube(rig,[v(1.1,.75,.225),v(.87,.88,.11),v(.72,.65,.10),v(.97,.23,.12)],.009,carbon,'brake-housing')
  // Bottle/holder, angled along down tube.
  const bottle=new THREE.Group();bottle.name='cycling:bottle';bottle.position.set(.31,.03,.035);bottle.rotation.z=-.92;rig.add(bottle)
  mesh(bottle,new THREE.CylinderGeometry(.068,.065,.27,rad),pale,0,0,0,'bottle-body')
  mesh(bottle,new THREE.CylinderGeometry(.049,.062,.05,rad),gold,0,.151,0,'bottle-cap')
  // Cassette and chainring sprockets, with physical teeth. Chainring drives crank.
  const driveZ=.154,r1=.25*14/32,r2=.25,rearCog=new THREE.Group(),crank=new THREE.Group()
  rearCog.name='cycling:rear-cassette';rearCog.position.copy(rear).add(v(0,0,driveZ));rig.add(rearCog)
  crank.name='cycling:crank';crank.position.copy(bb).add(v(0,0,driveZ));rig.add(crank)
  function sprocket(p:THREE.Object3D,radius:number,teeth:number,n:string){
   mesh(p,new THREE.TorusGeometry(radius-.018,.019,6,mobile?36:56),steel,0,0,0,n+'-ring')
   const spokeMat=titanium
   const bridges=new THREE.InstancedMesh(new THREE.CylinderGeometry(.012,.012,1,5),spokeMat,5)
   bridges.name='cycling:'+n+'-bridges';p.add(bridges)
   for(let i=0;i<5;i++){const a=i*TAU/5,d=v(Math.cos(a),Math.sin(a),0);dummy.position.copy(d.clone().multiplyScalar(radius*.47));dummy.scale.set(1,radius*.84,1);dummy.quaternion.setFromUnitVectors(yAxis,d);dummy.updateMatrix();bridges.setMatrixAt(i,dummy.matrix)}
   const tooth=new THREE.InstancedMesh(new THREE.BoxGeometry(.025,.035,.025),steel,teeth);tooth.name='cycling:'+n+'-teeth';p.add(tooth)
   for(let i=0;i<teeth;i++){const a=i*TAU/teeth;dummy.position.set(radius*Math.cos(a),radius*Math.sin(a),0);dummy.rotation.set(0,0,a-Math.PI/2);dummy.scale.setScalar(1);dummy.updateMatrix();tooth.setMatrixAt(i,dummy.matrix)}
   bridges.computeBoundingSphere();tooth.computeBoundingSphere()
  }
  sprocket(rearCog,r1,14,'cassette')
  sprocket(crank,r2,32,'chainring')
  axial(crank,.055,.056,steel,0,0,0,'bottom-bracket')
  tube(crank,v(0,0,.045),v(.31,0,.065),.025,.026,titanium,'near-crank-arm')
  tube(crank,v(0,0,-.26),v(-.31,0,-.275),.025,.026,titanium,'far-crank-arm')
  const nearPedal=new THREE.Group(),farPedal=new THREE.Group()
  nearPedal.position.set(.31,0,.117);nearPedal.name='cycling:near-pedal';crank.add(nearPedal)
  farPedal.position.set(-.31,0,-.33);farPedal.name='cycling:far-pedal';crank.add(farPedal)
  for(const p of [nearPedal,farPedal]){
   box(p,.17,.038,.15,.015,carbon,0,0,0,'pedal-platform')
   box(p,.13,.012,.029,.004,steel,0,.019,.055,'pedal-reflector')
  }
  // The belt centerline follows exact common external tangents to the two pitch circles.
  const c1=rear.clone().add(v(0,0,driveZ)),c2=bb.clone().add(v(0,0,driveZ)),dc=c2.clone().sub(c1)
  const phi=Math.atan2(dc.y,dc.x),offset=Math.acos((r1-r2)/dc.length())
  const upper=phi+offset,lower=phi-offset
  const at=(c:THREE.Vector3,r:number,a:number)=>c.clone().add(v(r*Math.cos(a),r*Math.sin(a),0))
  const arc=(c:THREE.Vector3,r:number,a:number,b:number,n:number,points:THREE.Vector3[])=>{for(let i=0;i<=n;i++)points.push(at(c,r,a+(b-a)*i/n))}
  const chainPoints:THREE.Vector3[]=[]
  arc(c1,r1,upper,lower+TAU,mobile?12:18,chainPoints)
  arc(c2,r2,lower,upper,mobile?18:26,chainPoints)
  // Closed polygon sampled by cumulative length; small chain plates follow tangent.
  const lengths=[0]
  for(let i=0;i<chainPoints.length;i++)lengths.push(lengths[i]+chainPoints[i].distanceTo(chainPoints[(i+1)%chainPoints.length]))
  const total=lengths[lengths.length-1],chainCount=mobile?50:76
  const links=new THREE.InstancedMesh(new THREE.BoxGeometry(.044,.026,.023),titanium,chainCount)
  links.name='cycling:chain-links';rig.add(links)
  const chainStep=(distance:number)=>{
   const f=(distance%total+total)%total
   let j=0;while(j<chainPoints.length-1&&lengths[j+1]<f)j++
   const a=chainPoints[j],b=chainPoints[(j+1)%chainPoints.length],d=b.clone().sub(a)
   const u=(f-lengths[j])/Math.max(1e-6,lengths[j+1]-lengths[j])
   dummy.position.copy(a).addScaledVector(d,u);dummy.rotation.set(0,0,Math.atan2(d.y,d.x));dummy.scale.setScalar(1);dummy.updateMatrix()
  }
  const phase=rand(ctx.seed)*TAU
  function update(frame:AssetFrame){
   const active=frame.motion&&Number.isFinite(frame.time)
   const t=active?frame.time:0,angle=active?-(t*.93+phase):0
   const crankAngle=angle*14/32
   rearWheel.rotation.z=angle;frontWheel.rotation.z=angle;rearCog.rotation.z=angle;crank.rotation.z=crankAngle
   nearPedal.rotation.z=-crankAngle;farPedal.rotation.z=-crankAngle
   const shift=angle*r1
   for(let i=0;i<chainCount;i++){chainStep(i*total/chainCount+shift);links.setMatrixAt(i,dummy.matrix)}
   links.instanceMatrix.needsUpdate=true;links.computeBoundingBox();links.computeBoundingSphere()
  }
  // Center safe reserve with margin allowed for all pedal/wheel rotations.
  const s=.92*Math.min(w/4.60,h/3.10)
  group.position.set((minX+maxX)*.5,(minY+maxY)*.5+.33*s,.55);group.scale.set(s,s,Math.min(s,.43))
  update({time:0,delta:0,motion:false});return {group,update}
 }
} satisfies ThemeAsset
export default cycling
