import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { AssetFrame, ThemeAsset } from '../../contract'

/** Original miniature optical observatory and working orrery. */
const astronomy = {
 kind:'theme', id:'astronomy', title:'Astronomy',
 create(ctx) {
 if(ctx.mode==='front')return createFront(ctx)
  const group=new THREE.Group();group.name='theme:astronomy'
  const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
  if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
  const art=new THREE.Group();group.add(art)
  const n=ctx.mobile?12:24, detail=ctx.mobile?1:2
  const mat=(color:number,roughness=.6,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
  const ivory=mat(0xe4ded0,.47), brass=mat(0xc7a15c,.31,.75), nickel=mat(0xa8b2b2,.31,.77)
  const black=mat(0x253037,.69), navy=mat(0x172c40,.5), rubber=mat(0x101b24,.87), wood=mat(0x654237,.68)
  const slate=mat(0x3a515b,.84), gold=mat(0xceb971,.53,.62)
  const lens=new THREE.MeshPhysicalMaterial({color:0x4e7a99,roughness:.14,metalness:.02,clearcoat:1,clearcoatRoughness:.13})
  const glass=new THREE.MeshPhysicalMaterial({color:0x2f5369,roughness:.17,metalness:.12,clearcoat:1})
  const V=(x:number,y:number,z=0)=>new THREE.Vector3(x,y,z)
  const mesh=(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
   const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
  }
  const box=(p:THREE.Object3D,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
   mesh(p,new RoundedBoxGeometry(a,b,c,detail,r),m,x,y,z)
  const cyl=(p:THREE.Object3D,x:number,y:number,z:number,r1:number,r2:number,l:number,m:THREE.Material)=>
   mesh(p,new THREE.CylinderGeometry(r1,r2,l,n),m,x,y,z)
  const link=(p:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material)=>{
   const d=b.clone().sub(a),o=cyl(p,0,0,0,r,r,d.length(),m)
   o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1),d.normalize());return o
  }
  const ringX=(p:THREE.Object3D,x:number,r:number,t:number,m:THREE.Material)=>{
   const o=mesh(p,new THREE.TorusGeometry(r,t,ctx.mobile?6:10,n*2),m,x,0,0)
   o.rotation.y=Math.PI/2;return o
  }
  const tubeX=(p:THREE.Object3D,x:number,a:number,b:number,l:number,m:THREE.Material)=>{
   const o=cyl(p,x,0,0,a,b,l,m);o.rotation.z=Math.PI/2;return o
  }
  // Curved bevelled plinth, with an inset slate surface.
  box(art,0,.12,0,5.27,.24,1.50,.09,wood)
  box(art,0,.27,0,5.14,.09,1.43,.044,brass)
  box(art,0,.34,0,5.0,.10,1.37,.046,slate)
  // Star-chart plaque: custom engraved constellation made from original geometry.
  const chart=new THREE.Group();chart.position.set(1.52,2.04,-.49);art.add(chart)
  box(chart,0,0,0,1.76,1.73,.10,.07,wood);box(chart,0,0,.066,1.60,1.58,.036,.05,navy)
  const starMat=mat(0xdad4a0,.43,.35)
  let seed=ctx.seed>>>0;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const pts=[[-.57,-.44],[-.24,-.12],[-.38,.38],[-.05,.48],[.15,.11],[.52,.40],[.51,-.39],[.19,-.53]]
  const stars=new THREE.InstancedMesh(new THREE.SphereGeometry(.04,6,4),starMat,30)
  const d=new THREE.Object3D()
  for(let i=0;i<30;i++){const p=i<pts.length?pts[i]:[(rand()-.5)*1.44,(rand()-.5)*1.35]
   d.position.set(p[0],p[1],.102);d.scale.setScalar(i<pts.length?1.0:.23+rand()*.45);d.updateMatrix();stars.setMatrixAt(i,d.matrix)
  }
  chart.add(stars)
  const glyphP:number[]=[];for(const [a,b] of [[0,1],[1,2],[2,3],[3,4],[4,5],[4,6],[6,7],[7,1]])glyphP.push(pts[a][0],pts[a][1],.10,pts[b][0],pts[b][1],.10)
  const glyph=new THREE.BufferGeometry();glyph.setAttribute('position',new THREE.Float32BufferAttribute(glyphP,3))
  chart.add(new THREE.LineSegments(glyph,new THREE.LineBasicMaterial({color:0xb19b6b,transparent:true,opacity:.76})))
  // Brass survey rings on the face are planar etched lines.
  const gridP:number[]=[]
  for(const r of [.32,.63])for(let j=0;j<64;j++){const a=j*Math.PI*2/64,b=(j+1)*Math.PI*2/64;gridP.push(r*Math.cos(a),r*Math.sin(a),.093,r*Math.cos(b),r*Math.sin(b),.093)}
  const gridGeo=new THREE.BufferGeometry();gridGeo.setAttribute('position',new THREE.Float32BufferAttribute(gridP,3))
  chart.add(new THREE.LineSegments(gridGeo,new THREE.LineBasicMaterial({color:0x8b9490,transparent:true,opacity:.39})))
  // Equatorial tripod: three splayed tapering legs, polished braces and boots.
  const head=V(-.98,2.02,.08)
  const feet=[V(-1.83,.43,.48),V(-.19,.43,.43),V(-.91,.43,-.64)]
  for(const foot of feet){
   const mid=foot.clone().lerp(head,.48)
   link(art,head,mid,.055,brass);link(art,mid,foot,.039,wood)
   link(art,V(head.x,.99,head.z),foot.clone().lerp(head,.27),.014,nickel)
   const boot=cyl(art,foot.x,foot.y+.018,foot.z,.07,.085,.083,rubber);boot.name='astronomy:tripod-foot'
  }
  cyl(art,head.x,head.y,head.z,.18,.17,.16,brass)
  cyl(art,head.x,head.y+.15,head.z,.106,.106,.22,black)
  const mount=new THREE.Group();mount.position.set(head.x,2.30,head.z);art.add(mount)
  const pivot=mesh(mount,new THREE.SphereGeometry(.153,n,n/2),brass)
  const counter=link(mount,V(0,-.02,-.04),V(.43,-.40,-.04),.025,nickel)
  const disc=mesh(mount,new THREE.CylinderGeometry(.14,.14,.12,n),black,.43,-.40,-.04);disc.quaternion.copy(counter.quaternion)
  const aim=new THREE.Group();aim.name='astronomy:telescope-tilt';aim.position.y=.07;mount.add(aim)
  // Optical refractor tube: stepped anodized mount, white barrel, lens hood and recessed objective.
  tubeX(aim,.03,.23,.23,1.83,ivory).name='astronomy:objective-tube'
  tubeX(aim,-1.05,.30,.28,.40,navy)
  ringX(aim,-1.22,.263,.025,brass);ringX(aim,-.83,.251,.031,brass)
  const obj=tubeX(aim,-1.239,.214,.214,.024,lens);obj.name='astronomy:objective-lens'
  const objectiveHighlight=new THREE.Mesh(new THREE.SphereGeometry(.198,n,n/2),glass)
  objectiveHighlight.scale.set(.032,1,1);objectiveHighlight.position.x=-1.251;aim.add(objectiveHighlight)
  ringX(aim,-.51,.229,.022,nickel);ringX(aim,.55,.228,.021,brass)
  tubeX(aim,1.03,.19,.16,.28,navy);tubeX(aim,1.25,.112,.112,.25,nickel)
  tubeX(aim,1.43,.12,.119,.17,rubber);tubeX(aim,1.51,.084,.084,.02,glass)
  // Finder scope and focuser hardware mounted to the main tube; actual ribbed knobs.
  const finder=new THREE.Group();finder.position.set(.14,.31,.11);aim.add(finder)
  tubeX(finder,0,.075,.075,.73,navy);ringX(finder,-.35,.074,.013,brass)
  tubeX(finder,-.381,.052,.052,.025,lens)
  link(aim,V(-.08,.18,.10),V(-.08,.31,.11),.035,brass)
  link(aim,V(.35,.18,.10),V(.35,.31,.11),.035,brass)
  const knob=cyl(aim,.89,-.20,.14,.091,.091,.12,black);knob.rotation.x=Math.PI/2
  const knurl=new THREE.InstancedMesh(new THREE.BoxGeometry(.020,.029,.092),nickel,12)
  for(let k=0;k<12;k++){const a=k*Math.PI/6;d.position.set(.89+.09*Math.cos(a),-.2+.09*Math.sin(a),.15);d.rotation.set(0,0,a);d.scale.setScalar(1);d.updateMatrix();knurl.setMatrixAt(k,d.matrix)}aim.add(knurl)
  // Orrery: three individually driven planets mounted over a brass dial.
  const orrery=new THREE.Group();orrery.position.set(1.32,.45,.35);art.add(orrery)
  cyl(orrery,0,.065,0,.79,.76,.13,wood)
  cyl(orrery,0,.15,0,.75,.75,.04,brass)
  cyl(orrery,0,.19,0,.68,.68,.05,navy)
  cyl(orrery,0,.36,0,.043,.055,.31,brass)
  const dialMarks=new THREE.InstancedMesh(new THREE.BoxGeometry(.021,.016,.089),gold,24)
  for(let k=0;k<24;k++){const a=k*Math.PI/12;d.position.set(Math.cos(a)*.63,.223,Math.sin(a)*.63);d.rotation.set(0,-a+Math.PI/2,0);d.scale.setScalar(k%6===0?1.25:1);d.updateMatrix();dialMarks.setMatrixAt(k,d.matrix)}orrery.add(dialMarks)
  const solar=new THREE.Group();solar.position.y=.67;solar.rotation.x=.31;orrery.add(solar)
  const sun=mesh(solar,new THREE.SphereGeometry(.125,n,n/2),new THREE.MeshStandardMaterial({color:0xf0b95b,emissive:0x513015,emissiveIntensity:.36,roughness:.55}))
  sun.name='astronomy:sun'
  const planets:THREE.Group[]=[]
  const planetMats=[mat(0xb9c4cb,.69),mat(0x5e91a1,.52),mat(0xc98d65,.72)]
  for(let k=0;k<3;k++){
   const orbitR=[.30,.49,.70][k]
   const o=mesh(solar,new THREE.TorusGeometry(orbitR,.012,6,n*2),brass);o.rotation.x=Math.PI/2
   const planetPivot=new THREE.Group();planetPivot.name='astronomy:planet-'+k;solar.add(planetPivot);planets.push(planetPivot)
   link(planetPivot,V(0,0,0),V(orbitR,0,0),.013,brass)
   mesh(planetPivot,new THREE.SphereGeometry([.048,.072,.057][k],n,n/2),planetMats[k],orbitR,0,0)
  }
  // A shallow engraved scale and note card near the plinth's front edge.
  box(art,-.19,.45,.46,.58,.095,.35,.036,ivory)
  const marksGeo=new THREE.BufferGeometry();const marks:number[]=[]
  for(let k=0;k<9;k++){const x=-.42+k*.055;marks.push(x,.503,.34,x,.503,.36+((k%2)*.04))}
  marksGeo.setAttribute('position',new THREE.Float32BufferAttribute(marks,3))
  art.add(new THREE.LineSegments(marksGeo,new THREE.LineBasicMaterial({color:0x736849})))
  const phase=(ctx.seed>>>0)%997/997*Math.PI*2
  const scale=.89*Math.min(w/5.42,h/3.90)
  group.scale.set(scale,scale,Math.min(scale,.52));group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.82*scale,.56)
  function update({time,motion}:AssetFrame){
   const t=motion&&Number.isFinite(time)?time:0
   aim.rotation.z=-.39+.10*Math.sin(t*.27+phase)
   mount.rotation.y=.13*Math.sin(t*.17+phase*.5)
   for(let k=0;k<planets.length;k++)planets[k].rotation.y=phase+k*1.92+t*[.33,.21,.13][k]
  }
  update({time:0,delta:0,motion:false})
  return {group,update}
 }
} satisfies ThemeAsset
export default astronomy
