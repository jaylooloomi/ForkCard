import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, hash, noise, smooth, mix, mixRGB, rgb, TAU, type RGB } from '../../kit/noise.ts'

const nook:Look={
 sky:{top:0xffe0a0,horizon:0xffd59a,ground:0xa86a48,power:.72},fog:{color:0xf0b860,near:13,far:40},
 sun:{dir:[-1.25,1.45,1.35],color:0xffe6bc,power:3.8,area:4.8},ambient:.82,
 camera:{pos:[.25,2.75,9.7],target:[0,2.22,0],fov:33.9,drift:.36},
 exposure:.92,bloom:.1,bloomThreshold:1.6,tilt:.2,focusY:.55,print:{keep:[7,9],air:0,patch:[.61,.48,.90,1.0]},saturation:1.1,shadowTint:0x84788c,lightTint:0x8c8474
}
const market:Look={...nook,sky:{top:0x5f8a78,horizon:0xf4dca8,ground:0x6a4a38,power:.72},fog:{color:0x3f6a58,near:12,far:32},sun:{...nook.sun,dir:[-1.15,1.5,1.3],power:4,area:7.5},camera:{pos:[0,2.55,8.4],target:[0,.98,0],fov:17,drift:.28},exposure:1,bloom:.4,bloomThreshold:1,focusY:.42,print:{keep:[7,9],air:.1,patch:[.5,.30,.66,.82]}}
const WOOL=[0xd43f5e,0xf2a03a,0x2f8f8a,0xf6e8cf,0x7a3f78,0x5f9ac8,0xe8745a,0x6f9a4a]
/** Ink only a soft pool of a surface: full inside the ellipsoid at `c` with radii `r`, bare stock at its rim. */
function pool<T extends THREE.Material>(from:T,c:V3,r:V3,k=1):T{
 const m=from.clone() as T,u={uPoolC:{value:new THREE.Vector3(...c)},uPoolR:{value:new THREE.Vector3(...r)},uPoolK:{value:k}}
 m.onBeforeCompile=x=>{Object.assign(x.uniforms,u);x.vertexShader=x.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPool;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 poolAt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\npoolAt=instanceMatrix*poolAt;\n#endif\nvPool=(modelMatrix*poolAt).xyz;')
  x.fragmentShader=x.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPool;uniform vec3 uPoolC,uPoolR;uniform float uPoolK;').replace('#include <dithering_fragment>','#include <dithering_fragment>\n{vec3 q=vPool*2.3;float n=sin(q.x+1.7*sin(q.z*.8+q.y))*sin(q.z*1.3+q.y*1.1+1.3*sin(q.x*.7)),e=length((vPool-uPoolC)/uPoolR)+.07*n;gl_FragColor.a=uPoolK*(1.-smoothstep(.25,1.,e));}')}
 m.customProgramCacheKey=()=>'pool';return m
}
function rods(w:World,list:readonly(readonly[V3,V3])[],r:number,m:THREE.Material,parent?:THREE.Object3D,r2=r){const up=new THREE.Vector3(0,1,0);return w.scatter(list.length,new THREE.CylinderGeometry(r2,r,1,w.seg(12)),m,(o,i)=>{const [a,b]=list[i]!,p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p);o.position.copy(p).add(q).multiplyScalar(.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(up,d.normalize())},parent)}
/** Stockinette height: paired yarn legs leaning into a V, twisted plies on each. */
const stitch=(u:number,v:number)=>{const a=Math.abs((u%1+1)%1-.5)*2,y=((v-a*.62)%1+1)%1,x=a*2-1,b=y*2-1,body=Math.sqrt(Math.max(0,1-x*x*.92))*Math.sqrt(Math.max(0,1-b*b*.72)),ply=.10*Math.sin((x*1.5+b*2.6)*5);return clamp(body*(.92+ply))}
class Yarn{
 private made=new Map<string,THREE.MeshPhysicalMaterial>()
 private relief=new Map<string,THREE.Texture>()
 constructor(w:World){this.w=w}
 readonly w:World
 /** Knitted cloth; `stripes` colour whole courses, `motif` overrides single stitches. */
 knit(base:number,ru:number,rv:number,o:{stripes?:readonly number[];every?:number;motif?:(i:number,j:number)=>number|undefined}={}){
  const key=[base,ru,rv,o.stripes?.join(),o.every,o.motif?.toString()].join('|'),hit=this.made.get(key);if(hit)return hit
  const C=8,W=C*12,H=C*12,rows=o.motif?C:o.stripes?o.stripes.length*(o.every??2):C,vH=o.stripes&&!o.motif?rows*12:H,map=this.w.paint(W,vH,(u,v)=>{const x=u*C,y=v*(vH/12),i=Math.floor(x),a=Math.abs(x-i-.5)*2,j=((Math.floor(y-a*.62)%rows)+rows)%rows,col=o.motif?.(i,j)??(o.stripes?o.stripes[Math.floor(j/(o.every??2))%o.stripes.length]!:base),h=stitch(x,y),c=rgb(col),k=.42+.66*h+.10*noise(x*9,y*9,3);return[c[0]*k,c[1]*k*(.97+.03*h),c[2]*k*(.94+.06*h)]}),bump=this.w.paint(W,vH,(u,v)=>{const h=stitch(u*C,v*(vH/12));return[h,h,h]})
  map.wrapS=map.wrapT=bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.colorSpace=THREE.NoColorSpace;map.repeat.set(ru/C,rv/(vH/12));bump.repeat.copy(map.repeat)
  const m=this.w.mat(0xffffff,{map,bumpMap:bump,bumpScale:3.2,roughness:.95,sheen:.8,sheenRoughness:.6,sheenColor:new THREE.Color(base).lerp(new THREE.Color(0xffffff),.6)});this.made.set(key,m);return m
 }
 felt(c:number){return this.w.mat(c,{roughness:1,sheen:.7,sheenRoughness:.7,sheenColor:new THREE.Color(c).lerp(new THREE.Color(0xffffff),.5),grain:'plaster',grainScale:3,grainDepth:.45,side:THREE.DoubleSide})}
}
/** Wound yarn balls: a striped core plus crossing wraps, all balls in two draws. */
function balls(w:World,spots:readonly{p:V3;r:number;c:number}[],parent?:THREE.Object3D){
 const thread=w.paint(8,96,(_u,v)=>{const s=.5+.5*Math.sin(v*TAU*24);return[.55+.45*s,.55+.45*s,.55+.45*s]}),core=w.scatter(spots.length,new THREE.SphereGeometry(1,w.seg(26),w.seg(18)),w.mat(0xffffff,{map:thread,roughness:.95,sheen:.6,sheenColor:new THREE.Color(0xffffff)}),(o,i)=>{const s=spots[i]!;o.position.set(...s.p);o.scale.setScalar(s.r*.97);o.rotation.set(i,i*2,i*3);return s.c},parent)
 const K=w.mobile?9:17,wrap=w.scatter(spots.length*K,new THREE.TorusGeometry(.975,.052,5,w.seg(34)),w.mat(0xffffff,{roughness:.95,sheen:.6,sheenColor:new THREE.Color(0xffffff)}),(o,i)=>{const s=spots[Math.floor(i/K)]!,k=i%K;o.position.set(...s.p);o.scale.setScalar(s.r*(1+.012*(k%3)));const g=Math.floor(k/4);o.rotation.set(g*1.05+(k%4)*.115+hash(i,1,1)*.12,g*1.9+(k%4)*.05+Math.floor(i/K),0);return new THREE.Color(s.c).multiplyScalar(.86+.22*hash(i,3,2))},parent);void core;return wrap
}
function palette(w:World){return{wood:w.mat(0xd9a066,{roughness:.5,clearcoat:.3,grain:'wood',grainScale:1.6,grainDepth:.5}),dark:w.mat(0x8a5434,{roughness:.5,clearcoat:.3,grain:'wood',grainScale:1.6,grainDepth:.5}),steel:w.mat(0xe4e4e6,{metalness:1,roughness:.2}),brass:w.mat(0xe2b05c,{metalness:1,roughness:.24}),bamboo:w.mat(0xf2cf8a,{roughness:.35,clearcoat:.6}),jet:w.mat(0x15131a,{roughness:.08,clearcoat:1}),glint:w.mat(0xffffff,{glow:2})}}
type P=ReturnType<typeof palette>
const buttonGeo=(w:World)=>{const s=new THREE.Shape();s.absarc(0,0,.5,0,TAU,false);for(let i=0;i<4;i++){const h=new THREE.Path();h.absarc((i%2?1:-1)*.13,(i<2?1:-1)*.13,.055,0,TAU,true);s.holes.push(h)}return new THREE.ExtrudeGeometry(s,{depth:.10,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:w.seg(14)})}
/** Hoop with a flower sampler; the last petals are still being stitched. */
function hoop(w:World,Y:Yarn,p:P,parent:THREE.Object3D,R:number){
 const T=w.mobile?192:288,art=w.paint(T,T,(u,v)=>{const x=u*2-1,y=v*2-1,weave=.965+.035*Math.max(Math.sin(u*TAU*70),Math.sin(v*TAU*70));let c:RGB=[.98*weave,.945*weave,.87*weave];const st=(a:number,b:number,col:number,dir:number)=>{const k=.72+.34*(.5+.5*Math.sin((a*Math.cos(dir)+b*Math.sin(dir))*170));c=mixRGB(rgb(col),[0,0,0],1-k)};for(let i=0;i<14;i++){const a=i/14*TAU,lx=Math.cos(a)*.66,ly=Math.sin(a)*.66,dx=x-lx,dy=y-ly,q=a+(i%2?.9:-.9)+Math.PI/2,A=dx*Math.cos(q)+dy*Math.sin(q),B=-dx*Math.sin(q)+dy*Math.cos(q);if((A/.15)**2+(B/.055)**2<1)st(dx,dy,i%3?0x4f8a52:0x2f7f78,q+.9)}if(Math.abs(Math.hypot(x,y)-.66)<.011)c=mixRGB(rgb(0x3f6f42),rgb(0x6fa860),.5+.5*Math.sin(Math.atan2(y,x)*70));const flower=(fx:number,fy:number,r:number,n:number,col:number,mid:number)=>{const dx=x-fx,dy=y-fy,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx),e=r*(.62+.38*Math.abs(Math.cos(a*n/2)));if(d<e)st(dx,dy,col,a+Math.PI/2+.4*Math.sin(d*30));if(d<r*.32)c=mixRGB(rgb(mid),rgb(0x7a3a14),.35*(.5+.5*Math.sin(dx*130)*Math.sin(dy*130)))};flower(-.46,.47,.20,6,0xf2a03a,0xd43f5e);flower(.49,.45,.18,5,0x5f9ac8,0xf6d060);flower(-.52,-.40,.17,5,0x7a3f78,0xf6d060);flower(.50,-.44,.20,6,0xe8745a,0xf6d060);flower(0,.67,.17,7,0xd43f5e,0xf6d060);flower(0,-.67,.14,5,0xf2a03a,0x7a3f78);return c})
 const cloth=w.add(new THREE.CircleGeometry(R*.985,w.seg(64)),w.mat(0xffffff,{map:art,roughness:.95,side:THREE.DoubleSide}),[0,0,0],parent);void cloth;void Y;const ring=(r:number,t:number)=>{const o=w.add(new THREE.LatheGeometry([[r-t,-.07],[r+t,-.07],[r+t+.01,0],[r+t,.07],[r-t,.07],[r-t,-.07]].map(([a,b])=>new THREE.Vector2(a,b)),w.seg(72)),p.wood,[0,0,0],parent);o.rotation.x=Math.PI/2};ring(R,.035);ring(R+.085,.035);w.box(.09,.14,.14,p.brass,[0,R+.18,0],parent,.02);const screw=w.cyl(.03,.03,.30,p.brass,[.03,R+.19,0],parent,14);screw.rotation.z=Math.PI/2;w.cyl(.065,.065,.05,p.brass,[.20,R+.19,0],parent,18).rotation.z=Math.PI/2
}
function bunting(w:World,Y:Yarn,p:P,x0:number,x1:number,y:number,z:number,n:number,sag:number,s=1){const f=new THREE.Shape();f.moveTo(-.19,0);f.lineTo(.19,0);f.lineTo(0,-.40);f.closePath();const at=(k:number)=>[mix(x0,x1,k),y-sag*4*k*(1-k),z] as V3;w.tube(Array.from({length:13},(_,i)=>at(i/12)),.012*s,Y.felt(0xf6e8cf));return Array.from({length:n},(_,i)=>{const g=w.group(w.scene,...at((i+.5)/n));g.scale.setScalar(s);w.extrude(f,.022,Y.felt(WOOL[(i*3+(i>4?1:0))%8]!),[0,0,-.01],g,.008);const d=f.getPoints(1);void d;return g})}

