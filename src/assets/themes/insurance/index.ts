import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** An original miniature risk-protection display, with no insurer branding or policy claims. */
const insurance = {
  kind:'theme',id:'insurance',title:'Insurance',
  create(ctx) {
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:insurance'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(!(Number.isFinite(w+h)&&w>0&&h>0)) return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const bevel=ctx.mobile?1:2, radial=ctx.mobile?12:24
    const pbr=(color:number,roughness=.64,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const walnut=pbr(0x795e48,.75),warmIvory=pbr(0xece4cf,.75),limestone=pbr(0xc9c1aa,.82)
    const bronze=pbr(0xb19663,.34,.78),teal=pbr(0x237e7c,.47),slate=pbr(0x42585c,.42),windowMat=pbr(0x729daa,.32,.28)
    const white=pbr(0xf3f0e7,.72),graphite=pbr(0x39494b,.73),tire=pbr(0x282c31,.84)
    const red=pbr(0xa75955,.43),silver=pbr(0xcbd5d4,.30,.61),paper=pbr(0xfff7e5,.88)
    const frosted=new THREE.MeshPhysicalMaterial({color:0x8cd6d5,transparent:true,opacity:.28,roughness:.26,metalness:0,clearcoat:.53,clearcoatRoughness:.20,side:THREE.DoubleSide,depthWrite:false})
    function mesh(p:THREE.Group,geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0) {
      const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,len:number,m:THREE.Material)=>mesh(p,new THREE.CylinderGeometry(r,r,len,radial,1),m,x,y,z)
    const rod=(p:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material)=>{
      const d=b.clone().sub(a),o=mesh(p,new THREE.CylinderGeometry(r,r,d.length(),radial,1),m)
      o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o
    }
    const lineSeg=(p:THREE.Group,pts:number[],color:number,opacity=1)=>{
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3))
      const m=new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity}),o=new THREE.LineSegments(g,m);p.add(o);return o
    }
    const inst=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,poses:{x:number,y:number,z:number,rx?:number}[])=>{
      const o=new THREE.InstancedMesh(g,m,poses.length),dummy=new THREE.Object3D()
      poses.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.rotation.set(v.rx??0,0,0);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)})
      o.computeBoundingBox();o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    // Tactile walnut display plinth, with real engraved protective outline.
    box(rig,0,.09,0,5.28,.18,1.60,.07,walnut)
    box(rig,0,.23,0,5.18,.11,1.50,.045,warmIvory)
    box(rig,0,.172,.80,4.92,.022,.018,.006,bronze)
    const lanes:number[]=[]
    for(let j=0;j<8;j++) {const x=-.51+j*.23;lanes.push(x,.292,.61,x+.12,.292,.61)}
    lineSeg(rig,lanes,0xaab6ad)
    // Home: stepped concrete base and a true extruded gabled building.
    const home=new THREE.Group();home.name='insurance:home';home.position.set(-1.66,.29,-.04);rig.add(home)
    box(home,0,.06,0,1.39,.12,1.10,.025,limestone)
    box(home,0,.51,0,1.15,.82,.88,.035,warmIvory)
    const roofPath=new THREE.Shape();roofPath.moveTo(-.73,0);roofPath.lineTo(0,.51);roofPath.lineTo(.73,0);roofPath.lineTo(.60,-.085);roofPath.lineTo(0,.334);roofPath.lineTo(-.60,-.085);roofPath.closePath()
    const roof=mesh(home,new THREE.ExtrudeGeometry(roofPath,{depth:1.04,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:bevel,steps:1,curveSegments:1}),teal,0,.94,-.52)
    roof.name='insurance:gabled-roof'
    box(home,.34,1.10,-.19,.14,.38,.16,.018,slate)
    box(home,.34,1.29,-.19,.18,.045,.2,.014,teal)
    const windows=[{x:-.30,y:.60,z:.45},{x:.30,y:.60,z:.45}]
    inst(home,new RoundedBoxGeometry(.35,.35,.048,bevel,.018),white,windows)
    inst(home,new THREE.BoxGeometry(.28,.28,.022),windowMat,windows.map(v=>({...v,z:.48})))
    const muntins:number[]=[]
    for(const v of windows) {muntins.push(v.x-.14,v.y,.498,v.x+.14,v.y,.498,v.x,v.y-.14,.498,v.x,v.y+.14,.498)}
    lineSeg(home,muntins,0xf7f2dc)
    box(home,0,.32,.455,.24,.43,.04,.011,walnut)
    mesh(home,new THREE.SphereGeometry(.023,radial,5),bronze,.073,.30,.485)
    box(home,0,.125,.59,.34,.048,.22,.014,slate)
    // Vehicle: formed silhouette cabin, separate glazing, wheels and chrome hubs.
    const auto=new THREE.Group();auto.name='insurance:vehicle';auto.position.set(.10,.31,.16);rig.add(auto)
    box(auto,0,.38,0,1.56,.42,.73,.13,red)
    const cabinShape=new THREE.Shape();cabinShape.moveTo(-.52,0);cabinShape.lineTo(-.23,.35);cabinShape.lineTo(.26,.35);cabinShape.lineTo(.52,0);cabinShape.closePath()
    mesh(auto,new THREE.ExtrudeGeometry(cabinShape,{depth:.60,bevelEnabled:true,bevelSize:.024,bevelThickness:.018,bevelSegments:bevel,steps:1,curveSegments:1}),red,0,.54,-.30)
    const glass=new THREE.Shape();glass.moveTo(-.42,.02);glass.lineTo(-.19,.29);glass.lineTo(.22,.29);glass.lineTo(.42,.02);glass.closePath()
    mesh(auto,new THREE.ShapeGeometry(glass),windowMat,0,.55,.325)
    const otherGlass=mesh(auto,new THREE.ShapeGeometry(glass),windowMat,0,.55,-.325);otherGlass.rotation.y=Math.PI
    box(auto,.035,.695,.34,.035,.28,.02,.006,slate)
    const wheels=[-.55,.55].flatMap(x=>[-.39,.39].map(z=>({x,y:.23,z,rx:Math.PI/2})))
    inst(auto,new THREE.CylinderGeometry(.205,.205,.145,radial),tire,wheels)
    inst(auto,new THREE.CylinderGeometry(.110,.110,.155,radial),silver,wheels)
    box(auto,.72,.40,.34,.13,.10,.043,.018,warmIvory)
    box(auto,-.72,.40,.34,.10,.085,.043,.016,bronze)
    // A compact policy folio: all marks are abstract checklist/check marks.
    const policy=new THREE.Group();policy.name='insurance:policy';policy.position.set(1.72,.31,-.03);rig.add(policy)
    box(policy,0,.06,0,1.03,.11,.90,.04,slate)
    const sheet=new THREE.Group();sheet.rotation.x=-.09;sheet.position.set(0,.69,0);policy.add(sheet)
    box(sheet,0,0,0,.94,1.12,.10,.065,teal)
    box(sheet,0,-.04,.066,.81,.92,.03,.023,paper)
    box(sheet,0,.49,.092,.36,.115,.07,.025,bronze)
    const ticks:number[]=[],rules:number[]=[]
    for(let i=0;i<3;i++) {
      const y=.27-i*.25,x=-.26
      ticks.push(x-.046,y-.01,.095,x-.005,y-.052,.095,x-.005,y-.052,.095,x+.078,y+.043,.095)
      rules.push(-.065,y-.006,.096,.29,y-.006,.096,-.065,y-.064,.096,.15,y-.064,.096)
    }
    lineSeg(sheet,rules,0x959d93);lineSeg(sheet,ticks,0x398680)
    // umbrella: eight scalloped radial translucent panels, spatially curved
    // from crown to rim. A single procedural geometry and instanced ribs
    // make the physical protective metaphor readable even on a phone.
    const canopy=new THREE.Group();canopy.name='insurance:canopy';rig.add(canopy)
    const radiusX=2.51,radiusZ=.79,panels=8,segs=ctx.mobile?32:64,rings=ctx.mobile?4:8
    const pos:number[]=[],idx:number[]=[],ribs:number[]=[],rim:number[]=[]
    const vertex=(r:number,a:number)=>{
      const scallop=1-.045*Math.pow(Math.sin(a*panels/2),2)
      const y=.59*Math.cos(r*Math.PI/2)-.035*r*r*Math.pow(Math.sin(a*panels/2),2)
      return new THREE.Vector3(radiusX*r*scallop*Math.cos(a),y,radiusZ*r*scallop*Math.sin(a))
    }
    for(let i=0;i<=rings;i++)for(let j=0;j<=segs;j++){
      // Tiny nonzero crown ring avoids a degenerate fan and makes finite normals.
      const v=vertex(Math.max(.0001,i/rings),j/segs*Math.PI*2);pos.push(v.x,v.y,v.z)
    }
    for(let i=0;i<rings;i++)for(let j=0;j<segs;j++){
      const a=i*(segs+1)+j,b=a+1,c=a+segs+1,d=c+1;idx.push(a,c,b,b,c,d)
    }
    const canopyGeo=new THREE.BufferGeometry();canopyGeo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));canopyGeo.setIndex(idx);canopyGeo.computeVertexNormals()
    const shade=mesh(canopy,canopyGeo,frosted);shade.castShadow=false;shade.receiveShadow=false;shade.renderOrder=3
    for(let i=0;i<panels;i++)for(let j=0;j<rings;j++){const a=i/panels*Math.PI*2,v=vertex(j/rings,a),q=vertex((j+1)/rings,a);ribs.push(v.x,v.y+.012,v.z,q.x,q.y+.012,q.z)}
    for(let j=0;j<segs;j++){const v=vertex(1,j/segs*Math.PI*2),q=vertex(1,(j+1)/segs*Math.PI*2);rim.push(v.x,v.y,v.z,q.x,q.y,q.z)}
    lineSeg(canopy,ribs,0x548c8c,.94);lineSeg(canopy,rim,0x205b5e)
    const stem=new THREE.Group();stem.name='insurance:umbrella-stem';rig.add(stem)
    cyl(stem,0,1.24,-.56,.039,1.88,bronze)
    const upper=rod(stem,new THREE.Vector3(0,2.17,-.56),new THREE.Vector3(0,2.48,-.10),.038,bronze);upper.name='insurance:hinge'
    cyl(stem,0,.321,-.56,.19,.08,slate)
    mesh(canopy,new THREE.SphereGeometry(.062,radial,8),bronze,0,.62,0)
    // A small brass shield medallion reinforces insurance without duplicating
    // finance imagery: beveled border + true emboss checkmark.
    const shield=new THREE.Group();shield.name='insurance:shield-emblem';shield.position.set(-.02,.22,.805);rig.add(shield)
    const shieldShape=new THREE.Shape();shieldShape.moveTo(-.135,.105);shieldShape.quadraticCurveTo(0,.16,.135,.105);shieldShape.lineTo(.116,-.034);shieldShape.quadraticCurveTo(.085,-.105,0,-.155);shieldShape.quadraticCurveTo(-.085,-.105,-.116,-.034);shieldShape.closePath()
    mesh(shield,new THREE.ExtrudeGeometry(shieldShape,{depth:.016,bevelEnabled:true,bevelSize:.012,bevelThickness:.008,bevelSegments:bevel,steps:1,curveSegments:ctx.mobile?4:8}),bronze)
    shield.scale.setScalar(.70)
    lineSeg(shield,[-.065,0,.028,-.013,-.051,.028,-.013,-.051,.028,.075,.047,.028],0x276d68)
    // Fit the complete opening arc inside the actual reserved artwork region.
    const scale=Math.min(w/5.60,h/3.42)
    group.scale.set(scale,scale,Math.min(scale,.58))
    group.position.set((minX+maxX)/2,(minY+maxY)/2-1.57*scale,.54)
    const phase=((ctx.seed>>>0)%4093)/4093*Math.PI*2
    const update=({time,motion}:AssetFrame)=>{
      const active=motion&&Number.isFinite(time),t=active?time*.78+phase:0
      const open=active?.91+.075*Math.sin(t):.96
      canopy.position.set(0,2.37+.055*(active?Math.cos(t):0),-.03)
      canopy.scale.set(open,.88+.12*open,open)
      canopy.rotation.z=active?.026*Math.sin(t*.72):0
      // Opening the flexible protective cover is observable, yet never
      // exposes a real insured person's data or purports to show a claim.
      policy.rotation.y=active?.05*Math.sin(t+.6):0
      shield.rotation.y=active?.15*Math.sin(t+.2):0
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset

export default insurance
