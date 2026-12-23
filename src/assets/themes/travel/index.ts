import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** A miniature fictional travel planner, entirely original geometry; no actual tickets or data. */
const travel = {
  kind:'theme',
  id:'travel',
  title:'Travel',
  create(ctx) {
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:travel'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return{group,update(){}}
    const scene=new THREE.Group();group.add(scene)
    const n=ctx.mobile?12:24,bevel=ctx.mobile?1:2
    const mat=(c:number,r=.70,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m})
    const wood=mat(0xa97b4a,.87), ivory=mat(0xf1e4ca,.78), trim=mat(0xbb925a,.34,.76)
    const teal=mat(0x446d70,.45), dark=mat(0x263d42,.75), silver=mat(0x9ea5a2,.29,.86)
    const caseRib=mat(0x61898b,.54), rubber=mat(0x292d2e,.96), leather=mat(0x735044,.86)
    const globeBlue=new THREE.MeshPhysicalMaterial({color:0x527f94,roughness:.57,clearcoat:.28,clearcoatRoughness:.44})
    // Spherical relief colors are per-vertex.
    const cream=mat(0xeee3c8,.91), burgundy=mat(0x743b4b,.82), muted=mat(0xa59383,.75)
    const routeMat=new THREE.MeshBasicMaterial({color:0xffd17a})
    const beadMat=new THREE.MeshPhysicalMaterial({color:0xc05639,roughness:.4,clearcoat:.35})
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,H:number,m:THREE.Material)=>
      mesh(p,new THREE.CylinderGeometry(r,r,H,n),m,x,y,z)
    // A layered walnut-and-linen traveling display platform.
    box(scene,0,.16,0,5.30,.30,1.75,.08,wood)
    box(scene,0,.325,.025,5.14,.045,1.59,.018,ivory)
    box(scene,0,.16,.885,4.96,.035,.02,.009,trim)
    // Molded luggage shell: rounded front/rear halves, equatorial zipper and raised ribs.
    const luggage=new THREE.Group();luggage.name='travel:luggage';luggage.position.set(-1.68,.36,-.06);scene.add(luggage)
    box(luggage,0,.75,-.18,1.38,1.28,.51,.15,teal)
    box(luggage,0,.75,.20,1.38,1.28,.30,.14,teal)
    box(luggage,0,.74,.035,1.395,1.25,.068,.13,dark)
    const ribs=new THREE.InstancedMesh(new RoundedBoxGeometry(.075,.96,.055,bevel,.026),caseRib,7)
    const dummy=new THREE.Object3D();for(let j=0;j<7;j++){dummy.position.set(-.48+j*.16,.75,.372);dummy.updateMatrix();ribs.setMatrixAt(j,dummy.matrix)}
    ribs.castShadow=true;ribs.receiveShadow=true;luggage.add(ribs)
    for(const x of [-.53,.53]){
      box(luggage,x,.113,.17,.23,.22,.22,.046,dark)
      const wheel=cyl(luggage,x,.105,.24,.12,.108,rubber);wheel.rotation.x=Math.PI/2
      const hub=cyl(luggage,x,.105,.309,.056,.015,silver);hub.rotation.x=Math.PI/2
    }
    const sideHandle=mesh(luggage,new THREE.TorusGeometry(.11,.025,ctx.mobile?5:8,n,Math.PI),dark,.695,.82,.04);sideHandle.rotation.y=Math.PI/2
    // Twin telescoping rails extend through fixed guide sockets into a fitted grip.
    const grip=new THREE.Group();grip.name='travel:telescoping-handle';grip.position.set(0,1.40,-.04);luggage.add(grip)
    for(const x of [-.33,.33]){
      box(luggage,x,1.39,-.04,.14,.12,.16,.025,dark)
      cyl(grip,x,.21,0,.038,.47,silver)
    }
    box(grip,0,.435,0,.80,.115,.145,.044,dark)
    box(luggage,-.32,.96,.411,.30,.22,.038,.025,leather)
    box(luggage,-.32,.99,.436,.22,.040,.018,.004,trim)
    // Miniature stylised globe on a brass spindle. Spherical relief land shapes are
    // manually modelled schematic continents; the atlas is intentionally fictional.
    const atlas=new THREE.Group();atlas.name='travel:atlas';atlas.position.set(.12,.37,-.05);scene.add(atlas)
    cyl(atlas,0,.06,0,.62,.12,trim)
    cyl(atlas,0,.20,0,.21,.19,trim)
    const orbitStand=mesh(atlas,new THREE.TorusGeometry(.79,.027,ctx.mobile?5:8,ctx.mobile?40:72),trim,0,1.08,0);orbitStand.rotation.z=.22
    const globe=new THREE.Group();globe.name='travel:globe';globe.position.set(0,1.08,0);globe.rotation.z=-.20;atlas.add(globe)
    const globeRadius=.72
    mesh(globe,new THREE.SphereGeometry(globeRadius,ctx.mobile?24:40,ctx.mobile?16:28),globeBlue)
    function vector(lon:number,lat:number,r:number){
      const a=lon*Math.PI/180,b=lat*Math.PI/180
      return new THREE.Vector3(r*Math.cos(b)*Math.sin(a),r*Math.sin(b),r*Math.cos(b)*Math.cos(a))
    }
    // Spherical tessellation triangulates each stylised region, avoiding a planar decal.
    const regions=[
      [[-160,59],[-129,70],[-105,58],[-85,49],[-60,32],[-86,15],[-108,27],[-127,43]],
      [[-82,12],[-64,8],[-48,-10],[-52,-33],[-69,-52],[-77,-30],[-79,-8]],
      [[-12,54],[18,63],[36,52],[22,37],[8,29],[-10,39]],
      [[-14,31],[26,34],[43,9],[29,-24],[10,-35],[-1,-9]],
      [[30,52],[66,69],[110,67],[155,49],[135,28],[106,12],[82,7],[63,28],[46,25]],
      [[99,-7],[125,-11],[153,-24],[145,-39],[117,-35],[106,-21]],
      [[-35,77],[-15,68],[-26,57],[-43,65]]
    ] as const
    const coords:number[]=[],colors:number[]=[],a=new THREE.Color(0x9fba87),b=new THREE.Color(0xd7c797)
    for(let i=0;i<regions.length;i++){
      const poly=regions[i], l=poly.reduce((s,p)=>s+p[0],0)/poly.length,p=poly.reduce((s,q)=>s+q[1],0)/poly.length
      // Subdivide each fan triangle for actual spherical-curvature relief.
      for(let j=0;j<poly.length;j++){
        const q=poly[j], k=poly[(j+1)%poly.length], count=ctx.mobile?3:5
        const emit=(s:number,t:number)=>{const lon=l+(q[0]-l)*s+(k[0]-l)*t,lat=p+(q[1]-p)*s+(k[1]-p)*t;const v=vector(lon,lat,.729);coords.push(v.x,v.y,v.z);const col=i===1||i===5?b:a;colors.push(col.r,col.g,col.b)}
        for(let u=0;u<count;u++)for(let v=0;v<count-u;v++){
          emit(u/count,v/count);emit((u+1)/count,v/count);emit(u/count,(v+1)/count)
          if(u+v<count-1){emit((u+1)/count,v/count);emit((u+1)/count,(v+1)/count);emit(u/count,(v+1)/count)}
        }
      }
    }
    const landGeo=new THREE.BufferGeometry();landGeo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3))
    landGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));landGeo.computeVertexNormals()
    mesh(globe,landGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,side:THREE.DoubleSide}))
    // Elegant graticule and fictional arc, with the route point moving along its actual curve.
    const lines:number[]=[]
    for(const lat of [-45,0,45])for(let i=0;i<48;i++){
      const u=vector(i*7.5,lat,.735),v=vector((i+1)*7.5,lat,.735);lines.push(...u.toArray(),...v.toArray())
    }
    const lineGeo=new THREE.BufferGeometry();lineGeo.setAttribute('position',new THREE.Float32BufferAttribute(lines,3))
    globe.add(new THREE.LineSegments(lineGeo,new THREE.LineBasicMaterial({color:0xc6d1c8,transparent:true,opacity:.23})))
    const start=vector(-69,22,1).normalize(),end=vector(70,40,1).normalize(),ang=Math.acos(start.dot(end))
    function route(t:number){return start.clone().multiplyScalar(Math.sin((1-t)*ang)/Math.sin(ang)).addScaledVector(end,Math.sin(t*ang)/Math.sin(ang)).multiplyScalar(.747+.12*Math.sin(Math.PI*t))}
    const curve=new THREE.CatmullRomCurve3(Array.from({length:ctx.mobile?20:36},(_,i)=>route(i/(ctx.mobile?19:35))))
    mesh(globe,new THREE.TubeGeometry(curve,ctx.mobile?24:48,.012,ctx.mobile?4:6,false),routeMat)
    for(const t of [0,1]){const v=route(t);mesh(globe,new THREE.SphereGeometry(.052,n,8),trim,v.x,v.y,v.z)}
    const marker=mesh(globe,new THREE.SphereGeometry(.065,n,8),beadMat);marker.name='travel:route-marker'
    // Traveler's folio and generic ticket sheets; intentionally no readable personal data.
    const folio=new THREE.Group();folio.name='travel:folio';folio.position.set(1.68,.39,.05);folio.rotation.z=-.055;scene.add(folio)
    const passport=new THREE.Group();passport.position.set(-.40,.036,.04);passport.rotation.x=-Math.PI/2;folio.add(passport)
    box(passport,0,0,0,1.04,1.28,.112,.04,burgundy)
    box(passport,.022,0,.072,.91,1.17,.04,.018,cream)
    box(passport,0,0,.103,1.04,1.28,.048,.034,burgundy)
    box(passport,-.49,0,.133,.036,1.12,.025,.006,leather)
    // Generic gilt world emblem on passport cover, no official seal.
    mesh(passport,new THREE.TorusGeometry(.20,.013,6,n*2),trim,0,.25,.143)
    const mer=mesh(passport,new THREE.TorusGeometry(.20,.009,5,n*2),trim,0,.25,.145);mer.scale.x=.43
    box(passport,0,.25,.149,.39,.019,.014,.005,trim)
    box(passport,0,-.10,.149,.48,.033,.016,.005,trim)
    box(passport,0,-.19,.149,.30,.024,.016,.005,trim)
    const ticket=new THREE.Group();ticket.name='travel:ticket-sheets';ticket.position.set(.53,.13,.08);ticket.rotation.x=-Math.PI/2;ticket.rotation.z=.16;folio.add(ticket)
    box(ticket,0,0,0,.78,1.31,.041,.028,cream)
    box(ticket,0,.41,.03,.67,.22,.022,.013,teal)
    box(ticket,-.08,.12,.03,.44,.06,.019,.003,muted)
    box(ticket,-.16,-.05,.03,.29,.04,.019,.003,muted)
    const ruleGeo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.32,-.28,.035),new THREE.Vector3(.32,-.28,.035)])
    ticket.add(new THREE.Line(ruleGeo,new THREE.LineBasicMaterial({color:0xa59383})))
    box(ticket,0,-.43,.03,.54,.085,.019,.005,teal)
    const scale=.91*Math.min(w/5.48,h/2.38)
    group.scale.set(scale,scale,Math.min(scale,.53))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.12*scale,.53)
    const phase=((ctx.seed>>>0)%997)/997*Math.PI*2
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      const wave=.5-.5*Math.cos(t*.59+phase)
      grip.position.y=1.32+.15*wave
      globe.rotation.y=.23+.19*Math.sin(t*.33+phase)
      marker.position.copy(route(.5-.5*Math.cos(t*.56+phase)))
      ticket.position.y=.13+.045*Math.sin(t*.62+phase)
      ticket.rotation.z=.16+.035*Math.sin(t*.49+phase)
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default travel
