import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, noise, ridge, smooth, mix, mixRGB, ramp, rgb, TAU, type RGB } from '../../kit/noise.ts'

const lake:Look={
 sky:{top:0x3d4a86,horizon:0xe8a888,ground:0x3f4a68,power:.95},fog:{color:0x9d95a8,near:16,far:105},
 sun:{dir:[-1.6,1.15,1.25],color:0xffc496,power:4.6,area:5.2},ambient:.95,
 camera:{pos:[0,1.95,9.8],target:[0,2.46,0],fov:33,drift:.3},
 exposure:1.0,bloom:.55,tilt:.2,focusY:.62,print:{keep:[7,9],air:.3,patch:[.61,.48,.50,.68]},shadowTint:0x748090,lightTint:0x8c8474,saturation:1.16
}
const darkroom:Look={
 sky:{top:0x30100e,horizon:0x5c2018,ground:0x1c0b0a,power:.75},fog:{color:0x2a0705,near:10,far:20},
 sun:{dir:[.9,1.7,1.5],color:0xff5a3c,power:2.5,area:7.5},ambient:.8,
 camera:{pos:[0,3.3,8.2],target:[0,.98,0],fov:17,drift:.26},
 exposure:1.1,bloom:.75,tilt:.2,focusY:.42,print:{keep:[7,9],air:.16,patch:[.5,.30,.66,.74]},shadowTint:0x8a7276,lightTint:0x8a7c74
}
/** Ink only a soft pool of a surface: full inside the ellipsoid at `c` with radii `r`, bare stock at its rim. */
function pool<T extends THREE.Material>(from:T,c:V3,r:V3,k=1):T{
 const m=from.clone() as T,u={uPoolC:{value:new THREE.Vector3(...c)},uPoolR:{value:new THREE.Vector3(...r)},uPoolK:{value:k}}
 m.onBeforeCompile=x=>{Object.assign(x.uniforms,u);x.vertexShader=x.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPool;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 poolAt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\npoolAt=instanceMatrix*poolAt;\n#endif\nvPool=(modelMatrix*poolAt).xyz;')
  x.fragmentShader=x.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPool;uniform vec3 uPoolC,uPoolR;uniform float uPoolK;').replace('#include <dithering_fragment>','#include <dithering_fragment>\n{vec3 q=vPool*2.3;float n=sin(q.x+1.7*sin(q.z*.8+q.y))*sin(q.z*1.3+q.y*1.1+1.3*sin(q.x*.7)),e=length((vPool-uPoolC)/uPoolR)+.07*n;gl_FragColor.a=uPoolK*(1.-smoothstep(.25,1.,e));}')}
 m.customProgramCacheKey=()=>'pool';return m
}
/** Straight member between two points. */
function rod(w:World,a:V3,b:V3,r:number,m:THREE.Material,parent?:THREE.Object3D,r2=r,s=14){
 const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p),o=w.cyl(r2,r,d.length(),m,[0,0,0],parent,s);o.position.copy(p).add(q).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o
}
/** Flat strap swept along a curve. */
function ribbon(w:World,points:readonly V3[],width:number,axis:V3,m:THREE.Material,parent?:THREE.Object3D){
 const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),n=w.seg(points.length*10),g=new THREE.PlaneGeometry(1,1,2,n),p=g.getAttribute('position'),v=new THREE.Vector3()
 for(let i=0;i<=n;i++)for(let k=0;k<3;k++){c.getPoint(i/n,v);const e=(k-1)*width/2;p.setXYZ(i*3+k,v.x+axis[0]*e,v.y+axis[1]*e,v.z+axis[2]*e)}
 g.computeVertexNormals();return w.add(g,m,[0,0,0],parent)
}
const tinted=(m:THREE.Mesh,f:(x:number,y:number,z:number,ny:number)=>RGB)=>{const p=m.geometry.getAttribute('position'),n=m.geometry.getAttribute('normal'),c=new Float32Array(p.count*3),k=new THREE.Color();for(let i=0;i<p.count;i++){k.setRGB(...f(p.getX(i),p.getY(i),p.getZ(i),n.getY(i)),THREE.SRGBColorSpace);c.set([k.r,k.g,k.b],i*3)}m.geometry.setAttribute('color',new THREE.BufferAttribute(c,3));return m}
/** Sunset cloud deck on a far, fog-free card. */
function backdrop(w:World,W:number,H:number,pos:V3,f:(u:number,v:number)=>RGB,power=1){const m=new THREE.MeshBasicMaterial({map:w.paint(w.mobile?160:256,w.mobile?200:320,f),fog:false,color:new THREE.Color(power,power,power)}),o=w.add(new THREE.PlaneGeometry(W,H),m,pos);o.castShadow=o.receiveShadow=false;o.renderOrder=-5;return o}

