import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, hash, smooth, mixRGB, rgb, TAU } from '../../kit/noise.ts'

const look:Look={
 sky:{top:0xbfdcee,horizon:0xfff2d8,ground:0x8fa0ab,power:.95},fog:{color:0xdbe6ea,near:13,far:44},
 sun:{dir:[1.5,2.5,1.5],color:0xfff0d0,power:3.9,area:4.8},ambient:.68,
 camera:{pos:[3.0,3.9,11.2],target:[.0,2.05,0],fov:27.6,drift:.46},
 exposure:.9,bloom:.42,bloomThreshold:1.5,tilt:.2,focusY:.44,shadowTint:0x6c7c8e,lightTint:0x8c8876,
 print:{keep:[9,11],air:0,patch:[.6,.5,.9,.9]}
}
/** Animated groups are joints; everything rigid between two joints is welded into one draw per material. */
const joint=(w:World,parent:THREE.Object3D,x=0,y=0,z=0)=>{const g=w.group(parent,x,y,z);g.userData.joint=true;return g}
const live=<T extends THREE.Object3D>(o:T)=>{o.userData.live=true;return o}
/** Light that brightens what is printed but lays no ink of its own. */
const inkless=<T extends THREE.Mesh>(m:T)=>{const k=m.material as THREE.Material;if(k.blending===THREE.AdditiveBlending){k.blending=THREE.CustomBlending;k.blendSrc=THREE.SrcAlphaFactor;k.blendDst=THREE.OneFactor}k.blendSrcAlpha=THREE.ZeroFactor;k.blendDstAlpha=THREE.OneFactor;return m}
const inks=new WeakMap<THREE.Material,Map<string,THREE.Material>>()
/** Ink that runs out: whole near `c`, bare stock beyond the radii `r`; `k` is its deepest tone, `soft` where the fade starts.
 * Floors become pools, walls a breath of colour. `seen` measures in the plane z = c.z as the camera sees it, so far scenery stays inside an arch (4) or a square opening (12). */
