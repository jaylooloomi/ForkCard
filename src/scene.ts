import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { EffectId } from './config'

type Robot = { group: THREE.Group; legs: THREE.Group[]; arms: THREE.Group[]; head:THREE.Group; work: boolean; baseX:number; baseY:number; phase:number; travel: number}
type Mode = 'front' | 'back'
const color = { ivory: 0xf4e8d6, clay:0xb76d48, copper:0xa55832, ink:0x28211a, gold:0xc79d62 }
const clamp = (v:number,a:number,b:number) => Math.min(b,Math.max(a,v))

function paperTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx=canvas.getContext('2d')!
  let seed=813
  function rand() { seed=(seed*1664525+1013904223)>>>0; return seed/4294967296 }
  const im=ctx.createImageData(512,512)
  for(let i=0;i<im.data.length;i+=4){
    const x=(i/4)%512,y=Math.floor(i/2048)
    const mottle=4*Math.sin(x*.031+y*.018)+3*Math.cos(y*.048-x*.024)
    const v=Math.floor(229+mottle+rand()*23)
    im.data[i]=im.data[i+1]=im.data[i+2]=v; im.data[i+3]=255
  }
  ctx.putImageData(im,0,0)
  for(let i=0;i<14500;i++){
    const x=rand()*512,y=rand()*512,l=1.4+Math.pow(rand(),2)*9
    ctx.strokeStyle=rand()>.52?'rgba(255,255,255,.17)':'rgba(143,121,91,.12)'
    ctx.lineWidth=.45+rand()*.65
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+l*.83,y+l*(rand()-.20));ctx.stroke()
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(1.5,1.5);tex.anisotropy=4
  const bump=tex.clone();bump.colorSpace=THREE.NoColorSpace;bump.needsUpdate=true
  return {tex,bump}
}
function rounded(w:number,h:number,d:number,r:number,mat:THREE.Material){
  const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,4,r),mat);m.castShadow=true;m.receiveShadow=true;return m
}
function oval(x:number,y:number,z:number,mat:THREE.Material) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,18),mat)
  m.scale.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m
}
function mesh(geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0) {
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m
}
function path(points:(s:THREE.Shape)=>void) { const s=new THREE.Shape();points(s);s.closePath();return s }
function cutout(s:THREE.Shape,mat:THREE.Material,z:number,depth=.07){
  const geo=new THREE.ExtrudeGeometry(s,{steps:1,depth,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:3,curveSegments:48})
  // Shared planar UV mapping for stable fiber grain on paper curves.
  const positions=geo.getAttribute('position'), uv=geo.getAttribute('uv')
  for(let i=0;i<uv.count;i++)uv.setXY(i,(positions.getX(i)+5)/10,(positions.getY(i)+3.125)/6.25)
  uv.needsUpdate=true
  return mesh(geo,mat,0,0,z)
}
function cylinder(r:number,h:number,mat:THREE.Material,x:number,y:number,z:number){
  return mesh(new THREE.CylinderGeometry(r,r,h,28),mat,x,y,z)
}
function curveLine(points:THREE.Vector3[],radius:number,mat:THREE.Material){
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),16,radius,6,false),mat)
}
function eyes(x:number,y:number,z:number,mat:THREE.Material) {
  return curveLine([new THREE.Vector3(x-.075,y,z),new THREE.Vector3(x-.05,y+.065,z),new THREE.Vector3(x,y+.085,z),new THREE.Vector3(x+.055,y+.06,z),new THREE.Vector3(x+.075,y,z)],.013,mat)
}
function makeRobot(
  scene:THREE.Group, mats:Record<string,THREE.Material>, x:number,y:number,scale:number,phase:number, kind:'walker'|'box'|'computer'|'folder'
):Robot {
  const group=new THREE.Group();group.position.set(x,y,.37);group.scale.setScalar(scale);scene.add(group)
  const isComputer=kind==='computer'
  const torso=oval(.3,.31,.23,mats.robot);torso.position.set(0,.66,0);group.add(torso)
  const chest=rounded(.38,.29,.10,.065,mats.shell);chest.position.set(0,.72,.22);group.add(chest)
  const badge=rounded(.13,.055,.025,.012,mats.glow);badge.position.set(0,.76,.28);group.add(badge)
  for(const side of [-1,1]) {
    const rail=rounded(.045,.18,.035,.01,mats.copper);rail.position.set(side*.115,.66,.278);group.add(rail)
    for(let i=0;i<3;i++){const vent=rounded(.07,.018,.016,.006,mats.graphite);vent.position.set(side*.21,.57+i*.038,.18);group.add(vent)}
  }
  const belt=rounded(.37,.13,.4,.045,mats.copper);belt.position.set(0,.43,0);group.add(belt)
  const backpack=rounded(.40,.49,.18,.055,mats.copper);backpack.position.set(0,.7,-.24);group.add(backpack)
  const seam=rounded(.29,.08,.16,.02,mats.gold);seam.position.set(0,.78,-.335);group.add(seam)
  const head=new THREE.Group();head.position.set(0,1.16,.005);group.add(head)
  head.add(rounded(.88,.65,.69,.23,mats.robot))
  const jaw=rounded(.61,.12,.46,.05,mats.shell);jaw.position.set(0,-.29,.015);head.add(jaw)
  const brow=rounded(.59,.045,.055,.012,mats.copper);brow.position.set(0,.235,.28);head.add(brow)
  for(const side of [-1,1]) {const cheek=rounded(.085,.16,.048,.025,mats.shell);cheek.position.set(side*.36,-.14,.20);head.add(cheek)}
  const bezel=rounded(.64,.43,.11,.15,mats.gold);bezel.position.set(0,.015,.345);head.add(bezel)
  const visor=rounded(.60,.39,.12,.14,mats.visor);visor.position.set(0,.02,.405);head.add(visor)
  head.add(eyes(-.155,.035,.476,mats.glow),eyes(.155,.035,.476,mats.glow))
  head.add(curveLine([new THREE.Vector3(-.06,-.05,.476),new THREE.Vector3(0,-.075,.476),new THREE.Vector3(.06,-.05,.476)],.010,mats.glow))
  for(const side of [-1,1]){
    const ear=cylinder(.145,.095,mats.copper,.45*side,-.025,-.01);ear.rotation.z=Math.PI/2;head.add(ear)
    const inset=cylinder(.105,.10,mats.clay,.495*side,-.025,-.01);inset.rotation.z=Math.PI/2;head.add(inset)
    const rim=mesh(new THREE.TorusGeometry(.108,.014,8,28),mats.gold,.55*side,-.025,-.01);rim.rotation.y=Math.PI/2;head.add(rim)
    const hub=cylinder(.033,.014,mats.graphite,.56*side,-.025,-.01);hub.rotation.z=Math.PI/2;head.add(hub)
  }
  const cap=rounded(.19,.026,.15,.009,mats.copper);cap.position.set(0,.32,-.05);head.add(cap)
  const legs:THREE.Group[]=[],arms:THREE.Group[]=[]
  for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(side*.18,.43,0);group.add(leg);legs.push(leg)
    const thigh=oval(.125,.20,.125,mats.robot);thigh.position.y=-.14;leg.add(thigh)
    const knee=oval(.115,.10,.104,mats.graphite);knee.position.set(0,-.23,.03);leg.add(knee)
    const kneePlate=rounded(.15,.11,.035,.025,mats.copper);kneePlate.position.set(0,-.23,.12);leg.add(kneePlate)
    const shin=oval(.115,.105,.12,mats.robot);shin.position.set(0,-.31,.035);leg.add(shin)
    const shoe=rounded(.26,.11,.31,.045,mats.copper);shoe.position.set(0,-.40,.07);leg.add(shoe)
    const sole=rounded(.255,.032,.30,.012,mats.graphite);sole.position.set(0,-.455,.07);leg.add(sole)
    const arm=new THREE.Group();arm.position.set(side*.31,.81,0);group.add(arm);arms.push(arm)
    const shoulder=oval(.095,.105,.105,mats.copper);arm.add(shoulder)
    const upper=oval(.105,.125,.105,mats.robot);upper.position.y=-.10;arm.add(upper)
    const elbow=oval(.085,.077,.082,mats.graphite);elbow.position.y=-.19;arm.add(elbow)
    const fore=rounded(.16,.15,.18,.06,mats.shell);fore.position.set(0,-.25,.02);arm.add(fore)
    const hand=oval(.10,.105,.095,mats.robot);hand.position.set(0,-.28,.08);arm.add(hand)
    arm.rotation.z=side*.23
  }
  if(kind==='box'){
    const box=new THREE.Group();box.position.set(.28,.67,.51)
    const glass=rounded(.55,.55,.43,.025,mats.glass);box.add(glass)
    const lines=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.55,.55,.43)),new THREE.LineBasicMaterial({color:0xffe3a8,transparent:true,opacity:.85}));box.add(lines)
    for(let i=0;i<3;i++){const b=rounded(.085,.12+(.12*i),.04,.005,mats.glow);b.position.set(-.15+i*.15,-.20+( .12+.12*i)/2,.23);box.add(b)}
    group.add(box)
  }
  if(kind==='folder'){
    const folder=rounded(.71,.49,.06,.025,mats.folder);folder.position.set(.20,.65,.48);folder.rotation.z=-.12
    const tab=rounded(.25,.08,.06,.01,mats.folder);tab.position.set(-.16,.26,0);folder.add(tab)
    const page=rounded(.60,.46,.035,.015,mats.robot);page.position.set(.01,.045,-.035);folder.add(page)
    group.add(folder)
  }
  if(isComputer){
    // A little porcelain-scale seated workstation, not a texture or sprite.
    group.position.z=.47
    for(const leg of legs)leg.rotation.x=-Math.PI*.4
    const desk=new THREE.Group();desk.position.set(.15,.16,.62)
    const table=oval(.84,.085,.34,mats.gold);table.position.y=.08;desk.add(table)
    const base=rounded(.78,.049,.42,.024,mats.laptop);base.position.set(.12,.2,0);desk.add(base)
    const laptop=rounded(.76,.48,.035,.025,mats.laptop);laptop.position.set(.12,.395,-.18);laptop.rotation.x=-.15;desk.add(laptop)
    const screen=rounded(.67,.39,.015,.018,mats.visor);screen.position.set(0,0,.024);laptop.add(screen)
    for(let i=0;i<3;i++){const bar=rounded(.4-i*.065,.028,.008,.006,mats.glow);bar.position.set(-.055,(i-1)*.075,.013);screen.add(bar)}
    group.add(desk)
  }
  const robot={group,legs,arms,head,work:kind!=='walker',baseX:x,baseY:y,phase,travel:kind==='walker'?.24:kind==='box'||kind==='folder'?.13:0}
  group.rotation.y=kind==='walker'?-.38:kind==='box'?-.18:kind==='folder'?-.25:.12
  return robot
}