/** Hero: a mechanical SLR on a field tripod, waiting for first light at an alpine lake. */
function field(w:World){
 const chrome=w.mat(0xd6d5d2,{metalness:1,roughness:.24}),satin=w.mat(0x9da0a4,{metalness:1,roughness:.36}),black=w.mat(0x17171a,{roughness:.34,clearcoat:.5,clearcoatRoughness:.3}),hide=w.mat(0x26262b,{roughness:.55,grain:'leather',grainScale:2.4,grainDepth:1.6}),cognac=w.mat(0xb2622f,{roughness:.55,grain:'leather',grainScale:1.5,side:THREE.DoubleSide}),ash=w.mat(0xb98652,{roughness:.45,grain:'wood',grainScale:1.4,clearcoat:.3}),brass=w.mat(0xd9ab5e,{metalness:1,roughness:.26})
 w.air(backdrop(w,62,60,[0,16,-52],(u,v)=>{const s=clamp((v-.30)/.33),band=fbm(u*3.2+1,v*9,5,4)+.35*fbm(u*9,v*22,3,9),c=smooth(-.02,.5,band)*smooth(.02,.3,s)*(1-smooth(.75,1,s)*.6),base=ramp([rgb(0xffd58a),rgb(0xffb070),rgb(0xe8989a),rgb(0x7f8fc4),rgb(0x3f6bb0)],s),glow=Math.exp(-((u-.5)**2*60+(v-.36)**2*70));return mixRGB(mixRGB(base,mixRGB(rgb(0xffc08c),rgb(0xa08aa8),s),c*.75),rgb(0xfff0c8),glow*.9)},1.05))
 // Alpine wall, near ridge and lake
 const rock=pool(w.mat(0xffffff,{vertexColors:true,roughness:.95}),[.6,2.4,-34],[8.6,13,40],.8),peak=(cx:number,cz:number,h:number,r:number)=>(x:number,z:number)=>h*Math.max(0,1-Math.hypot((x-cx)/r,(z-cz)/r*1.5))
 const a=peak(-5.6,0,11.5,10.5),b=peak(5.4,-2,14.5,12.5),c=peak(16,0,10,11),d=peak(-17,0,10,11)
 const wall=w.terrain(56,20,120,(x,z)=>{const e=Math.max(a(x,z),b(x,z),c(x,z),d(x,z));return e*(.62+.55*ridge(x*.16+3,z*.16,5,3))+ridge(x*.5,z*.5,3,8)*.9*smooth(0,3,e)-.6},rock,[0,0,-34])
 tinted(wall,(x,y,z,ny)=>{const snow=smooth(3.6,5.6,y+fbm(x*.7,z*.7,3,5)*2.2)*smooth(.28,.58,ny),r=mixRGB(rgb(0x4d4a62),rgb(0x7f7384),clamp(.5+fbm(x*1.3,y*1.3,3,2)));return mixRGB(mixRGB(rgb(0x2f3d4a),r,smooth(.2,2.4,y)),rgb(0xfff2ec),snow)})
 const shore=tinted(w.terrain(40,7,70,(x,z)=>{const e=Math.abs(x)*.14+fbm(x*.35,z*.35,3,6)*.5;return Math.max(-.4,e*smooth(3.5,-1.5,z)-.1)},rock,[0,0,-19]),(x,y,z)=>mixRGB(rgb(0x32424a),rgb(0x4b5a4e),clamp(.5+noise(x*2,z*2))))
 shore.receiveShadow=false
 const tree=new THREE.ConeGeometry(.72,2.5,w.mobile?7:9,14);{const p=tree.getAttribute('position');for(let i=0;i<p.count;i++){const y=p.getY(i),k=1.05-.55*((y*2.4+9)%1);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}tree.computeVertexNormals()}
 w.scatter(w.mobile?60:90,tree,pool(w.mat(0xffffff,{roughness:.95}),[.4,1,-19],[5.6,9,30],.85),(o,i)=>{const s=i%2?1:-1,x=s*(1.9+Math.pow(w.rand(),1.3)*9),k=.55+w.rand()*.75;o.position.set(x,.75*k+Math.abs(x)*.05,-18.2-w.rand()*3);o.scale.set(k,k*1.05,k);const g=.75+w.rand()*.5;return new THREE.Color(.075*g,.13*g,.145*g)})
 const ripple=w.grain('plaster',5),water=pool(w.mat(0x2f5278,{roughness:.1,metalness:.55,bumpMap:ripple,bumpScale:1.1,envMapIntensity:1.3}),[.2,0,-9],[3.6,9,16],.8);const pond=w.add(new THREE.PlaneGeometry(70,34),water,[0,0,-14.6],w.scene,[-Math.PI/2,0,0]);pond.castShadow=false
 const glint=w.scatter(70,new THREE.PlaneGeometry(1,.035),new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,1.35,.8),transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}),(o)=>{const z=-2.4-Math.pow(w.rand(),1.4)*13;o.position.set(-1.1+z*.13+(w.rand()-.5)*(1.1-z*.07),.012,z);o.rotation.x=-Math.PI/2;o.scale.set(.15+w.rand()*.5,1+w.rand()*2,1)});glint.castShadow=glint.receiveShadow=false
 // Foreground bank: stones, sedge and a canvas of lichen
 const bank=tinted(w.terrain(12,6,70,(x,z)=>.10-.5*smooth(-.2,-2.6,z+fbm(x*.6,2,2,4)*.9)+fbm(x*.9,z*.9,4,7)*.16,pool(w.mat(0xffffff,{vertexColors:true,roughness:.95,grain:'soil',grainScale:5}),[.02,0,.7],[1.95,9,2.5]),[0,0,.6]),(x,_y,z)=>mixRGB(rgb(0x55503f),rgb(0x7b7450),clamp(.45+fbm(x*1.7,z*1.7,4,3))));bank.receiveShadow=true
 const stone=new THREE.IcosahedronGeometry(1,w.mobile?2:3);{const p=stone.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.86+.34*fbm(x*1.3+4,y*1.3+z*1.7,3,3);p.setXYZ(i,x*k,y*k*.62,z*k)}stone.computeVertexNormals()}
 const spots:readonly V3[]=[[-1.45,.05,1.5],[-1.02,.03,1.95],[1.28,.08,.9],[.98,.02,1.95],[.62,.02,2.2],[-1.3,.08,-.5],[1.42,.05,-.9],[-.55,.0,2.3],[.2,0,-1.4],[-.9,-.02,-1.5]],big=[.32,.2,.34,.22,.13,.34,.32,.12,.2,.26]
 w.scatter(spots.length,stone,w.mat(0x8a8590,{roughness:.9,grain:'stone',grainScale:1.4}),(o,i)=>{o.position.set(...spots[i]!);o.scale.setScalar(big[i]!);o.rotation.set(w.rand()*.4,w.rand()*TAU,w.rand()*.4);const k=.75+w.rand()*.4;return new THREE.Color(k,k*.97,k)})
 const blade=new THREE.PlaneGeometry(.035,1,1,5);{const p=blade.getAttribute('position');for(let i=0;i<p.count;i++){const y=p.getY(i)+.5;p.setXYZ(i,p.getX(i)*(1-y*.9),y,y*y*.34)}blade.computeVertexNormals()}
 const sedge=w.group(),tuft=(n:number,x:number,z:number,h:number)=>{const g=w.group(sedge,x,.05,z);w.scatter(n,blade,w.mat(0xffffff,{roughness:.8,side:THREE.DoubleSide}),(o)=>{const q=w.rand()*TAU,r=w.rand()*.26;o.position.set(Math.cos(q)*r,0,Math.sin(q)*r*.6);o.rotation.set(-.1+w.rand()*.25,q,0,'YXZ');o.scale.set(1,h*(.5+w.rand()*.7),1);return new THREE.Color().setHSL(.12+w.rand()*.07,.42,.25+w.rand()*.17)},g);return g}
 const tufts=[tuft(70,-1.28,1.95,.95),tuft(56,1.08,1.6,.72),tuft(40,-.95,-.9,.6),tuft(40,1.15,-1.2,.66)]
 // Wooden field tripod
 const top:V3=[0,2.06,0],feet:readonly V3[]=[[-.98,.05,.66],[.98,.05,.66],[.02,.0,-1.1]]
 for(const f of feet){const l=(k:number,o=0):V3=>[mix(top[0],f[0],k)+o,mix(top[1],f[1],k),mix(top[2],f[2],k)];for(const s of [-.062,.062])rod(w,l(.03,s),l(.56,s*.8),.034,ash);rod(w,l(.36),l(.98),.036,ash);rod(w,l(.52),l(.585),.082,brass);rod(w,l(.35),l(.375),.075,brass);rod(w,l(.95),l(1.01),.012,satin,undefined,.034);w.contact(f[0],f[2],.24,.16,.6,.16)}
 w.cyl(.17,.2,.2,satin,[0,2.10,0]);w.cyl(.1,.1,.26,brass,[0,2.27,0]);w.ball(.135,satin,[0,2.36,0]);rod(w,[.05,2.32,-.1],[.52,2.02,-.55],.022,satin);rod(w,[.40,2.10,-.44],[.66,1.93,-.68],.045,black)
 // The SLR
 const cam=w.group(w.scene,0,2.55,0);cam.rotation.y=-.34;cam.scale.setScalar(1.09)
 w.box(.5,.07,.42,black,[0,-.035,0],cam,.02);w.box(1.96,.16,.56,chrome,[0,.09,0],cam,.06);w.box(1.92,.70,.52,hide,[0,.46,0],cam,.09);w.box(1.98,.22,.58,chrome,[0,.87,0],cam,.075)
 const prism=new THREE.Shape();prism.moveTo(-.44,0);prism.lineTo(.44,0);prism.lineTo(.36,.2);prism.lineTo(.18,.36);prism.lineTo(-.18,.36);prism.lineTo(-.36,.2);prism.closePath();w.extrude(prism,.44,chrome,[0,.93,-.2],cam,.045);w.box(.30,.035,.26,black,[0,1.35,-.02],cam,.01);for(const s of [-.12,.12])w.box(.045,.05,.26,satin,[s,1.375,-.02],cam,.012)
 w.box(.52,.105,.03,black,[0,1.10,.30],cam,.012);w.scatter(5,new THREE.BoxGeometry(.045,.05,.012),w.mat(0xe9e4da,{roughness:.4,glow:.25}),(o,i)=>{o.position.set(-.16+i*.08,1.10,.318);o.scale.x=[.7,1,.45,1,.7][i]!},cam)
 const dial=(x:number,z:number,r:number,h:number)=>{const g=w.group(cam,x,.985,z);w.cyl(r,r,h,satin,[0,h/2,0],g);w.cyl(r*.82,r*.86,.02,chrome,[0,h+.008,0],g);w.scatter(w.mobile?20:34,new THREE.BoxGeometry(.014,h*.8,.02),chrome,(o,i)=>{const q=i/(w.mobile?20:34)*TAU;o.position.set(Math.cos(q)*r,h/2,Math.sin(q)*r);o.rotation.y=-q},g);return g}
 const speed=dial(.60,-.02,.175,.13),rewind=dial(-.72,0,.15,.10);dial(-.72,0,.09,.17);const button=w.cyl(.05,.05,.1,chrome,[.86,1.02,.08],cam,20);w.cyl(.085,.085,.03,satin,[.86,.985,.08],cam,24);rod(w,[.60,1.13,-.02],[.95,1.12,-.24],.026,chrome,cam)
 w.scatter(30,new THREE.SphereGeometry(.006,6,4),black,(o,i)=>{const q=i/30*TAU;o.position.set(.60+Math.cos(q)*.115,1.142,-.02+Math.sin(q)*.115)},cam)
 // Lens, optical axis +Z
 const lens=w.group(cam,-.05,.50,.27);lens.rotation.x=Math.PI/2
 w.lathe([[.40,0],[.61,.0],[.63,.02],[.63,.07],[.58,.09],[.56,.12]],chrome,[0,0,0],lens,false)
 w.lathe([[.54,.10],[.565,.12],[.565,.27],[.55,.285],[.55,.30]],black,[0,0,0],lens,false);const focus=w.group(lens);w.lathe([[.55,.30],[.60,.31],[.60,.52],[.55,.53]],black,[0,0,0],focus,false);w.scatter(w.mobile?40:64,new THREE.BoxGeometry(.03,.19,.03),black,(o,i)=>{const q=i/(w.mobile?40:64)*TAU;o.position.set(Math.cos(q)*.605,.415,Math.sin(q)*.605);o.rotation.y=-q},focus)
 w.scatter(28,new THREE.BoxGeometry(.010,.075,.010),w.mat(0xffffff,{roughness:.5,glow:.22}),(o,i)=>{const q=i/28*TAU;o.position.set(Math.cos(q)*.566,.205,Math.sin(q)*.566);o.rotation.y=-q;o.scale.y=i%4?.5:1;return i%4?0xf2eee4:0xf08a3c},lens)
 w.lathe([[.55,.53],[.585,.55],[.585,.70],[.56,.72],[.515,.72],[.505,.70],[.47,.60],[.43,.56]],black,[0,0,0],lens,false);w.torus(.535,.012,chrome,[0,.72,0],lens).rotation.x=Math.PI/2
 const coat=w.paint(192,192,(u,v)=>{const x=u*2-1,y=v*2-1,r=Math.hypot(x,y),arc=(cx:number,cy:number,R:number,k:number)=>Math.exp(-(((Math.hypot(x-cx,y-cy)-R)/k)**2));let c=mixRGB(rgb(0x050408),rgb(0x241632),smooth(1,.25,r));c=mixRGB(c,rgb(0x8c3fae),arc(.05,-.08,.62,.07)*smooth(-.1,.8,-y-x*.4)*.75);c=mixRGB(c,rgb(0x2fb7a4),arc(-.02,.06,.44,.05)*smooth(-.2,.7,y+x*.4)*.8);c=mixRGB(c,rgb(0xffa25c),arc(.1,.1,.80,.035)*smooth(.1,.9,y-x*.5)*.8);return mixRGB(c,rgb(0x000000),smooth(.93,1,r))})
 w.add(new THREE.CircleGeometry(.475,w.seg(48)),w.mat(0x08060c,{roughness:.1}),[0,.46,0],lens,[-Math.PI/2,0,0]).castShadow=false;const sheen=w.add(new THREE.CircleGeometry(.45,w.seg(48)),new THREE.MeshBasicMaterial({map:coat,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,color:new THREE.Color(.85,.85,.85)}),[0,.565,0],lens,[-Math.PI/2,0,0]);sheen.castShadow=sheen.receiveShadow=false;sheen.renderOrder=3
 const leaf=new THREE.Shape();leaf.moveTo(0,-.30);leaf.lineTo(0,.30);leaf.quadraticCurveTo(.95,.22,1,0);leaf.quadraticCurveTo(.95,-.22,0,-.30);const blades=w.scatter(7,new THREE.ShapeGeometry(leaf,8),w.mat(0xffffff,{metalness:.8,roughness:.38,side:THREE.DoubleSide}),(_o,i)=>{const k=.10+.035*(i%3);return new THREE.Color(k,k*.96,k*1.12)},lens);blades.castShadow=false
 const element=new THREE.SphereGeometry(.72,w.seg(40),w.seg(12),0,TAU,0,.73);element.translate(0,-.72+.17,0);const front=w.add(element,w.glass(0x9a8ad6,.10,{side:THREE.FrontSide,envMapIntensity:1.8,iridescence:1,iridescenceIOR:1.5}),[0,.50,0],lens);front.castShadow=false;front.renderOrder=4
 // Catch-light: the sunrise reflected as a soft window in the front element
 const catchMap=w.paint(64,64,(u,v)=>{const q=smooth(.5,.30,Math.abs(u-.5))*smooth(.5,.30,Math.abs(v-.5))*(Math.abs(u-.5)<.02?.25:1);return[q,q*.8,q*.62]});const spark=w.add(new THREE.PlaneGeometry(.20,.26),new THREE.MeshBasicMaterial({map:catchMap,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,color:new THREE.Color(1.5,1.4,1.3)}),[-.19,.66,-.17],lens,[-Math.PI/2,0,.35]);spark.castShadow=spark.receiveShadow=false;spark.renderOrder=5
 const timer=w.mat(0xff5a36,{glow:.5});w.ball(.038,timer.clone(),[.72,.70,.265],cam,14);const led=cam.children[cam.children.length-1] as THREE.Mesh;rod(w,[.72,.52,.28],[.72,.30,.32],.022,chrome,cam);w.cyl(.05,.05,.05,satin,[.72,.52,.28],cam,20).rotation.x=Math.PI/2
 for(const s of [-1,1])w.torus(.05,.014,chrome,[s*1.0,.80,0],cam).rotation.y=Math.PI/2
 const strap=w.group(cam,-1.0,.78,0);ribbon(w,[[0,0,0],[-.03,-.25,.10],[-.02,-.85,.24],[.03,-1.25,.12],[.10,-1.32,-.10],[.16,-1.0,-.34],[.3,-.6,-.42]],.13,[.96,0,.28],cognac,strap);const strap2=w.group(cam,1.0,.78,0);ribbon(w,[[0,0,0],[.02,-.25,.08],[.0,-.72,.10],[-.10,-1.0,-.12],[-.22,-.9,-.36],[-.35,-.6,-.4]],.13,[.96,0,.28],cognac,strap2)
 // Dawn traffic
 const wing=new THREE.Shape();wing.moveTo(0,.03);wing.quadraticCurveTo(.2,.12,.5,0);wing.quadraticCurveTo(.2,.02,0,-.05);const wingGeo=new THREE.ShapeGeometry(wing,5),dark=new THREE.MeshBasicMaterial({color:0x2b2742,side:THREE.DoubleSide,fog:false}),flock:{g:THREE.Group;l:THREE.Mesh;r:THREE.Mesh}[]=[];for(let i=0;i<5;i++){const g=w.group(w.scene),l=w.add(wingGeo,dark,[0,0,0],g),r=w.add(wingGeo,dark,[0,0,0],g);r.scale.x=-1;l.castShadow=r.castShadow=false;flock.push({g,l,r})}
 const mist=[w.steam([-3.2,-.3,-9],9,2.6,0xffd9c8,.34,.07),w.steam([3.4,-.3,-11],10,3,0xf6cfd2,.36,.06),w.steam([0,-.2,-7],7,1.7,0xffdcc6,.3,.09)];void mist
 w.motes(46,{box:[4.5,4,3],center:[0,2.2,.6],size:.03,color:0xffd2a0,power:1.3,flow:[.05,.03,0]});w.lamp(0xffb387,9,[-1.9,3.6,-1.6],7);w.lamp(0x8fb0ff,7,[2.2,3.4,2.2],7)
 const o=new THREE.Object3D()
 return(t:number)=>{
  const open=.5+.5*Math.sin(t*.55),fire=smooth(0,.08,t%6-2.2)*(1-smooth(.1,.34,t%6-2.2));const d=mix(.11,.26,smooth(0,1,open));for(let i=0;i<7;i++){const q=i/7*TAU+open*.5;o.position.set(Math.cos(q)*d,.50+i*.004,-Math.sin(q)*d);o.rotation.set(-Math.PI/2,0,q);o.scale.set(.5-d,1,1);o.updateMatrix();blades.setMatrixAt(i,o.matrix)}blades.instanceMatrix.needsUpdate=true
  button.position.y=1.02-.03*fire;focus.rotation.y=.35*Math.sin(t*.38);speed.rotation.y=.2*Math.sin(t*.21);rewind.rotation.y=.1*Math.sin(t*.3);(led.material as THREE.MeshPhysicalMaterial).emissiveIntensity=.6+2.2*(.5+.5*Math.sin(t*2.4));spark.position.x=-.19+.02*Math.sin(t*.31)
  strap.rotation.set(.05*Math.sin(t*1.1),0,.06*Math.sin(t*.9));strap2.rotation.z=.04*Math.sin(t*.9+1);tufts.forEach((g,i)=>{g.rotation.z=.07*Math.sin(t*1.2+i*1.7)+.03*Math.sin(t*2.7+i);g.rotation.x=.03*Math.sin(t*.8+i)})
  ripple.offset.set(t*.006,t*.011);glint.position.x=.06*Math.sin(t*.8);(glint.material as THREE.MeshBasicMaterial).opacity=.5+.12*Math.sin(t*1.3)
  flock.forEach(({g,l,r},i)=>{const s=((t*.035+i*.022)%1),x=mix(-6,6,s);g.position.set(x-i%2*.5,8.0+i*.34+.25*Math.sin(t*.5+i),-17-i*.4);g.scale.setScalar(.72);const f=.45*Math.sin(t*5.2+i*1.3)*(.55+.45*Math.sin(t*.7+i));l.rotation.y=f;r.rotation.y=-f;l.rotation.x=r.rotation.x=.35})
 }
}
/** Black-and-white frames for the darkroom, k picks the negative. */
function negative(k:number){return(u:number,v:number):RGB=>{
 let c=.86-.3*v;const x=u-.5
 if(k===0){const h=.34+.3*Math.exp(-((x+.12)**2)*26)+.22*Math.exp(-((x-.24)**2)*40)+fbm(u*9,1,4,2)*.05;c=v<h?.18+.62*smooth(h-.16,h,v+fbm(u*14,v*14,3)*.12):.9-.35*v;if(v<.25)c=.55+.3*noise(u*3,v*40,2)}
 else if(k===1){const s=Math.hypot(x,(v-.62)*1.3);c=s<.17?.97:.42+.35*Math.exp(-s*3);if(v<.4)c=.2+.5*Math.exp(-Math.abs(x)*7)*(.5+.5*Math.sin(v*150+noise(u*20,v*9)*3));if(v<.44&&v>.38&&Math.abs(x-.2)<.12)c=.05}
 else if(k===2){const trunk=Math.abs(x+.02*Math.sin(v*9))<.025+.02*(1-v)&&v<.62,crown=Math.hypot(x*1.1,(v-.64)*1.5)+fbm(u*8,v*8,4,7)*.14;c=.92-.2*Math.abs(v-.3);if(crown<.3)c=.14+.3*clamp(noise(u*24,v*24,3));if(trunk)c=.08;if(v<.2)c=.35+.2*noise(u*18,v*30,8)}
 else if(k===3){const tower=Math.abs(x)<.075-.03*(v-.2)&&v>.18&&v<.76;c=.3+.4*v+.18*fbm(u*4,v*9,4,6);if(tower)c=Math.floor((v-.18)*8)%2?.93:.12;if(Math.abs(x)<.08&&v>.76&&v<.83)c=.95;if(v<.2+.04*Math.sin(u*9))c=.1+.15*noise(u*20,v*20)}
 else{const p=Math.pow(1-Math.abs(x)*2,.5);c=.85-.5*v;if(Math.abs(x)<(.42-v)*.8)c=.55;const col=Math.abs(x)>.05+.42*(1-Math.abs(v-.42)*1.1);if(col)c=.12+.5*Math.pow(Math.abs(Math.sin(1/(Math.abs(x)+.04)*2.2)),2)*p}
 const edge=Math.min(u,1-u,v*.75,(1-v)*.75);if(edge<.055)c=.97;c=clamp(c);return[c,c,c*.985]}}
