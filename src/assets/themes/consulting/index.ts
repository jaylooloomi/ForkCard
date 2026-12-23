import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** A tactile, anonymous strategy workshop. Every diagram is fictional/abstract. */
const consulting = {
  kind:'theme', id:'consulting', title:'Consulting',
  create(ctx) {
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group(); group.name='theme:consulting'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h))) return {group,update(){}}
    const rig=new THREE.Group(); group.add(rig)
    const bevel=ctx.mobile?1:2, sides=ctx.mobile?12:24
    const mat=(color:number,roughness=.68,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const charcoal=mat(0x33403e,.56), oak=mat(0xa6774d,.79), edge=mat(0x694632,.82)
    const enamel=mat(0xf4eee2,.38), frame=mat(0x687a77,.36,.72), gridInk=mat(0xc7d4cc,.79)
    const moss=mat(0x7e9b83,.79), peach=mat(0xe4b7a2,.84), mustard=mat(0xd6ae56,.76), slate=mat(0x60828a,.72)
    const ivory=mat(0xf6eeda,.87), graphite=mat(0x3b5452,.87), brass=mat(0xc29a5b,.32,.82)
    const mag=mat(0x2c7269,.51), dark=mat(0x344e49,.68)
    function mesh(parent:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0) {
      const o=new THREE.Mesh(g,m); o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,len:number,m:THREE.Material)=>
      mesh(p,new THREE.CylinderGeometry(r,r,len,sides),m,x,y,z)
    type Instance={x:number;y:number;z:number;sx?:number;sy?:number;sz?:number;rz?:number}
    function instances(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,items:Instance[]) {
      const obj=new THREE.InstancedMesh(g,m,items.length),tmp=new THREE.Object3D()
      items.forEach((v,i)=>{tmp.position.set(v.x,v.y,v.z);tmp.scale.set(v.sx??1,v.sy??1,v.sz??1);tmp.rotation.set(0,0,v.rz??0);tmp.updateMatrix();obj.setMatrixAt(i,tmp.matrix)})
      obj.instanceMatrix.needsUpdate=true;obj.computeBoundingBox();obj.castShadow=true;obj.receiveShadow=true;p.add(obj);return obj
    }
    function lines(p:THREE.Group,pts:number[],color:number){
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3))
      const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color}));p.add(o);return o
    }
    const rod=(p:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material)=>{
      const d=b.clone().sub(a),o=mesh(p,new THREE.CylinderGeometry(r,r,d.length(),sides),m)
      o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o
    }
    // A model meeting floor with substantial curved-edge oak table in front.
    box(rig,0,.075,0,5.24,.15,1.67,.055,edge)
    box(rig,0,.225,0,5.28,.15,1.70,.058,oak)
    box(rig,0,.238,.854,4.98,.026,.015,.005,brass)
    // Enamel whiteboard on two brushed metal feet. It is a physical object,
    // not the card surface; diagrams exist only on its face.
    const board=new THREE.Group();board.name='consulting:workshop-board';board.position.set(-.42,.32,-.42);rig.add(board)
    box(board,0,.92,0,3.13,1.50,.15,.045,frame)
    box(board,0,.92,.087,3.02,1.39,.040,.019,enamel)
    box(board,0,.13,.145,3.00,.058,.20,.014,frame)
    for(const x of [-1.13,1.13]){
      box(board,x,.09,-.032,.09,.26,.095,.016,frame)
      box(board,x,.035,.015,.31,.055,.39,.019,frame)
    }
    // Fine grid and anonymous three-stage workflow pictogram.
    const grid:number[]=[]
    for(let i=0;i<=6;i++){const x=-1.35+i*.39;grid.push(x,.31,.111,x,1.46,.111)}
    for(let i=0;i<=5;i++){const y=.31+i*.23;grid.push(-1.35,y,.111,1.37,y,.111)}
    lines(board,grid,0xcfd7cd)
    const lanes:Instance[]=[{x:-.95,y:1.48,z:.119},{x:0,y:1.48,z:.119},{x:.95,y:1.48,z:.119}]
    instances(board,new THREE.BoxGeometry(.52,.037,.012),graphite,lanes)
    lines(board,[-.64,1.48,.122,-.28,1.48,.122,-.28,1.48,.122,-.37,1.53,.122,-.28,1.48,.122,-.37,1.43,.122,
      .30,1.48,.122,.65,1.48,.122,.65,1.48,.122,.56,1.53,.122,.65,1.48,.122,.56,1.43,.122],0x6a8983)
    // Notes have visible depth, paper strokes and individually rotated corners.
    const noteGeo=new RoundedBoxGeometry(.33,.26,.025,bevel,.014)
    const notes: [THREE.Material,Instance[]][]=[
      [peach,[{x:-1.07,y:1.19,z:.137,rz:.06},{x:-.67,y:.81,z:.137,rz:-.04}]],
      [mustard,[{x:-.69,y:1.19,z:.137,rz:-.035},{x:.03,y:1.17,z:.137,rz:.03}]],
      [moss,[{x:-.06,y:.81,z:.137,rz:.045},{x:.85,y:1.19,z:.137,rz:-.03}]],
      [slate,[{x:1.20,y:.80,z:.137,rz:.045},{x:-1.08,y:.47,z:.137,rz:-.045}]]
    ]
    const strokes:Instance[]=[]
    for(const [m,items] of notes){
      instances(board,noteGeo,m,items)
      for(const q of items) {
        const r=q.rz??0
        for(let j=0;j<2;j++) {
          const off=.046-j*.090, dx=-.025
          strokes.push({x:q.x+dx*Math.cos(r)-off*Math.sin(r),y:q.y+dx*Math.sin(r)+off*Math.cos(r),z:.151,sx:j?.69:1,rz:r})
        }
      }
    }
    instances(board,new THREE.BoxGeometry(.18,.014,.005),ivory,strokes)
    // Two real magnetic decision blocks move between columns on the grid;
    // precise rear magnet disk, enamel colour and paper-like front face.
    const decisions:THREE.Group[]=[]
    for(const [i,m] of [mag,mustard].entries()){
      const d=new THREE.Group();d.name='consulting:decision-'+i;board.add(d);decisions.push(d)
      box(d,0,0,0,.30,.245,.068,.027,m)
      const magnet=cyl(d,0,0,-.039,.075,.016,frame);magnet.rotation.x=Math.PI/2
      box(d,0,.035,.038,.17,.023,.009,.004,ivory)
      box(d,-.021,-.040,.038,.125,.015,.009,.003,ivory)
    }
    // Marker trough with two capped markers; planning pointer sweeps from
    // "options" to "decision". Its narrow shaft is a true metal cylinder.
    const trough=box(board,-.66,.18,.206,.77,.037,.11,.018,charcoal)
    void trough
    for(const [i,m] of [ivory,slate].entries()) {
      rod(board,new THREE.Vector3(-.98+i*.28,.22,.23),new THREE.Vector3(-.76+i*.28,.22,.23),.025,m)
      rod(board,new THREE.Vector3(-.98+i*.28,.22,.23),new THREE.Vector3(-1.02+i*.28,.22,.23),.029,dark)
    }
    const pointer=new THREE.Group();pointer.name='consulting:pointer';board.add(pointer)
    rod(pointer,new THREE.Vector3(0,0,0),new THREE.Vector3(.61,0,0),.017,brass)
    rod(pointer,new THREE.Vector3(.49,0,0),new THREE.Vector3(.61,0,0),.037,dark)
    mesh(pointer,new THREE.SphereGeometry(.026,sides,6),ivory)
    // Side meeting table: round top, pedestal, two chairs, anonymous
    // collaborative planning folio with resizable physical tokens.
    const table=new THREE.Group();table.name='consulting:roundtable';table.position.set(1.77,.32,.20);rig.add(table)
    cyl(table,0,.11,0,.24,.10,edge)
    cyl(table,0,.32,0,.10,.36,frame)
    cyl(table,0,.52,0,.67,.12,oak)
    cyl(table,0,.589,0,.645,.018,ivory)
    const folio=box(table,-.10,.614,.06,.69,.045,.42,.027,slate);folio.rotation.y=-.10
    const page=box(table,-.10,.645,.06,.62,.022,.37,.014,ivory);page.rotation.y=-.10
    // Raised anonymous workflow nodes on the open planner, not client names.
    const planner:Instance[]=[{x:-.23,y:.670,z:.02},{x:-.04,y:.670,z:.02},{x:.15,y:.670,z:.02}]
    instances(table,new THREE.BoxGeometry(.11,.026,.105),graphite,planner)
    const tokens:THREE.Mesh[]=[]
    for(const [i,m] of [peach,moss].entries()){const o=box(table,0,.70,0,.13,.070,.13,.018,m);o.name='consulting:token-'+i;tokens.push(o)}
    const cups:Instance[]=[{x:-.40,y:.67,z:-.30},{x:.42,y:.67,z:-.26}]
    instances(table,new THREE.CylinderGeometry(.072,.060,.11,sides),ivory,cups)
    instances(table,new THREE.CylinderGeometry(.053,.053,.009,sides),edge,cups.map(q=>({...q,y:q.y+.06})))
    const chairs:Instance[]=[{x:-.44,y:.19,z:.55},{x:.48,y:.19,z:.55}]
    instances(table,new THREE.CylinderGeometry(.037,.054,.25,sides),frame,chairs)
    instances(table,new RoundedBoxGeometry(.38,.11,.32,bevel,.045),slate,chairs.map(q=>({...q,y:.34})))
    instances(table,new RoundedBoxGeometry(.36,.31,.09,bevel,.045),slate,chairs.map(q=>({...q,y:.48,z:.69})))
    // Fits the application's reserved artwork box, conservatively leaving
    // clearance for moving note heights, pointer arc, and contact shadow.
    const scale=Math.min(w/5.57,h/2.25)
    group.scale.set(scale,scale,Math.min(scale,.58))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-.97*scale,.54)
    const phase=((ctx.seed>>>0)%4093)/4093*Math.PI*2
    const update=({time,motion}:AssetFrame)=>{
      const active=motion&&Number.isFinite(time)
      const turn=active?time*.70+phase:0
      const smooth=(offset:number)=>.5+.5*Math.sin(turn+offset)
      const v=active?smooth(0):.5
      const u=active?smooth(Math.PI):.5
      decisions[0]!.position.set(-.28+1.04*v,.47+.065*(active?Math.sin(turn*2):0),.165+.10*Math.sin(Math.PI*v))
      decisions[1]!.position.set(-.10+1.02*u,.83+.051*(active?Math.cos(turn*2):0),.165+.09*Math.sin(Math.PI*u))
      decisions[0]!.rotation.z=active?.08*Math.sin(turn):0
      decisions[1]!.rotation.z=active?-.065*Math.sin(turn):0
      pointer.position.set(.10+.35*v,1.00+.025*(active?Math.cos(turn):0),.29)
      pointer.rotation.z=active?.40+.28*Math.sin(turn):.40
      tokens[0]!.position.set(-.31+.22*v,.70+.028*Math.sin(Math.PI*v),.22)
      tokens[1]!.position.set(.32-.23*u,.70+.024*Math.sin(Math.PI*u),.21)
      tokens[0]!.rotation.y=active?.08*Math.sin(turn):0
      tokens[1]!.rotation.y=active?-.10*Math.sin(turn):0
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default consulting

