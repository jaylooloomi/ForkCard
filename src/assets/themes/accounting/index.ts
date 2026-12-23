import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'

/**
 * Original miniature double-entry accounting desk. The ledger, adding
 * machine, receipts, and pencil are real meshes, not a printed illustration.
 * All writing is abstract marks / accounting symbols, never personal data.
 */
type Box = { x: number; y: number; z: number; w: number; h: number; d: number; angle?: number }

const PALETTE = {
  walnut: 0x70503d, edge: 0x3f3028, maple: 0xa97c57, enamel: 0x456963,
  shell: 0x2c4846, glass: 0x253b35, display: 0xacf7b7, key: 0xf2e0bd,
  brass: 0xbd9560, book: 0x2e514b, paper: 0xf7edda, pageEdge: 0xdfc8aa,
  ink: 0x536a58, faded: 0xb4b6a5, red: 0xae7060, graphite: 0x253536,
}

function grainMap(seed: number, mobile: boolean, paper: boolean) {
  const n = mobile ? 64 : 128
  const data = new Uint8Array(n * n * 4)
  let s = (seed ^ (paper ? 0x4c454447 : 0x574f4f44)) >>> 0
  const random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
  for (let y = 0; y < n; ++y) for (let x = 0; x < n; ++x) {
    const warp = Math.sin(x * .097) * .9 + Math.sin(x * .041 + 2) * 1.7
    const fibre = Math.sin(y * (paper ? 2.6 : .56) + warp)
    const wave = paper ? fibre * 5 : fibre * 24 + Math.sin(y * .13 + warp) * 17
    const v = Math.round(128 + wave + (random() - .5) * (paper ? 28 : 17))
    const i = (y * n + x) * 4
    data[i] = data[i + 1] = data[i + 2] = v
    data[i + 3] = 255
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(paper ? 2 : 1, paper ? 2 : 2)
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.needsUpdate = true
  return t
}

function addBox(parent: THREE.Object3D, name: string, w: number, h: number, d: number,
  x: number, y: number, z: number, material: THREE.Material, radius = .025) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 1, Math.min(radius, w / 3, h / 3, d / 3)), material)
  mesh.name = name
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

/** Shared instanced bars for tiny printed rules, figures, keycaps and marks. */
function bars(parent: THREE.Object3D, name: string, specs: Box[], material: THREE.Material) {
  const result = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, specs.length)
  const obj = new THREE.Object3D()
  specs.forEach((v, i) => {
    obj.position.set(v.x, v.y, v.z)
    obj.scale.set(v.w, v.h, v.d)
    obj.rotation.set(0, 0, v.angle ?? 0)
    obj.updateMatrix()
    result.setMatrixAt(i, obj.matrix)
  })
  result.instanceMatrix.needsUpdate = true
  result.computeBoundingBox()
  result.name = name
  parent.add(result)
  return result
}

function glyphSeven(x: number, y: number, z: number, scale: number, value: number): Box[] {
  const coords = [
    [0, .18, .17, .026], [.10, .09, .026, .145],
    [.10, -.09, .026, .145], [0, -.18, .17, .026],
    [-.10, -.09, .026, .145], [-.10, .09, .026, .145],
    [0, 0, .17, .026],
  ]
  const patterns = [[0,1,2,3,4,5], [1,2], [0,1,6,4,3], [0,1,6,2,3], [5,6,1,2],
    [0,5,6,2,3], [0,5,6,4,2,3], [0,1,2], [0,1,2,3,4,5,6], [0,1,2,3,5,6]]
  return patterns[value].map(i => {
    const [px, py, w, h] = coords[i]
    return {x:x+px*scale, y:y+py*scale, z, w:w*scale, h:h*scale, d:.007}
  })
}

