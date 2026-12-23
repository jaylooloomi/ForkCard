import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { AssetFrame, ThemeAsset } from '../../contract'

const TAU = Math.PI * 2
const fract = (x: number) => x - Math.floor(x)
const hash = (n: number, seed: number) => fract(Math.sin(n * 127.1 + seed * .0136 + 19.17) * 43758.5453123)
type P = readonly [number, number]

function ceramicCup(segments: number) {
  const p: P[] = [
    [.001, .008], [.19, .008], [.23, .035], [.285, .09], [.315, .20],
    [.34, .34], [.35, .405], [.347, .429], [.324, .436], [.307, .423],
    [.303, .385], [.286, .30], [.25, .17], [.207, .11], [.15, .095], [.001, .095], [.001, .008],
  ]
  return new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), segments)
}

function cremaTexture(seed: number, size: number) {
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size * 2 - 1, v = (y + .5) / size * 2 - 1
    const r = Math.hypot(u, v), theta = Math.atan2(v, u)
    const warped = r + .024 * Math.sin(theta * 5 + r * 14 + seed * .001)
    const marbling = .52 * Math.sin(warped * 34 - 3.9 * theta) + .25 * Math.cos(warped * 58 + 5 * theta)
    const pool = Math.exp(-Math.pow((r - .83) / .16, 2))
    const grain = hash(x + y * size, seed)
    const bubbles = grain > .985 ? 37 : grain > .961 ? -19 : 0
    const t = Math.max(0, Math.min(1, .5 + .21 * marbling + .32 * pool + (grain - .5) * .12))
    const [R, G, B] = [81 + 121 * t + bubbles, 38 + 99 * t + bubbles * .7, 16 + 61 * t + bubbles * .46]
    const k = (y * size + x) * 4
    data[k] = THREE.MathUtils.clamp(R, 0, 255); data[k + 1] = THREE.MathUtils.clamp(G, 0, 255)
    data[k + 2] = THREE.MathUtils.clamp(B, 0, 255); data[k + 3] = 255
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  texture.name = 'coffee:seeded-tiger-crema'
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

const coffee = {
  kind: 'theme', id: 'coffee', title: 'Coffee',
  create(ctx) {
    if(ctx.mode==="front")return frontC("coffee",ctx)
    const group = new THREE.Group(); group.name = 'theme:coffee'
    const { minX, maxX, minY, maxY } = ctx.bounds
    const w = maxX - minX, h = maxY - minY
    if (!(w > 0 && h > 0 && [minX, maxX, minY, maxY, w, h].every(Number.isFinite))) return { group, update() {} }
    const rig = new THREE.Group(); group.add(rig)
    const mobile = ctx.mobile, seg = mobile ? 18 : 32, detail = mobile ? 1 : 2
    const mat = (color: number, roughness: number, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness })
    const steel = mat(0xaab5b5, .31, .84), darkSteel = mat(0x3f5353, .43, .54)
    const brass = mat(0xbb965d, .32, .72), black = mat(0x2b3030, .85), cabinet = mat(0x244b49, .36, .12)
    const teak = mat(0x8b593a, .64), lighterWood = mat(0xd3af7d, .71)
    const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xf7e9d0, roughness: .26, clearcoat: .67, clearcoatRoughness: .16 })
    const ceramicJade = new THREE.MeshPhysicalMaterial({ color: 0x6a8e83, roughness: .28, clearcoat: .55 })
    const coffeeStreamMat = mat(0x9d4b22, .34)
    const coffeeSurface = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: cremaTexture(ctx.seed, mobile ? 128 : 256),
      roughness: .29, clearcoat: .65, clearcoatRoughness: .25 })
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xabc3b6, metalness: 0, roughness: .22,
      transmission: mobile ? .13 : .52, transparent: true, opacity: .57, thickness: .07, ior: 1.47 })
    const indicator = new THREE.MeshStandardMaterial({ color: 0xa6d9ad, emissive: 0x94dbb6, emissiveIntensity: .5 })
    const beans = mat(0x824323, .46), beanSeam = mat(0x3e271d, .88)
    const mesh = (p: THREE.Object3D, geo: THREE.BufferGeometry, material: THREE.Material, x=0,y=0,z=0) => {
      const o = new THREE.Mesh(geo, material); o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; p.add(o); return o
    }
    const box = (p: THREE.Object3D, x:number,y:number,z:number,W:number,H:number,D:number,r:number,m:THREE.Material) =>
      mesh(p,new RoundedBoxGeometry(W,H,D,detail,r),m,x,y,z)
    const cyl = (p: THREE.Object3D, r1:number,r2:number,H:number,m:THREE.Material,x:number,y:number,z:number) =>
      mesh(p,new THREE.CylinderGeometry(r1,r2,H,seg),m,x,y,z)
    const torus = (p: THREE.Object3D,r:number,t:number,m:THREE.Material,x:number,y:number,z:number) =>
      mesh(p,new THREE.TorusGeometry(r,t,mobile?5:8,seg*2),m,x,y,z)
    const lathe = (p: THREE.Object3D, pts:P[],m:THREE.Material,x:number,y:number,z:number) =>
      mesh(p,new THREE.LatheGeometry(pts.map(([r,v])=>new THREE.Vector2(r,v)),seg),m,x,y,z)
    const tubing = (p:THREE.Object3D, pts:number[][], radius:number,m:THREE.Material) =>
      mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x,y,z])=>new THREE.Vector3(x,y,z))),
        mobile?15:26,radius,mobile?5:8,false),m)
    const facing = (p: THREE.Object3D,r1:number,r2:number,H:number,m:THREE.Material,x:number,y:number,z:number) => {
      const o=cyl(p,r1,r2,H,m,x,y,z);o.rotation.x=Math.PI/2;return o
    }

    // Walnut countertop, rounded machine pedestal, integrated drip tray.
    box(rig,0,.11,0,4.77,.22,1.55,.055,teak)
    box(rig,0,.234,0,4.62,.058,1.45,.022,lighterWood)
    const espresso = new THREE.Group(); espresso.position.set(-.85,.265,0); rig.add(espresso)
    box(espresso,0,.13,0,2.50,.26,1.37,.09,cabinet)
    box(espresso,.07,.28,.23,1.83,.07,.91,.033,steel)
    const grille = new THREE.InstancedMesh(new THREE.BoxGeometry(.022,.015,.78),darkSteel,13)
    const dummy = new THREE.Object3D()
    for (let i=0;i<13;i++) { dummy.position.set(-.71+i*.119,.323,.23);dummy.updateMatrix();grille.setMatrixAt(i,dummy.matrix) }
    grille.castShadow=true;grille.receiveShadow=true;espresso.add(grille)
    // Main machine is U-shaped rather than a solid block, leaving actual cup clearance.
    box(espresso,0,.91,-.5,2.48,1.56,.36,.11,cabinet)
    box(espresso,0,1.60,-.09,2.48,.34,1.18,.09,cabinet)
    box(espresso,.01,1.57,.51,2.33,.255,.105,.035,steel)
    box(espresso,.15,1.769,-.11,1.42,.045,.79,.025,darkSteel)
    const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(.025,.02,.69),steel,9)
    for(let i=0;i<9;i++){dummy.position.set(-.43+i*.146,1.799,-.11);dummy.updateMatrix();rails.setMatrixAt(i,dummy.matrix)}
    rails.castShadow=true;espresso.add(rails)
    // Compact pressure gauge and three separate tactile controls.
    facing(espresso,.145,.145,.055,brass,-.84,1.574,.586)
    facing(espresso,.117,.117,.057,ceramic,-.84,1.574,.618)
    const gaugeTicks=new THREE.InstancedMesh(new THREE.BoxGeometry(.010,.037,.012),darkSteel,7)
    for(let i=0;i<7;i++){
      const a=-1.15+i*2.3/6
      dummy.position.set(-.84+.085*Math.sin(a),1.574+.085*Math.cos(a),.65)
      dummy.rotation.set(0,0,-a);dummy.updateMatrix();gaugeTicks.setMatrixAt(i,dummy.matrix)
    }
    espresso.add(gaugeTicks);dummy.rotation.set(0,0,0)
    const needle = new THREE.Group();needle.position.set(-.84,1.574,.663);needle.name='coffee:gauge-needle';espresso.add(needle)
    box(needle,0,.038,0,.018,.075,.012,.005,beans)
    for(const x of [-.40,-.12,.16]) facing(espresso,.068,.068,.055,x===-.4?indicator:darkSteel,x,1.58,.604)
    facing(espresso,.09,.09,.07,black,.86,1.58,.618)

    // Polished group head, genuine double spout and wooden portafilter handle.
    cyl(espresso,.25,.29,.12,steel,-.18,1.36,.24)
    cyl(espresso,.27,.23,.095,brass,-.18,1.275,.24)
    cyl(espresso,.23,.23,.08,darkSteel,-.18,1.185,.24)
    const handle=cyl(espresso,.072,.082,.56,teak,.19,1.187,.24);handle.rotation.z=Math.PI/2
    const ferrule=cyl(espresso,.065,.065,.10,steel,.47,1.187,.24);ferrule.rotation.z=Math.PI/2
    tubing(espresso,[[-.18,1.15,.24],[-.18,1.08,.24],[-.28,1.07,.26],[-.28,1.01,.28]],.035,steel)
    tubing(espresso,[[-.18,1.15,.24],[-.18,1.08,.24],[-.08,1.07,.26],[-.08,1.01,.28]],.035,steel)
    const cup=mesh(espresso,ceramicCup(mobile?28:42),ceramic,-.18,.342,.28);cup.name='coffee:hollow-espresso-cup'
    const handleArc = new THREE.TorusGeometry(.105,.033,mobile?6:9,seg*2,Math.PI*1.55)
    const cupHandle=mesh(espresso,handleArc,ceramic,.155,.568,.28);cupHandle.rotation.z=-Math.PI*.775
    const saucer=lathe(espresso,[[.001,0],[.30,0],[.43,.033],[.43,.053],[.39,.063],[.30,.045],[.001,.045]],ceramicJade,-.18,.325,.28)
    saucer.name='coffee:lathed-saucer'
    const crema=mesh(espresso,new THREE.CircleGeometry(.277,mobile?36:60),coffeeSurface,-.18,.706,.28)
    crema.rotation.x=-Math.PI/2;crema.name='coffee:crema-surface'
    const flow = [-.28,-.08].map(x=>{
      const o=cyl(espresso,.014,.022,1,coffeeStreamMat,x,.865,.28)
      o.name='coffee:espresso-stream';o.castShadow=false;return o
    })
    const ripple = torus(espresso,.05,.0075,coffeeStreamMat,-.18,.709,.28);ripple.rotation.x=Math.PI/2;ripple.name='coffee:surface-ripple'
    // Curved stainless steam wand rests beside the brew head.
    tubing(espresso,[[.93,1.36,.40],[.96,1.17,.47],[.83,.90,.49],[.68,.70,.49]],.034,steel)
    cyl(espresso,.05,.06,.11,brass,.68,.68,.49)
    // Small stainless milk pitcher with hollow mouth and a real handle.
    const pitcher=lathe(espresso,[[.001,0],[.19,0],[.23,.035],[.245,.36],[.26,.40],[.244,.425],
      [.223,.409],[.207,.35],[.195,.055],[.001,.055],[.001,0]],steel,.82,.33,.27)
    pitcher.name='coffee:milk-pitcher'
    const pitcherHandle=torus(espresso,.126,.027,steel,1.049,.555,.27);pitcherHandle.scale.y=1.43

    // Countertop specialty grinder with a transparent bean hopper and feed throat.
    const grinder = new THREE.Group();grinder.position.set(1.23,.265,-.02);rig.add(grinder)
    box(grinder,0,.13,0,1.12,.26,1.09,.095,darkSteel)
    box(grinder,0,.63,-.04,.81,.81,.83,.095,cabinet)
    box(grinder,.01,.76,.40,.66,.42,.09,.035,steel)
    facing(grinder,.108,.108,.064,black,.02,.80,.48)
    facing(grinder,.058,.058,.073,brass,.02,.80,.52)
    cyl(grinder,.21,.245,.125,black,0,1.10,-.04)
    const hopper=lathe(grinder,[[.21,0],[.23,.08],[.35,.28],[.36,.51],[.353,.53],
      [.33,.53],[.325,.49],[.31,.31],[.19,.11],[.186,0]],glass,0,1.19,-.04)
    hopper.name='coffee:transparent-hopper'
    cyl(grinder,.376,.36,.075,black,0,1.74,-.04)
    cyl(grinder,.075,.075,.055,steel,0,1.80,-.04)
    const beanGeo=new THREE.SphereGeometry(1,mobile?9:14,mobile?6:9)
    const beanCount=mobile?15:24
    const beanInstances=new THREE.InstancedMesh(beanGeo,beans,beanCount), seamInstances=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),beanSeam,beanCount)
    beanInstances.name='coffee:hopper-beans'
    for(let i=0;i<beanCount;i++){
      const a=TAU*hash(i*3+9,ctx.seed),r=.24*Math.sqrt(hash(i*3+10,ctx.seed))
      const x=r*Math.cos(a),z=-.04+r*Math.sin(a),y=1.36+.19*hash(i*3+11,ctx.seed)
      dummy.position.set(x,y,z);dummy.scale.set(.070,.043,.106);dummy.rotation.set(.25*Math.sin(a),a,0);dummy.updateMatrix();beanInstances.setMatrixAt(i,dummy.matrix)
      dummy.position.set(x,y+.04,z);dummy.scale.set(.012,.009,.11);dummy.updateMatrix();seamInstances.setMatrixAt(i,dummy.matrix)
    }
    grinder.add(beanInstances,seamInstances)
    dummy.scale.setScalar(1);dummy.rotation.set(0,0,0)
    // Dosing cup and weighing scale. Subtle machined touch controls.
    box(grinder,0,.295,.27,.73,.075,.54,.036,black)
    box(grinder,0,.336,.47,.25,.022,.075,.007,indicator)
    lathe(grinder,[[.001,0],[.15,0],[.21,.035],[.222,.27],[.214,.29],[.19,.29],[.17,.048],[.001,.048],[.001,0]],steel,0,.345,.27)
    // Tiny unbranded kraft bag and a scattering of three beans in front.
    const bag=box(rig,2.04,.67,-.25,.44,.78,.36,.07,lighterWood)
    bag.rotation.y=.1
    box(rig,2.04,1.065,-.25,.445,.047,.35,.012,teak)
    box(rig,2.04,.70,-.058,.26,.25,.009,.013,ceramicJade)
    const sampleBeans = new THREE.InstancedMesh(beanGeo,beans,3)
    for(let i=0;i<3;i++){dummy.position.set(1.77+i*.15,.301,.55+.03*Math.sin(i));dummy.scale.set(.069,.041,.105);dummy.rotation.set(0,.61*i,0);dummy.updateMatrix();sampleBeans.setMatrixAt(i,dummy.matrix)}
    rig.add(sampleBeans)

    const phase=hash(99,ctx.seed)*TAU
    function update(frame:AssetFrame){
      const active=frame.motion&&Number.isFinite(frame.time)
      const t=active?frame.time:0
      const p=fract(t/8.8+phase/TAU)
      // Slow brew cycle: ease the flow in/out, then pressure subsides. No flash.
      const up=THREE.MathUtils.smoothstep(p,.08,.23)
      const down=1-THREE.MathUtils.smoothstep(p,.67,.84)
      const strength=active?up*down:0
      const span=.304*strength
      for(const o of flow){o.visible=strength>.016;o.scale.set(.8+.2*strength,Math.max(.001,span),.8+.2*strength);o.position.y=1.01-span/2}
      needle.rotation.z=-.89+1.33*strength
      indicator.emissiveIntensity=.28+.36*strength
      crema.rotation.z=active ? .055*Math.sin(.58*t+phase) : 0
      const r=.73+.37*Math.sin(t*1.35+phase)
      ripple.visible=strength>.1
      ripple.scale.set(r,r,1)
    }
    const scale=.90*Math.min(w/4.88,h/2.15)
    group.scale.set(scale,scale,Math.min(scale,.46))
    group.position.set((minX+maxX)/2,(minY+maxY)/2-1.02*scale,.54)
    update({time:0,delta:0,motion:false})
    return {group,update}
  },
} satisfies ThemeAsset
export default coffee
