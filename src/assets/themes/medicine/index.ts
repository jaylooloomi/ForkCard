import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Patient-free, illustrative physician workstation. The line is a decorative animation, not diagnostic data. */
const medicine = {
  kind: 'theme',
  id: 'medicine',
  title: 'Medicine',
  create(ctx) {
    if(ctx.mode==='front')return createFront(ctx)
    const group = new THREE.Group(); group.name = 'theme:medicine'
    const w = ctx.bounds.maxX - ctx.bounds.minX
    const h = ctx.bounds.maxY - ctx.bounds.minY
    if (!(w > 0 && h > 0 && Number.isFinite(w+h))) return { group, update() {} }
    const rig = new THREE.Group(); group.add(rig)
    const segments = ctx.mobile ? 12 : 24
    const round = ctx.mobile ? 1 : 2
    const material = (color:number, roughness:number, metalness=0) => new THREE.MeshStandardMaterial({ color,roughness,metalness })
    const enamel = new THREE.MeshPhysicalMaterial({color:0xf2f3ea,roughness:.38,clearcoat:.45,clearcoatRoughness:.25})
    const steel = material(0x9aaeb3,.26,.73)
    const navy = material(0x2c4651,.65,.05)
    const tube = material(0x327d7e,.54,.03)
    const soft = material(0xc3d6d1,.83)
    const brass = material(0xc89e69,.32,.61)
    const edge = material(0x91a6a1,.48,.2)
    const oak = material(0xc4a884,.78)
    const paper = material(0xf9efe0,.97)
    const board = material(0x9a7657,.8)
    const marks = material(0x6a8d8d,.67)
    const display = new THREE.MeshPhysicalMaterial({color:0x142f32,roughness:.24,metalness:.1,clearcoat:.85})
    const ledMat = new THREE.MeshStandardMaterial({color:0xa8f7ca,emissive:0x45d8a0,emissiveIntensity:.4,roughness:.5})
    const waveMat = new THREE.LineBasicMaterial({color:0x8efac3})
    const gridMat = new THREE.LineBasicMaterial({color:0x456c63,transparent:true,opacity:.36,depthWrite:false})
    const mesh = (parent:THREE.Group,geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0) => {
      const obj = new THREE.Mesh(geo,mat)
      obj.position.set(x,y,z); obj.castShadow=!mat.transparent; obj.receiveShadow=true; parent.add(obj)
      return obj
    }
    const box = (p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material) =>
      mesh(p,new RoundedBoxGeometry(a,b,c,round,r),m,x,y,z)
    const cyl = (p:THREE.Group,x:number,y:number,z:number,r:number,h:number,m:THREE.Material,r2=r) =>
      mesh(p,new THREE.CylinderGeometry(r,r2,h,segments),m,x,y,z)
    const path = (p:THREE.Group,points:number[][],r:number,m:THREE.Material) => {
      const curve = new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(v[0],v[1],v[2])))
      return mesh(p,new THREE.TubeGeometry(curve,ctx.mobile?24:48,r,ctx.mobile?6:10,false),m)
    }
    const lineGeo=(coords:number[][])=>new THREE.BufferGeometry().setFromPoints(coords.map(p=>new THREE.Vector3(p[0],p[1],p[2])))

    // Softly rounded ivory/oak worktop, adjacent brass edge inlay and an open equipment rail.
    box(rig,0,.13,0,5.05,.26,1.54,.075,oak)
    box(rig,0,.279,.015,5.07,.07,1.54,.028,enamel)
    box(rig,0,.18,.778,4.65,.045,.033,.014,edge)
    // Left: the stethoscope has paired steel ear tubes, silicon tips, continuous
    // dark green binaural tubing and a machined double-layer diaphragm.
    const holder = new THREE.Group(); holder.position.set(-1.69,.32,-.02); rig.add(holder)
    box(holder,0,.08,0,1.38,.16,.92,.07,navy)
    cyl(holder,.12,.77,-.24,.047,1.30,steel)
    box(holder,.12,1.42,-.20,.59,.085,.21,.035,steel)
    const scope = new THREE.Group(); scope.position.set(-.03,.11,.18); holder.add(scope)
    // Paired ear tubes: open ear tips incline toward each other; the branches merge at the bottom.
    path(scope,[[-.28,1.45,.03],[-.45,1.43,.04],[-.56,1.20,.06],[-.51,1.03,.07]],.033,steel)
    path(scope,[[.28,1.45,.03],[.45,1.43,.04],[.56,1.20,.06],[.51,1.03,.07]],.033,steel)
    for (const dir of [-1,1]) {
      const tip = mesh(scope,new THREE.SphereGeometry(.072,segments,8),soft,dir*.27,1.45,.03)
      tip.scale.set(1.17,.75,.75)
    }
    path(scope,[[-.51,1.03,.07],[-.45,.84,.12],[-.24,.66,.18],[0,.60,.19],[.24,.66,.18],[.45,.84,.12],[.51,1.03,.07]],.049,tube)
    // Single line from the binaural junction bends naturally to the separate chest piece.
    path(scope,[[0,.60,.19],[.08,.38,.21],[.21,.18,.27],[.45,.21,.25],[.63,.42,.21]],.048,tube)
    const chest = new THREE.Group(); chest.position.set(.64,.44,.22); chest.rotation.x=.16; scope.add(chest)
    const disc = cyl(chest,0,0,0,.185,.072,steel); disc.rotation.x=Math.PI/2
    const inset = cyl(chest,0,0,.043,.154,.02,navy); inset.rotation.x=Math.PI/2
    const medallion = cyl(chest,0,0,.057,.113,.014,steel); medallion.rotation.x=Math.PI/2
    const diaphragmRim=mesh(chest,new THREE.TorusGeometry(.16,.012,ctx.mobile?6:10,segments),brass,0,0,.045)
    diaphragmRim.rotation.z=.3

    // Center: patient-free illustrative compact diagnostic monitor. The screen
    // has a beveled shell, an orthographic fine grid and geometry-only waveform.
    const monitor = new THREE.Group(); monitor.position.set(.21,.32,-.075); rig.add(monitor)
    box(monitor,0,.075,0,1.35,.15,.78,.065,navy)
    box(monitor,0,.24,-.055,.23,.26,.26,.045,steel)
    box(monitor,0,1.04,0,1.89,1.38,.45,.11,enamel)
    box(monitor,0,1.13,.237,1.66,1.06,.048,.057,navy)
    box(monitor,0,1.14,.267,1.49,.87,.027,.035,display)
    const grid:number[][]=[]
    for(let i=0;i<11;i++){ const x=-.69+i*.138; grid.push([x,-.365,0],[x,.365,0]) }
    for(let i=0;i<7;i++){ const y=-.36+i*.12;grid.push([-.69,y,0],[.69,y,0]) }
    const screenGrid = new THREE.LineSegments(lineGeo(grid),gridMat)
    screenGrid.position.set(0,1.14,.285); monitor.add(screenGrid)

    const sampleCount=ctx.mobile?89:125
    const position = new Float32Array(sampleCount*3)
    const waveGeo = new THREE.BufferGeometry()
    waveGeo.setAttribute('position',new THREE.BufferAttribute(position,3).setUsage(THREE.DynamicDrawUsage))
    const trace = new THREE.Line(waveGeo,waveMat); trace.name='medicine:decorative-trace'
    trace.position.set(0,1.14,.294); trace.frustumCulled=false;monitor.add(trace)
    const sweep = mesh(monitor,new THREE.SphereGeometry(.025,segments,6),ledMat,.66,1.14,.30)
    sweep.name='medicine:trace-dot'
    const indicator = box(monitor,.68,.49,.247,.074,.075,.026,.022,ledMat); indicator.name='medicine:status'
    box(monitor,-.62,.49,.247,.47,.055,.025,.012,edge)
    for(let i=0;i<3;i++)box(monitor,-.02+i*.17,.49,.247,.106,.055,.028,.02,steel)
    // Right: a folded blank clipboard and a small pump bottle; no patient name,
    // numbers, charts or clinic logo. All markings are geometry-only placeholders.
    const clipboard=new THREE.Group(); clipboard.position.set(1.74,.32,.06); clipboard.rotation.z=-.105; rig.add(clipboard)
    box(clipboard,0,.69,-.05,1.16,1.38,.12,.055,board)
    box(clipboard,0,.70,.024,1.03,1.245,.038,.025,paper)
    box(clipboard,0,1.25,.077,.35,.18,.088,.033,steel)
    box(clipboard,0,1.27,.129,.27,.065,.036,.015,brass)
    // Empty row marks, not patient record text.
    for(let i=0;i<4;i++){
      box(clipboard,-.31,.98-.22*i,.05,.115,.077,.014,.008,marks)
      box(clipboard,.04,.98-.22*i,.05,.39-.045*(i%2),.026,.014,.006,marks)
    }
    const pen = new THREE.Group();pen.position.set(.38,.48,.115);pen.rotation.z=-.11;clipboard.add(pen)
    cyl(pen,0,0,0,.035,.80,navy)
    cyl(pen,0,.38,0,.041,.14,steel)
    const nib=cyl(pen,0,-.43,0,.035,.11,steel,.008);nib.rotation.z=0
    box(pen,.049,.30,0,.028,.21,.022,.008,brass)
    const bottle = new THREE.Group();bottle.position.set(2.17,.32,.39); rig.add(bottle)
    box(bottle,0,.29,0,.43,.58,.42,.085,soft)
    box(bottle,0,.26,.215,.30,.15,.012,.022,enamel)
    cyl(bottle,0,.63,0,.12,.15,enamel)
    cyl(bottle,0,.75,0,.044,.13,steel)
    box(bottle,.075,.82,0,.26,.082,.15,.029,enamel)

    // Fit all geometry, including bounded animation, to the artwork rectangle.
    const scale = Math.min(w/5.58,h/2.48)
    group.scale.set(scale,scale,Math.min(scale,.53))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.12*scale,.55)
    const phaseOffset = ((ctx.seed>>>0)%2003)/2003
    const fract=(x:number)=>x-Math.floor(x)
    const bump=(p:number,c:number,width:number)=>Math.exp(-(((p-c)/width)**2))
    function pattern(p:number) {
      // Deliberately stylized, repeating "PQRST-like" line: illustrative only.
      return .045*bump(p,.18,.047)-.067*bump(p,.33,.023)+.29*bump(p,.40,.021)
        -.105*bump(p,.464,.027)+.10*bump(p,.68,.086)
    }
    const update = ({time,motion}:AssetFrame) => {
      const t=motion&&Number.isFinite(time)?time:0
      const phase=fract(phaseOffset+t*.36)
      for(let i=0;i<sampleCount;i++){
        const s=i/(sampleCount-1)
        position[i*3]=-.69+1.38*s
        position[i*3+1]=pattern(fract(s*2.2-phase))
        position[i*3+2]=0
      }
      waveGeo.attributes.position.needsUpdate=true
      sweep.position.y=1.14+position[(sampleCount-1)*3+1]
      const pulse = Math.pow(Math.max(0,Math.sin(t*3.25+phaseOffset*6.283)),6)
      indicator.scale.setScalar(1+.08*pulse)
      ledMat.emissiveIntensity=.32+.65*pulse
      // Tiny status-light changes are the only extra animation. No clinical readings.
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default medicine

