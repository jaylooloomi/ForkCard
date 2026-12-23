import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'

const TAU = Math.PI * 2
const fract = (x: number) => x - Math.floor(x)
const clamp = (x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x))

// Subtle original grain for the deep navy desktop. It is data, not downloaded art.
function grain(seed:number,size:number) {
  const rgba=new Uint8Array(size*size*4)
  let s=(seed>>>0)^0x314159
  const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const f=1.8*Math.sin(x*.36+.4*Math.sin(y*.14))+1.7*Math.cos(y*.23)+3*(rnd()-.5)
    const i=(y*size+x)*4
    rgba[i]=clamp(Math.round(103+f),0,255)
    rgba[i+1]=clamp(Math.round(113+f),0,255)
    rgba[i+2]=clamp(Math.round(125+f),0,255)
    rgba[i+3]=255
  }
  const t=new THREE.DataTexture(rgba,size,size)
  t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter
  t.magFilter=THREE.LinearFilter;t.needsUpdate=true;t.name='finance-seeded-slate-desktop'
  return t
}

const asset={
  kind:'theme',id:'finance',title:'Finance',
  create(ctx){
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:finance'
    const b=ctx.bounds, w=b.maxX-b.minX,h=b.maxY-b.minY
    if(!Number.isFinite(w+h)||!(w>0&&h>0)){group.visible=false;return {group,update(){}}}
    const rig=new THREE.Group();group.add(rig)
    const mobile=ctx.mobile, segments=mobile?16:24
    const mat=(name:string,color:number,metalness=0,roughness=.45, emissive?:number)=>{
      const m=new THREE.MeshStandardMaterial({color,metalness,roughness,emissive:emissive??0,emissiveIntensity:emissive?.35:0});m.name=name;return m
    }
    const desk=new THREE.MeshStandardMaterial({color:0xf4f8ff,map:grain(ctx.seed,mobile?64:128),metalness:.20,roughness:.55})
    const dark=mat('anodized chassis',0x253642,.62,.33)
    const navy=mat('screen graphite',0x132731,.12,.39)
    const silver=mat('satin champagne alloy',0xd4c5a8,.68,.27)
    const gold=mat('warm brushed brass',0xb99a55,.78,.31)
    const glass=mat('mint instrument glass',0x276a70,.24,.25,0x102d2f)
    const mint=mat('mint chart ceramic',0x60c3b7,.32,.34,0x224a48)
    const paper=mat('warm ivory notes',0xf2e5c9,.03,.82)
    const orange=mat('terracotta accent',0xc87e57,.22,.42)
    const slate=mat('blue grey chart',0x52798e,.33,.42)
    const keysMat=mat('calculator keys',0x80969d,.25,.38)
    const ink=mat('dashboard mint ink',0xa8e5db,.24,.44,0x38675d)
    const mesh=(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,name?:string)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;if(name)o.name=name;p.add(o);return o
    }
    const box=(p:THREE.Object3D,a:number,d:number,c:number,r:number,m:THREE.Material,x=0,y=0,z=0,name?:string)=>
      mesh(p,new RoundedBoxGeometry(a,d,c,mobile?1:2,r),m,x,y,z,name)
    const line=(p:THREE.Object3D,v:number[],color:number,opacity:number,name:string)=>{
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3))
      const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity}));o.name=name;p.add(o);return o
    }
    const inst=(p:THREE.Object3D,geo:THREE.BufferGeometry,m:THREE.Material,transforms:THREE.Object3D[],name:string)=>{
      const ob=new THREE.InstancedMesh(geo,m,transforms.length);ob.name=name;ob.castShadow=true;ob.receiveShadow=true
      transforms.forEach((v,i)=>{v.updateMatrix();ob.setMatrixAt(i,v.matrix)});ob.instanceMatrix.needsUpdate=true;ob.computeBoundingBox();p.add(ob);return ob
    }
    const pose=(x:number,y:number,z:number,rx=0,ry=0,rz=0,sz=1)=>{
      const o=new THREE.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.setScalar(sz);return o
    }
    // Desk plaque with polished thin trim; all pieces have real depth and beveled silhouettes.
    box(rig,4.91,2.48,.16,.09,dark,0,0,-.24,'analyst-workstation-plinth')
    box(rig,4.76,2.34,.065,.06,desk,0,0,-.115,'slate-grain-worktop')
    box(rig,4.60,.07,.075,.025,silver,0,-1.13,-.045,'champagne desk trim')
    // Financial dashboard monitor: aluminum bezel, dark glass and generic geometric abstract UI.
    const dashboard=new THREE.Group();dashboard.name='analysis-terminal';dashboard.position.set(-1.06,.24,.02);rig.add(dashboard)
    box(dashboard,2.41,1.65,.18,.06,dark,0,0,0)
    box(dashboard,2.32,1.56,.045,.045,silver,0,0,.112)
    box(dashboard,2.22,1.46,.045,.025,navy,0,0,.145)
    box(dashboard,.32,.045,.026,.011,mint,-.82,.61,.178,'analysis status')
    box(dashboard,.66,.025,.024,.009,slate,.66,.61,.177)
    // Real allocation arcs, using deliberately unlabeled categories, not investment predictions.
    const donut=new THREE.Group();donut.name='allocation-donut';donut.position.set(-.61,.05,.18);dashboard.add(donut)
    const parts=[{start:.06,arc:2.5,material:mint},{start:2.63,arc:1.9,material:gold},{start:4.6,arc:1.57,material:orange}]
    for(const p of parts)mesh(donut,new THREE.RingGeometry(.245,.39,segments*2,1,p.start,p.arc),p.material)
    mesh(donut,new THREE.CircleGeometry(.17,segments),glass)
    const pin=mesh(donut,new THREE.CircleGeometry(.047,segments),silver,.315,0,.012,'allocation review marker')
    // Chart grid and abstract analysis series; no axes, percentage, ticker or return claims.
    const grid:number[]=[]
    for(let i=0;i<4;i++){const y=-.34+i*.20;grid.push(.035,y,.180,1.02,y,.180)}
    for(let i=0;i<6;i++){const x=.06+i*.18;grid.push(x,-.36,.180,x,.38,.180)}
    line(dashboard,grid,0x7f9ba0,.25,'screen analytic grid')
    const path=[[-.02,-.22],[.13,-.10],[.30,-.15],[.48,.09],[.64,-.03],[.82,.16],[1,.09]]
    const trend:number[]=[]
    for(let i=1;i<path.length;i++)trend.push(path[i-1][0],path[i-1][1],.188,path[i][0],path[i][1],.188)
    line(dashboard,trend,0x7adbc8,.98,'abstract budget signal')
    const notes:THREE.Object3D[]=[]
    for(let i=0;i<3;i++){notes.push(pose(-.88+i*.105,-.54,.185));notes.push(pose(.02+i*.105,-.54,.185))}
    inst(dashboard,new THREE.BoxGeometry(.062,.035,.016),ink,notes,'numeric-free legend tiles')
    box(rig,.49,.075,.39,.032,dark,-1.08,-.65,.062,'terminal plinth')
    box(rig,.17,.30,.16,.023,silver,-1.08,-.57,.03,'terminal stand')
    // Physical scenario comparison sculpture (glass-backed board, five separately adjustable blocks).
    const sculpture=new THREE.Group();sculpture.name='planning-bar-sculpture';sculpture.position.set(1.12,.39,.01);rig.add(sculpture)
    box(sculpture,1.88,1.23,.14,.07,dark,0,0,0)
    box(sculpture,1.76,1.15,.04,.038,glass,0,0,.082)
    const axis:number[]=[]
    for(let k=0;k<4;k++){const y=-.40+k*.25;axis.push(-.76,y,.108,.76,y,.108)}
    line(sculpture,axis,0xb4d4d0,.48,'planning background graduation')
    const heights=[.32,.57,.44,.75,.62], bars:THREE.Mesh[]=[]
    for(let i=0;i<heights.length;i++){
      const o=box(sculpture,.245,1,.115,.035,[silver,mint,gold,slate,orange][i],-.66+i*.33,-.42,.19,'planning scenario '+(i+1))
      bars.push(o)
    }
    box(sculpture,1.64,.065,.20,.025,silver,0,-.47,.162,'planning chart base')
    // Coin stacks represent anonymous savings. Turn each cylinder's axis into the table's vertical.
    const coins=new THREE.Group();coins.name='savings-coin-stacks';coins.position.set(-.69,-.80,.105);coins.rotation.set(.24,-.12,0);rig.add(coins)
    const layers:THREE.Object3D[]=[], ridges:THREE.Object3D[]=[]
    const stackCounts=[3,6,4]
    stackCounts.forEach((n,i)=>{
      const x=-.42+i*.43
      for(let j=0;j<n;j++){layers.push(pose(x,-.19+j*.043,.065));ridges.push(pose(x,-.169+j*.043,.065,Math.PI/2))}
    })
    inst(coins,new THREE.CylinderGeometry(.167,.167,.036,segments),gold,layers,'anonymous minted coins')
    inst(coins,new THREE.TorusGeometry(.141,.008,6,segments),silver,ridges,'engraved coin rims')
    // Mini handheld calculator and cream paper insert, contrasting cool hardware with warm office materials.
    const calc=new THREE.Group();calc.name='handheld-calculator';calc.position.set(1.35,-.63,.10);calc.rotation.z=-.09;rig.add(calc)
    box(calc,.83,.88,.11,.07,dark)
    box(calc,.73,.76,.035,.034,silver,0,0,.067)
    box(calc,.62,.17,.035,.02,navy,0,.243,.091)
    const display:THREE.Object3D[]=[]
    for(let i=0;i<5;i++){display.push(pose(-.235+i*.116,.241,.113));display.push(pose(-.235+i*.116,.266,.113))}
    inst(calc,new THREE.BoxGeometry(.063,.017,.01),ink,display,'abstract calculator display')
    const keys:THREE.Object3D[]=[]
    for(let y=0;y<3;y++)for(let x=0;x<3;x++)if(x!==2||y!==2)keys.push(pose(-.21+x*.21,.04-y*.173,.107))
    inst(calc,new RoundedBoxGeometry(.147,.12,.035,1,.018),keysMat,keys,'tactile calculator keys')
    const confirm=box(calc,.147,.12,.037,.018,orange,.21,-.306,.109,'calculator reconcile key')
    box(rig,.75,.45,.024,.025,paper,.35,-.89,.02,'anonymous planning note')
    line(rig,[-.02,-.77,.036,.66,-.77,.036,-.02,-.85,.036,.48,-.85,.036,-.02,-.93,.036,.52,-.93,.036],0x8a7c62,.70,'planning note rules')

    const phase=fract((ctx.seed>>>0)*.61803398875)*TAU
    function update({time,motion}:{time:number,motion:boolean}){
      const t=motion&&Number.isFinite(time)?time:0
      for(let i=0;i<bars.length;i++){
        const hh=clamp(heights[i]+.085*Math.sin(t*.76+i*.8+phase),.22,.81)
        bars[i].scale.y=hh;bars[i].position.y=-.42+hh*.5
      }
      const a=phase+t*.38
      pin.position.set(.315*Math.cos(a),.315*Math.sin(a),.012)
      confirm.position.z=.109-.013*(.5+.5*Math.cos(t*1.15+phase))**4
    }
    const scale=.93*Math.min(w/5.02,h/2.63)
    group.position.set((b.minX+b.maxX)*.5,(b.minY+b.maxY)*.5,.51)
    group.scale.set(scale,scale,Math.min(scale,.48))
    update({time:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset

export default asset

