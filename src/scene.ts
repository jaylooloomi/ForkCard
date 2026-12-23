import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { EffectId } from './config'
import type { AssetSelection } from './assets/contract'
import { createSurface, createArt, disposeArt, maskEffectArt, ART_WIDTH, ART_HEIGHT } from './assets/runtime'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

type Robot = { group: THREE.Group; legs: THREE.Group[]; arms: THREE.Group[]; head:THREE.Group; work: boolean; baseX:number; baseY:number; phase:number; travel: number; floorSlope:number; reliefZ:number}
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
    // Correlated pulp density across several scales creates soft, irregular clouds;
    // the smaller random component is not the sole source of the height field.
    const mottle=8*Math.sin(x*.031+y*.018)*Math.cos(y*.037-x*.021)
      +5*Math.sin(x*.097-y*.074)+3*Math.cos(y*.24+x*.13)
    const v=Math.max(0,Math.min(255,Math.floor(226+mottle+rand()*30)))
    im.data[i]=im.data[i+1]=im.data[i+2]=v; im.data[i+3]=255
  }
  ctx.putImageData(im,0,0)
  for(let i=0;i<14500;i++){
    const x=rand()*512,y=rand()*512,l=1.4+Math.pow(rand(),2)*9
    const angle=rand()*Math.PI*2
    ctx.strokeStyle=rand()>.52?'rgba(255,255,255,.39)':'rgba(113,84,54,.29)'
    ctx.lineWidth=.45+rand()*.65
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+l*Math.cos(angle),y+l*Math.sin(angle));ctx.stroke()
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(1.5,1.5);tex.anisotropy=4
  const bump=tex.clone();bump.colorSpace=THREE.NoColorSpace;bump.needsUpdate=true
  return {tex,bump}
}
function rounded(w:number,h:number,d:number,r:number,mat:THREE.Material,detail=4){
  const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,detail,r),mat);m.castShadow=true;m.receiveShadow=true;return m
}
function oval(x:number,y:number,z:number,mat:THREE.Material,ws=24,hs=18) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,ws,hs),mat)
  m.scale.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m
}
function mesh(geo:THREE.BufferGeometry,mat:THREE.Material|THREE.Material[],x=0,y=0,z=0) {
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m
}
function path(points:(s:THREE.Shape)=>void) { const s=new THREE.Shape();points(s);s.closePath();return s }
function cutout(s:THREE.Shape,mat:THREE.Material,z:number,depth=.115){
  const geo=new THREE.ExtrudeGeometry(s,{steps:1,depth,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:3,curveSegments:48})
  // Shared planar UV mapping for stable fiber grain on paper curves.
  const positions=geo.getAttribute('position'), uv=geo.getAttribute('uv')
  for(let i=0;i<uv.count;i++)uv.setXY(i,(positions.getX(i)+5)/10,(positions.getY(i)+3.125)/6.25)
  uv.needsUpdate=true
  // Extrude groups 0/1 map the cotton face and exposed cut edge independently.
  const edge=mat.userData.cutEdge as THREE.Material|undefined
  return mesh(geo,edge?[mat,edge]:mat,0,0,z)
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
  scene:THREE.Group, mats:Record<string,THREE.Material>, x:number,y:number,scale:number,phase:number, kind:'walker'|'box'|'computer'|'folder'|'guide',mobile=false,reliefZ=.65
):Robot {
  // Keep the original geometry sizes, detail parts and materials. Mobile reduces only tessellation.
  // The head, visor, torso and workstation props retain extra subdivisions at readable scales.
  const rbox=(w:number,h:number,d:number,r:number,mat:THREE.Material)=>rounded(w,h,d,r,mat,mobile?(Math.max(w,h,d)*scale>=.45?2:1):4)
  const roval=(w:number,h:number,d:number,mat:THREE.Material)=>oval(w,h,d,mat,mobile?(Math.max(w,h,d)*scale>=.28?14:10):24,mobile?(Math.max(w,h,d)*scale>=.28?10:6):18)
  // Stage is a paper relief in the XY plane, with +Z toward the camera.
  // Put the entire articulated figure in front of the tallest relief, not
  // its origin inside the paper. Backpacks and moving heels require depth.
  const group=new THREE.Group();group.name='legacy-robot-'+kind
  group.position.set(x,y,reliefZ+.57*scale+.045);group.scale.setScalar(scale);scene.add(group)
  const isComputer=kind==='computer',isGuide=kind==='guide'
  const torso=roval(.3,.31,.23,mats.robot);torso.position.set(0,.66,0);group.add(torso)
  const chest=rbox(.38,.29,.10,.065,mats.shell);chest.position.set(0,.72,.22);group.add(chest)
  const badge=rbox(.13,.055,.025,.012,mats.glow);badge.position.set(0,.76,.28);group.add(badge)
  if(isGuide){
    // A dedicated front-of-card host: fluted porcelain collar, machined
    // circular status dial and brass shoulders unlike the back workers.
    const collar=roval(.30,.073,.25,mats.gold);collar.position.set(0,.97,0);group.add(collar)
    const dial=mesh(new THREE.TorusGeometry(.092,.018,8,mobile?16:28),mats.gold,0,.69,.283);group.add(dial)
    const core=roval(.060,.060,.018,mats.glow);core.position.set(0,.69,.296);group.add(core)
    for(const side of [-1,1]){
      const cap=rbox(.13,.10,.16,.035,mats.gold);cap.position.set(side*.30,.88,.09);group.add(cap)
    }
  }
  for(const side of [-1,1]) {
    const rail=rbox(.045,.18,.035,.01,mats.copper);rail.position.set(side*.115,.66,.278);group.add(rail)
    for(let i=0;i<3;i++){const vent=rbox(.07,.018,.016,.006,mats.graphite);vent.position.set(side*.21,.57+i*.038,.18);group.add(vent)}
  }
  const belt=rbox(.37,.13,.4,.045,mats.copper);belt.position.set(0,.43,0);group.add(belt)
  const backpack=rbox(.40,.49,.18,.055,mats.copper);backpack.position.set(0,.7,-.24);group.add(backpack)
  const seam=rbox(.29,.08,.16,.02,mats.gold);seam.position.set(0,.78,-.335);group.add(seam)
  const head=new THREE.Group();head.position.set(0,1.16,.005);group.add(head)
  head.add(rbox(.88,.65,.69,.23,mats.robot))
  const jaw=rbox(.61,.12,.46,.05,mats.shell);jaw.position.set(0,-.29,.015);head.add(jaw)
  const brow=rbox(.59,.045,.055,.012,mats.copper);brow.position.set(0,.235,.28);head.add(brow)
  for(const side of [-1,1]) {const cheek=rbox(.085,.16,.048,.025,mats.shell);cheek.position.set(side*.36,-.14,.20);head.add(cheek)}
  const bezel=rbox(.64,.43,.11,.15,mats.gold);bezel.position.set(0,.015,.345);head.add(bezel)
  const visor=rbox(.60,.39,.12,.14,mats.visor);visor.position.set(0,.02,.405);head.add(visor)
  head.add(eyes(-.155,.035,.476,mats.glow),eyes(.155,.035,.476,mats.glow))
  head.add(curveLine([new THREE.Vector3(-.06,-.05,.476),new THREE.Vector3(0,-.075,.476),new THREE.Vector3(.06,-.05,.476)],.010,mats.glow))
  for(const side of [-1,1]){
    const ear=cylinder(.145,.095,mats.copper,.45*side,-.025,-.01);ear.rotation.z=Math.PI/2;head.add(ear)
    const inset=cylinder(.105,.10,mats.clay,.495*side,-.025,-.01);inset.rotation.z=Math.PI/2;head.add(inset)
    const rim=mesh(new THREE.TorusGeometry(.108,.014,8,28),mats.gold,.55*side,-.025,-.01);rim.rotation.y=Math.PI/2;head.add(rim)
    const hub=cylinder(.033,.014,mats.graphite,.56*side,-.025,-.01);hub.rotation.z=Math.PI/2;head.add(hub)
  }
  const cap=rbox(.19,.026,.15,.009,mats.copper);cap.position.set(0,.32,-.05);head.add(cap)
  if(isGuide){
    const browFrame=rbox(.67,.075,.075,.027,mats.gold);browFrame.position.set(0,.254,.29);head.add(browFrame)
    // Paired radio fins make a clear guide silhouette even at phone size.
    for(const side of [-1,1]){
      const aerial=cylinder(.024,.17,mats.graphite,side*.24,.36,-.06);aerial.rotation.z=side*-.24;head.add(aerial)
      const cap=roval(.039,.039,.039,mats.glow);cap.position.set(side*.26,.46,-.06);head.add(cap)
    }
  } else if(kind==='walker'){
    const mast=cylinder(.025,.19,mats.graphite,-.30,.37,-.06);mast.rotation.z=.20;head.add(mast)
    const beacon=roval(.05,.05,.05,mats.glow);beacon.position.set(-.32,.47,-.06);head.add(beacon)
  } else if(kind==='computer'){
    const helmet=rbox(.78,.075,.61,.026,mats.shell);helmet.position.set(0,.29,.06);head.add(helmet)
    const stripe=rbox(.18,.045,.21,.01,mats.copper);stripe.position.set(0,.34,.02);head.add(stripe)
  } else if(kind==='box'){
    const lens=roval(.07,.08,.045,mats.glow);lens.position.set(.34,.07,.40);head.add(lens)
  } else {
    const stripe=rbox(.056,.23,.025,.01,mats.gold);stripe.position.set(-.34,.03,.32);head.add(stripe)
  }
  const legs:THREE.Group[]=[],arms:THREE.Group[]=[]
  for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(side*.18,.43,0);group.add(leg);legs.push(leg)
    const thigh=roval(.125,.20,.125,mats.robot);thigh.position.y=-.14;leg.add(thigh)
    const knee=roval(.115,.10,.104,mats.graphite);knee.position.set(0,-.23,.03);leg.add(knee)
    const kneePlate=rbox(.15,.11,.035,.025,mats.copper);kneePlate.position.set(0,-.23,.12);leg.add(kneePlate)
    const shin=roval(.115,.105,.12,mats.robot);shin.position.set(0,-.31,.035);leg.add(shin)
    const shoe=rbox(.26,.11,.31,.045,mats.copper);shoe.position.set(0,-.40,.07);shoe.name='robot-shoe';leg.add(shoe)
    const sole=rbox(.255,.032,.30,.012,mats.graphite);sole.position.set(0,-.455,.07);sole.name='robot-sole';leg.add(sole)
    const arm=new THREE.Group();arm.position.set(side*.31,.81,isComputer?.065:0);group.add(arm);arms.push(arm)
    const shoulder=roval(.095,.105,.105,mats.copper);arm.add(shoulder)
    const upper=roval(.105,.125,.105,mats.robot);upper.position.y=-.10;arm.add(upper)
    const elbow=roval(.085,.077,.082,mats.graphite);elbow.position.y=-.19;arm.add(elbow)
    const fore=rbox(.16,.15,.18,.06,mats.shell);fore.position.set(0,-.25,.02);arm.add(fore)
    const hand=roval(.10,.105,.095,mats.robot);hand.position.set(0,-.28,.08);hand.name='robot-hand';arm.add(hand)
    arm.rotation.z=side*.23
  }
  if(kind==='box'){
    const box=new THREE.Group();box.name='robot-held-box'
    // Hands remain just behind the prop's rear plane at all gait phases.
    box.position.set(0,.69,.64)
    const glass=rbox(.55,.55,.43,.025,mats.glass);box.add(glass)
    const lines=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.55,.55,.43)),new THREE.LineBasicMaterial({color:0xffe3a8,transparent:true,opacity:.85}));box.add(lines)
    for(let i=0;i<3;i++){const b=rbox(.085,.12+(.12*i),.04,.005,mats.glow);b.position.set(-.15+i*.15,-.20+( .12+.12*i)/2,.23);box.add(b)}
    group.add(box)
  }
  if(kind==='folder'){
    const folder=rbox(.71,.49,.06,.025,mats.folder);folder.position.set(.035,.68,.49);folder.rotation.z=-.12;folder.name='robot-held-folder'
    const tab=rbox(.25,.08,.06,.01,mats.folder);tab.position.set(-.16,.26,0);folder.add(tab)
    const page=rbox(.60,.46,.035,.015,mats.robot);page.position.set(.01,.045,-.035);folder.add(page)
    group.add(folder)
  }
  if(isComputer){
    // A little porcelain-scale seated workstation, not a texture or sprite.
    // Bent seated legs remain below the tabletop; a raised keyboard sits
    // in front of the hands, and the screen hinge is beyond the keyboard.
    for(const leg of legs)leg.rotation.x=-.65
    const desk=new THREE.Group();desk.name='robot-work-desk';desk.position.set(0,.36,.64)
    const table=roval(.84,.085,.34,mats.gold);table.position.y=.08;table.name='robot-tabletop';desk.add(table)
    const base=rbox(.78,.049,.42,.024,mats.laptop);base.position.set(0,.20,0);base.name='robot-keyboard';desk.add(base)
    const laptop=rbox(.76,.48,.035,.025,mats.laptop);laptop.position.set(0,.395,.16);laptop.rotation.x=-.15;laptop.name='robot-laptop-screen';desk.add(laptop)
    const screen=rbox(.67,.39,.015,.018,mats.visor);screen.position.set(0,0,.024);laptop.add(screen)
    for(let i=0;i<3;i++){const bar=rbox(.4-i*.065,.028,.008,.006,mats.glow);bar.position.set(-.055,(i-1)*.075,.013);screen.add(bar)}
    group.add(desk)
  }
  const robot={group,legs,arms,head,work:kind!=='walker'&&kind!=='guide',baseX:x,baseY:y,phase,travel:kind==='walker'?.24:kind==='box'||kind==='folder'?.13:0,floorSlope:kind==='walker'?.26:(kind==='folder'&&x>0&&y>-2)?.10:0,reliefZ}
  group.rotation.y=kind==='guide'?-.065:kind==='walker'?-.38:kind==='box'?-.18:kind==='folder'?-.25:.12
  return robot
}