/** Lattice normals by central differences: the same shading as re-walking every triangle, at a fraction of the cost. */
function relight(g:THREE.BufferGeometry,C:number,R:number,wrap:boolean){
 let flip=0;const W=(C+1)*3
 return()=>{
  if(!flip)g.computeVertexNormals();const a=g.getAttribute('normal') as THREE.BufferAttribute,n=a.array as Float32Array,p=g.getAttribute('position').array as Float32Array,s=flip||1;let dot=0
  for(let j=0;j<=R;j++)for(let i=0;i<=C;i++){const k=j*W+i*3,l=i>0?k-3:wrap?k+W-6:k,r=i<C?k+3:wrap?k-W+6:k,u=j>0?k-W:k,d=j<R?k+W:k,ax=p[r]!-p[l]!,ay=p[r+1]!-p[l+1]!,az=p[r+2]!-p[l+2]!,bx=p[d]!-p[u]!,by=p[d+1]!-p[u+1]!,bz=p[d+2]!-p[u+2]!,x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax,q=s/(Math.sqrt(x*x+y*y+z*z)||1);if(!flip)dot+=n[k]!*x*q+n[k+1]!*y*q+n[k+2]!*z*q;n[k]=x*q;n[k+1]=y*q;n[k+2]=z*q}
  if(!flip){a.setUsage(THREE.DynamicDrawUsage);flip=dot<0?-1:1;if(flip<0)for(let i=0;i<n.length;i++)n[i]=-n[i]!}a.needsUpdate=true
 }
}
/** Hero: a knitted hare finishing its own scarf. */
function hare(w:World){
 const p=palette(w),Y=new Yarn(w),wool=Y.knit(0xf8ead4,26,20),limb=Y.knit(0xf8ead4,12,9),ear=Y.knit(0xf8ead4,12,18),pink=Y.felt(0xf2a0a0)
 // No wall behind them: on dark stock it shows as a glowing patch. The card itself is the wall.
 w.box(12,.3,6,pool(w.mat(0xb07a4e,{roughness:.62,grain:'wood',grainScale:1.6,grainDepth:.5}),[.05,0,.9],[1.95,9,1.9],.9),[0,-.15,.2],undefined,.05)
 w.box(3.7,.10,.62,p.dark,[0,4.30,-2.62],undefined,.03);balls(w,[{p:[-1.36,4.72,-2.6],r:.37,c:WOOL[2]!},{p:[-.72,4.65,-2.62],r:.30,c:WOOL[0]!},{p:[1.44,4.70,-2.6],r:.36,c:WOOL[4]!}]);const jar=w.group(w.scene,.76,4.35,-2.6);w.lathe([[.001,.01],[.26,0],[.29,.05],[.29,.50],[.23,.60],[.23,.66]],w.glass(0xcfe6e4,.34,{depthWrite:true,side:THREE.FrontSide}),[0,0,0],jar,false).renderOrder=3;w.lathe([[.25,.64],[.25,.74],[.23,.76],[.001,.76]],p.brass,[0,0,0],jar,false);const bg=buttonGeo(w);w.scatter(26,bg,w.mat(0xffffff,{roughness:.25,clearcoat:.8}),(o,i)=>{const a=i*2.4,r=.05+.16*hash(i,1,1);o.position.set(Math.cos(a)*r,.05+i*.017,Math.sin(a)*r);o.rotation.set(hash(i,2,1)*3,hash(i,3,1)*3,i);o.scale.setScalar(.12);return WOOL[i%8]!},jar)
 const flags=bunting(w,Y,p,-1.8,1.8,5.45,-1.9,7,.12,.84)
 // Embroidery hoop as a halo
 const H=w.group(w.scene,.10,2.95,-1.75);H.rotation.set(-.06,.10,.04);hoop(w,Y,p,H,1.42)
 // Seat of stacked skeins
 balls(w,[{p:[-.62,.44,.02],r:.50,c:WOOL[0]!},{p:[.56,.42,-.05],r:.48,c:WOOL[2]!},{p:[-.02,.40,.62],r:.44,c:WOOL[1]!},{p:[0,.42,-.75],r:.46,c:WOOL[4]!}]);w.contact(0,.05,1.35,1.2,.6)
 // Hare: pear body, long feet, soft ears; a doll built to be held
 const B=w.group(w.scene,0,.88,-.02),body=w.group(B);w.lathe([[.001,-.06],[.34,-.05],[.60,.12],[.66,.42],[.56,.80],[.38,1.10],[.27,1.24],[.001,1.28]],wool,[0,0,0],body);const tail=w.ball(.20,Y.felt(0xfffaf0),[.42,.16,-.50],body,20);void tail
 for(const s of [-1,1]){const L=w.group(B,s*.40,.17,.36);L.rotation.set(.0,s*.34,0);const th=w.ball(.31,wool,[0,.06,-.02],L,30);th.scale.set(.88,.86,1.2);const f=w.add(new THREE.CapsuleGeometry(.165,.36,8,w.seg(22)),limb,[s*.03,.01,.42],L);f.rotation.set(Math.PI/2-.95,0,0);f.scale.set(1.08,1,.86);const sole=w.group(L,s*.03,.045,.62);sole.rotation.set(-.42,0,0);const pad=w.ball(.10,pink,[0,-.03,.03],sole,16);pad.scale.set(.95,.95,.3);w.scatter(3,new THREE.SphereGeometry(.036,12,8),pink,(o,i)=>{o.position.set((i-1)*.075,.12-Math.abs(i-1)*.02,.03);o.scale.z=.4},sole)}
 const head=w.group(B,0,1.58,.06);const sk=w.ball(.52,wool,[0,0,0],head,40);sk.scale.set(1.02,.92,.92);for(const s of [-1,1]){const ch=w.ball(.215,Y.knit(0xfff4e2,12,9),[s*.13,-.17,.36],head,24);ch.scale.set(1,.82,.80);const bl=w.ball(.095,Y.felt(0xf4a59a),[s*.34,-.12,.335],head,16);bl.scale.set(1,.8,.35);bl.rotation.y=s*.75}
 const nose=w.ball(.062,Y.felt(0xd4566a),[0,-.075,.545],head,16);nose.scale.set(1.3,.85,.7);w.tube([[0,-.11,.555],[0,-.18,.545]],.010,Y.felt(0x7a3a3a),head);for(const s of [-1,1])w.tube([[0,-.18,.545],[s*.05,-.215,.535],[s*.11,-.19,.52]],.010,Y.felt(0x7a3a3a),head)
 const eyes=[-1,1].map(s=>{const g=w.group(head,s*.215,.075,.415);g.rotation.y=s*.42;const e=w.ball(.074,p.jet,[0,0,.01],g,22);e.scale.z=.7;w.ball(.021,p.glint,[.022,.028,.058],g,10);w.ball(.010,p.glint,[-.022,-.022,.060],g,8);const brow=w.tube([[-.07,.13,.0],[0,.155,.01],[.07,.13,0]],.012,Y.felt(0xc99a72),g);void brow;return g})
 const earG=(L:number)=>{const g=new THREE.SphereGeometry(1,w.seg(26),w.seg(24)),a=g.getAttribute('position');for(let i=0;i<a.count;i++){const v=(a.getY(i)+1)/2,k=.42+.58*Math.sin(Math.pow(v,.8)*Math.PI*.86);a.setXYZ(i,a.getX(i)*.175*k*1.35,v*L,a.getZ(i)*.075-.0)}g.computeVertexNormals();return g},ears=[-1,1].map(s=>{const g=w.group(head,s*.20,.40,-.04);w.add(earG(1.22),ear,[0,0,0],g);const q=w.add(earG(1.0),pink,[0,.10,.040],g);q.scale.set(.62,1,.8);return g})
 // Arms to the needles
 const arms=[-1,1].map(s=>{const g=w.group(B,s*.43,.98,.10);const up=w.add(new THREE.CapsuleGeometry(.125,.34,6,w.seg(20)),limb,[0,-.20,0],g);void up;const f=w.group(g,0,-.40,0);w.add(new THREE.CapsuleGeometry(.115,.26,6,w.seg(20)),limb,[0,-.15,0],f);const paw=w.ball(.145,limb,[0,-.34,.0],f,20);paw.scale.set(1,1.05,.9);return{g,f,s}})
 const work=w.group(B,0,.50,.80),needles=[-1,1].map(s=>{const g=w.group(work,s*.04,.02,.0);const k=w.group(g);w.cyl(.022,.022,1.05,p.bamboo,[0,.10,0],k,14);w.cyl(.003,.022,.10,p.bamboo,[0,-.475,0],k,14);w.ball(.055,Y.felt(WOOL[0]!),[0,.64,0],k,16);k.rotation.z=-s*1.02;k.rotation.x=-.18;return g})
 // Scarf: grows off the needles, over the feet and onto the table
 const SC=[0xd43f5e,0xf6e8cf,0x2f8f8a,0xf2a03a],scarfM=Y.knit(0xd43f5e,16,58,{stripes:SC,every:4}),scarfG=new THREE.PlaneGeometry(.60,1,w.seg(16),w.seg(70)),sa=scarfG.getAttribute('position') as THREE.BufferAttribute;sa.setUsage(THREE.DynamicDrawUsage);const su=Float32Array.from({length:sa.count},(_,i)=>sa.getX(i)),sv=Float32Array.from({length:sa.count},(_,i)=>.5-sa.getY(i)),scarf=w.add(scarfG,scarfM,[0,0,0]);scarf.frustumCulled=false;scarfM.side=THREE.DoubleSide
 const curve=new THREE.CatmullRomCurve3([[0,1.44,.80],[.0,1.20,.88],[.0,.92,1.06],[.0,.52,1.24],[.02,.16,1.32],[.07,.045,1.56],[.24,.045,1.86],[.60,.05,2.02],[1.05,.05,1.92]].map(q=>new THREE.Vector3(...q as unknown as V3)));w.contact(.35,1.75,1.0,.5,.35)
 w.scatter(11,new THREE.TorusGeometry(.034,.014,6,14),Y.felt(SC[0]!),(o,i)=>{o.position.set(-.26+i*.052,.075,.0);o.rotation.y=Math.PI/2;o.scale.set(1,1.3,1)},work)
 // Working yarn back to its ball
 const ballG=w.group(w.scene,-1.02,.30,1.62);balls(w,[{p:[0,0,0],r:.30,c:SC[0]!}],ballG);w.contact(-1.02,1.62,.42,.36,.55);w.tube([[-.92,.55,1.60],[-.95,.9,1.45],[-.72,1.25,1.25],[-.42,1.36,1.02],[-.14,1.40,.86]],.016,Y.felt(SC[0]!))
 // Buttons, thimble, snips
 w.scatter(7,bg,w.mat(0xffffff,{roughness:.22,clearcoat:.9}),(o,i)=>{const q=[[-.62,2.10,.19],[-.36,2.28,.14],[-1.10,2.12,.15],[1.40,1.86,.16],[-.14,2.05,.11],[-.80,2.26,.17],[.98,2.24,.15]][i]!;o.position.set(q[0]!,.012,q[1]!);o.rotation.set(-Math.PI/2,0,i);o.scale.setScalar(q[2]!*1.15);return WOOL[(i*3+2)%8]!});w.lathe([[.10,0],[.105,.02],[.085,.17],[.05,.215],[.001,.22]],p.steel,[1.22,0,1.42])
 w.lamp(0xffd090,8,[1.9,4.2,2.0],7);w.lamp(0xff9a8a,5,[-1.9,1.5,2.2],5);w.motes(40,{box:[3.4,4.8,3],center:[0,2.6,.5],size:.024,color:0xfff0c8,power:1.1,flow:[.02,.03,0]})
 const P0=new THREE.Vector3(),T0=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),side=new THREE.Vector3(),nrm=new THREE.Vector3()
 const rest=new Float32Array(sa.count*3),swing=new Float32Array(sa.count*2),shade=relight(scarfG,w.seg(16),w.seg(70),false);for(let i=0;i<sa.count;i++){const s=sv[i]!,x=su[i]!;curve.getPointAt(s,P0);curve.getTangentAt(s,T0);side.set(1,0,0).addScaledVector(T0,-T0.x).normalize();if(s>.55)side.lerp(nrm.crossVectors(up,T0).normalize(),smooth(.55,.85,s)).normalize();const curl=.045*Math.pow(Math.abs(x)/.30,3)+.018*Math.sin(s*22+x*5)*smooth(.55,.7,s);rest.set([P0.x+side.x*x,P0.y+side.y*x+(s>.6?Math.abs(curl):0),P0.z+side.z*x+(s<=.6?curl:0)],i*3);swing.set([s*7,.035*smooth(0,.25,s)*(1-smooth(.4,.6,s))],i*2)}
 return(t:number)=>{
  const k=t*2.6,a=Math.sin(k),b=Math.sin(k+1.4),breath=Math.sin(t*1.5);body.scale.set(1+.012*breath,1+.008*breath,1+.014*breath);needles[0]!.rotation.z=.11*a;needles[1]!.rotation.z=-.11*b;needles[0]!.position.set(-.04+.035*a,.02+.03*b,.02*b);needles[1]!.position.set(.04-.035*b,.02+.03*a,.02*a)
  for(const {g,f,s} of arms){const q=s<0?a:b;g.rotation.set(-.62+.05*q,s*.10,s*.34);f.rotation.set(-.98+.09*q,0,-s*.80)}
  const look=smooth(.2,.8,Math.sin(t*.45));head.position.y=1.58+.010*breath;head.rotation.set(.20-.20*look+.015*a,.34*look*Math.sin(t*.225+.6),.05*Math.sin(t*.6));const c=t%4.3,bl=1-.92*Math.max(0,1-Math.abs(c-3.9)/.10);for(const e of eyes)e.scale.y=bl;const tw=Math.exp(-((((t%5.6)-2.9)/.16)**2));ears[0]!.rotation.set(-.10+.05*breath,0,.14+.03*Math.sin(t*.8)+.18*tw);ears[1]!.rotation.set(-.06+.04*breath,0,-.30-.04*Math.sin(t*.7+1));nose.scale.y=.85+.12*Math.max(0,Math.sin(t*6))*smooth(.5,.9,Math.sin(t*.8))
  scarfM.map!.offset.y=t*.012;scarfM.bumpMap!.offset.y=t*.012;for(let i=0;i<sa.count;i++)sa.setXYZ(i,rest[i*3]!+swing[i*2+1]!*Math.sin(t*1.1+swing[i*2]!),rest[i*3+1]!,rest[i*3+2]!);sa.needsUpdate=true;shade()
  ballG.rotation.set(t*.12,.25*Math.sin(t*.5),0);H.rotation.z=.04+.012*Math.sin(t*.5);flags.forEach((g,i)=>{g.rotation.x=.12*Math.sin(t*1.1+i*.8);g.rotation.z=.03*Math.sin(t*.7+i)})
 }
}
/** Knitted friends for the stall. */
function friend(w:World,Y:Yarn,p:P,x:number,z:number,kind:number,color:number,s=1){
 const g=w.group(w.scene,x,0,z),m=Y.knit(color,18,14),b=w.group(g);g.scale.setScalar(s);w.lathe([[.001,.0],[.26,.01],[.36,.16],[.36,.36],[.27,.58],[.001,.62]],m,[0,0,0],b);const h=w.group(g,0,.80,.04);const hd=w.ball(.33,m,[0,0,0],h,30);hd.scale.set(1.05,.94,.94);for(const q of [-1,1]){w.ball(.042,p.jet,[q*.125,.04,.295],h,14);w.ball(.013,p.glint,[q*.125+.012,.056,.332],h,8);const a=w.add(new THREE.CapsuleGeometry(.075,.18,5,14),m,[q*.32,.40,.10],b);a.rotation.set(-.5,0,q*.55);const f=w.add(new THREE.CapsuleGeometry(.095,.12,5,14),m,[q*.20,.085,.32],b);f.rotation.x=Math.PI/2}
 const muzzle=w.ball(.13,Y.felt(0xfff2de),[0,-.07,.255],h,18);muzzle.scale.set(1.15,.8,.7);w.ball(.036,p.jet,[0,-.03,.345],h,12)
 if(kind===0)for(const q of [-1,1]){const e=w.ball(.115,m,[q*.235,.255,-.02],h,18);e.scale.z=.6;const i=w.ball(.066,Y.felt(0xfff2de),[q*.235,.255,.045],h,12);i.scale.z=.35}
 else{const e=new THREE.ConeGeometry(.125,.27,w.seg(16));for(const q of [-1,1]){const o=w.add(e,m,[q*.20,.32,-.02],h);o.rotation.z=-q*.30;o.scale.z=.55;const i=w.add(e,Y.felt(0xfff2de),[q*.20,.305,.032],h);i.rotation.z=-q*.30;i.scale.set(.55,.65,.3)}const tail=w.tube([[.22,.12,-.22],[.52,.16,-.20],[.60,.42,-.12],[.50,.58,-.08]],.10,m,b);void tail;w.ball(.105,Y.felt(0xfff2de),[.49,.62,-.075],b,16)}
 const sc=w.torus(.235,.062,Y.knit(WOOL[kind?2:1]!,26,3),[0,.585,.02],g);sc.rotation.x=Math.PI/2;w.contact(x,z,.55*s,.46*s,.55,.004);return{b,h}
}
/** Wide: the maker's long table, loom running, everyone waiting for a home. */
function table(w:World){
 const p=palette(w),Y=new Yarn(w);w.box(24,.3,4.8,pool(p.wood,[0,0,.05],[6.0,9,1.8]),[0,-.15,.2],undefined,.05);w.add(new THREE.PlaneGeometry(26,9),pool(w.mat(0x2f6a58,{roughness:.95,grain:'plaster',grainScale:7,grainDepth:.5}),[0,1.1,-2.6],[5.6,1.5,9],.28),[0,3,-2.6]).castShadow=false
 // Patchwork quilt on the wall
 const Q=w.mobile?320:480,quilt=w.paint(Q,Math.round(Q*.34),(u,v)=>{const nx=12,ny=4,a=u*nx,b=v*ny,i=Math.floor(a),j=Math.floor(b),x=a-i,y=b-j,pick=(k:number)=>rgb(WOOL[Math.floor(hash(i,j,k)*8)%8]!);let c=pick(1);const type=(i+j)%3;if(type===0){if(x+y<1)c=pick(2);else c=pick(5)}else if(type===1){const d=Math.max(Math.abs(x-.5),Math.abs(y-.5));c=d<.17?pick(3):d<.34?rgb(0xf6e8cf):pick(4)}else{const d=Math.abs(x-.5)+Math.abs(y-.5);c=d<.30?pick(6):d<.5?rgb(0xf6e8cf):pick(7)}const e=Math.min(x,1-x,y,1-y),st=Math.abs(e-.07)<.013&&Math.sin((x+y)*60)>0;if(st)c=rgb(0xfffaf0);const puff=.74+.30*Math.sqrt(clamp(e*6))+.05*noise(u*200,v*70,3);return[c[0]*puff,c[1]*puff,c[2]*puff]}),qg=new THREE.PlaneGeometry(5.6,1.86,w.seg(70),10),qa=qg.getAttribute('position');for(let i=0;i<qa.count;i++)qa.setZ(i,.05*Math.sin(qa.getX(i)*2.4)+.02*Math.sin(qa.getX(i)*7));qg.computeVertexNormals();const quiltM=w.add(qg,w.mat(0xffffff,{map:quilt,roughness:.95}),[.15,1.72,-2.36]);void quiltM;rods(w,[[[-2.85,2.66,-2.33],[3.15,2.66,-2.33]]],.045,p.dark)
 const flags=[...bunting(w,Y,p,-6.2,-2.9,2.26,-2.2,w.mobile?4:7,.07,.62),...bunting(w,Y,p,3.3,6.2,2.26,-2.2,w.mobile?3:6,.06,.62)]
 // Table loom with a landscape on it
 const L=w.group(w.scene,-.15,0,-.55),W=2.3;rods(w,[[[-W/2,.0,0],[-W/2,1.82,-.12]],[[W/2,0,0],[W/2,1.82,-.12]],[[-W/2,.0,-.62],[-W/2,.95,-.06]],[[W/2,0,-.62],[W/2,.95,-.06]]],.055,p.wood,L);w.box(W+.30,.13,.14,p.wood,[0,1.80,-.12],L,.03);w.box(W+.30,.13,.14,p.wood,[0,.16,0],L,.03);const land=w.paint(w.mobile?192:256,w.mobile?96:128,(u,v)=>{const X=u*56,Yv=v*34,i=Math.floor(X),j=Math.floor(Yv),x=X-i,y=Yv-j,cu=(i+.5)/56,cv=(j+.5)/34,h1=.30+.12*Math.sin(cu*6),h2=.55+.16*Math.sin(cu*5+2.2);let c=cv<h1?0x2f8f8a:cv<h2?0x6f9a4a:cv<.80?0xf2a03a:0xe8745a;if(Math.hypot((cu-.66)*1.65,cv-.80)<.13)c=0xf6e8cf;if(cv<.10)c=0x7a3f78;const r=(i+j)%2,k=.70+.34*Math.sqrt(clamp(1-(2*y-1)**2))*(r?1:.88)+.06*(x<.15?-1:0),q=rgb(c);return[q[0]*k,q[1]*k,q[2]*k]}),fell=.98,weave=w.add(new THREE.PlaneGeometry(W-.32,fell-.18),w.mat(0xffffff,{map:land,roughness:.95,side:THREE.DoubleSide}),[0,.60,-.02],L);weave.rotation.x=-.066;void weave
 const NW=w.mobile?34:52,warpA:[V3,V3][]=[],warpB:[V3,V3][]=[];for(let i=0;i<NW;i++){const x=-(W-.36)/2+i*(W-.36)/(NW-1);(i%2?warpA:warpB).push([[x,.98,-.045],[x,1.76,-.12]])}const wm=w.mat(0xfff4dc,{roughness:.9}),wa=rods(w,warpA,.007,wm,L),wb=rods(w,warpB,.007,wm,L);void wa;void wb;const heddle=w.group(L,0,1.46,-.08);w.box(W-.06,.06,.06,p.dark,[0,.11,0],heddle,.02);w.box(W-.06,.06,.06,p.dark,[0,-.11,0],heddle,.02);w.scatter(NW,new THREE.BoxGeometry(.008,.20,.03),p.steel,(o,i)=>void(o.position.x=-(W-.36)/2+i*(W-.36)/(NW-1)),heddle);const beater=w.group(L,0,1.08,.02);w.box(W-.16,.05,.05,p.wood,[0,.0,0],beater,.018)
 const shuttle=w.group(L,0,1.05,.07);const sh=new THREE.Shape();sh.moveTo(-.30,0);sh.quadraticCurveTo(0,.12,.30,0);sh.quadraticCurveTo(0,-.12,-.30,0);w.extrude(sh,.05,p.dark,[0,0,-.02],shuttle,.012);const cop=w.cyl(.04,.04,.26,Y.felt(WOOL[0]!),[0,0,.045],shuttle,14);cop.rotation.z=Math.PI/2;const weft=w.cyl(.008,.008,1,Y.felt(WOOL[0]!),[0,1.02,.06],L,6);weft.rotation.z=Math.PI/2;w.contact(-.15,-.65,1.6,.6,.5,.004)
 // Friends
 const f=[friend(w,Y,p,-4.35,.05,0,0xc98a5a,.98),friend(w,Y,p,-3.42,.32,1,0xe8743a,.84),friend(w,Y,p,3.05,.22,0,0xf4dcc0,.90)]
 // Hoop on its stand with needle mid-stitch
 const S=w.group(w.scene,4.32,.98,-.35);S.rotation.y=-.28;hoop(w,Y,p,S,.72);rods(w,[[[4.32,.0,-.42],[4.32,.26,-.42]]],.045,p.dark);w.lathe([[.001,.06],[.30,.06],[.33,.03],[.33,0],[.001,0]],p.dark,[4.32,0,-.42],undefined,false);w.contact(4.32,-.4,.6,.45,.5,.004);const needle=w.group(S,0,0,.12);w.lathe([[.001,-.26],[.012,-.12],[.014,.18],[.020,.22],[.012,.27]],p.steel,[0,0,0],needle);const stitch=new THREE.Vector3(.0,.48,.012),floss=w.tube([[0,0,0],[.18,-.10,.05],[.5,-.20,.09],[.82,-.12,.05],[1,0,0]],.014,Y.felt(WOOL[0]!),S),eyeP=new THREE.Vector3();floss.position.copy(stitch);const X1=new THREE.Vector3(1,0,0)
 // Yarn basket, loose balls
 const bk=w.group(w.scene,-2.12,0,.72),wick=w.paint(96,48,(u,v)=>{const a=(u*26)%1,b=(v*9+Math.floor(u*26)%2*.5)%1,k=.55+.5*Math.sin(a*Math.PI)*Math.sin(b*Math.PI);return[.82*k,.58*k,.33*k]});w.lathe([[.001,.02],[.36,0],[.46,.12],[.50,.36],[.53,.42],[.49,.42],[.44,.14]],w.mat(0xffffff,{map:wick,roughness:.8}),[0,0,0],bk);balls(w,[{p:[-.20,.44,.08],r:.21,c:WOOL[0]!},{p:[.20,.44,.10],r:.20,c:WOOL[1]!},{p:[.02,.48,-.18],r:.22,c:WOOL[5]!},{p:[.02,.62,.04],r:.18,c:WOOL[3]!}],bk);w.contact(-2.12,.75,.75,.55,.55,.004);balls(w,[{p:[1.55,.22,.62],r:.22,c:WOOL[2]!},{p:[5.02,.27,.10],r:.27,c:WOOL[4]!},{p:[-5.06,.26,.10],r:.26,c:WOOL[1]!}]);const roll=w.group(w.scene,2.02,.17,.92);balls(w,[{p:[0,0,0],r:.17,c:WOOL[0]!}],roll);w.contact(1.7,.75,.65,.4,.45,.004)
 // Buttons, scissors, thread
 const bg=buttonGeo(w);w.scatter(16,bg,w.mat(0xffffff,{roughness:.22,clearcoat:.9}),(o,i)=>{o.position.set(-1.05+hash(i,1,1)*2.1,.008+.0*(i%2),.62+hash(i,2,1)*.52);o.rotation.set(-Math.PI/2,0,i);o.scale.setScalar(.10+.07*hash(i,3,1));return WOOL[(i*3)%8]!});for(let i=0;i<4;i++){const g=w.group(w.scene,3.72+i*.27,0,.72+.10*(i%2));w.lathe([[.001,0],[.095,0],[.095,.03],[.05,.04],[.05,.24],[.095,.25],[.095,.28],[.001,.28]],p.wood,[0,0,0],g,false);w.lathe(Array.from({length:17},(_,j)=>[.083+(j%2)*.008,.04+j*.0125] as const),Y.felt(WOOL[[0,1,5,2][i]!]!),[0,0,0],g,false)}
 w.lamp(0xffc880,14,[-3.7,2.4,1.3],6);w.lamp(0xffc880,12,[3.7,2.4,1.2],6);w.lamp(0xffb898,6,[0,1.5,2.2],5);w.motes(60,{box:[11,2.4,2],center:[0,1.2,.4],size:.018,color:0xfff0c8,power:1.1,flow:[.02,.02,0]})
 return(t:number)=>{
  const c=(t*.32)%2,go=c<1?smooth(.12,.78,c):1-smooth(1.12,1.78,c),x=mix(-.98,.98,go),beat=(q:number)=>Math.exp(-(((c-q)/.05)**2));shuttle.position.x=x;shuttle.position.y=1.05+.02*Math.sin(go*Math.PI);const edge=c<1?-.98:.98,len=Math.max(.02,Math.abs(x-edge));weft.scale.y=len;weft.position.x=(x+edge)/2;beater.position.y=1.24-.20*Math.min(1,beat(.92)+beat(1.92));heddle.position.y=1.46+.035*(c<1?1:-1)*smooth(0,.1,c%1);
  f.forEach(({b,h},i)=>{const br=Math.sin(t*1.5+i*2);b.scale.set(1+.012*br,1+.01*br,1+.012*br);h.rotation.set(.04*Math.sin(t*.7+i),.24*Math.sin(t*.4+i*1.9),.08*Math.sin(t*.6+i*2.4));h.position.y=.80+.006*br})
  const s=t*.9,sx=.30*Math.cos(s*.21),sy=.30*Math.sin(s*.21);needle.position.set(sx,sy,.17+.09*Math.sin(s*2));needle.rotation.set(.62*Math.cos(s*2),0,.7+.2*Math.sin(s));eyeP.set(0,.235,0).applyEuler(needle.rotation).add(needle.position).sub(stitch);floss.scale.setScalar(Math.max(.05,eyeP.length()));floss.quaternion.setFromUnitVectors(X1,eyeP.normalize());roll.position.x=2.02+.10*Math.sin(t*.5);roll.rotation.z=-.6*Math.sin(t*.5);flags.forEach((g,i)=>g.rotation.x=.10*Math.sin(t*1.1+i*.8))
 }
}
export default {
 kind:'theme',id:'craft',title:'Craft',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,nook,hare):createWorld(ctx,market,table)
} satisfies ThemeAsset
