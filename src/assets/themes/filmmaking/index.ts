import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { cells, clamp, fbm, hash, noise, smooth, mix, mixRGB, ramp, rgb, TAU, type RGB } from '../../kit/noise.ts'

const night:Look={
 sky:{top:0x0b1c2c,horizon:0x1f5a66,ground:0x0a1218,power:.75},fog:{color:0x12343f,near:10,far:30},
 sun:{dir:[1.5,1.35,1.15],color:0xffc27a,power:5,area:4.8},ambient:1.3,
 camera:{pos:[-.35,2.35,9.8],target:[0,2.44,0],fov:34.2,drift:.32},
 exposure:1.12,bloom:.75,tilt:.24,focusY:.45,print:{keep:[7,9],air:.3,patch:[.61,.48,.50,.70]},shadowTint:0x647f8c,lightTint:0x8e8470
}
const stage:Look={...night,sky:{top:0x0d1626,horizon:0x25485c,ground:0x0a0d12,power:.75},fog:{color:0x142835,near:11,far:26},
 sun:{dir:[1.25,1.35,1.2],color:0xffd3a0,power:3.8,area:7.5},camera:{pos:[0,2.0,8.7],target:[0,1.06,0],fov:17,drift:.28},bloom:.7,focusY:.45,print:{keep:[7,9],air:.12,patch:[.5,.30,.66,.82]}}
/** Ink only a soft pool of a surface: full inside the ellipsoid at `c` with radii `r`, bare stock at its rim. */
function pool<T extends THREE.Material>(from:T,c:V3,r:V3,k=1):T{
 const m=from.clone() as T,u={uPoolC:{value:new THREE.Vector3(...c)},uPoolR:{value:new THREE.Vector3(...r)},uPoolK:{value:k}}
 m.onBeforeCompile=x=>{Object.assign(x.uniforms,u);x.vertexShader=x.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPool;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 poolAt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\npoolAt=instanceMatrix*poolAt;\n#endif\nvPool=(modelMatrix*poolAt).xyz;')
  x.fragmentShader=x.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPool;uniform vec3 uPoolC,uPoolR;uniform float uPoolK;').replace('#include <dithering_fragment>','#include <dithering_fragment>\n{vec3 q=vPool*2.3;float n=sin(q.x+1.7*sin(q.z*.8+q.y))*sin(q.z*1.3+q.y*1.1+1.3*sin(q.x*.7)),e=length((vPool-uPoolC)/uPoolR)+.07*n;gl_FragColor.a=uPoolK*(1.-smoothstep(.25,1.,e));}')}
 m.customProgramCacheKey=()=>'pool';return m
}
function rod(w:World,a:V3,b:V3,r:number,m:THREE.Material,parent?:THREE.Object3D,r2=r,s=12){
 const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p),o=w.cyl(r2,r,d.length(),m,[0,0,0],parent,s);o.position.copy(p).add(q).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o
}
/** Many straight members in one draw (rails, scaffold, bracing). */
function truss(w:World,list:readonly(readonly[V3,V3])[],r:number,m:THREE.Material,parent?:THREE.Object3D){const up=new THREE.Vector3(0,1,0);return w.scatter(list.length,new THREE.CylinderGeometry(r,r,1,w.seg(8)),m,(o,i)=>{const [a,b]=list[i]!,p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p);o.position.copy(p).add(q).multiplyScalar(.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(up,d.normalize())},parent)}
/** Weld everything rigid under `root` into one mesh per material; `live` subtrees keep moving on their own. */
function weld(root:THREE.Object3D,live:readonly THREE.Object3D[]=[]){
 root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),sets=new Map<string,{m:THREE.Material;cast:boolean;order:number;list:THREE.Mesh[]}>()
 const visit=(o:THREE.Object3D)=>{if(o!==root&&live.includes(o))return;if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!(o.material instanceof THREE.ShaderMaterial)&&o.name!=='world-sky'&&!Array.isArray(o.material)){const k=o.material.uuid+o.castShadow+o.renderOrder,s=sets.get(k)??{m:o.material as THREE.Material,cast:o.castShadow,order:o.renderOrder,list:[]};s.list.push(o);sets.set(k,s)}for(const c of o.children)visit(c)};visit(root)
 for(const s of sets.values()){if(s.list.length<2)continue;const g=mergeGeometries(s.list.map(o=>{const src=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const n of Object.keys(src.attributes))if(!['position','normal','uv'].includes(n))src.deleteAttribute(n);src.clearGroups();src.morphAttributes={};return src.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld))}));for(const o of s.list){o.removeFromParent();o.geometry.dispose()}const m=new THREE.Mesh(g,s.m);m.castShadow=s.cast;m.receiveShadow=true;m.renderOrder=s.order;root.add(m)}
}
function palette(w:World){return{
 black:w.mat(0x1b1d21,{roughness:.36,clearcoat:.5,clearcoatRoughness:.3}),crackle:w.mat(0x4a5058,{roughness:.55,grain:'leather',grainScale:3}),steel:w.mat(0xcfd2d6,{metalness:1,roughness:.24}),reel:w.mat(0xd8d4c8,{metalness:.35,roughness:.3,clearcoat:.6}),gun:w.mat(0x6f757d,{metalness:1,roughness:.36}),
 brass:w.mat(0xd9a75a,{metalness:1,roughness:.26}),ply:w.mat(0xb98a55,{roughness:.6,grain:'wood',grainScale:1.6}),floor:w.mat(0x3a4148,{roughness:.42,grain:'plaster',grainScale:6}),red:w.mat(0xb8322a,{roughness:.3,clearcoat:.8,clearcoatRoughness:.2})}}
