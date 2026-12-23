import {createFront} from './front.ts'
import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'

/** Original mini robotic transfer cell: procedural geometry and analytic IK. */
const factoryAutomation: ThemeAsset = {
  kind:'theme',id:'factory-automation',title:'Factory Automation',
  create(ctx) {
 if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group(), scene=new THREE.Group()
    group.name='factory-automation';group.add(scene)
    const width=Math.max(0,ctx.bounds.maxX-ctx.bounds.minX)
    const height=Math.max(0,ctx.bounds.maxY-ctx.bounds.minY)
    const scale=Math.min(width/6.85,height/4.15)
    scene.scale.setScalar(Number.isFinite(scale)?scale:0)
    scene.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2,.30)
    const metal=new THREE.MeshStandardMaterial({color:0xb4bbb9,metalness:.72,roughness:.32})
    const steel=new THREE.MeshStandardMaterial({color:0x526265,metalness:.78,roughness:.39})
    const black=new THREE.MeshStandardMaterial({color:0x19272b,metalness:.12,roughness:.65})
    const rubber=new THREE.MeshStandardMaterial({color:0x36413f,roughness:.88})
    const enamel=new THREE.MeshStandardMaterial({color:0xe0a14d,metalness:.27,roughness:.32})
    const darkOrange=new THREE.MeshStandardMaterial({color:0xba6235,metalness:.40,roughness:.40})
    const deck=new THREE.MeshStandardMaterial({color:0x8d8e84,metalness:.35,roughness:.63})
    const partMaterial=new THREE.MeshStandardMaterial({color:0x80adb3,metalness:.51,roughness:.30})
    const lens=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})
    const screenMat=new THREE.MeshStandardMaterial({color:0x153737,roughness:.35,emissive:0x133b3a,emissiveIntensity:.5})
    const boxGeo=new THREE.BoxGeometry(1,1,1), cylGeo=new THREE.CylinderGeometry(.5,.5,1,ctx.mobile?10:18)
    const object=new THREE.Object3D()
    function box(parent:THREE.Group,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,name='') {
      const m=new THREE.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.name=name
      m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
    }
    function cylinder(parent:THREE.Group,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,name='') {
      const m=new THREE.Mesh(cylGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,w);m.rotation.x=Math.PI/2;m.name=name
      m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
    }
    function instances(parent:THREE.Group,mat:THREE.Material,geo:THREE.BufferGeometry,name:string,poses:number[][]) {
      const mesh=new THREE.InstancedMesh(geo,mat,poses.length);mesh.name=name
      poses.forEach(([x,y,z,w,h,d,rx,ry,rz],i)=>{
        object.position.set(x!,y!,z!);object.scale.set(w!,h!,d!)
        object.rotation.set(rx??0,ry??0,rz??0);object.updateMatrix();mesh.setMatrixAt(i,object.matrix)
      });mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh)
      return mesh
    }
    box(scene,deck,0,-1.69,.16,6.52,.13,.76,'factory-cell-platform')
    const legs:number[][]=[],rails:number[][]=[], rollers:number[][]=[], hazards:number[][]=[]
    for (const center of [-1.94,1.94]) {
      box(scene,black,center,-1.09,.34,2.55,.22,.62,'conveyor-frame')
      box(scene,rubber,center,-.87,.34,2.46,.12,.46,'conveyor-belt')
      for (const x of [center-.9,center+.9]) legs.push([x,-1.37,.30,.12,.52,.13])
      for (const z of [.10,.60])rails.push([center,-.91,z,2.54,.10,.08])
      for(let n=0;n<11;n++)rollers.push([center-1.10+n*.22,-.797,.32,.104,.48,.104,Math.PI/2])
      for(let n=0;n<6;n++)hazards.push([center-1.12+n*.41,-1.035,.66,.13,.08,.022,0,0,-.42])
    }
    instances(scene,metal,boxGeo,'conveyor-support-legs',legs)
    instances(scene,steel,boxGeo,'conveyor-side-rails',rails)
    instances(scene,metal,cylGeo,'conveyor-rollers',rollers)
    instances(scene,enamel,boxGeo,'safety-markings',hazards)
    const beltStrips=instances(scene,steel,boxGeo,'moving-belt-treads',Array.from({length:12},()=>[0,0,0,.09,.012,.45]))
    // Base, servo motor and two articulated arms. Link bodies and piston rods use true geometry.
    const robot=new THREE.Group();robot.name='robot-pick-and-place';scene.add(robot)
    box(robot,steel,0,-1.36,.01,1.30,.37,.66,'robot-foundation')
    box(robot,black,0,-1.1,.03,.69,.20,.54,'servo-base')
    box(robot,enamel,0,-.78,.04,.55,.48,.51,'servo-housing')
    const pivotX=.06,pivotY=-.37,L1=1.20,L2=1.00
    const shoulder=new THREE.Group();shoulder.name='shoulder-joint';shoulder.position.set(pivotX,pivotY,.36);robot.add(shoulder)
    const elbow=new THREE.Group();elbow.name='elbow-joint';elbow.position.x=L1;shoulder.add(elbow)
    function segment(parent:THREE.Group,length:number,isUpper:boolean){
      box(parent,darkOrange,length/2,0,0,length-.22,.33,.30,isUpper?'upper-servo-link':'lower-servo-link')
      box(parent,enamel,length/2,0,.175,length-.29,.26,.12)
      box(parent,metal,length/2,-.12,.24,length-.55,.095,.065)
      cylinder(parent,steel,0,0,0,.47,.33,'joint-bearing')
      cylinder(parent,metal,0,0,.185,.31,.09,'machined-bushing')
      cylinder(parent,black,0,0,.24,.12,.055,'servo-shaft-cap')
      const boltPos=[]
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5
        boltPos.push([Math.cos(a)*.16,Math.sin(a)*.16,.255,.047,.035,.047,Math.PI/2])
      }
      instances(parent,metal,cylGeo,'bearing-fasteners',boltPos)
    }
    segment(shoulder,L1,true);segment(elbow,L2,false)
    const wrist=new THREE.Group();wrist.name='wrist-joint';wrist.position.x=L2;elbow.add(wrist)
    cylinder(wrist,steel,0,0,0,.28,.29,'wrist-servo')
    box(wrist,metal,0,-.11,.15,.29,.20,.25,'pneumatic-gripper')
    const left=box(wrist,black,-.16,-.26,.21,.075,.23,.14,'left-gripper-jaw')
    const right=box(wrist,black,.16,-.26,.21,.075,.23,.14,'right-gripper-jaw')
    // Cable flexes with joints; use a bounded 3-point polyline in the robot plane.
    const cableGeo=new THREE.BufferGeometry()
    cableGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3))
    const cable=new THREE.Line(cableGeo,new THREE.LineBasicMaterial({color:0x293337}))
    cable.name='flex-cable';robot.add(cable);cable.frustumCulled=false
    // Workpiece contains physically raised edge and keyed slot.
    const workpiece=new THREE.Group();workpiece.name='transferred-workpiece';scene.add(workpiece)
    box(workpiece,partMaterial,0,0,.0,.33,.19,.26,'billet')
    box(workpiece,metal,0,.105,.012,.29,.026,.23)
    box(workpiece,black,0,.125,.10,.105,.014,.025,'inspection-notch')
    // Status tower, cabinet and physical tri-color lenses.
    box(scene,steel,2.84,-1.35,.12,.64,.52,.33,'controller-cabinet')
    box(scene,screenMat,2.84,-1.29,.301,.43,.27,.021,'controller-screen')
    const lamps=instances(scene,lens,cylGeo,'cell-status-lights',[
      [2.83,-.47,.24,.16,.085,.16],[2.83,-.35,.24,.16,.085,.16],[2.83,-.23,.24,.16,.085,.16]
    ])
    box(scene,metal,2.83,-.63,.25,.07,.26,.07,'signal-tower')
    const lightColor=new THREE.Color(),xPick=-1.65,xPlace=1.65
    const low=-.45, high=.48, cycle=5.85
    const apex=pivotY+L1+L2-.001
    const seedPhase=((Math.imul(ctx.seed|0,1664525)+1013904223)>>>0)/4294967296*cycle
    const ease=(v:number)=>{v=THREE.MathUtils.clamp(v,0,1);return v*v*(3-2*v)}
    const mix=(a:number,b:number,v:number)=>THREE.MathUtils.lerp(a,b,ease(v))
    function update(frame:{time:number;delta:number;motion:boolean}) {
      const raw=Number.isFinite(frame.time)?frame.time:0
      const t=frame.motion?((raw+seedPhase)%cycle+cycle)%cycle:2.52
      let tx=xPick,ty=high,clamp=0
      if(t<.95){tx=xPick;ty=high}
      else if(t<1.43){ty=mix(high,low,(t-.95)/.48)}
      else if(t<1.62){ty=low;clamp=ease((t-1.43)/.19)}
      else if(t<2.10){ty=mix(low,high,(t-1.62)/.48);clamp=1}
      else if(t<3.0){
        const transfer=(t-2.10)/.9
        if(transfer<.5){tx=mix(xPick,pivotX,transfer*2);ty=mix(high,apex,transfer*2)}
        else {tx=mix(pivotX,xPlace,(transfer-.5)*2);ty=mix(apex,high,(transfer-.5)*2)}
        clamp=1
      }
      else if(t<3.47){tx=xPlace;ty=mix(high,low,(t-3.0)/.47);clamp=1}
      else if(t<3.67){tx=xPlace;ty=low;clamp=1-ease((t-3.47)/.2)}
      else if(t<4.15){tx=xPlace;ty=mix(low,high,(t-3.67)/.48)}
      else if(t<5.18){
        const transfer=(t-4.15)/1.03
        if(transfer<.5){tx=mix(xPlace,pivotX,transfer*2);ty=mix(high,apex,transfer*2)}
        else {tx=mix(pivotX,xPick,(transfer-.5)*2);ty=mix(apex,high,(transfer-.5)*2)}
      }
      const dx=tx-pivotX,dy=ty-pivotY
      const distance=Math.min(L1+L2-.001,Math.max(Math.abs(L1-L2)+.001,Math.hypot(dx,dy)))
      const branch=tx<pivotX?-1:1
      const a=Math.atan2(dy,dx)+branch*Math.acos(THREE.MathUtils.clamp((L1*L1+distance*distance-L2*L2)/(2*L1*distance),-1,1))
      const b=-branch*Math.acos(THREE.MathUtils.clamp((distance*distance-L1*L1-L2*L2)/(2*L1*L2),-1,1))
      // Elbow-up solve; wrist counterrotates to keep jaws vertical.
      shoulder.rotation.z=a;elbow.rotation.z=b;wrist.rotation.z=-(a+b)
      left.position.x=-.235+.045*clamp;right.position.x=.235-.045*clamp
      const ex=pivotX+L1*Math.cos(a),ey=pivotY+L1*Math.sin(a)
      const wx=ex+L2*Math.cos(a+b),wy=ey+L2*Math.sin(a+b)
      const pos=cableGeo.attributes.position!
      pos.setXYZ(0,pivotX,pivotY,.19);pos.setXYZ(1,ex,ey,.19);pos.setXYZ(2,wx,wy,.19);pos.needsUpdate=true
      // The part follows the analytic endpoint, with a fixed gripper contact offset.
      if(t<1.62)workpiece.position.set(mix(-2.84,xPick,t/.95),low-.25,.57)
      else if(t<3.67)workpiece.position.set(wx,wy-.25,.57)
      else workpiece.position.set(mix(xPlace,2.84,(t-3.67)/(cycle-3.67)),low-.25,.57)
      for(let i=0;i<12;i++){
        const lane=i<6?-1:1
        const shift=lane<0?ease(t/.95):ease((t-3.67)/(cycle-3.67))
        const x=lane*1.94-1.10+(((i%6)/6+shift*.48)%1)*2.2
        object.position.set(x,-.802,.34);object.rotation.set(0,0,0);object.scale.set(.07,.018,.46);object.updateMatrix()
        beltStrips.setMatrixAt(i,object.matrix)
      }
      beltStrips.instanceMatrix.needsUpdate=true;beltStrips.computeBoundingBox();beltStrips.computeBoundingSphere()
      const active=clamp>.45
      const colors=[0x6b3327,active?0xf4b34f:0x695233,active?0x2d694d:0x80e9b1]
      for(let i=0;i<3;i++){lightColor.set(colors[i]!);lamps.setColorAt(i,lightColor)}
      if(lamps.instanceColor)lamps.instanceColor.needsUpdate=true
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
}
export default factoryAutomation
