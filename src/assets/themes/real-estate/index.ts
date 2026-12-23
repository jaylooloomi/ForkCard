import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original miniature property presentation; floor plan and map are fictional. */
const realEstate = {
  kind:'theme',
  id:'real-estate',
  title:'Real Estate',
  create(ctx) {
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:real-estate'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return{group,update(){}}
    const desk=new THREE.Group();group.add(desk)
    const segments=ctx.mobile?12:24,round=ctx.mobile?1:2
    const mat=(color:number,roughness=.64,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const timber=mat(0xc3a683,.79),ivory=mat(0xf5e9d5,.65),stucco=mat(0xe8e5dd,.88)
    const slate=mat(0x3d5359,.69),brass=mat(0xbb9260,.32,.76),frame=mat(0x263e42,.45,.41)
    const glass=new THREE.MeshPhysicalMaterial({color:0x86b7c1,roughness:.20,metalness:.12,clearcoat:.9,clearcoatRoughness:.17})
    const lawns=mat(0x79936d,.99),foliage=mat(0x506c53,.93),concrete=mat(0xb0b1a8,.89)
    const white=mat(0xf6f2e9,.88),paper=mat(0xf2ece0,.97),print=mat(0x527774,.83)
    const muted=mat(0xb4c5b7,.83),pinMat=new THREE.MeshPhysicalMaterial({color:0xb85840,roughness:.39,clearcoat:.5})
    const shade=mat(0x926f52,.84),dark=mat(0x273332,.82),goldWax=mat(0xcea777,.38,.72)
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(a,b,c,round,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,H:number,m:THREE.Material)=>
      mesh(p,new THREE.CylinderGeometry(r,r,H,segments),m,x,y,z)
    // A single walnut display tray with a fine gold edge; no branding or actual property details.
    box(desk,0,.13,0,5.45,.26,1.62,.075,timber)
    box(desk,0,.265,.015,5.38,.062,1.56,.022,ivory)
    box(desk,0,.18,.824,4.95,.035,.022,.008,brass)
    const home=new THREE.Group();home.name='real-estate:home';home.position.set(-1.13,.31,-.045);desk.add(home)
    box(home,0,.07,0,2.81,.14,1.42,.055,concrete)
    box(home,0,.158,-.025,2.69,.05,1.28,.016,lawns)
    // Modern home, left-hand entry and right-hand picture window, in a shallow physical diorama.
    const floor=box(home,0,.23,-.075,2.08,.13,.95,.024,ivory)
    box(home,0,.81,-.50,2.10,1.16,.10,.016,stucco)
    box(home,-1.008,.80,-.077,.095,1.14,.84,.017,stucco)
    box(home,1.008,.80,-.077,.095,1.14,.84,.017,stucco)
    box(home,0,.83,.36,.11,1.12,.11,.012,stucco)
    box(home,-.68,1.265,.365,.57,.26,.12,.018,stucco)
    box(home,.55,1.265,.365,.96,.26,.12,.018,stucco)
    box(home,.54,.405,.365,.96,.34,.12,.018,stucco)
    box(home,-.90,.81,.365,.18,1.12,.12,.018,stucco)
    box(home,.99,.81,.365,.15,1.12,.12,.018,stucco)
    const f=box(home,.55,.86,.415,.86,.59,.070,.012,frame)
    box(home,.55,.86,.454,.77,.50,.022,.006,glass)
    box(home,.55,.86,.476,.035,.50,.022,.006,frame)
    // A side window, dark reveal and cool glazing on solid wall.
    box(home,1.062,.86,-.085,.043,.52,.54,.012,frame)
    box(home,1.088,.86,-.085,.015,.44,.46,.006,glass)
    // Flat contemporary roof and asymmetrical canopy; roof line stays fixed to the walls.
    box(home,0,1.435,-.07,2.26,.17,1.13,.032,slate)
    box(home,0,1.527,-.07,2.15,.028,1.02,.012,concrete)
    box(home,-.61,1.20,.482,.77,.073,.34,.015,slate)
    // Step and distinct, hinged entrance door. Door rotation is bounded in front of the model.
    box(home,-.55,.204,.53,.75,.07,.37,.014,concrete)
    box(home,-.55,.285,.465,.67,.085,.24,.012,ivory)
    const hinge=new THREE.Group();hinge.name='real-estate:door-hinge';hinge.position.set(-.80,.285,.435);home.add(hinge)
    box(hinge,.275,.45,0,.535,.89,.063,.014,shade)
    box(hinge,.275,.67,.037,.39,.226,.021,.005,glass)
    box(hinge,.46,.425,.047,.095,.030,.031,.008,brass)
    // Warm cedar cladding with physically discrete battens.
    const dummy=new THREE.Object3D()
    const sideBattens=new THREE.InstancedMesh(new THREE.BoxGeometry(.024,.72,.045),shade,7)
    for(let k=0;k<7;k++){dummy.position.set(-1.066,.79,-.349+k*.105);dummy.updateMatrix();sideBattens.setMatrixAt(k,dummy.matrix)}
    sideBattens.castShadow=true;sideBattens.receiveShadow=true;home.add(sideBattens)
    // Two miniature shrubs establish the property boundary; repeated foliage geometry is shared.
    const shrubGeo=new THREE.IcosahedronGeometry(.15,ctx.mobile?1:2)
    for(const sign of [-1,1]){
      const x=sign*1.20
      cyl(home,x,.26,.43,.12,.13,ivory)
      const shrub=mesh(home,shrubGeo,foliage,x,.44,.43);shrub.scale.set(.88,1.15,.88)
    }
    // Upright framed fictional lot diagram: no coordinates, price, address, or names.
    const map=new THREE.Group();map.name='real-estate:property-plan';map.position.set(1.46,1.02,-.27);map.rotation.z=-.025;desk.add(map)
    box(map,0,0,0,1.61,1.26,.13,.045,slate)
    box(map,0,0,.079,1.47,1.12,.026,.018,paper)
    // Floor-plan strokes and schematic street grid composed of real line geometry.
    const pts:number[][]=[]
    function seg(x1:number,y1:number,x2:number,y2:number){pts.push([x1,y1,.099],[x2,y2,.099])}
    function rect(x1:number,y1:number,x2:number,y2:number){seg(x1,y1,x2,y1);seg(x2,y1,x2,y2);seg(x2,y2,x1,y2);seg(x1,y2,x1,y1)}
    rect(-.60,-.34,.56,.40);seg(-.18,-.34,-.18,.40);seg(-.60,.02,-.18,.02);seg(.18,-.34,.18,.11);seg(-.18,.11,.56,.11)
    rect(.30,.21,.44,.31);rect(-.50,.13,-.34,.29);rect(-.52,-.25,-.31,-.12)
    const planGeo=new THREE.BufferGeometry().setFromPoints(pts.map(v=>new THREE.Vector3(v[0],v[1],v[2])))
    const planLines=new THREE.LineSegments(planGeo,new THREE.LineBasicMaterial({color:0x527774}));map.add(planLines)
    box(map,0,-.45,.102,1.30,.045,.012,.003,muted)
    box(map,-.35,-.505,.102,.59,.018,.012,.003,print)
    // Schematic location pin: extruded negative space around a small center hole.
    const pinShape=new THREE.Shape();pinShape.moveTo(0,-.24)
    pinShape.bezierCurveTo(-.045,-.125,-.155,-.01,-.155,.08)
    pinShape.absarc(0,.08,.155,Math.PI,0,true)
    pinShape.bezierCurveTo(.155,-.01,.045,-.125,0,-.24)
    const pinHole=new THREE.Path();pinHole.absarc(0,.08,.056,0,Math.PI*2,true);pinShape.holes.push(pinHole)
    const pin=new THREE.Group();pin.name='real-estate:pin';pin.position.set(.20,.18,.145);map.add(pin)
    mesh(pin,new THREE.ExtrudeGeometry(pinShape,{depth:.038,bevelEnabled:true,bevelThickness:.012,bevelSize:.010,bevelSegments:round,steps:1,curveSegments:segments}),pinMat)
    // Brass house key and actual ring on an independent presentation pedestal.
    const pedestal=new THREE.Group();pedestal.position.set(1.50,.33,.45);desk.add(pedestal)
    box(pedestal,0,.06,0,1.57,.12,.59,.053,slate)
    box(pedestal,0,.128,0,1.47,.023,.53,.014,timber)
    const keyRig=new THREE.Group();keyRig.name='real-estate:key';keyRig.position.set(0,.155,.015);keyRig.rotation.x=-Math.PI/2;pedestal.add(keyRig)
    const keyShape=new THREE.Shape()
    keyShape.moveTo(-.58,-.075);keyShape.lineTo(.18,-.075);keyShape.lineTo(.18,-.15)
    keyShape.lineTo(.33,-.15);keyShape.lineTo(.33,-.075);keyShape.lineTo(.44,-.075);keyShape.lineTo(.44,-.12);keyShape.lineTo(.56,-.12);keyShape.lineTo(.62,-.015)
    keyShape.lineTo(.56,.075);keyShape.lineTo(-.25,.075)
    keyShape.lineTo(-.29,.21);keyShape.lineTo(-.58,.21);keyShape.lineTo(-.69,.075);keyShape.lineTo(-.69,-.06);keyShape.lineTo(-.58,-.075)
    const keyHole=new THREE.Path();keyHole.absarc(-.50,.076,.066,0,Math.PI*2,true);keyShape.holes.push(keyHole)
    mesh(keyRig,new THREE.ExtrudeGeometry(keyShape,{depth:.027,bevelEnabled:true,bevelThickness:.009,bevelSize:.008,bevelSegments:round,steps:1,curveSegments:segments}),goldWax)
    const ring=mesh(keyRig,new THREE.TorusGeometry(.12,.015,ctx.mobile?6:10,segments),brass,-.59,.13,.035);ring.rotation.y=.25
    // A cut-edge highlight on the key blade; avoid faux text.
    box(keyRig,.12,.032,.041,.58,.016,.009,.003,goldWax)
    const scale=.94*Math.min(w/5.56,h/2.07)
    group.scale.set(scale,scale,Math.min(scale,.53))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-.90*scale,.53)
    const phase=((ctx.seed>>>0)%997)/997*Math.PI*2
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      const q=.5-.5*Math.cos(t*.92+phase)
      hinge.rotation.y=-.18-.70*q
      keyRig.rotation.z=.11*Math.sin(t*.67+phase)
      pin.position.y=.16+.035*Math.sin(t*.94+phase)
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default realEstate
