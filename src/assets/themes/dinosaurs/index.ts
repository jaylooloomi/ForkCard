import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import type {AssetFrame, ThemeAsset} from '../../contract'

const TAU=2*Math.PI
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
const rnd=(n:number,seed:number)=>{const x=Math.sin(n*127.1+(seed>>>0)*.0151+43.12)*43758.5453;return x-Math.floor(x)}
/** Procedural pebbled reptile epidermis, with a slightly broken mottled pigment field.
 * Both the RGB skin and height are generated locally (no images or DOM required). */
function skinMaps(seed:number,n:number){
  const color=new Uint8Array(n*n*4),height=new Uint8Array(n*n*4),cells=18
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n*cells,y=j/n*cells,gx=Math.floor(x),gy=Math.floor(y)
    let first=10,second=10,tone=.5
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const a=gx+dx,b=gy+dy,id=((a+cells)%cells)+cells*((b+cells)%cells)
      const u=a+.2+.6*rnd(id*2,seed),v=b+.2+.6*rnd(id*2+1,seed)
      const d=Math.hypot(x-u,y-v)
      if(d<first){second=first;first=d;tone=rnd(id+837,seed)}else if(d<second)second=d
    }
    const ridge=THREE.MathUtils.smoothstep(second-first,.025,.2)
    const mottling=.91+.06*Math.sin(i/n*TAU*3+.61*Math.sin(j/n*TAU*2))+.045*(tone-.5)
    const s=(.82+.18*ridge)*mottling
    const k=(j*n+i)*4
    color.set([Math.round(136*s),Math.round(147*s),Math.round(102*s),255],k)
    const h=Math.round((.33+.56*ridge+.07*tone)*255)
    height.set([h,h,h,255],k)
  }
  function tex(data:Uint8Array,name:string,srgb=false){
    const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat)
    t.name=name;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping
    t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true
    return t
  }
  return{map:tex(color,'dinosaurs:skin-color',true),bumpMap:tex(height,'dinosaurs:skin-relief')}
}
/** A tapered, continuous swept anatomical shape. Parallel-transport frames ensure no twisted seam. */
function sweep(points:THREE.Vector3[],radii:number[],steps:number,sides:number){
  const curve=new THREE.CatmullRomCurve3(points),frames=curve.computeFrenetFrames(steps,false)
  const pos:number[]=[],uv:number[]=[],idx:number[]=[]
  for(let i=0;i<=steps;i++){
    const t=i/steps,c=curve.getPointAt(t),k=t*(radii.length-1),k0=Math.floor(k),r=THREE.MathUtils.lerp(radii[k0],radii[Math.min(k0+1,radii.length-1)],k-k0)
    for(let j=0;j<=sides;j++){
      const a=j/sides*TAU
      const p=c.clone().addScaledVector(frames.normals[i],r*Math.cos(a)).addScaledVector(frames.binormals[i],r*Math.sin(a))
      pos.push(p.x,p.y,p.z);uv.push(j/sides,t)
      if(i<steps&&j<sides){const q=i*(sides+1)+j,n=q+sides+1;idx.push(q,q+1,n,q+1,n+1,n)}
    }
  }
  // Hemispherical overlaps conceal joints, closed end caps eliminate exposed hollow anatomy.
  const start=pos.length/3,c0=curve.getPointAt(0),c1=curve.getPointAt(1)
  pos.push(...c0.toArray(),...c1.toArray());uv.push(.5,0,.5,1)
  for(let j=0;j<sides;j++){idx.push(start,j+1,j);const q=steps*(sides+1)+j;idx.push(start+1,q,q+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
/** Many true lanceolate fern leaflets in a single vertex-coloured mesh. */
function fernGeometry(seed:number,mobile:boolean){
 const p:number[]=[],i:number[]=[],colors:number[]=[],dark=new THREE.Color(0x355f45),light=new THREE.Color(0x96aa5e)
 const fronds=mobile?5:7,leaflets=mobile?7:10
 function vert(x:number,y:number,z:number,k:number){p.push(x,y,z);const col=dark.clone().lerp(light,k);colors.push(col.r,col.g,col.b)}
 for(let k=0;k<fronds;k++){
   const a=k/fronds*TAU+.2*rnd(k,seed),d=V(Math.cos(a),0,Math.sin(a)),s=V(-d.z,0,d.x)
   const h=.61+.15*rnd(k+10,seed),l=.42+.16*rnd(k+20,seed)
   const center=(t:number)=>V(d.x*l*t*t,h*Math.sin(t*Math.PI*.64),d.z*l*t*t)
   for(let q=1;q<=leaflets;q++){
     const t=q/(leaflets+1),c=center(t),len=.13*(1-.66*t)+.02,wide=len*.24
     for(const sign of [-1,1]){
       const b=p.length/3,tip=c.clone().addScaledVector(s,sign*len).addScaledVector(d,.085*(1-t)).add(V(0,.024,0))
       const mid=c.clone().lerp(tip,.5)
       vert(c.x,c.y,c.z,.38);vert(mid.x+d.x*wide,mid.y+.025,mid.z+d.z*wide,.7)
       vert(tip.x,tip.y,tip.z,.95);vert(mid.x-d.x*wide,mid.y+.015,mid.z-d.z*wide,.55);vert(mid.x,mid.y+.035,mid.z,.28)
       i.push(b,b+1,b+4,b+1,b+2,b+4,b+2,b+3,b+4,b+3,b,b+4)
     }
   }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(i);g.computeVertexNormals();return g
}

const asset={
 kind:'theme',id:'dinosaurs',title:'Dinosaurs',
 create(ctx){
    if(ctx.mode==="front")return frontC("dinosaurs",ctx)
  const group=new THREE.Group();group.name='theme:dinosaurs'
  const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
  if(!(w>0&&h>0&&[minX,maxX,minY,maxY,w,h].every(Number.isFinite)))return {group,update(){}}
  const rig=new THREE.Group();rig.name='dinosaurs:diorama';group.add(rig)
  const mobile=ctx.mobile,n=mobile?16:28
  const mat=(color:number,roughness=.82)=>new THREE.MeshStandardMaterial({color,roughness})
  const skin=new THREE.MeshStandardMaterial({...skinMaps(ctx.seed,mobile?96:160),color:0xffffff,roughness:.83,bumpScale:.025})
  const belly=mat(0xc2bb8b),claw=mat(0x877d61),dark=mat(0x382e24,.6),iris=mat(0xbfa96b,.39),eyeBlack=mat(0x141f17,.24)
  const stone=mat(0x8c8d78),mud=mat(0xb6a17a),sand=mat(0xa0a479),rim=mat(0x837051),leaf=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide})
  function put(parent:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,name=''){
   const o=new THREE.Mesh(g,m);o.name='dinosaurs:'+name;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
  }
  const ballG=new THREE.SphereGeometry(1,n,mobile?10:18)
  function ball(parent:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number,name=''){
   const o=put(parent,ballG,m,x,y,z,name);o.scale.set(sx,sy,sz);return o
  }
  const part=(parent:THREE.Object3D,name:string,x:number,y:number,z:number)=>{const p=new THREE.Group();p.name='dinosaurs:'+name;p.position.set(x,y,z);parent.add(p);return p}
  const cylinder=(r1:number,r2:number,y:number)=>new THREE.CylinderGeometry(r1,r2,y,n)
  const base=put(rig,cylinder(2.42,2.51,.18),rim,0,.09,0,'diorama-base');base.scale.z=.43
  const top=put(rig,cylinder(2.42,2.43,.11),mud,0,.225,0,'ground');top.scale.z=.43
  const terrain=ball(rig,sand,0,.25,-.12,2.34,.12,1.00,'mossy-bank')
  const rubble=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,mobile?0:1),stone,mobile?14:20)
  rubble.name='dinosaurs:river-pebbles';rig.add(rubble);rubble.castShadow=true;rubble.receiveShadow=true
  const dummy=new THREE.Object3D()
  for(let k=0;k<rubble.count;k++){
   const x=(rnd(k,ctx.seed)-.5)*4.15,z=(rnd(k+250,ctx.seed)-.5)*1.5
   const r=.038+.082*rnd(k+60,ctx.seed)
   dummy.position.set(x,.36,z);dummy.scale.set(r*1.4,r*.7,r);dummy.rotation.set(rnd(k+70,ctx.seed),TAU*rnd(k+90,ctx.seed),rnd(k+120,ctx.seed));dummy.updateMatrix();rubble.setMatrixAt(k,dummy.matrix)
   rubble.setColorAt(k,new THREE.Color(0xc9c2a1).lerp(new THREE.Color(0x737c67),rnd(k+100,ctx.seed)))
  }
  rubble.instanceMatrix.needsUpdate=true;rubble.computeBoundingBox();rubble.computeBoundingSphere()
  // Miniature Cycad-like fern stands: at ground and beyond the sauropod's silhouette.
  const plants:THREE.Group[]=[]
  for(const [j,x,z,s] of [[0,-1.92,-.49,.78],[1,1.94,.42,.88],[2,.75,-.66,.53]] as const){
   const fern=part(rig,'fern-'+j,x,.32,z)
   put(fern,fernGeometry(ctx.seed+j*13,mobile),leaf,0,0,0,'sculpted-fern');fern.scale.setScalar(s);plants.push(fern)
  }
  // Sculpted massive trunk, shoulder girdle and rounded hips. Naturalistic stance; no humanoid features.
  const dino=part(rig,'sauropod',-.12,0,.09)
  ball(dino,skin,-.03,1.04,0,.91,.58,.43,'body')
  ball(dino,skin,.55,1.10,0,.44,.51,.36,'shoulder')
  ball(dino,skin,-.65,1.00,0,.46,.49,.37,'hip')
  ball(dino,belly,.08,.71,0,.64,.24,.32,'pale-belly')
  const neck=part(dino,'neck-root',.56,1.16,0)
  const neckPath=[V(0,0,0),V(.35,.29,0),V(.48,.68,-.015),V(.52,1.04,-.025)]
  put(neck,sweep(neckPath,[.30,.25,.175,.128],mobile?18:30,mobile?12:20),skin,0,0,0,'sculpted-neck')
  const head=part(neck,'head-joint',.52,1.04,-.025)
  ball(head,skin,.16,.055,0,.27,.173,.158,'head')
  ball(head,skin,.333,.023,0,.16,.106,.134,'snout')
  ball(head,belly,.259,-.056,0,.22,.066,.137,'jaw')
  for(const side of [-1,1]){
   ball(head,iris,.17,.09,.145*side,.047,.048,.023,'iris')
   ball(head,eyeBlack,.18,.093,.164*side,.024,.033,.014,'pupil')
   ball(head,dark,.405,.055,.10*side,.019,.014,.012,'nostril')
  }
  // Tail articulates at the hip and mid-tail, with smoothly changing radius and a tapered tip.
  const tail=part(dino,'tail-root',-.77,1.08,0)
  put(tail,sweep([V(0,0,0),V(-.28,-.04,0),V(-.58,-.115,.04)], [.28,.205,.12],mobile?12:20,mobile?12:18),skin,0,0,0,'tail-base')
  const tailTip=part(tail,'tail-tip',-.58,-.115,.04)
  put(tailTip,sweep([V(0,0,0),V(-.32,.015,.035),V(-.63,.08,.10)],[.125,.075,.011],mobile?11:20,mobile?10:16),skin,0,0,0,'tail-tip-surface')
  // Four independent limbs, relaxed weight transfer, the ankles and toes counterrotate at contact.
  const legs:Array<{upper:THREE.Group;lower:THREE.Group;foot:THREE.Group;phase:number}>=[]
  for(const [i,x,z,thigh] of [[0,.53,.29,.20],[1,.53,-.29,.20],[2,-.63,.28,.25],[3,-.63,-.28,.25]] as const){
   const upper=part(dino,'leg-upper-'+i,x,.81,z)
   ball(upper,skin,0,-.12,0,thigh,.32,.18,'upper-leg')
   const lower=part(upper,'leg-lower-'+i,0,-.29,0)
   ball(lower,skin,.018,-.095,0,.121,.181,.121,'lower-leg')
   const foot=part(lower,'foot-'+i,.05,-.132,0)
   ball(foot,skin,.055,-.016,0,.17,.105,.143,'foot-pad')
   for(let k=0;k<3;k++)ball(foot,claw,.15,-.055,(k-1)*.069,.067,.047,.045,'toe')
   legs.push({upper,lower,foot,phase:(i%2)*Math.PI+(i>1?.8:0)})
  }
  // Isolated well-bounded stage, centered with portrait/landscape-aware safe region.
  const s=.89*Math.min(w/5.32,h/2.85)
  group.scale.set(s,s,Math.min(s,.45));group.position.set((minX+maxX)*.5,(minY+maxY)*.5-1.32*s,.53)
  const phase=TAU*rnd(312,ctx.seed)
  function update(frame:AssetFrame){
   const t=frame.motion&&Number.isFinite(frame.time)?frame.time:0,breath=Math.sin(t*.8+phase)
   // Cyclic slow browsing motion, coordinated but not cartoon-like.
   dino.position.y=.012*(1+breath)
   neck.rotation.z=.055*Math.sin(t*.44+phase);neck.rotation.y=.085*Math.sin(t*.33+phase)
   head.rotation.z=-.055*Math.sin(t*.44+phase)+.041*Math.sin(t*.72+phase);head.rotation.y=.08*Math.cos(t*.39+phase)
   tail.rotation.y=.15*Math.sin(t*.52+phase);tail.rotation.z=.045*Math.cos(t*.41+phase);tailTip.rotation.y=.21*Math.sin(t*.52+phase-.8);tailTip.rotation.z=.05*Math.sin(t*.39+phase)
   for(const l of legs){const p=phase+l.phase,a=.027*Math.sin(t*.82+p);l.upper.rotation.z=a;l.lower.rotation.z=-a*.6;l.foot.rotation.z=-a*.4}
   plants.forEach((p,i)=>{p.rotation.z=.025*Math.sin(t*.64+i*.7+phase);p.rotation.x=.019*Math.cos(t*.55+i*.9)})
  }
  update({time:0,delta:0,motion:false});return{group,update}
 }
} satisfies ThemeAsset
export default asset

