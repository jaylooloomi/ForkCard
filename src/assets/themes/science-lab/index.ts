import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'

const TAU = Math.PI * 2
const fract = (v: number) => v - Math.floor(v)

// Original miniature: anodized microscope, wet chemistry bench and a monitoring station.
// Coordinates are local to the authored 5.3 × 2.8 envelope. No text or QR content here.
const scienceLab = {
  kind: 'theme',
  id: 'science-lab',
  title: 'Science lab',
  create(ctx) {
 if(ctx.mode==='front')return createFront(ctx)
    const group = new THREE.Group()
    group.name = 'theme:science-lab'
    const rig = new THREE.Group(); group.add(rig)
    const w = ctx.bounds.maxX - ctx.bounds.minX, h = ctx.bounds.maxY - ctx.bounds.minY
    if (!(w > 0 && h > 0 && Number.isFinite(w + h))) return { group, update() {} }
    const segments = ctx.mobile ? 16 : 30
    const mat = (hex: number, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({color:hex, roughness, metalness})
    const enamel = new THREE.MeshPhysicalMaterial({color:0xeeeae0,roughness:.27,metalness:.08,clearcoat:.55,clearcoatRoughness:.28})
    const steel = mat(0xa9bac0,.38,.67), dark = mat(0x253d43,.38,.42), rubber = mat(0x233438,.77), bronze = mat(0xb77843,.35,.44)
    const bench = mat(0xe1d7c2,.76), teal = mat(0x307d86,.34,.18)
    const screen = new THREE.MeshPhysicalMaterial({color:0x142b32,metalness:.25,roughness:.3,clearcoat:.9})
    const status = new THREE.MeshStandardMaterial({color:0x92f5dd,emissive:0x50ceb4,emissiveIntensity:.65,roughness:.45})
    // Transparent thin-walled glass. Single pass to keep mobile performance predictable.
    const glass = new THREE.MeshPhysicalMaterial({color:0xc1e9f3,roughness:.065,metalness:0,ior:1.46,clearcoat:1,clearcoatRoughness:.05,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true})
    const liquid = new THREE.MeshPhysicalMaterial({color:0x258e98,roughness:.15,metalness:0,clearcoat:.75,transparent:true,opacity:.8,depthWrite:false})
    const amber = new THREE.MeshPhysicalMaterial({color:0xe0a148,roughness:.16,clearcoat:.65})
    const bubbleMat = new THREE.MeshPhysicalMaterial({color:0xe1fff6,roughness:.06,metalness:.08,clearcoat:1,transparent:true,opacity:.72,depthWrite:false})
    const box = (parent:THREE.Group,x:number,y:number,z:number,ww:number,hh:number,dd:number,rr:number,material:THREE.Material) => add(parent,new RoundedBoxGeometry(ww,hh,dd,ctx.mobile?1:2,rr),material,x,y,z)
    function add(parent:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0) {
      const mesh = new THREE.Mesh(g,m); mesh.position.set(x,y,z); mesh.castShadow=!m.transparent; mesh.receiveShadow=true; parent.add(mesh); return mesh
    }
    const cylinder = (p:THREE.Group,r:number,r2:number,hh:number,x:number,y:number,z:number,m:THREE.Material) => add(p,new THREE.CylinderGeometry(r,r2,hh,segments),m,x,y,z)
    const torus = (p:THREE.Group,r:number,t:number,x:number,y:number,z:number,m:THREE.Material) => add(p,new THREE.TorusGeometry(r,t,ctx.mobile?6:10,segments),m,x,y,z)
    const lathe = (p:THREE.Group,pts:[number,number][],m:THREE.Material,x:number,y:number,z:number) => add(p,new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),segments),m,x,y,z)
    // Continuous benchtop and a thin anodized trim. The objects sit on the same surface.
    box(rig,0,.11,0,4.84,.22,1.36,.09,bench)
    box(rig,0,.245,.02,4.78,.07,1.30,.028,steel)
    box(rig,0,.065,.675,4.44,.055,.06,.018,teal)
    // Left: recognisable optical microscope silhouette, curved arm + working stage.
    const scope = new THREE.Group(); scope.position.set(-1.51,.30,.02); rig.add(scope); scope.rotation.y=-.15
    box(scope,0,.12,0,1.43,.24,.98,.10,enamel)
    box(scope,0,.03,0,1.34,.08,.90,.03,rubber)
    const armPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.41,.24,-.18), new THREE.Vector3(-.54,.74,-.23),
      new THREE.Vector3(-.50,1.34,-.23),new THREE.Vector3(-.27,1.71,-.1),
      new THREE.Vector3(.16,1.72,.02)
    ])
    add(scope,new THREE.TubeGeometry(armPath,ctx.mobile?16:28,.18,ctx.mobile?8:12,false),enamel)
    box(scope,.05,.83,.10,.83,.104,.68,.025,dark)
    box(scope,.08,.897,.19,.54,.018,.23,.007,glass)
    box(scope,.08,.908,.22,.14,.013,.11,.007,amber)
    const focus = cylinder(scope,.16,.16,.19,-.49,1.06,.24,steel);focus.rotation.x=Math.PI/2
    const focusCap = cylinder(scope,.12,.12,.07,-.49,1.06,.36,dark);focusCap.rotation.x=Math.PI/2
    const focusMarker = box(scope,-.49,1.16,.409,.031,.071,.021,.009,bronze)
    const head = new THREE.Group();head.position.set(.16,1.68,.12);scope.add(head)
    box(head,0,.09,0,.68,.37,.51,.10,dark)
    const eyepiece = new THREE.Group();eyepiece.position.set(.03,.18,-.02);eyepiece.rotation.z=-.43;head.add(eyepiece)
    cylinder(eyepiece,.125,.16,.42,0,.20,.02,steel)
    cylinder(eyepiece,.15,.15,.11,0,.45,.02,rubber)
    cylinder(eyepiece,.108,.108,.018,0,.513,.02,glass)
    cylinder(head,.28,.24,.12,0,-.15,.02,steel)
    for(const j of [-1,0,1]){
      const objective = new THREE.Group();objective.position.set(j*.155,-.24,.06-Math.abs(j)*.12);objective.rotation.z=j*.18;head.add(objective)
      cylinder(objective,.068,.056,j===0?.255:.18,0,-.07,0,dark)
      cylinder(objective,.063,.063,.055,0,j===0?-.184:-.137,0,j===0?bronze:steel)
    }
    const lamp = cylinder(scope,.13,.13,.08,.08,.70,.13,status)
    // Center: glass flasks with separate transparent glass skin and liquid.
    const wet = new THREE.Group();wet.position.set(.02,.30,.20);rig.add(wet)
    box(wet,-.17,.06,0,.88,.12,.75,.05,dark)
    box(wet,-.17,.12,0,.82,.045,.69,.018,steel)
    const beaker = new THREE.Group();beaker.position.set(-.21,.15,.04);wet.add(beaker)
    lathe(beaker,[[0,0],[.32,0],[.365,.055],[.365,.81],[.385,.85],[.385,.9],[.347,.9],[.338,.85],[.338,.08],[0,.08]],glass,0,0,0).renderOrder=4
    lathe(beaker,[[0,.082],[.328,.082],[.329,.56],[0,.56]],liquid,0,0,0).renderOrder=2
    const meniscus = torus(beaker,.325,.015,0,.562,0,liquid);meniscus.rotation.x=Math.PI/2;meniscus.renderOrder=3
    for(let i=0;i<4;i++) box(beaker,.23,.24+i*.14,.294,i%2===0?.16:.085,.018,.012,.004,steel)
    // Distinct Erlenmeyer flask silhouette, warm reagent, tapered neck and thick lip.
    const flask = new THREE.Group();flask.position.set(.60,0,-.18);wet.add(flask)
    lathe(flask,[[0,.025],[.30,.025],[.34,.075],[.12,.72],[.115,.99],[.152,1.00],[.152,1.06],[.10,1.06],[.095,.72],[.30,.09],[0,.09]],glass,0,0,0).renderOrder=4
    lathe(flask,[[0,.095],[.29,.095],[.215,.29],[0,.29]],amber,0,0,0)
    // Bubbles in actual liquid, not a sprite. Instanced to save mobile draw calls.
    const amount = ctx.mobile? 7:14
    const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1,ctx.mobile?8:12,ctx.mobile?6:8),bubbleMat,amount)
    bubbles.frustumCulled=false;bubbles.renderOrder=3;beaker.add(bubbles)
    const particles=Array.from({length:amount},(_,i)=> {
      const seed=(ctx.seed>>>0) + i*1777
      const r=fract(Math.sin(seed*12.9898+1)*43758.5453)
      return {phase:fract(r+i*.6180339),angle:r*TAU, radius:.02+r*.035, drift:.06+.13*fract(r*21.93),speed:.16+.13*r}
    })
    // Right: rack of 3 tubes and a real geometry measurement display with trace and LEDs.
    const rack = new THREE.Group();rack.position.set(1.22,.30,-.37);rig.add(rack)
    box(rack,0,.085,0,.89,.17,.53,.035,teal)
    box(rack,0,.47,0,.89,.095,.47,.025,steel)
    for(let i=0;i<3;i++){
      const tubeX=(i-1)*.27
      lathe(rack,[[0,.135],[.07,.155],[.10,.25],[.10,.91],[.12,.94],[.12,.98],[.085,.98],[.085,.28],[.058,.19],[0,.17]],glass,tubeX,0,0).renderOrder=4
      cylinder(rack,.073,.073,.20+i*.095,tubeX,.26+i*.047,0,i===1?amber:liquid)
    }
    const meter = new THREE.Group();meter.position.set(1.82,.30,.37);meter.rotation.y=-.14;rig.add(meter)
    box(meter,0,.30,0,1.04,.60,.64,.095,enamel)
    box(meter,0,.34,.335,.85,.40,.04,.045,screen)
    const trace = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      [-.32,-.06,0],[-.25,-.04,0],[-.19,-.06,0],[-.12,.04,0],[-.055,-.09,0],[.03,.12,0],[.12,-.04,0],[.18,-.015,0],[.30,.06,0]
    ].map(p=>new THREE.Vector3(p[0],p[1],p[2]))),new THREE.LineBasicMaterial({color:0x96e8c5}))
    trace.position.set(0,.35,.364);meter.add(trace)
    box(meter,-.31,.092,.335,.19,.048,.035,.014,bronze)
    const led = box(meter,.30,.092,.335,.065,.045,.025,.014,status)
    // Fit caller's reserved area, including conservative margins for animation and projection.
    const scale = Math.min(w/5.30,h/2.80)
    group.scale.set(scale,scale,Math.min(scale,.54))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2, (ctx.bounds.minY+ctx.bounds.maxY)/2-1.31*scale,.55)
    const dummy = new THREE.Object3D()
    const update = ({time,motion}:{time:number,motion:boolean}) => {
      const t=motion&&Number.isFinite(time)?time:0
      for(let i=0;i<amount;i++){
        const p=particles[i], f=fract(p.phase+t*p.speed)
        const r=p.drift*(.83+.17*Math.cos(t*.66+i))
        dummy.position.set(Math.cos(p.angle+t*.31)*r,.129+f*.376,Math.sin(p.angle+t*.31)*r)
        dummy.scale.setScalar(p.radius*(.52+.48*Math.sin(Math.PI*f)))
        dummy.updateMatrix();bubbles.setMatrixAt(i,dummy.matrix)
      }
      bubbles.instanceMatrix.needsUpdate=true
      // The indicator and focus wheel make a gentle adjustment; reduced-motion freezes every element.
      const angle=.35*Math.sin(t*.66)
      focusMarker.position.x=-.49+.10*Math.sin(angle);focusMarker.position.y=1.06+.10*Math.cos(angle)
      focusMarker.rotation.z=-angle
      lamp.scale.setScalar(1+.035*Math.sin(t*1.1))
      led.scale.setScalar(1+.08*Math.sin(t*2.3))
      trace.scale.y=1+.055*Math.sin(t*1.3)
    }
    update({time:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset

export default scienceLab
