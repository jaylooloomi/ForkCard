import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, cells, hash, smooth, mixRGB, rgb, TAU } from '../../kit/noise.ts'

const look:Look={
 sky:{top:0x2f7fd0,horizon:0x9fd0f0,ground:0x3d8fd8,power:1.05},fog:{color:0xcfe3ee,near:16,far:60},
 sun:{dir:[.85,1.75,1.9],color:0xffe6c0,power:5.2,area:4.2},ambient:.5,
 camera:{pos:[-3.7,5.1,12.6],target:[.10,2.0,0],fov:26.3,drift:.5},
 exposure:.92,bloom:.28,bloomThreshold:1.6,tilt:.24,focusY:.5,shadowTint:0x86788c,lightTint:0x8a8478,saturation:1.1,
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
function leafGeo(len:number,wide:number,bend:number){const g=new THREE.PlaneGeometry(1,1,2,6),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const u=p.getX(i)*2,v=p.getY(i)+.5,b=Math.sin(Math.PI*Math.min(1,v*.86+.10))**.8*(v>.99?.05:1);p.setXYZ(i,u*wide*b,v*len*(1-.25*bend*v),v*v*bend*len-Math.abs(u)*b*wide*-.35)}g.computeVertexNormals();return g}
function palette(w:World){const st=(c:number)=>w.mat(c,{roughness:.88,grain:'plaster',grainScale:1.4,grainDepth:.35});return{
 pink:st(0xec8f98),coral:st(0xd9604f),blush:st(0xf6cdbf),plum:st(0x8d4b7c),cream:st(0xfbeddc),dark:w.mat(0x3a2436,{roughness:.7}),
 timber:w.mat(0xb06f43,{roughness:.6,grain:'wood',grainScale:1}),brass:w.mat(0xe0b469,{metalness:1,roughness:.24}),leaf:w.mat(0x4c8250,{roughness:.6,side:THREE.DoubleSide}),warm:w.mat(0xffc27a,{glow:2.0}),glass:w.mat(0x9fd3da,{roughness:.06,clearcoat:1,metalness:.3})}}
type P=ReturnType<typeof palette>
type Seg=[number,number,number,number]
/** Drafting sheet: grid, wall plan, dimension strings, door swings. */
const sheet=(w:World,px:number,py:number,W:number,H:number,walls:Seg[],arcs:[number,number,number][])=>w.paint(px,py,(u,v)=>{
 const x=(u-.5)*W,y=(v-.5)*H,e=W/px,line=(d:number,t:number)=>smooth(t+e,t-e*.3,Math.abs(d)),g=(p:number)=>Math.max(line((x/p-Math.round(x/p))*p,.001),line((y/p-Math.round(y/p))*p,.001));let ink=0
 for(const [ax,ay,bx,by] of walls){const dx=bx-ax,dy=by-ay,k=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)),d=Math.hypot(x-ax-dx*k,y-ay-dy*k);ink=Math.max(ink,line(d-.045,.007))}
 for(const [cx,cy,r] of arcs){const d=Math.hypot(x-cx,y-cy);ink=Math.max(ink,line(d-r,.007)*(Math.sin(Math.atan2(y-cy,x-cx)*14)>-.2?1:0))}
 const border=Math.max(Math.abs(x)/(W/2),Math.abs(y)/(H/2));ink=Math.max(ink,line(Math.max(Math.abs(x)-W/2,Math.abs(y)-H/2)+.13,.01))
 const paper=mixRGB(rgb(0x2a63ad),rgb(0x1c4a8f),clamp(.5+fbm(x*1.3,y*1.3,4,3)*.9));return mixRGB(mixRGB(paper,rgb(0x8fbcf0),g(.2)*.22+g(1)*.28),rgb(0xf3f8ff),border>1.2?0:ink*.95)})
