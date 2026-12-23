import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original miniature civilian airliner at an anonymous airport; no airline mark or weaponry. */
const aviation={
  kind:'theme',
  id:'aviation',
  title:'Aviation',
  create(ctx){
 if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:aviation'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return{group,update(){}}
    const scene=new THREE.Group();scene.rotation.x=.34;group.add(scene)
    const n=ctx.mobile?16:32,bevel=ctx.mobile?1:2
    const mat=(color:number,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const asphalt=mat(0x494e53,.94),concrete=mat(0xa7a59d,.90),wood=mat(0x856b53,.85)
    const enamel=new THREE.MeshPhysicalMaterial({color:0xf5f4ed,roughness:.32,clearcoat:.56,clearcoatRoughness:.35})
    const teal=mat(0x477f87,.32,.17),silver=mat(0xb8bdc0,.35,.75),steel=mat(0x747a7e,.37,.79)
    const black=mat(0x242a2b,.84),glass=new THREE.MeshPhysicalMaterial({color:0x253f4c,roughness:.18,metalness:.16,clearcoat:1})
    const cream=mat(0xf2e5b9,.74), yellow=mat(0xc9a85e,.65)
    const lightMat=new THREE.MeshStandardMaterial({color:0xd6e6d5,emissive:0xb4d7cd,emissiveIntensity:.42,roughness:.35})
    const redLight=new THREE.MeshStandardMaterial({color:0xb83e31,emissive:0x802317,emissiveIntensity:.38})
    const greenLight=new THREE.MeshStandardMaterial({color:0x318c72,emissive:0x248552,emissiveIntensity:.38})
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
    const inst=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,transforms:Array<[number,number,number,number?,number?,number?]>,name?:string)=>{
      const o=new THREE.InstancedMesh(g,m,transforms.length),dummy=new THREE.Object3D()
      for(let i=0;i<transforms.length;i++){
        const [x,y,z,rx=0,ry=0,rz=0]=transforms[i];dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)
      }
      o.castShadow=true;o.receiveShadow=true;if(name)o.name=name;p.add(o);return o
    }
    // Dimensional base with concrete apron and dark, inset runway.
    box(scene,0,.10,0,5.58,.20,2.76,.095,wood)
    box(scene,0,.222,0,5.47,.056,2.64,.026,concrete)
    box(scene,0,.257,-.02,5.24,.025,2.19,.012,asphalt)
    inst(scene,new THREE.BoxGeometry(.39,.009,.052),cream,Array.from({length:8},(_,i)=>[-2.24+i*.63,.275,-.02]),'aviation:centreline')
    inst(scene,new THREE.BoxGeometry(.038,.009,.33),cream,Array.from({length:10},(_,i)=>[i<5?-2.51+i*.107:2.51-(i-5)*.107,.275,i<5?-.77:.74]),'aviation:threshold')
    const shoulders:Array<[number,number,number]>= []
    for(const z of [-1.19,1.16])for(let i=0;i<10;i++)shoulders.push([-2.57+i*.57,.288,z])
    inst(scene,new THREE.CylinderGeometry(.029,.034,.032,8),lightMat,shoulders,'aviation:runway-lights')
    for(const z of [-1.07,1.03])box(scene,0,.277,z,5.12,.012,.025,.006,yellow)
    // Sculpted axisymmetric fuselage: slender aft cone, full cabin and a rounded nose.
    const aircraft=new THREE.Group();aircraft.name='aviation:civil-airliner';scene.add(aircraft)
    const profile=[ [0,-2.06],[.052,-1.97],[.15,-1.76],[.255,-1.36],[.315,-.92],[.332,-.55],[.335,1.02],[.325,1.29],[.29,1.49],[.218,1.69],[.135,1.84],[.06,1.92],[0,1.955] ]
    const fuselage=mesh(aircraft,new THREE.LatheGeometry(profile.map(([r,x])=>new THREE.Vector2(r,x)),n),enamel)
    fuselage.rotation.z=-Math.PI/2;fuselage.name='aviation:sculpted-fuselage'
    // The low teal belly pinstripe follows the curvature on both visible cabin sides.
    const stripes:Array<[number,number,number,number?,number?,number?]>=[]
    for(const s of [-1,1])for(let i=0;i<25;i++)stripes.push([-.94+i*.092,-.098,s*.316,s*.31,0,0])
    inst(aircraft,new RoundedBoxGeometry(.098,.019,.012,bevel,.004),teal,stripes,'aviation:pinstripe')
    // Properly separated cabin glazing: dark coves with rounded edges.
    const windows:Array<[number,number,number,number?,number?,number?]>=[]
    for(const s of [-1,1])for(let i=0;i<15;i++){
      const x=-.86+i*.14,r=x<-.55?.315+.017*(x+.86)/.31:.335
      windows.push([x,.107,s*Math.sqrt(r*r-.107*.107),-s*.32,0,0])
    }
    inst(aircraft,new RoundedBoxGeometry(.071,.091,.017,bevel,.018),glass,windows,'aviation:cabin-windows')
    // Four tapered cockpit panes on the narrowing shoulder; no flat printed cockpit.
    for(const side of [-1,1]){
      const panes=[{x:1.35,y:.109,z:side*.273,a:.25,b:.127,rz:-.10,ry:side*.17},{x:1.56,y:.105,z:side*.218,a:.184,b:.126,rz:-.19,ry:side*.36}]
      for(const p of panes){
        const pane=box(aircraft,p.x,p.y,p.z,p.a,p.b,.022,.024,glass)
        pane.rotation.set(-side*.46,p.ry,p.rz);pane.name='aviation:cockpit-glazing'
      }
    }
    // Each wing is a closed tapered airfoil: leading edge, crest, trailing edge and lower skin.
    function airfoil(rows:number[][]){
      const points:number[]=[]
      for(const [z,lead,trail,y,thick] of rows){
        points.push(lead,y,z,lead+(trail-lead)*.29,y+thick,z,trail,y,z,lead+(trail-lead)*.36,y-thick*.55,z)
      }
      const indices:number[]=[]
      for(let k=0;k<rows.length-1;k++)for(let j=0;j<4;j++){const a=4*k+j,b=4*k+(j+1)%4,c=a+4,d=b+4;indices.push(a,b,c,b,d,c)}
      const last=(rows.length-1)*4;indices.push(0,2,1,0,3,2,last,last+1,last+2,last,last+2,last+3)
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setIndex(indices);g.computeVertexNormals();return g
    }
    const wingRows=[[.26,.62,-.65,-.17,.079],[.89,.25,-.97,-.09,.057],[1.43,-.19,-1.19,-.015,.034],[1.58,-.30,-1.23,.035,.017]]
    const leftWing=mesh(aircraft,airfoil(wingRows),enamel);leftWing.name='aviation:left-wing'
    const rightWing=mesh(aircraft,airfoil(wingRows),enamel);rightWing.scale.z=-1;rightWing.name='aviation:right-wing'
    const tailRows=[[.06,-1.35,-1.99,.045,.045],[.54,-1.66,-2.15,.12,.026],[.72,-1.79,-2.19,.15,.012]]
    mesh(aircraft,airfoil(tailRows),enamel);mesh(aircraft,airfoil(tailRows),enamel).scale.z=-1
    // Vertical empennage is a tapered closed foil, painted an anonymous slate teal.
    const finRows=[[0,-1.29,-2.01,0,.071],[.48,-1.67,-2.06,0,.046],[.88,-1.83,-2.10,0,.019]]
    const vertical=mesh(aircraft,airfoil(finRows),teal,0,.205,0);vertical.rotation.x=-Math.PI/2;vertical.name='aviation:vertical-tail'
    for(const s of [-1,1]){
      // Swept winglets with small colored position lamps.
      const winglet=box(aircraft,-.82,.098,s*1.565,.56,.12,.035,.014,teal);winglet.rotation.z=.12
      mesh(aircraft,new THREE.SphereGeometry(.034,8,6),s===1?redLight:greenLight,-.33,.045,s*1.58)
    }
    // Twin nacelles are sculpted annular surfaces, with visibly recessed fan faces.
    const fans:THREE.Group[]=[]
    for(const s of [-1,1]){
      const engine=new THREE.Group();engine.name='aviation:turbofan';engine.position.set(.10,-.285,s*.66);aircraft.add(engine)
      const nacelleProfile=[[.122,-.37],[.17,-.27],[.197,-.12],[.192,.19],[.173,.33],[.132,.40],[.122,.35],[.119,.19],[.105,-.21]]
      const nacelle=mesh(engine,new THREE.LatheGeometry(nacelleProfile.map(([r,x])=>new THREE.Vector2(r,x)),n),silver)
      nacelle.rotation.z=-Math.PI/2
      const darkDisc=mesh(engine,new THREE.CylinderGeometry(.126,.126,.022,n),black,.312,0,0);darkDisc.rotation.z=-Math.PI/2
      const fan=new THREE.Group();fan.position.x=.33;engine.add(fan);fans.push(fan);fan.name='aviation:fan'
      const blades:Array<[number,number,number,number?,number?,number?]>=[]
      for(let j=0;j<12;j++){const a=j*Math.PI/6;blades.push([0,.073*Math.cos(a),.073*Math.sin(a),a,0,.22])}
      inst(fan,new RoundedBoxGeometry(.019,.081,.025,bevel,.008),steel,blades)
      const spinner=mesh(fan,new THREE.ConeGeometry(.041,.057,12),steel,.027,0,0);spinner.rotation.z=-Math.PI/2
      box(aircraft,.05,-.205,s*.59,.44,.21,.13,.032,enamel)
    }
    // Extended civilian tricycle landing gear, wheels on the tarmac.
    const tyres:Array<[number,number,number,number?,number?,number?]>=[]
    const hubs:Array<[number,number,number,number?,number?,number?]>=[]
    for(const [x,z] of [[1.13,0],[-.45,.26],[-.45,-.26]]){
      mesh(aircraft,new THREE.CylinderGeometry(.028,.035,.27,n),steel,x,-.357,z)
      box(aircraft,x,-.48,z,.19,.041,.14,.01,silver)
      for(const q of [-1,1]){
        tyres.push([x,-.504,z+q*.073,Math.PI/2]);hubs.push([x,-.504,z+q*.112,Math.PI/2])
      }
    }
    inst(aircraft,new THREE.CylinderGeometry(.087,.087,.073,n),black,tyres,'aviation:landing-tyres')
    inst(aircraft,new THREE.CylinderGeometry(.039,.039,.012,n),silver,hubs,'aviation:wheel-hubs')
    // All animated transforms stay inside a conservatively fitted bounding envelope.
    // Flatten depth so the front-facing host renderer retains its layer hierarchy.
    const scale=.88*Math.min(w/6.02,h/2.80)
    group.scale.set(scale,scale,Math.min(scale,.53))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-.83*scale,.56)
    const phase=((ctx.seed>>>0)%997)/997*Math.PI*2
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      aircraft.position.set(.21*Math.sin(t*.41+phase),.868,-.03)
      aircraft.rotation.y=.045*Math.sin(t*.37+phase)
      for(let i=0;i<fans.length;i++)fans[i].rotation.x=t*.83+phase+i*.42
      lightMat.emissiveIntensity=.37+.17*(.5+.5*Math.sin(t*.48+phase))
    }
    update({time:0,delta:0,motion:false})
    return{group,update}
  }
} satisfies ThemeAsset
export default aviation
