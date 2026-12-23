import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { cells, clamp, fbm, hash, noise, ridge, smooth, TAU } from '../../kit/noise.ts'

const look:Look={
 sky:{top:0x54506e,horizon:0xffa255,ground:0x4a2c20,power:1.0},fog:{color:0xd98a52,near:9,far:44},
 sun:{dir:[1.25,.72,.42],color:0xffb066,power:6.2,area:5.4},ambient:.8,
 camera:{pos:[0,1.15,10],target:[0,2.6,0],fov:34,drift:.32},
 exposure:.98,bloom:.6,tilt:.2,focusY:.5,saturation:1.05,shadowTint:0x5f7288,lightTint:0x9c8660,
 print:{air:.5,keep:[1.3,1.9],patch:[.60,.50,.47,.64]}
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
const hue=(a:number,b:number,t:number)=>new THREE.Color(a).lerp(new THREE.Color(b),clamp(t))
/** Far landform cut from haze: a horizon silhouette that lightens toward its foot. */
const ridgeCard=(w:World,o:{z:number;y:number;w:number;h:number;top:number;foot:number;base:number;amp:number;freq:number;seed:number;sharp?:number;order?:number})=>shade(w,new THREE.PlaneGeometry(o.w,o.h),`float x=q.x*${o.freq.toFixed(2)}+${o.seed.toFixed(2)};float n=0.,a=.5;for(int i=0;i<6;i++){float r=1.-abs(n1(vec2(x,float(i)*7.3))*2.-1.);n+=a*mix(n1(vec2(x,float(i)*3.1)),r,${(o.sharp??.6).toFixed(2)});x=x*2.13+1.7;a*=.48;}float H=${o.base.toFixed(3)}+${o.amp.toFixed(3)}*n;float e=fwidth(q.y)*1.5;float k=clamp(q.y/H,0.,1.);o=vec4(mix(${gl(o.foot)},${gl(o.top)},pow(k,1.4))*(.9+.2*fb(vec2(q.x*${(o.freq*5).toFixed(1)},q.y*18.))),smoothstep(H+e,H-e,q.y));`,[0,o.y+o.h/2,o.z],{order:o.order??-5})
/** Arching pinnate frond with paired, drooping leaflets along +z. */
function frondGeometry(w:World,lo=0x3f6a2a,hi=0xb6cf5e,arch=.62,len0=.34,pairs=15){
 const P:number[]=[],U:number[]=[],C:number[]=[],n=w.mobile?Math.ceil(pairs*.6):pairs,at=(t:number)=>new THREE.Vector3(0,arch*Math.sin(t*2.15),t*.95),push=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,k:number)=>{for(const v of [a,b,c]){P.push(v.x,v.y,v.z);U.push(v.z,v.x);const q=hue(lo,hi,k*(v===c?1:.6));C.push(q.r,q.g,q.b)}}
 for(let i=0;i<n;i++){const t=.10+i/n*.9,a=at(t),b=at(t+.8/n),len=len0*Math.sin(Math.PI*Math.pow(1-t*.96,.72))+.015;for(const s of [-1,1]){const tip=a.clone().add(new THREE.Vector3(s*len,-.16*len,len*.35)),mid=a.clone().lerp(tip,.5).add(new THREE.Vector3(0,.015,.05*len+.02));push(a,mid,b,t);push(a,tip,mid,t)}
  const e=at(t-.02).add(new THREE.Vector3(.008,0,0)),f=at(t-.02).add(new THREE.Vector3(-.008,0,0));push(e,f,at(Math.min(1,t+.07)),.1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g
}
const skin=(w:World,scale=8,depth=.6)=>w.mat(0xffffff,{vertexColors:true,roughness:.55,clearcoat:.12,clearcoatRoughness:.5,grain:'leather',grainScale:scale,grainDepth:depth})
/** Tyrannosaur, nose along +x, soles at y = 0. */
function rex(w:World){
 const root=w.group(),hide=skin(w),claw=w.mat(0x1b1512,{roughness:.3,clearcoat:.5}),horn=w.mat(0x4a3626,{roughness:.6,grain:'stone'})
 const tone=(x:number,y:number,z:number,belly:number)=>{const c=cells(x*8+z*3,y*8-z*2,5),stripe=smooth(.10,.55,Math.sin(x*6.4+noise(x*2,y*3,4)*2.2)*.5+.35*noise(x*5,y*5,7)),q=hue(0x9c8550,0x6d6238,stripe).lerp(new THREE.Color(0x3d3a28),stripe*.6);q.multiplyScalar(.72+.42*smooth(.02,.22,c.edge)*(.7+.5*c.id));return q.lerp(new THREE.Color(0xc9a878),belly*.85)}
 const body:Tint=(u,v,q)=>tone(q.x,q.y,q.z,smooth(.25,-.45,(q.y-(1.9+Math.max(0,q.x-.9)*.9))/.5)*smooth(-2.4,-.6,q.x))
 const spine=(s:number):S5[]=>[[-3.5,2.35,s*1.15,.015,.015],[-2.9,2.18,s*.80,.085,.07],[-2.2,2.02,s*.44,.17,.135],[-1.5,1.94,s*.18,.29,.22],[-.85,1.92,s*.04,.43,.32],[-.25,1.94,0,.58,.42],[.30,1.98,0,.62,.46],[.80,2.10,0,.57,.43],[1.16,2.32,0,.45,.34],[1.36,2.60,0,.37,.27],[1.50,2.90,0,.33,.24],[1.62,3.14,0,.27,.21]]
 const torso=posed(w,[spine(.25),spine(1.25),spine(-.9)],hide,root,body,34)
 const legs=(z:number,f:number,lift:number)=>{const s=Math.sign(z),leg:Tint=(u,v,q)=>tone(q.x,q.y,q.z,.12);loft(w,[[-.12,2.02,z*.62,.36,.20],[.02+f*.15,1.72,z,.43,.25],[.26+f*.3,1.30,z*1.08,.27,.19],[.18+f*.5,1.00,z*1.08,.18,.145],[-.10+f*.75,.66,z*1.05,.125,.105],[-.18+f*.9,.48,z*1.04,.105,.095],[-.02+f,.24+lift,z*1.02,.105,.10],[.08+f,.10+lift,z*1.02,.12,.13]],hide,root,leg,20)
  for(const [a,l] of [[-.42,.44],[0,.54],[.42,.44]] as const){const cx=.06+f,cz=z*1.02,dx=Math.cos(a),dz=Math.sin(a);loft(w,[[cx-.06*dx,.12+lift,cz-.06*dz,.10,.09],[cx+l*.35*dx,.13+lift,cz+l*.35*dz,.085,.085],[cx+l*.72*dx,.085+lift*.6,cz+l*.72*dz,.075,.075],[cx+l*.98*dx,.065+lift*.4,cz+l*.98*dz,.05,.055]],hide,root,leg,12,[-dz,0,dx]);loft(w,[[cx+l*.9*dx,.085+lift*.4,cz+l*.9*dz,.045,.042],[cx+l*1.12*dx,.075+lift*.3,cz+l*1.12*dz,.032,.028],[cx+l*1.30*dx,.012+lift*.2,cz+l*1.30*dz,.003,.003]],claw,root,undefined,8,[-dz,0,dx])}
  loft(w,[[-.14+f,.30+lift,z*1.02-s*.08,.04,.04],[-.24+f,.18+lift,z*1.02-s*.10,.03,.03],[-.27+f,.10+lift,z*1.02-s*.10,.003,.003]],claw,root,undefined,8)}
 legs(.36,.34,0);legs(-.36,-.30,0)
 const arms=[-1,1].map(s=>{const g=w.group(root,1.10,2.02,s*.33);loft(w,[[0,0,0,.10,.08],[.03,-.17,s*.05,.075,.06],[.16,-.27,s*.05,.05,.045],[.27,-.27,s*.03,.04,.04]],hide,g,(u,v,q)=>tone(q.x,q.y,q.z,.3),12);for(const d of [-.03,.04])loft(w,[[.25,-.27,s*.03+d,.028,.025],[.35,-.30,s*.02+d*1.3,.022,.02],[.40,-.38,s*.02+d*1.3,.003,.003]],claw,g,undefined,8);return g})
 // Skull: deep muzzle, brow horns, interlocking teeth, wet mouth.
 const head=w.group(root,1.58,3.16,0),flesh=w.mat(0x8f2f2c,{roughness:.22,clearcoat:.8}),bone=w.mat(0xf0e2bd,{roughness:.28,clearcoat:.5})
 const face:Tint=(u,v,q)=>q.y<-.045&&q.x>.16&&Math.abs(q.z)<.17?0x6e211f:tone(q.x*1.6+4,q.y*1.6,q.z,0).lerp(new THREE.Color(0x9a7a4a),.35*smooth(.0,-.07,q.y))
 loft(w,[[-.26,-.02,0,.23,.20],[-.08,.08,0,.31,.27],[.14,.13,0,.29,.285],[.34,.12,0,.245,.22],[.58,.095,0,.205,.165],[.82,.07,0,.185,.140],[1.02,.03,0,.140,.115],[1.12,-.01,0,.075,.07],[1.135,-.015,0,.003,.003]],hide,head,face,32)
 for(const s of [-1,1]){loft(w,[[.02,.31,s*.20,.05,.05],[.15,.365,s*.215,.085,.055],[.30,.33,s*.185,.06,.045],[.42,.26,s*.150,.02,.02]],hide,head,()=>0x6b5733,12);loft(w,[[.45,.27,s*.08,.02,.03],[.65,.27,s*.075,.035,.035],[.86,.235,s*.065,.03,.03],[1.0,.16,s*.05,.01,.01]],hide,head,()=>0x7a6740,10)
  w.ball(.068,w.mat(0x2a2218,{roughness:.6}),[.21,.225,s*.205],head,16).scale.set(1.25,1,.7);w.ball(.050,w.mat(0xffa21f,{roughness:.08,clearcoat:1,glow:.9}),[.225,.225,s*.226],head,18);w.ball(.030,w.mat(0x080504,{roughness:.05,clearcoat:1}),[.238,.226,s*.256],head,12).scale.set(.38,1.15,.7);w.ball(.010,w.mat(0xffffff,{glow:3}),[.252,.25,s*.272],head,8);w.ball(.030,claw,[1.02,.105,s*.072],head,12).scale.set(1.3,.8,.6)}
 const jaw=w.group(head,.02,-.07,0);loft(w,[[-.10,.06,0,.12,.20],[.12,-.06,0,.135,.215],[.36,-.09,0,.105,.165],[.62,-.075,0,.090,.125],[.86,-.045,0,.075,.095],[1.0,-.02,0,.045,.055],[1.02,-.02,0,.003,.003]],hide,jaw,(u,v,q)=>q.y>-.045&&q.x>.10?0x7a2624:tone(q.x*1.6,q.y*1.6,q.z,.45),26)
 const tongue=loft(w,[[.10,.02,0,.05,.10],[.35,.02,0,.045,.085],[.62,.045,0,.032,.062],[.76,.07,0,.012,.025]],flesh,jaw,undefined,14)
 const tooth=new THREE.ConeGeometry(.030,.17,w.seg(9),3);tooth.translate(0,-.085,0);const tp=tooth.getAttribute('position');for(let i=0;i<tp.count;i++)tp.setX(i,tp.getX(i)-.9*tp.getY(i)**2);tooth.computeVertexNormals()
 const row=(parent:THREE.Object3D,n:number,up:boolean)=>w.scatter(n*2,tooth,bone,(o,i)=>{const s=i%2?1:-1,k=Math.floor(i/2)/(n-1),x=up?.26+.80*k:.24+.70*k,wd=up?(.205-.115*smooth(0,1,k))*(k>.93?.75:1):.148-.075*k;o.position.set(x,up?-.055-.02*k+.02*Math.sin(k*9):.035+.02*k,s*wd);const l=(.62+.62*hash(i,2))*(up?1:.72)*(1-.25*k);o.scale.set(.9,l,.9);if(!up)o.rotation.x=Math.PI;o.rotation.z+=(hash(i,4)-.5)*.2},parent)
 row(head,12,true);row(jaw,11,false)
 // Keeled scutes down the back.
 const sc=new THREE.ConeGeometry(.06,.10,5)
 const crest=w.scatter(40,sc,horn,(o,i)=>{const k=i/39,c=new THREE.CatmullRomCurve3(spine(.25).map(p=>new THREE.Vector3(p[0],p[1]+p[3],p[2])),false,'centripetal'),p=c.getPoint(.42+k*.56);o.position.set(p.x,p.y+.01,p.z+(i%2?.045:-.045));o.scale.setScalar(.5+.5*Math.sin(k*Math.PI));o.rotation.z=.25},root);crest.castShadow=false
 return{root,head,pose(t:number){const c=t%8.4,roar=smooth(.7,1.5,c)*(1-smooth(4.6,5.8,c)),shake=roar*Math.sin(t*13)*.018;jaw.rotation.z=-.10-.62*roar+shake;tongue.rotation.z=.10*roar+.04*Math.sin(t*9)*roar;head.rotation.z=.02+.20*roar+.03*Math.sin(t*.8);head.rotation.y=.10*Math.sin(t*.55)*(1-roar)+shake*1.5;head.rotation.x=shake;const s=Math.sin(t*.75);torso.morphTargetInfluences![0]=Math.max(0,s)*.8;torso.morphTargetInfluences![1]=Math.max(0,-s)*.8;torso.scale.z=1+.018*Math.sin(t*1.9);arms.forEach((a,i)=>{a.rotation.z=.18*Math.sin(t*1.9+i)+.35*roar})}}
}
const breeze='{float k=dot(position,position);transformed.y+=k*.045*sin(uT*1.2+O.x*4.+O.z*2.);transformed.x+=k*.06*sin(uT*.8+O.z*5.);}'
const glow='outgoingLight+=diffuseColor.rgb*vec3(1.,.72,.40)*.35;'
const leafMat=(w:World)=>patch(w,w.mat(0xffffff,{vertexColors:true,roughness:.55,side:THREE.DoubleSide}).clone(),breeze,'',glow)
/** Rosettes of fronds: ground ferns and tree-fern crowns in one draw. */
function fronds(w:World,crowns:readonly (readonly [number,number,number,number,number])[],lo:number,hi:number){const per=w.mobile?9:13,R=w.rand;return w.scatter(crowns.length*per,frondGeometry(w,lo,hi,.55,.27,15),leafMat(w),(o,i)=>{const c=crowns[Math.floor(i/per)]!,a=(i%per)/per*TAU+R()*.4;o.position.set(c[0],c[1],c[2]);o.rotation.set(-c[4]*(.25+.75*R())+.1,a,0,'YXZ');o.scale.setScalar(c[3]*(.8+R()*.35));return hue(0xb7b08a,0xffffff,R())})}
function treeFerns(w:World,list:readonly (readonly [number,number,number,number,number])[]){const L:Limb[]=[],crowns:[number,number,number,number,number][]=[];for(const [x,y,z,h,s] of list){const lean=(hash(Math.round(x*9),1)-.5)*.5,n=9;for(let i=0;i<n;i++){const p=(k:number)=>new THREE.Vector3(x+lean*k*k,y+h*k,z);L.push({a:p(i/n),b:p((i+1)/n),ra:.11*s*(1.25-.35*i/n),rb:.095*s*(1.2-.35*i/n),ca:0x4a3524,cb:0x241911})}crowns.push([x+lean,y+h,z,1.45*s,.25],[x+lean,y+h-.02,z,1.1*s,.85])}limbs(L,8,w.mat(0xffffff,{vertexColors:true,roughness:.95,grain:'soil',grainScale:3}),w);return crowns}
/** Leathery pterosaurs on slow wingbeats. */
function pterosaurs(w:World,list:readonly {c:V3;r:number;s:number;v:number;p:number;color?:number}[]){
 const g=new THREE.BufferGeometry(),P:number[]=[],tri=(...v:number[])=>P.push(...v);for(const s of [1,-1]){const q=(x:number,y:number,z:number)=>[x,y,z*s];const A=q(.16,.0,.05),B=q(.22,.04,.5),C=q(-.05,.02,1.35),D=q(-.14,.0,.55),E=q(-.22,-.01,.05);for(const f of [[A,B,E],[B,D,E],[B,C,D]])s>0?tri(...f.flat()):tri(...f[0]!,...f[2]!,...f[1]!)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.computeVertexNormals()
 const wing=w.scatter(list.length,g,patch(w,w.mat(0x6b4634,{roughness:.7,side:THREE.DoubleSide}).clone(),'transformed.y+=abs(position.z)*(.12+.42*sin(uT*2.1+O.x*.2-abs(position.z)*.9));','','outgoingLight+=diffuseColor.rgb*vec3(1.,.6,.3)*.5;'),()=>{}),body=w.scatter(list.length,loftGeometry(w,[[-.30,0,0,.01,.01],[-.15,0,0,.05,.05],[.12,.01,0,.06,.055],[.26,.05,0,.035,.03],[.34,.09,0,.045,.035],[.50,.06,0,.02,.015],[.72,.02,0,.004,.004]],undefined,8),w.mat(0x5a3b2c,{roughness:.6}),()=>{}),crest=w.scatter(list.length,loftGeometry(w,[[.38,.10,0,.03,.012],[.24,.17,0,.022,.008],[.08,.23,0,.003,.003]],undefined,6),w.mat(0xc2562c,{roughness:.5}),()=>{}),o=new THREE.Object3D()
 return(t:number)=>{list.forEach((b,i)=>{const a=t*b.v+b.p;o.position.set(b.c[0]+Math.cos(a)*b.r,b.c[1]+.18*Math.sin(t*.7+i),b.c[2]+Math.sin(a)*b.r*.6);o.rotation.set(.32*Math.sign(b.v),-a-Math.PI/2*Math.sign(b.v),0,'YXZ');o.scale.setScalar(b.s);o.updateMatrix();for(const m of [wing,body,crest])m.setMatrixAt(i,o.matrix)});for(const m of [wing,body,crest])m.instanceMatrix.needsUpdate=true}
}
function volcano(w:World,pos:V3,r:number,h:number,smoke:number){
 const g=new THREE.CylinderGeometry(.14,1,1,w.seg(90),w.seg(44),true);g.translate(0,.5,0);const p=g.getAttribute('position'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),f=.14+.86*Math.pow(1-y,1.75),rr=f*(1+.16*(ridge(a*2.6,y*.9,3,3)-.55)*(1.2-y));p.setXYZ(i,Math.cos(a)*rr,y+(y>.97?.05*noise(a*2,3):0),Math.sin(a)*rr);hue(0x5a3b3c,0x8f6a58,.5+.8*fbm(a*4,y*7,3,2)).toArray(c,i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals()
 const m=w.add(g,patch(w,w.mat(0xffffff,{vertexColors:true,roughness:.95,side:THREE.DoubleSide,fog:false}).clone(),'','',`outgoingLight=mix(outgoingLight,${gl(0xe89a6a,.9)},.30+.35*smoothstep(.6,0.,(vP.y-(${pos[1].toFixed(1)}))/${h.toFixed(1)}));{vec3 l=(vP-vec3(${pos.map(v=>v.toFixed(1)).join(',')}))/vec3(${r.toFixed(1)},${h.toFixed(1)},${r.toFixed(1)});float a=atan(l.x,l.z)*2.4,c=abs(a+.55*sin(l.y*8.)+.25*n1(vec2(l.y*14.,2.))-.25),d=abs(a-1.1+.4*sin(l.y*11.+2.));float f=smoothstep(.16,.02,c)*smoothstep(.28,.9,l.y)+smoothstep(.10,.01,d)*smoothstep(.55,.95,l.y);outgoingLight+=vec3(4.6,.75,.10)*f*(.55+.6*n1(vec2(a*6.,l.y*26.+uT*.7)));}`),pos);m.scale.set(r,h,r);m.castShadow=false
 shade(w,new THREE.PlaneGeometry(smoke,smoke*1.35),`vec2 p=vec2((q.x-.36),q.y);p.x-=.34*pow(q.y,1.5);float wd=mix(.055,.40,pow(q.y,.75));float n=fb(vec2(p.x*5.+2.,q.y*4.6-t*.07)+.6*fb(vec2(p.x*9.,q.y*8.-t*.11)));float a=smoothstep(wd,wd*.25,abs(p.x)+(n-.5)*.22)*smoothstep(0.,.03,q.y)*smoothstep(1.,.55,q.y);float lit=smoothstep(-.35,.45,p.x/wd*.30+(n-.45)*2.4);vec3 c=mix(${gl(0x4a3a4a)},${gl(0xffb27a,1.1)},lit);c+=${gl(0xff5a1c,2.4)}*exp(-q.y*13.)*smoothstep(.3,.7,n);o=vec4(c,a*.94);`,[pos[0]+smoke*.14,pos[1]+h+smoke*.64,pos[2]+.5],{order:-4})
}
/** Hero: a tyrannosaur bellows across the valley as the volcano wakes. */
function roar(w:World){
 const h=(x:number,z:number)=>-.06+.09*noise(x*.8,z*.8,3)+.03*noise(x*4,z*4,5)-.6*smooth(-3,-9,z)+.32*smooth(1.3,2.6,Math.abs(x))
 shade(w,new THREE.PlaneGeometry(150,110),`vec2 p=vec2(q.x*7.,q.y*13.);float n=fb(p*vec2(.55,1.)+vec2(t*.012,0.)),m=fb(p*vec2(1.1,2.3)+4.+vec2(t*.02,0.));float y=q.y;vec3 c=mix(${gl(0xffc27a,1.35)},${gl(0xf0805a,.95)},smoothstep(.42,.58,y));c=mix(c,${gl(0x6b5a78,.8)},smoothstep(.56,.86,y));float cl=smoothstep(.46,.72,n*.65+m*.45);c=mix(c,mix(${gl(0xff9468,1.15)},${gl(0x584860,.9)},smoothstep(.5,.8,y)),cl*.75);c+=${gl(0xffd08a,1.5)}*exp(-distance(vec2(q.x*1.36,y),vec2(.93,.475))*9.);o=vec4(c,1.);`,[0,14,-70],{opaque:true,order:-9})
 volcano(w,[-4.2,-1.2,-52],18,15.6,23);ridgeCard(w,{z:-33,y:-1.4,w:60,h:9,top:0x9a5f58,foot:0xf0a06a,base:.18,amp:.42,freq:7,seed:3});ridgeCard(w,{z:-24,y:-1.4,w:44,h:7,top:0x6e4a48,foot:0xe08e5c,base:.10,amp:.36,freq:9,seed:8,order:-4})
 const ground=ink(w.terrain(26,26,120,(x,z)=>h(x,z-6),w.mat(0xffffff,{vertexColors:true,roughness:.96,grain:'soil',grainScale:9,grainDepth:1.2}),[0,0,-6]),pool(0,-.4,2.7,4.4,.5));{const p=ground.geometry.getAttribute('position'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)hue(0x5a3b26,0xa87448,.5+.8*fbm(p.getX(i),p.getZ(i),4,4)).lerp(new THREE.Color(0x5c6230),smooth(.1,.5,noise(p.getX(i)*.7,p.getZ(i)*.7+9))*.8).toArray(c,i*3);ground.geometry.setAttribute('color',new THREE.BufferAttribute(c,3))}
 const S=rex(w);S.root.scale.setScalar(1.0);S.root.rotation.y=-1.02;S.root.position.set(-.26,-.05,-.55);w.contact(-.16,-.2,1.5,1.2,.6,.02)
 const crowns=treeFerns(w,[[-1.85,.1,-3.0,3.7,.9],[1.75,.1,-4.2,3.0,.85],[-2.6,-.1,-6.5,4.4,1.0],[2.4,-.2,-8,4.0,1.0],[.9,-.3,-9.5,3.0,1.0]]);fronds(w,[...crowns,[-1.12,.05,1.6,.85,.8],[1.18,.05,1.3,.92,.8],[.95,.02,2.5,.60,.85],[-.85,.0,2.7,.55,.85],[-1.55,.1,-.8,.95,.7],[1.5,.1,-1.2,1.0,.7]],0x4a5a26,0xc9c062)
 const g=rockGeometry(w,3,.06);w.scatter(9,g,w.mat(0x7a5a44,{roughness:.9,grain:'stone',grainScale:2}),(o,i)=>{const r=[[-.3,.0,2.3,.30],[.45,.0,2.15,.18],[1.4,.05,.4,.40],[-1.35,.05,.5,.44],[.1,-.02,2.6,.12],[.72,0,2.6,.18],[-.6,0,2.2,.12],[1.2,.1,-2,.5],[-1.4,.1,-2.2,.4]][i]!;o.position.set(r[0]!,r[1]!,r[2]!);o.scale.set(r[3]!,r[3]!*.7,r[3]!);o.rotation.y=i*2})
 const fly=pterosaurs(w,[{c:[1.1,6.0,-6],r:2.0,s:.72,v:.24,p:.6},{c:[.2,6.6,-13],r:3.4,s:.75,v:.18,p:3.1},{c:[2.6,5.6,-15],r:2.4,s:.65,v:-.2,p:1.8}])
 w.lamp(0xff9a4a,26,[2.2,3.2,-2.4],8);w.lamp(0xffd2a0,24,[-.6,3.4,5.0],8)
 const breath=w.steam([.62,3.55,1.5],1.1,1.0,0xffd9b0,.3,.8);w.motes(70,{box:[5,6,5],center:[0,2.8,.5],size:.05,color:0xffa050,power:2.2,flow:[-.12,-.10,.02],opacity:.8});w.steam([-1.2,-.1,-1.6],5,1.5,0xffb98a,.35,.1)
 return(t:number)=>{S.pose(t);S.root.position.y=-.05+.012*Math.sin(t*1.9);fly(t);(breath.material as THREE.ShaderMaterial).uniforms.k!.value=.42*smooth(1.0,1.8,t%8.4)*(1-smooth(4.4,5.6,t%8.4))}
}
/** Long-necked browser; geometry is shared by the whole herd. */
function sauropod(w:World){
 const root=w.group(),hide=w.mat(0xffffff,{vertexColors:true,roughness:.7,grain:'leather',grainScale:14,grainDepth:.35}),tone:Tint=(u,v,q)=>{const n=.5+.5*fbm(q.x*2.6,q.y*2.6+q.z,4,3);return hue(0x5d6258,0x8f8c74,n).lerp(new THREE.Color(0x3f4a4a),smooth(.35,.75,noise(q.x*1.7,q.y*1.1+q.z*2,8)+.35)*.55).lerp(new THREE.Color(0xc4b596),smooth(1.55,1.1,q.y)*smooth(1.6,.8,Math.abs(q.x))*.8)}
 const spine=(s:number,n:number):S5[]=>[[-3.6,.95,s*.9,.015,.015],[-3.0,1.15,s*.62,.055,.05],[-2.3,1.42,s*.30,.12,.11],[-1.6,1.68,s*.1,.24,.20],[-.95,1.84,0,.46,.36],[-.30,1.90,0,.60,.50],[.35,2.02,0,.60,.50],[.85,2.22,0,.46,.36],[1.20,2.56,0,.30,.23],[1.62,3.00+n*.05,n*.02,.205,.165],[2.10,3.42+n*.12,n*.06,.155,.13],[2.60,3.72+n*.2,n*.12,.125,.105],[2.95,3.86+n*.28,n*.18,.11,.095]]
 const body=posed(w,[spine(.2,0),spine(1,1),spine(-.8,-1.4)],hide,root,tone,24);const leg=(x:number,z:number,f:number,top:number)=>loft(w,[[x,top,z*.8,.28,.20],[x+.02+f*.3,1.15,z,.205,.175],[x+f*.6,.65,z,.145,.135],[x+f*.9,.25,z,.135,.13],[x+f,.05,z,.165,.16],[x+f,-.02,z,.16,.155]],hide,root,tone,16)
 leg(.62,.33,.14,1.95);leg(.58,-.33,-.16,1.95);leg(-.55,.33,-.16,1.75);leg(-.60,-.33,.14,1.75)
 const head=w.group(root,2.95,3.88,.0);loft(w,[[-.10,-.02,0,.09,.085],[.02,.05,0,.13,.10],[.14,.04,0,.115,.09],[.30,-.03,0,.085,.08],[.40,-.05,0,.06,.07],[.42,-.05,0,.003,.003]],hide,head,tone,16);for(const s of [-1,1]){w.ball(.022,w.mat(0x0c0908,{roughness:.1,clearcoat:1}),[.09,.075,s*.082],head,10)}
 return{root,body,head}
}
function triceratops(w:World){
 const root=w.group(),hide=skin(w,9,.25),bone=w.mat(0xe6d5ae,{roughness:.35,clearcoat:.4}),tone:Tint=(u,v,q)=>{const c=cells(q.x*9,q.y*9+q.z*4,3),n=.5+.5*fbm(q.x*4,q.y*4,3,7);return hue(0x74552f,0x9f7a45,n).multiplyScalar(.75+.4*smooth(.02,.2,c.edge)).lerp(new THREE.Color(0xd6b98a),smooth(.62,.35,q.y)*.7)}
 loft(w,[[-1.65,.35,0,.02,.02],[-1.2,.58,0,.10,.09],[-.85,.82,0,.26,.22],[-.4,.98,0,.44,.40],[.05,1.0,0,.47,.43],[.45,.95,0,.38,.33],[.72,.88,0,.26,.24]],hide,root,tone,26)
 for(const [x,z,f,t] of [[.42,.28,.05,.85],[.38,-.28,-.08,.85],[-.55,.28,-.10,.95],[-.6,-.28,.08,.95]] as const)loft(w,[[x,t,z*.8,.20,.15],[x+f*.3,.5,z*1.05,.13,.12],[x+f*.8,.2,z*1.05,.10,.10],[x+f,.05,z*1.05,.125,.12],[x+f,-.01,z*1.05,.12,.115]],hide,root,tone,14)
 const head=w.group(root,.78,.92,0);loft(w,[[-.08,.05,0,.22,.20],[.12,.02,0,.24,.21],[.36,-.05,0,.18,.15],[.56,-.12,0,.12,.085],[.70,-.20,0,.05,.03],[.71,-.22,0,.003,.003]],hide,head,tone,20)
 const frill=new THREE.SphereGeometry(1,w.seg(40),w.seg(16),0,TAU,0,Math.PI*.42),fp=frill.getAttribute('position'),fc=new Float32Array(fp.count*3);for(let i=0;i<fp.count;i++){const x=fp.getX(i),y=fp.getY(i),z=fp.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x);fp.setXYZ(i,x*.62*(1+.035*Math.cos(a*17)*smooth(.6,.95,r)),(y-.6)*.28,z*.60*(1+.035*Math.cos(a*17)*smooth(.6,.95,r)));hue(0x8f5a34,0xd98a4a,smooth(.25,.9,Math.sin(r*13+Math.cos(a*2)))*.9).toArray(fc,i*3)}frill.setAttribute('color',new THREE.BufferAttribute(fc,3));frill.computeVertexNormals();const f=w.add(frill,w.mat(0xffffff,{vertexColors:true,roughness:.55,side:THREE.DoubleSide,grain:'leather',grainScale:3}),[-.10,.24,0],head,[0,0,1.05]);f.scale.set(1.05,1,1)
 for(const s of [-1,1]){loft(w,[[.12,.17,s*.12,.065,.06],[.30,.36,s*.16,.05,.048],[.52,.50,s*.17,.03,.03],[.76,.56,s*.16,.003,.003]],bone,head,undefined,12);w.ball(.034,w.mat(0x120c08,{roughness:.08,clearcoat:1}),[.20,.06,s*.195],head,12);w.ball(.008,w.mat(0xffffff,{glow:2}),[.22,.075,s*.225],head,8)}
 loft(w,[[.46,.02,0,.05,.045],[.54,.13,0,.03,.03],[.60,.20,0,.003,.003]],bone,head,undefined,10);return{root,head}
}
/** Wide: a sauropod herd wades home across the mirror lake at first light. */
function herd(w:World){
 const h=(x:number,z:number)=>-.55+.75*smooth(1.2,2.7,z+.35*Math.sin(x*.7))+.05*noise(x*2,z*2,3)+.8*smooth(-9,-14,z)*(.6+.4*noise(x*.2,1))+.30*smooth(6.2,8.4,Math.abs(x))
 shade(w,new THREE.PlaneGeometry(190,80),`vec2 p=vec2(q.x*15.,q.y*13.);float n=fb(p*vec2(.5,1.)+vec2(t*.014,0.)),m=fb(p*vec2(1.1,2.4)+4.+vec2(t*.02,0.));float y=q.y;vec3 c=mix(${gl(0xffd9a6,1.25)},${gl(0xf3a58c,1.0)},smoothstep(.44,.56,y));c=mix(c,${gl(0x7fa3b4,.95)},smoothstep(.54,.72,y));float cl=smoothstep(.45,.70,n*.65+m*.45);c=mix(c,mix(${gl(0xffb490,1.2)},${gl(0x8c8aa0,1.0)},smoothstep(.55,.8,y)),cl*.7);c+=${gl(0xffe0a8,1.6)}*exp(-distance(vec2(q.x*2.4,y),vec2(1.66,.49))*10.);o=vec4(c,1.);`,[0,5,-80],{opaque:true,order:-9})
 volcano(w,[-17,-1,-62],13,9.6,13);ridgeCard(w,{z:-44,y:-1,w:95,h:9,top:0x7f7f8c,foot:0xf3b894,base:.14,amp:.40,freq:14,seed:5});ridgeCard(w,{z:-30,y:-.8,w:70,h:6,top:0x5b6a68,foot:0xe0a888,base:.10,amp:.34,freq:16,seed:11,order:-4})
 const ground=ink(w.terrain(44,34,150,(x,z)=>h(x,z-7),w.mat(0xffffff,{vertexColors:true,roughness:.96,grain:'soil',grainScale:12}),[0,0,-7]),pool(0,-.6,9.4,8,.55));{const p=ground.geometry.getAttribute('position'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)hue(0x6a5338,0xa08a55,.5+.8*fbm(p.getX(i),p.getZ(i),4,4)).lerp(new THREE.Color(0x66782f),smooth(-.1,.4,noise(p.getX(i)*.7,p.getZ(i)*.7+9))*.85).toArray(c,i*3);ground.geometry.setAttribute('color',new THREE.BufferAttribute(c,3))}
 const shared=sauropod(w),beasts:{g:THREE.Object3D;body:THREE.Mesh;p:number;y:number;mirror:boolean}[]=[]
 const spots:[number,number,number,number,number][]=[[-4.5,-1.9,.86,.12,0],[.1,-4.4,.80,-.06,1.9],[3.6,-5.6,.74,.05,3.4],[-1.55,-1.3,.36,.16,5.0]]
 spots.forEach(([x,z,s,yaw,p],i)=>{for(const mirror of [false,true]){const g=i===0&&!mirror?shared.root:shared.root.clone(true);if(g.parent===null)w.scene.add(g);g.position.set(x,mirror?-.36:-.36,z);g.scale.set(s,mirror?-s:s,s);g.rotation.y=yaw;const body=g.children[0] as THREE.Mesh;if(mirror)g.traverse(o=>{o.castShadow=false});beasts.push({g,body,p,y:-.36,mirror})}})
 shade(w,new THREE.PlaneGeometry(60,24),`vec2 p=vec2(W.x*.8,W.z*2.6);float a=fb(p+vec2(t*.10,-t*.16)),b=fb(p*vec2(1.9,2.6)-vec2(t*.22,0.)+3.);float d=smoothstep(2.,-13.,W.z);vec3 c=mix(${gl(0x35525a)},${gl(0xf6b796,1.0)},clamp(d*.95+(a-.5)*.55,0.,1.));c+=${gl(0xffe2b0,1.8)}*smoothstep(.60,.82,b)*(.25+.75*exp(-pow((W.x-7.5)*.16,2.)));o=vec4(c,mix(.86,.62,smoothstep(1.5,-4.,W.z))+.16*a);`,[0,-.33,-9],{rot:[-Math.PI/2,0,0],order:1})
 const tri=triceratops(w);tri.root.position.set(5.2,.06,1.75);tri.root.rotation.y=Math.PI+.42;tri.root.scale.setScalar(.92);w.contact(5.2,1.75,1.3,.6,.5,.16)
 const crowns=treeFerns(w,[[-6.9,.0,.4,1.8,.95],[7.3,.1,-1.6,2.0,.95],[-7.9,.1,-1.8,2.3,.95],[8.0,.0,-.6,1.3,.75]]);fronds(w,[...crowns,[-6.1,.12,1.9,.85,.85],[-5.2,.05,2.2,.66,.85],[6.9,.15,1.8,.9,.85],[2.2,.02,2.5,.6,.85],[-1.6,.0,2.6,.55,.85],[3.1,.05,2.3,.6,.85],[-7.3,.2,1.5,.9,.8]],0x3f5a2c,0xb9c46a)
 const g=rockGeometry(w,3,.06);w.scatter(8,g,w.mat(0x7d6a55,{roughness:.85,grain:'stone',grainScale:2}),(o,i)=>{const r=[[-3.4,-.12,1.7,.36],[-2.9,-.2,1.35,.2],[1.1,-.18,1.5,.30],[.6,-.16,1.9,.16],[4.0,.1,2.9,.16],[-6.0,-.12,.9,.5],[6.9,.1,.8,.4],[2.9,-.25,.6,.26]][i]!;o.position.set(r[0]!,r[1]!,r[2]!);o.scale.set(r[3]!,r[3]!*.6,r[3]!);o.rotation.y=i*2})
 const fly=pterosaurs(w,[{c:[2.2,3.15,-3.5],r:2.3,s:.62,v:.22,p:2.2},{c:[-2.2,3.1,-9],r:3,s:.6,v:-.17,p:.4},{c:[6,3.4,-14],r:3.4,s:.75,v:.15,p:4}])
 w.lamp(0xffd2a0,14,[4.4,2.6,3.6],8);w.steam([0,-.4,-7],30,1.6,0xffe0c6,.30,.06);w.motes(110,{box:[17,3.4,3],center:[0,1.5,.8],size:.03,color:0xffdca0,power:1.5,flow:[.06,.03,.02],opacity:.7})
 return(t:number)=>{fly(t);tri.head.rotation.z=-.20+.16*Math.sin(t*.6);tri.head.rotation.y=.14*Math.sin(t*.37);for(const b of beasts){const s=Math.sin(t*.42+b.p),y=.012*Math.sin(t*.9+b.p);b.body.morphTargetInfluences![0]=Math.max(0,s);b.body.morphTargetInfluences![1]=Math.max(0,-s);b.g.position.y=b.y+(b.mirror?-y:y);const n=s>0?s:s*1.4,head=b.g.children[b.g.children.length-1]!;head.position.set(2.95,3.88+n*.28,n*.18);head.rotation.z=-.12+.12*Math.sin(t*.7+b.p)}}
}
export default {
 kind:'theme',id:'dinosaurs',title:'Dinosaurs',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,roar):createWorld(ctx,{...look,sky:{top:0x86a6b4,horizon:0xffcda0,ground:0x4a4a40,power:1.0},fog:{color:0xe8b797,near:14,far:62},sun:{dir:[1.1,.85,.75],color:0xffc68c,power:5,area:9.5},camera:{pos:[0,1.75,14],target:[0,1.32,0],fov:16.6,drift:.34},print:{air:.5,keep:[1.3,1.9],patch:[.5,.42,.60,.66]}},herd)
} satisfies ThemeAsset