/** Wall slab with arched and square openings, thickness along +Z. */
function wall(w:World,W:number,H:number,D:number,mat:THREE.Material,pos:V3,open:{x:number;y:number;w:number;h:number;arch?:boolean}[]=[],parent?:THREE.Object3D,ry=0){
 const s=new THREE.Shape();s.moveTo(-W/2,0);s.lineTo(W/2,0);s.lineTo(W/2,H);s.lineTo(-W/2,H);s.closePath()
 for(const o of open){const h=new THREE.Path(),a=o.x-o.w/2,b=o.x+o.w/2;h.moveTo(a,o.y);h.lineTo(b,o.y);if(o.arch){h.lineTo(b,o.y+o.h-o.w/2);h.absarc(o.x,o.y+o.h-o.w/2,o.w/2,0,Math.PI,false)}else{h.lineTo(b,o.y+o.h);h.lineTo(a,o.y+o.h)}h.closePath();s.holes.push(h)}
 const m=w.extrude(s,D,mat,pos,parent,.012);m.rotation.y=ry;return m
}
/** Rectangular room with real openings on its two visible sides. */
function block(w:World,W:number,H:number,D:number,mat:THREE.Material,pos:V3,front:Parameters<typeof wall>[6]=[],left:Parameters<typeof wall>[6]=[],inside?:THREE.Material){
 const g=w.group(w.scene,...pos),t=.09;wall(w,W,H,t,mat,[0,0,D/2-t],front,g);wall(w,D-t*2,H,t,mat,[-W/2+t,0,0],left,g,-Math.PI/2);w.box(W-t*2.2,H-.05,D-t*2.2,inside??mat,[t*.4,H/2,-t*.4],g,.01).scale.set(.93,1,.93);w.box(t,H,D-.02,mat,[W/2-t/2,H/2,0],g,.012)
 for(const [x,z,a,b] of [[0,D/2-.04,W+.02,.1],[0,-D/2+.04,W+.02,.1],[-W/2+.04,0,.1,D],[W/2-.04,0,.1,D]] as const)w.box(a,.13,b,mat,[x,H+.045,z],g,.014);return g
}
const steps=(w:World,mat:THREE.Material,n:number,from:V3,to:V3,width:number,along:'x'|'z')=>{const g=new THREE.BoxGeometry(1,1,1);return w.scatter(n,g,mat,(o,i)=>{const k=(i+.5)/n,y=from[1]+(to[1]-from[1])*(i+1)/n,run=Math.abs((along==='x'?to[0]-from[0]:to[2]-from[2])/n)+.004;o.position.set(from[0]+(to[0]-from[0])*k,from[1]+(y-from[1])/2,from[2]+(to[2]-from[2])*k);o.scale.set(along==='x'?run:width,y-from[1]+.001,along==='x'?width:run)})}
function cypress(w:World,p:P,list:readonly (readonly [number,number,number,number])[]){const n=170,g=leafGeo(.17,.075,.2);return list.map(([x,y,z,h])=>{w.cyl(.02,.03,h*.2,p.timber,[x,y+h*.08,z],undefined,8);const m=w.scatter(w.mobile?90:n,g,p.leaf,(o,i)=>{const k=Math.sqrt((i+.5)/(w.mobile?90:n)),r=.15*h*Math.sin(Math.PI*Math.min(1,k*.80+.02))**.8;const a=i*2.4;o.position.set(Math.cos(a)*r*.8,h*(.93-k*.85),Math.sin(a)*r*.8);o.rotation.set(.35,-a+Math.PI/2,0,'YXZ');o.scale.setScalar((.45+.65*Math.min(1,k*2))*(.85+w.rand()*.4));const c=.55+w.rand()*.6;return new THREE.Color(c*.82,c,c*.74)});m.position.set(x,y,z);w.contact(x,z,.25*h,.2*h,.45,y+.008);return m})}
/** Bougainvillea: a bent trunk under a cloud of magenta bracts. */
function bloom(w:World,p:P,pos:V3,s:number,n=420){const g=w.group(w.scene,...pos);g.scale.setScalar(s);w.tube([[0,0,0],[.06,.35,.02],[-.05,.68,0],[.06,1.0,.03]],.045,p.timber,g);w.tube([[-.03,.62,0],[-.22,.9,.06],[-.3,1.1,.05]],.028,p.timber,g);w.tube([[.0,.72,0],[.24,.98,-.05]],.026,p.timber,g)
 const puffs:V3[]=[[.08,1.25,0],[-.32,1.18,.08],[.38,1.10,-.04],[-.08,1.46,-.05],[.2,1.0,.25]],m=w.scatter(w.mobile?n/2:n,leafGeo(.13,.075,.4),w.mat(0xffffff,{roughness:.7,side:THREE.DoubleSide}),(o,i)=>{const c=puffs[i%5]!,a=w.rand()*TAU,b=Math.acos(2*w.rand()-1),r=.33*Math.cbrt(.35+.65*w.rand());o.position.set(c[0]+Math.sin(b)*Math.cos(a)*r,c[1]+Math.cos(b)*r*.8,c[2]+Math.sin(b)*Math.sin(a)*r);o.rotation.set(b*.8,Math.PI/2-a,0,'YXZ');o.scale.setScalar(.7+w.rand()*.6);const t=.65+.45*Math.cos(b)*.6+w.rand()*.25,green=w.rand()<.22;return green?new THREE.Color(.10*t,.24*t,.08*t):new THREE.Color(.92*t,.12*t,.36*t)},g);return m}