/** Wide: the darkroom, an image rising out of white paper under red safelight. */
function room(w:World){
 const wood=w.mat(0x5a3f38,{roughness:.6,grain:'wood',grainScale:3}),wall=w.mat(0x5e4844,{roughness:.95,grain:'plaster',grainScale:4}),black=w.mat(0x1d1a1c,{roughness:.36,clearcoat:.5}),steel=w.mat(0xc9c4c2,{metalness:1,roughness:.26}),enamel=w.mat(0xf3ebe4,{roughness:.22,clearcoat:.8}),amber=w.mat(0x59260f,{roughness:.12,clearcoat:1})
 w.box(22,7,.3,pool(wall,[.16,1.0,-2.5],[4.6,1.5,9],.5),[0,2,-2.6]);w.box(22,.24,3.2,pool(wood,[.2,0,.1],[6.1,9,1.45]),[0,-.12,.2],undefined,.05)
 w.box(5.0,.08,.42,wood,[2.6,1.42,-2.2]);const bottle=new THREE.LatheGeometry([[.001,0],[.16,0],[.17,.03],[.17,.36],[.14,.44],[.055,.5],[.055,.58],[.07,.58],[.07,.66],[.001,.66]].map(([r,y])=>new THREE.Vector2(r,y)),w.seg(20))
 w.scatter(11,bottle,w.mat(0xffffff,{roughness:.16,clearcoat:1}),(o,i)=>{o.position.set(.35+i*.45,1.46,-2.2+(i%2)*.06);const k=.8+w.rand()*.3;o.scale.set(k,k*(.85+w.rand()*.3),k);return[0x5b240e,0x2a2326,0x7a3a18,0xd9cfc4][i*3%4]!});w.scatter(11,new THREE.CylinderGeometry(.174,.174,.17,w.seg(20),1,true),w.mat(0xf2e8dc,{roughness:.9}),(o,i)=>{o.position.set(.35+i*.45,1.64,-2.2+(i%2)*.06);o.scale.setScalar(.95)})
 // Enlarger on its column, focused on the easel
 const e=w.group(w.scene,-3.5,0,-.35);w.box(1.75,.12,1.35,enamel,[0,.06,.1],e,.04);w.box(.14,2.44,.16,steel,[-.62,1.22,-.38],e,.02);w.scatter(19,new THREE.BoxGeometry(.05,.012,.01),black,(o,i)=>{o.position.set(-.62,.3+i*.11,-.295);o.scale.x=i%5?.6:1},e);const head=w.group(e,0,1.42,0);w.box(.52,.20,.26,black,[-.44,.02,-.3],head,.05);w.box(.75,.12,.62,black,[0,-.02,0],head,.04);w.lathe([[.32,.05],[.34,.10],[.36,.42],[.25,.62],[.12,.70],[.001,.72]],w.mat(0xb9372a,{roughness:.24,clearcoat:.9}),[0,0,0],head);w.lathe([[.26,-.36],[.29,-.30],[.24,-.27],[.30,-.22],[.25,-.18],[.31,-.13],[.27,-.08]],black,[0,0,0],head,false);w.lathe([[.10,-.52],[.12,-.51],[.13,-.40],[.17,-.36],[.17,-.33]],steel,[0,0,0],head,false);w.cyl(.09,.09,.06,black,[-.76,.02,-.3],head,18).rotation.z=Math.PI/2
 w.box(1.0,.03,.80,black,[.05,.14,.14],e,.01);const show=w.paint(144,108,negative(0)),projected=w.add(new THREE.PlaneGeometry(.88,.68),w.mat(0xffffff,{map:show,emissiveMap:show,emissive:0xfff0dc,glow:1.1,roughness:.9}),[.05,.158,.14],e,[-Math.PI/2,0,0]);projected.castShadow=false;const ray=w.beam(0xfff0dc,.95,.10,.55,.95,[-3.47,.63,-.24]);ray.renderOrder=4;w.lamp(0xffe2c4,3.2,[-3.4,.75,.35],2.6)
 // Trays; the first print develops while you watch
 const liquid=w.mat(0x7a2a1c,{roughness:.04,clearcoat:1,transparent:true,opacity:.35,depthWrite:false}),tones=[0xe9e2dc,0xc23a2c,0xe9e2dc],prints:THREE.Mesh[]=[],trays:THREE.Group[]=[]
 for(let i=0;i<3;i++){const g=w.group(w.scene,-1.42+i*1.42,.02,.3);trays.push(g);const m=i===1?w.mat(tones[1]!,{roughness:.25,clearcoat:.8}):enamel,s=new THREE.Shape(),W=.62,H=.46;s.moveTo(-W,-H);s.lineTo(W,-H);s.lineTo(W,H);s.lineTo(-W,H);s.closePath();w.box(1.18,.04,.86,m,[0,.03,0],g,.015);for(const q of [-1,1]){const a=w.box(1.28,.18,.05,m,[0,.11,q*.45],g,.022);a.rotation.x=q*.25;const b=w.box(.05,.18,.92,m,[q*.61,.11,0],g,.022);b.rotation.z=-q*.25}
  const blank=w.add(new THREE.PlaneGeometry(.92,.66),w.mat(0xf8efe6,{roughness:.6,side:THREE.DoubleSide}),[0,.075,0],g,[-Math.PI/2,0,.05-.07*i]);blank.castShadow=false;const img=w.add(new THREE.PlaneGeometry(.92,.66),new THREE.MeshStandardMaterial({map:w.paint(144,108,negative([3,1,4][i]!)),transparent:true,opacity:1,roughness:.4}),[0,.079,0],g,[-Math.PI/2,0,.05-.07*i]);img.castShadow=false;prints.push(img);const l=w.add(new THREE.PlaneGeometry(1.18,.86),liquid,[0,.125,0],g,[-Math.PI/2,0,0]);l.castShadow=false;l.renderOrder=3;w.contact(-1.42+i*1.42,.3,.95,.7,.5,.004)}
 const tongs=w.group(w.scene,-.86,.17,.67);for(const s of [-1,1])rod(w,[0,0,s*.015],[.52,.10,s*.06],.016,w.mat(0xd9a86a,{roughness:.4,grain:'wood'}),tongs)
 // Drying line
 const y=1.98,slot=(i:number)=>i<3?-2.5+i*.86:1.05+(i-3)*.86,line:V3[]=[-6,-3,0,3,6].map(x=>[x,y+x*x*.006,-.95] as V3);w.tube(line,.011,w.mat(0xe8d8c8));const hung:THREE.Group[]=[];for(let i=0;i<8;i++){const x=slot(i),g=w.group(w.scene,x,y+x*x*.006,-.95);hung.push(g);const bent=new THREE.PlaneGeometry(.62,.78,w.seg(8),4),p=bent.getAttribute('position');for(let k=0;k<p.count;k++)p.setZ(k,.09*(p.getX(k)/.31)**2*(.5-p.getY(k)));bent.computeVertexNormals();w.add(bent,w.mat(0xffffff,{map:w.paint(96,120,negative([2,4,1,0,3,2,0,1][i]!)),roughness:.35,side:THREE.DoubleSide}),[0,-.45,0],g)}
 w.scatter(16,new THREE.BoxGeometry(.045,.17,.05),w.mat(0xd9a86a,{roughness:.6,grain:'wood'}),(o,i)=>{const x=slot(Math.floor(i/2))+(i%2?.2:-.2);o.position.set(x,y+x*x*.006-.03,-.95)})
 // Darkroom timer, safelight, faucet
 const c=w.group(w.scene,3.28,.55,-.25);w.box(.98,1.04,.34,black,[0,0,0],c,.12);const face=w.paint(160,160,(u,v)=>{const x=u*2-1,z=v*2-1,r=Math.hypot(x,z),a=(Math.atan2(x,z)/TAU+1)%1,maj=Math.abs(((a*12+.5)%1)-.5)/12*TAU*r,min=Math.abs(((a*60+.5)%1)-.5)/60*TAU*r;let k=0;if(r>.70&&r<.92&&maj<.032)k=1;if(r>.84&&r<.92&&min<.012)k=Math.max(k,.7);if(Math.abs(r-.62)<.01)k=.35;return mixRGB(rgb(0x0b1512),rgb(0x9dffd2),k)});w.add(new THREE.CircleGeometry(.41,w.seg(48)),w.mat(0xffffff,{map:face,emissiveMap:face,emissive:0xffffff,glow:1.25,roughness:.3}),[0,.02,.176],c).castShadow=false;w.torus(.43,.03,steel,[0,.02,.175],c);const hand=w.group(c,0,.02,.19);w.box(.028,.36,.01,w.mat(0xb4ffe0,{glow:2.2}),[0,.14,0],hand,.004);w.ball(.035,steel,[0,0,0],hand,16);for(const x of [-.3,.3])w.cyl(.07,.07,.05,steel,[x,.545,0],c,20)
 const safe=w.group(w.scene,.16,1.62,-1.25);w.lathe([[.62,0],[.60,.04],[.34,.30],[.12,.40],[.10,.6],[.001,.6]],black,[0,0,0],safe);const lampGlass=w.ball(.44,w.mat(0xff3018,{glow:2.6}).clone(),[0,.02,0],safe,28);lampGlass.scale.y=.42;const red=w.lamp(0xff3a20,17,[.16,1.35,-.5],9);w.beam(0xff3a20,.4,.45,1.9,1.7,[.16,.85,-1.25]).renderOrder=2
 w.lamp(0xff5a34,12,[4.6,1.9,1.1],5);w.lamp(0xff4a2c,8,[-5.2,2.0,.4],5)
 const sink=w.group(w.scene,4.72,.03,-.3);w.lathe([[.001,.03],[.40,.03],[.52,.12],[.56,.36],[.60,.38],[.60,.34],[.60,.12],[.46,0],[.001,0]],enamel,[0,0,0],sink,false);w.tube([[-.0,0,-.7],[0,1.0,-.7],[.0,1.22,-.52],[0,1.2,-.22],[0,1.02,-.16]],.045,steel,sink);const drop=w.ball(.026,w.glass(0xffd8c8,.8),[0,.9,-.16],sink,12);drop.castShadow=false
 const roll=w.mat(0xffffff,{roughness:.3});w.scatter(6,new THREE.CylinderGeometry(.10,.10,.26,w.seg(20)),roll,(o,i)=>{o.position.set(2.24+i%3*.24,.13,.0-Math.floor(i/3)*.25);return[0xe0a030,0x2f2a2c,0xb9372a][i%3]!});w.scatter(6,new THREE.CylinderGeometry(.045,.045,.05,14),black,(o,i)=>{o.position.set(2.24+i%3*.24,.285,-Math.floor(i/3)*.25)})
 w.motes(80,{box:[12,2.4,2.4],center:[0,1.2,.2],size:.022,color:0xff7a5a,flow:[.03,.02,0]});w.steam([4.72,.35,-.3],.7,.9,0xff9a86,.22)
 return(t:number)=>{
  const k=t%14,dev=smooth(1,8,k)*(1-smooth(13,14,k));(prints[0]!.material as THREE.MeshStandardMaterial).opacity=dev;trays.forEach((g,i)=>{g.rotation.z=.018*Math.sin(t*(1.2+i*.13)+i*2)});tongs.position.x=-.86+.03*Math.sin(t*1.2);tongs.rotation.z=.05*Math.sin(t*1.2)
  hung.forEach((g,i)=>{g.rotation.x=.07*Math.sin(t*.9+i*1.3);g.rotation.y=.10*Math.sin(t*.55+i*2.1)});hand.rotation.z=-t*TAU/30;head.position.y=1.40+.03*Math.sin(t*.5);const q=(t%2.2)/2.2;drop.position.y=1.0-.92*smooth(.35,1,q)**2;drop.scale.setScalar(.4+.6*smooth(0,.35,q));red.intensity=17+1.2*Math.sin(t*1.1);(lampGlass.material as THREE.MeshPhysicalMaterial).emissiveIntensity=2.6+.15*Math.sin(t*1.1)}
}
export default {
 kind:'theme',id:'photography',title:'Photography',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,lake,field):createWorld(ctx,darkroom,room)
} satisfies ThemeAsset
