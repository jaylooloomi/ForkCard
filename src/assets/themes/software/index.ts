import {createFront} from './front.ts'
import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'

/**
 * Software engineering studio. An original small physical diorama with two
 * terminal monitors and a miniature modular deployment pipeline. All marks
 * are decorative; the host continues to own identity text and QR content.
 */
const W=6.85, H=2.76
const software = {
  kind:'theme', id:'software', title:'Software',
  create(ctx) {
 if(ctx.mode==='front')return createFront(ctx)
    const root=new THREE.Group(), stage=new THREE.Group()
    root.name='software-studio'
    root.add(stage)
    const w=Math.max(0,ctx.bounds.maxX-ctx.bounds.minX)
    const h=Math.max(0,ctx.bounds.maxY-ctx.bounds.minY)
    const s=Math.max(0,Math.min(w/W,h/H))
    stage.scale.setScalar(s)
    stage.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,
      (ctx.bounds.minY+ctx.bounds.maxY)/2,.31)
    // Seeded, deterministic variations; no DOM or network needed.
    let seed=(ctx.seed|0)^0x52f71f23
    function rnd() { seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296 }
    const mat=(color:number,metalness=0,roughness=.55)=>new THREE.MeshStandardMaterial({color,metalness,roughness})
    const slate=mat(0x293744,.35,.33), frame=mat(0x566574,.5,.3), aluminum=mat(0xb8bfc2,.64,.28)
    const desk=mat(0x9a7760,0,.64), deskEdge=mat(0x534136,0,.44)
    const graphite=mat(0x142c34,.24,.45), keys=mat(0xd7ddd8,.08,.48)
    const screenMat=new THREE.MeshStandardMaterial({color:0x13262d,roughness:.28,metalness:.06,emissive:0x142a30,emissiveIntensity:.28})
    const data=mat(0x2d7183,.27,.35), lightBlue=mat(0x9ccdd4,.08,.37), brass=mat(0xcf9c69,.28,.39)
    const wireMat=mat(0x536374,.4,.38)
    const ledMat=new THREE.MeshStandardMaterial({color:0x75e9c2,emissive:0x36c899,emissiveIntensity:.45})
    const boxGeo=new THREE.BoxGeometry(1,1,1)
    function box(parent:THREE.Group, m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number,name='') {
      const mesh=new THREE.Mesh(boxGeo,m)
      mesh.name=name;mesh.scale.set(sx,sy,sz);mesh.position.set(x,y,z)
      mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh)
      return mesh
    }
    function groupAt(x:number,y:number,z:number,name:string) {
      const g=new THREE.Group();g.name=name;g.position.set(x,y,z);stage.add(g);return g
    }
    // Broad walnut worktop, chamfer-like sandwich and compact feet.
    box(stage,deskEdge,-.56,-1.14,.21,4.80,.13,.55,'desk-edge')
    box(stage,desk,-.56,-1.03,.23,4.64,.16,.56,'walnut-worktop')
    for(const x of [-2.48,1.35])box(stage,slate,x,-1.23,.23,.19,.20,.43,'desk-foot')
    // Main monitor – real structural frame, screen inset and weighted stand.
    const main=groupAt(-1.30,.23,.27,'primary-monitor')
    box(main,slate,0,.04,0,2.62,1.76,.16,'monitor-backing')
    box(main,frame,0,.04,.10,2.54,1.68,.07,'screen-bezel')
    box(main,screenMat,0,.07,.15,2.35,1.47,.045,'screen-surface')
    box(main,aluminum,0,-.97,-.04,.18,.29,.13,'stand')
    box(main,aluminum,0,-1.14,.10,.72,.08,.35,'stand-foot')
    box(main,ledMat,.99,-.73,.15,.075,.025,.024,'power-led')
    // Secondary screen – narrower test/progress view; subtle yaw reveals depth.
    const second=groupAt(.98,.10,.26,'secondary-monitor')
    second.rotation.y=-.12
    box(second,slate,0,0,0,1.33,1.34,.16,'monitor-backing')
    box(second,frame,0,0,.10,1.26,1.26,.07,'screen-bezel')
    box(second,screenMat,0,.025,.15,1.10,1.07,.045,'screen-surface')
    box(second,aluminum,0,-.77,-.04,.13,.26,.13,'stand')
    box(second,aluminum,0,-.92,.05,.53,.08,.31,'stand-foot')
    // Monospaced code marks and a terminal header, all one instanced draw call.
    const colors=[0x98c9e1,0xb1e0cf,0xe8c08c,0xb7a3d8,0x77929c].map(c=>new THREE.Color(c))
    type Mark={x:number;y:number;w:number;h:number;color:number}
    const marks:Mark[]=[]
    marks.push({x:-.59,y:.68,w:.92,h:.04,color:4})
    for(let r=0;r<9;r++){
      const y=.49-r*.119
      marks.push({x:-1.045,y,w:.05,h:.035,color:4})
      let cursor=-.91+(r%4===0?.0:.11+(r%3)*.095)
      for(let j=0;j<2+(r%3===0?1:0);j++){
        const width=Math.min(.31+rnd()*.25,1.08-cursor)
        if(width<.09)break
        marks.push({x:cursor+width/2,y,w:width,h:.038,color:((r+j)%4)})
        cursor+=width+.075
      }
    }
    const markMat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})
    const markMesh=new THREE.InstancedMesh(boxGeo,markMat,marks.length)
    markMesh.name='procedural-code-marks';main.add(markMesh)
    const dummy=new THREE.Object3D(), temp=new THREE.Color()
    function matrix(mesh:THREE.InstancedMesh,i:number,x:number,y:number,z:number,sx:number,sy:number,sz:number) {
      dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(sx,sy,sz)
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
    }
    marks.forEach((m,i)=>{matrix(markMesh,i,m.x,m.y,.179,m.w,m.h,.015);markMesh.setColorAt(i,colors[m.color]!)})
    markMesh.instanceMatrix.needsUpdate=true;markMesh.instanceColor!.needsUpdate=true
    // Secondary screen contains a small dependency graph (not a simulated claim).
    for(const [x,y] of [[-.30,.33],[.30,.33],[0,.06]])
      box(second,lightBlue,x!,y!,.18,.15,.11,.03,'dependency-node')
    box(second,data,0,.33,.179,.60,.027,.018,'dependency-link')
    box(second,data,0,.195,.179,.027,.27,.018,'dependency-link')
    box(second,data,0,-.105,.178,.85,.042,.017,'terminal-separator')
    const cells=7
    const progressMat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})
    const progress=new THREE.InstancedMesh(boxGeo,progressMat,cells)
    progress.name='build-progress';second.add(progress)
    for(let k=0;k<cells;k++)matrix(progress,k,-.42+k*.14,-.30,.179,.115,.095,.02)
    progress.instanceMatrix.needsUpdate=true
    // Keyboard has a real layered deck and discrete keys. Forward offset allows
    // the near-frontal host camera to show the typing surface.
    const input=groupAt(-1.26,-.81,.60,'keyboard')
    input.rotation.x=.17
    box(input,graphite,0,0,0,2.18,.38,.07,'keyboard-deck')
    const keyMesh=new THREE.InstancedMesh(boxGeo,keys,51)
    keyMesh.name='keyboard-keys';input.add(keyMesh)
    let key=0
    for(let row=0;row<3;row++)for(let col=0;col<17;col++){
      matrix(keyMesh,key++,-.99+col*.123,.112-row*.11,.055,.099,.079,.038)
    }
    keyMesh.instanceMatrix.needsUpdate=true;keyMesh.castShadow=true
    const pad=box(stage,graphite,.72,-.83,.59,.68,.27,.075,'trackpad')
    pad.rotation.x=.16
    box(stage,aluminum,.72,-.82,.64,.53,.18,.023,'trackpad-inset').rotation.x=.16
    // Miniature modular architecture model at the right: three stacks joined
    // by thin routed buses. Color-coded status panels face the viewer.
    const rack=groupAt(2.30,-.56,.34,'software-architecture')
    box(rack,slate,.05,-.57,.16,1.72,.10,.50,'deployment-platform')
    const nodes: THREE.Mesh[]=[]
    const positions=[[-.55,.05],[.02,.37],[.54,.12]]
    for(let j=0;j<positions.length;j++){
      const [x,y]=positions[j]!
      box(rack,slate,x!,y!,.11,.44,.57,.42,'module-case')
      box(rack,j===1?brass:data,x!,y!+.11,.34,.39,.22,.062,'module-panel')
      box(rack,aluminum,x!,y!-.12,.34,.31,.021,.05,'module-vent')
      box(rack,aluminum,x!,y!-.18,.34,.31,.021,.05,'module-vent')
      nodes.push(box(rack,ledMat,x!+.13,y!+.25,.34,.065,.065,.042,'module-status'))
    }
    box(rack,wireMat,-.265,-.17,.33,.58,.033,.055,'left-bus')
    box(rack,wireMat,.28,-.17,.33,.53,.033,.055,'right-bus')
    const statuses=mat(0x89e2cb,.05,.35)
    const pulse=box(rack,statuses,-.55,-.17,.38,.10,.085,.065,'pipeline-pulse')
    // Desk stationery and subtle developer tooling, no fictitious product name.
    box(stage,brass,-3.03,-.78,.48,.27,.26,.20,'coffee-cup')
    box(stage,graphite,-3.03,-.638,.48,.21,.035,.16,'coffee-surface')
    const handle=new THREE.Mesh(new THREE.TorusGeometry(.08,.022,5,10),brass)
    handle.position.set(-2.86,-.78,.49);stage.add(handle);handle.castShadow=true
    function update(frame:{time:number;delta:number;motion:boolean}) {
      const t=frame.motion&&Number.isFinite(frame.time)?Math.max(0,frame.time):2
      const a=t%6
      const count=frame.motion?1+Math.floor(a/6*cells):5
      for(let k=0;k<cells;k++){
        temp.set(k<count?0x80d6ba:0x40545b)
        progress.setColorAt(k,temp)
      }
      progress.instanceColor!.needsUpdate=true
      pulse.position.x=-.55+1.10*(frame.motion?a/6:.55)
      // Physical status LEDs are slightly more luminous during each build phase.
      ledMat.emissiveIntensity=frame.motion?.34+.20*(.5+.5*Math.sin(t*2.2)):.40
    }
    update({time:0,delta:0,motion:false})
    return {group:root,update}
  }
} satisfies ThemeAsset
export default software