function person(w:World,pos:V3,shirt:number,s=.3){const g=w.group(w.scene,...pos);g.scale.setScalar(s);const cloth=w.mat(shirt,{roughness:.9}),skin=w.mat(0xa86b4a,{roughness:.6}),trousers=w.mat(0x33405e,{roughness:.9});for(const d of [-1,1])w.add(new THREE.CapsuleGeometry(.055,.34,4,8),trousers,[d*.065,.23,d*.03],g,[d*.12,0,0]);w.add(new THREE.CapsuleGeometry(.12,.24,4,10),cloth,[0,.60,0],g).scale.z=.7;for(const d of [-1,1])w.add(new THREE.CapsuleGeometry(.036,.26,4,8),cloth,[d*.155,.60,.01],g,[d*-.12,0,d*.14]);w.ball(.085,skin,[0,.90,0],g,12);w.ball(.088,w.mat(0x2b1b18),[0,.925,-.015],g,12);return g}
/** Pool surface: drifting caustic net over tiles. */
function pool(w:World,W:number,D:number,pos:V3){const tile=(n:number)=>w.paint(192,192,(u,v)=>{const c=cells(u*n,v*n,5,.9),wrap=Math.min(u,1-u,v,1-v),k=smooth(.22,.0,c.edge)*smooth(0,.08,wrap);return mixRGB(rgb(0x1398a8),rgb(0xc8fff4),k*.8)}),t=tile(7);t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;const m=live(w.add(new THREE.PlaneGeometry(W,D),new THREE.MeshPhysicalMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:w.face==='back'?.55:.12,roughness:.05,clearcoat:1,envMapIntensity:1.2}),pos,w.scene,[-Math.PI/2,0,0]));m.castShadow=false;return t}
function clouds(w:World,x:number,y:number,z:number,W:number,H:number,seed:number,power:number,lit=0xffffff,dark=0xa9bfda){const t=w.paint(256,112,(u,v)=>{const dx=(u-.5)*2,d=clamp((fbm(u*5+seed,v*2.6,6,seed)*.9+.52-Math.abs(dx)**2.4*.75-Math.abs(v-.36)*1.7)*3.2)*smooth(.02,.22,v),l=clamp(.62+1.7*(fbm(u*5+seed+.09,v*2.6+.11,4,seed)-fbm(u*5+seed,v*2.6,4,seed))*-1+(v-.35)*.8);const c=mixRGB(rgb(dark),rgb(lit),l);return[c[0]*d,c[1]*d,c[2]*d]});const m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(power,power,power),transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor,depthWrite:false,fog:false}));m.position.set(x,y,z);m.lookAt(w.camera.position.x+x*.9,y,30);m.renderOrder=-5;w.scene.add(m);return m}
function birds(w:World,n:number){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,.05,0,0,-.06,.16,0,-.02]),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,1,0,0,1,0,0,1,0]),3));const m=live(w.scatter(n*2,g,w.mat(0xfdf6ee,{side:THREE.DoubleSide,roughness:.9}),()=>{}));m.castShadow=false;const o=new THREE.Object3D();return(t:number,f:(i:number)=>[number,number,number,number])=>{for(let i=0;i<n;i++){const [x,y,z,a]=f(i),flap=.55*Math.sin(t*(6+hash(i,2)*2)+i*2);for(const d of [0,1]){o.position.set(x,y,z);o.rotation.set(0,a,(d?-1:1)*flap+(d?Math.PI:0),'YXZ');o.scale.setScalar(.8+hash(i,5)*.5);o.updateMatrix();m.setMatrixAt(i*2+d,o.matrix)}}m.instanceMatrix.needsUpdate=true}}
const sunOf=(w:World)=>w.scene.children.find(o=>o instanceof THREE.DirectionalLight) as THREE.DirectionalLight
/** Hero: a coral stair-tower standing up out of its own blueprint at noon. */
function hero(w:World){
 const p=palette(w)
 const walls:Seg[]=[[-1.55,-1.2,1.55,-1.2],[1.55,-1.2,1.55,1.5],[-1.55,-1.2,-1.55,1.5],[-1.55,1.5,1.55,1.5],[-1.9,-2.05,1.9,-2.05],[-1.9,-1.9,-1.9,-2.2],[1.9,-1.9,1.9,-2.2],[-.35,-2.6,-.35,-1.3],[.75,-2.6,.75,-1.3],[-2.2,.5,-1.65,.5]],plan=sheet(w,512,512,6.4,6.4,walls,[[-1.55,-1.2,.7],[1.0,-1.75,.55],[1.0,-1.75,.12],[.2,-2.6,.42]])
 fade(w.add(new THREE.PlaneGeometry(6.4,6.4),w.mat(0xffffff,{map:plan,roughness:.82}),[0,0,.1],w.scene,[-Math.PI/2,0,0]),[.05,0,.15],[2.2,99,2.75],1,.5)
 w.box(3.05,.10,2.6,p.blush,[0,.05,-.15],undefined,.02)
 // Volumes
 block(w,1.18,3.15,1.12,p.pink,[-.42,.10,-.62],[{x:.02,y:.55,w:.44,h:1.75,arch:true},{x:-.33,y:2.62,w:.13,h:.13},{x:0,y:2.62,w:.13,h:.13},{x:.33,y:2.62,w:.13,h:.13}],[{x:.18,y:1.55,w:.24,h:.85,arch:true},{x:-.24,y:.9,w:.18,h:.18}],p.plum)
 block(w,1.05,1.72,1.25,p.coral,[.86,.10,-.45],[{x:-.12,y:1.02,w:.42,h:.36}],[{x:0,y:.2,w:.3,h:.6}],p.dark);w.box(.40,.34,.02,p.warm,[.74,1.30,.115],undefined,.004)
 // Rooftop belvedere, drum and flying stair
 w.cyl(.30,.30,.62,p.blush,[-.60,3.72,-.78],undefined,36);w.cyl(.34,.34,.05,p.cream,[-.60,4.05,-.78],undefined,36);w.add(new THREE.SphereGeometry(.30,w.seg(36),w.seg(16),0,TAU,0,Math.PI/2),p.coral,[-.60,4.06,-.78]);w.cyl(.008,.012,.36,p.brass,[-.60,4.50,-.78],undefined,8);w.ball(.03,p.brass,[-.60,4.70,-.78],undefined,12);for(const a of [-.9,-.1,.7])w.box(.10,.30,.02,p.dark,[-.60+Math.sin(a)*.30,3.70,-.78+Math.cos(a)*.30],undefined,.01).rotation.y=a
 steps(w,p.pink,9,[1.25,1.95,.02],[.24,2.62,.02],.26,'x');steps(w,p.blush,15,[-.02,.10,1.02],[1.25,1.10,1.02],.40,'x');w.box(.44,1.0,.52,p.blush,[1.45,.60,.90],undefined,.012);steps(w,p.blush,9,[1.45,1.10,.64],[1.45,1.82,.16],.42,'z')
 w.box(.05,.34,.30,p.pink,[.20,2.60,.02],undefined,.01)
 // Free-standing arcade and pool
 wall(w,1.28,1.18,.12,p.plum,[-.92,.10,.88],[{x:-.34,y:0,w:.40,h:.88,arch:true},{x:.24,y:0,w:.40,h:.88,arch:true}]);const water=pool(w,1.02,.66,[-.92,.118,.42]);for(const [x,z,a,b] of [[-.92,.07,1.14,.06],[-1.46,.42,.06,.7],[-.38,.42,.06,.7]] as const)w.box(a,.07,b,p.cream,[x,.125,z],undefined,.012)
 // Pergola on the terrace
 for(const x of [.56,1.22])for(const z of [-.88,-.42])w.box(.035,.62,.035,p.timber,[x,2.13,z],undefined,.006);w.scatter(11,new THREE.BoxGeometry(.03,.05,.66),p.timber,(o,i)=>{o.position.set(.49+i*.08,2.47,-.65)});w.box(.86,.035,.035,p.timber,[.89,2.43,-.42],undefined,.006);w.box(.42,.05,.2,p.cream,[.88,1.98,-.66],undefined,.02)
 const trees=cypress(w,p,[[1.34,.1,1.28,1.05],[-1.42,.1,-.85,1.7],[-1.34,.1,-1.25,2.1]]);const flowers=bloom(w,p,[-1.36,.10,1.18],.74);person(w,[.36,.0,1.62],0xf6e7c9,.36).rotation.y=2.6;person(w,[.98,1.85,-.12],0x3f8fa0,.36).rotation.y=-.5
 // Draughtsman's tools give away the scale
 const pencil=w.group(w.scene,.36,.055,2.02);pencil.scale.setScalar(.72);pencil.rotation.set(0,.22,Math.PI/2);w.add(new THREE.CylinderGeometry(.07,.07,2.2,6),w.mat(0xf2b33d,{roughness:.35,clearcoat:.7}),[0,-.5,0],pencil);w.add(new THREE.CylinderGeometry(.016,.07,.26,6),p.timber,[0,.73,0],pencil);w.add(new THREE.CylinderGeometry(.002,.016,.07,8),p.dark,[0,.895,0],pencil);w.contact(.64,2.02,.88,.13,.4)
 const tracer=live(w.ball(.026,w.mat(0xffe9a8,{glow:2.4}),[0,.03,0],undefined,14));tracer.castShadow=false
 const cs=[clouds(w,8,-8.2,-40,17,8,3,.95),clouds(w,19,-10.5,-42,17,8,8,1.0),clouds(w,15,-2.5,-46,12,5,5,.8)],flock=birds(w,7),sun=sunOf(w),day=w.add(new THREE.PlaneGeometry(60,60),new THREE.MeshBasicMaterial({map:w.paint(4,64,(_,v)=>mixRGB(rgb(0xb4dcf4),rgb(0x3f8edb),smooth(.2,.75,v))),color:new THREE.Color(1.6,1.55,1.45),fog:false}),[13,-10,-48]),origin=sun.position.clone(),aim=sun.target.position.clone(),path:[number,number][]=[[-1.9,1.75],[1.9,1.75]]
 day.lookAt(w.camera.position);day.castShadow=day.receiveShadow=false;fade(day,[.75,2.7,-1.2],[1.9,2.4,1],.62,.0,2);cs.forEach(inkless);w.lamp(0xffb07a,2.2,[-.42,1.3,-.4],2.4);w.motes(24,{box:[3,4,3],center:[0,2.2,1],size:.03,color:0xfff0d0,power:1.0,flow:[.06,.02,0]});weld(w.scene)
 return(t:number)=>{
  const a=.34*Math.sin(t*.16),d=origin.clone().sub(aim).applyAxisAngle(new THREE.Vector3(0,1,0),a);sun.position.copy(aim).add(d)
  water.offset.set(.09*Math.sin(t*.35),t*.022);trees.forEach((m,i)=>{m.rotation.z=.028*Math.sin(t*.9+i*1.4)});flowers.rotation.z=.03*Math.sin(t*.8);flowers.rotation.x=.02*Math.sin(t*1.1+1)
  const k=(1-Math.cos(t*.45))/2;tracer.position.set(path[0]![0]+(path[1]![0]-path[0]![0])*k,.04,1.75);tracer.scale.setScalar(.85+.15*Math.sin(t*3))
  cs.forEach((c,i)=>{c.position.x=[8,19,15][i]!+(1.6+i*.5)*Math.sin(t*.045+i*2)})
  flock(t,i=>{const b=t*.24+i*.13,r=1.5+.22*Math.sin(i*2.1);return[-.1+Math.cos(b)*r,4.05+.28*Math.sin(i*1.7+t*.3)+.12*i/7,-1.4+Math.sin(b)*r*.8,-b]})
 }
}
/** Wide: a long cantilevered house and mirror pool at dusk. */
function villa(w:World){
 const p=palette(w),night=w.mat(0x2d2745,{roughness:.8}),inner=w.mat(0xffc98c,{glow:1.15});const terrace=w.paint(512,64,(u,v)=>{const x=u*60,y=v*8,g=Math.min(x%1,1-x%1,y%1,1-y%1);return mixRGB(rgb(0x8f6f78),mixRGB(rgb(0xd7b0a8),rgb(0xc59a98),hash(Math.floor(x),Math.floor(y),3)),smooth(.01,.05,g))});fade(w.box(26,.3,7,w.mat(0xffffff,{map:terrace,roughness:.6,clearcoat:.25}),[0,-.15,-.4],undefined,.02),[0,0,.1],[6.2,99,2.5],1,.45)
 // Dusk hills
 for(const [z,h,c,s] of [[-9,.75,0x5f4270,2],[-15,1.15,0x8a5d88,7],[-24,1.7,0xbd7d92,4]] as const){const g=new THREE.PlaneGeometry(60,h+3,w.seg(120),1),a=g.getAttribute('position');for(let i=0;i<a.count;i++)if(a.getY(i)>0)a.setY(i,h*(.55+.6*fbm(a.getX(i)*.16,s,4,s))+h*.25);const m=w.add(g,new THREE.MeshBasicMaterial({color:c,fog:false}),[0,-.2,z]);m.castShadow=false;fade(m,[0,.6,-3],[7.2,2.0,1],.55,.25,4)}
 // House: podium, glass living room, floating coral upper bar, stair tower
 const lit=w.paint(256,64,(u,v)=>{const x=u*9,g=Math.min(x%1,1-x%1),shelf=(u>.62&&u<.9&&v>.3&&v<.86&&(v*7%1<.12||hash(Math.floor(u*90),Math.floor(v*7),2)>.62)),art=u>.12&&u<.24&&v>.42&&v<.78;let c=mixRGB(rgb(0xffb765),rgb(0xffdca4),v);if(shelf)c=mixRGB(c,rgb(0x8a4a38),.75);if(art)c=mixRGB(rgb(0xd9604f),rgb(0x2f6f86),Math.hypot(u*9-1.6,(v-.6)*2.4)<.28?1:0);return g<.012?rgb(0x4a2c2c):mixRGB(rgb(0x5d3130),c,smooth(.0,.1,v))}),litMat=w.mat(0xffffff,{map:lit,emissiveMap:lit,emissive:0xffffff,emissiveIntensity:1.05,roughness:.3});
 w.box(5.0,1.02,.05,litMat,[-.5,.63,-1.55],undefined,.005);w.box(5.3,.16,2.0,p.cream,[-.5,.06,-.95],undefined,.02);w.box(5.3,.10,2.0,p.blush,[-.5,1.18,-.95],undefined,.02);for(const x of [-2.95,-1.72,-.49,.74,1.95])w.box(.045,1.02,.045,p.dark,[x,.65,-.04],undefined,.008);w.box(.10,1.04,1.7,p.plum,[-3.05,.64,-.9],undefined,.012);w.box(.12,1.04,1.7,p.coral,[1.98,.64,-.9],undefined,.012)
 const up=w.group(w.scene,1.15,1.24,-.85);wall(w,4.6,.94,.09,p.pink,[0,0,.86],[{x:-1.55,y:.22,w:.9,h:.48},{x:-.2,y:.22,w:.9,h:.48},{x:1.35,y:.12,w:1.35,h:.68}],up);w.box(4.4,.86,.04,inner,[0,.47,.62],up,.004);w.box(4.6,.94,.08,p.pink,[0,.47,-.85],up,.01);w.box(.09,.94,1.7,p.pink,[-2.26,.47,0],up,.01);w.box(.09,.94,1.7,p.pink,[2.26,.47,0],up,.01);w.box(4.72,.09,1.86,p.blush,[0,.99,0],up,.02);w.box(4.6,.05,1.7,p.blush,[0,0,0],up,.01);for(const x of [-1.55,-.2,1.35])w.box(.03,.48,.03,p.dark,[x,.46,.88],up,.005);for(const x of [.95,1.8])w.cyl(.022,.022,.62,p.brass,[x,.36,.83],up,8)
 block(w,.95,2.15,1.0,p.coral,[-2.35,.10,-1.75],[{x:0,y:1.45,w:.34,h:.55,arch:true}],[],inner);steps(w,p.cream,9,[3.55,0,-.7],[2.75,1.22,-.7],.7,'x')
 const water=pool(w,6.6,.92,[-.35,.022,1.10]);for(const [z,b] of [[.60,.07],[1.60,.07]] as const)w.box(6.76,.05,b,p.cream,[-.35,.02,z],undefined,.012);const glow=live(w.add(new THREE.PlaneGeometry(6.6,.92),new THREE.MeshBasicMaterial({color:0xff9a5c,transparent:true,opacity:.1,blending:THREE.AdditiveBlending,depthWrite:false}),[-.35,.03,1.10],w.scene,[-Math.PI/2,0,0]));glow.castShadow=false
 // Life on the terrace
 for(const x of [-3.0,-2.35]){const g=w.group(w.scene,x,0,.33);w.box(.42,.05,.22,p.cream,[0,.13,0],g,.02);w.box(.26,.045,.21,p.cream,[-.27,.21,0],g,.02).rotation.z=-.75}person(w,[.2,.14,-.1],0xf4d9b0,.56).rotation.y=.5;person(w,[-.12,.14,-.22],0x6a86b8,.54).rotation.y=-.8;person(w,[3.25,0,.55],0xe9b04f,.56).rotation.y=-1.9
 const trees=cypress(w,p,[[-4.65,0,-.9,1.95],[-4.15,0,-1.5,2.35],[-3.65,0,-.75,1.45],[4.45,0,-1.4,2.2],[4.95,0,-.8,1.7]]);const flowers=bloom(w,p,[4.05,0,.55],1.02,560),flowers2=bloom(w,p,[-4.75,0,.75],.8,380)
 const lamps=live(w.scatter(9,new THREE.SphereGeometry(.035,10,8),w.mat(0xffd08a,{glow:4}),(o,i)=>{o.position.set(-4.1+i*1.05,.12,1.86)}));lamps.castShadow=false;const cs=[clouds(w,-14,4.6,-60,46,9,3,.9,0xffd0a8,0xe09a94),clouds(w,14,6.4,-62,44,8,8,.8,0xffc0a0,0xd08a98)],flock=birds(w,9);cs.forEach(inkless)
 w.lamp(0xffa45c,8,[-.5,1.0,-.2],5);w.motes(50,{box:[11,2.2,2],center:[0,1.1,.8],size:.03,color:0xffd08a,power:1.8,flow:[.04,.03,0]});weld(w.scene);void night
 return(t:number)=>{water.offset.set(.08*Math.sin(t*.3),t*.016);(glow.material as THREE.MeshBasicMaterial).opacity=.08+.03*Math.sin(t*1.3);trees.forEach((m,i)=>{m.rotation.z=.024*Math.sin(t*.9+i*1.4)});[flowers,flowers2].forEach((m,i)=>{m.rotation.z=.03*Math.sin(t*.8+i)});cs.forEach((c,i)=>{c.position.x=(i?14:-14)+2.2*Math.sin(t*.04+i*2)});flock(t,i=>{const b=(t*.045+.3+i*.012+hash(i,1)*.03)%1;return[-7+b*14,1.95+.22*Math.sin(b*9+i)+.05*(i%3),-3.5-(i%4)*.4,Math.PI/2]});lamps.rotation.y=0
 }
}
export default {
 kind:'theme',id:'architecture',title:'Architecture',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,hero):createWorld(ctx,{...look,print:{keep:[9,11],air:0,patch:[.5,.4,.66,.85]},sky:{top:0x4b4f97,horizon:0xffa67e,ground:0x6b4a62,power:.8},fog:{color:0xb98298,near:14,far:60},sun:{dir:[-2.0,1.1,1.6],color:0xffb58c,power:2.7,area:7},camera:{pos:[.5,2.35,10.6],target:[0,1.17,0],fov:16.6,drift:.5},exposure:1.05,bloom:.5,shadowTint:0x7a6f9c,lightTint:0x93806f},villa)
} satisfies ThemeAsset
