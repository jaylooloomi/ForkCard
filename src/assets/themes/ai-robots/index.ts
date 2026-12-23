import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, hash, smooth, mixRGB, rgb, TAU } from '../../kit/noise.ts'

const look:Look={
 sky:{top:0x3b93a8,horizon:0xffc79a,ground:0x2c4a4c,power:1.0},fog:{color:0xd9a898,near:12,far:58},
 sun:{dir:[-1.7,1.9,2.1],color:0xffe3c0,power:3.5,area:4.4},ambient:.72,
 camera:{pos:[0,2.35,11.4],target:[0,2.22,0],fov:28.6,drift:.4},
 exposure:1.0,bloom:.5,bloomThreshold:1.35,tilt:.22,focusY:.46,shadowTint:0x6f8a92,lightTint:0x8f8676,
 print:{keep:[9,11],air:0,patch:[.6,.5,.9,.9]}
}
/** Animated groups are joints; everything rigid between two joints is welded into one draw per material. */
const joint=(w:World,parent:THREE.Object3D,x=0,y=0,z=0)=>{const g=w.group(parent,x,y,z);g.userData.joint=true;return g}
const live=<T extends THREE.Object3D>(o:T)=>{o.userData.live=true;return o}
/** Light that brightens what is printed but lays no ink of its own. */
const inkless=<T extends THREE.Mesh>(m:T)=>{const k=m.material as THREE.Material;k.blending=THREE.CustomBlending;k.blendSrc=THREE.SrcAlphaFactor;k.blendDst=THREE.OneFactor;k.blendSrcAlpha=THREE.ZeroFactor;k.blendDstAlpha=THREE.OneFactor;return m}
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
/** Bake a posed limb into its parent joint. */
const freeze=(...list:THREE.Object3D[])=>{for(const o of list)o.userData.joint=false}
function weld(root:THREE.Object3D){
 root.updateMatrixWorld(true);const sets=new Map<string,{home:THREE.Object3D;mat:THREE.Material;cast:boolean;list:THREE.Mesh[]}>()
 const walk=(o:THREE.Object3D,home:THREE.Object3D)=>{if(o.userData.joint)home=o;if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!o.userData.live&&o.material instanceof THREE.MeshPhysicalMaterial&&!o.material.transparent){const k=home.uuid+o.material.uuid+o.castShadow,s=sets.get(k)??{home,mat:o.material,cast:o.castShadow,list:[]};s.list.push(o);sets.set(k,s)}for(const c of o.children)walk(c,home)}
 walk(root,root)
 for(const {home,mat,cast,list} of sets.values()){if(list.length<2)continue;const inv=home.matrixWorld.clone().invert(),g=mergeGeometries(list.map(m=>(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld))));for(const m of list)m.removeFromParent();const m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;home.add(m)}
}
/** Superellipsoid: the soft "squircle" volume every porcelain shell is cut from. */
function shell(w:World,a:number,b:number,c:number,n:number,mat:THREE.Material,pos:V3,parent:THREE.Object3D,seg=40){
 const g=new THREE.SphereGeometry(1,w.seg(seg),w.seg(Math.round(seg*.62))),p=g.getAttribute('position'),q=g.getAttribute('normal'),v=new THREE.Vector3()
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=(Math.abs(x)**n+Math.abs(y)**n+Math.abs(z)**n)**(-1/n),f=(t:number,s:number)=>Math.sign(t)*Math.abs(t*k)**(n-1)/s;p.setXYZ(i,x*k*a,y*k*b,z*k*c);v.set(f(x,a),f(y,b),f(z,c)).normalize();q.setXYZ(i,v.x,v.y,v.z)}
 return w.add(g,mat,pos,parent)
}
function palette(w:World){return{
 porcelain:w.mat(0xf4e8d6,{roughness:.26,clearcoat:.85,clearcoatRoughness:.1}),shade:w.mat(0xd9c6ad,{roughness:.4,clearcoat:.4}),
 copper:w.mat(0xd98a5c,{metalness:1,roughness:.24}),dark:w.mat(0x2b2d31,{roughness:.55,clearcoat:.2}),visor:w.mat(0x0b1218,{roughness:.07,clearcoat:1,clearcoatRoughness:.03}),
 glow:w.mat(0xffc987,{glow:3.6}),cyan:w.mat(0x7fe6df,{glow:2.2}),teal:w.mat(0x2f6a6c,{roughness:.5,clearcoat:.3}),
 stone:w.mat(0xd8c6b0,{roughness:.8,grain:'stone',grainScale:3,grainDepth:.5}),leaf:w.mat(0x5f9160,{roughness:.5,side:THREE.DoubleSide,clearcoat:.25}),soil:w.mat(0x3b2a20,{roughness:1,grain:'soil',grainScale:2}),wood:w.mat(0xb98055,{roughness:.5,grain:'wood',grainScale:1.5,clearcoat:.2})}}
