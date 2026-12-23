import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** An original, miniature cinema production set, with a real dolly and working slate.
 * No image assets, logos, or synthetic user information. All details are physical geometry. */
const filmmaking = {
  kind:'theme', id:'filmmaking', title:'Filmmaking',
  create(ctx) {
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group()
    group.name='theme:filmmaking'
    const width=ctx.bounds.maxX-ctx.bounds.minX, height=ctx.bounds.maxY-ctx.bounds.minY
    if (!(width>0&&height>0&&Number.isFinite(width+height))) return {group,update(){}}

    const rig=new THREE.Group();group.add(rig)
    const detail=ctx.mobile?1:2, n=ctx.mobile?12:24
    const mat=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const walnut=mat(0x5e4034,.72), floor=mat(0xb49b82,.83)
    const graphite=mat(0x262b2e,.55,.28), black=mat(0x171b1c,.68)
    const rubber=mat(0x252725,.91), steel=mat(0xaab4b5,.31,.72), brushed=mat(0x626d70,.43,.66)
    const brass=mat(0xc29263,.35,.66), cream=mat(0xe8dbc8,.73), matteWhite=mat(0xf2ecde,.7)
    const slate=mat(0x363c3e,.8), copper=mat(0xa35639,.45,.35)
    const optical=new THREE.MeshPhysicalMaterial({color:0x284c58,roughness:.22,metalness:.18,clearcoat:.88,clearcoatRoughness:.13})
    const sensor=mat(0x18454a,.34,.1)
    const diffuser=new THREE.MeshStandardMaterial({color:0xffe0ab,roughness:.72,emissive:0xffc78b,emissiveIntensity:.24})
    const rec=new THREE.MeshStandardMaterial({color:0xb9503e,roughness:.67,emissive:0xb64a31,emissiveIntensity:.12})
    const mesh=(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Object3D,w:number,h:number,d:number,r:number,m:THREE.Material,x=0,y=0,z=0)=>
      mesh(p,new RoundedBoxGeometry(w,h,d,detail,r),m,x,y,z)
    const cyl=(p:THREE.Object3D,r:number,len:number,m:THREE.Material,x:number,y:number,z:number,axis:'x'|'y'|'z'='y')=>{
      const o=mesh(p,new THREE.CylinderGeometry(r,r,len,n),m,x,y,z)
      if(axis==='x')o.rotation.z=Math.PI/2
      if(axis==='z')o.rotation.x=Math.PI/2
      return o
    }
    const bar=(p:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material)=>{
      const d=b.clone().sub(a),o=cyl(p,r,d.length(),m,0,0,0)
      o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())
      return o
    }
    type Pose={x:number;y:number;z:number;rx?:number;ry?:number;rz?:number;sx?:number;sy?:number;sz?:number}
    const inst=(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,poses:Pose[],name:string)=>{
      const o=new THREE.Object3D(),a=new THREE.InstancedMesh(g,m,poses.length)
      a.name=name;a.castShadow=true;a.receiveShadow=true
      poses.forEach((v,i)=>{o.position.set(v.x,v.y,v.z);o.rotation.set(v.rx??0,v.ry??0,v.rz??0);o.scale.set(v.sx??1,v.sy??1,v.sz??1);o.updateMatrix();a.setMatrixAt(i,o.matrix)})
      a.instanceMatrix.needsUpdate=true;a.computeBoundingBox();p.add(a);return a
    }

    // Weighted portable stage with visible floor seams and accurately spaced track ties.
    box(rig,5.28,.16,1.70,.045,walnut,0,.08,-.06)
    box(rig,5.15,.055,1.58,.014,floor,0,.18,-.06)
    const ties:Pose[]=[]
    for(let i=0;i<9;i++)ties.push({x:-2.27+i*.42,y:.25,z:.06})
    inst(rig,new THREE.BoxGeometry(.15,.045,.91),graphite,ties,'dolly-track-sleepers')
    const rail=-.58
    cyl(rig,.036,3.67,steel,rail,.306,-.34,'x')
    cyl(rig,.036,3.67,steel,rail,.306,.47,'x')

    // Four flanged wheels nest on the two track rails. The geared platform travels
    // along both rails, while a pan/tilt camera head stays mounted on its pedestal.
    const dolly=new THREE.Group();dolly.name='filmmaking:dolly';dolly.position.x=-1.04;rig.add(dolly)
    box(dolly,1.12,.14,.97,.034,graphite,0,.52,.06)
    box(dolly,.92,.055,.75,.018,brass,0,.615,.06)
    const wheels:Pose[]=[],hubs:Pose[]=[]
    for(const x of [-.40,.40])for(const z of [-.34,.47]){
      wheels.push({x,y:.406,z,rx:Math.PI/2})
      hubs.push({x,y:.406,z:z+(z>0?.047:-.047),rx:Math.PI/2})
    }
    inst(dolly,new THREE.CylinderGeometry(.13,.13,.08,n),rubber,wheels,'rail-wheels')
    inst(dolly,new THREE.CylinderGeometry(.083,.083,.028,n),steel,hubs,'rail-hubs')
    cyl(dolly,.22,.13,brushed,0,.69,.04)
    cyl(dolly,.105,.37,steel,0,.91,.04)
    cyl(dolly,.15,.09,graphite,0,1.12,.04)
    box(dolly,.78,.08,.52,.023,brushed,0,1.19,.04)
    // Handle and structural cross brace on dolly.
    bar(dolly,new THREE.Vector3(-.51,.57,-.34),new THREE.Vector3(-.79,.98,-.34),.027,brushed)
    bar(dolly,new THREE.Vector3(-.79,.98,-.34),new THREE.Vector3(-.79,.98,.06),.031,rubber)

    const cam=new THREE.Group();cam.name='cinema-camera';cam.position.set(0,1.23,.03);cam.rotation.y=-.28;dolly.add(cam)
    box(cam,1.06,.70,.74,.052,graphite,0,.36,-.06)
    box(cam,.86,.54,.085,.021,black,0,.36,.35)
    // Removable battery pack / mounting plate and exposed panel details.
    box(cam,.66,.56,.21,.025,black,-.07,.34,-.49)
    box(cam,.12,.37,.035,.008,brass,.46,.36,.36)
    const vents:Pose[]=[],screws:Pose[]=[]
    for(let i=0;i<6;i++)vents.push({x:.543,y:.48-i*.039,z:-.08,sx:1,sy:1,sz:1})
    for(const y of [.13,.60])for(const z of [-.28,.22])screws.push({x:.536,y,z,rz:Math.PI/2})
    inst(cam,new THREE.BoxGeometry(.018,.016,.25),black,vents,'body-cooling-grooves')
    inst(cam,new THREE.CylinderGeometry(.018,.018,.015,6),steel,screws,'captive-panel-screws')
    cyl(cam,.047,.025,rec,.54,.25,.21,'x')
    // Top handle has a real open aperture and rounded grip. Monitor leans into view.
    box(cam,.64,.08,.16,.016,brushed,0,.75,-.12)
    box(cam,.075,.19,.14,.014,graphite,-.27,.835,-.12)
    box(cam,.075,.19,.14,.014,graphite,.27,.835,-.12)
    box(cam,.62,.075,.16,.026,rubber,0,.947,-.12)
    box(cam,.05,.20,.08,.011,brushed,-.39,.82,.10)
    const monitor=new THREE.Group();monitor.position.set(-.43,.94,.10);monitor.rotation.z=.13;cam.add(monitor)
    box(monitor,.40,.278,.067,.025,graphite)
    box(monitor,.338,.218,.016,.006,sensor,0,0,.04)
    const guide:Pose[]=[]
    for(const x of [-.11,.11])for(const y of [-.068,.068]){
      guide.push({x,y,z:.052,sx:.08,sy:.011,sz:.006})
      guide.push({x,y:y*.90,z:.052,sx:.01,sy:.041,sz:.006})
    }
    inst(monitor,new THREE.BoxGeometry(1,1,1),cream,guide,'monitor-frame-guides')

    // Cylindrical cinema zoom with separately modeled barrel, grip ridges and
    // staggered focus/iris rings. Matte box leaves a physical central aperture.
    cyl(cam,.23,.13,brushed,0,.37,.43,'z')
    cyl(cam,.235,.32,black,0,.37,.61,'z')
    const focus=new THREE.Group();focus.name='filmmaking:focus';focus.position.set(0,.37,.77);cam.add(focus)
    cyl(focus,.25,.14,graphite,0,0,0,'z')
    cyl(focus,.22,.12,black,0,0,.117,'z')
    const ridges:Pose[]=[]
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16
      ridges.push({x:Math.cos(a)*.248,y:Math.sin(a)*.248,z:0,rz:a})
    }
    inst(focus,new THREE.BoxGeometry(.022,.033,.11),rubber,ridges,'focus-gear-ridges')
    const glass=cyl(focus,.174,.038,optical,0,0,.192,'z');glass.name='cinema-optical-front-element'
    const mattebox=new THREE.Group();mattebox.position.set(0,.37,.98);cam.add(mattebox)
    box(mattebox,.84,.095,.23,.017,graphite,0,.30)
    box(mattebox,.84,.095,.23,.017,graphite,0,-.30)
    box(mattebox,.095,.51,.23,.017,graphite,-.372,0)
    box(mattebox,.095,.51,.23,.017,graphite,.372,0)

    // A real Fresnel-inspired practical key light, visible support and barn doors.
    // Its panel material has only a steady, weak emissive tint (no light/shadow pass).
    const stand=new THREE.Group();stand.position.set(1.56,0,-.44);rig.add(stand)
    for(const a of [0,2*Math.PI/3,4*Math.PI/3]){
      const p=new THREE.Vector3(Math.cos(a)*.43,.24,Math.sin(a)*.43)
      bar(stand,new THREE.Vector3(0,.73,0),p,.023,brushed)
    }
    cyl(stand,.065,.85,graphite,0,.72,0)
    cyl(stand,.039,.79,steel,0,1.47,0)
    cyl(stand,.092,.105,brass,0,1.10,0)
    const light=new THREE.Group();light.position.set(0,1.89,0);light.rotation.set(-.17,-.26,0);stand.add(light)
    box(light,.85,.40,.38,.036,graphite)
    box(light,.75,.31,.035,.011,diffuser,0,0,.204)
    box(light,.85,.085,.24,.012,black,0,.19,.30).rotation.x=-.38
    box(light,.85,.085,.24,.012,black,0,-.19,.30).rotation.x=.38
    box(light,.085,.42,.23,.012,black,-.42,0,.30).rotation.y=.40
    box(light,.085,.42,.23,.012,black,.42,0,.30).rotation.y=-.40
    // Fine heat-dissipation ridges grouped into a single draw.
    const cooling:Pose[]=[]
    for(let i=0;i<7;i++)cooling.push({x:-.31+i*.102,y:.13,z:-.201})
    inst(light,new THREE.BoxGeometry(.042,.20,.026),brushed,cooling,'practical-cooling-fins')

    // A freestanding slate clapper, white painted inlays and abstract take-mark lines.
    const slateRig=new THREE.Group();slateRig.position.set(1.52,.27,.68);slateRig.rotation.set(.04,-.09,-.06);rig.add(slateRig)
    box(slateRig,1.34,.77,.075,.025,slate,0,.43,0)
    const lines:Pose[]=[]
    for(const y of [.15,.32,.49,.64]) lines.push({x:0,y,z:.04,sx:1.18,sy:.012,sz:.008})
    for(const x of [-.26,.30])lines.push({x,y:.40,z:.04,sx:.01,sy:.45,sz:.008})
    for(let i=0;i<5;i++)lines.push({x:-.46+.19*i,y:.70,z:.04,sx:.10,sy:.024,sz:.008})
    inst(slateRig,new THREE.BoxGeometry(1,1,1),cream,lines,'slate-take-markings')
    box(slateRig,1.34,.17,.10,.018,black,0,.855,.01)
    const stripes:Pose[]=[]
    for(let i=0;i<6;i++)stripes.push({x:-.53+.206*i,y:.855,z:.067,rz:-.47})
    inst(slateRig,new THREE.BoxGeometry(.085,.17,.009),matteWhite,stripes,'slate-fixed-chevron-inlays')
    const clap=new THREE.Group();clap.name='filmmaking:clapper';clap.position.set(-.60,.95,.01);slateRig.add(clap)
    box(clap,1.32,.16,.10,.019,black,.60,.08,0)
    const movingStripes:Pose[]=[]
    for(let i=0;i<6;i++)movingStripes.push({x:.07+.206*i,y:.081,z:.057,rz:-.47})
    inst(clap,new THREE.BoxGeometry(.085,.16,.009),matteWhite,movingStripes,'slate-moving-chevron-inlays')
    cyl(clap,.044,.026,steel,0,.028,.067,'z')

    const phase=((ctx.seed>>>0)*.61803398875%1)*Math.PI*2
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      // Slow precise dolly travel; small focus adjustments with no flashing.
      dolly.position.x=-1.04+.24*Math.sin(t*.48+phase)
      focus.position.z=.77+.019*Math.sin(t*.65+phase)
      // An opening and a deliberate closure of the hinged slate over a long interval.
      const s=(Math.sin(t*.79+phase)+1)*.5
      clap.rotation.z=.44*(s*s*(3-2*s))
    }

    // Physical 5.28-wide stage plus tiny details and the raised clapper/light are
    // fitted to the shared reserved artwork box. Keep depth compression on small cards.
    const scale=.95*Math.min(width/5.48,height/2.58)
    group.scale.set(scale,scale,Math.min(scale,.46))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.23*scale,.53)
    update({time:0,delta:0,motion:false})
    // Reachable geometry/material/instances get disposed by the core.
    return {group,update}
  },
} satisfies ThemeAsset

export default filmmaking