/** A front-only autonomous survey drone, not another humanoid copy.
 * A ceramic shell surrounds a spinning copper gimbal and separate recessed
 * lens. Its graceful independent patrol keeps the greeting scene alive. */
function makeScoutDrone(stage:THREE.Group,mats:Record<string,THREE.Material>,mobile:boolean,reliefZ:number){
  const group=new THREE.Group();group.name='legacy-front-orbital-scout'
  const shell=oval(.29,.21,.21,mats.robot,mobile?14:24,mobile?10:16);group.add(shell)
  const band=mesh(new THREE.TorusGeometry(.215,.030,8,mobile?20:32),mats.copper,0,0,.12);group.add(band)
  const sensor=oval(.14,.112,.04,mats.visor,mobile?12:20,mobile?8:14);sensor.position.set(0,0,.215);group.add(sensor)
  const glow=oval(.046,.046,.021,mats.glow,mobile?9:16,mobile?6:10);glow.position.set(0,0,.255);group.add(glow)
  const orbit=mesh(new THREE.TorusGeometry(.38,.015,6,mobile?28:44),mats.gold)
  orbit.rotation.set(.43,-.20,.24);orbit.name='scout-rotating-gimbal';group.add(orbit)
  for(const side of [-1,1]){
    const fin=rounded(.16,.065,.09,.02,mats.gold,mobile?1:2);fin.position.set(side*.30,-.04,.02);fin.rotation.z=side*.23;group.add(fin)
  }
  group.position.set(3.65,1.53,reliefZ+.52);stage.add(group)
  function update(time:number,motion:boolean){
    const t=motion?time:0
    group.position.x=3.65+.28*Math.sin(t*.68)
    group.position.y=1.53+.13*Math.sin(t*1.04)
    group.rotation.z=.10*Math.sin(t*.72)
    orbit.rotation.set(.43+.15*Math.sin(t*.8),-.20+.14*Math.cos(t*.6),.24+t*.38)
  }
  update(0,false)
  return {group,update}
}

