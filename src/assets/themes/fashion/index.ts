import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {ThemeAsset,AssetFrame} from '../../contract'

/** Sewn panels lofted over fitted rings; the radius changes with pleat depth. */
function panel(rings:number[][],segments:number,pleat:number){
 const p:number[]=[], idx:number[]=[],uv:number[]=[]
 for(let j=0;j<rings.length;j++){
  const [y,rx,rz,amp]=rings[j]
  for(let i=0;i<=segments;i++){
   const t=i/segments*Math.PI*2, fold=1+amp*Math.cos(t*pleat)
   p.push(Math.sin(t)*rx*fold,y,Math.cos(t)*rz*fold)
   uv.push(i/segments,j/(rings.length-1))
  }
 }
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<segments;i++){
  const a=j*(segments+1)+i,b=a+1,c=a+segments+1,d=c+1
  idx.push(a,b,c,b,d,c)
 }
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();return g
}
const fashion:ThemeAsset={
 kind:'theme',id:'fashion',title:'Fashion',
 create(ctx){
    if(ctx.mode==="front")return frontC("fashion",ctx)
  const group=new THREE.Group();group.name='theme:fashion'
  const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
  if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
  const rig=new THREE.Group();group.add(rig)
  const seg=ctx.mobile?24:48,bevel=ctx.mobile?1:2
  const mat=(color:number,roughness=.74,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
  const walnut=mat(0x77563f,.7),wood=mat(0xc89b69,.77),linen=mat(0xeee2cd,.93)
  const coral=new THREE.MeshPhysicalMaterial({color:0xb9574a,roughness:.82,sheen:.60,sheenColor:new THREE.Color(0xecc2ab),sheenRoughness:.82,side:THREE.DoubleSide})
  const seam=mat(0x683d40,.86),cream=mat(0xead7b7,.84),brass=mat(0xc5a16c,.36,.80),steel=mat(0xc1bcbc,.32,.75),navy=mat(0x324a54,.81),olive=mat(0x71806a,.82)
  const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
   const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
  }
  const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
  const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,len:number,m:THREE.Material,r2=r)=>mesh(p,new THREE.CylinderGeometry(r,r2,len,ctx.mobile?12:24),m,x,y,z)
  const tube=(p:THREE.Group,points:THREE.Vector3[],r:number,m:THREE.Material)=>mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),ctx.mobile?14:28,r,ctx.mobile?5:8,false),m)
  const inst=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,coords:number[][])=>{
   const o=new THREE.InstancedMesh(g,m,coords.length),d=new THREE.Object3D()
   coords.forEach(([x,y,z,sx,sy,sz],i)=>{d.position.set(x,y,z);d.scale.set(sx??1,sy??1,sz??1);d.updateMatrix();o.setMatrixAt(i,d.matrix)})
   o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.castShadow=true;o.receiveShadow=true;p.add(o);return o
  }
  // Fine walnut presentation base and a real revolving tailor's dress form.
  box(rig,0,.095,0,5.26,.19,1.66,.045,walnut)
  box(rig,0,.215,0,5.28,.09,1.68,.035,wood)
  const form=new THREE.Group();form.name='fashion:dress-form';form.position.set(-1.51,.26,-.02);rig.add(form)
  cyl(form,0,.055,0,.57,.10,walnut,.62)
  cyl(form,0,.123,0,.45,.045,brass,.48)
  cyl(form,0,.56,0,.047,.85,brass)
  const mannequinRings=[[.95,.29,.18,0],[1.13,.37,.22,0],[1.38,.27,.18,0],[1.61,.36,.21,0],[1.89,.43,.22,0],[2.07,.48,.19,0],[2.15,.34,.15,0],[2.21,.13,.105,0]]
  mesh(form,panel(mannequinRings,seg,1),linen)
  cyl(form,0,2.30,0,.112,.20,linen,.135)
  mesh(form,new THREE.SphereGeometry(.125,ctx.mobile?12:20,8),walnut,0,2.43,0)
  // Tailored bodice, waist belt, and separate flared skirt with sculpted box pleats.
  const bodice=[[1.35,.286,.192,.012],[1.52,.325,.206,.012],[1.70,.395,.238,.018],[1.90,.445,.235,.019],[2.05,.425,.207,.012],[2.12,.32,.166,.012]]
  const skirt=[[.48,.64,.36,.10],[.56,.66,.37,.10],[.79,.58,.329,.09],[1.02,.47,.274,.055],[1.22,.35,.221,.028],[1.37,.29,.197,.015]]
  mesh(form,panel(bodice,seg,8),coral)
  const hem=new THREE.Group();hem.name='fashion:pleated-skirt';form.add(hem)
  mesh(hem,panel(skirt,seg,8),coral)
  mesh(form,panel([[1.33,.299,.205,0],[1.43,.301,.206,0]],seg,1),seam)
  box(form,0,1.38,.215,.17,.105,.027,.018,brass)
  // Contoured princess seams and neckline piping, true curved 3D seam geometry.
  for(const angle of [-.55,.55]){
   tube(form,bodice.map(([y,rx,rz,amp])=>new THREE.Vector3(Math.sin(angle)*rx*(1+amp*Math.cos(angle*8)),y,Math.cos(angle)*rz*(1+amp*Math.cos(angle*8))+.006)),.012,seam)
   tube(hem,skirt.map(([y,rx,rz,amp])=>new THREE.Vector3(Math.sin(angle)*rx*(1+amp*Math.cos(angle*8)),y,Math.cos(angle)*rz*(1+amp*Math.cos(angle*8))+.006)),.010,seam)
  }
  const edgepoints=Array.from({length:seg+1},(_,i)=>{const t=i/seg*Math.PI*2;return new THREE.Vector3(Math.sin(t)*.64*(1+.10*Math.cos(t*8)),.48,Math.cos(t)*.36*(1+.10*Math.cos(t*8)))})
  const edge=new THREE.BufferGeometry().setFromPoints(edgepoints);hem.add(new THREE.Line(edge,new THREE.LineBasicMaterial({color:0x763a3b})))
  // Miniature worktable with a fan of tactile cloth swatches, folded hems and stitch marks.
  box(rig,.96,.70,0,2.65,.16,1.34,.035,wood)
  for(const x of [-.12,2.04])for(const z of [-.48,.48])box(rig,x,.435,z,.10,.43,.10,.014,walnut)
  const swatches=[navy,olive,cream,coral]
  swatches.forEach((m,i)=>{
   const s=new THREE.Group();s.position.set(.01+i*.29,.805,.26);s.rotation.y=-.17+i*.16;rig.add(s)
   const g=new THREE.PlaneGeometry(.60,.43,6,4),a=g.attributes.position
   for(let n=0;n<a.count;n++){const x=a.getX(n),y=a.getY(n);a.setZ(n,.021*Math.cos(x*10+i)*Math.sin(y*4)+.015)}
   g.computeVertexNormals();const cloth=mesh(s,g,m);cloth.rotation.x=-Math.PI/2
   box(s,0,.028,.205,.58,.027,.045,.007,m)
   inst(s,new THREE.BoxGeometry(1,.004,.009),linen,Array.from({length:8},(_,n)=>[-.245+n*.068,.044,.181,.035,1,1]))
  })
  // Tailor's steel scissors: pivot, tapering beveled blades, two actual ring handles.
  const scissors=new THREE.Group();scissors.name='fashion:scissors';scissors.position.set(1.66,.85,.28);scissors.rotation.y=-.3;rig.add(scissors)
  for(const sign of [-1,1]){
   const arm=new THREE.Group();arm.rotation.y=sign*.35;scissors.add(arm)
   const bladeShape=new THREE.Shape();bladeShape.moveTo(-.042,0);bladeShape.lineTo(.045,0);bladeShape.lineTo(.015,.55);bladeShape.lineTo(-.028,.50);bladeShape.closePath()
   const blade=mesh(arm,new THREE.ExtrudeGeometry(bladeShape,{depth:.018,bevelEnabled:true,bevelThickness:.007,bevelSize:.006,bevelSegments:1,steps:1,curveSegments:2}),steel)
   blade.rotation.x=-Math.PI/2
   const handle=mesh(arm,new THREE.TorusGeometry(.117,.026,ctx.mobile?6:10,ctx.mobile?12:22),navy,0,0,-.145);handle.rotation.x=Math.PI/2;handle.scale.y=1.25
  }
  cyl(scissors,0,.025,0,.037,.037,brass)
  // A flexible measuring tape laid flat, naturally curling at one end.
  const tapeCenter:number[][]=[[.73,.82,-.42],[1.05,.82,-.48],[1.34,.82,-.34],[1.69,.82,-.47],[1.95,.82,-.35],[2.10,.82,-.08]]
  const curve=new THREE.CatmullRomCurve3(tapeCenter.map(v=>new THREE.Vector3(...v as [number,number,number])))
  const tapePoints:number[]=[],tapeIdx:number[]=[],ticks:number[][]=[]
  for(let i=0;i<=24;i++){
   const t=i/24,p=curve.getPoint(t),v=curve.getTangent(t),d=new THREE.Vector3(v.z,0,-v.x).normalize().multiplyScalar(.045)
   tapePoints.push(p.x+d.x,p.y,p.z+d.z,p.x-d.x,p.y,p.z-d.z)
   if(i<24){const a=i*2;tapeIdx.push(a,a+1,a+2,a+1,a+3,a+2)}
   if(i%2===0)ticks.push([p.x,p.y+.004,p.z,.019,1,.06])
  }
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tapePoints,3));tg.setIndex(tapeIdx);tg.computeVertexNormals()
  const tapeMat=new THREE.MeshStandardMaterial({color:0xe8c76e,roughness:.81,side:THREE.DoubleSide})
  mesh(rig,tg,tapeMat);inst(rig,new THREE.BoxGeometry(1,.004,1),seam,ticks)
  // Safe bounding margin including turn. World is centered, depth shallow.
  const scale=Math.min(w/5.71,h/2.86)
  group.scale.set(scale,scale,Math.min(scale,.58))
  group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.40*scale,.54)
  const phase=(ctx.seed>>>0)%4093/4093*Math.PI*2
  const update=({time,motion}:AssetFrame)=>{
   const active=motion&&Number.isFinite(time)
   const a=active?time*.62+phase:phase
   form.rotation.y=.31*Math.sin(a)
   hem.rotation.y=.026*Math.sin(a-.4)
   scissors.rotation.y=-.3+(active?.06*Math.sin(time*.52+phase):0)
  }
  update({time:0,delta:0,motion:false});return {group,update}
 }
}
export default fashion

