import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { cells, clamp, fbm, hash, mixRGB, noise, rgb, ridge, smooth, TAU } from '../../kit/noise.ts'

const look:Look={
 sky:{top:0x3aa9c4,horizon:0x0f5f86,ground:0x06283f,power:.95},fog:{color:0x11658a,near:7.5,far:27},
 sun:{dir:[-.55,1.7,.75],color:0xfff3d8,power:5.4,area:5.2},ambient:1.15,
 camera:{pos:[0,1.7,10],target:[0,2.78,0],fov:34,drift:.3},
 exposure:1.06,bloom:.55,tilt:.22,focusY:.55,saturation:1.1,shadowTint:0x5a7a9a,lightTint:0x94907a,
 print:{air:.5,patch:[.60,.50,.47,.64]}
}
/** Ink coverage 0..1 of everything under `root` from its world position W: ground thins to bare stock around what stands on it, instead of ending at the mask. */
function ink<T extends THREE.Object3D>(root:T,cover:string):T{root.traverse(m=>{if(!(m instanceof THREE.Mesh)||m.material instanceof THREE.ShaderMaterial)return
 const from=m.material as THREE.Material,to=from.clone(),before=from.onBeforeCompile,key=from.customProgramCacheKey();to.customProgramCacheKey=()=>'ink:'+cover+key
 to.onBeforeCompile=(s,r)=>{before.call(from,s,r);s.vertexShader='varying vec3 vInk;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 a=vec4(transformed,1.);\n#ifdef USE_INSTANCING\na=instanceMatrix*a;\n#endif\nvInk=(modelMatrix*a).xyz;}')
  s.fragmentShader='varying vec3 vInk;float inkN(vec2 p){return sin(p.x*1.9+1.6*sin(p.y*2.3))*sin(p.y*1.7+1.4*sin(p.x*2.9+1.));}\n'+s.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>\n{vec3 W=vInk;gl_FragColor.a*=clamp(${cover},0.,1.);}`)}
 m.material=to});return root
}
/** Elliptical pool of ground around [x,z]; full ink inside `soft` of its radii. */
const pool=(x:number,z:number,rx:number,rz:number,soft=.45)=>`1.-smoothstep(${soft.toFixed(3)},1.,length((W.xz-vec2(${x.toFixed(3)},${z.toFixed(3)}))/vec2(${rx.toFixed(3)},${rz.toFixed(3)}))+.09*inkN(W.xz*.9)+.04*inkN(W.zx*3.1))`
type S5=readonly [number,number,number,number,number]
type Tint=(u:number,v:number,p:THREE.Vector3)=>THREE.ColorRepresentation
/** Organic form: elliptical rings swept along a spline. Points are [x,y,z, radius in the spine plane, radius across it]. */
function loftGeometry(w:World,pts:readonly S5[],tint?:Tint,sides=18,ref:V3=[0,0,1],density=5){
 const n=w.seg(pts.length*density),m=w.seg(sides),spine=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],p[2])),false,'centripetal'),size=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[3],p[4],0)),false,'catmullrom',.5)
 const P:number[]=[],U:number[]=[],C:number[]=[],I:number[]=[],B0=new THREE.Vector3(...ref),N=new THREE.Vector3(),B=new THREE.Vector3(),q=new THREE.Vector3(),c=new THREE.Color()
 for(let i=0;i<=n;i++){const t=i/n,o=spine.getPoint(t),T=spine.getTangent(t),r=size.getPoint(t),ry=Math.max(.0005,r.x),rz=Math.max(.0005,r.y);N.crossVectors(B0,T).normalize();B.crossVectors(T,N)
  for(let j=0;j<=m;j++){const a=j/m*TAU;q.copy(o).addScaledVector(N,Math.cos(a)*ry).addScaledVector(B,Math.sin(a)*rz);P.push(q.x,q.y,q.z);U.push(t,j/m);if(tint){c.set(tint(t,j/m,q));C.push(c.r,c.g,c.b)}
   if(i<n&&j<m){const k=i*(m+1)+j;I.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1)}}}
 for(const [ring,flip] of [[0,false],[n,true]] as const){const o=spine.getPoint(ring/n),k=P.length/3,s=ring*(m+1);P.push(o.x,o.y,o.z);U.push(ring/n,.5);if(tint)C.push(C[s*3]!,C[s*3+1]!,C[s*3+2]!);for(let j=0;j<m;j++)flip?I.push(k,s+j,s+j+1):I.push(k,s+j+1,s+j)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(tint)g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals()
 const a=g.getAttribute('normal');for(let i=0;i<=n;i++){const s=i*(m+1),e=s+m;q.set(a.getX(s)+a.getX(e),a.getY(s)+a.getY(e),a.getZ(s)+a.getZ(e)).normalize();a.setXYZ(s,q.x,q.y,q.z);a.setXYZ(e,q.x,q.y,q.z)}return g
}
const loft=(w:World,pts:readonly S5[],mat:THREE.Material,parent?:THREE.Object3D,tint?:Tint,sides=18,ref:V3=[0,0,1])=>w.add(loftGeometry(w,pts,tint,sides,ref),mat,[0,0,0],parent)
/** Same loft in other poses: blended on the GPU as morph targets, so flesh bends instead of hinging. */
function posed(w:World,poses:readonly (readonly S5[])[],mat:THREE.Material,parent?:THREE.Object3D,tint?:Tint,sides=18,ref:V3=[0,0,1]){const g=loftGeometry(w,poses[0]!,tint,sides,ref),rest=poses.slice(1).map(p=>loftGeometry(w,p,undefined,sides,ref));g.morphAttributes.position=rest.map(r=>r.getAttribute('position') as THREE.BufferAttribute);g.morphAttributes.normal=rest.map(r=>r.getAttribute('normal') as THREE.BufferAttribute);return w.add(g,mat,[0,0,0],parent)}
type Limb={a:THREE.Vector3;b:THREE.Vector3;ra:number;rb:number;ca?:number;cb?:number}
/** Thousands of tapered twigs in one mesh: trees, coral, vines. */
function limbs(list:readonly Limb[],sides:number,mat:THREE.Material,w:World,parent?:THREE.Object3D){
 const P:number[]=[],N:number[]=[],U:number[]=[],C:number[]=[],I:number[]=[],T=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),n=new THREE.Vector3(),c=new THREE.Color()
 for(const l of list){T.subVectors(l.b,l.a);const len=T.length();T.normalize();X.set(Math.abs(T.y)>.9?1:0,Math.abs(T.y)>.9?0:1,0).cross(T).normalize();Y.crossVectors(T,X);const s=P.length/3
  for(let r=0;r<2;r++){const o=r?l.b:l.a,k=r?l.rb:l.ra;c.set((r?l.cb:l.ca)??0xffffff);for(let j=0;j<=sides;j++){const a=j/sides*TAU;n.copy(X).multiplyScalar(Math.cos(a)).addScaledVector(Y,Math.sin(a));P.push(o.x+n.x*k,o.y+n.y*k,o.z+n.z*k);N.push(n.x,n.y,n.z);U.push(j/sides,r*len);C.push(c.r,c.g,c.b)}}
  P.push(l.b.x+T.x*l.rb,l.b.y+T.y*l.rb,l.b.z+T.z*l.rb);N.push(T.x,T.y,T.z);U.push(.5,len);C.push(c.r,c.g,c.b);for(let j=0;j<sides;j++){const k=s+j,e=k+sides+1;I.push(k,k+1,e,k+1,e+1,e,e,e+1,s+2*(sides+1))}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return w.add(g,mat,[0,0,0],parent)
}
/** Weathered boulder: a ball cut by random fracture planes, then roughened. */
function rockGeometry(w:World,s:number,rough=.05,detail=30,cuts=13){
 const g=new THREE.SphereGeometry(1,w.seg(detail),w.seg(Math.round(detail*.65))),p=g.getAttribute('position'),d=new THREE.Vector3(),planes=Array.from({length:cuts},(_,i)=>{const y=hash(i,s,1)*2-1,a=hash(i,s,2)*TAU,r=Math.sqrt(1-y*y);return{n:new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r),d:.66+hash(i,s,3)*.3}})
 for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i).normalize();let r=1;for(const q of planes){const k=d.dot(q.n);if(k>.05)r=Math.min(r,q.d/k)}r*=1+rough*(noise(d.x*3+s,d.y*3)+noise(d.y*3,d.z*3+s)+.6*noise(d.z*9+s,d.x*9+d.y*5));p.setXYZ(i,d.x*r,d.y*r,d.z*r)}
 g.computeVertexNormals();const n=g.getAttribute('normal'),m=w.seg(detail)+1;for(let i=0;i<p.count;i+=m){const e=i+m-1;d.set(n.getX(i)+n.getX(e),n.getY(i)+n.getY(e),n.getZ(i)+n.getZ(e)).normalize();n.setXYZ(i,d.x,d.y,d.z);n.setXYZ(e,d.x,d.y,d.z)}return g
}
/** sRGB hex as a linear GLSL literal. */
const gl=(hex:number,k=1)=>{const c=new THREE.Color(hex).multiplyScalar(k);return`vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`}
const NOISE='float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n1(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*n1(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}'
/** Painted-light surface (skies, shafts, water, screens). `body` sets vec4 o from uv q, world position W and time t; linear HDR. */
function shade(w:World,geo:THREE.BufferGeometry,body:string,pos:V3,o:{parent?:THREE.Object3D;rot?:V3;add?:boolean;opaque?:boolean;order?:number;lib?:string;uniforms?:Record<string,{value:unknown}>}={}){
 const clock={value:0};w.clocks.push(clock);const m=new THREE.ShaderMaterial({transparent:!o.opaque,depthWrite:!!o.opaque,side:THREE.DoubleSide,/* light and far backdrops add no ink of their own */...(o.add||!o.opaque&&(o.order??0)<0?{blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:o.add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}:{}),uniforms:{t:clock,...o.uniforms},vertexShader:'varying vec2 q;varying vec3 W;void main(){q=uv;vec4 p=modelMatrix*vec4(position,1.);W=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec2 q;varying vec3 W;uniform float t;${Object.entries(o.uniforms??{}).map(([k,v])=>`uniform ${typeof v.value==='number'?'float':v.value instanceof THREE.Texture?'sampler2D':v.value instanceof THREE.Vector2?'vec2':'vec3'} ${k};`).join('')}${NOISE}${o.lib??''}void main(){vec4 o=vec4(0.);${body}gl_FragColor=o;${o.opaque&&(o.order??0)<-7?'gl_FragColor.a=0.;':''}}`})
 const mesh=w.add(geo,m,pos,o.parent,o.rot);mesh.castShadow=mesh.receiveShadow=false;mesh.renderOrder=o.order??0;return mesh
}
/** Extend a stock physical material: `vert` may bend `transformed` (world scale W0 at hand), `frag` may tint `outgoingLight`/`diffuseColor`. */
function patch<M extends THREE.Material>(w:World,m:M,vert:string,frag='',late=''){
 const clock={value:0};w.clocks.push(clock);m.onBeforeCompile=s=>{s.uniforms.uT=clock
  s.vertexShader='uniform float uT;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvec3 O=vec3(modelMatrix[3]);\n#ifdef USE_INSTANCING\nO=(modelMatrix*instanceMatrix[3]).xyz;\n#endif\n${vert}\nvec4 q0=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq0=instanceMatrix*q0;\n#endif\nvP=(modelMatrix*q0).xyz;`)
  s.fragmentShader=`uniform float uT;varying vec3 vP;${NOISE}\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+frag).replace('#include <opaque_fragment>',late+'\n#include <opaque_fragment>')}
 m.customProgramCacheKey=()=>vert+frag+late;return m
}
const CAUSTIC='{float a=n1(vP.xz*1.5+vP.y*.5+uT*.32),b=n1(vP.zx*1.6-vP.y*.4-uT*.27+7.),c=pow(clamp(1.-abs(a-b)*3.2,0.,1.),3.);outgoingLight*=mix(1.,.62+1.9*c,smoothstep(16.,4.,-vP.z+2.));}'
const hue=(a:number,b:number,t:number)=>new THREE.Color(a).lerp(new THREE.Color(b),clamp(t))
/** A green turtle: scute-painted shell, scaled skin, flexing flippers. Nose along +x. */
function turtle(w:World){
 const root=w.group(),g=w.group(root)
 const centres:[number,number][]=[[.70,0],[.34,0],[-.04,0],[-.42,0],[-.76,0]];for(const s of [-1,1])for(const x of [.52,.14,-.27,-.62])centres.push([x,s*(.47-.06*Math.abs(x+.05))])
 const rim=Array.from({length:26},(_,i)=>{const a=(i+.5)/26*TAU;return[Math.cos(a)*.95,Math.sin(a)*.78] as [number,number]})
 const shellMap=w.paint(384,384,(u,v)=>{
  const x=u*2-1,z=v*2-1,edge=Math.hypot(x,z/.80),list=edge>.855?rim:centres;let d1=9,d2=9,cx=0,cz=0,id=0
  list.forEach(([a,b],i)=>{const d=Math.hypot((x-a)*(edge>.855?1:1.05),(z-b)*.92);if(d<d1){d2=d1;d1=d;cx=a;cz=b;id=i}else if(d<d2)d2=d})
  const ang=Math.atan2(z-cz,x-cx+.09),ray=.5+.5*noise(ang*4.2+id*7,d1*2+id,3),fine=noise(ang*13+id,d1*9,5)
  let c=mixRGB(rgb(0x4a2c12),rgb(0xc98a35),smooth(.32,.78,ray+.22*fine)*.95);c=mixRGB(c,rgb(0x6d7a38),.28*(.5+.5*noise(x*4,z*4,9)))
  const seam=smooth(.055,.012,d2-d1);return mixRGB(mixRGB(c,rgb(0x20120a),smooth(.14,.05,d2-d1)*.6),rgb(0xd8bd7c),seam*.8)})
 const shell=new THREE.SphereGeometry(1,w.seg(64),w.seg(40)),p=shell.getAttribute('position'),uv=shell.getAttribute('uv')
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),taper=1+.16*x-.10*x*x,keel=y>0?.035*Math.exp(-((z*8)**2))*y:0;uv.setXY(i,x*.5+.5,z*.5+.5);p.setXYZ(i,x*1.02,(y>0?Math.pow(y,.82)*.46*(1-.12*x)+keel:y*.13)+.03*Math.abs(z)**3,z*.80*taper)}
 shell.computeVertexNormals();w.add(shell,patch(w,w.mat(0xffffff,{map:shellMap,roughness:.34,clearcoat:.55,clearcoatRoughness:.25}).clone(),'','',CAUSTIC),[0,.02,0],g)
 const belly=new THREE.SphereGeometry(1,w.seg(40),w.seg(20));belly.scale(.93,.17,.66);w.add(belly,w.mat(0xe9d9a4,{roughness:.55,grain:'leather',grainScale:2}),[-.02,-.06,0],g)
 const scale=(x:number,y:number,k:number)=>{const c=cells(x*k,y*k,3);return smooth(.07,.2,c.edge)*(.8+.4*c.id)}
 const skin=(freq:number):Tint=>(u,v,q)=>{const under=smooth(.02,-.10,q.y+(freq>9?.3:0)),s=scale(q.x+q.y*.4,q.z+q.y*.6,freq);return hue(0xd9cf95,0x3e4a2c,s*.92).lerp(new THREE.Color(0xe8dcaa),under*.75)}
 const hide=patch(w,w.mat(0xffffff,{vertexColors:true,roughness:.42,clearcoat:.4,clearcoatRoughness:.35}).clone(),'','',CAUSTIC)
 const head=w.group(g,.72,.0,0);loft(w,[[-.15,-.02,0,.21,.24],[.12,.03,0,.20,.21],[.38,.09,0,.235,.215],[.62,.09,0,.215,.19],[.80,.05,0,.14,.13],[.90,-.02,0,.07,.07],[.91,-.06,0,.01,.01]],hide,head,skin(9),30)
 const eye=w.mat(0x0a0806,{roughness:.05,clearcoat:1}),lid=w.mat(0xb9b27a,{roughness:.5})
 for(const s of [-1,1]){w.ball(.078,lid,[.60,.135,s*.142],head,18).scale.set(1.2,1,.7);w.ball(.062,eye,[.61,.133,s*.168],head,18).scale.set(1,1,.8);w.ball(.011,w.mat(0xffffff,{glow:1.4}),[.632,.162,s*.210],head,8)}
 w.tube([[.88,-.025,.075],[.74,-.03,.155],[.55,-.02,.20]],.008,w.mat(0x231c10),head);w.tube([[.88,-.025,-.075],[.74,-.03,-.155],[.55,-.02,-.20]],.008,w.mat(0x231c10),head)
 const wing=(lift:number,sweep:number):S5[]=>[[.50,-.04,.42,.13,.10],[.66,-.02+lift*.10,.72,.20,.085],[.68+sweep*.2,lift*.30,1.02,.235,.06],[.50+sweep*.4,lift*.58,1.38,.205,.042],[.20+sweep*.55,lift*.80,1.70,.13,.026],[-.10+sweep*.6,lift*.92,1.92,.03,.008]]
 const flippers:THREE.Mesh[]=[],paddles:THREE.Object3D[]=[]
 for(const s of [-1,1]){const side=w.group(g);side.scale.z=s;flippers.push(posed(w,[wing(0,0),wing(1.05,.15),wing(-.95,.35)],hide,side,skin(8),22,[0,1,0]))
  const back=w.group(side,-.78,-.05,.34);loft(w,[[.05,0,-.04,.10,.08],[-.16,-.01,.16,.15,.05],[-.38,-.02,.32,.14,.03],[-.54,-.02,.40,.03,.01]],hide,back,skin(10),16,[0,1,0]);paddles.push(back)}
 loft(w,[[-.85,-.05,0,.09,.12],[-1.02,-.06,0,.05,.06],[-1.14,-.07,0,.01,.01]],hide,g,skin(12),12)
 return{root,pose(t:number,rate=1.45){const a=t*rate,s=Math.sin(a);for(const f of flippers){f.morphTargetInfluences![0]=Math.max(0,s);f.morphTargetInfluences![1]=Math.max(0,-s)}g.position.y=-.10*Math.sin(a-.5);g.rotation.z=.05*Math.cos(a-.3);head.rotation.z=-.07*Math.cos(a-.6)+.04*Math.sin(t*.5);head.rotation.y=.10*Math.sin(t*.43);paddles.forEach((b,i)=>{b.rotation.y=.16*Math.sin(a*.5+i*2.4);b.rotation.x=.12*Math.sin(a*.5+i)})}}
}
/** One draw for a whole school; bodies undulate in the vertex shader. */
function fishGeometry(w:World,paint:(x:number,y:number)=>THREE.ColorRepresentation,deep=.21,/** far shoals carry half the facets */lean=false){
 const t:Tint=(u,v,q)=>paint(q.x,q.y),fin=(pts:readonly S5[])=>loftGeometry(w,pts,t,lean?4:6,[0,0,1],lean?1:2)
 const parts=[loftGeometry(w,[[.50,0,0,.012,.012],[.40,.005,0,deep*.55,.05],[.20,.01,0,deep,.085],[-.05,.01,0,deep*.92,.075],[-.28,0,0,deep*.42,.035],[-.40,0,0,deep*.22,.015]],t,lean?10:12,[0,0,1],lean?2:3),
  fin([[-.37,.02,0,.03,.008],[-.50,.13,0,.05,.006],[-.62,.21,0,.012,.002]]),fin([[-.37,-.02,0,.03,.008],[-.50,-.13,0,.05,.006],[-.62,-.21,0,.012,.002]]),fin([[.18,deep*.9,0,.03,.01],[-.02,deep*1.28,0,.075,.008],[-.24,deep*.9,0,.02,.003]]),fin([[.0,-deep*.8,0,.02,.008],[-.10,-deep*1.2,0,.05,.006],[-.26,-deep*.8,0,.012,.002]])]
 const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g
}
const eyed=(base:(x:number,y:number)=>THREE.Color)=>(x:number,y:number)=>{const d=Math.hypot(x-.37,y-.035);return d<.03?new THREE.Color(0x050505):d<.045?new THREE.Color(0xfff2c0):base(x,y)}
type Swim=(i:number,t:number,o:THREE.Object3D)=>void
function school(w:World,count:number,geo:THREE.BufferGeometry,swim:Swim,colors?:readonly number[]){
 const m=patch(w,w.mat(0xffffff,{vertexColors:true,roughness:.32,clearcoat:.5,side:THREE.DoubleSide}).clone(),'transformed.z+=sin(uT*7.+O.x*5.+O.y*9.-position.x*5.)*.07*(.55-position.x);')
 const mesh=w.scatter(count,geo,m,(o,i)=>colors?colors[i%colors.length]:undefined),o=new THREE.Object3D();mesh.castShadow=false
 return(t:number)=>{for(let i=0;i<count;i++){swim(i,t,o);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)}mesh.instanceMatrix.needsUpdate=true}
}
/** Follow a parametric path, nose first. */
const follow=(path:(t:number)=>V3,scale:number):Swim=>{const a=new THREE.Vector3(),b=new THREE.Vector3();return(_,t,o)=>{a.set(...path(t));b.set(...path(t+.05)).sub(a);o.position.copy(a);o.rotation.set(0,Math.atan2(-b.z,b.x),Math.atan2(b.y,Math.hypot(b.x,b.z)),'YZX');o.scale.setScalar(scale)}}
/** Collects coral colonies, then emits each construction once. */
function garden(w:World){
 const twigs:Limb[]=[],R=w.rand,V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
 const staghorn=(x:number,y:number,z:number,s:number,base:number,tip:number,n=9)=>{const grow=(a:THREE.Vector3,d:THREE.Vector3,len:number,r:number,k:number)=>{const b=a.clone().addScaledVector(d,len);twigs.push({a,b,ra:r,rb:r*.8,ca:hue(base,tip,(3-k)/3.6).getHex(),cb:hue(base,tip,(4-k)/3.4).getHex()});if(k<=0)return;const m=k>1?2:1+Math.round(R());for(let i=0;i<m;i++)grow(b,d.clone().add(V((R()-.5)*1.25,R()*.55,(R()-.5)*1.25)).normalize(),len*(.72+R()*.2),r*.78,k-1)}
  for(let i=0;i<n;i++){const a=i/n*TAU+R(),k=.25+.6*R();grow(V(x+Math.cos(a)*.10*s,y,z+Math.sin(a)*.10*s),V(Math.cos(a)*k,1,Math.sin(a)*k).normalize(),.30*s,.055*s,3)}}
 const fan=(x:number,y:number,z:number,s:number,color:number,tip:number,yaw=0)=>{const c=Math.cos(yaw),q=Math.sin(yaw),at=(u:number,v:number)=>V(x+u*c*s,y+v*s,z+u*q*s+.05*s*Math.sin(u*5));const grow=(u:number,v:number,a:number,len:number,r:number,k:number)=>{const u2=u+Math.sin(a)*len,v2=v+Math.cos(a)*len;twigs.push({a:at(u,v),b:at(u2,v2),ra:r*s,rb:r*s*.8,ca:hue(color,tip,1-k/6).getHex(),cb:hue(color,tip,1.1-k/6).getHex()});if(k<=0)return;for(const d of [-1,1])if(k>1||R()<.8)grow(u2,v2,a*.93+d*(.22+R()*.26),len*(.80+R()*.16),r*.74,k-1)};grow(0,0,0,.24,.034,w.mobile?5:6)}
 const reefMat=(o:Parameters<World['mat']>[1])=>patch(w,w.mat(0xffffff,{vertexColors:true,roughness:.75,...o}).clone(),'','',CAUSTIC)
 const brain=(x:number,y:number,z:number,s:number,a:number,b:number)=>{const g=new THREE.SphereGeometry(1,w.seg(72),w.seg(44),0,TAU,0,Math.PI*.62),p=g.getAttribute('position'),c=new Float32Array(p.count*3),d=new THREE.Vector3();for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i);const r=ridge(d.x*4+d.y*1.3+x,d.z*4-d.y*1.1,2,4),k=smooth(.55,.92,r);hue(a,b,k).toArray(c,i*3);d.multiplyScalar(1+.055*k);p.setXYZ(i,d.x,d.y*.8,d.z)}g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();const m=w.add(g,reefMat({}),[x,y,z]);m.scale.setScalar(s);return m}
 const tubes=(x:number,y:number,z:number,s:number,color:number,n=6)=>{const prof=[[.10,0],[.12,.3],[.15,.75],[.17,.96],[.155,1.0],[.125,.93],[.10,.6],[.001,.45]].map(([r,h])=>new THREE.Vector2(r!,h!)),g=new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(24),w.seg(18));w.scatter(n,g,patch(w,w.mat(color,{roughness:.7,grain:'leather',grainScale:2,side:THREE.DoubleSide}).clone(),'transformed.xz*=1.+.10*sin(position.y*18.);','',CAUSTIC),(o,i)=>{const a=i*2.4,r=.15*Math.sqrt(i)*s;o.position.set(x+Math.cos(a)*r,y-.05,z+Math.sin(a)*r);o.rotation.set(Math.sin(a)*.26,0,-Math.cos(a)*.26);o.scale.set(s,s*(.75+R()*.8),s)})}
 const anemone=(x:number,y:number,z:number,s:number)=>{const g=new THREE.CylinderGeometry(.028,.040,1,w.seg(8),w.seg(9));g.translate(0,.5,0);const tip=new THREE.SphereGeometry(.05,8,6);tip.translate(0,1,0);const geo=mergeGeometries([g,tip]);g.dispose();tip.dispose();const m=patch(w,w.mat(0xffc9a8,{roughness:.35,clearcoat:.5}).clone(),'{float k=position.y*position.y;transformed.x+=k*.34*sin(uT*1.3+O.x*6.+O.z*4.);transformed.z+=k*.28*sin(uT*1.07+O.z*7.);}','',CAUSTIC)
  const mound=new THREE.SphereGeometry(1,w.seg(24),w.seg(14));w.add(mound,w.mat(0x7d3f5b,{roughness:.6}),[x,y,z]).scale.set(.34*s,.16*s,.34*s);w.scatter(w.mobile?90:150,geo,m,(o,i)=>{const r=Math.sqrt((i+.5)/150),a=i*2.39996;o.position.set(x+Math.cos(a)*r*.33*s,y+(.13-.10*r*r)*s,z+Math.sin(a)*r*.33*s);o.rotation.set(Math.sin(a)*r*1.05,0,-Math.cos(a)*r*1.05);o.scale.setScalar(s*(.30+R()*.10));return hue(0xffd9b0,0xff9f9a,R()*.8)})}
 const plates=(x:number,y:number,z:number,s:number,a:number,b:number)=>{const g=new THREE.CylinderGeometry(1,.25,.16,w.seg(64),1),p=g.getAttribute('position'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const px=p.getX(i),pz=p.getZ(i),r=Math.hypot(px,pz),q=1+.10*noise(Math.atan2(pz,px)*2.2,3);p.setXYZ(i,px*q,p.getY(i)+.10*r,pz*q);hue(a,b,p.getY(i)>.1?r*.9:.1).toArray(c,i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();const m=reefMat({grain:'soil',grainScale:3});w.scatter(4,g,m,(o,i)=>{o.position.set(x+(R()-.5)*.35*s,y+i*.20*s,z-i*.12*s);o.rotation.set((R()-.3)*.18,R()*6,(R()-.5)*.18);o.scale.set(s*(.80-i*.11),s,s*(.80-i*.11))})}
 const rocks=(list:readonly (readonly [number,number,number,number,number,number])[])=>{const g=rockGeometry(w,7,.09,40,16),p=g.getAttribute('position'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=.5+.5*fbm(p.getX(i)*3,p.getZ(i)*3+p.getY(i),3,6);hue(0x343c42,k>.60?0x8a5563:0x7d805c,smooth(.35,.8,k)).toArray(c,i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));w.scatter(list.length,g,reefMat({grain:'soil',grainScale:3,grainDepth:1.5,roughness:.9}),(o,i)=>{const r=list[i]!;o.position.set(r[0],r[1],r[2]);o.scale.set(r[3],r[4],r[5]);o.rotation.y=i*1.9})}
 const grass=(n:number,x:number,z:number,sx:number,sz:number,h:number)=>{const g=new THREE.PlaneGeometry(.07,1,1,w.seg(10));g.translate(0,.5,0);const p=g.getAttribute('position');for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1-p.getY(i)**2*.85));w.scatter(n,g,patch(w,w.mat(0x6fa24a,{roughness:.5,side:THREE.DoubleSide}).clone(),'{float k=position.y*position.y;transformed.x+=k*(.24*sin(uT*1.1+O.x*2.+O.z)+.1);transformed.z+=k*.12*sin(uT*1.6+O.x*5.);}','',CAUSTIC),o=>{o.position.set(x+(R()-.5)*sx,floor(o.position.x,z),z+(R()-.5)*sz);o.position.y=floor(o.position.x,o.position.z)-.02;o.rotation.y=(R()-.5)*1.4;o.scale.set(1,h*(.5+R()*.8),1);return hue(0x8dbf52,0xe6e27c,R())})}
 return{staghorn,fan,brain,tubes,anemone,plates,rocks,grass,finish(){limbs(twigs,w.mobile?5:7,patch(w,w.mat(0xffffff,{vertexColors:true,roughness:.62,clearcoat:.15}).clone(),'','',CAUSTIC),w)}}
}
const floor=(x:number,z:number)=>.10*Math.sin(x*.7+z*.3)+.035*Math.sin(z*7+Math.sin(x*1.4)*1.6+x*.8)+.20*noise(x*.35,z*.35,8)-.05
function water(w:World,wide:boolean){
 ink(w.terrain(wide?44:18,26,120,(x,z)=>floor(x,z-7),patch(w,w.mat(0xd9c79c,{roughness:.95,grain:'soil',grainScale:12,grainDepth:.5}).clone(),'','',CAUSTIC),[0,0,-7]),wide?pool(-.1,-.5,10.2,5.5,.6):pool(0,.2,2.3,4))
 shade(w,new THREE.PlaneGeometry(90,60),`vec2 p=W.xz*vec2(.55,.8);float a=fb(p*.6+t*.12),b=fb(p*.65-t*.1+4.);float l=pow(clamp(1.-abs(a-b)*4.,0.,1.),4.);float d=length((W.xz-vec2(${wide?'5.':'-1.5'},-9.))*vec2(${wide?'.55':'1.'},.55));float sun=exp(-d*d*.030);o=vec4(mix(${gl(0x2a9fbd,.9)},${gl(0xcffff0,2.1)},sun*(.35+.9*l)),clamp(.10+sun*1.2+l*.30,0.,1.)*smoothstep(-34.,-8.,W.z));`,[0,8.3,-14],{rot:[Math.PI/2,0,0],order:-3})
 const rays=(z:number,width:number,height:number,k:number,order:number)=>shade(w,new THREE.PlaneGeometry(width,height),`vec2 d=(q-vec2(${wide?'.66':'.30'},1.35))*vec2(${(width/height).toFixed(2)},1.);float a=atan(d.x,-d.y);float r=smoothstep(.30,.85,n1(vec2(a*${wide?'9.':'11.'}+t*.05,t*.13)))*(.45+.55*n1(vec2(a*34.,t*.21)));o=vec4(${gl(0x9ff0e0,1)}*r*smoothstep(0.,.55,q.y)*smoothstep(1.,.80,q.y*.8)*smoothstep(0.,.12,q.x)*smoothstep(1.,.88,q.x)*${k.toFixed(2)},1.);`,[0,height/2-.4,z],{add:true,order})
 rays(-4,wide?30:12,wide?9:10,wide?.42:.62,2);rays(2.2,wide?22:7,wide?7:7.2,wide?.16:.22,7)
 w.motes(wide?160:110,{box:[wide?18:5,6.4,6],center:[0,3.2,1],size:.035,color:0xc8fff0,power:1.1,flow:[.05,.03,.02],opacity:.55})
}
const anthias=(w:World)=>fishGeometry(w,eyed((x,y)=>hue(0xff7a2e,0xffc36a,smooth(.02,-.14,y)).lerp(new THREE.Color(0xd94fa0),smooth(-.24,-.5,x)*.8)))
const fusilier=(w:World)=>fishGeometry(w,eyed((x,y)=>hue(0xd4e6ea,0x2f7fae,smooth(-.02,.10,y)).lerp(new THREE.Color(0xffd84a),smooth(.03,.0,Math.abs(y-.035))*.9)),.15,true)
/** Hero: a green turtle rises through sun shafts above a coral garden. */
function rise(w:World){
 water(w,false);const c=garden(w)
 c.rocks([[-1.45,.12,.4,.95,.75,.8],[1.25,.2,-.5,.92,1.0,.85],[-.35,.02,-2.4,1.4,.95,.8],[1.75,.1,-4,1.2,1.4,1.1],[-1.9,.2,-4.4,1.2,1.7,1.1],[.55,-.05,1.6,.62,.36,.5]])
 c.staghorn(-1.08,.72,.65,1.05,0xb2472d,0xffc79a,8);c.staghorn(1.05,.2,1.35,.62,0x7d4fa6,0xf0d4ff,7);c.staghorn(-.2,.85,-2.2,1.1,0x2d8f8a,0xc9ffe2,7);c.fan(1.22,.98,-.45,1.02,0x8a1f4d,0xff6f86,.25);c.fan(-1.5,1.0,-2.9,1.35,0x6a2a7a,0xd583d8,-.3)
 c.brain(-.42,.12,1.75,.40,0x5d6b31,0xd7cf74);c.tubes(-.90,.05,1.75,.62,0xe8a33a,5);c.anemone(.42,.26,1.95,1.05);c.plates(1.25,.75,.1,.75,0x9a6a3c,0xf0cf8f);c.grass(46,-2.2,-1.6,1.6,1.2,1.1);c.grass(30,2.1,-2,1.2,1,1.2);c.finish()
 const hero=turtle(w);hero.root.scale.setScalar(.84);hero.root.rotation.order='YZX'
 const g1=anthias(w),swim=school(w,w.mobile?16:26,g1,(i,t,o)=>{const a=hash(i,1),b=hash(i,2),c2=hash(i,3);follow(s=>[.75+(a-.5)*1.7+.32*Math.sin(s*.5+a*9),1.62+b*1.05+.12*Math.sin(s*.8+b*20)-a*.3,-1.2+c2*1.6+.3*Math.cos(s*.45+a*9)],.17+.08*c2)(i,t,o)})
 const far=school(w,w.mobile?34:60,fusilier(w),(i,t,o)=>{const a=hash(i,5),b=hash(i,6),c2=hash(i,7);follow(s=>{const k=s*.16+a*1.15;return[Math.sin(k)*2.9+(b-.5)*.8,4.75+.55*Math.sin(k*2+.7)+(b-.5)*.75,-5.5+Math.cos(k)*1.7+(c2-.5)*.9]},.30)(i,t,o)})
 const clown=fishGeometry(w,eyed(x=>{const band=Math.min(Math.abs(x-.26),Math.abs(x+.02),Math.abs(x+.30));return new THREE.Color(band<.045?0xffffff:band<.065?0x140a06:0xff6a12)}),.2),pair=school(w,2,clown,(i,t,o)=>follow(s=>[.42+.30*Math.sin(s*.7+i*2.6),.74+i*.17+.05*Math.sin(s*1.3+i),2.12+.22*Math.cos(s*.7+i*2.6)],.24-.05*i)(i,t,o))
 w.motes(26,{box:[.5,5,.4],center:[-1.55,3.2,.9],size:.075,color:0xdffcff,power:1.6,flow:[0,.62,0],wobble:.06,opacity:.75})
 return(t:number)=>{hero.pose(t);hero.root.position.set(.10+.13*Math.sin(t*.33),3.62+.10*Math.sin(t*.27+1),.4+.15*Math.cos(t*.3));hero.root.rotation.set(-1.02+.07*Math.sin(t*.37),Math.PI+.50+.06*Math.sin(t*.29),.40+.03*Math.sin(t*.41));swim(t);far(t);pair(t)}
}
/** Giant manta: one continuous blended wing with GPU-morphed strokes. */
function manta(w:World){
 const g=w.group(),nx=w.seg(64),nc=w.seg(20),pose=(lift:number,lag:number)=>{const P:number[]=[],U:number[]=[],C:number[]=[],I:number[]=[]
  for(const side of [1,-1]){const base=P.length/3;for(let i=0;i<=nx;i++)for(let j=0;j<=nc;j++){const s=i/nx*2-1,a=Math.abs(s),c=j/nc,le=.92-1.15*Math.pow(a,1.7)+.10*smooth(.16,.05,a),te0=-.62+.25*Math.sin(a*Math.PI*.8)-.70*Math.pow(a,3.2),te=te0+(le-.02-te0)*Math.pow(a,7),x=le+(te-le)*c,thick=.006+(.24*Math.exp(-((a*3.2)**2))+.06*(1-a))*Math.pow(Math.sin(Math.PI*Math.pow(c,.62)),.8),z=s*2.05
    const y=lift*(a**1.8)*.95+lag*(a**3.2)*.55+side*thick*(side>0?1:.7);P.push(x,y,z);U.push(i/nx,c)
    const n=fbm(x*2.2,z*2.2,4,3),patchy=smooth(.10,.03,Math.abs(x-.38+.30*a+.05*n))*smooth(.62,.35,a)*smooth(.10,.20,a),col=side>0?hue(0x1c2c3a,0x33495a,.5+n).lerp(new THREE.Color(0xe4eef0),patchy*.85):hue(0xf0f4f0,0x8fa0a8,smooth(.55,.98,a)+smooth(.85,1,c)*.7);if(side<0&&Math.abs(z)<.34&&a>.05)for(let k=0;k<5;k++)if(Math.abs(x-.42+k*.13)<.012)col.set(0x3a474f);C.push(col.r,col.g,col.b);if(i<nx&&j<nc){const k=base+i*(nc+1)+j;side>0?I.push(k,k+1,k+nc+1,k+1,k+nc+2,k+nc+1):I.push(k,k+nc+1,k+1,k+1,k+nc+1,k+nc+2)}}}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));o.setAttribute('color',new THREE.Float32BufferAttribute(C,3));o.setIndex(I);o.computeVertexNormals();return o}
 const geo=pose(.05,0),up=pose(1,-.35),down=pose(-.75,.5);geo.morphAttributes.position=[up,down].map(x=>x.getAttribute('position') as THREE.BufferAttribute);geo.morphAttributes.normal=[up,down].map(x=>x.getAttribute('normal') as THREE.BufferAttribute)
 const wing=w.add(geo,patch(w,w.mat(0xffffff,{vertexColors:true,roughness:.42,clearcoat:.35,clearcoatRoughness:.4,side:THREE.DoubleSide}).clone(),'','',CAUSTIC),[0,0,0],g),skin=w.mat(0x22323f,{roughness:.45,clearcoat:.3})
 for(const s of [-1,1]){loft(w,[[.84,.02,s*.24,.09,.05],[1.06,-.01,s*.27,.075,.035],[1.22,-.05,s*.22,.05,.02],[1.28,-.08,s*.17,.01,.005]],skin,g,undefined,12);w.ball(.045,w.mat(0x07090b,{roughness:.05,clearcoat:1}),[.80,.03,s*.335],g,16);w.ball(.012,w.mat(0xffffff,{glow:2}),[.825,.055,s*.372],g,8)}
 const tail=posed(w,[[[-.58,.02,0,.045,.045],[-1.2,.02,0,.025,.025],[-1.9,0,0,.014,.014],[-2.5,-.03,0,.004,.004]],[[-.58,.02,0,.045,.045],[-1.2,.02,.12,.025,.025],[-1.9,.05,.10,.014,.014],[-2.5,.02,-.18,.004,.004]]],skin,g,undefined,8);loft(w,[[-.55,.10,0,.05,.012],[-.68,.17,0,.035,.008],[-.76,.18,0,.006,.003]],skin,g,undefined,8)
 return{g,pose(t:number){const s=Math.sin(t*1.05);wing.morphTargetInfluences![0]=Math.max(0,s);wing.morphTargetInfluences![1]=Math.max(0,-s);tail.morphTargetInfluences![0]=Math.sin(t*.8)}}
}
/** Wide: a manta crosses the reef wall while a school wheels around the light. */
function reef(w:World){
 water(w,true);const c=garden(w)
 c.rocks([[-6.95,.2,-.6,1.4,1.2,1.2],[-5.2,-.05,.6,1.1,.55,.8],[-2.6,.0,-2,1.8,.8,1.1],[.6,-.1,.3,1.2,.42,.8],[3.1,.05,-1.2,1.4,.72,1],[6.2,.2,.1,1.5,.95,1.1],[7.4,.2,-1.8,1.4,1.5,1.2],[-7.9,.3,-4,1.8,1.9,1.6],[4.5,.4,-6,3,2.1,2],[-4,.3,-7,3,1.8,2]])
 c.fan(-7.1,1.05,-.1,1.25,0x8a1f4d,0xff7a86,.15);c.staghorn(-5.35,.38,.8,.95,0xb2472d,0xffcfa0,9);c.staghorn(-2.9,.62,-1.6,1.15,0x6a47a0,0xecd2ff,8);c.brain(-4.0,.02,1.35,.42,0x5d6b31,0xd7cf74);c.anemone(.35,.24,.75,1.25);c.staghorn(1.35,.22,.4,.6,0x2d8f8a,0xc9ffe2,8);c.tubes(2.75,.55,-.7,.75,0xe8a33a,7);c.plates(3.7,.45,-.5,.9,0x9a6a3c,0xf0cf8f);c.fan(6.4,.9,.35,1.2,0x8f4a14,0xffc35a,-.2);c.staghorn(5.4,.75,.55,.75,0xa8345a,0xffb9c4,8);c.brain(7.3,.3,1.0,.5,0x7a4a2a,0xe0b070)
 for(let i=0;i<9;i++){const x=[-7.9,-6.2,-3.4,-1.9,3.5,5.0,5.9,7.2,7.9][i]!,z=[-1,.1,-1.5,-2.2,-5.3,-5.2,.2,-1.5,-1.2][i]!,y=[1.1,.9,.68,.72,1.85,1.95,1.0,1.3,1.1][i]!;c.staghorn(x,y,z,.55+.35*hash(i,4),[0x8a3f2a,0x2d7f8a,0x7d4fa6][i%3]!,[0xffc79a,0xc9ffe2,0xf0d4ff][i%3]!,5)}
 c.grass(60,-1.0,-.6,2.6,1.4,.8);c.grass(46,4.7,-1.4,1.8,1.2,.9);c.grass(36,-6.4,-1.5,2,1,1);c.finish()
 const m=manta(w);m.g.scale.setScalar(.98);m.g.rotation.order='YZX';const hero=turtle(w);hero.root.scale.setScalar(.42);hero.root.rotation.order='YZX'
 const wheel=school(w,w.mobile?70:110,fusilier(w),(i,t,o)=>{const a=hash(i,5),b=hash(i,6),c2=hash(i,7);follow(s=>{const k=s*.24+a*TAU,r=1.75+.5*(b-.5);return[4.6+Math.sin(k)*r*1.25,2.55+Math.cos(k)*r*.55+(c2-.5)*.5,-2.6+Math.sin(k+.8)*1.1+(c2-.5)]},.27+.08*b)(i,t,o)})
 const reefers=school(w,w.mobile?22:40,anthias(w),(i,t,o)=>{const a=hash(i,1),b=hash(i,2),c2=hash(i,3),home=[-5.2,-2.7,1.4,5.9][i%4]!;follow(s=>[home+(a-.5)*2+.4*Math.sin(s*.5+a*9),1.0+b*.75+.1*Math.sin(s*.8+b*20),.1+c2*1.1+.3*Math.cos(s*.5+a*9)],.17+.07*c2)(i,t,o)})
 return(t:number)=>{m.pose(t);m.g.position.set(-2.3+.45*Math.sin(t*.21),2.45+.12*Math.sin(t*.4),.1);m.g.rotation.set(.50+.08*Math.sin(t*.35),-.42+.08*Math.sin(t*.21+1.5),.10+.05*Math.cos(t*.4));hero.pose(t,1.2);hero.root.position.set(1.75+.15*Math.sin(t*.3),2.75+.08*Math.sin(t*.33),-1.4);hero.root.rotation.set(.45,-.5,.18);wheel(t);reefers(t)}
}
export default {
 kind:'theme',id:'ocean',title:'Ocean',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,rise):createWorld(ctx,{...look,sky:{top:0x2f8fc0,horizon:0x0d4f86,ground:0x051d38,power:.95},fog:{color:0x0f5286,near:12,far:36},sun:{dir:[.6,1.6,.9],color:0xfff3d8,power:5.2,area:9.5},camera:{pos:[0,1.7,14],target:[0,1.92,0],fov:16.8,drift:.35},print:{air:.5,patch:[.5,.42,.60,.66]}},reef)
} satisfies ThemeAsset