type P=ReturnType<typeof palette>
const Z:V3=[Math.PI/2,0,0],X:V3=[0,0,Math.PI/2]
type Robot={root:THREE.Group;body:THREE.Group;head:THREE.Group;eyes:THREE.Object3D[];arms:{up:THREE.Group;fore:THREE.Group;hand:THREE.Group}[]}
/** Porcelain companion, 3.4 units tall, feet at y=0, facing +Z. */
function robot(w:World,p:P,parent:THREE.Object3D,pos:V3,scale=1,hue=p.copper,q=1):Robot{
 const root=joint(w,parent,...pos);root.scale.setScalar(scale);const s=(n:number)=>Math.max(8,Math.round(n*q)),disc=(r:number,h:number,m:THREE.Material,at:V3,g:THREE.Object3D,rot:V3=Z,n=36,r2=r)=>w.add(new THREE.CylinderGeometry(r,r2,h,w.seg(s(n))),m,at,g,rot),ring=(r:number,t:number,m:THREE.Material,at:V3,g:THREE.Object3D,rot:V3=[0,0,0])=>w.add(new THREE.TorusGeometry(r,t,w.seg(s(10)),w.seg(s(40))),m,at,g,rot)
 // Boots, shins and hips
 for(const d of [-1,1]){const l=w.group(root,d*.27,0,0);l.rotation.y=d*.16
  shell(w,.235,.19,.33,3,p.porcelain,[0,.20,.07],l,s(28));shell(w,.24,.055,.335,4,p.dark,[0,.055,.07],l,s(22));shell(w,.17,.10,.12,2.6,hue,[0,.17,.30],l,s(18));ring(.155,.028,hue,[0,.385,0],l,Z)
  for(let i=0;i<4;i++)ring(.108-.004*i,.026,p.dark,[0,.44+i*.044,0],l,Z);shell(w,.165,.17,.165,2.4,p.porcelain,[0,.70,0],l,s(22));disc(.07,.03,hue,[d*.158,.70,0],l,X,20)}
 const body=joint(w,root,0,.84,0)
 // Torso egg with a copper waist, seams and a living core
 w.lathe([[.001,-.02],[.30,0],[.40,.08],[.43,.12],[.41,.15]],hue,[0,0,0],body);w.lathe([[.40,.13],[.485,.24],[.53,.42],[.515,.62],[.42,.84],[.27,.97],[.20,.99]],p.porcelain,[0,0,0],body);ring(.535,.010,p.dark,[0,.40,0],body,Z)
 const face=w.group(body,0,.55,.487);face.rotation.x=-.12;disc(.205,.05,hue,[0,0,-.005],face,Z,44,.215);disc(.165,.056,p.dark,[0,0,0],face,Z,40);ring(.182,.012,p.dark,[0,0,.021],face)
 const core=live(ring(.112,.020,p.glow,[0,0,.034],face));core.name='core';disc(.052,.06,p.glow,[0,0,.006],face,Z,24)
 for(let i=0;i<6;i++){const a=i/6*TAU+.3;w.add(new THREE.SphereGeometry(.014,8,6),p.dark,[Math.cos(a)*.190,Math.sin(a)*.190,.018],face)}
 for(const d of [-1,1])for(let i=0;i<3;i++)w.box(.11,.018,.03,p.dark,[d*.27,.20+i*.042,.40-i*.004],body,.008).rotation.y=d*.55
 // Pack
 shell(w,.34,.36,.17,4,hue,[0,.52,-.52],body,s(24));for(const d of [-1,1])w.add(new THREE.CapsuleGeometry(.07,.42,6,w.seg(14)),q<1?p.porcelain:p.shade,[d*.17,.55,-.69],body)
 for(let i=0;i<4;i++)ring(.165-.006*i,.032,p.dark,[0,1.0+i*.046,0],body,Z);ring(.235,.034,hue,[0,.985,0],body,Z)
 // Head: shell, recessed visor, ears, aerials
 const head=joint(w,body,0,1.70,0);shell(w,.72,.565,.60,3.3,p.porcelain,[0,0,0],head,s(56));shell(w,.555,.40,.12,3.6,hue,[0,-.02,.515],head,s(40));const vis=shell(w,.525,.372,.15,3.4,p.visor,[0,-.02,.525],head,s(44));vis.castShadow=false
 w.tube([[0,.567,-.42],[0,.585,-.2],[0,.585,.1],[0,.545,.36]],.020,hue,head);w.box(.16,.05,.26,hue,[0,.575,-.02],head,.02)
 for(const d of [-1,1]){const e=w.group(head,d*.71,-.02,-.02);disc(.225,.09,hue,[0,0,0],e,X,44);disc(.18,.07,p.porcelain,[d*.045,0,0],e,X,40);ring(.150,.014,hue,[d*.082,0,0],e,[0,Math.PI/2,0]);disc(.085,.02,p.dark,[d*.082,0,0],e,X,28);disc(.040,.02,p.glow,[d*.090,0,0],e,X,20)
  w.add(new THREE.CylinderGeometry(.014,.024,.40,10),p.dark,[d*.05,.38,-.03],e,[0,0,-d*.16]);w.ball(.050,p.glow,[d*.082,.59,-.03],e,18)}
 // Light-drawn face: smiling arcs riding on the visor curve
 const on=(x:number,y:number)=>.525+.15*Math.max(0,1-(Math.abs(x)/.525)**3.4-(Math.abs(y+.02)/.372)**3.4)**(1/3.4)+.004,eyes:THREE.Object3D[]=[]
 for(const d of [-1,1]){const g=joint(w,head,d*.225,.045,0),pts=[-1,-.6,0,.6,1].map(k=>[k*.098,.085*(1-k*k)-.03,on(d*.225+k*.098,.05)] as V3);w.tube(pts,.0235,p.glow,g);for(const k of [0,4])w.ball(.0235,p.glow,pts[k]!,g,10);eyes.push(g)}
 w.tube([-1,-.5,0,.5,1].map(k=>[k*.092,-.155-.038*(1-k*k),on(k*.09,-.16)] as V3),.013,p.glow,head);for(const d of [-1,1]){const c=disc(.045,.004,w.mat(0xff8f6a,{glow:.9}),[d*.375,-.115,on(d*.375,-.115)-.004],head,Z,20);c.rotation.y=d*.12}
 // Arms: shoulder, elbow and wrist are true joints
 const arms=[-1,1].map(d=>{const up=joint(w,body,d*.50,.80,0);w.ball(.145,hue,[0,0,0],up,s(24));shell(w,.115,.20,.115,2.5,p.porcelain,[0,-.21,0],up,s(20));const fore=joint(w,up,0,-.43,0);w.ball(.088,p.dark,[0,0,0],fore,s(16));disc(.045,.19,hue,[0,0,0],fore,X,18)
  w.lathe([[.075,-.05],[.105,-.10],[.145,-.27],[.150,-.36],[.125,-.39]],p.porcelain,[0,0,0],fore);ring(.135,.022,hue,[0,-.385,0],fore,Z);const hand=joint(w,fore,0,-.42,0);w.ball(.070,p.dark,[0,-.01,0],hand,s(14));shell(w,.105,.095,.060,2.8,p.porcelain,[0,-.10,0],hand,s(18))
  for(let i=0;i<3;i++){const k=i-1;w.add(new THREE.CapsuleGeometry(.030,.075,4,w.seg(12)),p.dark,[k*.068,-.215,.012],hand,[-.22,0,k*.16]);w.add(new THREE.CapsuleGeometry(.034,.025,4,w.seg(12)),p.porcelain,[k*.082,-.275,.03],hand,[-.35,0,k*.16])}
  w.add(new THREE.CapsuleGeometry(.032,.09,4,w.seg(12)),p.dark,[-d*.12,-.12,.03],hand,[-.3,0,-d*.85]);return{up,fore,hand}})
 if(q<1)for(const a of arms)freeze(a.hand)
 return{root,body,head,eyes,arms}
}
/** Blink twice in a while, breathe always, let the head follow the visitor. */
function idle(r:Robot,t:number,w:World,phase=0,gaze:V3=[0,0,0]){const b=(t+phase)%5.2,close=Math.max(1-Math.abs(b-.16)/.13,1-Math.abs(b-.52)/.12,0);for(const e of r.eyes)e.scale.y=1-.88*smooth(0,1,close);r.body.position.y=.84+.013*Math.sin(t*1.7+phase);r.head.rotation.set(gaze[0]-w.look.y*.12+.025*Math.sin(t*.9+phase),gaze[1]+w.look.x*.22+.06*Math.sin(t*.53+phase),gaze[2]+.03*Math.sin(t*.71+phase))}
function leafGeo(len:number,wide:number,bend:number){const g=new THREE.PlaneGeometry(1,1,2,6),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const u=p.getX(i)*2,v=p.getY(i)+.5,b=Math.sin(Math.PI*Math.min(1,v*.86+.10))**.8*(v>.99?.05:1);p.setXYZ(i,u*wide*b,v*len*(1-.25*bend*v),v*v*bend*len-Math.abs(u)*b*wide*-.35)}g.computeVertexNormals();return g}
function plant(w:World,p:P,pos:V3,n:number,size:number,spread=1,mat:THREE.Material=p.leaf){const m=w.scatter(n,leafGeo(size,size*.17,.55),mat,(o,i)=>{const k=i/n;o.position.set((w.rand()-.5)*.12*size,0,(w.rand()-.5)*.12*size);o.rotation.set(.12+spread*(1-k)*.95+w.rand()*.2,i*2.4+w.rand()*.4,0,'YXZ');o.scale.setScalar(.65+w.rand()*.5);const g=.7+w.rand()*.55;return new THREE.Color(g*.95,g,g*.82)});m.position.set(...pos);return m}
/** Cumulus painted as light: fbm lit from the sun side. */
function clouds(w:World,x:number,y:number,z:number,W:number,H:number,seed:number,power=.55){const t=w.paint(256,96,(u,v)=>{const e=smooth(0,.25,u)*smooth(1,.75,u),d=clamp((fbm(u*5+seed,v*3.2,5,seed)+.12+(.45-v)*.7)*2.1)*e*smooth(0,.22,v)*smooth(1,.6,v),l=clamp(.55+1.6*(fbm(u*5+seed-.08,v*3.2+.10,4,seed)-fbm(u*5+seed,v*3.2,4,seed))+v*.35);return mixRGB([0,0,0],mixRGB(rgb(0xd98a78),rgb(0xfff0d8),l),d)});const m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(power,power,power),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.position.set(x,y,z);m.renderOrder=-5;w.scene.add(m);return m}
/** Painted dawn: coral haze at the roofs climbing through rose and lilac to clear teal. */
function dawn(w:World,W:number,H:number,y:number,sun:number){const stops=[0xffc58d,0xffb18a,0xf2a79c,0xb9a6b4,0x6fa9b9,0x3a8fa6,0x24748f].map(rgb),t=w.paint(128,128,(u,v)=>{const x=v*6,i=Math.min(5,Math.floor(x)),k=x-i,g=Math.exp(-(((u-sun)*3.2)**2+((v-.30)*3)**2)*2.4);return mixRGB(mixRGB(stops[i]!,stops[i+1]!,k),rgb(0xffe6b8),g*.75)}),m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:t,fog:false}));m.position.set(0,y,-60);m.renderOrder=-9;w.scene.add(m)}
/** Rounded garden towers with lit windows, melting into morning haze. */
function skyline(w:World,n:number,width:number,z:number,base:number,tall:number,gap=0){
 const map=w.paint(64,128,(u,v)=>{const c=u*10,r=v*26,on=hash(Math.floor(c),Math.floor(r),4),win=(c%1>.22&&c%1<.78&&r%1>.25&&r%1<.8)?1:0;return mixRGB(rgb(0xc9b7a6),on>.72?rgb(0xffd79a):rgb(0x5f8289),win*.85)}),mat=w.mat(0xffffff,{map,roughness:.55}),dome=w.mat(0x3f7f80,{roughness:.35,metalness:.4}),spots:{x:number;z:number;r:number;h:number}[]=[]
 for(let i=0;i<n;i++){let x=((i+.5)/n-.5)*width+(w.rand()-.5)*width/n*.8;if(gap&&Math.abs(x)<gap)x+=Math.sign(x||1)*gap;spots.push({x,z:z-w.rand()*12,r:.75+w.rand()*.8,h:tall*(.35+w.rand()*.75)})}
 w.scatter(n,new THREE.CylinderGeometry(1,1,1,w.seg(28)),mat,(o,i)=>{const s=spots[i]!;o.position.set(s.x,base+s.h/2,s.z);o.scale.set(s.r,s.h,s.r);const k=.8+w.rand()*.3;return new THREE.Color(k,k*.97,k*.94)}).castShadow=false
 w.scatter(n,new THREE.SphereGeometry(1,w.seg(28),w.seg(14),0,TAU,0,Math.PI/2),dome,(o,i)=>{const s=spots[i]!;o.position.set(s.x,base+s.h,s.z);o.scale.set(s.r*1.06,s.r*(.5+w.rand()*.8),s.r*1.06)}).castShadow=false
}
function drone(w:World,p:P,s=1){const g=joint(w,w.scene);g.scale.setScalar(s);shell(w,.27,.21,.25,2.5,p.porcelain,[0,0,0],g,32);shell(w,.165,.125,.06,3,p.visor,[0,0,.215],g,24);w.ball(.052,p.cyan,[0,0,.262],g,18);w.torus(.215,.018,p.copper,[0,0,.12],g);for(const d of [-1,1]){w.box(.18,.03,.05,p.copper,[d*.31,.05,0],g,.012);w.torus(.13,.017,p.copper,[d*.48,.06,0],g).rotation.x=Math.PI/2}
 const fans=[-1,1].map(d=>{const f=joint(w,g,d*.48,.06,0);w.box(.23,.008,.03,p.dark,[0,0,0],f,.003);w.box(.03,.008,.23,p.dark,[0,0,0],f,.003);return f});w.add(new THREE.CylinderGeometry(.006,.008,.13,8),p.dark,[.08,.26,-.05],g);w.ball(.022,p.cyan,[.08,.33,-.05],g,10);return{g,fans}}
