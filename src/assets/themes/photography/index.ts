import {createFront} from './front.ts'

import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original, anonymous miniature still-photography studio. Camera focus travels without a flash. */
const photography = {
  kind: 'theme',
  id: 'photography',
  title: 'Photography',
  create(ctx) {
 if(ctx.mode==='front')return createFront(ctx)
    const group = new THREE.Group(); group.name='theme:photography'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if (!(w>0&&h>0&&Number.isFinite(w+h))) return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const seg=ctx.mobile?18:36, round=ctx.mobile?1:2
    const mat=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const metal=mat(0x909da4,.30,.77), brushed=mat(0x66737c,.42,.72)
    const black=mat(0x23272c,.58,.06), rubber=mat(0x34383a,.88)
    const slate=mat(0x1f3037,.57,.07), cloth=mat(0x5d6266,.87)
    const lensDark=mat(0x12191e,.34,.24), accent=mat(0xb3986b,.34,.62)
    const glass=new THREE.MeshPhysicalMaterial({color:0x477386,roughness:.09,metalness:.13,clearcoat:.7,clearcoatRoughness:.07,transparent:true,opacity:.55,depthWrite:false})
    const led=new THREE.MeshStandardMaterial({color:0xafded6,roughness:.38,emissive:0x3b8e84,emissiveIntensity:.28})
    const paper=mat(0xf6f0e1,.90),wood=mat(0xb89c7f,.74)
    const diffuser=new THREE.MeshStandardMaterial({color:0xece7d7,roughness:.9,emissive:0xfff0ce,emissiveIntensity:.11})
    const sceneMatt=mat(0xbbb5a4,.90), shadow=mat(0x7f7669,.75)
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(a,b,c,round,r),m,x,y,z)
    const cylinder=(p:THREE.Group,x:number,y:number,z:number,r:number,ht:number,m:THREE.Material,bottom=r)=>
      mesh(p,new THREE.CylinderGeometry(r,bottom,ht,seg),m,x,y,z)
    const axial=(p:THREE.Group,x:number,y:number,z:number,r:number,depth:number,m:THREE.Material,bottom=r)=>{
      const o=cylinder(p,x,y,z,r,depth,m,bottom);o.rotation.x=Math.PI/2;return o
    }
    const strut=(p:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material)=>{
      const d=b.clone().sub(a), o=cylinder(p,0,0,0,r,d.length(),m)
      o.position.copy(a).add(b).multiplyScalar(.5)
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o
    }
    const torus=(p:THREE.Group,x:number,y:number,z:number,r:number,t:number,m:THREE.Material)=>
      mesh(p,new THREE.TorusGeometry(r,t,ctx.mobile?6:10,seg),m,x,y,z)

    // Oak workspace pedestal with narrow linen sweep.
    box(rig,0,.115,0,5.16,.23,1.58,.065,wood)
    box(rig,0,.25,.015,5.12,.055,1.54,.02,sceneMatt)
    box(rig,0,.15,.785,4.87,.039,.025,.01,shadow)
    // A genuine spread tabletop tripod with ball-head and fitted camera shoe.
    const tripod=new THREE.Group();tripod.position.set(-.25,.275,-.095);rig.add(tripod)
    for(let n=0;n<3;n++){
      const ang=2*Math.PI*n/3+.38
      const foot=new THREE.Vector3(.68*Math.cos(ang),.055,.6*Math.sin(ang))
      const joint=new THREE.Vector3(.105*Math.cos(ang),.61,.10*Math.sin(ang))
      strut(tripod,foot,joint,.049,brushed)
      const mid=foot.clone().lerp(joint,.40)
      strut(tripod,foot,mid,.071,rubber)
      const pad=mesh(tripod,new THREE.SphereGeometry(.093,ctx.mobile?10:18,6),rubber,foot.x,.057,foot.z)
      pad.scale.set(1.12,.49,1.12)
    }
    cylinder(tripod,0,.65,0,.145,.17,metal)
    mesh(tripod,new THREE.SphereGeometry(.15,seg,8),brushed,0,.77,0)
    box(tripod,0,.894,0,.64,.10,.45,.045,black)

    const cam=new THREE.Group();cam.position.set(-.25,1.18,-.10);rig.add(cam)
    // Full frame body features a machined alloy top cap, ribbed grip, viewfinder crown, shutter and dials.
    box(cam,0,.34,0,1.78,.99,.53,.10,black)
    box(cam,0,.80,-.008,1.72,.18,.51,.052,brushed)
    box(cam,-.04,.948,-.02,.55,.20,.41,.07,black)
    box(cam,-.04,.958,.193,.34,.107,.016,.026,lensDark)
    box(cam,.73,.32,.11,.41,.84,.47,.13,rubber)
    const shutter=cylinder(cam,.61,.94,.09,.103,.076,metal)
    cylinder(cam,-.60,.955,-.028,.155,.10,black)
    const dial=cylinder(cam,-.60,1.015,-.028,.121,.038,brushed);dial.name='photography:dial'
    box(cam,-.03,1.062,-.04,.18,.026,.19,.008,metal)
    box(cam,-.67,.62,.27,.185,.08,.028,.02,accent)
    box(cam,.50,.69,.27,.068,.045,.026,.012,led)
    // True interchangeable zoom-lens barrel stack with separate focusing cylinder.
    const cx=-.18,cy=.34,front=.32
    axial(cam,cx,cy,front,.475,.13,brushed)
    axial(cam,cx,cy,front+.186,.416,.26,black)
    axial(cam,cx,cy,front+.262,.437,.13,rubber)
    const ribs=new THREE.InstancedMesh(new THREE.BoxGeometry(.044,.031,.13),black,ctx.mobile?30:54)
    const scratch=new THREE.Object3D()
    for(let n=0;n<ribs.count;n++){
      const angle=n/ribs.count*Math.PI*2
      scratch.position.set(cx+.436*Math.cos(angle),cy+.436*Math.sin(angle),front+.262)
      scratch.rotation.set(0,0,angle-Math.PI/2);scratch.updateMatrix()
      ribs.setMatrixAt(n,scratch.matrix)
    }
    ribs.instanceMatrix.needsUpdate=true;ribs.castShadow=true;cam.add(ribs)
    torus(cam,cx,cy,front+.366,.395,.019,metal)
    const focus=new THREE.Group();focus.name='photography:focus';focus.position.set(cx,cy,front+.36);cam.add(focus)
    axial(focus,0,0,.113,.375,.25,black)
    axial(focus,0,0,.215,.382,.045,brushed)
    torus(focus,0,0,.242,.344,.033,rubber)
    // Visible stylized aperture blades and recessed front optical element.
    axial(focus,0,0,.223,.316,.023,lensDark)
    const blades=new THREE.Group();blades.name='photography:aperture';focus.add(blades);blades.position.z=.247
    const apertureGeometry=new THREE.BufferGeometry()
    const positions=new Float32Array([
      .092,.083,0, .27,-.13,0, .267,.12,0,
      .092,.083,0, .267,.12,0,.04,.249,0
    ])
    apertureGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3))
    apertureGeometry.computeVertexNormals()
    const irisMat=new THREE.MeshStandardMaterial({color:0x525b64,metalness:.28,roughness:.46,side:THREE.DoubleSide})
    for(let n=0;n<6;n++){const o=mesh(blades,apertureGeometry,irisMat);o.rotation.z=n*Math.PI/3}
    const optic=mesh(focus,new THREE.SphereGeometry(.314,seg,ctx.mobile?8:16),glass,0,0,.269)
    optic.scale.set(1,1,.13);optic.renderOrder=3
    torus(focus,0,0,.282,.318,.015,metal)

    // Compact professional softbox and light stand; no blinking or flash animation.
    const light=new THREE.Group();light.position.set(-1.87,.279,-.03);rig.add(light)
    for(const x of [-.40,.40]){
      strut(light,new THREE.Vector3(0,.25,0),new THREE.Vector3(x,.04,.29),.025,brushed)
    }
    strut(light,new THREE.Vector3(0,.25,0),new THREE.Vector3(-.05,.04,-.29),.025,brushed)
    cylinder(light,0,.89,0,.04,1.54,metal)
    box(light,0,1.60,0,.18,.14,.16,.02,rubber)
    const head=new THREE.Group();head.position.set(0,1.81,0);head.rotation.z=-.20;head.rotation.y=.12;light.add(head)
    box(head,0,0,0,1.16,1.27,.33,.07,cloth)
    box(head,0,0,.176,1.07,1.17,.027,.046,diffuser)
    const rim=box(head,0,-.63,.18,1.06,.048,.05,.018,black);rim.name='photography:softbox-rim'

    // Abstract geometric photographic contact prints: originals, not photos of real people.
    const board=new THREE.Group();board.position.set(1.63,.31,.14);board.rotation.z=-.12;rig.add(board)
    box(board,0,.50,-.065,1.20,1.02,.12,.065,shadow)
    box(board,-.04,.53,.012,1.13,.96,.028,.025,paper)
    const plane=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,material:THREE.Material)=>
      mesh(p,new THREE.PlaneGeometry(a,b),material,x,y,z)
    plane(board,-.04,.58,.03,.92,.68,mat(0x6e9ea1,.77))
    const hillGeo=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([
      -.37,.30,0, -.03,.77,0,.25,.30,0,
      -.12,.30,0,.23,.62,0,.41,.30,0
    ],3));hillGeo.computeVertexNormals()
    const hills=mesh(board,hillGeo,new THREE.MeshBasicMaterial({color:0x394e50,side:THREE.DoubleSide}),-.04,0,.032)
    const sun=mesh(board,new THREE.CircleGeometry(.106,seg),new THREE.MeshBasicMaterial({color:0xf0cd93}),.22,.72,.033)
    box(board,-.04,.16,.03,.36,.023,.015,.005,shadow)
    const contact=new THREE.Group();contact.position.set(1.51,.33,.60);contact.rotation.x=-Math.PI/2.6;contact.rotation.z=.13;rig.add(contact)
    box(contact,0,0,0,1.14,.72,.024,.027,paper)
    for(let i=0;i<3;i++){
      plane(contact,-.35+i*.35,0,.015,.275,.51,[mat(0x546978,.75),mat(0xc78669,.75),mat(0x98a58e,.75)][i])
    }
    const scale=Math.min(w/5.65,h/3.05)
    group.scale.set(scale,scale,Math.min(scale,.53))
    group.position.set((minX+maxX)/2,(minY+maxY)/2-1.40*scale,.55)
    const seed=((ctx.seed>>>0)%1021)/1021,phase=seed*Math.PI*2
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      const a=t*.85+phase
      focus.position.z=front+.36+.085*(.5+.5*Math.sin(a))
      blades.rotation.z=.10*Math.sin(a-.24)
      dial.rotation.y=.10*Math.sin(a)
      shutter.position.y=.94-.009*(.5+.5*Math.sin(a))
      // The softbox remains constant: no flash or high-contrast flicker.
    }
    update({time:0,delta:0,motion:false});return {group,update}
  }
} satisfies ThemeAsset
export default photography