function createTheme(ctx: Parameters<ThemeAsset['create']>[0]) {
  const group = new THREE.Group()
  group.name = 'Accounting — reconciled miniature ledger'
  const { minX, maxX, minY, maxY } = ctx.bounds
  if (![minX,maxX,minY,maxY].every(Number.isFinite) || maxX <= minX || maxY <= minY) {
    group.visible = false
    return { group, update: (_frame: Parameters<ReturnType<ThemeAsset['create']>['update']>[0]) => {} }
  }
  const rig = new THREE.Group()
  group.add(rig)
  const woodBump = grainMap(ctx.seed, ctx.mobile, false)
  const paperBump = grainMap(ctx.seed, ctx.mobile, true)
  const material = (color: number, roughness = .7, metalness = 0, extras: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
    new THREE.MeshStandardMaterial({color, roughness, metalness, ...extras})
  const wood = material(PALETTE.walnut, .57, 0, {bumpMap:woodBump,bumpScale:.018})
  const edge = material(PALETTE.edge, .65)
  const paleWood = material(PALETTE.maple, .67, 0, {bumpMap:woodBump,bumpScale:.013})
  const shell = material(PALETTE.shell, .45, .07)
  const enamel = material(PALETTE.enamel, .36, .08)
  const glass = material(PALETTE.glass, .22, .10)
  const display = material(PALETTE.display, .55, .05,{emissive:0x4bd283,emissiveIntensity:.32})
  const key = material(PALETTE.key, .68)
  const brass = material(PALETTE.brass,.33,.66)
  const bookCover = material(PALETTE.book, .83, 0, {bumpMap:paperBump,bumpScale:.025})
  const paper = material(PALETTE.paper,.87,0,{bumpMap:paperBump,bumpScale:.009})
  const stack = material(PALETTE.pageEdge,.9)
  const ink = material(PALETTE.ink,.97)
  const faded = material(PALETTE.faded,.94)
  const red = material(PALETTE.red,.94)
  const graphite = material(PALETTE.graphite,.42,.17)

  // A narrow, layered walnut slab keeps the miniature desk distinct from the
  // card's surface. Objects really stand proud of its rounded edge.
  addBox(rig,'walnut desk base',7.36,2.45,.16,0,-.11,.095,edge,.06)
  addBox(rig,'walnut top grain',7.23,2.34,.09,0,-.095,.205,wood,.032)
  addBox(rig,'front brass inlay',6.89,.022,.022,0,-1.196,.268,brass,.005)
  addBox(rig,'slim document tray',.83,1.66,.09,2.91,-.09,.28,paleWood,.026)

  const ledger = new THREE.Group()
  ledger.name = 'Double-entry ledger'
  ledger.position.set(-1.03,.0,.31)
  ledger.rotation.z = .022
  rig.add(ledger)
  addBox(ledger,'cloth spine',.15,1.99,.16,0,0,.07,bookCover,.042)
  for (const sign of [-1,1]) {
    const page = new THREE.Group()
    page.name = sign < 0 ? 'Debit facing page' : 'Credit facing page'
    page.position.set(sign*.98,0,.02)
    page.rotation.y = -sign*.067
    ledger.add(page)
    addBox(page,'cloth binding',1.97,2.04,.115,0,0,.03,bookCover,.035)
    addBox(page,'bound paper page edges',1.81,1.90,.09,0,.01,.105,stack,.022)
    addBox(page,'upper bound cotton leaf',1.79,1.88,.036,0,.013,.163,paper,.015)
    // Actual ledger grid and matching double-entry marks; aligned totals.
    const rules: Box[] = [
      {x:0,y:.45,z:.19,w:1.51,h:.021,d:.008},
      {x:.23,y:.01,z:.19,w:.015,h:1.18,d:.008},
      {x:0,y:-.65,z:.19,w:1.53,h:.023,d:.008},
      {x:0,y:-.72,z:.19,w:1.53,h:.015,d:.008},
    ]
    for(let i=0;i<5;i++) rules.push({x:0,y:.28-i*.177,z:.188,w:1.48,h:.008,d:.004})
    bars(page,'printed accounting rules',rules,faded)
    const entries: Box[] = []
    for(let i=0;i<5;i++){
      const y=.21-i*.177
      entries.push({x:-.37,y,z:.191,w:[.41,.29,.54,.35,.46][i],h:.027,d:.007})
      entries.push(...glyphSeven(.43,y,.191,.26,[1,2,4,7,9][i]),...glyphSeven(.56,y,.191,.26,[8,3,0,5,2][i]))
    }
    entries.push({x:-.38,y:.64,z:.192,w:.61,h:.055,d:.009})
    entries.push(...glyphSeven(.43,-.82,.192,.33,2),...glyphSeven(.58,-.82,.192,.33,5))
    bars(page,'abstract reconciled figures',entries,ink)
    bars(page,'colored ledger margin',[{x:-.76,y:-.04,z:.191,w:.013,h:1.49,d:.006}],red)
  }

  // Adding machine: metal body and bezel, inset illuminated display, tactile
  // keys drawn with one instanced mesh, and a genuine physical receipt spool.
  const calc = new THREE.Group()
  calc.position.set(1.67,-.17,.33)
  calc.rotation.z = -.052
  rig.add(calc)
  addBox(calc,'adding machine lower case',1.59,1.64,.16,0,0,.05,shell,.055)
  addBox(calc,'enamel face',1.48,1.54,.08,0,.015,.151,enamel,.031)
  addBox(calc,'display glass frame',1.21,.36,.055,0,.45,.207,shell,.028)
  addBox(calc,'recessed glass',1.11,.27,.036,0,.449,.240,glass,.015)
  bars(calc,'seven-segment equals display',[
    ...glyphSeven(-.1,.448,.267,.60,2),...glyphSeven(.12,.448,.267,.60,5),
    {x:-.43,y:.49,z:.267,w:.13,h:.02,d:.007},
    {x:-.43,y:.42,z:.267,w:.13,h:.02,d:.007},
  ],display)
  const keySpecs:Box[]=[]
  for(let row=0;row<3;row++)for(let col=0;col<4;col++) {
    if(row===2 && col===3) continue
    keySpecs.push({x:-.48+col*.32,y:.09-row*.265,z:.24,w:.23,h:.205,d:.085})
  }
  const keys=bars(calc,'cream adding machine keys',keySpecs,key)
  keys.castShadow=true
  const actionKey=addBox(calc,'reconcile key',.25,.20,.084,.48,-.44,.242,brass,.019)
  // Non-identifying engraved key dashes rendered as ink, not pasted texture.
  bars(calc,'engraved key legends',keySpecs.map(({x,y})=>({x,y,z:.286,w:.085,h:.022,d:.005})),graphite)

  const receipt = new THREE.Group()
  receipt.name = 'Paper receipt advancing behind printer'
  receipt.position.set(2.87,.01,.385)
  receipt.rotation.z=.06
  rig.add(receipt)
  addBox(receipt,'reconciliation receipt paper',.61,1.48,.023,0,-.02,.034,paper,.008)
  const receiptRules=Array.from({length:7},(_,i)=>({x:-.04,y:.41-i*.13,z:.051,w:.35+(i%3)*.047,h:.021,d:.006}))
  receiptRules.push({x:0,y:-.63,z:.051,w:.42,h:.023,d:.006})
  bars(receipt,'printed receipt tally',receiptRules,ink)
  // Closing transaction is signaled by a small embossed brass check mark,
  // rendered through two actual 3D bars, not a text overlay.
  bars(receipt,'reconciled check',[
    {x:-.045,y:.62,z:.06,w:.08,h:.027,d:.008,angle:-.65},
    {x:.045,y:.65,z:.06,w:.16,h:.027,d:.008,angle:.68},
  ],brass)
  addBox(rig,'receipt printer lip',.74,.137,.07,2.86,-.68,.49,shell,.025)

  // Brass mechanical pencil marking the ledger totals: realistic coaxial
  // body, ferrule and sharpened nib; smooth restrained choreography.
  const pencil=new THREE.Group()
  pencil.name='Working mechanical pencil'
  pencil.position.set(-.87,-.88,.66)
  pencil.rotation.z = -1.10
  rig.add(pencil)
  function cyl(name:string, r1:number,r2:number, length:number, y:number, m:THREE.Material) {
    const item=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,length,ctx.mobile?10:16,1),m)
    item.name=name; item.position.y=y; item.castShadow=true; pencil.add(item)
  }
  cyl('lacquered pencil body',.046,.046,.57,0,graphite)
  cyl('knurled brass ferrule',.048,.048,.13,-.295,brass)
  cyl('graphite nib',.037,.006,.12,-.412,graphite)
  cyl('brass cap',.051,.051,.08,.30,brass)

  // Fit physical geometry to the coordinator-defined safe artwork rectangle
  // with margin for animation, independent of viewport/QR/text location.
  const {bounds}=ctx
  const spanX=Math.max(0,bounds.maxX-bounds.minX)
  const spanY=Math.max(0,bounds.maxY-bounds.minY)
  rig.updateMatrixWorld(true)
  const box=new THREE.Box3().setFromObject(rig)
  const size=box.getSize(new THREE.Vector3()), center=box.getCenter(new THREE.Vector3())
  const scale=Math.max(0,Math.min(1,spanX*.89/size.x,spanY*.83/size.y))
  group.position.set((bounds.minX+bounds.maxX)/2-center.x*scale,
    (bounds.minY+bounds.maxY)/2-center.y*scale,.22)
  rig.scale.setScalar(scale)
  group.visible=Number.isFinite(scale)&&scale>0

  const update=(frame:Parameters<ReturnType<ThemeAsset['create']>['update']>[0])=>{
    const t=frame.motion&&Number.isFinite(frame.time)?frame.time:0
    const phase=2*Math.PI*(t/5.6)
    // A small cyclic pulse presses the reconcile button, feeds the receipt,
    // and moves the pen in an unhurried accounting marking gesture.
    const press=Math.pow(Math.max(0,Math.sin(phase-1.05)),8)
    actionKey.position.z=.242-.029*press
    receipt.position.y=.01+.075*(.5+.5*Math.sin(phase))
    pencil.position.x=-.87+.18*Math.sin(phase)
    pencil.position.y=-.88+.036*Math.sin(phase*2)
    pencil.rotation.z=-1.10+.09*Math.sin(phase)
  }
  update({time:0,delta:0,motion:false})
  // All resources are reachable from this rig; the core owns their disposal.
  return {group,update}
}

const accountingTheme = {
  kind: 'theme',
  id: 'accounting',
  title: 'Accounting',
  create(ctx){return ctx.mode==='front'?createFront(ctx):createTheme(ctx)},
} satisfies ThemeAsset
export default accountingTheme