/** A seedling whose bud is a lamp: what the robots grow. */
function seedling(w:World,p:P,parent:THREE.Object3D,pos:V3,s=1){const fixed=w.group(parent,...pos);fixed.scale.setScalar(s);const g=joint(w,fixed);w.lathe([[.001,0],[.12,0],[.165,.17],[.18,.18],[.18,.215],[.155,.215],[.15,.185],[.001,.18]],p.copper,[0,0,0],fixed,false);w.add(new THREE.CylinderGeometry(.148,.148,.02,w.seg(20)),p.soil,[0,.19,0],fixed);w.tube([[0,.18,0],[.015,.30,0],[-.02,.42,.01],[.01,.54,.01]],.014,p.leaf,g)
 for(const [a,y,k] of [[.5,.30,1],[3.4,.36,.9],[1.9,.43,.7],[5.1,.46,.6]] as const){const m=w.add(leafGeo(.26*k,.065*k,.5),p.leaf,[0,y,0],g);m.rotation.set(.85,a,0,'YXZ')}
 const bud=live(w.add(new THREE.SphereGeometry(.062,w.seg(18),w.seg(12)),w.mat(0xffe0a2,{glow:3.4}),[.012,.60,.01],g));bud.scale.y=1.25;for(let i=0;i<5;i++){const m=w.add(leafGeo(.13,.034,.35),p.leaf,[.012,.535,.01],g);m.rotation.set(.42,i/5*TAU,0,'YXZ')}return{g,bud}}