function fade<T extends THREE.Object3D>(root:T,c:V3,r:V3,k=1,soft=.3,seen=0):T{
 const id=[...c,...r,k,soft,seen].join(),inkC={value:new THREE.Vector3(...c)},inkR={value:new THREE.Vector3(...r)},inkK={value:new THREE.Vector4(k,soft,.46*(1-soft),seen)}
 root.traverse(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material))return;const from=o.material as THREE.Material,made=inks.get(from)??new Map<string,THREE.Material>();let to=made.get(id)
  if(!to){to=from.clone();to.customProgramCacheKey=()=>'fade';to.onBeforeCompile=x=>{Object.assign(x.uniforms,{inkC,inkR,inkK});x.vertexShader='varying vec3 vInk;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 inkAt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ninkAt=instanceMatrix*inkAt;\n#endif\nvInk=(modelMatrix*inkAt).xyz;')
    x.fragmentShader='varying vec3 vInk;uniform vec3 inkC,inkR;uniform vec4 inkK;\nfloat inkH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float inkN(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(inkH(i),inkH(i+vec2(1,0)),f.x),mix(inkH(i+vec2(0,1)),inkH(i+vec2(1,1)),f.x),f.y);}\n'+x.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\nvec3 inkQ=vInk;if(inkK.w>0.)inkQ=cameraPosition+(vInk-cameraPosition)*((inkC.z-cameraPosition.z)/(vInk.z-cameraPosition.z));vec3 inkA=abs(inkQ-inkC)/inkR;vec2 inkP=vec2(inkQ.x+inkQ.z*.37,inkQ.y+inkQ.z);float inkD=inkK.w>0.?pow(dot(pow(inkA,vec3(inkK.w)),vec3(1.)),1./inkK.w):length(inkA);gl_FragColor.a*=inkK.x*(1.-smoothstep(inkK.y,1.,inkD+(.6*inkN(inkP*1.3)+.4*inkN(inkP*3.7)-.5)*inkK.z));')};made.set(id,to);inks.set(from,made)}
  o.material=to});return root
}
function weld(root:THREE.Object3D){
 root.updateMatrixWorld(true);const sets=new Map<string,{home:THREE.Object3D;mat:THREE.Material;cast:boolean;list:THREE.Mesh[]}>()
 const walk=(o:THREE.Object3D,home:THREE.Object3D)=>{if(o.userData.joint)home=o;if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!o.userData.live&&o.material instanceof THREE.MeshPhysicalMaterial&&!o.material.transparent){const k=home.uuid+o.material.uuid+o.castShadow,s=sets.get(k)??{home,mat:o.material,cast:o.castShadow,list:[]};s.list.push(o);sets.set(k,s)}for(const c of o.children)walk(c,home)}
 walk(root,root)
 for(const {home,mat,cast,list} of sets.values()){if(list.length<2)continue;const inv=home.matrixWorld.clone().invert(),g=mergeGeometries(list.map(m=>(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld))));for(const m of list)m.removeFromParent();const m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;home.add(m)}
}
/** Superellipsoid: n=2 is an ellipsoid, higher n squarer. */
function shell(w:World,a:number,b:number,c:number,n:number,mat:THREE.Material,pos:V3,parent:THREE.Object3D,seg=40){
 const g=new THREE.SphereGeometry(1,w.seg(seg),w.seg(Math.round(seg*.62))),p=g.getAttribute('position'),q=g.getAttribute('normal'),v=new THREE.Vector3()
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=(Math.abs(x)**n+Math.abs(y)**n+Math.abs(z)**n)**(-1/n),f=(t:number,s:number)=>Math.sign(t)*Math.abs(t*k)**(n-1)/s;p.setXYZ(i,x*k*a,y*k*b,z*k*c);v.set(f(x,a),f(y,b),f(z,c)).normalize();q.setXYZ(i,v.x,v.y,v.z)}
 return w.add(g,mat,pos,parent)
}
function palette(w:World){return{
 yellow:w.mat(0xffbe1a,{roughness:.34,clearcoat:.8,clearcoatRoughness:.14}),dark:w.mat(0x272c33,{roughness:.45,clearcoat:.35}),grey:w.mat(0x9aa6ad,{roughness:.5,metalness:.3}),white:w.mat(0xf4f5f2,{roughness:.45,clearcoat:.4}),steel:w.mat(0xdfe4e7,{metalness:1,roughness:.22}),
 blue:w.mat(0x1f69c4,{roughness:.4,clearcoat:.5}),teal:w.mat(0x18a6a8,{roughness:.26,metalness:.35,clearcoat:1,clearcoatRoughness:.06}),coral:w.mat(0xf05a3c,{roughness:.3,clearcoat:.9}),rubber:w.mat(0x33393f,{roughness:.85}),rib:w.mat(0xe8ecec,{roughness:.6}),
 arc:w.mat(0xcfeaff,{glow:9}),amber:w.mat(0xffb23a,{glow:2.6}),green:w.mat(0x46e08a,{glow:2.0})}}
