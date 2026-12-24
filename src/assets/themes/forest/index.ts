import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, hash, noise, ridge, smooth, TAU } from '../../kit/noise.ts'

const look:Look={
 sky:{top:0x7fa08a,horizon:0xf3e6b4,ground:0x2c3a22,power:1.0},fog:{color:0xb7c39a,near:7.5,far:27},
 sun:{dir:[.75,1.15,-.85],color:0xffdf9c,power:7.5,area:5.6},ambient:.78,
 camera:{pos:[0,1.55,10],target:[0,2.42,0],fov:34,drift:.32},
 exposure:.96,bloom:.6,tilt:.26,focusY:.36,saturation:1.06,shadowTint:0x5f7f78,lightTint:0x9a8c66,
 print:{air:.5,keep:[1.16,1.62],patch:[.62,.50,.66,.80]}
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
/** Bone of an implicit body: a tapering capsule, optionally flattened across z, melting into its neighbours over `k`. */
type Bone=readonly [ax:number,ay:number,az:number,bx:number,by:number,bz:number,ra:number,rb:number,flat:number,k:number]
/** One seamless hide over many bones: smooth-union field, meshed with surface nets, vertices settled onto the true surface. */
function hide(bones:readonly Bone[],lo:V3,hi:V3,cell:number,paint:(p:THREE.Vector3,n:THREE.Vector3)=>THREE.Color,uv:(p:THREE.Vector3)=>[number,number]){
 const M=bones.length,Q=new Float64Array(M*12);bones.forEach(([ax,ay,az,bx,by,bz,ra,rb,fl,k],i)=>{const s=1/fl,x=bx-ax,y=by-ay,z=(bz-az)*s;Q.set([ax,ay,az,x,y,z,ra,rb-ra,s,k,1/Math.max(1e-9,x*x+y*y+z*z)],i*12)})
 const reach=(o:number,x:number,y:number,z:number)=>{const ux=Q[o+3]!,uy=Q[o+4]!,uz=Q[o+5]!,px=x-Q[o]!,py=y-Q[o+1]!,pz=(z-Q[o+2]!)*Q[o+8]!,t=Math.min(1,Math.max(0,(px*ux+py*uy+pz*uz)*Q[o+10]!)),a=px-ux*t,b=py-uy*t,c=pz-uz*t;return Math.sqrt(a*a+b*b+c*c)-Q[o+6]!-Q[o+7]!*t}
 const f=(near:Int32Array,x:number,y:number,z:number)=>{let d=9;for(let i=0;i<near.length;i++){const o=near[i]!,e=reach(o,x,y,z),k=Q[o+9]!,h=Math.max(0,k-Math.abs(d-e))/k;d=Math.min(d,e)-h*h*k*.25}return d}
 const [X,Y,Z]=[0,1,2].map(i=>Math.ceil((hi[i]!-lo[i]!)/cell)+1) as [number,number,number],F=new Float32Array(X*Y*Z),id=new Int32Array(X*Y*Z).fill(-1),at=(i:number,j:number,k:number)=>i+X*(j+Y*k)
 // Coarse blocks first: only those the surface crosses are sampled, and only against the bones close by
 const S=5,[bx,by]=[Math.ceil(X/S),Math.ceil(Y/S)],lists:(Int32Array|null)[]=[],R=cell*S*1.32
 for(let c=0;c<Z;c+=S)for(let b=0;b<Y;b+=S)for(let a=0;a<X;a+=S){const e=Array.from({length:M},(_,i)=>reach(i*12,lo[0]+(a+S/2)*cell,lo[1]+(b+S/2)*cell,lo[2]+(c+S/2)*cell)),d=Math.min(...e),live=d<R&&d>-R-.05?Int32Array.from(e.flatMap((q,i)=>q<d+2*R+.18?[i*12]:[])):null;lists.push(live)
  for(let k=c;k<Math.min(Z,c+S);k++)for(let j=b;j<Math.min(Y,b+S);j++)for(let i=a;i<Math.min(X,a+S);i++)F[at(i,j,k)]=live?f(live,lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell):d}
 const P:number[]=[],N:number[]=[],U:number[]=[],C:number[]=[],I:number[]=[],p=new THREE.Vector3(),g=new THREE.Vector3(),e=cell*.3,v=new Float64Array(8),all=Int32Array.from({length:M},(_,i)=>i*12)
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){let m=0,sx=0,sy=0,sz=0;let neg=0;for(let c=0;c<8;c++)if((v[c]=F[at(i+(c&1),j+(c>>1&1),k+(c>>2))]!)<0)neg++;if(neg===0||neg===8)continue;for(const b of [1,2,4])for(let c=0;c<8;c++){if(c&b)continue;const a=v[c]!,q=v[c|b]!;if(a<0===q<0)continue;const t=a/(a-q);m++;sx+=(c&1)+(b===1?t:0);sy+=(c>>1&1)+(b===2?t:0);sz+=(c>>2)+(b===4?t:0)}const near=lists[Math.floor(i/S)+bx*(Math.floor(j/S)+by*Math.floor(k/S))]??all
  p.set(lo[0]+(i+sx/m)*cell,lo[1]+(j+sy/m)*cell,lo[2]+(k+sz/m)*cell);for(let r=0;r<2;r++){const d=r?0:f(near,p.x,p.y,p.z);g.set(f(near,p.x+e,p.y,p.z)-f(near,p.x-e,p.y,p.z),f(near,p.x,p.y+e,p.z)-f(near,p.x,p.y-e,p.z),f(near,p.x,p.y,p.z+e)-f(near,p.x,p.y,p.z-e)).normalize();if(!r)p.addScaledVector(g,-Math.max(-cell,Math.min(cell,d*.8)))}
  id[at(i,j,k)]=P.length/3;P.push(p.x,p.y,p.z);N.push(g.x,g.y,g.z);U.push(...uv(p));const c=paint(p,g);C.push(c.r,c.g,c.b)}
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const a=F[at(i,j,k)]!<0;for(const [dx,dy,dz] of [[1,0,0],[0,1,0],[0,0,1]] as const){if(a===F[at(i+dx,j+dy,k+dz)]!<0)continue;const [q,r,s,t]=dx?[at(i,j-1,k-1),at(i,j,k-1),at(i,j,k),at(i,j-1,k)]:dy?[at(i-1,j,k-1),at(i-1,j,k),at(i,j,k),at(i,j,k-1)]:[at(i-1,j-1,k),at(i,j-1,k),at(i,j,k),at(i-1,j,k)],A=id[q]!,B=id[r]!,D=id[s]!,E=id[t]!;a?I.push(A,B,D,A,D,E):I.push(A,D,B,A,E,D)}}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));o.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));o.setAttribute('color',new THREE.Float32BufferAttribute(C,3));o.setIndex(I);return o
}
const hue=(a:number,b:number,t:number)=>new THREE.Color(a).lerp(new THREE.Color(b),clamp(t))
type DeerStyle={antlers?:boolean;spots?:boolean;/** 0 alert … 1 drinking */graze?:number;look?:number;slim?:number}
/** Lit fur edge: low sun caught in the coat's outer hairs. */
const RIM='{float r=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6);outgoingLight+=(diffuseColor.rgb*1.4+vec3(.10,.065,.03))*vec3(1.,.80,.50)*r*(.35+.65*clamp(normal.y*.7+.5,0.,1.))*1.15;}'
/** Red deer under one seamless hide; nose along +x, hooves at y = 0. */
function deer(w:World,o:DeerStyle){
 const root=w.group(),slim=o.slim??1,stag=!!o.antlers,graze=o.graze??0,R=w.rand
 const coat=patch(w,w.mat(0xffffff,{vertexColors:true,roughness:.86,sheen:.5,sheenColor:new THREE.Color(0xffc98a),sheenRoughness:.6,grain:'soil',grainScale:1,grainDepth:.55}).clone(),'','{vec2 f=vBumpMapUv*vec2(16.,34.);float s=n1(f)*.55+n1(f*2.3+7.)*.45;diffuseColor.rgb*=mix(1.,.62+.76*s,smoothstep(-.75,-.45,vBumpMapUv.y));}',RIM),dark=w.mat(0x17110d,{roughness:.35,clearcoat:.5})
 const th=graze>.5?-graze*1.75:0,nk=(x:number,y:number):[number,number]=>[.50+x*Math.cos(th)-y*Math.sin(th),1.26+x*Math.sin(th)+y*Math.cos(th)],[n1x,n1y]=nk(.20,.33),[n2x,n2y]=nk(.435,.665),nr=stag?1:.74
 const B:Bone[]=[[-.52,1.17,0,.0,1.12,0,.245*slim,.27*slim,.80,.12],[.0,1.12,0,.34,1.11,0,.27*slim,.315*slim,.74,.14],[-.58,1.20,0,-.66,1.12,0,.215,.17,.78,.12],[.12,1.33,0,.40,1.35,0,.10,.12,.70,.16],[.44,1.08,0,.50,1.18,0,.19*slim,.20*slim,.78,.14],[.38,1.22,0,n1x,n1y,0,.245*slim*(stag?1:.84),.172*nr,.72,.18],[n1x,n1y,0,n2x,n2y,0,.172*nr,.120*(stag?1:.86),.80,.08]]
 const feet:[number,number][]=[];for(const [z,df,dh] of [[.128,-.10,-.15],[-.128,.15,.13]] as const){const f=.38+df,b=-.62+dh;B.push([.30,1.22,z*.85,.38,.98,z*.95,.13*slim,.135*slim,.72,.16],[.38,.98,z*.95,.34+df*.25,.80,z,.115*slim,.078,.80,.12],[.34+df*.25,.80,z,.37+df*.6,.49,z,.072,.049,.9,.07],[.37+df*.6,.49,z,.37+df*.75,.42,z,.050,.036,1,.03],[.37+df*.75,.42,z,f,.145,z,.033,.032,1,.03],[f,.145,z,f+.045,.055,z,.041,.036,1,.03]);B.push([-.50,1.18,z*.75,-.46,.96,z*.95,.19*slim,.165*slim,.66,.16],[-.46,.96,z*.95,-.42+dh*.3,.80,z,.155*slim,.095,.74,.12],[-.42+dh*.3,.80,z,-.67+dh*.75,.53,z,.088,.050,.86,.08],[-.67+dh*.75,.53,z,-.655+dh*.85,.43,z,.052,.037,1,.03],[-.655+dh*.85,.43,z,b,.145,z,.035,.034,1,.03],[b,.145,z,b+.045,.055,z,.043,.037,1,.03]);feet.push([f+.055,z],[b+.055,z])}
 const spineY=(x:number)=>{const d=x-.34,q=.5*(d+Math.sqrt(d*d+.012));return 1.38+(graze>.5?-.75:1.42)*q},tint=(p:THREE.Vector3,n:THREE.Vector3)=>{const k=.5+.5*fbm(p.x*7,p.y*12+p.z*6,3,2),neck=smooth(.36,.58,graze>.5?p.x:p.x*.62+(p.y-1.15)*.5),c=hue(0x7a431f,0xb9753a,k*.85+.1);c.lerp(new THREE.Color(0x3d2212),.70*smooth(.45,.98,n.y)*smooth(1.1,1.3,p.y+neck));if(stag)c.lerp(hue(0x3f2615,0x855130,k),neck*.85);c.lerp(new THREE.Color(0xdcbf95),.85*smooth(-.25,-.85,n.y)*smooth(.78,.90,p.y));c.lerp(new THREE.Color(0xd9ba8c),neck*(stag?.26:.7)*smooth(.25,.9,n.x*.85-n.y*.5));c.lerp(new THREE.Color(0xeeddbd),smooth(-.70,-.80,p.x)*smooth(.92,1.04,p.y));c.lerp(hue(0x4b2e1b,0x7a5232,k),.8*smooth(.86,.50,p.y));c.lerp(new THREE.Color(0x1d140e),smooth(.10,.065,p.y))
  if(o.spots){const a=p.x*7.5,b=p.y*8+(Math.floor(a)&1)*.5,d=Math.hypot(a-Math.floor(a)-.5,b-Math.floor(b)-.5);c.lerp(new THREE.Color(0xfff2da),smooth(.28,.17,d)*smooth(1.0,1.1,p.y)*smooth(.5,.3,p.x)*smooth(.2,.4,Math.abs(n.z)))}return c}
 const skin=hide(B,[-.96,-.03,-.34],[graze>.5?1.32:1.12,graze>.5?1.60:2.06,.34],w.mobile?.034:stag?.021:.026,tint,p=>[p.x*.9+p.z*.3,(p.y-spineY(p.x))]);w.add(skin,coat,[0,0,0],root)
 // Cloven hooves and dewclaws
 for(const [x,z] of feet)for(const s of [-1,1]){loft(w,[[x-.040,.075,z+s*.014,.020,.018],[x-.012,.050,z+s*.019,.034,.021],[x+.012,.022,z+s*.021,.040,.023],[x+.030,.004,z+s*.021,.044,.023]],dark,root,undefined,10);w.ball(.011,dark,[x-.085,.115,z+s*.022],root,8)}
 // Hair: short along the flanks, a shaggy ruff down a stag's throat
 {const P=skin.getAttribute('position'),N=skin.getAttribute('normal'),C=skin.getAttribute('color'),hair=new THREE.BufferGeometry(),n=new THREE.Vector3(),f=new THREE.Vector3(),q=new THREE.Vector3(),s=new THREE.Vector3(),m=new THREE.Matrix4(),pick:[number,number][]=[];hair.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,-.32,.12,.5,.32,.12,.5,0,0,1],3));hair.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(10),2));hair.setIndex([0,1,2,1,3,2,2,3,4]);hair.computeVertexNormals()
  const want=w.mobile?(stag?1500:350):stag?5200:1100;for(let tries=0;pick.length<want&&tries<want*8;tries++){const i=Math.floor(R()*P.count),x=P.getX(i),y=P.getY(i),ruff=stag?smooth(.40,.62,x*.62+(y-1.15)*.5):0;if(y<.50||(!ruff&&R()<.25))continue;pick.push([i,ruff])}
  w.scatter(pick.length,hair,patch(w,w.mat(0xffffff,{roughness:.8,side:THREE.DoubleSide}).clone(),'','','outgoingLight+=diffuseColor.rgb*vec3(1.,.80,.5)*.30;'),(o3,k)=>{const [i,ruff]=pick[k]!,under=clamp(N.getX(i)*.8-N.getY(i)*.6);n.fromBufferAttribute(N,i);const y=P.getY(i);f.set(y<.85?-.15:-1,y<.85?-1:-.28,0);if(ruff)f.lerp(q.set(-.42,-1,0),ruff);f.addScaledVector(n,-n.dot(f)).normalize().addScaledVector(n,.16+.24*ruff*under+.10*R());f.x+=(R()-.5)*.25;f.z+=(R()-.5)*.25;f.normalize();s.crossVectors(n,f).normalize();q.crossVectors(f,s);m.makeBasis(s,q,f);o3.quaternion.setFromRotationMatrix(m);o3.position.fromBufferAttribute(P,i).addScaledVector(n,-.004);const L=(.045+.030*R())*(y<.85?.62:1)*(1+ruff*(.50+1.75*under));o3.scale.set(.011+.009*R()+.006*ruff,L*.5,L);const c=new THREE.Color(C.getX(i),C.getY(i),C.getZ(i)).multiplyScalar(.72+.62*R());if(ruff)c.lerp(new THREE.Color(0x5a3219),.55*ruff*R());return c},root)}
 loft(w,[[-.72,1.27,0,.05,.05],[-.86,1.18,0,.055,.055],[-.91,1.03,0,.02,.02]],coat,root,()=>0xe8cfa6,10)
 const neck=w.group(root,.50,1.26,0);neck.rotation.z=th
 const head=w.group(neck,.45,.64,0);head.scale.setScalar(1.14);head.rotation.z=graze*.55;head.rotation.y=o.look??0
 const face:Tint=(u,v,q)=>hue(0x8a5228,0x5a3118,smooth(.05,.14,q.y)).lerp(new THREE.Color(0xd8c09a),smooth(-.09,-.16,q.y)*.9).lerp(new THREE.Color(0xc9ad84),.75*smooth(.030,.012,Math.hypot((q.x-.10)*.5,q.y-.055)-.012)).lerp(new THREE.Color(0x241a14),smooth(.29,.41,q.x)*smooth(-.15,-.09,q.y))
 loft(w,[[-.14,-.02,0,.08,.075],[-.06,.01,0,.125,.098],[.06,.025,0,.142,.112],[.18,-.015,0,.118,.085],[.29,-.060,0,.084,.060],[.38,-.090,0,.072,.057],[.425,-.103,0,.045,.042],[.437,-.107,0,.002,.002]],coat,head,face,22)
 w.ball(.036,dark,[.420,-.074,0],head,16).scale.set(.85,.8,1.2)
 for(const s of [-1,1]){w.ball(.034,w.mat(0x3a2112,{roughness:.6}),[.098,.055,s*.087],head,14).scale.set(1.25,1,.6);w.ball(.027,dark,[.104,.056,s*.096],head,14);w.ball(.007,w.mat(0xffffff,{glow:2}),[.118,.069,s*.119],head,8)}
 const ears=[-1,1].map(s=>{const g=w.group(head,-.04,.09,s*.075);loft(w,[[0,0,0,.03,.03],[-.05,.06,s*.11,.075,.024],[-.09,.105,s*.23,.066,.016],[-.12,.13,s*.34,.004,.003]],coat,g,(u,v)=>v>.25&&v<.75?0x6b3c1e:0xcaa27a,12,[0,.3,1]);return g})
 if(o.antlers){const list:Limb[]=[],bone=(t:number)=>hue(0x8a6a48,0xfff0cc,t*1.1).getHex();for(const s of [-1,1]){const curve=new THREE.CatmullRomCurve3([[-.01,.10,.05],[-.12,.30,.15],[-.24,.58,.34],[-.20,.86,.50],[-.04,1.10,.55],[.06,1.26,.50]].map(([x,y,z])=>new THREE.Vector3(x!,y!,z!*s))),n=16,r=(t:number)=>.047*(1-t*.66);for(let i=0;i<n;i++)list.push({a:curve.getPoint(i/n),b:curve.getPoint((i+1)/n),ra:r(i/n),rb:r((i+1)/n),ca:bone(i/n),cb:bone((i+1)/n)})
   for(const [t,x,y,z,len] of [[.05,1,.35,.25,.34],[.17,1,.5,.35,.26],[.44,1,.55,.45,.34],[.68,-.55,.9,.55,.28],[.74,1,.75,-.1,.27],[.88,-.3,1,.15,.22]] as const){let a=curve.getPoint(t);const d=new THREE.Vector3(x,y,z*s).normalize();let q=r(t)*.85;for(let k=0;k<5;k++){const b=a.clone().addScaledVector(d,len/5);list.push({a,b,ra:q,rb:q*.72,ca:bone(.25+t*.5+k*.12),cb:bone(.3+t*.5+k*.16)});a=b;q*=.72;d.y+=.13;d.normalize()}}}limbs(list,w.mobile?6:9,w.mat(0xffffff,{vertexColors:true,roughness:.5,grain:'soil',grainScale:2}),w,head)}
 return{root,neck,head,ears,feet,pose(t:number,k=1){head.rotation.y=(o.look??0)+.16*Math.sin(t*.37)*k;head.rotation.z=graze*.55+.04*Math.sin(t*.53);ears.forEach((e,i)=>{const tw=Math.pow(Math.max(0,Math.sin(t*.9+i*2.1)),18);e.rotation.x=(i?1:-1)*(.12*Math.sin(t*.5+i)+.45*tw*Math.sin(t*22))})}}
}
/** Ridged bark with buttress roots and moss on the shaded side. */
function trunkGeometry(w:World,s:number,moss:number,flare=1,m0=44,n0=40){
 const m=w.seg(m0),n=w.seg(n0),g=new THREE.CylinderGeometry(1,1,1,m,n,true);g.translate(0,.5,0);const p=g.getAttribute('position'),c=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),ca=Math.cos(a),sa=Math.sin(a),root=Math.exp(-y*13)*flare,b=ridge(ca*3.1+s+sa*1.2,sa*3.1+y*5.5+ca,3,2),r=(1-.22*y)*(1+root*(.75+.75*Math.pow(.5+.5*Math.cos(a*5+s+Math.sin(a*2+s)),2)))+.085*(b-.5)+.04*noise(y*7+s,ca*2)
  p.setXYZ(i,ca*r+.10*Math.sin(y*4+s),y,sa*r+.07*Math.cos(y*3+s));const green=clamp(moss*(smooth(-.3,.6,noise(ca*2+s,y*6+sa))*.7+root*1.2+.25*smooth(-.2,.8,-ca))),q=hue(0x2f241a,0x8a7358,smooth(.35,.95,b));q.lerp(hue(0x3f5a22,0x8fa63e,smooth(.4,.95,b)),green);q.toArray(c,i*3)}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return g
}
/** Arching fern frond with paired, drooping leaflets along +z. */
function frondGeometry(w:World){
 const P:number[]=[],U:number[]=[],C:number[]=[],n=w.mobile?9:15,at=(t:number)=>new THREE.Vector3(0,.62*Math.sin(t*2.15),t*.95),push=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,k:number)=>{for(const v of [a,b,c]){P.push(v.x,v.y,v.z);U.push(v.z,v.x);const q=hue(0x4c7a2a,0xb6cf5e,k*(v===c?1:.6));C.push(q.r,q.g,q.b)}}
 for(let i=0;i<n;i++){const t=.10+i/n*.9,a=at(t),b=at(t+.055),len=.34*Math.sin(Math.PI*Math.pow(1-t*.96,.72))+.015;for(const s of [-1,1]){const tip=a.clone().add(new THREE.Vector3(s*len,-.16*len,len*.35)),mid=a.clone().lerp(tip,.5).add(new THREE.Vector3(0,.015,.05*len+.02));push(a,mid,b,t);push(a,tip,mid,t)}
  const e=at(t-.02).add(new THREE.Vector3(.008,0,0)),f=at(t-.02).add(new THREE.Vector3(-.008,0,0));push(e,f,at(Math.min(1,t+.07)),.1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g
}
const THIN='outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.62)*.42*GLOW;'
/** Undergrowth shares three breeze-driven meshes. */
function undergrowth(w:World,h:(x:number,z:number)=>number,ferns:readonly (readonly [number,number,number])[],grass:{n:number;box:readonly [number,number,number,number];h:number;clear?:(x:number,z:number)=>boolean}[]){
 const R=w.rand,back=(glow:number)=>THIN.replace('GLOW',glow.toFixed(2)),per=w.mobile?8:11
 w.scatter(ferns.length*per,frondGeometry(w),patch(w,w.mat(0xffffff,{vertexColors:true,roughness:.55,side:THREE.DoubleSide}).clone(),'{float k=position.z*position.z;transformed.y+=k*.05*sin(uT*1.3+O.x*4.+O.z*2.);transformed.x+=k*.06*sin(uT*.9+O.z*5.);}','',back(.9)),(o,i)=>{const f=ferns[Math.floor(i/per)]!,a=i%per/per*TAU+R()*.5;o.position.set(f[0],h(f[0],f[1])-.03,f[1]);o.rotation.set(-.15-.45*R(),a,0,'YXZ');o.scale.setScalar(f[2]*(.75+R()*.4));return hue(0x9fb36a,0xffffff,R())})
 const blade=new THREE.PlaneGeometry(.045,1,1,4);blade.translate(0,.5,0);const p=blade.getAttribute('position');for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)*(1-y*y*.92));p.setZ(i,.28*y*y)}blade.computeVertexNormals()
 for(const q of grass)w.scatter(w.mobile?Math.round(q.n*.45):q.n,blade,patch(w,w.mat(0xffffff,{roughness:.6,side:THREE.DoubleSide}).clone(),'{float k=position.y*position.y;transformed.x+=k*(.10*sin(uT*1.4+O.x*2.2+O.z*1.3)+.04*sin(uT*3.1+O.x*9.));}','diffuseColor.rgb*=.55+.6*smoothstep(0.,.35,vP.y-0.);',back(1.0)),o=>{let x=0,z=0,k=0;do{x=q.box[0]+R()*(q.box[1]-q.box[0]);z=q.box[2]+R()*(q.box[3]-q.box[2])}while(q.clear?.(x,z)&&k++<8);o.position.set(x,h(x,z)-.02,z);o.rotation.set(0,R()*TAU,(R()-.5)*.5);o.scale.set(1,q.h*(.35+R()*R()*1.1),1);return hue(0x55782c,0xb9bf58,R())})
}
function foliage(w:World,n:number,place:(o:THREE.Object3D,i:number)=>number,glow:number){
 const g=new THREE.BufferGeometry(),P:number[]=[],rim=[[0,0],[.034,.025],[.05,.065],[.043,.115],[.02,.165],[0,.20]],at=(x:number,y:number)=>P.push(x*.8,y*.8,Math.abs(x)*.35-y*y*.9);for(const s of [1,-1])for(let i=0;i<5;i++){const a=rim[i]!,b=rim[i+1]!;at(0,a[1]!);at(a[0]!*s,a[1]!);at(b[0]!*s,b[1]!)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.computeVertexNormals()
 const m=w.scatter(w.mobile?Math.round(n*.45):n,g,patch(w,w.mat(0xffffff,{roughness:.5,side:THREE.DoubleSide}).clone(),'transformed.x+=.035*sin(uT*1.7+O.x*3.+O.y*5.)+.02*sin(uT*4.+O.z*11.);','',THIN.replace('GLOW',glow.toFixed(2))),(o,i)=>{const k=place(o,i);o.rotation.set(w.rand()*TAU,w.rand()*TAU,w.rand()*TAU);return hue(0x2f4a1c,0xc7cf55,k)});return m
}
const mist=(w:World,z:number,y:number,width:number,height:number,k:number,color:number,speed=.03)=>shade(w,new THREE.PlaneGeometry(width,height),`float n=fb(vec2(q.x*${(width/3).toFixed(1)}+t*${speed},q.y*${(height/1.6).toFixed(1)}-t*.012));float e=smoothstep(0.,.35,q.y)*smoothstep(1.,.35,q.y)*smoothstep(0.,.15,q.x)*smoothstep(1.,.85,q.x);o=vec4(${gl(color,1.05)},e*smoothstep(.22,.72,n)*${k.toFixed(2)});`,[0,y,z],{order:2})
const shafts=(w:World,z:number,width:number,height:number,k:number,sx:number,order=4)=>shade(w,new THREE.PlaneGeometry(width,height),`vec2 d=(q-vec2(${sx.toFixed(2)},1.22))*vec2(${(width/height).toFixed(2)},1.);float a=atan(d.x,-d.y),l=length(d);float r=smoothstep(.42,.80,n1(vec2(a*13.+t*.03,2.+t*.05)))*(.55+.45*n1(vec2(a*41.,t*.12)));r*=.75+.35*fb(q*vec2(5.,7.)+t*.05);o=vec4(${gl(0xffe3a0,1)}*r*exp(-l*.95)*smoothstep(0.,.35,q.y)*smoothstep(0.,.1,q.x)*smoothstep(1.,.9,q.x)*${k.toFixed(2)},1.);`,[0,height/2-.6,z],{add:true,order})
function toadstools(w:World,list:readonly (readonly [number,number,number,number])[]){
 const cap=w.paint(128,64,(u,v)=>{let d=9;for(let i=0;i<26;i++){const a=hash(i,1),b=.25+hash(i,2)*.7,x=Math.abs(((u-a+1.5)%1)-.5)*Math.max(.15,Math.sin(b*2.2))*2.4;d=Math.min(d,Math.hypot(x,(v-b))/(.035+.03*hash(i,3)))}return d<1?[.97,.93,.83]:[.72+.08*noise(u*9,v*5),.13,.07]})
 const cg=new THREE.LatheGeometry(new THREE.SplineCurve([[.20,.0],[.27,.02],[.25,.10],[.15,.19],[.001,.22]].map(([a,b])=>new THREE.Vector2(a,b))).getPoints(18),w.seg(28)),sg=new THREE.LatheGeometry(new THREE.SplineCurve([[.07,0],[.055,.12],[.042,.32],[.09,.335],[.045,.36],[.045,.46],[.21,.485],[.24,.48]].map(([a,b])=>new THREE.Vector2(a,b))).getPoints(26),w.seg(18))
 w.scatter(list.length,cg,w.mat(0xffffff,{map:cap,roughness:.3,clearcoat:.5}),(o,i)=>{const m=list[i]!;o.position.set(m[0],m[1]+.47*m[3],m[2]);o.scale.setScalar(m[3])});w.scatter(list.length,sg,w.mat(0xf0e6cf,{roughness:.7,side:THREE.DoubleSide,grain:'plaster'}),(o,i)=>{const m=list[i]!;o.position.set(m[0],m[1],m[2]);o.scale.setScalar(m[3])})
}
const mossy=(w:World)=>w.mat(0xffffff,{vertexColors:true,roughness:.95,grain:'soil',grainScale:3,grainDepth:1.2})
function paintGround(m:THREE.Mesh,f:(x:number,z:number)=>THREE.Color){const p=m.geometry.getAttribute('position'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)f(p.getX(i),p.getZ(i)).toArray(c,i*3);m.geometry.setAttribute('color',new THREE.BufferAttribute(c,3))}
function mossRocks(w:World,list:readonly (readonly [number,number,number,number,number,number])[]){const g=rockGeometry(w,5,.05),p=g.getAttribute('position'),n=g.getAttribute('normal'),c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)hue(0x5b5a50,0x6f8a35,smooth(.15,.75,n.getY(i)+.35*noise(p.getX(i)*4,p.getZ(i)*4))).toArray(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(c,3));w.scatter(list.length,g,mossy(w),(o,i)=>{const r=list[i]!;o.position.set(r[0],r[1],r[2]);o.scale.set(r[3],r[4],r[5]);o.rotation.y=i*2.1})}
/** Hero: a red stag listens on a mossy knoll as the first sun reaches the forest floor. */
function stag(w:World){
 const h=(x:number,z:number)=>{const d=Math.hypot((x+.15)*.85,z*.95),top=smooth(1.45,.75,d);return .52*smooth(2.6,.75,d)+(1-top)*.10*noise(x*.9,z*.9,3)-.10*smooth(1,4,z)},R=w.rand
 const ground=ink(w.terrain(18,24,110,(x,z)=>h(x,z-5),mossy(w),[0,0,-5]),pool(-.05,.3,2.5,4.4));paintGround(ground,(x,z)=>hue(0x3a4a1d,0x7f8c3a,.5+.7*fbm(x*1.4,z*1.4,3,4)).lerp(new THREE.Color(0x4f3a22),smooth(.1,.5,noise(x*.8,z*.8+4))*.7))
 const bark=w.mat(0xffffff,{vertexColors:true,roughness:.92,grain:'soil',grainScale:4,grainDepth:.8,side:THREE.DoubleSide})
 /** Boles thin out into the paper before they reach the trim. */
 const rise='1.-smoothstep(1.6,5.1,W.y+.5*inkN(W.xy*1.3+W.z))',near=trunkGeometry(w,1,.85);for(const [x,z,r,l,a] of [[2.03,-1.95,.32,13,2.2]] as const){const m=ink(w.add(near,bark,[x,h(x,z)-.15,z]),'1.-smoothstep(5.9,6.5,W.y+.2*inkN(W.xy*1.3))');m.scale.set(r,l,r);m.rotation.y=a}
 const farTrunk=trunkGeometry(w,4,.5,.8,26,26);ink(w.scatter(26,farTrunk,bark,(o,i)=>{let z=-2.9-i*.55-R()*.6;if(Math.abs(z+6.5)<.9)z-=1.8;const s=i%2?1:-1,x=s*(.75+R()*(1.2+i*.30))+(i%5===0?s*.4:0);o.position.set(x,h(x,z+5)-.2,z);const r=.16+R()*.22;o.scale.set(r,12,r);o.rotation.set((R()-.5)*.05,R()*6,(R()-.5)*.07)}),rise)
 const S=deer(w,{antlers:true,look:.25});S.root.position.set(-.28,h(-.15,.0)-.012,.0);S.root.rotation.y=-.62;S.root.scale.setScalar(1.14);w.contact(-.25,.02,1.0,.62,.42,h(-.15,0)+.02);const hoof=S.feet.map(([x,z])=>[-.28+1.14*(x*Math.cos(.62)-z*Math.sin(.62)),1.14*(x*Math.sin(.62)+z*Math.cos(.62))] as const);for(const [x,z] of hoof)w.contact(x-.03,z,.17,.10,.85,h(x,z)+.024)
 undergrowth(w,(x,z)=>h(x,z),[[-1.42,1.70,.74],[1.45,1.35,1.05],[1.05,2.4,.62],[-.95,2.75,.62],[-1.7,-.8,.9],[1.75,-1.6,1],[.9,-2.6,.8],[-1.1,-3.2,.9],[2.0,.5,.8]],[{n:1500,box:[-2.4,2.4,-2.5,3.4],h:.34,clear:(x,z)=>Math.hypot((x+.05)/2.15,(z-.4)/3.4)>.8+.25*R()||Math.hypot(x-.35,z-3.1)<.25||hoof.some(([a,b])=>Math.abs(x-a)<.17&&z>b-.10&&z<b+.75)},{n:260,box:[-1.1,1.0,-.7,1.0],h:.075}])
 toadstools(w,[[-.30,h(-.3,2.35)-.03,2.35,.72],[-.06,h(-.06,2.5)-.03,2.5,.46],[-.52,h(-.52,2.6)-.03,2.6,.34]]);mossRocks(w,[[.72,.05,2.35,.42,.26,.34],[1.02,.02,2.55,.26,.18,.26],[-1.4,.05,.6,.4,.3,.35]])
 // Beech boughs: they leave the near bole, arch over the antlers and thin out to single leaves; the bole itself ends inside its own crown.
 const twigs:Limb[]=[],sprays:THREE.Vector3[]=[],wood=(a:THREE.Vector3,b:THREE.Vector3,ra:number,rb:number)=>twigs.push({a:a.clone(),b:b.clone(),ra,rb,ca:0x3b2f22,cb:0x4a3b29}),bough=(pts:readonly V3[],r:number,n:number,len:number)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),K=14;for(let i=0;i<K;i++)wood(c.getPoint(i/K),c.getPoint((i+1)/K),r*(1-.86*i/K),r*(1-.86*(i+1)/K))
  for(let i=0;i<n;i++){const t=.16+.84*(i+.4*R())/n,a=c.getPoint(t),d=c.getTangent(t).multiplyScalar(.75).add(new THREE.Vector3(0,[.75,-.55,.30,-.85,.5,-.2][i%6]!,(i%2?1:-1)*.6)).normalize(),L=len*(1.12-.55*t)*(.55+.8*R()),b=a.clone().addScaledVector(d,L*.55);d.y-=.5;const e=b.clone().addScaledVector(d.normalize(),L*.45),q=r*.30*(1.1-t);wood(a,b,q,q*.7);wood(b,e,q*.7,q*.35);for(const k of [.45,.8])sprays.push(a.clone().lerp(b,k));sprays.push(b,b.clone().lerp(e,.55),e)}}
 bough([[2.0,4.55,-1.9],[1.66,5.02,-1.72],[1.12,5.52,-1.55],[.36,5.84,-1.4],[-.45,5.98,-1.3],[-1.30,5.86,-1.2]],.095,19,.92);bough([[2.02,5.20,-1.95],[1.70,5.70,-1.85],[1.20,6.02,-1.75],[.62,6.16,-1.65]],.07,11,.80);bough([[2.06,5.1,-1.72],[2.17,5.6,-1.45],[2.10,6.12,-1.35]],.06,19,.60);bough([[2.0,5.6,-1.7],[1.84,5.95,-1.5],[1.62,6.25,-1.45]],.05,9,.60)
 limbs(twigs,5,w.mat(0xffffff,{vertexColors:true,roughness:.9}),w)
 foliage(w,w.mobile?4600:2500,(o,i)=>{const p=sprays[i%sprays.length]!;o.position.set(p.x+(R()-.5)*.24,p.y+(R()-.5)*.17,p.z+(R()-.5)*.24);o.scale.setScalar(.72+R()*.72);return .10+R()*.60+.32*smooth(5.3,6.2,p.y)},.8)
 w.air(foliage(w,1900,o=>{o.position.set((R()-.5)*9,5.5+R()*3.2-1.2*Math.abs(R()-.5),-3.5-R()*5);o.scale.setScalar(1.3+R()*1.1);return .5+R()*.5},.9))
 mist(w,-2.2,1.5,11,3.2,.55,0xe9e6bd);mist(w,-6.5,2.4,20,6,.8,0xf4e9bb,.02);mist(w,1.35,.65,8,1.5,.16,0xe6e9cd,.05);shafts(w,-2.4,9,9,1.25,.86);shafts(w,1.9,6,8,.40,.95,7)
 w.lamp(0xffe2a8,16,[-1.2,3.2,3.6],8)
 w.motes(90,{box:[4.2,5,4],center:[0,2.4,.8],size:.045,color:0xffe9a0,power:1.7,flow:[-.05,.04,.02],opacity:.75})
 const breath=w.steam([1.12,2.58,.8],.5,.5,0xfff6dc,.2,.5);const leaf=w.scatter(7,new THREE.CircleGeometry(.055,10).scale(.42,1,1),w.mat(0xd8b84a,{side:THREE.DoubleSide,roughness:.6}),()=>{}),o=new THREE.Object3D()
 return(t:number)=>{S.pose(t);S.root.scale.set(1.14,1.14*(1+.004*Math.sin(t*1.5)),1.14*(1+.012*Math.sin(t*1.5)));(breath.material as THREE.ShaderMaterial).uniforms.k!.value=.20*smooth(.1,.9,Math.sin(t*1.5-.6));for(let i=0;i<7;i++){const k=(t*.055*(1+.3*hash(i,1))+hash(i,2))%1,a=t*1.1+i*2;o.position.set(-1.8+3.6*hash(i,3)+.28*Math.sin(a),5.6-5.4*k,.2+1.8*hash(i,4)+.2*Math.cos(a*.8));o.rotation.set(a,a*.7,Math.sin(a));o.scale.setScalar(smooth(0,.06,k)*smooth(1,.93,k));o.updateMatrix();leaf.setMatrixAt(i,o.matrix)}leaf.instanceMatrix.needsUpdate=true}
}
/** Red fox, nose along +x. */
function fox(w:World){
 const g=w.group(),m=w.mat(0xffffff,{vertexColors:true,roughness:.8,sheen:.7,sheenColor:new THREE.Color(0xffb070),grain:'soil',grainScale:3,grainDepth:.3}),fur:Tint=(u,v,q)=>hue(0xb4521a,0xd97a2c,.5+.6*noise(q.x*14,q.y*20)).lerp(new THREE.Color(0xf6e9d4),smooth(.40,.33,q.y)*smooth(-.3,.1,q.x)),leg:Tint=(u,v,q)=>hue(0xb4521a,0x1b1310,smooth(.26,.14,q.y))
 loft(w,[[-.36,.46,0,.03,.03],[-.30,.46,0,.10,.08],[-.10,.45,0,.115,.085],[.14,.45,0,.13,.09],[.28,.50,0,.11,.08],[.42,.60,0,.075,.06]],m,g,fur,18)
 for(const [x,z,d] of [[.20,.055,.06],[.16,-.055,-.03],[-.26,.055,.03],[-.30,-.055,-.04]] as const)loft(w,[[x,.42,z,.07,.045],[x-.01,.28,z,.038,.03],[x+d*.6,.13,z,.022,.02],[x+d,.02,z,.022,.022],[x+d+.035,.012,z,.02,.022]],m,g,leg,10)
 const tail=w.group(g,-.33,.47,0);loft(w,[[.02,0,0,.03,.03],[-.12,-.06,0,.055,.05],[-.32,-.14,0,.085,.075],[-.50,-.15,0,.065,.06],[-.60,-.12,0,.005,.005]],m,tail,(u)=>hue(0xc4611f,0xfff4e2,smooth(.72,.82,u)),14)
 const head=w.group(g,.43,.64,0);loft(w,[[-.09,-.02,0,.04,.04],[-.02,.0,0,.082,.085],[.07,-.01,0,.070,.070],[.16,-.035,0,.034,.032],[.24,-.045,0,.020,.018],[.255,-.045,0,.002,.002]],m,head,(u,v,q)=>hue(0xc4611f,0xfff0da,smooth(.0,-.03,q.y+.012*q.x)),16);w.ball(.017,w.mat(0x120d0b,{roughness:.25}),[.25,-.035,0],head,10)
 for(const s of [-1,1]){loft(w,[[-.02,.05,s*.045,.035,.014],[-.025,.12,s*.058,.024,.010],[-.03,.18,s*.066,.002,.002]],m,head,u=>u>.6?0x1b1310:0xb4521a,8);w.ball(.011,w.mat(0x120d0b,{roughness:.1,clearcoat:1}),[.075,.018,s*.056],head,10)}
 return{g,tail,head}
}
/** Wide: hind and fawn come down to a misty brook; a fox pauses on the fallen trunk. */
function brook(w:World){
 const R=w.rand,bed=(x:number)=>-.15+.55*Math.sin(x*.32+.6),h=(x:number,z:number)=>.52*smooth(.35,1.8,Math.abs(z-bed(x)))-.16+.10*noise(x*.8,z*.8,3)+.35*smooth(-2,-7,z)
 const ground=ink(w.terrain(40,24,120,h,mossy(w)),pool(0,-.4,9.4,5.6,.5));paintGround(ground,(x,z)=>hue(0x3b4d20,0x86943e,.5+.7*fbm(x*1.2,z*1.4,3,4)).lerp(new THREE.Color(0x6a5a40),smooth(.75,.3,Math.abs(z-bed(x)))))
 shade(w,new THREE.PlaneGeometry(40,6),`float s=W.z-(-.15+.55*sin(W.x*.32+.6));vec2 p=vec2(W.x*.9-t*.55,s*3.2);float a=fb(p*1.3),b=fb(p*vec2(2.4,3.)+a*1.5-t*.3);float refl=.5+.5*sin(W.x*2.1+a*2.4)*n1(vec2(W.x*1.4,3.));vec3 c=mix(${gl(0x1c2f24)},${gl(0xe9e2b0,1.0)},smoothstep(.25,.85,refl*.55+.45*a));c+=${gl(0xfff0c0,1.6)}*pow(smoothstep(.52,.78,b),3.);o=vec4(c,.86*smoothstep(1.05,.75,abs(s)));`,[0,.02,-.2],{rot:[-Math.PI/2,0,0],order:1})
 const bark=w.mat(0xffffff,{vertexColors:true,roughness:.92,grain:'soil',grainScale:4,grainDepth:.8,side:THREE.DoubleSide}),rise='1.-smoothstep(1.3,3.3,W.y+.35*inkN(W.xy*1.1+W.z))',near=trunkGeometry(w,1,.85);for(const [x,z,r,a] of [[-7.3,-.9,.44,0],[7.7,-1.3,.46,2],[1.9,-2.7,.42,1]] as const){const m=ink(w.add(near,bark,[x,h(x,z)-.15,z]),rise);m.scale.set(r,9,r);m.rotation.y=a}
 ink(w.scatter(44,trunkGeometry(w,4,.5,.8,26,26),bark,(o,i)=>{let z=-3.5-(i%11)*.95-R()*.6;if(Math.abs(z+7)<1)z-=2;const x=(i/44-.5)*30+(R()-.5)*2;o.position.set(x,h(x,z)-.2,z);const r=.17+R()*.26;o.scale.set(r,10,r);o.rotation.set((R()-.5)*.05,R()*6,(R()-.5)*.08)}),`(${rise})*(1.-smoothstep(.53,.61,abs(W.x)/(13.7-W.z)))`)
 // Fallen trunk bridging the brook
 const log=w.add(trunkGeometry(w,9,1.0,.35),bark,[7.2,.72,-1.2],undefined,[.10,.22,1.52]);log.scale.set(.30,4.6,.30)
 const doe=deer(w,{graze:0,look:.35,slim:.84});doe.root.position.set(-3.3,h(-3.3,-1.45),-1.45);doe.root.rotation.y=-.25;doe.root.scale.setScalar(1.02);const fawn=deer(w,{spots:true,graze:.92,slim:.82});fawn.root.position.set(-1.25,h(-1.25,-1.35),-1.35);fawn.root.rotation.y=-.45;fawn.root.scale.setScalar(.64);w.contact(-3.3,-1.45,.95,.4,.45,h(-3.3,-1.45)+.03);w.contact(-1.25,-1.35,.6,.3,.45,h(-1.25,-1.35)+.03)
 const f=fox(w);f.g.position.set(4.75,.985,-.98);f.g.rotation.y=Math.PI+.35;f.g.scale.setScalar(.98)
 undergrowth(w,h,[[-6.2,1.5,.9],[-5.0,-1.6,.8],[-6.6,-1.2,1],[-.2,-2.0,.8],[1.1,-1.9,.95],[2.9,-2.1,.9],[7.1,.95,.9],[3.0,1.7,.75],[-2.1,1.9,.7],[8.4,1.2,.9],[-8.4,1.5,1]],[{n:2300,box:[-9.5,9.5,-3.2,3.6],h:.30,clear:(x,z)=>Math.abs(z-bed(x))<.72}])
 mossRocks(w,[[-4.6,.02,.35,.5,.3,.36],[-.4,-.02,.25,.36,.2,.3],[.45,-.04,-.1,.28,.17,.24],[2.4,.0,.5,.55,.3,.4],[3.3,-.02,.1,.3,.2,.3],[6.1,.06,1.3,.42,.3,.35],[-5.4,.05,1.0,.35,.22,.3]]);toadstools(w,[[-4.0,h(-4,1.55)-.03,1.55,.75],[-3.72,h(-3.72,1.75)-.03,1.75,.5],[-4.25,h(-4.25,1.8)-.03,1.8,.38]])
 w.air(foliage(w,3000,o=>{const x=(R()-.5)*22;o.position.set(x,3.05+R()*1.6+.45*Math.sin(x*1.3)+.3*Math.sin(x*3.1),-1.5-R()*5.5);o.scale.setScalar(.95+R()*.8);return .35+R()*.65},.85));w.air(foliage(w,500,o=>{const s=R()<.5?-1:1;o.position.set(s*(6.4+R()*2.8),2.9+R()*1.0,.4+R());o.scale.setScalar(.9+R()*.6);return R()*.4},.35))
 mist(w,-2.6,1.2,30,2.6,.55,0xeae7c0);mist(w,-7,2,40,5,.8,0xf4e9bb,.02);mist(w,.6,.35,24,.9,.22,0xe6e9cd,.05);shafts(w,-1.9,26,7,1.35,.70);shafts(w,1.2,18,5,.34,.78,7)
 w.lamp(0xffe2a8,14,[-2.6,2.4,3.4],9);w.motes(130,{box:[17,3.6,3],center:[0,1.7,.2],size:.034,color:0xffe9a0,power:1.7,flow:[-.05,.04,.02],opacity:.75})
 return(t:number)=>{doe.pose(t);fawn.pose(t*1.2,.5);f.tail.rotation.y=.35*Math.sin(t*1.1);f.tail.rotation.z=.08*Math.sin(t*.7);f.head.rotation.y=.35*smooth(-.4,.4,Math.sin(t*.45))-.2;f.head.rotation.z=.06*Math.sin(t*.9)}
}
export default {
 kind:'theme',id:'forest',title:'Forest',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,stag):createWorld(ctx,{...look,camera:{pos:[0,3.5,13.7],target:[0,1.28,0],fov:16,drift:.34},print:{air:.45,keep:[1.2,1.75],patch:[.5,.42,.60,.66]},fog:{color:0xb7c39a,near:12,far:31},sun:{...look.sun,area:9.5}},brook)
} satisfies ThemeAsset