type P=ReturnType<typeof palette>
/** 7-segment style numerals and scribbled fields: a slate that reads as a slate without words. */
const slate=(w:World)=>w.paint(256,192,(u,v)=>{
 let c=mixRGB(rgb(0x15181b),rgb(0x23282c),clamp(.5+fbm(u*3,v*9,4,3)*.8));const white=rgb(0xf1efe6),line=(d:number)=>smooth(.006,.003,Math.abs(d)),chalk=.82+.25*noise(u*70,v*50,2);let k=Math.max(line(v-.66),line(v-.34),line(v-.94),line(v-.05)*.8,line(u-.03),line(u-.97))
 if(v>.34&&v<.66)k=Math.max(k,line(u-.345),line(u-.655));if(v<.34)k=Math.max(k,line(u-.52))
 const digit=(n:number,x0:number,y0:number,W:number,H:number)=>{const seg=[0x77,0x12,0x5d,0x5b,0x3a,0x6b,0x6f,0x52,0x7f,0x7b][n]!,x=(u-x0)/W,y=(v-y0)/H;if(x<-.2||x>1.2||y<-.2||y>1.2)return 0;const bar=(ax:number,ay:number,bx:number,by:number)=>{const t=clamp(((x-ax)*(bx-ax)+(y-ay)*(by-ay)*2)/((bx-ax)**2+(by-ay)**2*2));return smooth(.17,.09,Math.hypot((x-mix(ax,bx,t)),(y-mix(ay,by,t))*1.6))};let q=0;if(seg&64)q=Math.max(q,bar(.1,1,.9,1));if(seg&32)q=Math.max(q,bar(.05,.95,.05,.55));if(seg&16)q=Math.max(q,bar(.95,.95,.95,.55));if(seg&8)q=Math.max(q,bar(.1,.5,.9,.5));if(seg&4)q=Math.max(q,bar(.05,.45,.05,.05));if(seg&2)q=Math.max(q,bar(.95,.45,.95,.05));if(seg&1)q=Math.max(q,bar(.1,0,.9,0));return q}
 k=Math.max(k,digit(2,.10,.41,.055,.16),digit(4,.19,.41,.055,.16),digit(7,.47,.41,.055,.16),digit(3,.78,.41,.055,.16))
 const script=(x0:number,x1:number,y0:number,a:number,s:number)=>u>x0&&u<x1?smooth(.012,.005,Math.abs(v-y0-a*Math.sin(u*s+3*noise(u*14,1,s))*(.4+.6*Math.abs(noise(u*9,3,s))))):0
 k=Math.max(k,script(.10,.62,.80,.05,120),script(.09,.44,.20,.035,140),script(.58,.88,.20,.03,150),script(.68,.88,.80,.03,90));return mixRGB(c,white,clamp(k*chalk))})