type P=ReturnType<typeof palette>
const RX:V3=[Math.PI/2,0,0]
type Arm={yaw:THREE.Group;upper:THREE.Group;fore:THREE.Group;wrist:THREE.Group;tip:THREE.Group;L1:number;L2:number;pos:V3;s:number;shoulder:number;tool:number}
const SH=1.02,OFF=.16
/** Six-axis arm. Local frame: reaches along +X of the turret; shoulder, elbow and wrist pitch about Z. */
function arm(w:World,p:P,pos:V3,s:number,L1:number,L2:number,kind:'weld'|'grip',col:THREE.Material=p.yellow):Arm{
 const root=w.group(w.scene,...pos);root.scale.setScalar(s);w.lathe([[.001,0],[.56,0],[.56,.10],[.46,.13],[.44,.40],[.40,.46],[.001,.46]],p.dark,[0,0,0],root,false);w.scatter(8,new THREE.CylinderGeometry(.045,.045,.05,6),p.steel,(o,i)=>{const a=i/8*TAU+.2;o.position.set(Math.cos(a)*.50,.115,Math.sin(a)*.50)},root)
 const yaw=joint(w,root,0,.46,0);w.cyl(.40,.43,.16,col,[0,.08,0],yaw,40);w.box(.62,.60,.56,col,[-.02,.38,0],yaw,.14);w.box(.42,.34,.46,p.dark,[-.40,.30,0],yaw,.06)
 for(const d of [-1,1]){w.cyl(.25,.25,.12,col,[OFF,SH-.46,d*.27],yaw,36).rotation.set(...RX);w.cyl(.16,.16,.05,p.dark,[OFF,SH-.46,d*.345],yaw,28).rotation.set(...RX)}
 const upper=joint(w,yaw,OFF,SH-.46,0);w.cyl(.23,.23,.40,p.dark,[0,0,0],upper,32).rotation.set(...RX);const link=new THREE.Shape();link.moveTo(-.02,-.22);link.lineTo(L1,-.155);link.absarc(L1,0,.155,-Math.PI/2,Math.PI/2,false);link.lineTo(-.02,.22);link.absarc(-.02,0,.22,Math.PI/2,Math.PI*1.5,false);w.extrude(link,.20,col,[0,0,-.10],upper,.045);const cut=new THREE.Shape();cut.moveTo(.32,-.085);cut.lineTo(L1-.26,-.06);cut.lineTo(L1-.26,.06);cut.lineTo(.32,.085);cut.closePath();w.extrude(cut,.292,p.dark,[0,0,-.146],upper,.006);w.tube([[.0,.25,.0],[L1*.35,.34,.05],[L1*.75,.29,.05],[L1,.24,.0]],.045,p.rubber,upper)
 const fore=joint(w,upper,L1,0,0);w.cyl(.205,.205,.40,col,[0,0,0],fore,36).rotation.set(...RX);for(const d of [-1,1])w.cyl(.12,.12,.03,p.dark,[0,0,d*.21],fore,28).rotation.set(...RX);w.box(.46,.34,.36,col,[-.03,.13,0],fore,.10);w.add(new THREE.CylinderGeometry(.105,.17,L2-.42,w.seg(28)),col,[.22+(L2-.42)/2,.06,0],fore,[0,0,-Math.PI/2]);w.cyl(.125,.125,.06,p.dark,[L2-.20,.045,0],fore,28).rotation.z=Math.PI/2;w.box(.26,.17,.17,p.dark,[L2-.09,.015,0],fore,.05);w.tube([[-.15,.32,.0],[L2*.35,.33,.03],[L2*.7,.25,.05],[L2-.08,.13,.06]],.040,p.rubber,fore)
 const wrist=joint(w,fore,L2,0,0);w.cyl(.105,.105,.22,col,[0,0,0],wrist,26).rotation.set(...RX);w.cyl(.075,.075,.16,p.steel,[0,-.14,0],wrist,24);const tip=joint(w,wrist,0,-.24,0);let tool=.62
 if(kind==='weld'){w.cyl(.11,.11,.05,p.dark,[0,0,0],tip,28);w.box(.15,.18,.15,p.dark,[0,-.09,0],tip,.03);w.cyl(.040,.050,.20,p.steel,[0,-.24,0],tip,18);w.cyl(.022,.040,.10,w.mat(0xd98a4a,{metalness:1,roughness:.3}),[0,-.36,0],tip,16);w.tube([[.0,-.08,-.08],[.0,.02,-.22],[-.05,.22,-.24],[-.1,.38,-.10]],.028,p.rubber,tip);tool=.66}else{w.box(.34,.08,.18,p.dark,[0,-.03,0],tip,.02);for(const d of [-1,1]){w.box(.05,.26,.13,p.steel,[d*.15,-.18,0],tip,.012);w.box(.055,.09,.14,p.coral,[d*.137,-.28,0],tip,.012)}tool=.56}
 w.contact(pos[0],pos[2],.85*s,.85*s,.6,pos[1]+.01);return{yaw,upper,fore,wrist,tip,L1,L2,pos,s,shoulder:SH,tool}
}
/** Closed-form reach: tool stays vertical, elbow stays high. */
function reach(a:Arm,x:number,y:number,z:number,spin=0){const dx=(x-a.pos[0])/a.s,dz=(z-a.pos[2])/a.s,r=Math.hypot(dx,dz)-OFF,h=(y-a.pos[1])/a.s+a.tool-a.shoulder,d=clamp(Math.hypot(r,h),Math.abs(a.L1-a.L2)+.02,a.L1+a.L2-.004),base=Math.atan2(h,r),A=Math.acos(clamp((a.L1**2+d*d-a.L2**2)/(2*a.L1*d),-1,1)),B=Math.acos(clamp((a.L1**2+a.L2**2-d*d)/(2*a.L1*a.L2),-1,1));a.yaw.rotation.y=Math.atan2(-dz,dx);a.upper.rotation.z=base+A;a.fore.rotation.z=B-Math.PI;a.wrist.rotation.z=-(a.upper.rotation.z+a.fore.rotation.z);a.tip.rotation.y=spin}
/** Compact car body in primer: pierced cabin, arches, skid. Length runs along X, 2.5 units. */
function carBody(w:World,p:P,parent:THREE.Object3D,s:number,paint:THREE.Material){
 const g=w.group(parent);g.scale.setScalar(s);const D=.98,b=new THREE.Shape();b.moveTo(-1.20,.20);b.lineTo(-1.02,.20);b.absarc(-.78,.20,.245,Math.PI,0,true);b.lineTo(.53,.20);b.absarc(.78,.20,.245,Math.PI,0,true);b.lineTo(1.20,.22);b.quadraticCurveTo(1.27,.36,1.22,.50);b.quadraticCurveTo(1.12,.60,.70,.66);b.lineTo(-1.10,.68);b.quadraticCurveTo(-1.26,.62,-1.24,.40);b.quadraticCurveTo(-1.24,.26,-1.20,.20);const body=w.extrude(b,D-.12,paint,[0,0,-(D-.12)/2],g,.06);body.name='body'
 const c=new THREE.Shape();c.moveTo(-1.04,.66);c.bezierCurveTo(-.98,.95,-.80,1.10,-.50,1.12);c.lineTo(.02,1.12);c.bezierCurveTo(.30,1.10,.48,.90,.72,.66);c.closePath();const win=(pts:[number,number][])=>{const h=new THREE.Path();pts.forEach(([x,y],i)=>i?h.lineTo(x,y):h.moveTo(x,y));h.closePath();c.holes.push(h)};win([[-.90,.72],[-.40,.72],[-.40,1.05],[-.56,1.05],[-.78,.97]]);win([[-.31,.72],[.52,.72],[.26,.98],[.02,1.05],[-.31,1.05]]);for(const d of [-1,1])w.extrude(c,.03,paint,[0,0,d*.415-.015],g,.015)
 w.box(.70,.045,.86,paint,[-.24,1.115,0],g,.02);for(const [x,y,l,r] of [[.42,.90,.62,-.80],[-.90,.90,.50,1.18]] as const)for(const d of [-1,1])w.box(l,.05,.05,paint,[x,y,d*.40],g,.015).rotation.z=r;w.box(.05,.05,.84,paint,[.70,.68,0],g,.015);w.box(1.4,.02,.78,p.dark,[-.2,.685,0],g,.005)
 for(const d of [-1,1]){w.box(.10,.11,.17,p.white,[1.225,.46,d*.32],g,.03);w.box(.06,.13,.14,p.coral,[-1.23,.50,d*.37],g,.02);w.box(.12,.022,.02,p.steel,[-.24,.60,d*.497],g,.006);w.box(.12,.022,.02,p.steel,[-.98+.42,.60,d*.497],g,.006);for(const x of [-.355,.42])w.box(.010,.44,.006,p.dark,[x,.44,d*.4925],g,.002)}for(const x of [-.78,.78])w.cyl(.21,.21,.70,p.rubber,[x,.20,0],g,32).rotation.set(...RX);return g
}
/** Low roller line with guarded sides; returns the belt texture scroller. */
function line(w:World,p:P,W:number,at:V3,D:number,h:number){w.box(W,.10,.10,p.blue,[at[0],h,at[2]+D/2],undefined,.03);w.box(W,.10,.10,p.blue,[at[0],h,at[2]-D/2],undefined,.03);const n=Math.round(W/.26),rollers=live(w.scatter(n,new THREE.CylinderGeometry(.075,.075,D-.12,w.seg(14)),p.steel,()=>{}));const legs=Math.max(2,Math.round(W/1.6));w.scatter(legs*2,new THREE.BoxGeometry(.09,h,.09),p.grey,(o,i)=>{o.position.set(at[0]+((Math.floor(i/2)+.5)/legs-.5)*W,h/2,at[2]+(i%2?1:-1)*D/2)});w.box(W,.16,.02,w.mat(0x3b444d,{roughness:.6}),[at[0],h-.14,at[2]+D/2+.02],undefined,.005);const o=new THREE.Object3D(),mark=live(w.scatter(n,new THREE.BoxGeometry(.012,D-.2,.012),p.dark,()=>{}));mark.castShadow=false;return(travel:number)=>{for(let i=0;i<n;i++){const x=at[0]+((i+.5)/n-.5)*W,a=-travel/.075;o.position.set(x,h+.0,at[2]);o.rotation.set(Math.PI/2,0,0);o.updateMatrix();rollers.setMatrixAt(i,o.matrix);o.position.set(x+Math.cos(a)*.076,h+Math.sin(a)*.076,at[2]);o.updateMatrix();mark.setMatrixAt(i,o.matrix)}rollers.instanceMatrix.needsUpdate=mark.instanceMatrix.needsUpdate=true}}
/** Ballistic welding sparks, each a streak along its velocity. */
function sparks(w:World,n:number){const m=live(w.scatter(n,new THREE.CylinderGeometry(.010,.002,1,5),w.mat(0xffc05a,{glow:7}),()=>{}));m.castShadow=false;const o=new THREE.Object3D(),v=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);return(t:number,at:V3,on:number,floor:number)=>{for(let i=0;i<n;i++){const life=.45+.5*hash(i,1),q=t/life+hash(i,2),k=(q%1)*life,seed=Math.floor(q)%97,a=hash(i,3,seed)*TAU,r=.5+1.5*hash(i,4,seed),vy=1.0+2.0*hash(i,5,seed);v.set(Math.cos(a)*r,vy-5.2*k,Math.sin(a)*r);const y=at[1]+vy*k-2.6*k*k;o.position.set(at[0]+Math.cos(a)*r*k,Math.max(floor,y),at[2]+Math.sin(a)*r*k);o.quaternion.setFromUnitVectors(up,v.clone().normalize());const s=on*(1-k/life)*(y>floor?1:0);o.scale.set(s+1e-4,(.05+.045*v.length())*s+1e-4,s+1e-4);o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.instanceMatrix.needsUpdate=true}}
/** Shop floor under a free-standing truss portal from x0 to x1; the wall behind it is only a breath of daylight. */
function hall(w:World,p:P,W:number,z:number,H:number,x0:number,x1:number,ground:[V3,V3,number,number]){const cx=(x0+x1)/2,L=x1-x0;const t=w.paint(384,384,(u,v)=>{const x=(u-.5)*W,q=(v-.5)*W,n=clamp(.5+.5*fbm(x*.5,q*.5,4,5)),g=Math.min(Math.abs(x/3-Math.round(x/3))*3,Math.abs(q/3-Math.round(q/3))*3);let c=mixRGB(rgb(0xc3ced2),rgb(0xdde4e4),n);if(g<.02)c=mixRGB(c,rgb(0x8fa0a8),.6);if(Math.abs(q+2.35)<.07||Math.abs(q-1.75)<.07)c=rgb(0xffc72e);return c});fade(w.add(new THREE.PlaneGeometry(W,W),w.mat(0xffffff,{map:t,roughness:.3,clearcoat:.6,clearcoatRoughness:.2}),[0,0,0],w.scene,[-Math.PI/2,0,0]),...ground);const into=w.scene.children.length;w.box(W,H+4,.3,p.white,[0,H/2,z]);w.box(W,.9,.1,p.blue,[0,.45,z+.2],undefined,.02)
 const n=Math.round(W/3);w.scatter(n,new THREE.BoxGeometry(2.0,H*.36,.08),w.mat(0xfff7e4,{glow:.25}),(o,i)=>{o.position.set((i-(n-1)/2)*3,H*.60,z+.18)}).castShadow=false;w.scatter(n*2,new THREE.BoxGeometry(.05,H*.36,.10),p.grey,(o,i)=>{o.position.set((Math.floor(i/2)-(n-1)/2)*3+(i%2?.33:-.33),H*.60,z+.2)})
 for(const o of w.scene.children.slice(into))fade(o,[cx,H*.55,-3.6],[L*.52,H*.62,1],.34,.35,4)
 const Z=-3.6,y=H-.1,m=Math.max(2,Math.round(L/1.8))*2;w.scatter(m,new THREE.BoxGeometry(.07,1,.07),p.blue,(o,i)=>{o.position.set(x0+(i+.5)*L/m,y-.29,Z);o.rotation.z=(i%2?1:-1)*Math.atan2(L/m,.60);o.scale.y=Math.hypot(L/m,.60)});for(const d of [0,-.68])w.box(L+.3,.09,.12,p.blue,[cx,y+d+.05,Z],undefined,.02);for(const x of [x0,x1]){w.box(.20,H,.24,p.blue,[x,H/2,Z],undefined,.03);w.box(.44,.08,.44,p.grey,[x,.04,Z],undefined,.02);w.contact(x,Z,.6,.5,.4)}
}
/** Hero: a welding cell closing a roof seam while the line waits. */
function hero(w:World){
 const p=palette(w);hall(w,p,24,-8.2,5.0,-3.0,.92,[[.0,0,-.4],[2.4,99,3.4],1,.45]);const belt=w.scene.children.length
 const roll=line(w,p,8,[0,0,.95],1.2,.42),cars=[0,1].map(()=>{const g=joint(w,w.scene,0,.50,.95);return g});for(const g of cars)carBody(w,p,g,.94,p.teal);for(const g of cars)w.box(2.5,.07,.7,p.dark,[0,.03,0],g,.02);for(const o of w.scene.children.slice(belt))fade(o,[.12,.6,.95],[1.8,99,99],1,.76)
 const a=arm(w,p,[1.02,0,-.62],1.30,1.66,1.48,'weld'),b=arm(w,p,[-1.75,0,-3.9],1.12,1.45,1.3,'grip'),c=arm(w,p,[-2.55,0,-5.6],1.1,1.45,1.3,'grip')
 // Guard fence, drum and signal tower
 for(const x of [-.86,1.62])w.box(.07,.98,.07,p.yellow,[x,.49,2.30],undefined,.02);w.scatter(9,new THREE.CylinderGeometry(.012,.012,2.46,6),p.dark,(o,i)=>{o.position.set(.38,.22+i*.075,2.30);o.rotation.z=Math.PI/2});w.box(2.54,.06,.06,p.yellow,[.38,.90,2.30],undefined,.02);w.box(2.54,.06,.06,p.yellow,[.38,.14,2.30],undefined,.02);w.box(.62,.36,.03,w.mat(0xffffff,{map:w.paint(96,56,(u,v)=>{const x=u*1.7-.85,y=v-.5,tri=Math.max(Math.abs(x)*1.75+(y+.0)*1.0-.30,-y-.30),bang=(Math.abs(x)<.035&&y>-.08&&y<.16)||Math.hypot(x,y+.17)<.045;return tri<0?(tri>-.07||bang?rgb(0x22262b):rgb(0xffc72e)):rgb(0xf4f5f2)}),roughness:.5}),[.95,.52,2.34],undefined,.01)
 w.cyl(.035,.035,2.0,p.steel,[-1.22,1.0,-1.75],undefined,14);for(const [i,m] of [p.green,p.amber,w.mat(0xff4a3a,{glow:.25})].entries())w.cyl(.085,.085,.15,m,[-1.22,2.08+i*.17,-1.75],undefined,24);w.box(.62,1.35,.5,p.white,[-1.42,.68,-1.9],undefined,.05);w.contact(-1.4,-1.8,.7,.6,.5)
 const spray=sparks(w,70),flash=w.lamp(0xbfe2ff,0,[0,1.9,.9],3.4),spot=live(w.ball(.055,p.arc,[0,0,0],undefined,14));spot.castShadow=false;
 inkless(w.beam(0xfff2cf,.20,.7,2.2,8,[2.0,4.2,-3.4],[0,0,-.5])).renderOrder=4;inkless(w.beam(0xfff2cf,.15,.6,2.0,8,[-.6,4.6,-4.8],[0,0,-.5])).renderOrder=4;w.lamp(0xffe2b0,8,[-2.4,3.4,2.6],7);w.motes(40,{box:[5,5,4],center:[0,2.6,-.5],size:.03,color:0xfff2d6,power:1.0,flow:[.04,.03,0]});weld(w.scene)
 return(t:number)=>{const C=9,u=t%C,n=t/C|0,move=smooth(6.6,8.7,u),travel=(n+move)*5.4;cars[0]!.position.x=move*5.4;cars[1]!.position.x=-5.4+move*5.4;for(const g of cars)g.visible=Math.abs(g.position.x)<4.6;roll(travel%47.1239)
  // Seam path along the roof edge, then clear
  const on=smooth(1.0,1.15,u)*(1-smooth(5.55,5.7,u)),k=smooth(1.0,5.6,u),down=smooth(.15,1.0,u)*(1-smooth(5.7,6.6,u)),x=.36-.72*k,y=1.590+.62*(1-down),z=.95+.37;reach(a,x+.2*(1-down),y,z-.42*(1-down),.2*Math.sin(t*.8));const f=on*(.92+.08*Math.sin(t*9.1)*Math.sin(t*5.3));flash.position.set(x,y+.12,z+.18);flash.intensity=7*f;spot.position.set(x,y,z);spot.scale.setScalar(.35+.9*f);spot.visible=on>.05;spray(t,[x,y,z],on,.50)
  reach(b,-.75+.5*Math.sin(t*.5),1.3+.5*Math.sin(t*.9)**2,-2.7+.4*Math.cos(t*.5),t*.3);reach(c,-1.55+.6*Math.sin(t*.45+2),1.2+.6*Math.cos(t*.8)**2,-4.4+.4*Math.cos(t*.45),0)}
}
/** Wide: the body shop, three stations deep in rhythm. */
function shop(w:World){
 const p=palette(w);hall(w,p,36,-7.5,2.75,-6.6,6.2,[[0,0,-.3],[6.2,99,2.7],1,.5]);const belt=w.scene.children.length,roll=line(w,p,16,[0,0,.45],1.0,.42),GAP=3.05,paints=[p.teal,p.coral,p.teal,p.coral],cars=[0,1,2,3].map(i=>{const g=joint(w,w.scene,0,.49,.45);carBody(w,p,g,.86,paints[i]!);w.box(2.1,.06,.6,p.dark,[0,.03,0],g,.015);return g});for(const o of w.scene.children.slice(belt))fade(o,[.0,.6,.45],[5.45,99,99],1,.82)
 const xs=[-3.55,-.48,2.60],arms=xs.map((x,i)=>arm(w,p,[x+(i===1?0:.35),0,-1.15],1.0,1.24,1.08,i===1?'grip':'weld'));const spray=[sparks(w,34),sparks(w,34)],spots=[0,1].map(()=>{const s=live(w.ball(.045,p.arc,[0,0,0],undefined,12));s.castShadow=false;return s}),flash=w.lamp(0xbfe2ff,0,[-3.4,1.5,.8],3),flash2=w.lamp(0xbfe2ff,0,[2.7,1.5,.8],3)
 const roof=joint(w,arms[1]!.tip,0,-.33,0);w.box(.62,.035,.52,p.teal,[0,0,0],roof,.015)
 // Autonomous tugger with parts, cabinets, tower lights
 const agv=joint(w,w.scene,0,0,1.55);w.box(1.15,.20,.62,p.white,[0,.19,0],agv,.07);w.box(1.17,.05,.64,p.blue,[0,.13,0],agv,.02);w.box(.04,.05,.40,p.green,[.575,.21,0],agv,.01);for(const x of [-.36,.36])w.cyl(.09,.09,.58,p.rubber,[x,.09,0],agv,20).rotation.set(...RX);w.box(.92,.04,.50,p.dark,[-.02,.31,0],agv,.01);w.scatter(4,new THREE.CylinderGeometry(.095,.095,.17,w.seg(24)),p.steel,(o,i)=>{o.position.set(-.33+i*.21,.42,0)},agv);w.scatter(4,new THREE.CylinderGeometry(.05,.05,.19,w.seg(16)),p.coral,(o,i)=>{o.position.set(-.33+i*.21,.43,0)},agv);w.cyl(.05,.05,.08,p.dark,[.46,.35,0],agv,18);fade(agv,[.15,.3,1.55],[5.1,99,99],1,.75)
 for(const x of [-2.0,1.06,4.2]){w.box(.55,1.05,.40,p.white,[x,.53,-1.55],undefined,.04);w.box(.36,.24,.02,w.mat(0x7fd4ff,{glow:.8}),[x,.80,-1.34],undefined,.006);w.cyl(.025,.025,.5,p.steel,[x+.18,1.30,-1.55],undefined,10);for(const [i,m] of [p.green,p.amber].entries())w.cyl(.055,.055,.10,m,[x+.18,1.58+i*.11,-1.55],undefined,18)}
 for(const x of [-3.0,2.0])inkless(w.beam(0xfff2cf,.18,.6,1.9,6,[x,2.6,-3.2],[0,0,-.5])).renderOrder=4;w.lamp(0xffe2b0,10,[-2.6,3,3],8);w.motes(60,{box:[11,2.6,3],center:[0,1.4,0],size:.022,color:0xfff2d6,power:.9,flow:[.04,.02,0]});weld(w.scene)
 return(t:number)=>{const C=8,u=t%C,n=t/C|0,mv=smooth(5.7,7.6,u);cars.forEach((g,i)=>{g.position.x=.16+xs[0]!-GAP+((i+n)%4+mv)*GAP;g.visible=Math.abs(g.position.x)<7.2});roll(((n%31)+mv)*GAP)
  const on=smooth(.9,1.05,u)*(1-smooth(4.9,5.05,u)),down=smooth(.1,.9,u)*(1-smooth(5.05,5.8,u)),k=smooth(.9,5,u);[0,2].forEach((q,j)=>{const x=xs[q]!+.10+(j?-.35+.62*k:.27-.62*k),y=1.505+.42*(1-down),z=.45+.30-.30*(1-down);reach(arms[q]!,x,y,z,0);const f=on*(.92+.08*Math.sin(t*(9+j))*Math.sin(t*5+j));spots[j]!.position.set(x,y,z);spots[j]!.scale.setScalar(.3+.8*f);spots[j]!.visible=on>.05;spray[j]!(t+j*3.3,[x,y,z],on,.5);const l=j?flash2:flash;l.position.set(x,y+.1,z+.25);l.intensity=5*f})
  const q=smooth(.6,2.2,u)*(1-smooth(4.4,5.6,u));reach(arms[1]!,xs[1]!+.55-.55*q,2.15-.42*smooth(1.5,2.2,u)*(1-smooth(2.6,3.4,u)),-.55+.92*q,.4*(1-q));roof.scale.setScalar(u<2.3?1:Math.max(.0001,smooth(6.4,6.9,u)));const a=(t*.055)%1;agv.position.x=-6.6+13.2*a;agv.position.y=.004*Math.sin(t*19)}
}
export default {
 kind:'theme',id:'factory-automation',title:'Factory automation',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,hero):createWorld(ctx,{...look,print:{keep:[9,11],air:0,patch:[.5,.4,.66,.85]},camera:{pos:[.9,2.5,10.6],target:[0,1.10,0],fov:15.6,drift:.5},sun:{...look.sun,area:7.5}},shop)
} satisfies ThemeAsset
