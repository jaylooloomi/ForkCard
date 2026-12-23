import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

const TAU = 2 * Math.PI
const fract = (x:number) => x-Math.floor(x)

// Original architectural drawing: a plan with walls, courtyard, service core,
// elevation dimensions, stair treads, glazing and drafting grid. Physically
// printed on a matte blueprint sheet, not imported images or customer plans.
function planTexture(seed:number,size:number) {
  const data = new Uint8Array(size*size*4)
  const segs: Array<[number,number,number,number,number]> = []
  const line=(x:number,y:number,X:number,Y:number,w=.003)=>segs.push([x,y,X,Y,w])
  const rect=(x:number,y:number,X:number,Y:number,w=.005)=>{
    line(x,y,X,y,w);line(X,y,X,Y,w);line(X,Y,x,Y,w);line(x,Y,x,y,w)
  }
  const rand=(n:number)=>fract(Math.sin(n*19.279+seed*.084+3)*43758.5453)
  rect(.12,.20,.87,.79,.006); rect(.135,.216,.855,.775,.0025)
  rect(.38,.36,.62,.63,.005)
  line(.12,.47,.38,.47,.005);line(.62,.47,.87,.47,.005)
  line(.38,.20,.38,.36,.005);line(.62,.63,.62,.79,.005)
  rect(.16,.24,.30,.40,.003);rect(.69,.52,.82,.73,.003)
  for(let i=0;i<7;i++)line(.16,.25+i*.02,.30,.25+i*.02,.0018)
  for(let i=0;i<5;i++)line(.70+i*.026,.52,.70+i*.026,.73,.0017)
  line(.12,.13,.87,.13,.002);line(.12,.11,.12,.17,.002);line(.87,.11,.87,.17,.002)
  line(.94,.20,.94,.79,.002);line(.91,.20,.96,.20,.002);line(.91,.79,.96,.79,.002)
  for(let i=0;i<8;i++)rect(.15+i*.093,.826,.197+i*.093,.841,.0018)
  const distance=(x:number,y:number,s:typeof segs[number])=>{
    const [a,b,c,d]=s, dx=c-a,dy=d-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
    return Math.hypot(x-a-dx*t,y-b-dy*t)
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size,v=(y+.5)/size
    const g1=Math.min(fract(u*20),1-fract(u*20)),g2=Math.min(fract(v*20),1-fract(v*20))
    const grid=Math.min(g1,g2)<.022?13:0
    let a=0
    for(const s of segs)a=Math.max(a,Math.max(0,Math.min(1,(s[4]+1.2/size-distance(u,v,s))*size/1.2)))
    const grain=(rand(y*size+x)-.5)*7, i=(x+y*size)*4
    data[i]=Math.round(35+grid+grain+166*a);data[i+1]=Math.round(75+grid+grain+144*a)
    data[i+2]=Math.round(98+grid+grain+128*a);data[i+3]=255
  }
  const tex=new THREE.DataTexture(data,size,size,THREE.RGBAFormat)
  tex.colorSpace=THREE.SRGBColorSpace;tex.generateMipmaps=true;tex.minFilter=THREE.LinearMipmapLinearFilter
  tex.magFilter=THREE.LinearFilter;tex.anisotropy=2;tex.needsUpdate=true
  tex.name='original floor-plan blueprint, grid and dimension lines'
  return tex
}

