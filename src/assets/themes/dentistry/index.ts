import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Patient-free miniature dental studio: ceramic teaching model and equipment only. */
const dentistry = {
  kind: 'theme', id: 'dentistry', title: 'Dentistry',
  create(ctx) {
    if(ctx.mode==='front')return createFront(ctx)
    const group = new THREE.Group(); group.name = 'theme:dentistry'
    const width = ctx.bounds.maxX - ctx.bounds.minX, height = ctx.bounds.maxY - ctx.bounds.minY
    if (!(width > 0 && height > 0 && Number.isFinite(width+height))) return {group, update() {}}
    const rig = new THREE.Group(); group.add(rig)
    const seg = ctx.mobile ? 12 : 24, rounding = ctx.mobile ? 1 : 2
    const enamel = new THREE.MeshPhysicalMaterial({color:0xecebe0,roughness:.36,clearcoat:.35,clearcoatRoughness:.28})
    const ivory = new THREE.MeshPhysicalMaterial({color:0xffefd8,roughness:.26,clearcoat:.52,clearcoatRoughness:.30})
    const alloy = new THREE.MeshStandardMaterial({color:0xb9c3c4,metalness:.70,roughness:.28})
    const shadowAlloy = new THREE.MeshStandardMaterial({color:0x52676b,metalness:.45,roughness:.47})
    const teal = new THREE.MeshPhysicalMaterial({color:0x3d777b,roughness:.63,clearcoat:.13})
    const piping = new THREE.MeshStandardMaterial({color:0x24535a,roughness:.69})
    const slate = new THREE.MeshStandardMaterial({color:0x394b54,roughness:.65})
    const matte = new THREE.MeshStandardMaterial({color:0xc9d9d5,roughness:.76})
    const brass = new THREE.MeshStandardMaterial({color:0xc6a16b,metalness:.45,roughness:.4})
    const optic = new THREE.MeshPhysicalMaterial({color:0xf8f9ed,roughness:.20,metalness:.1,emissive:0xe6f4df,emissiveIntensity:.48,clearcoat:.6})
    const mirrorGlass = new THREE.MeshPhysicalMaterial({color:0xc7e2ed,roughness:.12,metalness:.62,clearcoat:1})
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(a,b,c,rounding,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,h:number,m:THREE.Material,r2=r)=>
      mesh(p,new THREE.CylinderGeometry(r,r2,h,seg),m,x,y,z)
    const tube=(p:THREE.Group,pts:number[][],r:number,m:THREE.Material)=>
      mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(v=>new THREE.Vector3(v[0],v[1],v[2]))),ctx.mobile?20:36,r,ctx.mobile?6:9,false),m)
    const beam=(p:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material)=>{
      const o=mesh(p,new THREE.CylinderGeometry(r,r,a.distanceTo(b),seg),m)
      o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());return o
    }
    const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)

    // Two-tone clinical worktop and recessed gold trim.
    box(rig,0,.10,0,5.35,.20,1.65,.065,slate)
    box(rig,0,.235,0,5.36,.075,1.66,.030,enamel)
    box(rig,0,.164,.831,5.02,.026,.023,.009,brass)

    // Chair: recognizable hydraulic lift, split articulated shell and real rounded cushions.
    const chair=new THREE.Group();chair.position.set(-1.16,.28,-.02);rig.add(chair)
    box(chair,-.03,.07,0,2.24,.14,.85,.069,enamel)
    cyl(chair,.10,.24,0,.25,.31,shadowAlloy,.30)
    cyl(chair,.10,.43,0,.15,.27,alloy)
    box(chair,.06,.56,0,.91,.15,.63,.074,enamel)
    // Horizontal seat, sloped foot piece and reclining head/back piece.
    box(chair,-.03,.69,.005,1.02,.23,.70,.10,piping)
    box(chair,-.03,.73,.005,.99,.21,.68,.10,teal)
    const leg=new THREE.Group();leg.position.set(-.49,.72,0);leg.rotation.z=.22;chair.add(leg)
    box(leg,-.49,-.035,0,1.01,.16,.61,.069,enamel)
    box(leg,-.48,.07,0,.97,.17,.60,.076,teal)
    const recline=new THREE.Group();recline.position.set(.49,.72,0);recline.rotation.z=.64;chair.add(recline)
    box(recline,.48,-.033,0,1.02,.17,.68,.073,enamel)
    box(recline,.47,.095,0,1.01,.20,.66,.092,teal)
    box(recline,1.12,.01,0,.29,.11,.38,.042,alloy)
    box(recline,1.24,.075,0,.41,.22,.51,.10,teal)
    for(const z of [-.39,.39]){
      tube(chair,[[.29,.73,z],[.18,.94,z],[-.17,.98,z],[-.40,.90,z]],.041,alloy)
      box(chair,-.12,.98,z,.48,.091,.16,.045,piping)
    }

    // Articulated overhead surgical/exam lamp, shaped white enclosure, warm-neutral optic and hinge.
    const post=new THREE.Group();post.position.set(-.96,.28,-.59);rig.add(post)
    cyl(post,0,.065,0,.22,.13,enamel)
    cyl(post,0,.86,0,.065,1.59,alloy)
    cyl(post,0,1.69,0,.122,.14,shadowAlloy)
    const lampArm=new THREE.Group();lampArm.position.set(0,1.69,0);post.add(lampArm)
    beam(lampArm,v(0,0,0),v(.79,.23,.04),.064,enamel)
    mesh(lampArm,new THREE.SphereGeometry(.101,seg,9),alloy,.79,.23,.04)
    beam(lampArm,v(.79,.23,.04),v(1.34,.05,.36),.058,enamel)
    const lamp=new THREE.Group();lamp.name='dentistry:exam-lamp';lamp.position.set(1.34,.05,.36);lamp.rotation.x=.34;lampArm.add(lamp)
    box(lamp,0,0,0,.69,.20,.41,.097,enamel)
    box(lamp,0,-.093,.030,.54,.066,.32,.027,optic)
    for(const x of [-.19,0,.19])box(lamp,x,-.129,.03,.136,.012,.22,.005,optic)
    tube(lamp,[[-.33,0,-.08],[-.43,.03,-.06],[-.43,.10,.06],[-.32,.10,.11]],.031,alloy)

    // Separate neutral ceramic teaching arch on a clean turntable, without anatomy or personal data.
    const pedestal=new THREE.Group();pedestal.position.set(1.62,.28,.04);rig.add(pedestal)
    cyl(pedestal,0,.07,0,.79,.14,shadowAlloy)
    cyl(pedestal,0,.17,0,.72,.10,enamel)
    const model=new THREE.Group();model.name='dentistry:teaching-model';model.position.y=.22;pedestal.add(model)
    box(model,0,.07,0,1.36,.14,1.04,.085,matte)
    // Procedural closed ceramic crown: ring profiles narrowing at the gumless display base,
    // ridged occlusal top with four low lobes. Indexed smooth geometry, no copied assets.
    function crownGeometry(){
      const rings = [[0,.44],[.15,.70],[.45,1],[.73,.98],[.88,.78],[1,.40],[1.01,.001]]
      const around=ctx.mobile?16:28;const pos:number[]=[],idx:number[]=[]
      for(let j=0;j<rings.length;j++){
        const [y,radius]=rings[j]
        for(let i=0;i<=around;i++){
          const a=2*Math.PI*i/around
          const lobe=1+.075*Math.cos(4*a)
          const cap=j>=3?.07*Math.cos(4*a)*(j===5?.45:1):0
          pos.push(Math.cos(a)*radius*lobe*.21,(y+cap)*.36,Math.sin(a)*radius*lobe*.18)
        }
      }
      for(let j=0;j<rings.length-1;j++)for(let i=0;i<around;i++){
        const a=j*(around+1)+i,b=a+around+1
        idx.push(a,b,a+1,a+1,b,b+1)
      }
      const center=pos.length/3;pos.push(0,0,0);for(let i=0;i<around;i++)idx.push(center,i,i+1)
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
    }
    const crown=crownGeometry()
    for(let i=0;i<7;i++){
      const a=Math.PI*(.13+.74*i/6)
      const x=.49*Math.cos(a),z=.45*Math.sin(a)-.16
      const tooth=mesh(model,crown,ivory,x,.14,z)
      const size=i===3?.73:(i===2||i===4?.86:1)
      tooth.scale.set(size,1+(i%2)*.055,size);tooth.rotation.y=a-Math.PI/2
    }
    // Large isolated crown on its own specimen mount, with precision mirror.
    cyl(pedestal,.05,.31,-.36,.19,.27,slate)
    cyl(pedestal,.05,.46,-.36,.135,.07,brass)
    const specimen=mesh(pedestal,crown,ivory,.05,.53,-.36);specimen.scale.set(1.35,1.48,1.35)
    specimen.name='dentistry:crown'
    // Instrument holder beside teaching model: genuine round dental mirror and compact handpiece.
    const tools=new THREE.Group();tools.position.set(1.63,.28,.63);rig.add(tools)
    box(tools,0,.07,0,1.43,.13,.30,.052,matte)
    const mirror=new THREE.Group();mirror.position.set(-.23,.13,.015);mirror.rotation.z=.40;tools.add(mirror)
    cyl(mirror,0,.28,0,.039,.56,shadowAlloy)
    cyl(mirror,0,.27,0,.046,.22,alloy)
    tube(mirror,[[0,.56,0],[0,.65,.03],[.07,.70,.08]],.026,alloy)
    const disc=mesh(mirror,new THREE.CylinderGeometry(.135,.135,.035,seg),alloy,.07,.75,.09);disc.rotation.x=Math.PI/2
    const reflect=mesh(mirror,new THREE.CylinderGeometry(.112,.112,.011,seg),mirrorGlass,.07,.75,.113);reflect.rotation.x=Math.PI/2
    const handpiece=new THREE.Group();handpiece.position.set(.32,.13,0);handpiece.rotation.z=-.33;tools.add(handpiece)
    cyl(handpiece,0,.26,0,.059,.52,alloy,.079)
    cyl(handpiece,0,.24,0,.066,.24,shadowAlloy)
    tube(handpiece,[[0,.52,0],[0,.64,0],[.10,.69,0]],.044,alloy)
    const head=cyl(handpiece,.112,.71,0,.072,.10,alloy);head.rotation.z=-Math.PI/2

    // Entire rig fits the reserved artwork region, including bounded lamp/model animation.
    const scale=Math.min(width/5.88,height/2.78)
    group.scale.set(scale,scale,Math.min(scale,.53))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.26*scale,.55)
    const seedPhase=((ctx.seed>>>0)%2003)/2003*2*Math.PI
    const update=({time,motion}:AssetFrame)=>{
      const t=motion&&Number.isFinite(time)?time:0
      model.rotation.y=.16*Math.sin(t*.72+seedPhase)
      specimen.rotation.y=.32*Math.sin(t*.83+seedPhase)
      lampArm.rotation.y=.055*Math.sin(t*.65+seedPhase)
      optic.emissiveIntensity=.43+.075*Math.sin(t*.78+seedPhase)
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset

export default dentistry