// Legacy effects retain four distinct particle identities. A seeded stratified
// lane distribution covers the full card rather than trapping them in the right strip.

// Three independently moving rain curtains plus ground rings/splashes. The
// entire overlay is one shader draw, not hundreds of tiny mesh draws.
const rainVertex=`
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`
const rainFragment=`
 varying vec2 vUv;
 uniform float uTime,uSeed,uDensity;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+uSeed)*43758.5453);}
 vec2 drops(vec2 uv,float cells,float speed,float width,float length,float phase){
   // Tilt every curtain in a common wind direction; stagger lanes and phases.
   vec2 q=vec2(uv.x+uv.y*.13,uv.y)*vec2(cells,cells*.58);
   q.y+=uTime*speed; q.x+=phase;
   vec2 cell=floor(q);vec2 pos=fract(q);
   float seed=hash(cell+phase);
   float x=.16+.68*seed;
   float y=.18+.62*hash(cell+13.7+phase);
   width=max(width,fwidth(q.x)*.72);
   float dx=abs(pos.x-x);
   float dy=pos.y-y;
   float along=smoothstep(-length,-length*.62,dy)*(1.0-smoothstep(.015,.10,dy));
   float outer=(1.0-smoothstep(width,width*1.8,dx))*along;
   float core=(1.0-smoothstep(width*.20,width*.62,dx))*along;
   return vec2(outer,core)*(.58+.42*seed);
 }
 void main(){
   vec2 uv=vUv;
   vec2 a=drops(uv,17.,7.,.015,.50,2.3);
   vec2 b=drops(uv,27.,4.4,.019,.56,8.6);
   vec2 c=drops(uv,11.,11.,.013,.64,5.1)*uDensity;
   float body=a.x*.75+b.x*.44+c.x*.81;
   float core=a.y*.47+b.y*.35+c.y*.70;
   // Several independently timed ring impacts along the lower edge: shrinking
   // alpha, expanding ellipse and a short splash crown, not static splotches.
   vec2 s=vec2(uv.x*15.,uv.y);
   float lane=floor(s.x);float phase=fract(uTime*(.7+.6*hash(vec2(lane,9.)))+hash(vec2(lane,3.)));
   float py=.04+.14*hash(vec2(lane,11.));
   vec2 d=vec2((fract(s.x)-.5)*.0667,(uv.y-py)*1.8);
   float r=.002+.027*phase;
   float ring=(1.0-smoothstep(.0015,.003,abs(length(d)-r)))*pow(1.0-phase,1.2);
   float splash=(1.0-smoothstep(.001,.0025,abs(d.x)))*(1.0-smoothstep(.004,.026,d.y))*step(0.,d.y)*pow(1.-phase,5.);
   body+=ring*.40+splash*.45;
   core+=ring*.14+splash*.22;
   vec3 color=mix(vec3(.13,.28,.41),vec3(.87,.96,1.),clamp(core/(body+.035),0.,1.));
   float alpha=clamp(body+core*.15,0.,.78);
   if(alpha<.003)discard;
   gl_FragColor=vec4(color,alpha);
   #include <colorspace_fragment>
 }
`
function buildRain(group:THREE.Group,mode:Mode,mobile:boolean){
 const geometry=new THREE.PlaneGeometry(9.36,5.68)
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,vertexShader:rainVertex,fragmentShader:rainFragment,uniforms:{uTime:{value:0},uSeed:{value:mode==='front'?8.13:9.19},uDensity:{value:mobile?.68:1}},toneMapped:false})
 const sheet=new THREE.Mesh(geometry,material);sheet.name='rain-three-depth-curtains-and-splash';sheet.position.z=2
 group.add(sheet);maskEffectArt(group,mode)
 return {group,update(t:number,motion:boolean){group.visible=motion;if(motion&&Number.isFinite(t))material.uniforms.uTime.value=t}}
}

