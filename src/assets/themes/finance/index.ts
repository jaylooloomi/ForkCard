import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { fbm, mix, mixRGB, rgb, smooth, TAU } from '../../kit/noise.ts'

const strongroom:Look={
 sky:{top:0xc6d6ea,horizon:0x43597a,ground:0x121a28,power:.95},fog:{color:0x1c2a40,near:11,far:26},
 sun:{dir:[1.0,1.35,1.5],color:0xe8f0ff,power:3.0,area:4.6},ambient:.72,
 camera:{pos:[.25,2.35,9.7],target:[0,2.05,0],fov:33,drift:.42},
 exposure:1.05,bloom:.6,tilt:.22,focusY:.5,shadowTint:0x64779c,lightTint:0x8e8570,print:{keep:[9,11],air:.25,patch:[.66,.5,.56,.68]}
}
const mint:Look={...strongroom,camera:{pos:[-.6,1.55,12.6],target:[0,1.05,0],fov:11.8,drift:.45},sun:{dir:[-.9,1.4,1.3],color:0xf2f5ff,power:2.6,area:7},tilt:.16,focusY:.42,exposure:1.36,print:{keep:[9,11],air:.35,patch:[.5,.4,.58,.64]}}
/** Ink that soaks away round `at`: full up to `core`, gone at one radius `r`. Floors, counters and backdrops end in the bare stock, never at an edge. */
function soak<M extends THREE.Material>(from:M,at:V3,r:V3,core=.35,ink=1):M{
 const m=from.clone() as M,v=(a:V3)=>`vec3(${a.map(n=>n.toFixed(3)).join()})`
 m.onBeforeCompile=x=>{x.vertexShader='varying vec3 vSoak;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 soakAt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nsoakAt=instanceMatrix*soakAt;\n#endif\nvSoak=(modelMatrix*soakAt).xyz;')
  x.fragmentShader='varying vec3 vSoak;\n'+x.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>\nvec3 soakQ=vSoak*2.6;gl_FragColor.a=${ink.toFixed(3)}*(1.-smoothstep(${core.toFixed(3)},1.,length((vSoak-${v(at)})/${v(r)})+.07*sin(soakQ.x+1.8*sin(soakQ.z*.8+soakQ.y))+.05*sin(soakQ.z*2.1+soakQ.x*1.7-soakQ.y)));`)}
 m.customProgramCacheKey=()=>`soak ${v(at)}${v(r)}${core} ${ink}`;return m
}
/** Light without ink: beams, halos and dust brighten what is printed but never print a shape of their own on bare stock. */
const hush=<T extends THREE.Object3D>(o:T):T=>{const k=(o as unknown as THREE.Mesh).material as THREE.Material,add=k.blending===THREE.AdditiveBlending;k.blending=THREE.CustomBlending;k.blendDst=add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor;k.blendSrcAlpha=THREE.ZeroFactor;k.blendDstAlpha=THREE.OneFactor;return o}
/** Merge still meshes sharing a material into one draw each; `live` subtrees stay separate. */
function fuse(root:THREE.Object3D,live:readonly THREE.Object3D[]=[]){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map<string,THREE.Mesh[]>()
 const walk=(o:THREE.Object3D)=>{if(live.includes(o))return;for(const c of o.children)walk(c);if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!o.children.length&&o.material instanceof THREE.MeshPhysicalMaterial){const k=o.material.uuid+o.castShadow+o.renderOrder;sets.set(k,[...(sets.get(k)??[]),o])}}
 walk(root)
 for(const list of sets.values()){if(list.length<2)continue
  const first=list[0]!,parts=list.map(m=>{const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));m.removeFromParent();m.geometry.dispose();return g})
  const m=new THREE.Mesh(mergeGeometries(parts),first.material);m.castShadow=first.castShadow;m.receiveShadow=first.receiveShadow;m.renderOrder=first.renderOrder;root.add(m)}
}
const palette=(w:World)=>({
 steel:w.mat(0xc3cedb,{metalness:1,roughness:.24,grain:'metal',grainScale:1,grainDepth:.25}),polished:w.mat(0xe6edf5,{metalness:1,roughness:.12}),dark:w.mat(0x2a3648,{metalness:.7,roughness:.36}),navy:w.mat(0x24405f,{roughness:.36,clearcoat:.7,clearcoatRoughness:.2}),
 gold:w.mat(0xffc24a,{metalness:1,roughness:.2}),satin:w.mat(0xf2b13c,{metalness:1,roughness:.34}),black:w.mat(0x11161f,{roughness:.45,clearcoat:.4}),floor:w.mat(0x2b3a50,{roughness:.16,clearcoat:1,clearcoatRoughness:.05,grain:'stone',grainScale:4,grainDepth:.12})})
type P=ReturnType<typeof palette>
/** Cast ingot with tapered flanks. */
const ingot=(w:World,b=.52,h=.16,d=.24)=>{const g=new RoundedBoxGeometry(b,h,d,w.mobile?1:2,.022),q=g.getAttribute('position');for(let i=0;i<q.count;i++){const k=q.getY(i)/h+.5;q.setX(i,q.getX(i)*(1-.17*k));q.setZ(i,q.getZ(i)*(1-.26*k))}g.computeVertexNormals();return g}
/** Milled coin lying flat: raised rim and a struck ring. */
const coin=(w:World,r=.15,h=.032)=>new THREE.LatheGeometry(([[.001,h*.30],[r*.30,h*.34],[r*.36,h*.5],[r*.42,h*.30],[r*.80,h*.30],[r*.86,h*.5],[r*.98,h*.5],[r,h*.38],[r,-h*.38],[r*.98,-h*.5],[r*.86,-h*.5],[.001,-h*.4]] as const).slice().reverse().map(([a,b])=>new THREE.Vector2(a,b)),w.seg(26))
function bars(w:World,p:P,list:readonly (readonly [number,number,number,number])[],b=.52,h=.16,d=.24,parent?:THREE.Object3D){w.scatter(list.length,ingot(w,b,h,d),p.gold,(o,i)=>{const q=list[i]!;o.position.set(q[0],q[1]+h/2,q[2]);o.rotation.y=q[3]},parent);w.scatter(list.length,new RoundedBoxGeometry(b*.56,.010,d*.38,1,.004),p.satin,(o,i)=>{const q=list[i]!;o.position.set(q[0],q[1]+h,q[2]);o.rotation.y=q[3]},parent)}
/** Hero: the great door swings on its hinge and the reserve lights up. */
function hero(w:World){
 const p=palette(w),cy=2.55,R=1.16
 const at:V3=[.1,0,.8],r:V3=[2.4,9,2.9];w.box(14,.3,12,soak(p.floor,at,r),[0,-.15,1]);w.scatter(11,new THREE.BoxGeometry(.012,.004,7),soak(p.black,at,r),(o,i)=>{o.position.set((i-5)*.9,.001,1.6)})
 // The strongroom front: one armoured slab round the portal, standing free on the stock
 const plate=new THREE.Shape();plate.moveTo(-1.70,-.02);plate.lineTo(1.70,-.02);plate.lineTo(1.70,4.12);plate.quadraticCurveTo(1.70,4.62,1.20,4.62);plate.lineTo(-1.20,4.62);plate.quadraticCurveTo(-1.70,4.62,-1.70,4.12);plate.closePath();const hole=new THREE.Path();hole.absarc(0,cy,R+.05,0,TAU,true);plate.holes.push(hole);w.extrude(plate,.5,p.navy,[0,0,-1.0],undefined,.02)
 for(const x of [-1.62,1.62])w.box(.06,4.1,.05,p.dark,[x,2.05,-.47],undefined,.01);for(const y of [.72,4.40])w.box(y<1?3.4:3.1,.06,.05,p.dark,[0,y,-.47],undefined,.01);const rv:V3[]=[];for(let i=0;i<9;i++)for(const y of [.62,.82,4.30,4.50])rv.push([-1.48+i*.37,y,-.46]);w.scatter(rv.length,new THREE.SphereGeometry(.030,w.seg(12),w.seg(6)),p.steel,(o,i)=>{o.position.set(...rv[i]!);o.scale.z=.55})
 const ring=(q:readonly (readonly [number,number])[],m:THREE.Material,par?:THREE.Object3D)=>{const o=w.lathe([...q].reverse(),m,[0,0,0],par,false);o.rotation.x=Math.PI/2;return o}
 const jamb=w.group(w.scene,0,cy,-.52);ring([[R-.02,-.55],[R-.02,.02],[R+.03,.10],[R+.08,.12],[R+.23,.12],[R+.27,.09],[R+.27,-.05]],p.steel,jamb);w.scatter(24,new THREE.CylinderGeometry(.038,.038,.05,6),p.polished,(o,i)=>{const a=(i+.5)/24*TAU;o.position.set(Math.cos(a)*(R+.155),Math.sin(a)*(R+.155),.135);o.rotation.set(Math.PI/2,0,0)},jamb)
 // Interior: shelves of bullion in warm light
 w.box(3.4,4,.1,w.mat(0x8a6324,{roughness:.7,emissive:0xffa030,glow:.32}),[0,cy,-3.1]);w.box(.1,4,2.4,p.dark,[-1.5,cy,-2.1]);w.box(.1,4,2.4,p.dark,[1.5,cy,-2.1]);w.box(3,.1,2.4,p.dark,[0,1.28,-2.0]);const inside:[number,number,number,number][]=[];for(let s=0;s<4;s++){w.box(2.9,.05,.7,p.steel,[0,1.46+s*.60,-2.45],undefined,.01);for(let i=0;i<10;i++)for(let k=0;k<2+((i*7+s*3)%2);k++)inside.push([-1.25+i*.275+(k%2)*.02,1.485+s*.60+k*.13,-2.3,Math.PI/2])}bars(w,p,inside,.42,.13,.235)
 // Door: stepped forged disc on a knuckle hinge
 const door=w.group(w.scene,-R-.16,cy,-.36),d=w.group(door,R+.16,0,0);ring([[.001,.30],[.34,.30],[.36,.27],[.38,.20],[.70,.20],[.72,.235],[.76,.245],[.80,.235],[.82,.17],[R-.10,.17],[R-.03,.12],[R-.02,.04],[R-.05,-.05],[R-.05,-.32],[R-.14,-.36],[.001,-.36]],p.steel,d)
 w.torus(.945,.012,p.gold,[0,0,.172],d);w.torus(.60,.010,p.gold,[0,0,.202],d);w.scatter(16,new THREE.CylinderGeometry(.034,.040,.05,w.seg(16)),p.polished,(o,i)=>{const a=(i+.5)/16*TAU;o.position.set(Math.cos(a)*1.01,Math.sin(a)*1.01,.165);o.rotation.x=Math.PI/2},d)
 w.scatter(12,new RoundedBoxGeometry(.16,.055,.03,2,.012),p.dark,(o,i)=>{const a=(i+.5)/12*TAU;o.position.set(Math.cos(a)*.88,Math.sin(a)*.88,.172);o.rotation.z=a},d)
 const boltGeo=new THREE.CylinderGeometry(.055,.055,.34,w.seg(20)),bolts=Array.from({length:12},(_,i)=>{const a=i/12*TAU,g=w.group(d,0,0,-.18);g.rotation.z=a;return w.add(boltGeo,p.polished,[R-.17,0,0],g,[0,0,Math.PI/2])})
 const wheel=w.group(d,0,0,.40);w.torus(.50,.042,p.polished,[0,0,.06],wheel);for(let i=0;i<5;i++){const a=i/5*TAU+Math.PI/2,s=w.group(wheel);s.rotation.z=a;w.add(new THREE.CylinderGeometry(.026,.038,.62,w.seg(16)),p.polished,[.31,0,.03],s,[0,0,Math.PI/2]);w.ball(.062,p.gold,[.645,0,.06],s,18)}w.add(new THREE.CylinderGeometry(.13,.15,.22,w.seg(32)),p.gold,[0,0,0],wheel,[Math.PI/2,0,0]);w.add(new THREE.CylinderGeometry(.085,.10,.05,w.seg(32)),p.polished,[0,0,.13],wheel,[Math.PI/2,0,0])
 // Combination dials
 const dial=w.paint(96,96,(u,v)=>{const x=u-.5,y=v-.5,r=Math.hypot(x,y),a=(Math.atan2(y,x)/TAU+1)%1,t=Math.abs(((a*50)%1)-.5),long=Math.round(a*50)%5===0;return r>.36&&r<.46&&t>(long?.34:.42)&&(long||r>.41)?rgb(0xf6f0dc):r<.2?rgb(0xb9c6d6):rgb(0x121a26)});const dials=[-1,1].map(s=>{const a=s>0?-.30:Math.PI+.30,g=w.group(d,Math.cos(a)*.70,Math.sin(a)*.70,.245);w.add(new THREE.CylinderGeometry(.105,.115,.05,w.seg(32)),p.polished,[0,0,0],g,[Math.PI/2,0,0]);w.add(new THREE.CircleGeometry(.094,w.seg(32)),w.mat(0xffffff,{map:dial,roughness:.3}),[0,0,.027],g);w.add(new THREE.CylinderGeometry(.030,.034,.06,12),p.gold,[0,0,.05],g,[Math.PI/2,0,0]);return g})
 for(const y of [-.62,.62]){w.cyl(.10,.10,.34,p.steel,[0,y,.10],door,28);w.box(.62,.17,.12,p.steel,[.34,y,.17],door,.04);w.scatter(2,new THREE.CylinderGeometry(.035,.035,.05,6),p.polished,(o,i)=>{o.position.set(.26+i*.22,y,.24);o.rotation.x=Math.PI/2},door)}
 // Keypad and status lamps on the wall
 const pad=w.group(w.scene,1.20,.98,-.44);w.box(.30,.40,.08,p.dark,[0,0,0],pad,.03);w.box(.22,.10,.02,w.mat(0xffc24a,{glow:1.8}),[0,.11,.045],pad,.006);w.scatter(9,new RoundedBoxGeometry(.05,.045,.02,1,.008),p.steel,(o,i)=>{o.position.set((i%3-1)*.072,-.01-Math.floor(i/3)*.062,.045)},pad);const led=w.mat(0x5dffb0,{glow:4});w.ball(.022,led,[1.20,1.26,-.42],undefined,12)
 // Reserve on the floor: pyramid of ingots, coin columns, strays
 const pile:[number,number,number,number][]=[];for(let l=0;l<4;l++)for(let i=0;i<4-l;i++)for(let k=0;k<(l<2?2:1);k++)pile.push([.30+l*.145+i*.29,l*.17,1.35+k*.58+l*.04,Math.PI/2]);bars(w,p,pile,.55,.17,.27);bars(w,p,[[-.30,0,2.55,.32]],.55,.17,.27)
 const cg=coin(w,.17,.036),stack:V3[]=[];([[-1.08,1.25,17],[-.70,1.05,11],[-1.05,1.72,8],[-.62,1.52,5]] as const).forEach(([x,z,n])=>{for(let i=0;i<n;i++)stack.push([x+(w.rand()-.5)*.018,.018+i*.036,z+(w.rand()-.5)*.018])});for(const q of [[-.95,.018,2.35],[-.62,.018,2.18],[.25,.018,2.72],[.62,.018,2.62],[-1.18,.018,2.12],[.05,.018,2.18]] as V3[])stack.push(q);w.scatter(stack.length,cg,p.gold,(o,i)=>{o.position.set(...stack[i]!);o.rotation.y=w.rand()*TAU});const roll=w.add(cg.clone(),p.gold,[.98,.165,2.45]);roll.rotation.set(1.28,-.25,.5,'YXZ')
 for(const [x,z,r,s] of [[.72,1.65,.95,.6],[-.88,1.4,.55,.6],[-.3,2.55,.4,.5]] as const)w.contact(x,z,r,r*.8,s)
 // Ceiling light bars
 for(const x of [-.62,.62]){w.box(.92,.10,.24,p.dark,[x,4.66,-.36],undefined,.03);w.box(.82,.02,.16,w.mat(0xe6f1ff,{glow:4}),[x,4.60,-.36],undefined,.006).castShadow=false}
 const glow=w.lamp(0xffa93a,20,[.35,cy-.1,-1.35],7),spill=w.lamp(0xffb347,3,[1.25,1.9,1.5],4.5);w.lamp(0x9cc4ff,7,[-1.2,4.4,3.4],8);w.lamp(0xffc66a,3,[.2,.9,2.7],3.5)
 hush(w.motes(50,{box:[3.4,4.2,2.4],center:[.2,2.3,.6],size:.022,color:0xffd48a,power:1.5,flow:[.03,.03,.02]}))
 const shaft=w.beam(0xffb84a,.8,.18,.95,2.6,[1.45,2.25,.55],[1.15,0,-.55]);hush(shaft).renderOrder=4
 fuse(w.scene,[door]);fuse(door,[d]);fuse(d,[wheel,...bolts]);fuse(wheel)
 return(t:number)=>{
  // 18 s cycle: spin, retract, swing open, hold, close, lock.
  const c=(t+4.4)%18,un=smooth(.4,2.4,c)*(1-smooth(15.6,17.4,c)),pull=smooth(1.6,2.8,c)*(1-smooth(15.2,16.2,c)),open=smooth(2.8,6.6,c)*(1-smooth(11.4,15.2,c));wheel.rotation.z=-un*TAU*1.4+.02*Math.sin(t);bolts.forEach((b,i)=>{b.position.x=R-.17+.16*(1-smooth(i*.02,.76+i*.02,pull))});door.rotation.y=-.08-.54*open+.004*Math.sin(t*.8);glow.intensity=18+3*Math.sin(t*.9);spill.intensity=1+8*open;(shaft.material as THREE.ShaderMaterial).uniforms.c!.value.set(0xffb84a).multiplyScalar(.10+.75*open);dials.forEach((g,i)=>{g.rotation.z=(i?-1:1)*un*3.1});led.emissiveIntensity=2.4+1.6*Math.sin(t*1.7);roll.rotation.z=.5+.05*Math.sin(t*.7)}
}
/** Wide: the mint floor. Blanks run under the press and leave as money. */
function floor(w:World){
 const p=palette(w),red=w.mat(0xd2503c,{roughness:.35,clearcoat:.7}),belt=w.mat(0x1a202b,{roughness:.75,grain:'fabric',grainScale:8})
 const mid:V3=[0,0,0],r:V3=[6.3,9,2.3];w.box(30,.3,8,soak(p.floor,mid,r),[0,-.15,0]);w.scatter(22,new THREE.BoxGeometry(.012,.004,5),soak(p.black,mid,r),(o,i)=>{o.position.set((i-11)*.95,.001,1)});w.air(w.box(30,6,.2,p.navy,[0,2.5,-2.5]))
 // Safe-deposit wall
 const cols=36,rows=9,bw=.31,bh=.235,at=(i:number):V3=>[(i%cols-(cols-1)/2)*bw,.30+Math.floor(i/cols)*bh,-2.32];w.air(w.scatter(cols*rows,w.mobile?new THREE.BoxGeometry(bw*.94,bh*.92,.07):new RoundedBoxGeometry(bw*.94,bh*.92,.07,1,.012),w.mat(0xb9c8da,{metalness:1,roughness:.3}),(o,i)=>{o.position.set(...at(i));const k=.55+.45*w.rand();return new THREE.Color(k,k*1.02,k*1.06)}));w.air(w.scatter(cols*rows,new THREE.BoxGeometry(.075,.040,.012),p.gold,(o,i)=>{const q=at(i);o.position.set(q[0],q[1]+.045,q[2]+.04)}));w.air(w.scatter(cols*rows,new THREE.CylinderGeometry(.018,.018,.02,10),p.black,(o,i)=>{const q=at(i);o.position.set(q[0]+.07,q[1]-.04,q[2]+.036);o.rotation.x=Math.PI/2}))
 for(const x of [-5.4,-2.25,2.25,5.4])w.air(w.box(.30,3,.34,p.dark,[x,1.4,-2.2],undefined,.03));w.air(w.box(30,.14,.4,p.dark,[0,2.45,-2.2],undefined,.03))
 // Conveyor
 const y=.62,x0=-2.6,x1=4.0,z=.30;w.box(x1-x0,.05,.52,belt,[(x0+x1)/2,y-.03,z],undefined,.02);w.box(x1-x0,.12,.05,p.steel,[(x0+x1)/2,y-.05,z+.29],undefined,.02);w.box(x1-x0,.12,.05,p.steel,[(x0+x1)/2,y-.05,z-.29],undefined,.02);w.box(x1-x0,.018,.055,p.gold,[(x0+x1)/2,y+.012,z+.292],undefined,.006)
 w.scatter(23,new THREE.CylinderGeometry(.042,.042,.56,w.seg(14)),p.steel,(o,i)=>{o.position.set(x0+.15+i*(x1-x0-.3)/22,y-.14,z);o.rotation.x=Math.PI/2});for(const x of [-2.3,1.35,2.7,3.8])for(const s of [-1,1]){w.box(.055,.50,.055,p.dark,[x,.28,z+s*.24],undefined,.012);w.box(.14,.03,.14,p.dark,[x,.015,z+s*.24],undefined,.01)}
 // Press: C-frame, columns, flywheel and a falling die
 const pr=w.group(w.scene,-.55,0,.1);w.box(1.36,.52,1.15,p.navy,[0,.26,0],pr,.06);w.box(1.44,.06,1.22,p.gold,[0,.045,0],pr,.02);for(const s of [-1,1]){w.box(.24,1.5,.92,p.navy,[s*.55,1.22,-.02],pr,.06);w.cyl(.05,.05,1.0,p.polished,[s*.36,1.1,.36],pr,20);w.box(.20,.05,.05,p.gold,[s*.55,1.0,.46],pr,.015)}
 w.box(1.44,.46,1.08,p.navy,[0,1.98,0],pr,.08);w.box(1.1,.07,.05,p.gold,[0,1.86,.54],pr,.015);w.box(.62,.06,.62,p.steel,[0,.60,.18],pr,.02);const gauge=w.group(pr,-.30,2.02,.545);w.add(new THREE.CylinderGeometry(.115,.115,.04,w.seg(32)),p.gold,[0,0,0],gauge,[Math.PI/2,0,0]);w.add(new THREE.CircleGeometry(.098,w.seg(32)),w.mat(0xfdf6e4,{glow:.35}),[0,0,.022],gauge);const needle=w.group(gauge,0,0,.028);w.box(.010,.085,.006,red,[0,.034,0],needle,.002)
 for(let i=0;i<3;i++)w.add(new THREE.CylinderGeometry(.032,.036,.035,w.seg(18)),[red,p.gold,w.mat(0x44e0a0,{glow:1.4})][i]!,[.12+i*.12,2.02,.555],pr,[Math.PI/2,0,0])
 const ram=w.group(pr,0,1.35,.18);w.cyl(.15,.15,.62,p.polished,[0,.30,0],ram,28);w.cyl(.25,.25,.10,p.steel,[0,-.02,0],ram,32);w.cyl(.17,.17,.07,p.gold,[0,-.10,0],ram,32);const fly=w.group(pr,.84,1.72,-.10);fly.rotation.y=Math.PI/2;w.torus(.36,.055,p.steel,[0,0,0],fly);for(let i=0;i<4;i++)w.box(.66,.045,.04,p.steel,[0,0,0],fly,.012).rotation.z=i*Math.PI/4;w.add(new THREE.CylinderGeometry(.08,.08,.14,20),p.gold,[0,0,0],fly,[Math.PI/2,0,0])
 // Feed hopper of blanks and counting hood
 w.lathe([[.10,0],[.13,.12],[.34,.55],[.36,.62],[.33,.62],[.11,.14]],p.steel,[-2.15,1.02,z],undefined,false).material=w.mat(0xd4dde8,{roughness:.32,clearcoat:.8,side:THREE.DoubleSide});w.box(.10,.95,.10,p.dark,[-2.15,.75,z-.40],undefined,.02);w.box(.12,.10,.42,p.dark,[-2.15,1.12,z-.22],undefined,.02);w.cyl(.075,.075,.34,p.steel,[-2.15,.89,z],undefined,20);w.scatter(46,coin(w,.10,.028),w.mat(0xdfe6ee,{metalness:1,roughness:.3}),(o)=>{const a=w.rand()*TAU,r=Math.sqrt(w.rand())*.23;o.position.set(-2.15+Math.cos(a)*r,1.54+.12*w.rand(),z+Math.sin(a)*r);o.rotation.set((w.rand()-.5)*1.2,0,(w.rand()-.5)*1.2)})
 w.box(.82,.72,.92,p.navy,[4.02,y+.24,z],undefined,.08);w.box(.86,.05,.96,p.gold,[4.02,y+.62,z],undefined,.02);w.box(.05,.26,.52,p.black,[3.62,y+.12,z],undefined,.02);const seg=w.paint(96,40,(u,v)=>{const n=Math.floor(u*5),x=u*5-n,q=[0b1111110,0b0110000,0b1101101,0b1111001,0b0110011][n]!,on=(b:number)=>(q>>(6-b))&1,H=(yy:number)=>smooth(.09,.05,Math.abs(v-yy))*smooth(.34,.28,Math.abs(x-.5)),V=(xx:number,yy:number)=>smooth(.12,.07,Math.abs(x-xx))*smooth(.19,.15,Math.abs(v-yy));const k=Math.max(on(0)*H(.86),on(6)*H(.5),on(3)*H(.14),on(1)*V(.78,.68),on(2)*V(.78,.32),on(4)*V(.22,.32),on(5)*V(.22,.68));return mixRGB(rgb(0x1c1004),rgb(0xffb43a),k)});const rd=w.add(new THREE.PlaneGeometry(.52,.20),w.mat(0xffffff,{map:seg,emissiveMap:seg,glow:2}),[4.02,y+.36,z+.465]);rd.castShadow=false
 // Trolley of ingots, sacks and columns of coin
 const cart=w.group(w.scene,-3.92,0,.35);w.box(1.65,.07,.80,p.dark,[0,.24,0],cart,.02);w.tube([[-.80,.26,.34],[-.92,.75,.34],[-.95,1.0,.30],[-.95,1.0,-.30],[-.92,.75,-.34],[-.80,.26,-.34]],.026,p.gold,cart);w.scatter(4,new THREE.CylinderGeometry(.10,.10,.06,w.seg(24)),p.black,(o,i)=>{o.position.set(i%2?.62:-.62,.10,i<2?.32:-.32);o.rotation.x=Math.PI/2},cart);const load:[number,number,number,number][]=[];for(let l=0;l<4;l++)for(let i=0;i<5-l;i++)for(let k=0;k<2;k++)load.push([-.58+l*.145+i*.29,.275+l*.165,-.22+k*.50,Math.PI/2]);bars(w,p,load,.48,.165,.265,cart);fuse(cart)
 const stacks:V3[]=[];const cx=[[2.0,1.22,13],[2.36,1.32,18],[2.72,1.22,24],[3.08,1.32,30],[1.66,1.34,8]] as const;for(const [x,zz,n] of cx)for(let i=0;i<n;i++)stacks.push([x+(w.rand()-.5)*.014,.016+i*.032,zz+(w.rand()-.5)*.014]);w.scatter(stacks.length,coin(w,.145,.032),p.gold,(o,i)=>{o.position.set(...stacks[i]!);o.rotation.y=w.rand()*TAU});for(const [x,zz] of cx)w.contact(x,zz,.26,.2,.5)
 const canvas=w.mat(0xc9b48c,{roughness:.95,grain:'fabric',grainScale:4,grainDepth:.8});for(const [x,zz,s] of [[5.05,.25,1],[5.55,-.1,.85],[-5.16,-.45,.95]] as const){w.lathe([[.001,0],[.26,.01],[.35,.12],[.34,.34],[.22,.54],[.10,.62],[.14,.70],[.17,.76],[.001,.70]].map(([r,h])=>[r!*s,h!*s] as [number,number]),canvas,[x,0,zz]);w.torus(.108*s,.018,red,[x,.625*s,zz]).rotation.x=Math.PI/2;w.contact(x,zz,.42*s,.32*s,.5);w.add(new THREE.CylinderGeometry(.095*s,.095*s,.012,w.seg(28)),p.gold,[x,.26*s,zz+.352*s],undefined,[Math.PI/2-.05,0,0])}
 // Hanging lights
 for(const x of [-3.9,2.9]){w.lathe([[.34,0],[.33,.03],[.16,.16],[.05,.20],[.001,.21]],p.navy,[x,2.12,.55]);w.add(new THREE.CircleGeometry(.30,w.seg(32)),w.mat(0xfff2d8,{glow:3,side:THREE.DoubleSide}),[x,2.13,.55],undefined,[Math.PI/2,0,0]).castShadow=false;w.cyl(.01,.01,1,p.black,[x,2.8,.55],undefined,6)}
 for(const [x,c] of [[-3.9,0xffe0b0],[1.0,0xffe0b0],[4.2,0xffd9a0]] as const)w.lamp(c,8,[x,2.0,1.0],4.6);w.lamp(0x8fb8ff,8,[-1.9,2.3,.9],5);w.contact(-.55,.1,1.0,.75,.55);w.contact(-3.92,.35,1.05,.55,.55);w.contact(4.02,.3,.6,.5,.5)
 // Moving coins: silver blanks before the die, gold after it
 const pitch=.42,n=Math.floor((x1-x0-.5)/pitch),mk=(m:THREE.Material)=>w.scatter(n,coin(w,.145,.034),m,()=>{}),blanks=mk(w.mat(0xdfe6ee,{metalness:1,roughness:.22})),money=mk(p.gold),o=new THREE.Object3D(),px=-.55,T=1.5;w.motes(26,{box:[.7,.5,.5],center:[-.55,.85,.3],size:.035,color:0xffd070,power:3,flow:[0,.4,0],wobble:.05})
 hush(w.motes(40,{box:[11,2.2,2],center:[0,1.2,.5],size:.016,color:0xffe0a8,power:.9,flow:[.02,.02,0]}));w.steam([-.05,1.55,-.1],.5,.7,0xdfe8f5,.22,.5)
 fuse(w.scene,[pr,cart]);fuse(pr,[ram,fly,gauge]);fuse(ram);fuse(fly);fuse(gauge,[needle])
 return(t:number)=>{
  const s=t/T,k=Math.floor(s),f=s-k,go=smooth(.42,.94,f),down=smooth(.02,.16,f)*(1-smooth(.22,.42,f));ram.position.y=1.40-.60*down;fly.rotation.z=-t*2.4;needle.rotation.z=1.1-2.0*down+.04*Math.sin(t*14);cart.rotation.z=.002*Math.sin(t*3)
  for(let i=0;i<n;i++){const x=px+(i-4+go)*pitch,gold=i>4||i===4&&f>.10;for(const [m,on] of [[blanks,!gold],[money,gold]] as const){o.position.set(x,y+.018,z);o.rotation.y=i;const e=smooth(x0+.1,x0+.5,x)*(1-smooth(x1-.5,x1-.42,x));o.scale.setScalar(on?Math.max(.0001,e):.0001);o.updateMatrix();m.setMatrixAt(i,o.matrix)}}blanks.instanceMatrix.needsUpdate=money.instanceMatrix.needsUpdate=true
 }
}
export default {
 kind:'theme',id:'finance',title:'Finance',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,strongroom,hero):createWorld(ctx,mint,floor)
} satisfies ThemeAsset