const chevron=(w:World)=>w.paint(192,32,(u,v)=>{const s=((u*6+v*.55)%1+1)%1;return s<.5?rgb(0xf4f0e4):rgb(0x16181b)})
/** Clapperboard, hinge at the left; returns the moving stick. */
function clapper(w:World,p:P,g:THREE.Object3D,s=1){
 const W=1.5*s,H=1.02*s,stripes=w.mat(0xffffff,{map:chevron(w),roughness:.4,clearcoat:.5});w.box(W,H,.07*s,p.ply,[0,H/2,-.01],g,.02);const face=w.add(new THREE.PlaneGeometry(W*.955,H*.94),w.mat(0xffffff,{map:slate(w),roughness:.55}),[0,H/2,.029*s],g);face.castShadow=false
 w.box(W,.17*s,.085*s,stripes,[0,H+.09*s,0],g,.012);const arm=w.group(g,-W/2+.05*s,H+.185*s,0);w.box(W,.17*s,.085*s,stripes,[W/2-.05*s,.09*s,0],arm,.012);w.box(.16*s,.30*s,.10*s,p.steel,[-W/2+.09*s,H+.10*s,.0],g,.015);w.scatter(4,new THREE.SphereGeometry(.018*s,10,6),p.brass,(o,i)=>void o.position.set(-W/2+(.05+i%2*.08)*s,H+(.03+Math.floor(i/2)*.13)*s,.055*s),g);return arm
}
/** Studio film camera in profile, lens to −X. Returns the parts that run. */
function filmCamera(w:World,p:P,g:THREE.Object3D){
 w.box(1.06,.78,.52,p.crackle,[0,0,0],g,.07);w.box(1.10,.07,.56,p.gun,[0,-.40,0],g,.02);w.box(.90,.60,.03,p.black,[.02,0,.262],g,.02);w.box(.05,.5,.05,p.steel,[.44,0,.28],g,.02)
 w.scatter(8,new THREE.CylinderGeometry(.018,.018,.02,10),p.steel,(o,i)=>{o.position.set(-.38+(i%4)*.265,(i<4?.26:-.26),.282);o.rotation.x=Math.PI/2},g)
 const dials=w.scatter(3,new THREE.CylinderGeometry(.065,.07,.05,w.seg(20)),p.steel,(o,i)=>{o.position.set(-.28+i*.2,-.10,.30);o.rotation.x=Math.PI/2},g);void dials
 const lcd=w.paint(96,48,(u,v)=>{const x=u*2-1,y=v*2-1;let c=mixRGB(rgb(0x05222a),rgb(0x0e4550),v);if(Math.abs(y+.55)<.10&&x>-.85&&x<.7)c=((u*22)%1)<.7?(x>.3?rgb(0xff7a3c):rgb(0x6ff2d0)):c;if(Math.abs(y-.35)<.24&&Math.abs(x)<.8&&((u*9)%1)<.62&&hash(Math.floor(u*9),Math.floor(v*8),4)>.28)c=rgb(0xc8fff0);return c});w.add(new THREE.PlaneGeometry(.36,.18),w.mat(0xffffff,{map:lcd,emissiveMap:lcd,emissive:0xffffff,glow:1.3,roughness:.3}),[-.20,.14,.281],g).castShadow=false
 // Twin magazines
 const spinner=new THREE.Shape();spinner.absarc(0,0,.345,0,TAU,false);for(let i=0;i<5;i++){const a=i/5*TAU,h=new THREE.Path();h.absarc(Math.cos(a)*.205,Math.sin(a)*.205,.083,0,TAU,true);spinner.holes.push(h)}const hub=new THREE.Path();hub.absarc(0,0,.035,0,TAU,true);spinner.holes.push(hub)
 const reels:THREE.Object3D[]=[];for(const [x,y,r] of [[-.34,.80,1],[.47,.88,1.06]] as const){const m=w.group(g,x,y,0);m.scale.setScalar(r);w.cyl(.46,.46,.30,p.crackle,[0,0,0],m,56).rotation.x=Math.PI/2;for(const z of [-.16,.16])w.torus(.445,.028,p.gun,[0,0,z],m);const film=w.cyl(.345,.345,.02,w.mat(0x4a2416,{roughness:.22,clearcoat:.8}),[0,0,.156],m,48);film.rotation.x=Math.PI/2;const reel=w.group(m,0,0,.168);w.extrude(spinner,.012,p.reel,[0,0,0],reel,.006);w.cyl(.055,.055,.06,p.brass,[0,0,.02],reel,20).rotation.x=Math.PI/2;reels.push(reel)}
 w.box(.62,.16,.30,p.crackle,[.05,.44,0],g,.05)
 // Lens, matte box, rods, follow focus, viewfinder
 const l=w.group(g,-.53,.02,0);l.rotation.z=Math.PI/2;w.lathe([[.20,0],[.24,.01],[.24,.10],[.20,.12],[.20,.2],[.235,.21],[.235,.36],[.205,.38],[.225,.42],[.255,.44],[.255,.55],[.20,.55]],p.black,[0,0,0],l,false);w.torus(.245,.012,p.red,[0,.5,0],l).rotation.x=Math.PI/2
 const matte=w.group(g,-1.20,.02,0);w.box(.06,.62,.72,p.black,[.10,0,0],matte,.02);for(const s of [-1,1]){const a=w.box(.26,.03,.74,p.black,[-.03,s*.33,0],matte,.01);a.rotation.z=-s*.28;const b=w.box(.26,.62,.03,p.black,[-.03,0,s*.36],matte,.01);b.rotation.y=s*.28}const flag=w.box(.36,.02,.74,p.black,[-.10,.42,0],matte,.008);flag.rotation.z=-.35
 truss(w,[[[-1.18,-.30,-.14],[.66,-.30,-.14]],[[-1.18,-.30,.14],[.66,-.30,.14]]],.025,p.steel,g);const wheel=w.group(g,-.80,-.13,.34);w.cyl(.12,.12,.04,p.steel,[0,0,0],wheel,28).rotation.x=Math.PI/2;w.scatter(24,new THREE.BoxGeometry(.012,.03,.05),p.black,(o,i)=>{const a=i/24*TAU;o.position.set(Math.cos(a)*.12,Math.sin(a)*.12,0);o.rotation.z=a},wheel);w.box(.03,.09,.02,p.red,[0,.06,.026],wheel,.006)
 rod(w,[.30,.30,.34],[.80,.22,.40],.06,p.black,g);w.cyl(.10,.075,.12,p.black,[.84,.214,.405],g,24).rotation.z=Math.PI/2+.16
 const tally=w.ball(.035,w.mat(0xff3a22,{glow:2}).clone(),[-.44,.30,.27],g,14);weld(g,[...reels,wheel,tally]);return{reels,wheel,tally}
}
/** Fresnel studio light, face toward −Z local. */
function fresnel(w:World,p:P,pos:V3,aim:V3,s=1,glow=7){
 const g=w.group(w.scene,...pos);g.scale.setScalar(s);g.lookAt(...aim);w.cyl(.38,.38,.52,p.red,[0,0,-.05],g,36).rotation.x=Math.PI/2;w.lathe([[.38,0],[.36,.10],[.18,.2],[.001,.22]],p.gun,[0,0,-.3],g,false).rotation.x=-Math.PI/2;w.torus(.38,.03,p.gun,[0,0,.21],g)
 const rings=w.paint(96,96,(u,v)=>{const r=Math.hypot(u*2-1,v*2-1),k=.55+.45*Math.sin(r*46);return mixRGB(mixRGB(rgb(0xffa94a),rgb(0xfff4d8),smooth(1,.1,r)),rgb(0xffc873),k*.35*smooth(.1,.4,r))});const lens=w.add(new THREE.CircleGeometry(.36,w.seg(36)),w.mat(0xffffff,{map:rings,emissiveMap:rings,emissive:0xffffff,glow}),[0,0,.215],g);lens.castShadow=false
 {const q=new THREE.Shape();q.moveTo(-.27,0);q.lineTo(.27,0);q.lineTo(.36,.34);q.lineTo(-.36,.34);q.closePath();const leaf=new THREE.ShapeGeometry(q);leaf.rotateX(.75);leaf.translate(0,.37,.22);w.scatter(4,leaf,w.mat(0x202329,{roughness:.5,side:THREE.DoubleSide}),(o,i)=>void(o.rotation.z=i*Math.PI/2),g).castShadow=false}
 w.tube([[-.44,0,0],[-.45,-.44,0],[0,-.54,0],[.45,-.44,0],[.44,0,0]],.026,p.gun,g);return g
}
const stars=(u:number,v:number,n:number)=>{const c=cells(u*n,v*n,7),h=c.id;return h>.55?smooth(.10*h,.0,c.d1)*h:0}
function moonGround(u:number,v:number):RGB{let h=.5+.4*fbm(u*8,v*8,4,2);for(const s of [3,7]){const c=cells(u*s,v*s,s);h+=c.id>.4?(smooth(.36,.30,c.d1)*-.28+smooth(.42,.34,c.d1)*smooth(.24,.34,c.d1)*.5):0}return mixRGB(rgb(0x8f8a86),rgb(0xf3e6cc),clamp(h))}

