import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'
const TAU=2*Math.PI
function seeded(seed:number){let n=seed>>>0;return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
const clamp=THREE.MathUtils.clamp
// Hand-produced timber pigment and handwoven textile maps; no downloaded textures.
function tactileMap(mobile:boolean,seed:number,kind:'wood'|'cloth'|'rug'){
 const w=mobile?128:256,h=w, data=new Uint8Array(w*h*4),random=seeded(seed^(kind==='wood'?0xa3b27:kind==='cloth'?0x4f775:0xfb221))
 const phase=TAU*random()
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h
  const grain=kind==='wood'?Math.sin(TAU*(18*v+2.4*Math.sin(TAU*(u*.68)+phase)+.35*Math.sin(TAU*3*u)))*8+Math.sin(TAU*(51*v+.8*Math.sin(TAU*u+phase)))*3
   :Math.sin(TAU*32*u)*4+Math.sin(TAU*28*v)*3+Math.cos(TAU*32*u)*Math.cos(TAU*28*v)*3
  const border=kind==='rug'&&((u>.05&&u<.09)||(u>.91&&u<.95)||(v>.06&&v<.10)||(v>.90&&v<.94))
  const pattern=kind==='rug'?(border?-20:Math.cos(TAU*(u*.5+v*.5))*2):0
  const base=kind==='wood'?[178,124,76]:kind==='cloth'?[209,196,170]:[205,183,154]
  const p=(y*w+x)*4
  for(let c=0;c<3;c++)data[p+c]=clamp(Math.round(base[c]+grain+pattern+(random()-.5)*4),0,255)
  data[p+3]=255
 }
 const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;t.name='interior-design:'+kind
 return t
}
const interiorDesign={
 kind:'theme',id:'interior-design',title:'Interior Design',
 create(ctx){
    if(ctx.mode==='front')return createFront(ctx)
  const group=new THREE.Group();group.name='theme:interior-design'
  const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
  if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
  const rig=new THREE.Group();rig.rotation.set(.055,-.15,0);group.add(rig)
  const seg=ctx.mobile?12:24,bev=ctx.mobile?1:2
  const mat=(color:number,roughness=.76,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
  const oak=new THREE.MeshStandardMaterial({color:0xffffff,map:tactileMap(ctx.mobile,ctx.seed,'wood'),roughness:.66})
  const cloth=new THREE.MeshStandardMaterial({color:0xffffff,map:tactileMap(ctx.mobile,ctx.seed,'cloth'),roughness:.98})
  const rug=new THREE.MeshStandardMaterial({color:0xffffff,map:tactileMap(ctx.mobile,ctx.seed,'rug'),roughness:1})
  const wall=mat(0xf0e4d1,.94),trim=mat(0xd5c7b2),teal=mat(0x6b8b7f,.95),terracotta=mat(0xb66e53,.88),cream=mat(0xf4ead4),gold=mat(0xbb9560,.36,.78),dark=mat(0x4d4640,.77),leaf=mat(0x597b46,.92),lightLeaf=mat(0x81a365,.89)
  const lampShade=new THREE.MeshStandardMaterial({color:0xf3d7a2,roughness:.86,emissive:0xffb55f,emissiveIntensity:.16,side:THREE.DoubleSide});lampShade.name='interior-design:lamp-shade'
  const bulb=new THREE.MeshStandardMaterial({color:0xfff2d6,emissive:0xffc575,emissiveIntensity:.45,roughness:.7})
  const add=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
   const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
  }
  const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>add(p,new RoundedBoxGeometry(a,b,c,bev,r),m,x,y,z)
  const cyl=(p:THREE.Group,x:number,y:number,z:number,r1:number,r2:number,len:number,m:THREE.Material,open=false)=>add(p,new THREE.CylinderGeometry(r1,r2,len,seg,1,open),m,x,y,z)
  const inst=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,coords:number[][])=>{
   const o=new THREE.InstancedMesh(g,m,coords.length),dummy=new THREE.Object3D()
   coords.forEach(([x,y,z,sx,sy,sz,tilt],i)=>{dummy.position.set(x,y,z);dummy.scale.set(sx??1,sy??1,sz??1);dummy.rotation.set(0,0,tilt??0);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)})
   o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.castShadow=true;o.receiveShadow=true;p.add(o);return o
  }

  // Compact open-front room cutaway with pale plaster wall, oak floor and framing.
  box(rig,0,.09,0,5.13,.18,2.15,.045,oak)
  box(rig,0,1.27,-.98,5.10,2.28,.16,.037,wall)
  box(rig,-2.46,1.27,-.41,.17,2.28,1.23,.027,wall)
  box(rig,0,.23,-.861,4.97,.15,.08,.012,trim)
  box(rig,-2.35,.23,-.41,.06,.15,1.08,.01,trim)
  const floorJoints:number[][]=[]
  for(let i=0;i<7;i++)floorJoints.push([-2.15+i*.71,.185,.17,.012,.006,1.75])
  inst(rig,new THREE.BoxGeometry(1,1,1),dark,floorJoints)
  box(rig,-.11,.213,.40,4.02,.052,1.24,.012,rug)
  // Low Scandinavian oak frame sofa with generous textile padding and tapered feet.
  const couch=new THREE.Group();couch.position.set(-.88,.25,-.40);rig.add(couch)
  box(couch,0,.17,0,2.75,.25,.91,.05,oak)
  const feet=[[-1.15,.05,-.32],[1.15,.05,-.32],[-1.15,.05,.32],[1.15,.05,.32]]
  for(const [x,y,z] of feet)cyl(couch,x,y,z,.052,.038,.20,dark)
  box(couch,0,.65,-.36,2.72,.77,.24,.10,cloth)
  for(const x of [-.58,.58]){
   box(couch,x,.50,-.05,1.14,.32,.75,.105,cloth)
   const cushion=box(couch,x,.81,-.24,1.14,.61,.20,.085,cloth);cushion.rotation.x=-.105
  }
  for(const x of [-1.25,1.25])box(couch,x,.60,.015,.24,.65,.91,.11,cloth)
  const decorative=box(couch,-.92,.95,.02,.47,.42,.15,.09,teal);decorative.rotation.z=-.16
  const accent=box(couch,.84,.84,.085,.40,.37,.15,.075,terracotta);accent.rotation.z=.15

  // One refined oak coffee table, stack of design books and ceramic vessel up front.
  box(rig,-.40,.48,.65,1.48,.12,.63,.055,oak)
  for(const x of [-.97,.17])for(const z of [.46,.81])cyl(rig,x,.359,z,.043,.034,.27,gold)
  box(rig,-.50,.565,.60,.51,.055,.30,.009,teal)
  box(rig,-.47,.601,.60,.44,.028,.27,.008,cream)
  const vase=add(rig,new THREE.LatheGeometry([new THREE.Vector2(0,0),new THREE.Vector2(.10,0),new THREE.Vector2(.15,.14),new THREE.Vector2(.105,.25),new THREE.Vector2(.048,.27),new THREE.Vector2(.039,.30),new THREE.Vector2(.062,.31)],seg),terracotta,.06,.55,.64)
  vase.rotation.y=.45

  // Side table and unbranded warm floor lamp with a real hollow tapered lampshade.
  box(rig,1.46,.63,-.24,.82,.13,.78,.035,oak)
  for(const x of [1.19,1.73])for(const z of [-.48,.04])cyl(rig,x,.405,z,.034,.027,.37,gold)
  cyl(rig,1.94,.242,-.63,.20,.24,.095,dark)
  cyl(rig,1.94,1.12,-.63,.035,.035,1.66,gold)
  cyl(rig,1.94,1.93,-.63,.23,.38,.47,lampShade,true)
  add(rig,new THREE.SphereGeometry(.092,seg,8),bulb,1.94,1.78,-.63)

  // Small ceramic succulent on the side table: instanced tapered, elliptical leaves.
  cyl(rig,1.27,.78,-.19,.16,.12,.22,terracotta)
  cyl(rig,1.27,.891,-.19,.145,.145,.02,dark)
  const coords:number[][]=[]
  for(let k=0;k<11;k++){
   const a=k*2.399963229
   coords.push([1.27+.14*Math.cos(a),.98+.105*(k%3),-.19+.12*Math.sin(a),.07,.22+.04*(k%3),.055,-Math.cos(a)*.68])
  }
  inst(rig,new THREE.SphereGeometry(1,seg,8),leaf,coords.slice(0,6))
  inst(rig,new THREE.SphereGeometry(1,seg,8),lightLeaf,coords.slice(6))

  // Design-specific sample board recessed in wall, with color and finish samples.
  box(rig,.18,1.94,-.875,2.28,.71,.11,.035,oak)
  box(rig,.18,1.94,-.808,2.16,.60,.035,.015,cream)
  const samples=[cloth,teal,terracotta,oak]
  for(let i=0;i<4;i++)box(rig,-.63+i*.54,1.94,-.761,.40,.42,.045,.017,samples[i])
  const picker=new THREE.Group();picker.name='interior-design:finish-picker';picker.position.set(-.63,1.94,-.717);rig.add(picker)
  for(const y of [-.238,.238])box(picker,0,y,0,.49,.045,.055,.013,gold)
  for(const x of [-.224,.224])box(picker,x,0,0,.044,.45,.055,.013,gold)
  // Seeded, very slow material selector and interior lighting mood variation.
  const phase=(ctx.seed>>>0)%1009/1009*TAU
  function update({time,motion}:AssetFrame){
   const active=motion&&Number.isFinite(time),t=active?time:0
   const mood=active?.5+.5*Math.sin(t*.43+phase):.5
   picker.position.x=active?-.63+1.62*(.5+.5*Math.sin(t*.28+phase)):.18
   lampShade.emissiveIntensity=.13+.20*mood
   bulb.emissiveIntensity=.35+.26*mood
  }
  const scale=.94*Math.min(w/5.7,h/2.85)
  group.scale.set(scale,scale,Math.min(scale,.50))
  group.position.set((minX+maxX)/2,(minY+maxY)/2-1.24*scale,.55)
  update({time:0,delta:0,motion:false})
  return {group,update}
 }
} satisfies ThemeAsset
export default interiorDesign

