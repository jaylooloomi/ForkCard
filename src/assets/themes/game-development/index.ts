import {createFront} from './front.ts'
import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'

/** Original game-design workbench: a tiny editable voxel level, a sculpted
 * controller, a stack of production assets, and a moving test avatar. */
const theme: ThemeAsset = {
  kind:'theme', id:'game-development', title:'Game development',
  create(ctx) {
 if(ctx.mode==='front')return createFront(ctx)
    const root = new THREE.Group(), stage = new THREE.Group()
    root.name='game-development-workbench'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0))return {group:root,update(){}}
    stage.scale.setScalar(Math.min(w/6.8,h/2.86))
    stage.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2,.32)
    root.add(stage)
    const mat=(color:number,metalness=0,roughness=.48)=>new THREE.MeshStandardMaterial({color,metalness,roughness})
    const oak=mat(0x8a664f,0,.64), darkOak=mat(0x46382e,0,.68), shell=mat(0x293744,.13,.35), bezel=mat(0x131e2b,.15,.32), edge=mat(0x98a7ac,.65,.24)
    const screen=new THREE.MeshStandardMaterial({color:0x163340,emissive:0x18303c,emissiveIntensity:.56,roughness:.3})
    const mint=mat(0x75c9b2,.1,.43), coral=mat(0xe59a7b,.05,.42), cream=mat(0xf5dbb7,0,.52)
    const black=mat(0x101921,0,.73), grip=mat(0x46555d,.04,.61)
    const keyMat=mat(0xd6d8c7,.07,.61)
    const glow=new THREE.MeshBasicMaterial({color:0xc7fbd2,toneMapped:false})
    const unit=new THREE.BoxGeometry(1,1,1)
    function group(parent:THREE.Group,name:string,x=0,y=0,z=0){const g=new THREE.Group();g.name='game-development:'+name;g.position.set(x,y,z);parent.add(g);return g}
    function mesh(parent:THREE.Group,name:string,geo:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number){const a=new THREE.Mesh(geo,m);a.name='game-development:'+name;a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;parent.add(a);return a}
    function box(parent:THREE.Group,name:string,m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number){const a=mesh(parent,name,unit,m,x,y,z);a.scale.set(sx,sy,sz);return a}
    function disk(parent:THREE.Group,name:string,m:THREE.Material,x:number,y:number,z:number,r:number,depth:number){
      const a=mesh(parent,name,new THREE.CylinderGeometry(r,r,depth,ctx.mobile?16:28),m,x,y,z);a.rotation.x=Math.PI/2;return a
    }
    // Modern oiled bench, with beveled-lip effect and a weighted monitor stand.
    box(stage,'desk-edge',darkOak,0,-1.22,.18,6.42,.14,.70)
    box(stage,'desk-top',oak,0,-1.095,.22,6.31,.15,.75)
    for(const x of [-2.76,2.78])box(stage,'desk-foot',shell,x,-1.33,.17,.18,.08,.52)
    const monitor=group(stage,'editor-monitor',-1.48,.16,.26)
    box(monitor,'monitor-case',shell,0,0,0,3.54,1.93,.18)
    box(monitor,'monitor-inset',bezel,0,.015,.104,3.38,1.77,.07)
    box(monitor,'editor-screen',screen,0,.025,.155,3.20,1.61,.03)
    box(monitor,'weighted-stand',edge,0,-1.07,-.01,.19,.35,.14)
    box(monitor,'stand-foot',edge,0,-1.21,.14,.79,.075,.36)
    box(monitor,'indicator',glow,1.47,-.86,.145,.064,.024,.013)
    const content=group(monitor,'voxel-level',-.31,-.09,.197)
    // Isometric layout drawn as true 3D low-poly voxel blocks from one
    // orthographic camera-relative orientation; no screenshot or game assets.
    const viewport=new THREE.Group();content.add(viewport)
    const cell= .32
    const tmp=new THREE.Object3D(), c=new THREE.Color()
    const world=new THREE.Group()
    world.rotation.set(.58,-.34,.20)
    world.scale.setScalar(.78)
    viewport.add(world)
    const blockMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.67})
    const tiles=new THREE.InstancedMesh(unit,blockMat,20)
    tiles.name='game-development:editable-terrain';world.add(tiles)
    const seed=(ctx.seed>>>0)
    function set(i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number,color:number,inst:THREE.InstancedMesh){tmp.position.set(x,y,z);tmp.rotation.set(0,0,0);tmp.scale.set(sx,sy,sz);tmp.updateMatrix();inst.setMatrixAt(i,tmp.matrix);inst.setColorAt(i,c.setHex(color))}
    const colors=[0x6fa59b,0x8ebc97,0x479b8c,0x83b5b0]
    let k=0
    for(let row=0;row<4;row++)for(let col=0;col<5;col++){
      const height=(row===3&&col>=3)? .25: .12
      set(k++,(col-2)*cell,(row-1.5)*cell,-.05+height/2,cell*.96,cell*.96,height,colors[(seed+col*13+row*7)%4]!,tiles)
    }
    tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor!.needsUpdate=true
    const route=[[-2,-1.5],[-1,-1.5],[0,-1.5],[1,-1.5],[1,-.5],[1,.5],[2,.5]]
    const path=new THREE.InstancedMesh(unit,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.73}),route.length)
    path.name='game-development:navmesh-route'; world.add(path)
    route.forEach(([x,y],i)=>set(i,x!*cell,y!*cell,.11,cell*.69,cell*.69,.035,0xe7ca91,path))
    path.instanceMatrix.needsUpdate=true;path.instanceColor!.needsUpdate=true
    // The test avatar is a truly geometric toy character with a moving
    // articulated stepping leg pair, not a sprite of an existing game.
    const p=group(world,'test-avatar',0,0,.23), body=box(p,'avatar-torso',coral,0,0,.09,.145,.125,.17)
    const head=box(p,'avatar-head',cream,0,0,.23,.17,.16,.15)
    box(p,'avatar-face',bezel,0,-.081,.24,.10,.021,.045)
    const left=box(p,'avatar-left-foot',shell,-.038,0,-.02,.055,.11,.09)
    const right=box(p,'avatar-right-foot',shell,.038,0,-.02,.055,.11,.09)
    body.castShadow=false;head.castShadow=false
    const goal=group(world,'goal-marker',2*cell,.5*cell,.21)
    box(goal,'goal-stand',cream,0,0,.11,.04,.04,.31)
    box(goal,'goal-flag',mint,.10,0,.23,.18,.045,.11)
    // Editor toolbar + object inspector: abstract marks, no personal text.
    const uiMat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})
    const ui=new THREE.InstancedMesh(unit,uiMat,16)
    ui.name='game-development:editor-interface';monitor.add(ui)
    for(let i=0;i<6;i++)set(i,-1.39+i*.25,.70,.181,.16,.075,.012,i===2?0xc4e6b1:0x7fabb5,ui)
    set(6,1.00,.03,.18,.02,1.29,.012,0x4d6974,ui)
    for(let i=0;i<9;i++)set(i+7,1.27,.51-i*.14,.183,.22-(i%3)*.05,.044,.013,[0xabc7c6,0xe7c39c,0x85bdab][i%3]!,ui)
    ui.instanceMatrix.needsUpdate=true;ui.instanceColor!.needsUpdate=true
    const keyboard=group(stage,'keyboard',-1.57,-.91,.68)
    box(keyboard,'keyboard-case',shell,0,.02,0,1.82,.35,.14)
    const keys=new THREE.InstancedMesh(unit,keyMat,24);keys.name='game-development:keyboard-keys';keyboard.add(keys)
    for(let i=0;i<24;i++)set(i,(i%12-5.5)*.14,Math.floor(i/12)*.125-.045,.082,.108,.095,.035,0xd6d8c7,keys)
    keys.instanceMatrix.needsUpdate=true;keys.instanceColor!.needsUpdate=true
    // Controller silhouette is a sculpted extruded shape with rounded grips,
    // distinct precision controls and a visible inset housing seam.
    const pad=group(stage,'controller',1.80,-.27,.44)
    pad.rotation.z=-.07;pad.rotation.y=-.10
    const shape=new THREE.Shape()
    shape.moveTo(-1.05,.40);shape.bezierCurveTo(-1.29,.38,-1.32,-.20,-1.17,-.58)
    shape.bezierCurveTo(-1.02,-.98,-.76,-.90,-.62,-.63)
    shape.lineTo(-.35,-.25);shape.quadraticCurveTo(0,-.11,.35,-.25);shape.lineTo(.62,-.63)
    shape.bezierCurveTo(.76,-.90,1.02,-.98,1.17,-.58)
    shape.bezierCurveTo(1.32,-.20,1.29,.38,1.05,.40)
    shape.quadraticCurveTo(0,.69,-1.05,.40);shape.closePath()
    const bodyGeo=new THREE.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelThickness:.085,bevelSize:.075,bevelSegments:ctx.mobile?2:4,curveSegments:ctx.mobile?8:16})
    mesh(pad,'controller-shell',bodyGeo,shell,0,0,0)
    const capGeo=new THREE.ExtrudeGeometry(shape,{depth:.04,bevelEnabled:true,bevelThickness:.035,bevelSize:.024,bevelSegments:2,curveSegments:ctx.mobile?8:16})
    const cap=mesh(pad,'controller-front',capGeo,grip,0,0,.187);cap.scale.set(.94,.94,1)
    const analogs:THREE.Group[]=[]
    for(const x of [-.43,.42]){
      disk(pad,'analog-well',black,x,-.17,.25,.22,.035)
      const a=group(pad,'analog-stick',x,-.17,.28)
      disk(a,'analog-shaft',edge,0,0,.045,.069,.10)
      disk(a,'analog-top',black,0,0,.095,.13,.075);analogs.push(a)
    }
    box(pad,'dpad-x',black,-.79,.20,.29,.34,.115,.075);box(pad,'dpad-y',black,-.79,.20,.29,.115,.34,.075)
    for(const [i,m] of [coral,cream,mint,keyMat].entries()){
      const a=i*Math.PI/2;disk(pad,'action-button',m,.79+Math.cos(a)*.16,.20+Math.sin(a)*.16,.282,.084,.085)
    }
    disk(pad,'menu-key',edge,-.12,.23,.27,.06,.042);disk(pad,'menu-key',edge,.12,.23,.27,.06,.042)
    box(pad,'player-light',glow,0,.40,.267,.27,.045,.015)
    // Asset-kit miniature: unbranded source geometry pieces with a tiny
    // rotating preview cube on a small pedestal.
    const kit=group(stage,'source-asset-kit',2.24,.92,.38)
    box(kit,'asset-tray',darkOak,0,-.27,.03,1.55,.10,.46)
    box(kit,'asset-column',mint,-.52,-.05,.10,.38,.35,.30)
    const preview=group(kit,'asset-preview',0,-.005,.14)
    mesh(preview,'prototype-mesh',new THREE.IcosahedronGeometry(.245,ctx.mobile?0:1),coral,0,0,0)
    box(kit,'material-sample',cream,.48,-.08,.10,.34,.31,.31)
    const phase=(seed%997)/997
    function update(frame:{time:number;delta:number;motion:boolean}){
      const t=frame.motion&&Number.isFinite(frame.time)?frame.time:0
      const routeT=(((t*.55+phase)%(route.length-1))+(route.length-1))%(route.length-1)
      const i=Math.floor(routeT),f=routeT-i
      const [x0,y0]=route[i]!,[x1,y1]=route[i+1]!
      p.position.set((x0!+(x1!-x0!)*f)*cell,(y0!+(y1!-y0!)*f)*cell,.23+(frame.motion?.026*Math.sin(routeT*Math.PI*4):0))
      p.rotation.z=Math.atan2(y1!-y0!,x1!-x0!)+Math.PI/2
      left.position.y=frame.motion?Math.sin(routeT*Math.PI*4)*.034:0
      right.position.y=-left.position.y
      analogs[0]!.rotation.y=frame.motion?.12*Math.sin(t*1.2+phase*6):0
      analogs[1]!.rotation.x=frame.motion?.075*Math.cos(t*.8):0
      preview.rotation.y=t*.32+phase;preview.rotation.x=.13
    }
    update({time:0,delta:0,motion:false})
    return {group:root,update}
  }
}
export default theme