/** Hero: a studio film camera rolling on a night backlot, slate in the foreground. */
function backlot(w:World){
 const p=palette(w);const floor=w.add(new THREE.PlaneGeometry(30,26),pool(w.mat(0x3d474e,{roughness:.28,clearcoat:.5,clearcoatRoughness:.25,grain:'stone',grainScale:9}),[.05,0,-.4],[1.95,9,3.6]),[0,0,-6],w.scene,[-Math.PI/2,0,0]);floor.castShadow=false
 // Cyclorama sky with painted stars; the crescent is a prop on wires
 const cyc=w.paint(w.mobile?192:288,w.mobile?224:336,(u,v)=>{const c=ramp([rgb(0x2f8a8c),rgb(0x1f6272),rgb(0x143c57),rgb(0x0f2442)],smooth(.1,.95,v)),cloud=smooth(.05,.5,fbm(u*3,v*8,5,4))*(1-v)*.5;return mixRGB(mixRGB(c,rgb(0x58a5a0),cloud),rgb(0xfff2cf),stars(u,v*1.2,15)*smooth(.3,.6,v))});const sky=w.add(new THREE.PlaneGeometry(15,17.5),new THREE.MeshBasicMaterial({map:cyc,fog:false}),[0,7,-9.5]);w.air(sky);sky.castShadow=sky.receiveShadow=false
 const cres=new THREE.Shape();cres.absarc(0,0,1,Math.PI*.32,Math.PI*1.68,false);cres.absarc(.52,0,.88,Math.PI*1.60,Math.PI*.40,true);const moon=w.group(w.scene,-.92,5.28,-3.2);moon.scale.setScalar(.62);const moonTex=w.paint(128,128,moonGround);moonTex.wrapS=moonTex.wrapT=THREE.RepeatWrapping;w.extrude(cres,.16,w.mat(0xffe6b0,{map:moonTex,roughness:.9,emissive:0xffc26a,emissiveMap:moonTex,glow:.75}),[0,0,0],moon,.05);moon.rotation.z=-.25;truss(w,[[[-.9,.2,0],[-.8,9,0]],[[.15,.95,0],[.1,9,0]]],.012,p.steel,moon)
 // False fronts: plywood facades with lit windows, propped from behind
 const near=<T extends THREE.Material>(m:T)=>pool(m,[.15,1.5,-5],[2.95,4.6,9],.85);const front=(x:number,z:number,W:number,H:number,color:number,seed:number)=>{const t=w.paint(128,Math.round(128*H/W),(u,v)=>{const cols=3,rows=Math.round(H/W*3),a=u*cols,b=v*rows,i=Math.floor(a),j=Math.floor(b),x=a-i-.5,y=b-j-.5;let c=mixRGB(rgb(color),rgb(0x101a22),.25+.25*fbm(u*6,v*9,4,seed));const brick=((v*rows*7)%1)<.1||(((u*cols*4+Math.floor(v*rows*7)%2*.5))%1)<.07;if(brick)c=mixRGB(c,rgb(0x0b1318),.35);if(j>0){if(Math.abs(x)<.31&&Math.abs(y)<.36)c=mixRGB(c,rgb(0xe8d9bd),.7);if(Math.abs(x)<.24&&Math.abs(y)<.29){const lit=hash(i,j,seed)>.42;c=lit?rgb(0xffc46a):rgb(0x17303c);if(Math.abs(x)<.025||Math.abs(y+.02)<.025)c=rgb(0xe8d9bd)}}return c});const lit=w.paint(128,Math.round(128*H/W),(u,v)=>{const cols=3,rows=Math.round(H/W*3),a=u*cols,b=v*rows,i=Math.floor(a),j=Math.floor(b),x=a-i-.5,y=b-j-.5;return j>0&&hash(i,j,seed)>.42&&Math.abs(x)<.24&&Math.abs(y)<.29&&Math.abs(x)>.025&&Math.abs(y+.02)>.025?[1,.68+.1*y,.32]:[0,0,0]});w.box(W,H,.08,near(p.ply),[x,H/2,z-.05]);w.add(new THREE.PlaneGeometry(W,H),near(w.mat(0xffffff,{map:t,emissiveMap:lit,emissive:0xffffff,glow:1.5,roughness:.9})),[x,H/2,z]).castShadow=false;w.box(W+.22,.2,.34,near(w.mat(color,{roughness:.8})),[x,H+.02,z+.05]);w.box(W+.1,.1,.24,near(p.ply),[x,H-.2,z+.05])}
 front(-2.35,-5.2,2.5,4.1,0x8a4a3a,3);front(.2,-6.2,2.3,3.0,0x4f7a78,5);front(2.55,-5.0,2.2,4.6,0x6a5a7c,8)
 const door=w.box(.62,1.15,.06,near(p.red),[-1.95,.57,-5.1]);void door;w.box(1.0,.06,.6,near(w.mat(0xd9a03c,{roughness:.8})),[-1.95,1.3,-4.95]).rotation.x=.4
 const post=w.group(w.scene,1.38,0,-3.6);w.lathe([[.14,0],[.12,.1],[.05,.25],[.04,2.4],[.07,2.5],[.03,2.62]],p.black,[0,0,0],post,false);w.ball(.17,w.mat(0xffd79a,{glow:4.5}),[0,2.75,0],post,20)
 // Camera pedestal on rails
 const rail:[V3,V3][]=[[[-1.42,.13,.42],[1.5,.13,.42]],[[-1.42,.13,-.52],[1.5,.13,-.52]]];truss(w,rail,.045,p.steel);w.scatter(5,new THREE.BoxGeometry(.16,.07,1.35),p.ply,(o,i)=>{o.position.set(-1.16+i*.6,.05,-.05)})
 const dolly=w.group(w.scene);w.box(1.55,.13,1.15,p.gun,[.1,.37,-.05],dolly,.04);w.scatter(4,new THREE.CylinderGeometry(.14,.14,.09,w.seg(24)),p.black,(o,i)=>{o.position.set(-.45+(i%2)*1.1,.28,i<2?.42:-.52);o.rotation.x=Math.PI/2},dolly);w.lathe([[.34,.43],[.32,.50],[.17,.62],[.15,.70],[.15,1.30],[.17,1.32]],p.red,[.1,0,-.05],dolly,false);w.cyl(.105,.105,1.0,p.steel,[.1,1.68,-.05],dolly);w.lathe([[.17,2.02],[.20,2.06],[.20,2.12],[.12,2.16]],p.gun,[.1,0,-.05],dolly,false)
 const pan=w.group(dolly,.1,2.62,-.05);pan.rotation.y=-.30;w.box(.52,.16,.36,p.gun,[0,-.42,0],pan,.04);rod(w,[.18,-.42,.16],[1.02,-.86,.46],.026,p.steel,pan);rod(w,[.78,-.735,.374],[1.05,-.876,.47],.045,p.black,pan);const cam=filmCamera(w,p,pan)
 // Fresnel up right, haze in its throw
 rod(w,[1.24,0,-1.75],[1.24,4.55,-1.75],.035,p.gun);const lampPos:V3=[1.05,5.0,-1.6];fresnel(w,p,lampPos,[-.4,2.4,1.5],.86,5.5);const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(1.45,2.6,-3.1).normalize()),e=new THREE.Euler().setFromQuaternion(q);const shaft=w.beam(0xffbb70,.34,.30,1.35,4.6,[.32,3.7,-.05],[e.x,e.y,e.z]);shaft.renderOrder=5
 w.lamp(0xffb46a,16,[.8,4.4,-.2],8);w.lamp(0x35c4c8,22,[-2.3,3.0,-1.6],8);w.lamp(0xffa850,7,[1.38,2.75,-3.2],5)
 // Slate on an apple box, cable coil and tape marks
 w.box(1.28,.34,.62,p.ply,[-.28,.17,1.82],undefined,.025);w.box(.34,.09,.02,p.black,[-.28,.20,2.135],undefined,.03);const board=w.group(w.scene,-.28,.345,1.78);board.rotation.set(-.13,.24,0);const arm=clapper(w,p,board,.88);w.contact(-.28,1.85,1.1,.6,.6)
 for(let i=0;i<4;i++){const c=w.torus(.27-.012*i,.022,p.black,[1.02,.03+i*.035,2.0]);c.rotation.x=Math.PI/2}const coil=w.tube([[1.25,.03,1.95],[1.5,.03,1.2],[1.05,.03,.95],[1.2,.03,.3]],.022,p.black);void coil
 w.motes(90,{box:[3.4,5,3],center:[.2,2.9,.2],size:.026,color:0xffc98a,power:1.6,flow:[-.03,.02,0]});w.steam([-1.0,.0,-2.2],4.5,1.5,0x6fb6b8,.24,.1);w.steam([1.2,.0,-3.0],4.5,1.9,0x79b8b6,.22,.08)
 return(t:number)=>{
  const c=t%7,clap=smooth(1.2,2.0,c)*(1-smooth(2.0,2.12,c)),bounce=c>2.12?.10*Math.exp(-(c-2.12)*7)*Math.abs(Math.sin((c-2.12)*17)):0;arm.rotation.z=.16+.30*clap*1.1+bounce-.16*smooth(2.0,2.12,c)*(1-smooth(4.6,6.2,c));board.position.y=.345+bounce*.05
  cam.reels[0]!.rotation.z=-t*1.5;cam.reels[1]!.rotation.z=-t*1.3;cam.wheel.rotation.z=.8*Math.sin(t*.5);(cam.tally.material as THREE.MeshPhysicalMaterial).emissiveIntensity=1.6+1.2*Math.sin(t*2.2)
  dolly.position.x=.07*Math.sin(t*.42);pan.rotation.y=-.30+.07*Math.sin(t*.36+.6);pan.rotation.z=.02*Math.sin(t*.5);moon.rotation.y=.16*Math.sin(t*.5);moon.position.x=-.92+.03*Math.sin(t*.5+.8)}
}
/** Wide: shooting the moon picture. Painted sky, plaster craters, a suited actor on a wire. */
function moonStage(w:World){
 const p=palette(w),suit=w.mat(0xeee8dc,{roughness:.75,grain:'plaster',grainScale:2,grainDepth:.35}),orange=w.mat(0xe2662c,{roughness:.6});const floor=w.add(new THREE.PlaneGeometry(26,9),pool(w.mat(0x30383f,{roughness:.3,clearcoat:.5,clearcoatRoughness:.3,grain:'plaster',grainScale:9}),[0,0,-.1],[6.0,9,1.9]),[0,0,-1],w.scene,[-Math.PI/2,0,0]);floor.castShadow=false
 w.air(w.box(26,8,.2,w.mat(0x26343d,{roughness:.95,grain:'plaster',grainScale:5}),[0,3,-3.6]));w.air(w.scatter(18,new THREE.BoxGeometry(.08,6,.12),w.mat(0x1b262d,{roughness:.8}),(o,i)=>void o.position.set(-10.2+i*1.2,2.6,-3.46)))
 // Painted backing on a timber frame
 const paint=w.paint(w.mobile?384:560,w.mobile?160:224,(u,v)=>{let c=mixRGB(rgb(0x1f5570),rgb(0x101a3c),smooth(0,.8,v));c=mixRGB(c,rgb(0x6a4c86),smooth(.0,.55,fbm(u*3+1,v*2.4+u,5,6))*.7);c=mixRGB(c,rgb(0xfff0cc),clamp(stars(u*2.5,v,13)*1.2));const x=(u-.74)*2.5,y=v-.62,r=Math.hypot(x,y);if(r<.21){const land=fbm(x*9+2,y*9,4,4),day=clamp(.35-(x*1.8-y*1.8)*2);c=mixRGB(rgb(0x0c2140),mixRGB(land>.08?rgb(0x5f9a5a):rgb(0x2f80c0),rgb(0xffffff),smooth(.1,.45,fbm(x*8,y*14,4,9))*.85),clamp(day+.15))}else c=mixRGB(c,rgb(0x5fb8e8),Math.exp(-(r-.21)*26)*.5);return c}),back=w.add(new THREE.PlaneGeometry(5.7,2.28),w.mat(0xffffff,{map:paint,emissiveMap:paint,emissive:0xffffff,glow:.42,roughness:.95}),[.2,1.42,-2.2]);back.castShadow=false;truss(w,[[[-2.7,.25,-2.26],[-2.7,2.7,-2.26]],[[3.1,.25,-2.26],[3.1,2.7,-2.26]],[[-2.7,2.58,-2.2],[3.1,2.58,-2.2]],[[-2.7,1.9,-2.3],[-3.3,0,-3]],[[3.1,1.9,-2.3],[3.7,0,-3]]],.045,p.ply)
 // Plaster moon
 const ground=w.terrain(5.9,2.5,90,(x,z)=>{const e=Math.min(1,Math.min(2.95-Math.abs(x),1.25-Math.abs(z))*3.2);let h=.17+.07*fbm(x*1.1,z*1.4,4,6)+.32*smooth(-.3,-1.2,z)*(.6+.5*noise(x*.9,3));for(const [cx,cz,r] of [[-1.5,.45,.42],[.3,.75,.3],[1.9,.3,.5],[-.2,-.5,.34],[2.4,-.6,.25]] as const){const d=Math.hypot(x-cx,(z-cz)*1.1)/r;h+=-.13*smooth(1,.4,d)+.075*Math.exp(-(((d-1.08)/.2)**2))}return Math.max(.0,h*smooth(0,1,e))},w.mat(0xf0e4cc,{roughness:.95,grain:'soil',grainScale:4}),[.2,.01,-.75]);ground.castShadow=true
 // Rocket
 const r=w.group(w.scene,1.62,.34,-.95);r.rotation.z=-.05;w.lathe([[.14,.18],[.25,.24],[.36,.62],[.36,.95],[.27,1.35],[.12,1.72],[.03,1.88],[.001,1.90]],w.mat(0xf0e9dc,{roughness:.28,clearcoat:.9}),[0,0,0],r);w.lathe([[.285,1.31],[.12,1.725],[.03,1.89],[.001,1.905]].map(([a,b])=>[a!*1.02+.012,b!] as const),p.red,[0,0,0],r);w.lathe([[.352,.56],[.372,.60],[.372,.68],[.36,.72]],p.red,[0,0,0],r,false);w.torus(.13,.03,p.brass,[0,1.02,.335],r);w.add(new THREE.CircleGeometry(.125,w.seg(28)),w.mat(0xffc873,{glow:1.8}),[0,1.02,.338],r).castShadow=false
 const fin=new THREE.Shape();fin.moveTo(.22,.5);fin.quadraticCurveTo(.58,.42,.60,-.12);fin.quadraticCurveTo(.44,.12,.18,.16);fin.closePath();for(let i=0;i<4;i++){const f=w.group(r);f.rotation.y=i*Math.PI/2+.5;w.extrude(fin,.05,p.red,[0,0,-.025],f,.015)}w.scatter(20,new THREE.SphereGeometry(.013,8,6),p.steel,(o,i)=>{const a=i/20*TAU;o.position.set(Math.cos(a)*.372,.64,Math.sin(a)*.372)},r)
 // Actor
 const a=w.group(w.scene,-.52,.30,-.25);const limb=(parent:THREE.Object3D,at:V3,len:number,rad:number,m:THREE.Material)=>{const j=w.group(parent,...at);w.add(new THREE.CapsuleGeometry(rad,len,4,w.seg(12)),m,[0,-len/2,0],j);return j}
 w.add(new THREE.CapsuleGeometry(.165,.20,6,w.seg(20)),suit,[0,.62,0],a);w.box(.30,.36,.15,suit,[0,.70,-.18],a,.05);w.box(.19,.12,.05,p.gun,[0,.66,.165],a,.02);w.scatter(3,new THREE.SphereGeometry(.018,8,6),w.mat(0xffffff,{glow:.8}),(o,i)=>{o.position.set(-.05+i*.05,.665,.195);return[0xff5a3a,0x5be0c0,0xffc24a][i]!},a);w.torus(.13,.03,orange,[0,.845,0],a).rotation.x=Math.PI/2
 const head=w.group(a,0,1.0,0);w.ball(.185,w.mat(0xf4efe4,{roughness:.2,clearcoat:1}),[0,0,0],head,32);const visor=w.ball(.165,w.mat(0xd98a2c,{metalness:1,roughness:.1}),[0,.0,.05],head,30);visor.scale.set(.95,.78,.92);rod(w,[.15,.08,-.05],[.20,.30,-.05],.01,p.steel,head)
 const legs=[limb(a,[-.09,.44,0],.13,.078,suit),limb(a,[.09,.44,0],.13,.078,suit)];for(const l of legs){const k=limb(l,[0,-.17,0],.10,.072,suit);w.box(.15,.09,.22,p.gun,[0,-.17,.03],k,.035);k.rotation.x=.18}const arms=[limb(a,[-.18,.76,0],.13,.062,suit),limb(a,[.18,.76,0],.13,.062,suit)],fore=arms.map(l=>{const f=limb(l,[0,-.17,0],.10,.057,suit);w.ball(.068,orange,[0,-.16,0],f,14);w.torus(.056,.014,orange,[0,-.05,0],f).rotation.x=Math.PI/2;return f})
 const wire=w.cyl(.006,.006,3,p.steel,[0,2.55,-.05],a,6);wire.castShadow=false
 const flagG=w.group(w.scene,-1.95,.18,-.45);w.cyl(.018,.018,1.25,p.steel,[0,.62,0],flagG,10);const cloth=new THREE.PlaneGeometry(.62,.38,14,5),clothMesh=w.add(cloth,w.mat(0xffffff,{map:w.paint(96,60,(u,v)=>{const x=(u-.5)*1.6,y=v-.5,a=x*.94+y*.34,b=y*.94-x*.34,ring=Math.abs(Math.hypot(a/.40,b/.12)-1)<.16&&(b<0||Math.hypot(x,y)>.21);return ring?rgb(0xffd27a):Math.hypot(x,y)<.20?rgb(0xe8703a):rgb(0x1f6f78)}),side:THREE.DoubleSide,roughness:.8}),[.33,1.03,0],flagG);const attr=cloth.getAttribute('position') as THREE.BufferAttribute;attr.setUsage(THREE.DynamicDrawUsage);const rest=Float32Array.from(attr.array)
 // Camera on its track, left
 truss(w,[[[-5.05,.10,.55],[-2.7,.10,.55]],[[-5.05,.10,-.25],[-2.7,.10,-.25]]],.035,p.steel);w.scatter(6,new THREE.BoxGeometry(.13,.06,1.1),p.ply,(o,i)=>void o.position.set(-4.92+i*.42,.035,.15));const dolly=w.group(w.scene,-3.95,0,.15);w.box(1.15,.10,.92,p.gun,[0,.27,0],dolly,.03);w.scatter(4,new THREE.CylinderGeometry(.11,.11,.08,w.seg(20)),p.black,(o,i)=>{o.position.set(-.4+(i%2)*.8,.21,i<2?.4:-.4);o.rotation.x=Math.PI/2},dolly);w.lathe([[.22,.32],[.12,.42],[.11,.92],[.14,.94]],p.red,[0,0,0],dolly,false);const pan=w.group(dolly,0,1.27,0);pan.scale.set(-.62,.62,.62);pan.rotation.y=.16;const cam=filmCamera(w,p,pan);
 // Director's corner, right
 const c=w.group(w.scene,4.15,0,.25);c.rotation.y=-.62;const canvas=w.mat(0x2f7f86,{roughness:.85,grain:'fabric',grainScale:2.4,side:THREE.DoubleSide}),bars:[V3,V3][]=[];for(const z of [-.28,.28])bars.push([[-.34,.02,z],[.32,.70,z]],[[.34,.02,z],[-.32,.70,z]],[[-.34,.70,z],[-.34,1.34,z*1]],[[-.34,.02,z],[.34,.02,z]],[[-.36,.92,z],[.32,.92,z]],[[.30,.68,z],[.30,.92,z]]);truss(w,bars,.026,p.ply,c);w.box(.66,.03,.60,canvas,[0,.71,0],c,.012);w.box(.03,.30,.62,canvas,[-.34,1.18,0],c,.012);const horn=w.group(c,.08,.93,.05);horn.rotation.set(0,.5,Math.PI/2-.22);w.lathe([[.045,-.26],[.05,-.2],[.07,0],[.20,.30],[.215,.31],[.19,.29],[.06,.0]],w.mat(0xf0e6d2,{roughness:.4,side:THREE.DoubleSide}),[0,.02,0],horn,false);w.torus(.205,.016,p.red,[0,.32,0],horn).rotation.x=Math.PI/2
 const slateG=w.group(w.scene,3.15,.01,.78);slateG.rotation.set(-.22,-.18,0);const arm=clapper(w,p,slateG,.50);w.contact(3.15,.85,.7,.35,.5);w.contact(4.15,.25,.9,.7,.5);w.contact(-3.95,.15,1,.7,.5)
 // Lights
 const lampA:V3=[3.35,2.02,-.65];truss(w,[[[3.35,.55,-.65],[3.35,1.85,-.65]],[[3.35,.62,-.65],[2.95,.02,-.4]],[[3.35,.62,-.65],[3.75,.02,-.4]],[[3.35,.62,-.65],[3.35,.02,-1.2]],[[-2.75,.55,-1.4],[-2.75,1.8,-1.4]],[[-2.75,.62,-1.4],[-3.1,.02,-1.1]],[[-2.75,.62,-1.4],[-2.4,.02,-1.1]],[[-2.75,.62,-1.4],[-2.75,.02,-1.9]]],.024,p.gun);fresnel(w,p,lampA,[.4,.7,-.2],.62,6);fresnel(w,p,[-2.75,1.95,-1.4],[-.3,.7,.2],.52,4.5)
 const shaft=(from:V3,to:V3,k:number)=>{const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),d=a.clone().sub(b),e=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize())),m=a.add(b).multiplyScalar(.5);w.beam(0xffc488,k,.2,.85,d.length(),[m.x,m.y,m.z],[e.x,e.y,e.z]).renderOrder=5};shaft(lampA,[.0,.7,-.2],.34);shaft([-2.75,1.95,-1.4],[-.2,.5,.1],.18)
 w.lamp(0xffc07a,14,[2.5,2.1,.4],6);w.lamp(0x36b8c4,14,[-4.6,2.4,-1.5],6);w.lamp(0x49b6d8,8,[5.4,1.9,-1.4],5);w.lamp(0xffb070,6,[-2.4,1.9,.5],4)
 w.motes(110,{box:[11,2.4,2.4],center:[0,1.2,.1],size:.022,color:0xffcf9a,power:1.5,flow:[-.03,.01,0]});w.steam([-.9,.02,-1.4],3.4,.8,0xa8d4e4,.3,.12);w.steam([1.4,.02,-.5],2.6,.55,0xd8e4e8,.3,.14)
 weld(r);weld(head);weld(a,[head,...legs,...arms]);for(const l of legs)weld(l);weld(c);weld(dolly,[pan])
 return(t:number)=>{
  const h=(t%4.4)/4.4,air=smooth(.12,.2,h)*(1-smooth(.72,.8,h)),up=h>.14&&h<.78?Math.sin((h-.14)/.64*Math.PI):0;a.position.y=.30+.42*up;a.position.x=-.52+.10*Math.sin(t*.35);a.rotation.set(.06*up,.30*Math.sin(t*.4),.05*Math.sin(t*1.4));legs[0]!.rotation.x=-.55*air+.03;legs[1]!.rotation.x=.45*air;arms[0]!.rotation.z=-.35-.7*up;arms[1]!.rotation.z=2.45+.18*Math.sin(t*3);fore[1]!.rotation.z=.25+.38*Math.sin(t*3+.6);fore[0]!.rotation.x=-.5;head.rotation.y=.25*Math.sin(t*.6)
  for(let i=0;i<attr.count;i++){const x=rest[i*3]!,k=(x+.31)/.62;attr.setZ(i,k*.07*Math.sin(x*9-t*3.2)+k*.02*Math.sin(x*17-t*5));attr.setY(i,rest[i*3+1]!-.03*k*k+.012*k*Math.sin(t*2.2))}attr.needsUpdate=true;cloth.computeVertexNormals();clothMesh.rotation.y=.05*Math.sin(t*.8)
  dolly.position.x=-3.95+.42*Math.sin(t*.45);pan.rotation.y=.16-.08*Math.sin(t*.45);cam.reels[0]!.rotation.z=t*1.5;cam.reels[1]!.rotation.z=t*1.3;cam.wheel.rotation.z=.8*Math.sin(t*.5);(cam.tally.material as THREE.MeshPhysicalMaterial).emissiveIntensity=1.6+1.2*Math.sin(t*2.2);const q=t%7;arm.rotation.z=.10+.3*smooth(4.6,5.4,q)*(1-smooth(5.4,5.52,q));r.rotation.z=-.05+.006*Math.sin(t*1.1)}
}
export default {
 kind:'theme',id:'filmmaking',title:'Filmmaking',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,night,backlot):createWorld(ctx,stage,moonStage)
} satisfies ThemeAsset
