import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original miniature investment-research workstation: abstract data only. */
const investment = {
  kind: 'theme', id: 'investment', title: 'Investment',
  create(ctx) {
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:investment'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const bevel=ctx.mobile?1:2,seg=ctx.mobile?14:28
    const mat=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const wood=mat(0x6c4834,.78),woodEdge=mat(0x3e2a23,.86),cream=mat(0xe7dfcb,.87),paper=mat(0xf9f2e1,.94)
    const charcoal=mat(0x253036,.66),gunmetal=mat(0x444c50,.34,.76),brass=mat(0xc5a35d,.34,.8),silver=mat(0x9ea8ac,.32,.8)
    const teal=mat(0x538d91,.58,.18),indigo=mat(0x496b88,.62,.18),sand=mat(0xd9ab69,.55,.21),light=mat(0xa9bdb4,.85)
    const screen=new THREE.MeshStandardMaterial({color:0x142b35,roughness:.73,emissive:0x153d48,emissiveIntensity:.45})
    const aqua=new THREE.MeshStandardMaterial({color:0x9bdedb,roughness:.57,emissive:0x3e9696,emissiveIntensity:.35})
    const glass=new THREE.MeshPhysicalMaterial({color:0xcdece6,transparent:true,opacity:.20,roughness:.16,metalness:0,ior:1.5,depthWrite:false,side:THREE.DoubleSide})
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=!m.transparent;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,len:number,m:THREE.Material)=>
      mesh(p,new THREE.CylinderGeometry(r,r,len,seg),m,x,y,z)
    const rod=(p:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material)=>{
      const d=b.clone().sub(a),o=mesh(p,new THREE.CylinderGeometry(r,r,d.length(),ctx.mobile?8:12),m)
      o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o
    }
    type Placement={x:number;y:number;z:number;sx?:number;sy?:number;sz?:number}
    function inst(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,placements:Placement[]){
      const o=new THREE.InstancedMesh(g,m,placements.length),d=new THREE.Object3D()
      placements.forEach((v,i)=>{d.position.set(v.x,v.y,v.z);d.scale.set(v.sx??1,v.sy??1,v.sz??1);d.updateMatrix();o.setMatrixAt(i,d.matrix)})
      o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const lines=(p:THREE.Group,pts:number[],color:number)=>{
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color}));p.add(o);return o
    }
    const line=(p:THREE.Group,points:THREE.Vector3[],r:number,m:THREE.Material)=>{
      const c=new THREE.CatmullRomCurve3(points,false,'centripetal');return mesh(p,new THREE.TubeGeometry(c,ctx.mobile?30:64,r,ctx.mobile?5:8,false),m)
    }
    // Walnut tray and brass inlay; raised instruments preserve contact shadows.
    box(rig,0,.08,0,5.24,.16,1.64,.047,woodEdge)
    box(rig,0,.225,0,5.28,.15,1.67,.059,wood)
    box(rig,0,.24,.84,4.94,.028,.016,.006,brass)
    const grain:Placement[]=[]
    for(let i=0;i<12;i++)grain.push({x:-2.26+i*.412,y:.11+(i%3)*.025,z:.819,sx:.23+(i%4)*.040})
    inst(rig,new THREE.BoxGeometry(1,.005,.008),wood,grain)
    // Research sheet on a sculptural shallow stand: generic range bars and dots
    // intentionally carry no numbers, company names, tickers or performance claims.
    const chart=new THREE.Group();chart.name='investment:research-sheet';chart.position.set(-1.25,.30,-.23);rig.add(chart)
    box(chart,0,.67,-.07,2.48,1.35,.18,.055,charcoal)
    box(chart,0,.67,.042,2.32,1.22,.065,.022,paper)
    box(chart,-.70,1.18,.090,.70,.047,.012,.004,gunmetal)
    box(chart,-.86,1.08,.090,.38,.027,.012,.004,light)
    box(chart,.85,1.14,.090,.25,.07,.020,.006,teal)
    const grid:number[]=[]
    for(let j=0;j<5;j++){const y=.25+j*.15;grid.push(-.99,y,.085,.98,y,.085)}
    for(let j=0;j<8;j++){const x=-.99+j*.28;grid.push(x,.25,.085,x,.87,.085)}
    lines(chart,grid,0xc3b8a2)
    const heights=[.27,.52,.36,.64,.42,.57,.30,.48]
    const barP:Placement[]=heights.map((b,i)=>({x:-.88+i*.248,y:.25+b*.5,z:.106,sy:b}))
    inst(chart,new THREE.BoxGeometry(.135,1,.024),teal,barP)
    const pts=heights.map((b,i)=>new THREE.Vector3(-.88+i*.248,.41+.38*b+(i%2?-.15:.1),.141))
    line(chart,pts,.012,brass)
    inst(chart,new THREE.SphereGeometry(.031,ctx.mobile?8:14,6),sand,pts.map(v=>({x:v.x,y:v.y,z:v.z})))
    // Brass-rimmed optical magnifier moves along the chart, inspectable as
    // actual rings, convex glass, grip collar and knurled-style grip geometry.
    const lens=new THREE.Group();lens.name='investment:analysis-lens';chart.add(lens)
    mesh(lens,new THREE.TorusGeometry(.289,.041,8,seg),brass)
    mesh(lens,new THREE.TorusGeometry(.247,.013,6,seg),gunmetal,0,0,.018)
    const optical=mesh(lens,new THREE.SphereGeometry(.255,seg,10),glass,0,0,.005);optical.scale.z=.19;optical.renderOrder=2
    rod(lens,new THREE.Vector3(.203,-.204,0),new THREE.Vector3(.352,-.352,0),.047,brass)
    rod(lens,new THREE.Vector3(.340,-.340,0),new THREE.Vector3(.592,-.592,0),.072,charcoal)
    rod(lens,new THREE.Vector3(.576,-.576,0),new THREE.Vector3(.624,-.624,0),.068,brass)
    // Secondary analysis terminal. Compact underlying stand and hooded screen;
    // data curves are illustrative and omit recommendations/returns.
    const terminal=new THREE.Group();terminal.position.set(1.19,.30,-.34);terminal.rotation.y=-.085;rig.add(terminal)
    box(terminal,0,.062,0,.70,.08,.53,.032,gunmetal)
    box(terminal,0,.30,-.04,.16,.42,.17,.035,gunmetal)
    box(terminal,0,.98,0,2.03,1.04,.24,.057,charcoal)
    box(terminal,0,.99,.134,1.85,.86,.035,.017,screen)
    box(terminal,-.59,1.33,.157,.42,.027,.010,.003,aqua)
    box(terminal,.78,1.33,.157,.09,.032,.010,.005,sand)
    const screenGrid:number[]=[]
    for(let j=0;j<4;j++){const y=.66+j*.14;screenGrid.push(-.83,y,.154,.84,y,.154)}
    for(let j=0;j<7;j++){const x=-.81+j*.26;screenGrid.push(x,.66,.154,x,1.20,.154)}
    lines(terminal,screenGrid,0x36535a)
    const data=[.86,1.03,.92,.83,1.11,.97,1.04,.79]
    const sp=data.map((v,i)=>new THREE.Vector3(-.78+i*.223,v,.175))
    line(terminal,sp,.012,aqua)
    const tick=box(terminal,0,.93,.182,.012,.565,.012,.003,aqua);tick.name='investment:terminal-scan'
    const marker=mesh(terminal,new THREE.SphereGeometry(.039,seg,8),sand,0,.9,.20);marker.name='investment:terminal-marker'
    const led=mesh(terminal,new THREE.SphereGeometry(.023,seg,8),aqua,.82,.498,.136)
    led.name='investment:terminal-led'
    // Diversification tokens on individual shallow slots, each in a distinct
    // muted alloy/ceramic colour (not real currency, not a recommendation).
    const tray=new THREE.Group();tray.position.set(1.07,.31,.55);rig.add(tray)
    box(tray,0,.04,0,2.15,.09,.63,.035,charcoal)
    box(tray,0,.102,0,2.03,.035,.54,.015,cream)
    const tokenGeo=new THREE.CylinderGeometry(.205,.205,.064,seg),capGeo=new THREE.CylinderGeometry(.142,.142,.013,seg)
    for(const [i,count,shell] of [[0,4,silver],[1,3,brass],[2,5,indigo]] as Array<[number,number,THREE.Material]>){
      const pos=-.70+i*.70,slots=Array.from({length:count},(_,j)=>({x:pos,y:.17+j*.065,z:0}))
      inst(tray,tokenGeo,shell,slots)
      cyl(tray,pos,.17+(count-1)*.065+.041,0,.205,.016,gunmetal)
      mesh(tray,capGeo,cream,pos,.17+(count-1)*.065+.056,0)
    }
    // A compact bound notebook sits near the lower research-sheet edge.
    const notebook=new THREE.Group();notebook.position.set(-1.57,.40,.50);notebook.rotation.z=.09;rig.add(notebook)
    box(notebook,0,0,0,1.32,.13,.55,.035,indigo)
    box(notebook,.009,.024,.025,1.23,.075,.51,.016,cream)
    box(notebook,0,.069,0,1.34,.04,.57,.014,charcoal)
    box(notebook,-.28,.092,.15,.48,.012,.19,.006,brass)
    // Fit complete scene to reserved art bounds; conservative limits include
    // lens/handle motion, terminal scan, shadows and depth.
    const scale=Math.min(w/5.60,h/1.96)
    group.scale.set(scale,scale,Math.min(scale,.58))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-.84*scale,.54)
    const phase=((ctx.seed>>>0)%4093)/4093*2*Math.PI
    const update=({time,motion}:AssetFrame)=>{
      const active=motion&&Number.isFinite(time),a=active?Math.sin(time*.8+phase):0
      lens.position.set(-.25+a*.54,.84+(active?Math.sin(time*.61+phase*.6)*.07:0),.37)
      lens.rotation.set(active?Math.sin(time*.53+phase)*.07:0,-.06,active?Math.sin(time*.67+phase)*.075:0)
      const u=active?.5+.47*Math.sin(time*.93+phase*.8):.50
      tick.position.x=-.78+u*1.56
      const k=Math.min(data.length-2,Math.floor(u*(data.length-1))),f=u*(data.length-1)-k
      marker.position.set(tick.position.x,data[k]+(data[k+1]-data[k])*f,.205)
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default investment