const architecture={
  kind:'theme',id:'architecture',title:'Architecture',
  create(ctx){
 if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:architecture'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h))) return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const mobile=ctx.mobile, detail=mobile?1:2
    const material=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const walnut=material(0x684a36,.66),edge=material(0x927552,.45)
    const concrete=material(0xe6d8bd,.86),plaster=material(0xf0e4d0,.69)
    const oak=material(0xbc8d5e,.63),graphite=material(0x293b3d,.61,.15)
    const brass=material(0xbd9d60,.32,.7),teal=material(0x456970,.55,.05)
    const glass=new THREE.MeshPhysicalMaterial({color:0x86a8ac,metalness:.12,roughness:.20,clearcoat:.85,clearcoatRoughness:.13})
    const trace=material(0xe2d1a6,.92)
    const paper=new THREE.MeshStandardMaterial({color:0xffffff,map:planTexture(ctx.seed,mobile?256:512),roughness:.96})
    const add=(parent:THREE.Object3D,geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0)=>{
      const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
    }
    const box=(p:THREE.Object3D,W:number,H:number,D:number,r:number,m:THREE.Material,x=0,y=0,z=0)=>
      add(p,new RoundedBoxGeometry(W,H,D,detail,r),m,x,y,z)
    type Pose={x:number;y:number;z:number;sx?:number;sy?:number;sz?:number;rz?:number}
    const inst=(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,poses:Pose[],name:string)=>{
      const b=new THREE.InstancedMesh(g,m,poses.length),o=new THREE.Object3D()
      b.name=name;b.castShadow=true;b.receiveShadow=true
      for(let i=0;i<poses.length;i++){const s=poses[i];o.position.set(s.x,s.y,s.z)
        o.scale.set(s.sx??1,s.sy??1,s.sz??1);o.rotation.set(0,0,s.rz??0);o.updateMatrix();b.setMatrixAt(i,o.matrix)}
      b.instanceMatrix.needsUpdate=true;b.computeBoundingBox();p.add(b);return b
    }
    // Bench and architectural presentation plinth with separate material layers.
    box(rig,4.98,.15,1.48,.045,walnut,0,.075,-.08)
    box(rig,4.87,.065,1.39,.022,edge,0,.18,-.08)
    box(rig,2.46,.14,1.04,.038,concrete,-1.10,.28,-.08)
    const model=new THREE.Group();model.position.set(-1.1,.35,-.08);model.rotation.y=-.16;rig.add(model)
    // Structural concrete ground, asymmetric two-storey glazed pavilion, timber
    // courtyard colonnade and little stair tower. Genuine 3D apertures and beams.
    box(model,2.17,.07,.90,.016,plaster,0,.025,0)
    const cols:Pose[]=[],frames:Pose[]=[],glazing:Pose[]=[],decks:Pose[]=[]
    for(let floor=0;floor<2;floor++){
      const cy=.385+floor*.65
      for(let i=0;i<4;i++){
        const x=-.83+i*.42
        cols.push({x,y:cy-.018,z:.39},{x,y:cy-.018,z:-.38})
        if(i<3){
          const X=x+.21
          glazing.push({x:X,y:cy,z:.31})
          frames.push({x:X,y:cy+.249,z:.333,sx:.34,sy:.035,sz:.04})
          frames.push({x:X,y:cy-.249,z:.333,sx:.34,sy:.035,sz:.04})
        }
      }
      decks.push({x:-.17,y:.67+floor*.65,z:0})
    }
    inst(model,new THREE.BoxGeometry(.068,.59,.076),oak,cols,'exposed-timber-columns')
    inst(model,new THREE.BoxGeometry(1,1,1),graphite,frames,'physical-window-frames')
    inst(model,new THREE.BoxGeometry(.312,.46,.027),glass,glazing,'glazing-panels')
    inst(model,new THREE.BoxGeometry(1.42,.075,.85),plaster,decks,'cantilever-floor-decks')
    box(model,.075,1.30,.76,.01,concrete,-.88,.69,-.01)
    // Right side stair volume, physical rail and individual stair treads.
    box(model,.43,1.34,.75,.014,concrete,.76,.70,-.02)
    box(model,.45,.057,.78,.013,oak,.76,1.405,-.02)
    const stairs:Pose[]=[]
    for(let i=0;i<7;i++) stairs.push({x:.77,y:.18+i*.095,z:.39-i*.055,sy:.12+i*.19})
    inst(model,new THREE.BoxGeometry(.335,.105,.135),plaster,stairs,'model-stair-treads')
    // Narrow vertical slats, visually contrasting pale modern facade.
    const slats:Pose[]=[]
    for(let i=0;i<7;i++)slats.push({x:.58+i*.058,y:1.02,z:.373})
    inst(model,new THREE.BoxGeometry(.025,.64,.026),oak,slats,'vertical-facade-louvres')
    // Removable roof and brass datum pins, with animated sectional study.
    const roof=new THREE.Group();roof.name='sectional-roof';roof.position.set(-.18,1.40,0);model.add(roof)
    box(roof,1.51,.08,.90,.013,plaster)
    box(roof,.068,.12,.83,.012,concrete,-.69,.095,0)
    box(roof,1.36,.10,.058,.01,plaster,0,.095,-.40)
    box(roof,.49,.036,.34,.009,teal,.3,.064,-.05)
    const pins:Pose[]=[]
    for(const x of [-.70,.67])for(const z of [-.35,.35])pins.push({x,y:1.35,z})
    inst(model,new THREE.CylinderGeometry(.019,.019,.19,mobile?8:12),brass,pins,'alignment-pins')
    // Drafting board stands at a shallow angle to the card for a readable plan.
    const board=new THREE.Group();board.position.set(1.40,.94,.12);board.rotation.x=-.16;board.rotation.z=-.07;rig.add(board)
    box(board,1.71,1.26,.09,.038,walnut)
    box(board,1.58,1.13,.018,.008,plaster,0,0,.054)
    add(board,new THREE.PlaneGeometry(1.50,1.05),paper,0,0,.069)
    // Drawing clamps, ruler tick marks, and a tapered drafting pencil.
    box(board,.19,.085,.055,.012,brass,-.59,.52,.075)
    box(board,.19,.085,.055,.012,brass,.59,.52,.075)
    const ruler=new THREE.Group();ruler.name='drafting-scale';ruler.position.set(.07,-.315,.11);board.add(ruler)
    box(ruler,1.25,.105,.035,.009,oak)
    const ticks:Pose[]=[]
    for(let i=0;i<24;i++)ticks.push({x:-.56+i*.049,y:.033,z:.021,sy:i%5===0?1:.55})
    inst(ruler,new THREE.BoxGeometry(.008,.035,.004),graphite,ticks,'ruler-graduations')
    const pencil=new THREE.Group();pencil.name='drafting-pencil';pencil.position.set(.29,.27,.13);pencil.rotation.z=-.4;board.add(pencil)
    const body=add(pencil,new THREE.CylinderGeometry(.034,.034,.63,6),trace);body.rotation.z=Math.PI/2
    const point=add(pencil,new THREE.ConeGeometry(.034,.105,6),oak,.37);point.rotation.z=-Math.PI/2
    const tip=add(pencil,new THREE.ConeGeometry(.013,.047,6),graphite,.447);tip.rotation.z=-Math.PI/2
    box(rig,.16,.45,.62,.028,graphite,1.35,.40,-.29)
    // Specimen swatches make the scene read as a tactile architecture atelier.
    box(rig,.40,.054,.30,.009,concrete,1.92,.255,.42)
    box(rig,.40,.054,.30,.009,oak,2.00,.313,.44)
    box(rig,.40,.054,.30,.009,teal,2.08,.371,.46)
    const phase=fract((ctx.seed>>>0)*.61803398875)*TAU
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      const pulse=.5-.5*Math.cos(t*.62+phase)
      roof.position.y=1.405+.23*pulse
      roof.rotation.z=.018*Math.sin(t*.62+phase)
      ruler.position.y=-.32+.13*Math.sin(t*.54+phase)
      pencil.position.x=.24+.16*Math.sin(t*.69+phase)
      pencil.rotation.z=-.36+.075*Math.sin(t*.69+phase)
    }
    // Fixed conservative envelope includes all animation poses. Map both axes
    // into the reserved card-area without distortion; keep thickness bounded.
    const scale=.95*Math.min(w/5.25,h/2.53)
    group.scale.set(scale,scale,Math.min(scale,.46))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.10*scale,.53)
    update({time:0,delta:0,motion:false})
    return {group,update}
  },
} satisfies ThemeAsset

export default architecture

