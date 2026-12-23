import {createFront} from './front.ts'
import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'

/** Original fanless edge computer and industrial panel. No external assets. */
const industrialPc = {
  kind:'theme', id:'industrial-pc', title:'Industrial Computer',
  create(ctx) {
 if(ctx.mode==='front')return createFront(ctx)
    const root=new THREE.Group(), scene=new THREE.Group()
    root.name='industrial-pc';root.add(scene)
    const width=Math.max(0,ctx.bounds.maxX-ctx.bounds.minX)
    const height=Math.max(0,ctx.bounds.maxY-ctx.bounds.minY)
    const scale=Math.min(width/6.6,height/2.7)
    scene.scale.setScalar(Number.isFinite(scale)?scale:0)
    scene.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2,.29)
    let seed=(ctx.seed|0)^0x9f7025bf
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296
    const aluminum=new THREE.MeshStandardMaterial({color:0xa5aaae,metalness:.70,roughness:.35})
    const anodized=new THREE.MeshStandardMaterial({color:0x303b40,metalness:.64,roughness:.48})
    const black=new THREE.MeshStandardMaterial({color:0x161e22,metalness:.12,roughness:.65})
    const silver=new THREE.MeshStandardMaterial({color:0xc6c8c5,metalness:.76,roughness:.26})
    const steel=new THREE.MeshStandardMaterial({color:0x667980,metalness:.66,roughness:.37})
    const pcb=new THREE.MeshStandardMaterial({color:0x1c5349,roughness:.48,metalness:.12})
    const brass=new THREE.MeshStandardMaterial({color:0xaf8650,metalness:.68,roughness:.35})
    const deck=new THREE.MeshStandardMaterial({color:0x4b4f50,metalness:.20,roughness:.70})
    const light=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})
    const panel=new THREE.MeshStandardMaterial({color:0x13282d,metalness:.09,roughness:.29,emissive:0x14252a,emissiveIntensity:.33})
    const boxGeometry=new THREE.BoxGeometry(1,1,1)
    const cylinderGeometry=new THREE.CylinderGeometry(.5,.5,1,ctx.mobile?8:14)
    const box=(parent:THREE.Group,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,name='')=>{
      const mesh=new THREE.Mesh(boxGeometry,mat)
      mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.name=name
      mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh
    }
    const object=new THREE.Object3D()
    function instanced(parent:THREE.Group,name:string,geo:THREE.BufferGeometry,mat:THREE.Material,poses:number[][]) {
      const result=new THREE.InstancedMesh(geo,mat,poses.length)
      result.name=name
      poses.forEach(([x,y,z,w,h,d,rx,ry,rz],i)=>{
        object.position.set(x!,y!,z!);object.scale.set(w!,h!,d!)
        object.rotation.set(rx??0,ry??0,rz??0);object.updateMatrix()
        result.setMatrixAt(i,object.matrix)
      })
      result.instanceMatrix.needsUpdate=true
      result.castShadow=true;result.receiveShadow=true;parent.add(result);return result
    }
    // DIN rail mounting strip, with steel rolled lip and oblong imitation hardware.
    box(scene,deck,0,-1.18,.13,6.40,.18,.68,'industrial-platform')
    box(scene,steel,0,-.985,.20,6.08,.13,.39,'din-rail')
    box(scene,silver,0,-.91,.385,6.03,.06,.07,'din-rail-lip')
    const railHoles=[]
    for(let i=0;i<12;i++)railHoles.push([-2.75+i*.5,-.97,.404,.20,.045,.018])
    instanced(scene,'din-rail-slots',boxGeometry,black,railHoles)
    // Fanless embedded computer: anodized shell, heat-spreader, silver
    // machined front plate and bolted corner tabs. Angle reveals the body depth.
    const ipc=new THREE.Group();ipc.name='fanless-industrial-computer'
    ipc.position.set(-1.06,.01,.40);ipc.rotation.y=-.13
    scene.add(ipc)
    box(ipc,anodized,0,0,0,3.08,1.74,.52,'extruded-chassis')
    box(ipc,aluminum,0,0,.291,3.03,1.68,.115,'machined-faceplate')
    box(ipc,steel,0,.54,.355,2.86,.52,.04,'ventilation-panel')
    box(ipc,black,0,-.27,.358,2.85,.86,.042,'connector-recess')
    // 18 extruded thermal ribs, across top and down sides, profile has
    // intentional depth and alternating faces rather than a texture decal.
    const ribs=[]
    for(let k=0;k<18;k++){
      const x=-1.43+k*(2.86/17)
      ribs.push([x,.91,.012,.066,.23,.52])
      ribs.push([x,.57,-.28,.065,.56,.11])
    }
    for(const side of [-1,1])for(let k=0;k<7;k++)ribs.push([side*1.58,-.69+k*.23,.005,.23,.067,.53])
    instanced(ipc,'heat-sink-ribs',boxGeometry,aluminum,ribs)
    const slots=[]
    for(let i=0;i<18;i++)slots.push([-1.30+i*.153,.58,.382,.041,.30,.022])
    instanced(ipc,'heat-sink-vent-slots',boxGeometry,black,slots)
    const screwPos=[]
    for(const x of [-1.38,1.38])for(const y of [-.73,.73])screwPos.push([x,y,.374,.082,.045,.082,Math.PI/2])
    instanced(ipc,'faceplate-fasteners',cylinderGeometry,silver,screwPos)
    const screwSlots=[]
    for(const x of [-1.38,1.38])for(const y of [-.73,.73])screwSlots.push([x,y,.402,.052,.014,.007,0,0,.22])
    instanced(ipc,'fastener-slots',boxGeometry,steel,screwSlots)
    // Actual recessed I/O jacks, shielded Ethernet and USB with contact
    // silhouettes, a serial D-sub connector and keyed terminal block.
    const shields=[], openings=[], portContacts=[]
    for(const x of [-.98,-.40]){
      shields.push([x,-.17,.404,.51,.38,.11])
      openings.push([x,-.17,.467,.39,.25,.025])
      for(let pin=0;pin<8;pin++)portContacts.push([x-.145+pin*.041,-.073,.486,.017,.071,.027])
    }
    instanced(ipc,'ethernet-port-shields',boxGeometry,silver,shields)
    instanced(ipc,'ethernet-port-recesses',boxGeometry,black,openings)
    instanced(ipc,'ethernet-port-contacts',boxGeometry,brass,portContacts)
    const usbShields=[],usbHoles=[],usbTongues=[]
    for(const y of [-.08,-.43]){
      usbShields.push([.31,y,.405,.39,.25,.11])
      usbHoles.push([.31,y,.473,.28,.15,.025])
      usbTongues.push([.31,y-.035,.485,.22,.045,.014])
    }
    instanced(ipc,'usb-shields',boxGeometry,silver,usbShields)
    instanced(ipc,'usb-sockets',boxGeometry,black,usbHoles)
    instanced(ipc,'usb-inserts',boxGeometry,pcb,usbTongues)
    box(ipc,silver,1.00,-.15,.405,.56,.33,.11,'serial-port-shell')
    box(ipc,blue(),1.00,-.15,.474,.43,.22,.022,'serial-port-insulator')
    const serialPins=[]
    for(let row=0;row<2;row++)for(let k=0;k<5-row;k++)serialPins.push([.85+k*.075+row*.032,-.11-row*.075,.491,.023,.025,.023,Math.PI/2])
    instanced(ipc,'serial-pins',cylinderGeometry,brass,serialPins)
    box(ipc,pcb,-.98,-.51,.405,.49,.20,.11,'power-terminal-block')
    const terminals=[]
    for(let i=0;i<4;i++)terminals.push([-1.16+i*.12,-.51,.473,.067,.067,.067,Math.PI/2])
    instanced(ipc,'terminal-screws',cylinderGeometry,brass,terminals)
    // Status pips have real lenses, lit with independent per-instance colors.
    const ipcLeds=instanced(ipc,'ipc-status-leds',boxGeometry,light,[
       [-.49,-.52,.477,.08,.055,.042],[-.33,-.52,.477,.08,.055,.042],
       [.82,-.50,.476,.08,.055,.042],[.98,-.50,.476,.08,.055,.042],[1.14,-.50,.476,.08,.055,.042],
    ])
    const labelMarks=[]
    for(let d=0;d<7;d++)labelMarks.push([-.83+d*.269,.135,.387,.078+(d%3)*.02,.018,.008])
    instanced(ipc,'engraved-markings',boxGeometry,steel,labelMarks)

    // Adjacent hardened HMI, its blue-green plotting field distinct from the
    // computer chassis. Conducted diagnostic motion stays entirely inside.
    const hmi=new THREE.Group();hmi.position.set(1.72,.15,.36);hmi.rotation.y=.075;hmi.name='diagnostic-hmi'
    scene.add(hmi)
    box(hmi,anodized,0,0,0,2.18,1.94,.25,'hmi-backplate')
    box(hmi,steel,0,0,.14,2.12,1.86,.065,'hmi-bezel')
    box(hmi,panel,0,.04,.182,1.91,1.61,.032,'hmi-screen')
    box(hmi,steel,0,-1.02,-.018,.13,.25,.18,'hmi-support')
    box(hmi,steel,0,-1.10,.10,.67,.06,.34,'hmi-stand')
    const screensGrid=[]
    for(let i=0;i<6;i++)screensGrid.push([-.80+i*.31,.04,.207,.014,1.40,.009])
    for(let i=0;i<5;i++)screensGrid.push([0,-.58+i*.31,.207,1.76,.013,.009])
    const gridMaterial=new THREE.MeshBasicMaterial({color:0x2f4f52,toneMapped:false})
    instanced(hmi,'diagnostic-grid',boxGeometry,gridMaterial,screensGrid)
    const traceVertices=new Float32Array(3*48)
    const traceGeometry=new THREE.BufferGeometry()
    traceGeometry.setAttribute('position',new THREE.BufferAttribute(traceVertices,3))
    const trace=new THREE.Line(traceGeometry,new THREE.LineBasicMaterial({color:0x81dfaf,toneMapped:false}))
    trace.name='diagnostic-waveform';hmi.add(trace);trace.frustumCulled=false
    const indicators=instanced(hmi,'diagnostic-channel-indicators',boxGeometry,light,[
      [-.68,.65,.233,.19,.06,.014],[-.39,.65,.233,.19,.06,.014],
      [-.10,.65,.233,.19,.06,.014],[.19,.65,.233,.19,.06,.014],
      [.48,.65,.233,.19,.06,.014]
    ])
    const ledColour=new THREE.Color(), phase=random()*Math.PI*2
    const waveformSeeds=Array.from({length:48},()=>random()*.06-.03)
    function blue() {return new THREE.MeshStandardMaterial({color:0x406b87,metalness:.05,roughness:.52})}
    function update(frame:{time:number;delta:number;motion:boolean}) {
      const t=frame.motion&&Number.isFinite(frame.time)?Math.max(0,frame.time):1.3
      for(let i=0;i<5;i++){
        const pulse=frame.motion?(Math.sin(t*(1.3+i*.47)+i+phase)>.15):i%2===0
        ledColour.set(i===3?(pulse?0xeebf63:0x594b30):(pulse?0x78e6b1:0x285747))
        ipcLeds.setColorAt(i,ledColour)
        ledColour.set(i===4?(pulse?0xf2c16d:0x594b30):(pulse?0x6eceb6:0x35615c))
        indicators.setColorAt(i,ledColour)
      }
      ipcLeds.instanceColor!.needsUpdate=true;indicators.instanceColor!.needsUpdate=true
      for(let i=0;i<48;i++){
        const x=-.83+i*(1.66/47)
        const y=-.10+Math.sin(i*.30+t*1.8+phase)*.20+Math.sin(i*.67+t*.92)*.07+waveformSeeds[i]!
        traceVertices[i*3]=x;traceVertices[i*3+1]=y;traceVertices[i*3+2]=.237
      }
      traceGeometry.attributes.position!.needsUpdate=true;traceGeometry.computeBoundingBox()
    }
    update({time:0,delta:0,motion:false})
    return {group:root,update}
  }
} satisfies ThemeAsset

export default industrialPc