// Decorative Three.js effects are intentionally confined to a narrow right-hand strip:
 // no particles pass over the printed name, links or QR. Object count is bounded.
function buildEffect(stage:THREE.Group,mode:Mode,effect:EffectId){
  const group=new THREE.Group();stage.add(group)
  if(effect==='none')return {update:(_t:number,_motion:boolean)=>{}}
  const count=window.innerWidth<600?12:24
  const palette=effect==='fire'?[0xc97438,0xffd08b]:effect==='rain'?[0x9baeb6,0xc7dce6]:effect==='sakura'?[0xf4b3b6,0xffd9c0]:[0xcba666,0xffe1ac]
  const mats=palette.map(color=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:.72}))
  const geo=effect==='rain'?new THREE.BoxGeometry(.016,.20,.012):effect==='sakura'?new THREE.SphereGeometry(.043,8,5):new THREE.SphereGeometry(.027,8,5)
  const particles=Array.from({length:count},(_,i)=>{
    const obj=new THREE.Mesh(geo,mats[i%2]);group.add(obj)
    if(effect==='sakura')obj.scale.set(1.4,.62,.24)
    if(effect==='rain')obj.rotation.z=-.19
    return {obj,seed:i*.6180339%1,speed:.35+(i%5)*.12}
  })
  return {update(t:number,motion:boolean){group.visible=motion
    if(!motion)return
    for(const p of particles){
      const phase=(p.seed+t*p.speed*.19)%1
      p.obj.position.set(4.25+.41*p.seed+Math.sin(t*.9+p.seed*9)*.12,mode==='front'? -1.78+((effect==='fire'?phase:1-phase)*1.27): -2.88+((effect==='fire'?phase:1-phase)*.62),.48)
      if(effect==='sakura')p.obj.rotation.set(t*.9+p.seed*6,t*.35+p.seed*6,t*.5)
      if(effect==='fire'||effect==='particles')p.obj.scale.setScalar(.58+.65*Math.sin(phase*Math.PI))
    }
  }}
}
export function createPaperScene(canvas:HTMLCanvasElement, mode:Mode, effect:EffectId='none') {
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.23
  renderer.setClearColor(0,0)
  const scene=new THREE.Scene()
  const camera=new THREE.OrthographicCamera(-5,5,3.125,-3.125,.1,40);camera.position.set(0,.08,14);camera.lookAt(0,0,0)
  const stage=new THREE.Group();scene.add(stage)
  const light=new THREE.DirectionalLight(0xffebcd,3.05);light.position.set(-5,7,9);light.castShadow=true
  light.shadow.mapSize.set(1536,1536);light.shadow.camera.left=-8;light.shadow.camera.right=8;light.shadow.camera.top=7;light.shadow.camera.bottom=-7
  light.shadow.camera.near=.5;light.shadow.camera.far=25;light.shadow.normalBias=.025;light.shadow.bias=-.0001;light.shadow.radius=3
  scene.add(light,new THREE.HemisphereLight(0xfff7e9,0x87654e,2.0))
  const fill=new THREE.DirectionalLight(0xffd7ae,1.1);fill.position.set(7,-3,5);scene.add(fill)
  const {tex,bump}=paperTexture()
  const paper=(hex:number)=>new THREE.MeshStandardMaterial({color:hex,map:tex,bumpMap:bump,bumpScale:.046,roughness:.96,metalness:0})
  const mats={
    base:paper(color.ivory), layer:paper(0xf8ead6), dune:paper(0xe8cfaf), clay:paper(color.clay),
    gold:new THREE.MeshStandardMaterial({color:color.gold,map:tex,bumpMap:bump,bumpScale:.018,roughness:.53,metalness:.37}),
    copper:new THREE.MeshStandardMaterial({color:color.copper,roughness:.65,metalness:.16}),
    robot:new THREE.MeshPhysicalMaterial({color:0xf8e7cf,roughness:.41,metalness:.12,clearcoat:.30,clearcoatRoughness:.32,bumpMap:bump,bumpScale:.008}),
    shell:new THREE.MeshStandardMaterial({color:0xe4cbb0,metalness:.29,roughness:.37}),
    graphite:new THREE.MeshStandardMaterial({color:0x4d392a,metalness:.65,roughness:.40}),
    visor:new THREE.MeshPhysicalMaterial({color:color.ink,roughness:.26,clearcoat:.34,clearcoatRoughness:.25}),
    glow:new THREE.MeshStandardMaterial({color:0xffe0a2,emissive:0xfdd19f,emissiveIntensity:.9,roughness:.5}),
    glass:new THREE.MeshPhysicalMaterial({color:0xffd891,roughness:.18,metalness:0,transparent:true,opacity:.28,clearcoat:1}),
    folder:paper(0xc3a16e),laptop:new THREE.MeshStandardMaterial({color:0xc6ad90,roughness:.5,metalness:.35})
  }
  stage.add(rounded(9.99,6.24,.24,.14,mats.base))
  // Stacked cardstock laminations, the edges protrude by a fraction of a millimetre.
  stage.add(rounded(9.985,6.23,.022,.13,mats.dune))
  const rim=rounded(9.96,6.21,.08,.14,mats.base);rim.position.z=.105;stage.add(rim)
  const robots: Robot[]=[]
  if(mode==='front'){
    stage.add(cutout(path(s=>{s.moveTo(2.36,.1);s.bezierCurveTo(2.45,2.02,3.65,2.48,4.94,2.43);s.lineTo(4.94,-.3);s.lineTo(2.36,-.3)}),mats.gold,.13))
    stage.add(cutout(path(s=>{s.moveTo(-2.45,-3.05);s.bezierCurveTo(-.5,-2.65,.5,-2.72,1.75,-1.16);s.bezierCurveTo(2.44,-.35,3.12,1.25,4.95,1.08);s.lineTo(4.95,-3.05)}),mats.layer,.19))
    stage.add(cutout(path(s=>{s.moveTo(.35,-3.05);s.bezierCurveTo(1.5,-2.61,2.45,-2.19,2.96,-1.15);s.bezierCurveTo(3.62,.13,4.49,.49,4.96,.51);s.lineTo(4.96,-3.05)}),mats.dune,.25))
    stage.add(cutout(path(s=>{s.moveTo(1.25,-3.05);s.bezierCurveTo(2.55,-2.67,3.83,-1.51,4.96,-1.4);s.lineTo(4.96,-3.05)}),mats.clay,.30))
    stage.add(cutout(path(s=>{s.moveTo(-4.96,-3.055);s.bezierCurveTo(-2.7,-3.03,-1.2,-2.99,.68,-2.37);s.bezierCurveTo(2.22,-1.85,3.9,-1.98,4.96,-1.91);s.lineTo(4.96,-2.20);s.bezierCurveTo(2.24,-2.09,1.95,-3.04,1.15,-3.06)}),mats.layer,.37,.09))
    robots.push(makeRobot(stage,mats,.68,-2.44,.80,.2,'walker'),makeRobot(stage,mats,2.66,-1.99,1.01,1.6,'walker'))
  } else {
    stage.add(cutout(path(s=>{s.moveTo(.78,-.38);s.lineTo(.78,1.0);s.bezierCurveTo(.78,2.0,1.56,2.6,2.32,2.55);s.bezierCurveTo(3.10,2.49,3.75,1.4,3.75,.49);s.lineTo(3.75,-.38)}),mats.gold,.14))
    for(let i=0;i<3;i++){const b=rounded(.35,.53+(.53*i),.075,.025,mats.layer);b.position.set(1.37+i*.59,-.03+(.53+.53*i)/2,.25);stage.add(b)}
    stage.add(cutout(path(s=>{s.moveTo(-4.96,-1.07);s.bezierCurveTo(-3.55,-.78,-2.36,-1.07,-1.49,-.17);s.bezierCurveTo(-.57,.78,.14,.65,1.12,.12);s.bezierCurveTo(2.4,.94,3.71,1.33,4.96,.40);s.lineTo(4.96,-3.055);s.lineTo(-4.96,-3.055)}),mats.layer,.26))
    stage.add(cutout(path(s=>{s.moveTo(-4.96,-2.19);s.bezierCurveTo(-3.67,-2.27,-2.76,-2.69,-1.96,-3.06);s.lineTo(-4.96,-3.06)}),mats.clay,.32))
    stage.add(cutout(path(s=>{s.moveTo(1.85,-3.05);s.bezierCurveTo(3.0,-2.72,4.22,-2.22,4.96,-2.21);s.lineTo(4.96,-3.055)}),mats.clay,.32))
    const platform=oval(4.05,.47,.055,mats.dune);platform.position.set(.25,-2.12,.38);stage.add(platform)
    const top=oval(4.02,.29,.07,mats.layer);top.position.set(.25,-2.01,.445);stage.add(top)
    const chair=oval(.51,.15,.08,mats.clay);chair.position.set(.2,-1.7,.54);stage.add(chair)
    // QR is a live HTML overlay, placed above the left-side working vignette.
    robots.push(makeRobot(stage,mats,-2.48,-2.02,1.23,.7,'box'),makeRobot(stage,mats,.26,-2.10,1.06,2.2,'computer'),makeRobot(stage,mats,3.32,-1.94,1.22,3.6,'folder'))
  }
  const decoration=buildEffect(stage,mode,effect)
  let frame=0,active=true,motion=true,disposed=false
  const clock=new THREE.Clock()
  function resize(){
    const ratio=clamp(window.devicePixelRatio||1,1,1.8), w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
    renderer.render(scene,camera)
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
  const update=(time:number)=>{
    decoration.update(time,motion)
    for(const r of robots){
      const t=time*2.2+r.phase
      const walk=motion?Math.sin(t):0
      const swing=motion?Math.sin(t+Math.PI):0
      const sitting=r.travel===0
      r.group.position.x=r.baseX+(motion?r.travel*Math.sin(time*.70+r.phase):0)
      r.group.position.y=r.baseY+(motion&&!sitting?.027*Math.abs(walk):0)
      r.head.rotation.z=motion?.034*Math.sin(t*.53):0
      r.head.rotation.y=motion?.08*Math.sin(t*.63):0
      for(let j=0;j<2;j++){
        r.legs[j].rotation.x=sitting?-1.12:(j===0?walk:swing)*.50
        r.arms[j].rotation.x=sitting?(-1.25+.10*(j===0?walk:swing)):r.work?-1.20+.12*(j===0?walk:swing):(j===0?swing:walk)*.5
      }
    }
  }
  function tick(){
    if(disposed)return
    if(active){update(clock.getElapsedTime());renderer.render(scene,camera)}
    frame=requestAnimationFrame(tick)
  }
  tick()
  return {
    capture(){renderer.render(scene,camera);const snap=document.createElement('canvas');snap.width=canvas.width;snap.height=canvas.height;snap.getContext('2d')!.drawImage(canvas,0,0);return snap},
    setActive(v:boolean){active=v;if(v){update(clock.getElapsedTime());renderer.render(scene,camera)}},
    setMotion(v:boolean){motion=v;if(active){update(clock.getElapsedTime());renderer.render(scene,camera)}},
    dispose(){
      disposed=true;cancelAnimationFrame(frame);observer.disconnect()
      const allMats=new Set<THREE.Material>(),geos=new Set<THREE.BufferGeometry>()
      scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])allMats.add(m)}})
      geos.forEach(g=>g.dispose());allMats.forEach(m=>m.dispose());tex.dispose();bump.dispose();renderer.dispose()
    }
  }
}
export type PaperScene=ReturnType<typeof createPaperScene>
