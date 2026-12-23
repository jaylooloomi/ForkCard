import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, hash, mixRGB, noise, ridge, rgb, smooth, TAU } from '../../kit/noise.ts'

const look:Look={
 shape:'arch',frame:{color:0xa9835a,rough:.30},
 sky:{top:0x141c44,horizon:0x2c4a66,ground:0x0c1220,power:.95},fog:{color:0x1c2c4c,near:11,far:46},
 sun:{dir:[-1.1,.95,.75],color:0xa9c2ff,power:2.7,area:4.6},ambient:.72,
 camera:{pos:[0,1.0,11],target:[0,2.75,0],fov:32,drift:.36},
 exposure:1.12,bloom:.75,tilt:.12,focusY:.45,vignette:.3,saturation:1.08,shadowTint:0x5c6c98,lightTint:0x948874
}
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
/** Collapse a hand-built prop into one draw per material. Groups marked `joint` keep moving on their own. */
function bake(root:THREE.Object3D){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map<THREE.Material,THREE.Mesh[]>()
 const walk=(o:THREE.Object3D)=>{if(o!==root&&o.userData.joint)return;if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!o.geometry.morphAttributes.position&&!(o.material instanceof THREE.ShaderMaterial)&&!o.userData.live){const m=o.material as THREE.Material;sets.set(m,[...(sets.get(m)??[]),o])}for(const c of o.children)walk(c)};walk(root)
 for(const [mat,list] of sets){if(list.length<2)continue
  const parts=list.map(o=>{const g=o.geometry as THREE.BufferGeometry,out=new THREE.BufferGeometry(),m=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),count=g.getAttribute('position').count,colored=(mat as THREE.MeshPhysicalMaterial).vertexColors
   for(const k of ['position','normal','uv'])out.setAttribute(k,(g.getAttribute(k)??new THREE.Float32BufferAttribute(new Float32Array(count*2),2)).clone() as THREE.BufferAttribute);if(colored)out.setAttribute('color',(g.getAttribute('color')??new THREE.Float32BufferAttribute(new Float32Array(count*3).fill(1),3)).clone() as THREE.BufferAttribute)
   const idx=g.index?Array.from(g.index.array):Array.from({length:count},(_,i)=>i);if(m.determinant()<0)for(let i=0;i<idx.length;i+=3){const t=idx[i]!;idx[i]=idx[i+1]!;idx[i+1]=t}out.setIndex(idx);out.applyMatrix4(m);return out})
  const merged=mergeGeometries(parts);for(const p of parts)p.dispose();const mesh=new THREE.Mesh(merged,mat);mesh.castShadow=list.some(o=>o.castShadow);mesh.receiveShadow=true;mesh.renderOrder=list[0]!.renderOrder;for(const o of list){o.removeFromParent();o.geometry.dispose()}root.add(mesh)}
 return root
}
const joint=<T extends THREE.Object3D>(o:T)=>{o.userData.joint=true;return o}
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
 const clock={value:0};w.clocks.push(clock);const m=new THREE.ShaderMaterial({transparent:!o.opaque,depthWrite:!!o.opaque,side:THREE.DoubleSide,blending:o.add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{t:clock,...o.uniforms},vertexShader:'varying vec2 q;varying vec3 W;void main(){q=uv;vec4 p=modelMatrix*vec4(position,1.);W=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec2 q;varying vec3 W;uniform float t;${Object.entries(o.uniforms??{}).map(([k,v])=>`uniform ${typeof v.value==='number'?'float':v.value instanceof THREE.Texture?'sampler2D':v.value instanceof THREE.Vector2?'vec2':'vec3'} ${k};`).join('')}${NOISE}${o.lib??''}void main(){vec4 o=vec4(0.);${body}gl_FragColor=o;}`})
 const mesh=w.add(geo,m,pos,o.parent,o.rot);mesh.castShadow=mesh.receiveShadow=false;mesh.renderOrder=o.order??0;return mesh
}
const hue=(a:number,b:number,t:number)=>new THREE.Color(a).lerp(new THREE.Color(b),clamp(t))
/** Far landform cut from haze: a horizon silhouette that lightens toward its foot. */
const ridgeCard=(w:World,o:{z:number;y:number;w:number;h:number;top:number;foot:number;base:number;amp:number;freq:number;seed:number;sharp?:number;order?:number})=>shade(w,new THREE.PlaneGeometry(o.w,o.h),`float x=q.x*${o.freq.toFixed(2)}+${o.seed.toFixed(2)};float n=0.,a=.5;for(int i=0;i<6;i++){float r=1.-abs(n1(vec2(x,float(i)*7.3))*2.-1.);n+=a*mix(n1(vec2(x,float(i)*3.1)),r,${(o.sharp??.6).toFixed(2)});x=x*2.13+1.7;a*=.48;}float H=${o.base.toFixed(3)}+${o.amp.toFixed(3)}*n;float e=fwidth(q.y)*1.5;float k=clamp(q.y/H,0.,1.);o=vec4(mix(${gl(o.foot)},${gl(o.top)},pow(k,1.4))*(.9+.2*fb(vec2(q.x*${(o.freq*5).toFixed(1)},q.y*18.))),smoothstep(H+e,H-e,q.y));`,[0,o.y+o.h/2,o.z],{order:o.order??-5})
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
const STARS=`vec3 stars(vec2 p,float k){vec3 c=vec3(0.);for(int j=0;j<3;j++){float s=24.+float(j)*23.;vec2 g=p*s,i=floor(g),f=fract(g)-.5;float r=h1(i+float(j)*17.);if(r>.74){vec2 o=(vec2(h1(i+3.7),h1(i+8.1))-.5)*.7;float d=length(f-o),m=pow(h1(i+1.3),7.);float tw=.72+.28*sin(t*(1.+3.*h1(i+5.))+r*90.);c+=mix(vec3(1.,.80,.58),vec3(.62,.80,1.),h1(i+9.))*(.10+3.4*m)*exp(-d*d*(430.-290.*m))*tw;}}return c*k;}`
/** The galaxy: glowing core, rifted dust, emission knots and a slow sidereal turn. */
const galaxy=(w:World,o:{size:readonly [number,number];z:number;y:number;/** pivot, band angle, offset */pivot:readonly [number,number];angle:number;off:number;arch?:number;width:number;zenith:number;air:number;glow:number;scale:number;power:number})=>shade(w,new THREE.PlaneGeometry(...o.size),`vec2 p=(q-vec2(${o.pivot[0].toFixed(3)},${o.pivot[1].toFixed(3)}))*vec2(${(o.size[0]/o.size[1]).toFixed(3)},1.);float a=t*.0045+${o.angle.toFixed(3)};p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;vec2 s=p*${o.scale.toFixed(2)};float d=(p.y-${o.off.toFixed(3)}+${(o.arch??0).toFixed(3)}*p.x*p.x)/${o.width.toFixed(3)}+(fb(s*2.2)-.5)*.55;
 float band=exp(-d*d*2.2),core=exp(-d*d*5.)*exp(-p.x*p.x*1.6);float dust=fb(s*4.+vec2(fb(s*3.)*1.8,0.)),fine=fb(s*13.);float rift=smoothstep(.40,.60,dust+.18*exp(-d*d*20.))*exp(-d*d*3.2);
 vec3 c=mix(${gl(o.air,1)},${gl(o.zenith,1)},smoothstep(.12,.62,q.y));c+=(${gl(0x7f93d8,.55)}*band+${gl(0xffd3a0,1.15)}*core)*(.35+1.15*fine)*(1.-.88*rift)*${o.power.toFixed(2)};c+=${gl(0xff4f7a,.55)}*band*pow(smoothstep(.55,.82,fb(s*5.+20.)),2.)*(1.-rift);c+=${gl(0x5a7dff,.30)}*band*smoothstep(.5,.8,fb(s*3.+40.));
 c+=(stars(s*1.5,1.)*(.55+1.4*band)+stars(s*3.1+5.,.5)*(.25+2.2*band)*(1.-.5*rift))*smoothstep(.06,.30,q.y);c+=${gl(o.glow,1)}*exp(-max(q.y-.08,0.)*11.);o=vec4(c,1.);`,[0,o.y,o.z],{opaque:true,order:-9,lib:STARS})
/** A meteor on a repeating but unhurried schedule. */
function meteor(w:World,z:number,from:V3,to:V3,period:number,phase:number){const m=shade(w,new THREE.PlaneGeometry(1,.05),'float y=abs(q.y-.5)*2.;o=vec4(vec3(1.7,2.1,2.8)*pow(q.x,3.)*smoothstep(1.,0.,y/(.15+.85*q.x))*k,1.);',from,{add:true,order:-3,uniforms:{k:{value:0}}});m.rotation.z=Math.atan2(to[1]-from[1],to[0]-from[0]);return(t:number)=>{const c=((t+phase)%period)/1.5;m.position.set(from[0]+(to[0]-from[0])*c,from[1]+(to[1]-from[1])*c,z);m.scale.set(4.6,1.6,1);(m.material as THREE.ShaderMaterial).uniforms.k!.value=c<1?Math.sin(Math.PI*c):0;m.visible=c<1}}
/** Observer in a parka; stands about 1.75 units tall, looking along +x. */
function observer(w:World,coat:number,seated=false){
 const g=w.group(),cloth=w.mat(coat,{roughness:.85,grain:'fabric',grainScale:3}),trouser=w.mat(0x2b3242,{roughness:.9}),skin=w.mat(0xd9a07a,{roughness:.55}),boot=w.mat(0x2a1d16,{roughness:.6}),hat=w.mat(0xb8432f,{roughness:.95,grain:'fabric',grainScale:4})
 loft(w,[[0,.72,0,.15,.17],[0,.92,0,.175,.20],[.01,1.15,0,.17,.21],[0,1.33,0,.135,.19],[0,1.41,0,.075,.09]],cloth,g,undefined,20);w.torus(.085,.045,hat,[0,1.42,0],g).rotation.x=Math.PI/2
 for(const s of [-1,1]){loft(w,[[0,.80,s*.09,.105,.10],[.02,.46,s*.10,.08,.08],[-.02,.12,s*.10,.07,.07]],trouser,g,undefined,12);w.box(.24,.11,.12,boot,[.04,.055,s*.10],g,.045)}
 const head=w.group(g,.02,1.56,0);w.ball(.125,skin,[0,0,0],head,22).scale.set(.95,1.08,.9);w.ball(.13,hat,[-.012,.035,0],head,22).scale.set(1.02,.92,.98);w.torus(.125,.026,hat,[-.005,.045,0],head).rotation.x=Math.PI/2;w.ball(.035,hat,[-.01,.17,0],head,12);w.ball(.022,skin,[.12,-.02,0],head,10);head.rotation.z=.55
 loft(w,[[.02,1.27,.18,.075,.07],[.16,1.08,.21,.06,.06],[.34,1.17,.14,.052,.05]],cloth,g,undefined,12);loft(w,[[.02,1.27,-.18,.075,.07],[.10,1.02,-.23,.06,.06],[.25,.98,-.18,.052,.05]],cloth,g,undefined,12);w.ball(.05,skin,[.37,1.19,.13],g,12);return{g,head}
}
/** Slotted dome: two shells and a rear leaf, ribs, shutters and curb ring. */
function dome(w:World,parent:THREE.Object3D,R:number,half:number){
 const shell=w.mat(0xffffff,{map:w.paint(256,128,(u,v)=>{const gx=u*14,gy=v*5,e=Math.min(gx-Math.floor(gx),Math.ceil(gx)-gx)/1.2,f=Math.min(gy-Math.floor(gy),Math.ceil(gy)-gy)/2,k=.88+.07*hash(Math.floor(gx),Math.floor(gy),3)+.05*fbm(u*9,v*9,3,4);const s=Math.min(e,f)<.022?.62:1;return[k*s,k*s,k*s*1.01]}),roughness:.38,metalness:.35,side:THREE.DoubleSide}),inner=w.mat(0x7a2c1c,{roughness:.8,side:THREE.BackSide,glow:.55}),steel=w.mat(0x9aa3ad,{metalness:1,roughness:.35})
 const patch0=(x0:number,x1:number,a0:number,a1:number,r:number,mat:THREE.Material)=>{const nu=w.seg(20),nv=w.seg(44),P:number[]=[],N:number[]=[],U:number[]=[],I:number[]=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u0=Math.asin(x0),u1=Math.asin(x1),x=Math.sin(u0+(u1-u0)*i/nu),q=Math.sqrt(Math.max(0,1-x*x)),a=a0+(a1-a0)*j/nv,y=q*Math.sin(a),z=q*Math.cos(a);P.push(x*r,y*r,z*r);N.push(x,y,z);U.push(a/Math.PI,x*.5+.5);if(i<nu&&j<nv){const k=i*(nv+1)+j;I.push(k,k+nv+1,k+1,k+1,k+nv+1,k+nv+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return w.add(g,mat,[0,0,0],parent)}
 for(const [r,m] of [[R,shell],[R*.965,inner]] as const){patch0(half,1,0,Math.PI,r,m);patch0(-1,-half,0,Math.PI,r,m);patch0(-half,half,1.95,Math.PI,r,m)}
 for(const s of [-1,1]){const pts:V3[]=[];for(let i=0;i<=14;i++){const a=.02+i/14*1.95,q=Math.sqrt(1-half*half)*R*1.012;pts.push([s*half*R,Math.sin(a)*q,Math.cos(a)*q])}w.tube(pts,.030,steel,parent);const sh=patch0(Math.min(s*half,s*(half+.17)),Math.max(s*half,s*(half+.17)),.05,1.85,R*1.035,shell);sh.castShadow=true}
 for(const a of [.6,1.2,2.2,2.75])for(const s of [-1,1]){const pts:V3[]=[];for(let i=0;i<=10;i++){const x=s*(half+.02+(1-half-.03)*i/10),q=Math.sqrt(Math.max(0,1-x*x))*R*1.006;pts.push([x*R*1.006,Math.sin(a)*q,Math.cos(a)*q])}w.tube(pts,.010,steel,parent)}
 w.torus(R*1.01,.045,steel,[0,0,0],parent).rotation.x=Math.PI/2
}
/** Open-truss reflector on a fork, optical axis along +y of the returned tube. */
function reflector(w:World,parent:THREE.Object3D,s:number){
 const steel=w.mat(0xc9cfd6,{metalness:.9,roughness:.3}),blue=w.mat(0x2c4f8f,{roughness:.35,clearcoat:.6}),black=w.mat(0x14161b,{roughness:.5}),tube=w.group(parent);tube.scale.setScalar(s)
 w.cyl(.36,.36,.30,blue,[0,-.30,0],tube,40);w.torus(.36,.03,steel,[0,-.14,0],tube).rotation.x=Math.PI/2;w.torus(.36,.03,steel,[0,-.46,0],tube).rotation.x=Math.PI/2;const L:Limb[]=[];for(let i=0;i<8;i++){const a=i*TAU/8,b=(i+(i%2?1:-1)*.5)*TAU/8;L.push({a:V(Math.cos(a)*.35,-.12,Math.sin(a)*.35),b:V(Math.cos(b)*.32,.92,Math.sin(b)*.32),ra:.014,rb:.014})}for(let i=0;i<4;i++){const a=i*TAU/4;L.push({a:V(Math.cos(a)*.32,1.0,Math.sin(a)*.32),b:V(Math.cos(a)*.08,1.0,Math.sin(a)*.08),ra:.008,rb:.008})}limbs(L,7,steel,w,tube)
 for(const y of [.92,1.08])w.torus(.33,.028,blue,[0,y,0],tube).rotation.x=Math.PI/2;w.add(new THREE.CylinderGeometry(.335,.335,.16,w.seg(36),1,true),w.mat(0x2c4f8f,{roughness:.4,side:THREE.DoubleSide}),[0,1.0,0],tube);w.cyl(.09,.09,.16,black,[0,.99,0],tube,20);w.cyl(.31,.31,.02,w.mat(0xdfeaff,{metalness:1,roughness:.04}),[0,-.13,0],tube,40);w.cyl(.05,.05,.62,black,[.42,.0,0],tube,14)
 bake(tube);return tube
}
/** Hero: a mountaintop observatory works through the night under the turning galaxy. */
function summit(w:World){
 galaxy(w,{size:[70,86],z:-60,y:27,pivot:[.43,.10],angle:-1.30,off:.0,width:.105,zenith:0x080c26,air:0x23406a,glow:0x4a6f78,scale:2.3,power:.62})
 const mets=[meteor(w,-50,[-9,34,-50],[7,24,-50],11,8.6),meteor(w,-50,[13,38,-50],[2,27,-50],17,4)]
 ridgeCard(w,{z:-44,y:-7,w:60,h:14,top:0x53698f,foot:0x4b6480,base:.24,amp:.42,freq:6,seed:4,sharp:.9});ridgeCard(w,{z:-30,y:-6,w:46,h:10,top:0x2b3b5c,foot:0x46607e,base:.16,amp:.40,freq:7,seed:9,sharp:.9,order:-4})
 const sea=(z:number,y:number,wd:number,h:number,k:number,seed:number)=>shade(w,new THREE.PlaneGeometry(wd,h),`float n=fb(vec2(q.x*${(wd/3.2).toFixed(1)}+t*.022+${seed.toFixed(1)},q.y*3.2+t*.008)),e=.62+.34*(fb(vec2(q.x*${(wd/2.4).toFixed(1)}+t*.03+${seed.toFixed(1)},1.))-.35);float a=smoothstep(e,e-.24,q.y+(n-.5)*.22);vec3 c=mix(${gl(0x1c2c4a)},${gl(0x9db4dc,.95)},smoothstep(.25,.75,n*.75+q.y*.45));o=vec4(c,a*${k.toFixed(2)});`,[0,y,z],{order:-2})
 sea(-22,-1.5,40,5.2,.96,2);sea(-12,-1.3,26,3.6,.92,7);sea(-5.5,-1.0,16,2.6,.80,12)
 // Crag
 const rockMat=w.mat(0xffffff,{vertexColors:true,roughness:.92,grain:'stone',grainScale:2,grainDepth:1.2}),crag=rockGeometry(w,12,.09,44,18),cp=crag.getAttribute('position'),cn=crag.getAttribute('normal'),cc=new Float32Array(cp.count*3);for(let i=0;i<cp.count;i++)hue(0x3b3f4c,0x7c7f8a,.45+.8*fbm(cp.getX(i)*3,cp.getY(i)*4+cp.getZ(i)*2,4,3)).lerp(new THREE.Color(0xdfe9ff),smooth(.55,.85,cn.getY(i)+.3*noise(cp.getX(i)*5,cp.getZ(i)*5))*.85).toArray(cc,i*3);crag.setAttribute('color',new THREE.BufferAttribute(cc,3))
 w.scatter(7,crag,rockMat,(o,i)=>{const r=[[.40,-.72,-1.9,2.3,1.75,1.9],[-1.9,-1.3,.6,1.5,1.55,1.4],[2.1,-1.5,.9,1.6,1.7,1.3],[-1.15,-1.05,2.3,1.35,1.25,.95],[1.0,-1.35,2.6,1.3,1.2,.9],[.1,-1.5,1.7,1.6,1.6,1.2],[-2.6,-1.2,-2.4,1.6,1.9,1.4]][i]!;o.position.set(r[0]!,r[1]!,r[2]!);o.scale.set(r[3]!,r[4]!,r[5]!);o.rotation.y=i*1.7})
 // Observatory drum
 const O=w.group(w.scene,.40,.86,-1.9),wall=w.mat(0xd8dade,{roughness:.85,grain:'plaster',grainScale:3,grainDepth:.3}),stone=w.mat(0x6b6e78,{roughness:.9,grain:'stone',grainScale:3}),steel=w.mat(0x9aa3ad,{metalness:1,roughness:.35}),warm=w.mat(0xffb45e,{glow:3.6}),wood=w.mat(0x6b4028,{roughness:.6,grain:'wood'}),R=1.40
 w.cyl(R*1.0,R*1.03,1.30,wall,[0,.85,0],O,64);w.cyl(R*1.10,R*1.16,.32,stone,[0,.16,0],O,64);w.cyl(R*1.045,R*1.045,.10,w.mat(0x3d4a63,{roughness:.5,metalness:.4}),[0,1.50,0],O,64)
 for(const a of [-.62,.10,1.35,2.2]){const x=Math.sin(a)*R*1.012,z=Math.cos(a)*R*1.012,g=w.group(O,x,1.0,z);g.rotation.y=a;w.box(.30,.46,.05,w.mat(0x3d4a63,{roughness:.5}),[0,0,0],g,.02);w.box(.23,.38,.05,warm,[0,0,.008],g,.01);w.box(.02,.38,.02,wood,[0,0,.036],g,.004);w.box(.23,.02,.02,wood,[0,.04,.036],g,.004)}
 {const a=-.26+.0,g=w.group(O,Math.sin(a)*R*1.012,.66,Math.cos(a)*R*1.012);g.rotation.y=a;w.box(.38,.78,.07,w.mat(0x3d4a63,{roughness:.5}),[0,.03,0],g,.02);w.box(.30,.70,.07,wood,[0,.01,.012],g,.015);w.ball(.02,steel,[.10,.0,.055],g,10);w.box(.10,.05,.10,w.mat(0xffc27a,{glow:6}),[0,.50,.05],g,.02);w.box(.5,.06,.26,stone,[0,-.36,.15],g,.02);w.box(.6,.06,.26,stone,[0,-.44,.30],g,.02)}
 const rail:Limb[]=[],rr=R*1.27;w.add(new THREE.RingGeometry(R*1.02,rr,w.seg(64)),w.mat(0x59606c,{metalness:.7,roughness:.5,side:THREE.DoubleSide}),[0,1.42,0],O,[-Math.PI/2,0,0]);for(let i=0;i<36;i++){const a=i/36*TAU,b=(i+1)/36*TAU,at=(k:number,y:number)=>V(Math.sin(k)*rr,y,Math.cos(k)*rr);for(const y of [1.43,1.58,1.74])rail.push({a:at(a,y),b:at(b,y),ra:.011,rb:.011});if(i%2===0)rail.push({a:at(a,1.42),b:at(a,1.75),ra:.013,rb:.013})}limbs(rail,6,steel,w,O);bake(O)
 const D=w.group(O,0,1.60,0);dome(w,D,R*.985,.25);bake(D);const scope=w.group(D,0,.12,.0),tube=reflector(w,scope,1.06)
 w.lamp(0xff7a3c,8,[.40,2.6,-1.8],3.0);w.lamp(0xffb060,5,[.0,2.05,.15],3.4)
 // Guide laser toward the galactic core
 const beamPivot=w.group(D,0,.2,0),laser=shade(w,new THREE.CylinderGeometry(.013,.013,26,8,1,true),'float e=1.-abs(q.x-.5)*0.;o=vec4(vec3(2.6,1.15,.25)*(.55+.45*n1(vec2(q.y*60.-t*2.,1.)))*smoothstep(1.,.15,q.y)*e*.85,1.);',[0,13.9,0],{parent:beamPivot,add:true,order:5})
 // Observer and refractor on the near ledge
 const man=observer(w,0x2f6f7a);man.g.scale.setScalar(.66);man.g.position.set(-.72,.10,2.1);man.g.rotation.y=-.35
 const tri=w.group(w.scene,-.12,.08,2.0),brass=w.mat(0xe0a850,{metalness:1,roughness:.22}),ivory=w.mat(0xeee8da,{roughness:.3,clearcoat:.7});const legs:Limb[]=[];for(let i=0;i<3;i++){const a=i*TAU/3+.4;legs.push({a:V(0,.62,0),b:V(Math.cos(a)*.24,0,Math.sin(a)*.24),ra:.022,rb:.014});legs.push({a:V(Math.cos(a)*.12,.30,Math.sin(a)*.12),b:V(Math.cos(a+TAU/3)*.12,.30,Math.sin(a+TAU/3)*.12),ra:.008,rb:.008})}limbs(legs,8,wood,w,tri);const ota=w.group(tri,0,.68,0);w.ball(.045,brass,[0,-.03,0],ota,14);ota.rotation.z=-.72
 w.cyl(.055,.055,.66,ivory,[0,.12,0],ota,24);w.cyl(.072,.066,.13,brass,[0,.47,0],ota,24);w.cyl(.060,.060,.03,brass,[0,-.20,0],ota,20);w.cyl(.028,.034,.12,brass,[0,-.28,0],ota,16);w.cyl(.020,.024,.08,w.mat(0x17191d,{roughness:.4}),[0,-.37,0],ota,14);w.cyl(.014,.014,.22,brass,[.075,.0,0],ota,10);bake(ota)
 w.contact(-.70,2.1,.36,.26,.5,.14);const lantern=w.group(w.scene,-.98,.12,2.35);w.cyl(.05,.06,.03,brass,[0,.015,0],lantern,14);w.cyl(.038,.038,.10,w.mat(0xff6a3a,{glow:5}),[0,.08,0],lantern,14);w.cyl(.02,.055,.04,brass,[0,.15,0],lantern,14);bake(lantern);w.lamp(0xff7a45,1.5,[-.85,.5,2.6],2.2)
 w.motes(40,{box:[5,4,5],center:[0,1.6,1.5],size:.022,color:0xbfd2ff,power:1.2,flow:[.06,.02,.01],opacity:.5})
 return(t:number)=>{const y=.42+.10*Math.sin(t*.09),el=.52+.05*Math.sin(t*.12);D.rotation.y=y;scope.rotation.x=el;beamPivot.rotation.x=el;(laser.material as THREE.ShaderMaterial).uniforms.t!.value=t;tube.rotation.y=.02*Math.sin(t*.2);man.g.position.y=.10+.004*Math.sin(t*1.4);man.head.rotation.z=.50+.10*Math.sin(t*.35);man.head.rotation.y=.2*Math.sin(t*.22);for(const m of mets)m(t)}
}
/** Cassegrain radio dish. Returns the azimuth and elevation joints. */
function radioDish(w:World){
 const root=w.group(),white=w.mat(0xe4e7ec,{roughness:.45,metalness:.1}),panel=w.mat(0xffffff,{map:w.paint(256,128,(u,v)=>{const gx=u*24,gy=v*6,e=Math.min(gx-Math.floor(gx),Math.ceil(gx)-gx),f=Math.min(gy-Math.floor(gy),Math.ceil(gy)-gy),k=.90+.07*hash(Math.floor(gx),Math.floor(gy),2);return Math.min(e,f*1.6)<.05?[.52,.54,.58]:[k,k,k*1.01]}),roughness:.42,metalness:.15,side:THREE.DoubleSide}),steel=w.mat(0x9aa3ad,{metalness:.9,roughness:.4}),conc=w.mat(0x8c8a86,{roughness:.95,grain:'stone',grainScale:3}),orange=w.mat(0xd8622c,{roughness:.5})
 w.cyl(.62,.70,.18,conc,[0,.09,0],root,36);w.cyl(.30,.44,1.0,white,[0,.66,0],root,36);w.torus(.31,.03,steel,[0,1.14,0],root).rotation.x=Math.PI/2;w.box(.22,.40,.04,orange,[0,.42,.41],root,.02).rotation.x=-.12;const lad:Limb[]=[];for(const s of [-.06,.06])lad.push({a:V(.46,.16,s),b:V(.33,1.14,s),ra:.009,rb:.009});for(let i=0;i<9;i++)lad.push({a:V(.45-.013*i,.24+.105*i,-.06),b:V(.45-.013*i,.24+.105*i,.06),ra:.007,rb:.007});limbs(lad,5,steel,w,root);bake(root)
 const az=w.group(root,0,1.20,0);w.cyl(.36,.32,.14,steel,[0,.05,0],az,32);for(const s of [-1,1]){w.box(.13,.62,.34,white,[s*.32,.38,-.02],az,.05);w.cyl(.12,.12,.08,steel,[s*.41,.62,-.02],az,20).rotation.z=Math.PI/2}bake(az)
 const el=w.group(az,0,.64,-.02);const prof=Array.from({length:14},(_,i)=>{const r=.10+1.36*i/13;return new THREE.Vector2(r,.30+.25*r*r)});w.add(new THREE.LatheGeometry(prof,w.seg(72)),panel,[0,0,0],el);w.torus(1.46,.022,white,[0,.30+.25*1.46*1.46,0],el).rotation.x=Math.PI/2;w.cyl(.30,.24,.30,white,[0,.17,0],el,28);w.box(.42,.30,.42,steel,[0,-.10,0],el,.05);w.box(.24,.46,.20,conc,[0,-.38,0],el,.05)
 const L:Limb[]=[];for(let i=0;i<20;i++){const a=i*TAU/20,at=(r:number,d:number)=>V(Math.cos(a)*r,.30+.25*r*r-d,Math.sin(a)*r);for(let k=0;k<4;k++)L.push({a:at(.28+k*.29,.17-.04*k),b:at(.28+(k+1)*.29,.17-.04*(k+1)),ra:.012,rb:.010},{a:at(.28+k*.29,.17-.04*k),b:at(.28+(k+1)*.29,.01),ra:.007,rb:.007});const b=(i+1)*TAU/20;for(const r of [.57,.86,1.15])L.push({a:V(Math.cos(a)*r,.30+.25*r*r-.12,Math.sin(a)*r),b:V(Math.cos(b)*r,.30+.25*r*r-.12,Math.sin(b)*r),ra:.006,rb:.006})}
 for(let i=0;i<4;i++){const a=i*TAU/4+.4;L.push({a:V(Math.cos(a)*.95,.30+.25*.9,Math.sin(a)*.95),b:V(Math.cos(a)*.10,1.42,Math.sin(a)*.10),ra:.018,rb:.014})}limbs(L,5,white,w,el);w.lathe([[.001,1.32],[.15,1.40],[.16,1.45],[.09,1.50],[.001,1.52]],white,[0,0,0],el);w.lathe([[.12,.32],[.10,.62],[.06,.72],[.001,.73]],steel,[0,0,0],el,false);bake(el);return{root,az,el}
}
/** Wide: a radio array slews in unison on the high plain while dusk drains from the horizon. */
function array(w:World){
 galaxy(w,{size:[150,60],z:-70,y:16,pivot:[.50,.30],angle:.05,off:.085,arch:.17,width:.10,zenith:0x0a1030,air:0x2f4a78,glow:0x7a5668,scale:3.0,power:.80})
 shade(w,new THREE.PlaneGeometry(150,16),`float y=q.y;vec3 c=mix(${gl(0xff9a5a,.95)},${gl(0x6a4a7a,.55)},smoothstep(.10,.55,y));o=vec4(c,smoothstep(.95,.16,y)*.80*(.35+.65*exp(-pow((q.x-.34)*4.2,2.))));`,[0,2.8,-66],{order:-8})
 const mets=[meteor(w,-60,[-16,13.5,-60],[-2,9,-60],13,10.4),meteor(w,-60,[24,14,-60],[12,10,-60],19,3)]
 ridgeCard(w,{z:-52,y:-1.6,w:110,h:7,top:0x3d3a5c,foot:0x6b5470,base:.22,amp:.34,freq:13,seed:6,sharp:.7});ridgeCard(w,{z:-36,y:-1.2,w:80,h:4,top:0x232843,foot:0x3d3a56,base:.18,amp:.36,freq:15,seed:12,sharp:.6,order:-4})
 const h=(x:number,z:number)=>.10*noise(x*.4,z*.4,3)+.03*noise(x*2.2,z*2.2,5)-.05+.5*smooth(7.5,10,Math.abs(x))*0,plain=w.terrain(70,46,150,(x,z)=>h(x,z-16),w.mat(0xffffff,{vertexColors:true,roughness:.97,grain:'soil',grainScale:22}),[0,0,-16]);{const p=plain.geometry.getAttribute('position'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)hue(0x5a4a44,0x8f7a66,.5+.8*fbm(p.getX(i)*.7,p.getZ(i)*.7,4,4)).toArray(c,i*3);plain.geometry.setAttribute('color',new THREE.BufferAttribute(c,3))}
 const first=radioDish(w),set:{az:THREE.Object3D;el:THREE.Object3D}[]=[],blink:THREE.Mesh[]=[];[[-4.6,-.2,1.10],[-.6,-4.2,1.0],[2.5,-8.5,1.0],[5.6,-13,1.0],[9.2,-18,1.0],[-9.4,-9,1.0]].forEach(([x,z,s],i)=>{const g=i?first.root.clone(true):first.root;if(i)w.scene.add(g);g.position.set(x!,h(x!,z!)-.03,z!);g.scale.setScalar(s!);const az=g.children.find(c=>c.type==='Group')!,el=az.children.find(c=>c.type==='Group')!;set.push({az,el});const b=w.ball(.035,w.mat(0xff4a35,{glow:6}).clone(),[x!,h(x!,z!)+1.18*s!,z!+.45*s!],undefined,10);b.castShadow=false;blink.push(b);w.contact(x!,z!,1.3,.9,.5,h(x!,z!)+.03)})
 // Rail spur the antennas travel on
 const rail:Limb[]=[];for(const d of [-.28,.28])for(let i=0;i<30;i++){const a=i/30,b=(i+1)/30,at=(k:number)=>V(-7+k*17+d*.7,h(-7+k*17,3.0-k*23)+.05,3.0-k*23+d*.9);rail.push({a:at(a),b:at(b),ra:.022,rb:.022})}limbs(rail,5,w.mat(0xa9b0b8,{metalness:1,roughness:.35}),w);w.scatter(70,new THREE.BoxGeometry(.9,.05,.13),w.mat(0x4a3a30,{roughness:.9}),(o,i)=>{const k=i/70;o.position.set(-7+k*17,h(-7+k*17,3-k*23)+.012,3-k*23);o.rotation.y=.94-Math.PI/2+.55})
 // Control cabin with lit windows, truck-free yard, observer at a camera tripod
 const C=w.group(w.scene,4.35,h(4.35,.6)-.02,.55),wall=w.mat(0xb9b2a6,{roughness:.8,grain:'plaster',grainDepth:.35}),warm=w.mat(0xffb45e,{glow:3.4}),dark=w.mat(0x2c3344,{roughness:.5,metalness:.4});C.rotation.y=-.30;w.box(2.0,.78,1.1,wall,[0,.42,0],C,.03);const roof=w.box(2.25,.07,1.4,dark,[0,.86,.02],C,.02);roof.rotation.x=.06;for(const x of [-.62,-.12])w.box(.36,.30,.03,warm,[x,.50,.55],C,.01),w.box(.02,.30,.02,dark,[x,.50,.575],C,.004);w.box(.30,.60,.04,dark,[.46,.33,.55],C,.01);w.box(.11,.16,.02,warm,[.46,.46,.575],C,.01);w.box(.06,.05,.10,w.mat(0xffc27a,{glow:6}),[.46,.70,.60],C,.01);w.cyl(.012,.012,1.0,dark,[.85,1.3,-.2],C,8);w.ball(.03,w.mat(0xff4a35,{glow:4}),[.85,1.82,-.2],C,10);const sat=w.group(C,-.7,1.02,-.1);w.lathe([[.001,0],[.14,.03],[.24,.10]],w.mat(0xe4e7ec,{side:THREE.DoubleSide,roughness:.5}),[0,0,0],sat);sat.rotation.set(.9,.4,0);sat.scale.setScalar(.62);w.cyl(.012,.012,.2,dark,[-.7,.94,-.1],C,8);bake(C);w.contact(4.35,.6,1.5,.95,.5,h(4.35,.6)+.03)
 const man=observer(w,0xa8452f);man.g.scale.setScalar(.56);man.g.position.set(1.55,h(1.55,1.7),1.7);man.g.rotation.y=-.5;const tr=w.group(w.scene,1.98,h(1.98,1.55),1.5),L:Limb[]=[];for(let i=0;i<3;i++){const a=i*TAU/3;L.push({a:V(0,.60,0),b:V(Math.cos(a)*.17,0,Math.sin(a)*.17),ra:.012,rb:.010})}limbs(L,6,dark,w,tr);const cam=w.group(tr,0,.66,0);w.box(.15,.10,.09,w.mat(0x16181d,{roughness:.4}),[0,0,0],cam,.02);w.cyl(.04,.045,.10,w.mat(0x16181d,{roughness:.3}),[.11,.0,0],cam,16).rotation.z=Math.PI/2;w.box(.09,.06,.006,w.mat(0x9fd0ff,{glow:1.8}),[-.01,0,.048],cam,.004);cam.rotation.z=.55
 const g=rockGeometry(w,3,.06);w.scatter(16,g,w.mat(0x7a6a62,{roughness:.9,grain:'stone',grainScale:2}),(o,i)=>{const x=-8+hash(i,1)*16,z=1.4+hash(i,2)*2,s=.06+.20*hash(i,3)**2;o.position.set(x,h(x,z),z);o.scale.set(s,s*.6,s);o.rotation.y=i});const blade=new THREE.ConeGeometry(.012,.34,4);blade.translate(0,.17,0);w.scatter(w.mobile?260:640,blade,w.mat(0x9a8a5c,{roughness:.9}),(o,i)=>{const k=Math.floor(i/16),x=-8.5+hash(k,7)*17,z=.6+hash(k,8)*3;o.position.set(x+(w.rand()-.5)*.22,h(x,z)-.02,z+(w.rand()-.5)*.2);o.rotation.set((w.rand()-.5)*.9,0,(w.rand()-.5)*.9);o.scale.setScalar(.5+w.rand()*.6)})
 w.lamp(0xffa860,12,[4.0,1.0,2.1],5);w.lamp(0xffb27a,18,[-7.5,1.5,3.5],8);w.lamp(0x8fb0ff,14,[-1.0,3.2,3.0],8)
 w.motes(60,{box:[17,3,4],center:[0,1.2,1.4],size:.02,color:0xffd9b0,power:1.2,flow:[.05,.02,.01],opacity:.5})
 return(t:number)=>{const s=.5-.5*Math.cos(t*.16),a=.62+.55*smooth(.1,.9,s),e=.70+.22*smooth(.1,.9,s);for(const d of set){d.az.rotation.y=a;d.el.rotation.x=e}blink.forEach((b,i)=>{(b.material as THREE.MeshPhysicalMaterial).emissiveIntensity=.6+7*Math.pow(.5+.5*Math.sin(t*1.9-i*.7),6)});sat.rotation.y=.4+.3*Math.sin(t*.2);man.head.rotation.z=.42+.12*Math.sin(t*.4);man.head.rotation.y=.3*Math.sin(t*.21);man.g.rotation.y=-.5+.05*Math.sin(t*.3);for(const m of mets)m(t)}
}
export default {
 kind:'theme',id:'astronomy',title:'Astronomy',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,summit):createWorld(ctx,{...look,sky:{top:0x18224c,horizon:0x5a4668,ground:0x1a1820,power:.95},fog:{color:0x3a3854,near:14,far:62},sun:{dir:[-1.0,.8,.9],color:0xb4c6ff,power:2.6,area:9},camera:{pos:[0,1.35,14],target:[0,1.72,0],fov:17,drift:.34}},array)
} satisfies ThemeAsset
