import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original miniature recording studio. No audio, brand marks, or copyrighted score. */
const music = {
  kind: 'theme',
  id: 'music',
  title: 'Music',
  create(ctx) {
    if(ctx.mode==="front")return frontC("music",ctx)
    const group=new THREE.Group();group.name='theme:music'
    const b=ctx.bounds,w=b.maxX-b.minX,h=b.maxY-b.minY
    if (!(w>0&&h>0&&Number.isFinite(w+h))) return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const seg=ctx.mobile?16:32,round=ctx.mobile?1:2
    const material=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const walnut=material(0x543629,.48), maple=material(0xd29a55,.42), mahogany=material(0x854829,.45)
    const ivory=material(0xf6eed8,.44), ebony=material(0x212326,.56), brass=material(0xbb9567,.36,.7)
    const slate=material(0x374140,.61), rubber=material(0x272b2b,.87), paper=material(0xf0e7c9,.87)
    const charcoal=material(0x454941,.76), chrome=material(0x8c9aa0,.29,.8), sage=material(0x729d94,.56)
    const screen=material(0x203b3b,.46), glow=new THREE.MeshStandardMaterial({color:0x8ed2b4,emissive:0x408a61,emissiveIntensity:.21,roughness:.65})
    function add(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material|THREE.Material[],x=0,y=0,z=0){
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,bb:number,c:number,r:number,m:THREE.Material)=>
      add(p,new RoundedBoxGeometry(a,bb,c,round,r),m,x,y,z)
    const axial=(p:THREE.Group,x:number,y:number,z:number,r:number,d:number,m:THREE.Material,other=r)=>{
      const o=add(p,new THREE.CylinderGeometry(r,other,d,seg),m,x,y,z);o.rotation.x=Math.PI/2;return o
    }
    const torus=(p:THREE.Group,x:number,y:number,z:number,r:number,t:number,m:THREE.Material)=>
      add(p,new THREE.TorusGeometry(r,t,ctx.mobile?5:9,seg),m,x,y,z)
    function line(p:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material) {
      const d=b.clone().sub(a),o=add(p,new THREE.CylinderGeometry(r,r,d.length(),ctx.mobile?5:8),m)
      o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o
    }
    box(rig,0,.10,0,5.42,.2,1.66,.06,walnut)
    box(rig,0,.215,0,5.39,.058,1.61,.022,maple)
    box(rig,0,.147,.81,5.18,.026,.031,.01,brass)

    // Real keyboard case, 14 white keys and ten chromatic black keys.
    const piano=new THREE.Group();piano.name='music:keyboard';piano.position.set(-1.02,.62,.24);piano.rotation.x=.23;rig.add(piano)
    box(piano,0,-.205,0,3.14,.39,1.1,.08,walnut)
    box(piano,0,.008,-.08,3.05,.105,1.05,.04,slate)
    box(piano,0,.09,-.45,2.8,.108,.25,.022,ebony)
    const white=new THREE.InstancedMesh(new RoundedBoxGeometry(.196,.087,.76,round,.015),ivory,14)
    const black=new THREE.InstancedMesh(new RoundedBoxGeometry(.126,.12,.435,round,.019),ebony,10)
    white.name='music:white-keys';black.name='music:black-keys';white.castShadow=true;black.castShadow=true;white.receiveShadow=true;black.receiveShadow=true
    piano.add(white,black)
    const whiteX=Array.from({length:14},(_,n)=>(n-6.5)*.207)
    const blackX=Array.from({length:2},(_,oct)=>[0,1,3,4,5].map(i=>(oct*7+i-6)*.207)).flat()
    const scratch=new THREE.Object3D()
    const seed=(ctx.seed>>>0)%877,phase=seed*.013
    // Thin felt key stop and brass controls.
    box(piano,0,.066,-.28,2.83,.028,.022,.007,charcoal)
    for(let i=0;i<3;i++) {
      const k=add(piano,new THREE.CylinderGeometry(.055,.061,.067,seg),brass,-1.24+i*.16,.172,-.44)
      k.rotation.y=.16*i
    }
    box(piano,.75,.151,-.45,.64,.03,.16,.012,screen)
    const meters=new THREE.InstancedMesh(new THREE.BoxGeometry(.032,.02,.055),glow,8);meters.name='music:meters'
    meters.castShadow=false;piano.add(meters)

    // Studio monitor with recessed woofer, cone and central tweeter; rear of desk.
    const speaker=new THREE.Group();speaker.position.set(-2.04,.76,-.5);speaker.rotation.y=.15;rig.add(speaker)
    box(speaker,0,0,0,1.04,1.0,.60,.074,charcoal)
    box(speaker,0,0,.295,.943,.93,.031,.052,ebony)
    axial(speaker,0,-.13,.328,.304,.033,rubber)
    torus(speaker,0,-.13,.36,.261,.025,slate)
    axial(speaker,0,-.13,.37,.214,.052,slate,.202)
    axial(speaker,0,-.13,.403,.096,.026,ebony,.071)
    axial(speaker,0,.30,.324,.12,.033,brass)
    axial(speaker,0,.30,.348,.080,.018,ebony)
    box(speaker,.33,-.41,.32,.061,.021,.02,.007,glow)

    // Abstract visual metronome diagram, no conventional melody or protected score.
    const sheet=new THREE.Group();sheet.position.set(-.68,1.02,-.45);sheet.rotation.x=-.11;rig.add(sheet)
    box(sheet,0,.26,0,1.25,.76,.078,.049,walnut)
    box(sheet,0,.265,.045,1.15,.68,.023,.022,paper)
    const rules=new THREE.InstancedMesh(new THREE.BoxGeometry(.92,.008,.01),charcoal,8)
    const dots=new THREE.InstancedMesh(new THREE.SphereGeometry(.028,ctx.mobile?8:12,6),sage,8)
    for(let i=0;i<8;i++){
      scratch.position.set(0,.10+Math.floor(i/4)*.29+(i%4)*.055,.062);scratch.rotation.set(0,0,0);scratch.updateMatrix();rules.setMatrixAt(i,scratch.matrix)
      scratch.position.set(-.40+i*.108,.13+(i%4)*.035+(i%2)*.19,.073);scratch.scale.set(1.3,.8,.23);scratch.updateMatrix();dots.setMatrixAt(i,scratch.matrix);scratch.scale.setScalar(1)
    }
    sheet.add(rules,dots);rules.instanceMatrix.needsUpdate=true;dots.instanceMatrix.needsUpdate=true

    // Acoustic guitar: custom curved outline, genuinely cut soundhole, lacquered wood.
    const guitar=new THREE.Group();guitar.name='music:guitar';guitar.position.set(1.50,.39,-.05);guitar.rotation.z=-.19;guitar.rotation.y=-.09;rig.add(guitar)
    const outline=new THREE.Shape();outline.moveTo(0,1.12)
    outline.bezierCurveTo(-.31,1.16,-.55,.98,-.47,.72)
    outline.bezierCurveTo(-.43,.57,-.40,.53,-.58,.34)
    outline.bezierCurveTo(-.94,-.04,-.68,-.47,0,-.48)
    outline.bezierCurveTo(.68,-.47,.94,-.04,.58,.34)
    outline.bezierCurveTo(.40,.53,.43,.57,.47,.72)
    outline.bezierCurveTo(.55,.98,.31,1.16,0,1.12)
    const cut=new THREE.Path();cut.absarc(0,.57,.177,0,2*Math.PI,true);outline.holes.push(cut)
    const bodyGeom=new THREE.ExtrudeGeometry(outline,{depth:.26,steps:1,bevelEnabled:true,bevelSegments:ctx.mobile?1:2,bevelThickness:.032,bevelSize:.029,curveSegments:ctx.mobile?11:21})
    const body=add(guitar,bodyGeom,[maple,mahogany],0,.51,-.16)
    // Recessed dark back inside the open soundhole, not a painted face.
    axial(guitar,0,1.08,-.133,.192,.018,ebony)
    torus(guitar,0,1.08,.12,.189,.015,walnut)
    torus(guitar,0,1.08,.124,.211,.008,brass)
    box(guitar,0,.70,.142,.48,.10,.07,.03,walnut)
    box(guitar,0,.712,.191,.345,.018,.025,.006,ivory)
    box(guitar,0,1.67,-.01,.26,1.36,.19,.043,mahogany)
    box(guitar,0,1.67,.11,.23,1.36,.039,.014,ebony)
    box(guitar,0,2.40,0,.34,.46,.19,.075,mahogany)
    box(guitar,0,2.15,.146,.252,.047,.043,.01,ivory)
    const frets=new THREE.InstancedMesh(new THREE.BoxGeometry(.225,.014,.021),chrome,10)
    for(let i=0;i<10;i++){scratch.position.set(0,1.22+i*.095,.145);scratch.rotation.set(0,0,0);scratch.scale.setScalar(1);scratch.updateMatrix();frets.setMatrixAt(i,scratch.matrix)}
    guitar.add(frets);frets.instanceMatrix.needsUpdate=true
    const strings=new THREE.InstancedMesh(new THREE.CylinderGeometry(.007,.007,1.42,5),chrome,6);strings.name='music:guitar-strings'
    for(let i=0;i<6;i++){
      scratch.position.set((i-2.5)*.039,1.43,.211);scratch.rotation.set(0,0,0);scratch.updateMatrix();strings.setMatrixAt(i,scratch.matrix)
    }
    guitar.add(strings);strings.instanceMatrix.needsUpdate=true
    for(let i=0;i<3;i++){
      const y=2.27+i*.125
      for(const side of [-1,1]){
        axial(guitar,side*.186,y,.03,.031,.088,chrome)
        box(guitar,side*.237,y,.02,.091,.067,.073,.026,ivory)
      }
    }
    const stand= new THREE.Group();stand.position.set(1.50,.22,-.03);rig.add(stand)
    for(const side of [-1,1])line(stand,new THREE.Vector3(side*.42,.03,.40),new THREE.Vector3(side*.23,.22,-.15),.032,rubber)
    line(stand,new THREE.Vector3(0,.02,-.53),new THREE.Vector3(0,.52,-.18),.045,rubber)

    // Bound uniformly from true rest geometry then allow margin for bounded key movement.
    const fit=new THREE.Box3().setFromObject(rig,true),sz=fit.getSize(new THREE.Vector3()),center=fit.getCenter(new THREE.Vector3())
    const scale=Math.min(w/(sz.x+.35),h/(sz.y+.38))
    group.scale.set(scale,scale,Math.min(scale,.52))
    group.position.set((b.minX+b.maxX)/2-center.x*scale,(b.minY+b.maxY)/2-center.y*scale,.54)
    let last=0
    function update({time,motion}:AssetFrame){
      if(motion&&Number.isFinite(time))last=time
      const t=last*.78+phase
      for(let i=0;i<14;i++){
        const press=.022*Math.pow(Math.max(0,Math.sin(t*1.9-i*.73)),8)
        scratch.position.set(whiteX[i],.102-press,.10);scratch.scale.setScalar(1);scratch.rotation.set(0,0,0);scratch.updateMatrix();white.setMatrixAt(i,scratch.matrix)
      }
      for(let i=0;i<10;i++){
        const press=.025*Math.pow(Math.max(0,Math.sin(t*1.6+i*.9)),9)
        scratch.position.set(blackX[i],.181-press,-.066);scratch.updateMatrix();black.setMatrixAt(i,scratch.matrix)
      }
      for(let i=0;i<8;i++){
        const length=.3+.7*(.5+.5*Math.sin(t*2.15+i*.83))
        scratch.position.set(.47+i*.065,.174,-.45);scratch.scale.set(1,1,length);scratch.updateMatrix();meters.setMatrixAt(i,scratch.matrix)
      }
      white.instanceMatrix.needsUpdate=true;black.instanceMatrix.needsUpdate=true;meters.instanceMatrix.needsUpdate=true
      white.computeBoundingBox();black.computeBoundingBox();meters.computeBoundingBox()
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default music