function buildEffect(stage:THREE.Group,mode:Mode,effect:EffectId){
  const group=new THREE.Group();stage.add(group)
  if(effect==='none')return {group,update:(_t:number,_motion:boolean)=>{}}
  const mobile=window.innerWidth<600
  if(effect==='rain')return buildRain(group,mode,mobile)
  const count=effect==='sakura'?(mobile?20:34):effect==='fire'?(mobile?24:40):(mobile?40:64)
  const palette=effect==='fire'?[0xc97438,0xffd08b]:effect==='sakura'?[0xf4b3b6,0xffd9c0]:[0xcba666,0xffe1ac]
  const mats=palette.map(color=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:.72,depthWrite:false}))
  const geo=effect==='sakura'?new THREE.SphereGeometry(.043,8,5):new THREE.SphereGeometry(.027,8,5)
  const particles=Array.from({length:count},(_,i)=>{
    const obj=new THREE.Mesh(geo,mats[i%2]);group.add(obj)
    if(effect==='sakura')obj.scale.set(1.4,.62,.24)
    return {obj,seed:i*.6180339%1,lane:(i+.5)/count,speed:.35+(i%5)*.12}
  })
  maskEffectArt(group,mode)
  return {group,update(t:number,motion:boolean){
    group.visible=motion;if(!motion)return
    for(const p of particles){
      const phase=(p.seed+t*p.speed*.19)%1
      const drift=Math.sin(t*.9+p.seed*9)
      if(effect==='fire'){
        // Warm rising embers gather over a broad lower field, with visible
        // sparks across the left as well as the foreground.
        p.obj.position.set(clamp(-4.4+8.8*p.lane+.23*drift,-4.6,4.6),-2.58+phase*5.10,1.05+.3*p.seed)
      }else if(effect==='sakura'){
        p.obj.position.set(clamp(-4.44+8.88*p.lane+.14*drift,-4.56,4.56),2.68-phase*5.36,1.05+.28*p.seed)
        p.obj.rotation.set(t*.9+p.seed*6,t*.35+p.seed*6,t*.5)
      }else{
        p.obj.position.set(clamp(-4.45+8.9*p.lane+.14*drift,-4.6,4.6),2.70-phase*5.40,1.05+.26*p.seed)
      }
      if(effect==='fire'||effect==='particles')p.obj.scale.setScalar(.58+.65*Math.sin(phase*Math.PI))
    }
  }}
}
export function createPaperScene(canvas:HTMLCanvasElement, mode:Mode, assets:AssetSelection={legacyEffect:'none'}) {
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08
  renderer.setClearColor(0,0)
  const scene=new THREE.Scene()
  const camera=new THREE.OrthographicCamera(-5,5,3.125,-3.125,.1,40);camera.position.set(0,.08,14);camera.lookAt(0,0,0)
  const substrate=new THREE.Group(),stage=new THREE.Group();scene.add(substrate,stage)
  const mobile=window.matchMedia('(pointer: coarse), (max-width:600px), (max-height:550px) and (orientation:landscape)').matches
  const ctx={mode,width:ART_WIDTH,height:ART_HEIGHT,mobile,seed:mode==='front'?813:919}
  let surface:ReturnType<typeof createSurface>,customTheme:ReturnType<typeof createArt>,customEffect:ReturnType<typeof createArt>
  try{surface=createSurface(assets.material,ctx)}catch(e){console.warn('Material factory failed; using paper',e)}
  try{customTheme=createArt(assets.theme,ctx,'theme')}catch(e){console.warn('Theme factory failed; using robots',e)}
  try{customEffect=createArt(assets.effect,ctx,'effect')}catch(e){console.warn('Effect factory failed; using none',e)}
  let environmentTarget:THREE.WebGLRenderTarget|undefined
  if(surface){
    // Metal/glass need a studio reflection environment, not just direct lights.
    const generator=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment()
    environmentTarget=generator.fromScene(room,.04);scene.environment=environmentTarget.texture
    room.dispose();generator.dispose()
  }
  // The cotton studio uses a broad oblique single key, deliberately subdued
  // ambient and fill. This reveals low relief rather than flooding it flat.
  // Custom materials retain their original studio lighting/palette.
  if(surface)renderer.toneMappingExposure=1.23
  const light=new THREE.DirectionalLight(0xffebd0,surface?3.05:2.65)
  if(surface)light.position.set(-5,7,9);else light.position.set(-5.6,7.8,5.1)
  light.castShadow=true
  light.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);light.shadow.camera.left=-8;light.shadow.camera.right=8;light.shadow.camera.top=7;light.shadow.camera.bottom=-7
  light.shadow.camera.near=.5;light.shadow.camera.far=25;light.shadow.normalBias=surface?.025:.008;light.shadow.bias=-.00015;light.shadow.radius=mobile?2:3
  scene.add(light,new THREE.HemisphereLight(0xfff5e4,0x8d735b,surface?2.0:.72))
  const fill=new THREE.DirectionalLight(0xffe1c2,surface?1.1:.48);fill.position.set(7,-3,5);scene.add(fill)
  const {tex,bump}=paperTexture()
  const paper=(hex:number)=>new THREE.MeshStandardMaterial({color:hex,map:tex,bumpMap:bump,bumpScale:.076,roughness:.99,metalness:0})
  const mats={
    base:paper(0xf9eddd), layer:paper(0xfff2e3), dune:paper(0xe5cdb0), clay:paper(0xac6544),
    stockEdge:paper(0xc2a284), cutEdge:paper(0xc6a785), darkCutEdge:paper(0x945138), foilCutEdge:paper(0xa97b43),
    gold:new THREE.MeshStandardMaterial({color:0xd0a166,map:tex,bumpMap:bump,bumpScale:.037,roughness:.57,metalness:.40}),
    copper:new THREE.MeshStandardMaterial({color:color.copper,roughness:.65,metalness:.16}),
    robot:new THREE.MeshPhysicalMaterial({color:0xf8e7cf,roughness:.41,metalness:.12,clearcoat:.30,clearcoatRoughness:.32,bumpMap:bump,bumpScale:.008}),
    shell:new THREE.MeshStandardMaterial({color:0xe4cbb0,metalness:.29,roughness:.37}),
    graphite:new THREE.MeshStandardMaterial({color:0x4d392a,metalness:.65,roughness:.40}),
    visor:new THREE.MeshPhysicalMaterial({color:color.ink,roughness:.26,clearcoat:.34,clearcoatRoughness:.25}),
    glow:new THREE.MeshStandardMaterial({color:0xffe0a2,emissive:0xfdd19f,emissiveIntensity:.9,roughness:.5}),
    glass:new THREE.MeshPhysicalMaterial({color:0xffd891,roughness:.18,metalness:0,transparent:true,opacity:.28,clearcoat:1}),
    folder:paper(0xc3a16e),laptop:new THREE.MeshStandardMaterial({color:0xc6ad90,roughness:.5,metalness:.35})
  }
  mats.layer.userData.cutEdge=mats.cutEdge
  mats.dune.userData.cutEdge=mats.cutEdge
  mats.clay.userData.cutEdge=mats.darkCutEdge
  mats.gold.userData.cutEdge=mats.foilCutEdge
  substrate.add(rounded(9.99,6.24,.24,.14,surface?.surface??mats.base))
  // Stacked cardstock laminations, the edges protrude by a fraction of a millimetre.
  substrate.add(rounded(9.985,6.23,.022,.13,surface?.edge??surface?.surface??mats.dune))
  // The inherited lamination was buried at z=0. Move it to the exposed lower
  // stack, then add two compressed edge plies with alternating cotton tones.
  substrate.children[substrate.children.length-1].position.z=-.11
  if(!surface){
    for(const [z,edgeMaterial] of [[-.125,mats.stockEdge],[-.085,mats.dune]] as const){
      const ply=rounded(9.985,6.235,.018,.13,edgeMaterial,mobile?1:2)
      ply.position.z=z;substrate.add(ply)
    }
  }
  const rim=rounded(9.96,6.21,.08,.14,surface?.surface??mats.base);rim.position.z=.105;substrate.add(rim)
  const robots: Robot[]=[]
  let scout:ReturnType<typeof makeScoutDrone>|undefined
  if(customTheme){stage.add(customTheme.group)}else if(mode==='front'){
    stage.add(cutout(path(s=>{s.moveTo(2.36,.1);s.bezierCurveTo(2.45,2.02,3.65,2.48,4.94,2.43);s.lineTo(4.94,-.3);s.lineTo(2.36,-.3)}),mats.gold,.13,.10))
    stage.add(cutout(path(s=>{s.moveTo(-2.45,-3.05);s.bezierCurveTo(-.5,-2.65,.5,-2.72,1.75,-1.16);s.bezierCurveTo(2.44,-.35,3.12,1.25,4.95,1.08);s.lineTo(4.95,-3.05)}),mats.layer,.19,.135))
    stage.add(cutout(path(s=>{s.moveTo(.35,-3.05);s.bezierCurveTo(1.5,-2.61,2.45,-2.19,2.96,-1.15);s.bezierCurveTo(3.62,.13,4.49,.49,4.96,.51);s.lineTo(4.96,-3.05)}),mats.dune,.315,.12))
    stage.add(cutout(path(s=>{s.moveTo(1.25,-3.05);s.bezierCurveTo(2.55,-2.67,3.83,-1.51,4.96,-1.4);s.lineTo(4.96,-3.05)}),mats.clay,.42,.13))
    stage.add(cutout(path(s=>{s.moveTo(-4.96,-3.055);s.bezierCurveTo(-2.7,-3.03,-1.2,-2.99,.68,-2.37);s.bezierCurveTo(2.22,-1.85,3.9,-1.98,4.96,-1.91);s.lineTo(4.96,-2.20);s.bezierCurveTo(2.24,-2.09,1.95,-3.04,1.15,-3.06)}),mats.layer,.50,.115))
    const reliefZ=new THREE.Box3().setFromObject(stage,true).max.z
    // One confident, larger guide greets the viewer from the right. The
    // companion survey orb has its own animation, not a duplicate worker.
    robots.push(makeRobot(stage,mats,3.16,-2.16,1.71,.2,'guide',mobile,reliefZ))
    scout=makeScoutDrone(stage,mats,mobile,reliefZ)
  } else {
    stage.add(cutout(path(s=>{s.moveTo(.78,-.38);s.lineTo(.78,1.0);s.bezierCurveTo(.78,2.0,1.56,2.6,2.32,2.55);s.bezierCurveTo(3.10,2.49,3.75,1.4,3.75,.49);s.lineTo(3.75,-.38)}),mats.gold,.14,.10))
    for(let i=0;i<3;i++){const b=rounded(.35,.53+(.53*i),.075,.025,mats.layer);b.position.set(1.37+i*.59,-.03+(.53+.53*i)/2,.25);stage.add(b)}
    stage.add(cutout(path(s=>{s.moveTo(-4.96,-1.07);s.bezierCurveTo(-3.55,-.78,-2.36,-1.07,-1.49,-.17);s.bezierCurveTo(-.57,.78,.14,.65,1.12,.12);s.bezierCurveTo(2.4,.94,3.71,1.33,4.96,.40);s.lineTo(4.96,-3.055);s.lineTo(-4.96,-3.055)}),mats.layer,.24,.16))
    stage.add(cutout(path(s=>{s.moveTo(-4.96,-2.19);s.bezierCurveTo(-3.67,-2.27,-2.76,-2.69,-1.96,-3.06);s.lineTo(-4.96,-3.06)}),mats.clay,.37,.13))
    stage.add(cutout(path(s=>{s.moveTo(1.85,-3.05);s.bezierCurveTo(3.0,-2.72,4.22,-2.22,4.96,-2.21);s.lineTo(4.96,-3.055)}),mats.clay,.37,.13))
    const platformRim=oval(4.05,.47,.075,mats.stockEdge,mobile?18:32,mobile?10:20)
    platformRim.position.set(.25,-2.15,.32);stage.add(platformRim)
    const platform=oval(4.05,.47,.055,mats.dune);platform.position.set(.25,-2.12,.38);stage.add(platform)
    const top=oval(4.02,.29,.07,mats.layer);top.position.set(.25,-2.01,.445);stage.add(top)
    const chair=oval(.51,.15,.08,mats.clay);chair.position.set(.2,-1.7,.54);stage.add(chair)
    // QR is a live HTML overlay, placed above the left-side working vignette.
    const reliefZ=new THREE.Box3().setFromObject(stage,true).max.z
    robots.push(makeRobot(stage,mats,-2.48,-2.02,1.23,.7,'box',mobile,reliefZ),makeRobot(stage,mats,.26,-2.10,1.06,2.2,'computer',mobile,reliefZ),makeRobot(stage,mats,3.32,-2.03,1.22,3.6,'folder',mobile,reliefZ))
  }
  if(customEffect)stage.add(customEffect.group)
  const decoration=buildEffect(stage,mode,customEffect?'none':assets.legacyEffect as EffectId)
  let frame=0,active=true,motion=true,disposed=false
  const clock=new THREE.Clock()
  function resize(){
    const ratio=clamp(window.devicePixelRatio||1,1,1.8), w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
    // The 90:54 physical card is slightly wider than the authored artwork
    // world; widen the orthographic frustum and substrate, not the characters.
    // Every decorative module preserves its scale and original safe bounds.
    const height=Math.max(ART_HEIGHT,ART_WIDTH*h/w),width=height*w/h
    camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix()
    substrate.scale.x=width/ART_WIDTH;substrate.scale.y=height/ART_HEIGHT;stage.position.y=-(height-ART_HEIGHT)/2
    // Effects occupy the entire print surface, independently of the vignette.
    for(const overlay of [customEffect?.group,decoration.group])if(overlay){overlay.position.y=-stage.position.y;overlay.scale.set(width/ART_WIDTH,height/ART_HEIGHT,1)}
    renderer.render(scene,camera)
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
  let lastFrame=0
  const update=(time:number)=>{
    const delta=Math.max(0,Math.min(.1,time-lastFrame));lastFrame=time
    const frame={time,delta,motion}
    customTheme?.update(frame);customEffect?.update(frame)
    decoration.update(time,motion)
    scout?.update(time,motion)
    for(const r of robots){
      const t=time*2.2+r.phase
      const walk=motion?Math.sin(t):0
      const swing=motion?Math.sin(t+Math.PI):0
      const guide=r.group.name==='legacy-robot-guide',sitting=r.group.name==='legacy-robot-computer'
      r.group.position.x=r.baseX+(motion?r.travel*Math.sin(time*.70+r.phase):0)
      r.head.rotation.z=motion?.034*Math.sin(t*.53):0
      r.head.rotation.y=motion?.08*Math.sin(t*.63):0
      for(let j=0;j<2;j++){
        r.legs[j].rotation.x=guide?0:sitting?-.65:(j===0?walk:swing)*.50
        if(guide){
          // Stationary balanced feet; right arm salutes outside the shell,
          // left arm settles naturally. No swinging courier geometry.
          const wave=motion?Math.sin(time*2.0+r.phase):0
          r.arms[j].rotation.z=j===1?1.45+.20*wave:-.27
          r.arms[j].rotation.x=j===1?-.20+.09*wave:-.13
        }else r.arms[j].rotation.x=sitting?(-.97+.035*(j===0?walk:swing)):r.work?-1.20+.075*(j===0?walk:swing):(j===0?swing:walk)*.5
      }
      // Conservative real shoe/sole extents, transformed by the exact
      // current leg rotation. Anchor the lowest foot to the projected
      // walking surface; the other lifts naturally instead of sinking.
      let lowest=Infinity
      for(const leg of r.legs){
        const angle=leg.rotation.x,c=Math.cos(angle),s=Math.sin(angle)
        const halfHeight=(centerY:number,halfY:number,halfZ:number)=>
          leg.position.y+centerY*c-.07*s-halfY*Math.abs(c)-halfZ*Math.abs(s)
        lowest=Math.min(lowest,halfHeight(-.40,.055,.155),halfHeight(-.455,.016,.15))
      }
      const floor=r.baseY+(r.group.position.x-r.baseX)*r.floorSlope
      r.group.position.y=floor-lowest*r.group.scale.y+.006
    }
  }
  function tick(){
    if(disposed)return
    if(active){update(clock.getElapsedTime());renderer.render(scene,camera)}
    frame=requestAnimationFrame(tick)
  }
  tick()
  return {
    palette:surface?{ink:surface.ink,accent:surface.accent,background:surface.background}:undefined,
    renderedMaterial:!!surface,renderedTheme:!!customTheme,renderedEffect:!!customEffect,
    capture(){renderer.render(scene,camera);const snap=document.createElement('canvas');snap.width=canvas.width;snap.height=canvas.height;snap.getContext('2d')!.drawImage(canvas,0,0);return snap},
    setActive(v:boolean){active=v;if(v){update(clock.getElapsedTime());renderer.render(scene,camera)}},
    setMotion(v:boolean){motion=v;if(active){update(clock.getElapsedTime());renderer.render(scene,camera)}},
    dispose(){
      disposed=true;cancelAnimationFrame(frame);observer.disconnect()
      customTheme?.dispose?.();customEffect?.dispose?.();surface?.dispose?.()
      disposeArt(scene,Object.values(mats));environmentTarget?.dispose();renderer.dispose()
    }
  }
}
export type PaperScene=ReturnType<typeof createPaperScene>