/** Hero: the companion greets you from its sky-garden terrace at sunrise. */
function hero(w:World){
 const p=palette(w)
 // Terrace
 const tiles=w.paint(256,256,(u,v)=>{const x=(u-.5)*9,y=(v-.5)*9,r=Math.hypot(x,y),a=Math.atan2(y,x),k=Math.floor(r/.62),n=8+k*7,g=Math.min(Math.abs(r/.62%1-.5)*-1+.5,(Math.abs((a/TAU*n+k*.5+99)%1-.5)*-1+.5)*r*TAU/n/.62),tone=hash(k,Math.floor(a/TAU*n+k*.5+99),2);return mixRGB(rgb(0x8d7867),mixRGB(rgb(0xdcc9b2),rgb(0xc4a98e),tone),smooth(.015,.04,g))})
 fade(w.cyl(4.6,4.6,.3,w.mat(0xffffff,{map:tiles,roughness:.6,clearcoat:.25,clearcoatRoughness:.4}),[0,-.15,0],undefined,64),[0,0,.2],[2.05,99,2.3],1,.3);w.lathe([[1.10,0],[1.12,.05],[1.06,.10],[.001,.10]],p.stone,[0,0,.1],undefined,false);w.torus(1.09,.022,p.copper,[0,.085,.1]).rotation.x=Math.PI/2;const halo=live(w.torus(.93,.011,p.glow,[0,.102,.1]));halo.rotation.x=Math.PI/2;halo.castShadow=false
 // Balustrade and glasshouse ribs
 const rail=w.group();w.scatter(23,new THREE.LatheGeometry([[.05,0],[.09,.04],[.05,.12],[.085,.32],[.045,.56],[.08,.62]].map(([r,y])=>new THREE.Vector2(r,y)),w.seg(14)),p.stone,(o,i)=>{const a=Math.PI*(1.16+i/22*.68);o.position.set(Math.cos(a)*3.6,0,Math.sin(a)*3.1);o.scale.setScalar(1.15)},rail)
 for(const [y,r] of [[.78,.075],[.03,.08]] as const)w.tube(Array.from({length:13},(_,i)=>{const a=Math.PI*(1.13+i/12*.74);return[Math.cos(a)*3.6,y,Math.sin(a)*3.1] as V3}),r,p.stone,rail);fade(rail,[0,.4,-2.4],[2.1,9,99],1,.7)
 for(const [x,z] of [[0,-2.4],[0,-5.6]] as const){const r=2.05;w.tube([[x-r,0,z],[x-r,3.3,z],[x-r*.86,4.35,z],[x-r*.5,5.1,z],[x,5.4,z],[x+r*.5,5.1,z],[x+r*.86,4.35,z],[x+r,3.3,z],[x+r,0,z]],.052,p.copper)}
 for(const [x,y] of [[-1.76,4.35],[1.76,4.35],[0,5.4],[-1.02,5.1],[1.02,5.1]] as const)w.tube([[x,y,-2.4],[x,y,-5.6]],.026,p.copper)
 const far=w.group(),into=w.scene.children.length;dawn(w,44,40,3.5,.72);skyline(w,11,24,-19,-6,9.5,2.6);skyline(w,15,46,-32,-7,12.5);const c1=clouds(w,-3,5.2,-44,34,13,3,.75),c2=clouds(w,7,1.4,-42,38,10,8,.6);inkless(w.beam(0xffd0a0,.16,.5,2.4,8,[-2.3,3.6,-1.6],[0,0,-.55])).renderOrder=4
 const sunDisc=w.add(new THREE.CircleGeometry(1.5,40),new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,2.3,1.5),fog:false}),[3.1,4.4,-48]);sunDisc.castShadow=false;sunDisc.renderOrder=-6;far.add(...w.scene.children.slice(into));inkless(c1);inkless(c2);for(const o of far.children)fade(o,[0,2.7,-2.4],[1.98,2.75,1],.85,.45,4)
 // Planting
 const greens=[plant(w,p,[-1.46,.55,-1.0],20,.80),plant(w,p,[1.42,.55,-1.2],18,.68),plant(w,p,[-1.08,.02,1.75],16,.48,1.1),plant(w,p,[1.16,.02,1.75],12,.46,1.1)];for(const [x,z] of [[-1.46,-1.0],[1.42,-1.2]] as const){w.lathe([[.001,0],[.26,0],[.40,.42],[.44,.47],[.44,.56],[.38,.56],[.36,.50],[.001,.50]],p.teal,[x,0,z],undefined,false);w.torus(.42,.018,p.copper,[x,.45,z]).rotation.x=Math.PI/2;w.contact(x,z,.7)}
 const vine=[-1.28,-.9,1.02,1.34].map((x,i)=>{const n=9+i%2*4,m=w.scatter(n*2,leafGeo(.17,.055,.2),p.leaf,(o,j)=>{const k=Math.floor(j/2)/n;o.position.set(.05*Math.sin(k*9+i),-k*(1.0+.35*(i%3)),.04*Math.cos(k*7));o.rotation.set(1.75+w.rand()*.5,(j%2)*Math.PI+(w.rand()-.5)*1.4,0,'YXZ');const g=.75+w.rand()*.5;return new THREE.Color(g*.95,g,g*.8)});m.position.set(x,5.05-Math.abs(x)*.28,-1.9);w.tube([0,.25,.5,.75,1].map(k=>[.05*Math.sin(k*9+i),-k*(1.0+.35*(i%3)),.04*Math.cos(k*7)] as V3),.010,p.leaf,m);return m})
 // The companion
 const r=robot(w,p,w.scene,[-.05,.10,.12],1.0);r.root.rotation.y=.10;w.contact(0,.2,.95,.62,.65,.108);const [left,right]=r.arms,palm=w.group(left!.hand,0,-.15,.045);palm.rotation.x=Math.PI/2;const pot=seedling(w,p,palm,[0,0,0],1.12)
 const d=drone(w,p,.62);w.lamp(0xffb277,9,[1.9,3.6,-1.7],8);w.lamp(0xffd9a0,1.6,[-.75,2.0,1.6],3.2);w.lamp(0x8fd8e6,5,[-2.6,3.0,-1.3],7)
 w.motes(46,{box:[4,5,3.5],center:[0,2.4,.4],size:.045,color:0xffdf9f,power:1.8,flow:[.03,.07,0]});weld(w.scene)
 return(t:number)=>{
  const wave=smooth(.0,.7,t%7.5)*(1-smooth(5.0,6.0,t%7.5)),hey=.34*Math.sin(t*5.2)*wave
  idle(r,t,w,.6,[-.02,-.08,.075+.045*Math.sin(t*.8)]);r.body.rotation.set(0,.05*Math.sin(t*.6),-.03+.016*Math.sin(t*.8))
  right!.up.rotation.set(-.42,0,.95+.35*wave);right!.fore.rotation.set(-.35,.0,1.05+.30*wave+hey*.55);right!.hand.rotation.set(.1,-.2,hey*.8)
  const lift=.03*Math.sin(t*1.3);left!.up.rotation.set(-.62,0,-.42);left!.fore.rotation.set(-1.0+lift,0,.40);left!.hand.rotation.set(.05-lift,.0,.0);pot.g.rotation.set(0,.3*Math.sin(t*.5),0)
  pot.bud.scale.set(1+.1*Math.sin(t*2.1),1.25+.12*Math.sin(t*2.1),1+.1*Math.sin(t*2.1));halo.scale.setScalar(1+.012*Math.sin(t*1.4))
  const a=t*.42;d.g.position.set(.98*Math.sin(a)+.1,4.02+.13*Math.sin(t*1.1),.2+.5*Math.cos(a));d.g.rotation.set(.16,.5*Math.sin(a+2.4),-.20*Math.cos(a));d.fans.forEach((f,i)=>{f.rotation.y=t*(i?31:-29)})
  greens.forEach((g,i)=>{g.rotation.set(.02*Math.sin(t*.9+i),0,.025*Math.sin(t*.7+i*2))});vine.forEach((g,i)=>{g.rotation.z=.05*Math.sin(t*.8+i*1.7)});c1.position.x=-3+1.2*Math.sin(t*.05);c2.position.x=7+1.5*Math.sin(t*.04+2)
 }
}
/** Wide: the morning shift in the long glasshouse atelier. */
function atelier(w:World){
 const p=palette(w);const floor=w.paint(256,64,(u,v)=>{const x=u*44,y=v*8,g=Math.min(x%1,1-x%1,y%1,1-y%1),k=hash(Math.floor(x),Math.floor(y),6);return mixRGB(rgb(0x8d7867),mixRGB(rgb(0xd9c5ad),rgb(0xc2a689),k),smooth(.02,.06,g))})
 fade(w.box(24,.3,5,w.mat(0xffffff,{map:floor,roughness:.5,clearcoat:.35,clearcoatRoughness:.35}),[0,-.15,0],undefined,.02),[0,0,-.1],[6.1,99,2.3],1,.45)
 // Glasshouse arcade
 w.box(12.8,.42,.22,p.teal,[0,.21,-2.2],undefined,.05);for(let i=0;i<6;i++){const x=(i-2.5)*2.5;w.box(.10,2.3,.12,p.copper,[x,1.36,-2.2],undefined,.03);w.ball(.09,p.copper,[x,2.56,-2.2],undefined,16);if(i===5)break;w.tube(Array.from({length:9},(_,j)=>{const a=Math.PI*(1-j/8);return[x+1.25+Math.cos(a)*1.2,1.62+Math.sin(a)*.72,-2.2] as V3}),.034,p.copper);w.box(.022,2.0,.03,p.copper,[x+1.25,1.3,-2.2],undefined,.008);w.box(2.4,.022,.03,p.copper,[x+1.25,1.10,-2.2],undefined,.008)}w.box(12.9,.10,.16,p.copper,[0,2.42,-2.2],undefined,.03)
 const far=w.group(),into=w.scene.children.length;dawn(w,96,24,3.2,.62);skyline(w,15,36,-17,-5,6.6);skyline(w,18,60,-32,-6,9);const c1=clouds(w,-6,3.4,-44,44,10,3,.8),c2=clouds(w,13,2.4,-42,40,8,8,.7);const sunDisc=w.add(new THREE.CircleGeometry(1.1,40),new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,2.3,1.5),fog:false}),[5.4,3.2,-47]);sunDisc.castShadow=false;sunDisc.renderOrder=-6;far.add(...w.scene.children.slice(into));inkless(c1);inkless(c2);for(const o of far.children)fade(o,[0,.95,-2.2],[6.3,1.62,1],.8,.5,4)
 // Left: seedling bench and the gardener
 const bench=(x:number,z:number,W:number,D:number,h=.74)=>{w.box(W,.075,D,p.wood,[x,h,z],undefined,.03);for(const a of [-1,1])for(const b of [-1,1])w.box(.06,h,.06,p.copper,[x+a*(W/2-.12),h/2,z+b*(D/2-.1)],undefined,.015);w.contact(x,z,W*.56,D*.8,.5)}
 bench(-3.6,.35,2.5,.62,.56);const buds=[-4.52,-4.06,-3.60,-3.14].map((x,i)=>seedling(w,p,w.scene,[x,.598,.34+.06*(i%2)],.86+.16*((i*7)%3)/2));const gard=robot(w,p,w.scene,[-1.98,0,.05],.60,p.copper,.62);gard.root.rotation.y=-.75;w.contact(-1.98,.08,.55,.4,.6)
 const can=joint(w,gard.arms[0]!.hand,0,-.17,.08);w.lathe([[.001,0],[.17,0],[.18,.05],[.16,.30],[.13,.33],[.12,.30],[.15,.05]],p.copper,[0,-.36,0],can,false);w.tube([[0,-.28,.14],[0,-.20,.34],[0,.0,.50]],.026,p.copper,can);w.add(new THREE.CylinderGeometry(.065,.03,.06,w.seg(16)),p.copper,[0,.02,.52],can,[1.0,0,0]);w.torus(.16,.018,p.copper,[0,-.02,0],can,Math.PI).rotation.y=Math.PI/2
 const drops=live(w.scatter(26,new THREE.SphereGeometry(.013,8,6),w.mat(0xcdf0f2,{roughness:.05,glow:.35}),()=>{}));drops.castShadow=false
 // Centre: designer at a light table
 bench(.35,.42,1.9,.72,.60);const sheet=w.paint(256,128,(u,v)=>{const g=Math.max(Math.abs(u*24%1-.5),Math.abs(v*12%1-.5))>.47?.16:0,x=(u-.34)*2,y=v-.5,b=Math.abs(Math.hypot(x*1.0,y)-.26)<.012||Math.abs(Math.hypot(x,y)-.16)<.008||(Math.abs(y)<.006&&Math.abs(x)<.34)||(Math.abs(x)<.006&&Math.abs(y)<.36),q=u>.66&&v%.14<.045&&v>.12&&v<.88&&u<.66+.26*(.4+.6*hash(Math.floor(v/.14),3)),n=clamp(g+(b?1:0)+(q?.8:0));return mixRGB(rgb(0x0c2b33),rgb(0x9ff5ea),n)})
 const holo=joint(w,w.scene,.35,1.28,.02);live(w.add(new THREE.PlaneGeometry(1.35,.68),new THREE.MeshBasicMaterial({map:sheet,color:new THREE.Color(1.5,1.5,1.5),transparent:true,opacity:.80,side:THREE.DoubleSide,depthWrite:false}),[0,0,0],holo)).castShadow=false;w.box(1.42,.02,.02,p.copper,[0,-.36,0],holo,.008);w.cyl(.05,.09,.26,p.copper,[0,-.50,0],holo,20)
 const maker=robot(w,p,w.scene,[1.62,0,.28],.60,p.teal,.62);maker.root.rotation.y=-.62;w.contact(1.62,.3,.55,.4,.6);const mini=joint(w,w.scene,.72,.638,.52);const tiny=robot(w,p,mini,[0,0,0],.155,p.copper,.4)
 // Right: carrier with a crate of light, stacked parts
 const car=robot(w,p,w.scene,[3.25,0,.30],.62,p.copper,.62);car.root.rotation.y=.38;w.contact(3.25,.35,.55,.42,.6);const crate=joint(w,car.body,0,.42,.86);w.box(.72,.05,.46,p.wood,[0,-.25,0],crate,.015);for(const a of [-1,1])for(const b of [-1,1])w.box(.045,.42,.045,p.copper,[a*.335,-.04,b*.20],crate,.012);for(const b of [-1,1])w.box(.72,.05,.045,p.wood,[0,.02,b*.205],crate,.012);const lights=live(w.scatter(6,new THREE.SphereGeometry(.105,w.seg(18),w.seg(12)),w.mat(0xffd592,{glow:2.6}),(o,i)=>{o.position.set((i%3-1)*.22,-.115,(i>2?1:-1)*.105)},crate));lights.castShadow=false
 for(const [x,y,s] of [[4.86,.24,.48],[4.78,.66,.36]] as const){w.box(s*1.35,s*.92,s,p.wood,[x,y,-.25],undefined,.03);w.box(s*1.38,.05,s*1.03,p.copper,[x,y+.05,-.25],undefined,.012)}w.contact(4.7,-.2,.6,.45)
 const greens=[[-5.0,0,-1.1,20,1.3],[-1.1,0,-1.3,16,.95],[2.75,0,-1.3,16,1.05],[4.95,0,-1.2,18,1.05]].map(([x,,z,n,s])=>{w.lathe([[.001,0],[.20,0],[.30,.32],[.33,.36],[.33,.42],[.28,.42],[.001,.38]],p.teal,[x!,0,z!],undefined,false);return plant(w,p,[x!,.38,z!],n!,s!)})
 const d=drone(w,p,.5);w.lamp(0xffb277,6,[2.4,3.1,-.6],7);w.lamp(0x8fd8e6,3.4,[.35,1.35,.6],3);w.lamp(0xffd79a,3,[-3.9,1.6,1.0],4);w.motes(80,{box:[11,2.4,3],center:[0,1.3,.2],size:.032,color:0xffdf9f,power:1.6,flow:[.05,.03,0]})
 for(const [i,a] of car.arms.entries()){a.up.rotation.set(-.72,0,(i?1:-1)*.10);a.fore.rotation.set(-.72,0,(i?-1:1)*.12)}
 gard.arms[1]!.up.rotation.set(-.2,0,.22);gard.arms[1]!.fore.rotation.set(-.7,0,-.4);maker.arms[1]!.up.rotation.set(-.80,0,.16);maker.arms[1]!.fore.rotation.set(-.85,0,-.3);tiny.arms[0]!.up.rotation.set(0,0,-.3);tiny.head.rotation.set(-.2,.3,.08)
 freeze(...car.arms.flatMap(a=>[a.up,a.fore]),...[gard,maker,tiny].flatMap(r=>[r.arms[r===tiny?0:1]!.up,r.arms[r===tiny?0:1]!.fore]),tiny.root,tiny.body,tiny.head,...tiny.eyes,tiny.arms[1]!.fore);weld(w.scene)
 const o=new THREE.Object3D()
 return(t:number)=>{
  idle(gard,t,w,0,[.16,-.12,.06]);idle(maker,t,w,2.1,[.16,-.10,-.05]);idle(car,t,w,3.7,[-.02,-.22,.06]);
  const pour=.5+.5*Math.sin(t*.55);gard.arms[0]!.up.rotation.set(-1.05-.10*pour,0,-.10);gard.arms[0]!.fore.rotation.set(-.62,.0,0);gard.arms[0]!.hand.rotation.set(1.67,0,0);can.rotation.x=.18+.42*pour;
  const flow=smooth(.35,.75,pour);can.updateWorldMatrix(true,false);const tip=new THREE.Vector3(0,.04,.56).applyMatrix4(can.matrixWorld);for(let i=0;i<26;i++){const k=(t*1.5+i/26*3.2)%1;o.position.set(tip.x-.14*k+.05*(hash(i,1)-.5),tip.y-(tip.y-.80)*k*k-.02*k,tip.z+.05*(hash(i,2)-.5));o.scale.setScalar(flow*(.7+hash(i,3)*.6)+1e-4);o.updateMatrix();drops.setMatrixAt(i,o.matrix)}drops.instanceMatrix.needsUpdate=true
  buds.forEach((b,i)=>{b.g.rotation.z=.05*Math.sin(t*1.1+i*1.6);b.bud.scale.setScalar(.95+.22*Math.sin(t*1.5+i*1.9)**2)})
  maker.arms[0]!.up.rotation.set(-1.02+.10*Math.sin(t*1.3),0,-.12);maker.arms[0]!.fore.rotation.set(-.55+.18*Math.sin(t*1.3+1),0,.15);holo.rotation.y=.10+.05*Math.sin(t*.5);holo.position.y=1.28+.015*Math.sin(t*1.2);mini.rotation.y=.5+.5*Math.sin(t*.4);tiny.arms[1]!.up.rotation.set(0,0,2.2+.35*Math.sin(t*5));
  car.root.rotation.z=.012*Math.sin(t*1.7);lights.rotation.y=0;crate.position.y=.42+.01*Math.sin(t*1.7)
  const a=t*.33;d.g.position.set(-.75+.55*Math.sin(a),1.86+.09*Math.sin(t*1.2),.2);d.g.rotation.set(.12,.5*Math.cos(a),-.18*Math.cos(a));d.fans.forEach((f,i)=>{f.rotation.y=t*(i?31:-29)});greens.forEach((g,i)=>{g.rotation.z=.025*Math.sin(t*.7+i*2)});c1.position.x=-6+1.2*Math.sin(t*.05);c2.position.x=13+1.5*Math.sin(t*.04)
 }
}
export default {
 kind:'theme',id:'ai-robots',title:'AI robots',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,hero):createWorld(ctx,{...look,print:{keep:[9,11],air:0,patch:[.5,.4,.66,.85]},camera:{pos:[0,1.35,9.2],target:[0,1.14,0],fov:15.6,drift:.34},fog:{color:0xd9a898,near:12,far:60},sun:{...look.sun,area:7}},atelier)
} satisfies ThemeAsset
