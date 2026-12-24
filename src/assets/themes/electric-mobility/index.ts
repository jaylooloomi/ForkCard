import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ArtworkContext, ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, smooth, TAU } from '../../kit/noise.ts'

/** One accent, and it only ever means "energy": the charge in the cable, the post, the grid. */
const MINT=0x5cf2cf
const look:Look={
 sky:{top:0x4a6596,horizon:0xf0d2c0,ground:0x4c5461,power:1.05},
 sun:{dir:[-.75,1.15,.95],color:0xf3f1ff,power:2.3,area:4.4},ambient:1.05,
 camera:{pos:[0,2.72,15],target:[0,2.72,0],fov:28.6,drift:.34},
 exposure:1.0,bloom:.55,tilt:0,saturation:1.05,contrast:1.05,shadowTint:0x747e90,lightTint:0x86827e,
 print:{keep:[90,99],air:0,patch:[.60,.5,.76,.90]}
}
/** Ink that thins out like a wash: `soft` is 1 at the heart of an ellipse and lets go along a ragged, unhurried edge, `calm` does so without a ragged edge. */
const INK=/* glsl */`float inkH(vec2 v){vec3 k=fract(vec3(v.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}float inkN(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(inkH(i),inkH(i+vec2(1,0)),f.x),mix(inkH(i+vec2(0,1)),inkH(i+vec2(1,1)),f.x),f.y);}
float inkF(vec2 v){return .52*inkN(v)+.27*inkN(v*2.1+4.)+.14*inkN(v*4.3+9.)+.07*inkN(v*9.1+2.);}
float soft(vec2 v){return 1.-smoothstep(.30,1.,length(v)+(inkN(v*3.1+7.)-.5)*.34+(inkN(v*9.)-.5)*.13);}
float calm(vec2 v){return 1.-smoothstep(.42,1.,length(v)+(inkF(v*1.7+3.)-.5)*.30);}
`
const f=(x:number)=>x.toFixed(4)
/** sRGB hex as a linear GLSL literal. */
const gl=(hex:number,k=1)=>{const c=new THREE.Color(hex).multiplyScalar(k);return`vec3(${f(c.r)},${f(c.g)},${f(c.b)})`}
/** The evening itself: y is the height above the horizon (sine), x runs along it. Sky, wet ground and paintwork all ask this one function. */
const DUSK=/* glsl */`float tri(vec2 p,vec2 a,vec2 b,vec2 c){vec3 d=vec3((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x),(c.x-b.x)*(p.y-b.y)-(c.y-b.y)*(p.x-b.x),(a.x-c.x)*(p.y-c.y)-(a.y-c.y)*(p.x-c.x));return step(0.,min(d.x,min(d.y,d.z)));}
vec3 dusk(float y,float x){vec3 c=mix(${gl(0xffc79a,1.05)},${gl(0xd99f9c,.92)},smoothstep(.0,.055,y));c=mix(c,${gl(0x8a93b8,.80)},smoothstep(.03,.16,y));c=mix(c,${gl(0x3f5f92,.72)},smoothstep(.12,.34,y));return mix(c,${gl(0x1a2c50,.75)},smoothstep(.30,.85,y));}`
type Shade={parent?:THREE.Object3D;rot?:V3;/** solid = writes depth, light = adds, stamp = only sets how far the ink reaches, wall = both at once, for what lies behind everything */kind?:'solid'|'light'|'stamp'|'wall';order?:number;uniforms?:Record<string,{value:unknown}>}
/** Painted-light surface. `body` sets vec4 o from uv q, world position W, place in the print S (0..1) and time t; linear HDR. */
function shade(w:World,geo:THREE.BufferGeometry,body:string,pos:V3,o:Shade={}){
 const clock={value:0};w.clocks.push(clock);const blend=o.kind==='light'?{blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}:o.kind==='stamp'?{blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.ZeroFactor}:o.kind==='wall'?{blending:THREE.NoBlending}:{}
 const m=new THREE.ShaderMaterial({transparent:o.kind!=='solid',depthWrite:o.kind==='solid',side:THREE.DoubleSide,...blend,uniforms:{t:clock,...o.uniforms},vertexShader:'varying vec2 q;varying vec3 W,C;void main(){q=uv;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;W=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;C=gl_Position.xyw;}',
  fragmentShader:`varying vec2 q;varying vec3 W,C;uniform float t;${Object.entries(o.uniforms??{}).map(([k,v])=>`uniform ${typeof v.value==='number'?'float':v.value instanceof THREE.Vector2?'vec2':v.value instanceof THREE.Vector4?'vec4':'vec3'} ${k};`).join('')}${INK}${DUSK}void main(){vec4 o=vec4(0.);vec2 S=C.xy/C.z*.5+.5;${body}gl_FragColor=o;}`})
 const mesh=w.add(geo,m,pos,o.parent,o.rot);mesh.castShadow=mesh.receiveShadow=false;mesh.renderOrder=o.order??0;return mesh
}
/** Lets everything solid under `root` run out with the picture: `keep` (GLSL, 0..1) reads S, the place in the print. */
function ink<T extends THREE.Object3D>(root:T,keep:string):T{
 const made=new Map<THREE.Material,THREE.Material>();root.traverse(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material)||o.material instanceof THREE.ShaderMaterial)return;const from=o.material as THREE.Material;let to=made.get(from)
  if(!to){to=from.clone();to.onBeforeCompile=x=>{x.vertexShader='varying vec3 inkC;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ninkC=gl_Position.xyw;');x.fragmentShader='varying vec3 inkC;\n'+INK+x.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>\n{vec2 S=inkC.xy/inkC.z*.5+.5;gl_FragColor.a*=clamp(${keep},0.,1.);}`)};to.customProgramCacheKey=()=>'ink:'+keep;made.set(from,to)}
  o.material=to});return root
}
/** Collapse a hand-built prop into one draw per material. */
function bake<T extends THREE.Object3D>(root:T):T{
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map<THREE.Material,THREE.Mesh[]>()
 root.traverse(o=>{if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!(o.material instanceof THREE.ShaderMaterial)&&!o.userData.live){const m=o.material as THREE.Material;sets.set(m,[...(sets.get(m)??[]),o])}})
 for(const [mat,list] of sets){if(list.length<2)continue
  const parts=list.map(o=>{const m=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld);return plain(o.geometry).applyMatrix4(m)}),merged=mergeGeometries(parts);for(const p of parts)p.dispose()
  const mesh=new THREE.Mesh(merged,mat);mesh.castShadow=list.some(o=>o.castShadow);mesh.receiveShadow=true;mesh.renderOrder=list[0]!.renderOrder;for(const o of list){o.removeFromParent();o.geometry.dispose()}root.add(mesh)}
 return root
}
/** The three attributes and the index every mergeable part has in common. */
function plain(g:THREE.BufferGeometry){const out=new THREE.BufferGeometry(),n=g.getAttribute('position').count;for(const k of ['position','normal','uv'])out.setAttribute(k,(g.getAttribute(k)??new THREE.Float32BufferAttribute(new Float32Array(n*2),2)).clone() as THREE.BufferAttribute);out.setIndex(g.index?Array.from(g.index.array):Array.from({length:n},(_,i)=>i));return out}
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
type Limb={a:THREE.Vector3;b:THREE.Vector3;r:number}
/** Many straight struts in one mesh: lattice pylons, wires. */
function struts(list:readonly Limb[],sides:number){
 const P:number[]=[],N:number[]=[],I:number[]=[],T=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),n=new THREE.Vector3()
 for(const l of list){T.subVectors(l.b,l.a).normalize();X.set(Math.abs(T.y)>.9?1:0,Math.abs(T.y)>.9?0:1,0).cross(T).normalize();Y.crossVectors(T,X);const s=P.length/3
  for(const o of [l.a,l.b])for(let j=0;j<=sides;j++){const a=j/sides*TAU;n.copy(X).multiplyScalar(Math.cos(a)).addScaledVector(Y,Math.sin(a));P.push(o.x+n.x*l.r,o.y+n.y*l.r,o.z+n.z*l.r);N.push(n.x,n.y,n.z)}
  for(let j=0;j<sides;j++){const k=s+j,e=k+sides+1;I.push(k,k+1,e,k+1,e+1,e)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);return g
}

// ───────────────────────────── the car ─────────────────────────────
// Drawn like a clay model: side view, plan and section are three curve sets in metres (x forward, y up, z across),
// blended into one closed skin. The skin is meshed once and every vertex is pulled onto the true surface.
type Knots=readonly (readonly [number,number])[]
/** Natural cubic spline: continuous curvature, so reflections run along the flank without a kink. */
function spline(k:Knots){
 const n=k.length,m=new Float64Array(n),u=new Float64Array(n)
 for(let i=1;i<n-1;i++){const a=k[i-1]!,b=k[i]!,c=k[i+1]!,h0=b[0]-a[0],h1=c[0]-b[0],s=h0/(h0+h1),p=s*m[i-1]!+2;m[i]=(s-1)/p;u[i]=(6*((c[1]-b[1])/h1-(b[1]-a[1])/h0)/(h0+h1)-s*u[i-1]!)/p}
 for(let i=n-2;i>=0;i--)m[i]=m[i]!*m[i+1]!+u[i]!
 return(x:number)=>{let i=0;while(i<n-2&&x>k[i+1]![0])i++;const [x0,y0]=k[i]!,[x1,y1]=k[i+1]!,h=x1-x0,a=(x1-x)/h,b=(x-x0)/h
  if(x<x0)return y0+(x-x0)*((y1-y0)/h-h*(2*m[i]!+m[i+1]!)/6);if(x>x1)return y1+(x-x1)*((y1-y0)/h+h*(m[i]!+2*m[i+1]!)/6)
  return a*y0+b*y1+((a*a*a-a)*m[i]!+(b*b*b-b)*m[i+1]!)*h*h/6}
}
const WHEEL={r:.385,front:1.46,rear:-1.44,arch:.432,track:.80}
const TOP=spline([[-2.6,.95],[-2.3,.985],[-1.8,.99],[-1.1,.965],[-.3,.945],[.5,.935],[1.1,.905],[1.6,.835],[2.0,.735],[2.3,.625],[2.6,.49]])
const PLAN=spline([[-2.6,.80],[-2.2,.885],[-1.45,.95],[-.6,.925],[.2,.915],[.9,.93],[1.45,.95],[2.0,.88],[2.4,.77],[2.7,.68]])
const ROOF=spline([[-2.8,.84],[-2.35,.99],[-1.8,1.17],[-1.2,1.335],[-.6,1.43],[-.1,1.435],[.32,1.35],[.75,1.165],[1.15,.965],[1.6,.73],[2.1,.45]])
const smax=(a:number,b:number,k:number)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25},bell=(x:number,s:number)=>Math.exp(-(x/s)*(x/s)),sq=(x:number)=>x*x,pos=(x:number)=>Math.max(0,x)
/** Signed skin function; `part` receives [glasshouse over body, roof over side]. */
function skin(x:number,y:number,z:number,part?:number[]){
 const a=Math.abs(z),n=a/.9,rf=Math.hypot(x-WHEEL.front,y-WHEEL.r),rr=Math.hypot(x-WHEEL.rear,y-WHEEL.r)
 const top=y-(TOP(x)+.058*bell(a-.73,.18)*(bell(x-1.40,.6)+.75*bell(x+1.55,.65))-.07*a*a*smooth(.4,1.6,x))
 const waist=smooth(-1.05,-.55,x)*(1-smooth(.55,1.05,x))
 const side=a-(PLAN(x)-.42*sq(pos(y-.64))-.052*bell(y-.44,.12)*waist-.5*sq(pos(.30-y))+.026*(bell(rf-.52,.10)+bell(rr-.53,.11))*smooth(.2,.45,y))
 const nose=x-(2.36-.22*n*n-.27*n**6-.62*sq(pos(y-.52))-.9*sq(pos(.38-y))),tail=-x-(2.34-.09*n*n-.17*n**6-.5*sq(pos(.80-y)))
 const low=smax(smax(smax(top,side,.15),nose,.17),smax(tail,.165+.06*smooth(-1.6,-2.3,x)+.05*smooth(1.7,2.3,x)-y,.05),.07)
 const wrap=smooth(-.3,.7,x)*.24-smooth(-.6,-1.8,x)*.20,g1=y-(ROOF(x+wrap*a*a)-.11*a*a),g2=a-(.80-.52*(y-.95)-.10*sq(pos(-.6-x))*.5)
 const high=smax(Math.max(smax(g1,g2,.11),.80-y),-x-2.24,.08);if(part){part[0]=low-high;part[1]=g1-g2}
 const h=Math.max(.05-Math.abs(low-high),0)/.05;return Math.min(low,high)-h*h*.0125
}
type Skin={p:Float32Array;n:Float32Array;b:Float32Array;i:Uint32Array}
const skins=new Map<number,Skin>()
/** Surface nets over the skin, then three Newton steps per vertex: 4 cm quads that lie exactly on the curves. */
function skinData(h:number):Skin{
 const hit=skins.get(h);if(hit)return hit
 const nx=Math.ceil(4.96/h),ny=Math.ceil(1.40/h),nz=2*Math.ceil(1.03/h),x0=-nx*h/2,y0=.11,z0=-nz*h/2,X=nx+1,Y=ny+1,Z=nz+1,D=new Float32Array(X*Y*Z),at=(i:number,j:number,k:number)=>(k*Y+j)*X+i
 for(let k=0;k<=nz/2;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)D[at(i,j,nz-k)]=D[at(i,j,k)]=skin(x0+i*h,y0+j*h,z0+k*h)
 const P:number[]=[],id=new Int32Array(X*Y*Z).fill(-1),I:number[]=[],corner=new Float64Array(8)
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let mask=0;for(let c=0;c<8;c++){const d=corner[c]=D[at(i+(c&1),j+(c>>1&1),k+(c>>2))]!;if(d<0)mask|=1<<c}if(mask===0||mask===255)continue
  let n=0,sx=0,sy=0,sz=0;for(let a=0;a<8;a++)for(const b of [a|1,a|2,a|4]){if(b===a)continue;const da=corner[a]!,db=corner[b]!;if(da<0===db<0)continue;const s=da/(da-db);n++;sx+=(a&1)+((b&1)-(a&1))*s;sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*s;sz+=(a>>2)+((b>>2)-(a>>2))*s}
  id[at(i,j,k)]=P.length/3;P.push(x0+(i+sx/n)*h,y0+(j+sy/n)*h,z0+(k+sz/n)*h)}
 const quad=(a:number,b:number,c:number,d:number,flip:boolean)=>{if(a<0||b<0||c<0||d<0)return;flip?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)}
 for(let k=1;k<nz;k++)for(let j=1;j<ny;j++)for(let i=1;i<nx;i++){const d=D[at(i,j,k)]!<0
  if(d!==D[at(i+1,j,k)]!<0)quad(id[at(i,j-1,k-1)]!,id[at(i,j,k-1)]!,id[at(i,j,k)]!,id[at(i,j-1,k)]!,!d)
  if(d!==D[at(i,j+1,k)]!<0)quad(id[at(i-1,j,k-1)]!,id[at(i-1,j,k)]!,id[at(i,j,k)]!,id[at(i,j,k-1)]!,!d)
  if(d!==D[at(i,j,k+1)]!<0)quad(id[at(i-1,j-1,k)]!,id[at(i,j-1,k)]!,id[at(i,j,k)]!,id[at(i-1,j,k)]!,!d)}
 const p=new Float32Array(P),n=new Float32Array(p.length),b=new Float32Array(p.length/3*2),e=.004,part=[0,0]
 for(let v=0;v<p.length;v+=3){let x=p[v]!,y=p[v+1]!,z=p[v+2]!,gx=0,gy=0,gz=0
  for(let s=0;s<4;s++){const d=skin(x,y,z);gx=(skin(x+e,y,z)-skin(x-e,y,z))/(2*e);gy=(skin(x,y+e,z)-skin(x,y-e,z))/(2*e);gz=(skin(x,y,z+e)-skin(x,y,z-e))/(2*e);if(s===3)break;const g=Math.max(.2,gx*gx+gy*gy+gz*gz),k=clamp(d/g,-h*.5,h*.5);x-=gx*k;y-=gy*k;z-=gz*k}
  const l=Math.hypot(gx,gy,gz);p[v]=x;p[v+1]=y;p[v+2]=z;n[v]=gx/l;n[v+1]=gy/l;n[v+2]=gz/l;skin(x,y,z,part);b[v/3*2]=part[0]!;b[v/3*2+1]=part[1]!}
 const made={p,n,b,i:new Uint32Array(I)};skins.set(h,made);return made
}
function skinGeometry(h:number){const s=skinData(h),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(s.p.slice(),3));g.setAttribute('normal',new THREE.BufferAttribute(s.n.slice(),3));g.setAttribute('aPart',new THREE.BufferAttribute(s.b.slice(),2));g.setIndex(new THREE.BufferAttribute(s.i.slice(),1));return g}
/** The folded edge inside every wheel arch: from the skin, along the arch, 14 cm inwards. */
function archReturns(){
 const P:number[]=[],I:number[]=[],n=40;for(const cx of [WHEEL.front,WHEEL.rear])for(const s of [-1,1]){const k0=P.length/3;for(let i=0;i<=n;i++){const a=-.62+(Math.PI+1.24)*i/n,x=cx+Math.cos(a)*WHEEL.arch,y=WHEEL.r+Math.sin(a)*WHEEL.arch;let lo=.6,hi=1.05;for(let q=0;q<18;q++){const m=(lo+hi)/2;skin(x,y,m)<0?lo=m:hi=m}P.push(x,y,s*(lo+.010),x,y,s*.80);if(i<n){const k=k0+i*2;I.push(k,k+1,k+2,k+1,k+3,k+2)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g
}
/** What hangs over the car and is seen in its skin: a ring of light at [x, y, z] with a radius, and its strength. */
type Overhead={at:V3;r:number;power:number}
/** All of the bodywork in one material: paint, glass, seams, lamps and handles are drawn on the skin, each line filtered to its pixel. */
function bodywork(w:World,o:{ring?:Overhead;mirror?:boolean;head:number;tail:number;port?:number;driver?:boolean;/** how clearly one sees through the side glass */view?:number}){
 const m=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.36,metalness:.30,clearcoat:1,clearcoatRoughness:.035,envMapIntensity:o.mirror?.8:1.1}),clock={value:0};w.clocks.push(clock)
 m.onBeforeCompile=x=>{x.uniforms.t=clock
  x.vertexShader='attribute vec2 aPart;varying vec2 vPart;varying vec3 vO,vW,vN;\n'+x.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPart=aPart;vO=position;vN=normal;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;')
  const flip=o.mirror?'vec3(1.,-1.,1.)':'vec3(1.)'
  if(o.mirror)x.fragmentShader=x.fragmentShader.replace('#include <envmap_physical_pars_fragment>',THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('envMapRotation * reflectVec','vec3(1.,-1.,1.)*(envMapRotation*reflectVec)').replaceAll('envMapRotation * worldNormal','vec3(1.,-1.,1.)*(envMapRotation*worldNormal)'))
  x.fragmentShader='uniform float t;varying vec2 vPart;varying vec3 vO,vW,vN;\n'+INK+DUSK+`
  float aa(float d){return clamp(.5-d/max(fwidth(d),1e-5),0.,1.);}
  // A hairline keeps its weight when it gets thinner than a pixel.
  float hair(float d,float r){float p=max(fwidth(d),1e-5);return clamp(.5+(r-abs(d))/p,0.,1.)*min(1.,2.*r/p+.25);}
  float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}\n`+x.fragmentShader
   .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nif(abs(vO.z)>.45){vec2 a=vO.xy-vec2(${f(WHEEL.front)},${f(WHEEL.r)}),b=vO.xy-vec2(${f(WHEEL.rear)},${f(WHEEL.r)});if(min(length(a),length(b))<${f(WHEEL.arch)}&&vO.y>.0)discard;}`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {vec3 P=vO,on=normalize(vN);float az=abs(P.z),up=smoothstep(-.004,.004,vPart.x),flank=smoothstep(.45,.75,abs(on.z)),fore=smoothstep(.12,.40,on.x)*step(1.3,P.x),aft=smoothstep(.2,.5,-on.x)*step(P.x,-1.8);
   vec3 paint=${gl(0xe2e5ea)},black=${gl(0x0b0d11)};diffuseColor.rgb=paint;float rough=roughnessFactor,metal=metalnessFactor;vec3 glow=vec3(0.);
   // glasshouse: one dark canopy, the painted arc running over the doors from the bonnet to the tail
   float pillar=P.x+1.30-(P.y-1.)*.62,g=up*(vPart.y>.0?1.:aa(-pillar)),post=g*max(aa(abs(vPart.y+.012)-.030),aa(P.x+1.30-(P.y-1.)*.62-.055)*step(vPart.y,0.));
   if(vPart.y<0.)post=max(post,g*hair(P.x+.29+(P.y-1.)*.12,.026));else post=max(post,g*max(hair(P.x-.40-.20*P.z*P.z,.030),hair(P.x+1.02+.16*P.z*P.z,.030)));
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(${gl(0x1b2532)},black*.6,post),g);rough=mix(rough,mix(.04,.16,post),g);metal=mix(metal,0.,g);
   // what the cabin gives back: dim seats behind the glass, a breath of ambient light under the screen
   if(g>.0){if(vPart.y<0.){
     // Through the side glass one sees the evening on the far side, cut by the seats${o.driver?' and the driver':''}
     vec2 s=P.xy+vec2(P.z>0.?-1.:1.,1.)*vec2(.10,0.);float seat=1.;for(int i=0;i<2;i++){vec2 c=s-vec2(i==0?-.02:-.98,i==0?1.02:.99);c.x+=c.y*.22;seat*=smoothstep(-.012,.012,rbox(c-vec2(0.,.165),vec2(.052,.070),.035))*smoothstep(-.012,.012,rbox(c+vec2(-.01,.06),vec2(.085,.15),.06));}
     seat*=smoothstep(-.012,.012,abs(length((s-vec2(.50,.98))*vec2(1.7,1.))-.15)-.004);
     ${o.driver?`{vec2 c=s-vec2(.085,1.185);c.x-=c.y*.12;seat*=smoothstep(-.014,.014,length(c*vec2(1.12,.90))-.078)*smoothstep(-.014,.014,rbox(s-vec2(.055,1.085),vec2(.035,.08),.03))*smoothstep(-.014,.014,rbox(s-vec2(.06,.975),vec2(.125,.10),.085));}`:''}
     vec3 far=mix(${gl(0xe9cdbd,.46)},${gl(0x6d7da6,.42)},smoothstep(.96,1.30,P.y));glow+=g*(1.-post)*far*mix(.10,.62,seat)*${f(o.view??.5)};}
     else glow+=g*(1.-post)*${gl(0x5b7088,.07)}*smoothstep(1.40,.95,P.y);}
   float seal=up*hair(vPart.x-.010,.010);diffuseColor.rgb=mix(diffuseColor.rgb,black,seal*(1.-smoothstep(1.0,1.2,P.x))*.9);
   // shut lines
   float s=0.;float fy=P.y,front=.80-.10*smoothstep(.9,.3,fy)*0.,rearDoor=-1.0+.0*fy;
   if(on.z*sign(P.z)>.35&&up<.5){s=max(s,hair(P.x-(.93-.05*(fy-.6)),.0055)*step(.27,fy));s=max(s,hair(P.x-(-.27-.04*(fy-.6)),.0055)*step(.27,fy));float dr=length(P.xy-vec2(${f(WHEEL.rear)},${f(WHEEL.r)}));float edge=fy>.62?P.x-(-.9295-.46*(fy-.62)-.28*pow(fy-.62,2.)):-(dr-.562);s=max(s,hair(edge,.0055)*step(.27,fy)*step(P.x,-.8)*step(-1.3,P.x));s=max(s,hair(fy-.272,.0055)*step(-.94,P.x)*step(P.x,.945));}
   if(on.y>.3&&up<.5&&P.x>1.0){s=max(s,hair(az-(.60+.10*(P.x-1.1)-.12*pow(max(P.x-1.6,0.),2.)),.0055)*step(P.x,2.10));}
   s=max(s,hair(P.x-(2.10-.16*P.z*P.z),.0055)*step(az,.66)*step(.3,on.y)*(1.-up));
   diffuseColor.rgb*=1.-.86*s;metal*=1.-s;rough=mix(rough,.8,s);
   // flush handles, sill, port
   if(flank>.5&&up<.5){for(int i=0;i<2;i++){vec2 c=P.xy-vec2(i==0?-.13:-.80,.782);c.y-=.02*c.x;float d=rbox(c,vec2(.092,.017),.017);diffuseColor.rgb=mix(diffuseColor.rgb,black,hair(d,.004)*.8);diffuseColor.rgb*=1.-.22*aa(d)*smoothstep(.0,.016,c.y);}
        ${o.port===undefined?'':`{vec2 c=P.xy-vec2(-1.60,.905);float d=rbox(c,vec2(.085,.060),.03);if(P.z<0.){diffuseColor.rgb=mix(diffuseColor.rgb,black,aa(d));metal*=1.-aa(d);glow+=${gl(MINT,2.6)}*hair(d+.012,.007);}else diffuseColor.rgb*=1.-.8*hair(d,.0045);}`}}
   if(abs(on.z)>.12){float sill=aa(rbox(P.xy-vec2(.01,.180),vec2(1.02,.058),.01));diffuseColor.rgb=mix(diffuseColor.rgb,${gl(0x1c2026)},sill);rough=mix(rough,.55,sill);metal*=1.-sill;}
   // arch lips
   {float r=min(length(P.xy-vec2(${f(WHEEL.front)},${f(WHEEL.r)})),length(P.xy-vec2(${f(WHEEL.rear)},${f(WHEEL.r)})));float lip=aa(r-${f(WHEEL.arch+.022)})*step(.5,az);diffuseColor.rgb=mix(diffuseColor.rgb,${gl(0x1a1d22)},lip);rough=mix(rough,.5,lip);metal*=1.-lip;}
   // face: a dark blade from lamp to lamp, one unbroken line of light in it, a quiet intake below
   if(P.x>1.5&&up<.5){float y0=.592+.030*az*az,yy=P.y-y0,ex=P.x-1.93,wide=smoothstep(.42,.62,az);float blade=max(abs(yy+.012*wide)-(.021+.026*wide),-ex);float b=aa(blade);diffuseColor.rgb=mix(diffuseColor.rgb,black,b);metal*=1.-b;rough=mix(rough,.12,b);
    float line=hair(yy-.004-.018*wide,.0062)*step(0.,ex);glow+=line*vec3(1.,1.02,1.08)*${f(o.head)};
    for(int i=0;i<3;i++){vec2 c=vec2(az-(.575+.075*float(i)),yy+.022);float d=rbox(c,vec2(.022,.0095),.004);glow+=aa(d)*vec3(.95,1.,1.1)*${f(o.head*.42)}*step(0.,ex);}
    float jaw=rbox(vec2(P.z,P.y-.275),vec2(.60-.25*(P.y-.275),.046),.03),j=aa(jaw)*step(1.9,P.x);diffuseColor.rgb=mix(diffuseColor.rgb,black*.8,j);metal*=1.-j;rough=mix(rough,.6,j);diffuseColor.rgb+=j*.05*smoothstep(.35,.5,abs(fract(P.y*48.)-.5));
    float cheek=rbox(vec2(az-.735,P.y-.31),vec2(.028,.075),.02),k=aa(cheek)*step(1.8,P.x);diffuseColor.rgb=mix(diffuseColor.rgb,black,k);metal*=1.-k;}
   if(P.x<-1.9&&up<.5){float yy=P.y-.835;float b=aa(abs(yy)-.030);diffuseColor.rgb=mix(diffuseColor.rgb,black,b);metal*=1.-b;rough=mix(rough,.12,b);glow+=hair(yy,.0085)*vec3(1.,.055,.045)*${f(o.tail)};}
   float belly=smoothstep(-.25,-.55,on.y)*step(P.y,.4);diffuseColor.rgb=mix(diffuseColor.rgb,black,belly);metal*=1.-belly;rough=mix(rough,.8,belly);
   roughnessFactor=rough;metalnessFactor=metal;
   // the light above the bay, mirrored in lacquer and glass
   vec3 nw=inverseTransformDirection(normal,viewMatrix),V=normalize(cameraPosition-vW),R=reflect(-V,nw)*${flip};float F=.045+.955*pow(1.-clamp(dot(nw,V),0.,1.),5.);
   ${o.ring?`if(R.y>.03){vec3 O=vW*${flip},H=O+R*((${f(o.ring.at[1])}-O.y)/R.y);float row=(H.z-(${f(o.ring.at[2])}))/5.4;vec2 c=vec2(H.x-(${f(o.ring.at[0])}),(row-floor(row+.5))*5.4);float d=length(c)-${f(o.ring.r)},px=length(fwidth(H.xz));float l=smoothstep(.09+px,.06,abs(d))*min(1.,.18/max(px,.0001))*smoothstep(26.,9.,length(H.xz-O.xz));glow+=l*(F*1.8+.03*metal)*vec3(1.,.985,.95)*${f(o.ring.power)}*(1.-s)*smoothstep(.03,.10,R.y);}`:''}
   totalEmissiveRadiance+=glow*${o.mirror?'.7':'1.'};}`)}
 m.customProgramCacheKey=()=>'ev:'+JSON.stringify(o);return m
}
type Trim={tyre:THREE.Material;rim:THREE.Material;alloy:THREE.Material;dark:THREE.Material;paint:THREE.Material}
const trim=(w:World):Trim=>({tyre:w.mat(0x14161a,{roughness:.82}),rim:w.mat(0x24282e,{roughness:.42,metalness:.7}),alloy:w.mat(0xc6ccd4,{roughness:.24,metalness:.95}),dark:w.mat(0x07080a,{roughness:.95,side:THREE.DoubleSide,envMapIntensity:.15}),paint:w.mat(0xe2e5ea,{roughness:.36,metalness:.30,clearcoat:1,clearcoatRoughness:.04})})
/** Five closed blades: an aero wheel. Axle along z, outer face at +z. */
function wheelParts(w:World):[('tyre'|'rim'|'alloy'),THREE.BufferGeometry][]{
 const ring=(p:readonly (readonly [number,number])[],n:number)=>new THREE.LatheGeometry(p.map(([r,y])=>new THREE.Vector2(r,y)),w.seg(n)).rotateX(Math.PI/2),R=WHEEL.r
 const tyre=ring([[R-.085,-.115],[R-.025,-.122],[R-.006,-.108],[R,-.080],[R,.080],[R-.006,.108],[R-.025,.122],[R-.085,.115]],56)
 const rim=mergeGeometries([ring([[R-.085,-.115],[R-.10,-.10],[R-.11,.02],[.05,.045],[.001,.045]],48),ring([[R-.108,.02],[R-.092,.108],[R-.080,.116]],48)].map(plain))
 const petal=new THREE.Shape(),r0=.070,r1=R-.105,N=12;for(let i=0;i<=N;i++){const s=i/N,r=r0+(r1-r0)*s,a=-.20-.24*s+.20*s*s;i?petal.lineTo(Math.cos(a)*r,Math.sin(a)*r):petal.moveTo(Math.cos(a)*r,Math.sin(a)*r)}for(let i=0;i<=8;i++){const a=-.24+.60*i/8;petal.lineTo(Math.cos(a)*r1,Math.sin(a)*r1)}for(let i=N;i>=0;i--){const s=i/N,r=r0+(r1-r0)*s,a=.20-.04*s+.20*s*s;petal.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
 const blade=new THREE.ExtrudeGeometry(petal,{depth:.018,bevelEnabled:true,bevelSize:.006,bevelThickness:.008,bevelSegments:w.mobile?1:2,curveSegments:4}),parts:THREE.BufferGeometry[]=[]
 for(let i=0;i<5;i++)parts.push(plain(blade).translate(0,0,.066).rotateZ(i*TAU/5));blade.dispose();parts.push(plain(ring([[.075,.068],[.070,.092],[.040,.098],[.001,.098]],28)),plain(ring([[R-.094,.104],[R-.088,.114],[R-.080,.114]],56)))
 return[['tyre',tyre],['rim',rim],['alloy',mergeGeometries(parts)]]
}
type Car={group:THREE.Group;/** roll angle and steering of the front wheels, radians */drive(roll:number,steer:number):void}
/** The whole car standing on y = 0, nose along +x. `mirror` builds its twin for the wet ground. */
function car(w:World,o:Parameters<typeof bodywork>[1],parent:THREE.Object3D=w.scene):Car{
 const group=w.group(parent),t=trim(w),m=o.mirror;const shell=w.add(skinGeometry(w.mobile?.070:m?.060:.042),bodywork(w,o),[0,0,0],group);shell.receiveShadow=false;shell.castShadow=!m
 // Dark wells behind the arches, floor pan, mirrors
 const inner=w.group(group);for(const x of [WHEEL.front,WHEEL.rear])for(const s of [-1,1]){w.add(new THREE.CylinderGeometry(WHEEL.arch,WHEEL.arch,.34,w.seg(32),1,true),t.dark,[x,WHEEL.r,s*.67],inner,[Math.PI/2,0,0]);w.add(new THREE.CircleGeometry(WHEEL.arch,w.seg(32)),t.dark,[x,WHEEL.r,s*.50],inner)}
 w.box(3.5,.05,1.5,t.dark,[-.02,.20,0],inner,.02);w.add(archReturns(),t.dark,[0,0,0],inner);bake(inner);inner.traverse(q=>{q.castShadow=false})
 const ears=w.group(group);for(const s of [-1,1]){const g=w.group(ears,.66,1.005,s*.985);const b=w.box(.115,.082,.19,t.paint,[0,.012,0],g,.036);b.rotation.y=s*.10;w.box(.05,.020,.16,t.rim,[.012,-.024,-s*.10],g,.008);w.box(.012,.058,.15,t.rim,[-.056,.012,0],g,.004)}bake(ears);if(m)ears.traverse(q=>{q.castShadow=false})
 const sets=wheelParts(w).map(([k,g])=>{const s=w.scatter(4,g,t[k],()=>undefined,group);s.castShadow=!m&&k==='tyre';return s}),pose=new THREE.Object3D();pose.rotation.order='YXZ'
 const drive=(roll:number,steer:number)=>{for(const s of sets){for(let i=0;i<4;i++){const front=i<2,side=i%2?1:-1;pose.position.set(front?WHEEL.front:WHEEL.rear,WHEEL.r,side*WHEEL.track);pose.rotation.set(0,(front?steer:0)+(side>0?0:Math.PI),-roll*side+i*.5);pose.updateMatrix();s.setMatrixAt(i,pose.matrix)}s.instanceMatrix.needsUpdate=true}}
 drive(0,0);if(m)group.scale.y=-1;return{group,drive}
}
const pair=(w:World,o:Omit<Parameters<typeof bodywork>[1],'mirror'>)=>{const real=car(w,o),twin=car(w,{...o,mirror:true});return{place(x:number,z:number,yaw:number){for(const c of [real,twin]){c.group.position.set(x,0,z);c.group.rotation.y=yaw}},drive(roll:number,steer:number){real.drive(roll,steer);twin.drive(roll,steer)},real}}

// ───────────────────────────── front: the bay ─────────────────────────────
const YAW=Math.PI+.72,CAR={x:-.36,z:.10},RING:Overhead={at:[-.12,4.58,-1.5],r:2.02,power:3.4}
/** Hero: after the rain, a car charges under a single canopy; light runs through the cable. */
function bay(w:World){
 const post=w.mat(0xe6e8eb,{roughness:.34,clearcoat:.5,clearcoatRoughness:.2}),dark=w.mat(0x14171c,{roughness:.32,clearcoat:.6}),rubber=w.mat(0x101216,{roughness:.55})
 // Evening, with two ridges where it meets the plain. `wash` is the shape of the whole print: wide at the ground, thinning out upwards.
 const wash='float wash=calm((S-vec2(.60,.42))/vec2(.52,.64));'
 shade(w,new THREE.PlaneGeometry(80,72),wash+`float h=abs(W.y);vec3 c=dusk(max(0.,h-4.1)*.068,0.);float cl=inkF(vec2(W.x*.05+t*.012,h*.34));c=mix(c,${gl(0xf0b8a0,.95)},smoothstep(.52,.80,cl)*smoothstep(12.,5.,h)*.5);
  float r1=2.9+1.5*(inkF(vec2(W.x*.11+3.,1.))-.5)*2.,r2=1.5+1.3*(inkF(vec2(W.x*.16+9.,4.))-.5)*2.;float px=fwidth(W.y);c=mix(c,mix(${gl(0x8f93b4,.84)},${gl(0xb9a9b6,.90)},smoothstep(3.6,1.6,h)*.7),smoothstep(r1+px,r1,h));c=mix(c,mix(${gl(0x5f6f94,.76)},${gl(0x9c9db4,.86)},smoothstep(1.7,0.,h)*.8),smoothstep(r2+px,r2,h));
  if(W.y<0.)c=mix(c,${gl(0x7e86a4,.72)},.55);o=vec4(c,wash*(.97-.45*smoothstep(.60,1.,S.y)));`,[0,12,-37],{kind:'wall',order:-9})
 // Ground: mirrored world below, a thin wet sheet over it, and the stamp that says how far it is printed
 shade(w,new THREE.PlaneGeometry(60,44),`vec2 g=W.xz;float far=smoothstep(2.,30.,-W.z),n=inkF(g*1.1+3.),pool=smoothstep(.36,.56,inkF(g*vec2(.42,.60)+11.)+.10*n)*(1.-smoothstep(.02,.30,far));vec3 v=normalize(W-cameraPosition);float F=.03+.97*pow(1.-abs(v.y),5.);vec3 m=dusk(abs(v.y)*1.5+.02,0.);float grit=mix(inkH(floor(g*70.)),.5,smoothstep(.2,1.,length(fwidth(g))*70.));vec3 c=mix(${gl(0x3d444f)},${gl(0x525a66)},n)*(.66+.22*grit)*mix(1.,.62,pool);
  vec2 u=vec2(dot(g,vec2(cos(.72),-sin(.72))),dot(g,vec2(sin(.72),cos(.72))));vec2 aw=fwidth(u);float bay=1.-smoothstep(.0,aw.y+.004,abs(abs(u.y+.02)-1.62)-.045);bay*=step(-3.05,u.x)*step(u.x,3.3);c=mix(c,${gl(0xe3e6ea,.8)},bay*(.72+.25*smoothstep(.35,.6,n))*(1.-.4*pool));
  float k=clamp(F*mix(.8,1.8,pool)+.16*pool,0.,.94);
  // Now and then the canopy lets a drop fall.
  float drop=0.;for(int i=0;i<3;i++){float fi=float(i),T=t/5.4+fi*.37,a=fract(T)*5.4;vec2 s=vec2(1.1,1.7)+vec2(-2.9,.9)*inkH(vec2(floor(T),fi+2.))+vec2(.8,.7)*fi*.5;float d=length(g-s),e=(d-a*.32)/.022;drop+=exp(-e*e)*sin(clamp(e,-1.5,1.5))*exp(-a*1.1)*smoothstep(0.,.1,a);}
  c=mix(c,m*.92,k*.62)*(1.+.9*drop);c=mix(c,mix(${gl(0x6a7288,.80)},${gl(0x9c9db4,.84)},smoothstep(18.,37.,-W.z)),far*.88);o=vec4(c,1.-k*.92*(1.-far));`,[0,0,-15],{rot:[-Math.PI/2,0,0],order:-4})
 shade(w,new THREE.PlaneGeometry(60,44),'float a=calm((S-vec2(.60,.40))/vec2(.52+.10*smoothstep(.40,.22,S.y),.48));o=vec4(0.,0.,0.,a);',[0,.0005,-15],{rot:[-Math.PI/2,0,0],kind:'stamp',order:-3})
 // The car
 const c=pair(w,{ring:RING,head:5.5,tail:3,port:1});c.place(CAR.x,CAR.z,YAW);c.drive(.35,-.30)
 shade(w,new THREE.PlaneGeometry(6.4,3.6),`vec2 p=(q-.5)*vec2(6.4,3.6);vec2 d=abs(p)-vec2(1.95,.62);float r=length(max(d,0.))+min(max(d.x,d.y),0.);o=vec4(${gl(0x05070b)},.97*smoothstep(.55,-.32,r));`,[CAR.x,.004,CAR.z],{rot:[-Math.PI/2,0,YAW],order:-2})
 // Three canopies walking back into the evening
 const stem=new THREE.SplineCurve([[.17,0],[.135,.10],[.115,.7],[.105,2.4],[.125,3.4],[.24,4.05],[.62,4.42],[1.4,4.58],[2.30,4.64]].map(([r,y])=>new THREE.Vector2(r,y))).getPoints(w.seg(46)),lid=[[2.36,4.655],[2.38,4.675],[2.36,4.695],[1.2,4.735],[.001,4.76]].map(([r,y])=>new THREE.Vector2(r!,y!))
 const profile=[...stem,...lid],glow=w.paint(2,256,(_u,v)=>{const x=v*(profile.length-1),i=Math.min(profile.length-2,Math.floor(x)),a=profile[i]!,b=profile[i+1]!,r=a.x+(b.x-a.x)*(x-i),y=a.y+(b.y-a.y)*(x-i),k=y>4.66?0:.25+.75*Math.exp(-(((r-RING.r)/.42)**2)),g=k*smooth(1.6,4.5,y);return[g,g*.985,g*.95]}),lit=w.mat(0xd9dbdf,{roughness:.5,emissive:0xffffff,emissiveMap:glow,glow:.62})
 const spots:readonly V3[]=[[RING.at[0],0,RING.at[2]],[-2.5,0,-14],[3.45,0,-24]],canopy=new THREE.LatheGeometry(profile,w.seg(72));w.scatter(3,canopy,lit,(o,i)=>{o.position.set(...spots[i]!)}).receiveShadow=false
 for(const [i,k] of [[1,.5],[2,.4]] as const)w.contact(spots[i]![0],spots[i]![2],.9,.5,k,.02);
 const lamp=new THREE.MeshBasicMaterial({color:new THREE.Color(1,.975,.93).multiplyScalar(4.2)});w.scatter(3,new THREE.TorusGeometry(RING.r,.030,w.seg(8),w.seg(96)).rotateX(Math.PI/2).scale(1,.5,1),lamp,(o,i)=>{o.position.set(spots[i]![0],4.600,spots[i]![2])}).castShadow=false
 // Charging post
 const P:V3=[2.12,0,.18],g=w.group(w.scene,...P);g.rotation.y=-.42
 w.box(.52,.06,.42,dark,[0,.03,0],g,.02);w.box(.36,1.86,.17,post,[0,.98,0],g,.055);w.box(.27,1.70,.012,dark,[0,1.0,.086],g,.005);w.box(.06,.16,.10,dark,[-.20,1.18,.01],g,.02);bake(g)
 shade(w,new THREE.PlaneGeometry(.23,1.62),`float y=q.y*1.62,x=(q.x-.5)*.23,p=.72+.02*sin(t*.31);float px=fwidth(x);vec3 c=${gl(0x090c10)};float rail=1.-smoothstep(.0,px,abs(x)-.0075);float s=q.y/.76;float run=pow(.5+.5*sin((s*1.6-t*.42)*${f(TAU)}),6.);if(s<1.)c=mix(c,s<p?${gl(MINT)}*(1.35+1.5*run):${gl(0x3a4652)},rail);
   vec2 r=vec2(x,y-1.42);float d=length(r),a=atan(r.x,r.y)/${f(TAU)}+.5;float rim=1.-smoothstep(0.,px,abs(d-.062)-.0055);c=mix(c,fract(a+.5)<p?${gl(MINT)}*2.2:${gl(0x3a4652)},rim);float bolt=max(tri(r,vec2(.011,.036),vec2(-.021,-.005),vec2(.006,-.005)),tri(r,vec2(-.011,-.036),vec2(.021,.005),vec2(-.006,.005)));c+=bolt*${gl(0xeef4f6)}*.9;o=vec4(c,1.);`,[0,1.0,.0935],{parent:g,kind:'solid'})
 // Cable: hangs from the post, rests on the ground, rises to the port above the rear wheel
 const port=new THREE.Vector3(-1.60,.905,-.955).applyAxisAngle(V(0,1,0),YAW).add(V(CAR.x,0,CAR.z)),out=V(0,0,-1).applyAxisAngle(V(0,1,0),YAW)
 const A=V(-.20,1.12,.05).applyAxisAngle(V(0,1,0),-.42).add(V(...P)),near=port.clone().addScaledVector(out,.20).add(V(0,-.02,0))
 const path=new THREE.CatmullRomCurve3([A,A.clone().add(V(-.05,-.30,.10)),V(1.90,.30,.62),V(1.70,.035,.95),V(1.36,.030,1.02),V(1.14,.24,.80),near.clone().add(V(.03,-.20,.10)),near],false,'centripetal'),tube=new THREE.TubeGeometry(path,w.seg(110),.021,w.seg(10),false)
 w.add(tube,rubber);const flow={value:0};const inlay=shade(w,new THREE.TubeGeometry(path,w.seg(110),.0235,w.seg(10),false),`float p=fract(q.x*2.-flow)-.5;float a=exp(-p*p*52.);vec3 c=${gl(0x12161a)}+${gl(MINT)}*(.035+2.6*a);o=vec4(c,1.);`,[0,0,0],{kind:'solid',uniforms:{flow}});inlay.castShadow=false
 const gun=w.group(w.scene,port.x,port.y,port.z);gun.rotation.set(0,YAW+Math.PI,0);w.add(new THREE.CylinderGeometry(.034,.040,.13,w.seg(20)),dark,[0,0,.07],gun,[Math.PI/2,0,0]);w.box(.050,.12,.045,dark,[0,-.03,.15],gun,.018);bake(gun)
 w.lamp(MINT,.75,[1.55,.75,.75],2.4);w.lamp(0xffb98c,9,[-3.4,1.6,-3.6],8)
 w.motes(26,{box:[6,5,4],center:[0,2.6,.5],size:.020,color:0xe8eef8,power:1.0,flow:[.03,-.05,0],opacity:.4})
 return(t:number)=>{flow.value=t*.34;c.drive(.35,-.30+.0*t)}
}
// ───────────────────────────── back: the road ─────────────────────────────
/** Three-blade rotor, hub at the origin, facing +z. */
function rotor(w:World){const parts:THREE.BufferGeometry[]=[];const n=10,m=8;for(let b=0;b<3;b++){const P:number[]=[],I:number[]=[];for(let i=0;i<=n;i++){const s=i/n,r=.10+2.9*s,c=s<.12?.07+s*1.1:.215*(1-.80*(s-.12)/.88),tw=.5*(1-s)**2,h=c*(s<.12?.6:.16);for(let j=0;j<m;j++){const a=j/m*TAU,x=Math.cos(a)*c*.5+c*.12,z=Math.sin(a)*h*.5;P.push(x*Math.cos(tw)-z*Math.sin(tw),r,x*Math.sin(tw)+z*Math.cos(tw))}if(i<n)for(let j=0;j<m;j++){const k=i*m+j,l=i*m+(j+1)%m;I.push(k,l,k+m,l,l+m,k+m)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();parts.push(plain(g).rotateZ(b*TAU/3))}parts.push(plain(new THREE.SphereGeometry(.16,w.seg(16),w.seg(10)).scale(1,1,1.3).translate(0,0,.04)));return mergeGeometries(parts)}
/** Lattice pylon, 5.4 high, wires leaving along x at the ends of its three arms. */
const ARMS:readonly (readonly [number,number])[]=[[3.55,1.05],[4.25,.80],[4.95,.55]],SPAN=15.5
function pylon(){const L:Limb[]=[],at=(y:number)=>.42*Math.max(0,1-y/5.4)**1.25+.055,c=(k:number,y:number)=>V((k%4<2?-1:1)*at(y),y,((k+1)%4<2?-1:1)*at(y)),Y=[0,.95,1.8,2.55,3.2,3.75,4.25,4.7,5.1,5.45];for(let i=0;i<Y.length-1;i++)for(let k=0;k<4;k++){L.push({a:c(k,Y[i]!),b:c(k,Y[i+1]!),r:.020},{a:c(k,Y[i]!),b:c(k+1,Y[i+1]!),r:.010},{a:c(k+1,Y[i]!),b:c(k,Y[i+1]!),r:.010})}
 for(const [y,z] of ARMS)for(const s of [-1,1]){const tip=V(0,y+.04,s*z);for(const k of [-1,1])L.push({a:V(k*at(y),y,s*at(y)),b:tip,r:.013},{a:V(k*at(y+.26),y+.26,s*at(y)),b:tip,r:.010});L.push({a:tip,b:V(0,y-.16,s*z),r:.018})}return struts(L,4)}
const sag=(u:number)=>-.62*(1-(2*u-1)**2)
/** Wide: the same car crosses the plain at blue hour, under the wires that feed it. */
function road(w:World){
 const run={value:0},steel=w.mat(0x59617a,{roughness:.7,metalness:.2}),white=w.mat(0xdfe2ea,{roughness:.55})
 const wash='float wash=calm((S-vec2(.5,.40))/vec2(.54,.64));'
 shade(w,new THREE.PlaneGeometry(260,110),wash+`float h=abs(W.y-1.),x=W.x*.42,y=h/140.;vec3 c=dusk(max(0.,h-9.)*.0155,0.);float cl=inkF(vec2(W.x*.030+t*.010,h*.20+4.));c=mix(c,${gl(0xf3bfa6,.95)},smoothstep(.50,.80,cl)*smoothstep(.16,.02,y)*.55);
  float px=fwidth(W.y),a=x+run*.05,b=x+run*.10,d=x+run*.17;float r1=9.+6.5*(inkF(vec2(a*.075+3.,1.))-.5)*2.+.7*inkN(vec2(a*.6,2.)),r2=5.+5.*(inkF(vec2(b*.10+9.,4.))-.5)*2.+.4*inkN(vec2(b*.8,2.)),r3=1.7+2.6*(inkF(vec2(d*.13+5.,7.))-.5)*2.;
  c=mix(c,mix(${gl(0x9a93b0,.82)},${gl(0xcfa9a6,.86)},smoothstep(6.,0.,h)*.6),smoothstep(r1+px,r1,h));c=mix(c,mix(${gl(0x717a9c,.78)},${gl(0x9e95ac,.8)},smoothstep(4.,0.,h)*.6),smoothstep(r2+px,r2,h));c=mix(c,mix(${gl(0x515f82,.72)},${gl(0xa19fb6,.86)},smoothstep(3.2,0.,h)*.75),smoothstep(r3+px,r3,h));if(W.y<1.)c=mix(c,${gl(0x7a83a2,.72)},.72);o=vec4(c,wash*(.96-.6*smoothstep(.50,.95,S.y)));`,[0,20,-120],{kind:'wall',order:-9,uniforms:{run}})
 // Plain and road: everything on it is a function of the distance driven
 shade(w,new THREE.PlaneGeometry(260,130),`vec2 g=vec2(W.x+run,W.z);vec3 v=normalize(W-cameraPosition);float F=.03+.97*pow(1.-abs(v.y),5.),far=smoothstep(4.,85.,-W.z);float fx=length(fwidth(g));float n=inkF(g*vec2(.35,.8)+3.),fine=mix(inkF(g*vec2(3.,7.)),.5,smoothstep(.05,.25,fx));
  vec3 field=mix(${gl(0x3f4859)},${gl(0x606877)},n)*(.65+.7*fine);field=mix(field,mix(${gl(0x6d7690,.80)},${gl(0xa19fb6,.86)},smoothstep(45.,115.,-W.z)),far);float ay=fwidth(W.z)+.004;float road=smoothstep(2.35+ay,2.35,abs(W.z));float tar=mix(inkH(floor(g*60.)),.5,smoothstep(.2,1.,fx*60.));
  float pool=smoothstep(.40,.60,inkF(g*vec2(.28,.9)+11.));vec3 c=mix(${gl(0x343a45)},${gl(0x474e5a)},n)*(.7+.25*tar)*mix(1.,.66,pool);float edge=smoothstep(ay,0.,abs(abs(W.z)-2.10)-.035);float dx=fwidth(g.x);float dash=smoothstep(ay,0.,abs(W.z+.02)-.040)*smoothstep(dx,0.,abs(fract(g.x/3.6)-.5)*3.6-.95);c=mix(c,${gl(0xe6e9ee,.85)},max(edge,dash)*.80);
  float k=clamp(F*mix(.45,1.3,pool)+.12*pool,0.,.9);c=mix(c,dusk(abs(v.y)*1.2+.17,0.)*.95,k*.5);c=mix(field,c,road);o=vec4(c,1.-road*k*.85);`,[0,0,-55],{rot:[-Math.PI/2,0,0],order:-4,uniforms:{run}})
 shade(w,new THREE.PlaneGeometry(260,130),'o=vec4(0.,0.,0.,calm((S-vec2(.5,.38))/vec2(.54,.46)));',[0,.0005,-55],{rot:[-Math.PI/2,0,0],kind:'stamp',order:-3})
 // The car, with its light on the road
 const X=-1.55,Z=.55,c=pair(w,{head:6,tail:4,driver:true,view:1});c.place(X,Z,0)
 shade(w,new THREE.PlaneGeometry(6.2,3.0),`vec2 p=(q-.5)*vec2(6.2,3.);vec2 d=abs(p)-vec2(1.95,.62);float r=length(max(d,0.))+min(max(d.x,d.y),0.);o=vec4(${gl(0x05070b)},.96*smoothstep(.52,-.32,r));`,[X,.004,Z],{rot:[-Math.PI/2,0,0],order:-2})
 shade(w,new THREE.PlaneGeometry(9,4.4),`float x=q.x*9.,z=(q.y-.5)*4.4;float s=.0;for(int i=0;i<2;i++){float y=z+(i==0?-.62:.62);s+=smoothstep(.16+.24*x,.02+.05*x,abs(y))*smoothstep(0.,1.1,x)*exp(-x*.42);}o=vec4(${gl(0xf4f3ff)}*s*.80,1.);`,[X+2.2+4.5,.006,Z],{rot:[-Math.PI/2,0,0],kind:'light',order:-1})
 // Wind farm: slow, and out of step
 const farm:readonly (readonly [number,number,number])[]=[[-31,-62,1.28],[-17,-88,1.30],[-5,-56,1.02],[13,-74,1.42],[27,-52,1.06],[39,-92,1.45],[52,-66,1.2]],LOOP=92,H=6.6
 const mast=w.scatter(farm.length,mergeGeometries([plain(new THREE.CylinderGeometry(.075,.15,H,w.seg(14)).translate(0,H/2,0)),plain(new THREE.CapsuleGeometry(.15,.52,4,w.seg(10)).rotateX(Math.PI/2).translate(0,H+.05,-.06))]),white,()=>undefined),blades=w.scatter(farm.length,rotor(w),white,()=>undefined)
 // Power line: one span repeats, so the row never ends
 const line=w.group(),row=5;w.scatter(row,pylon(),steel,(o,i)=>{o.position.set((i-2)*SPAN,0,0)},line)
 const wires:Limb[]=[];for(const [y,z] of ARMS)for(const s of [-1,1])for(let i=0;i<18;i++)wires.push({a:V(i/18*SPAN,y-.16+sag(i/18),s*z),b:V((i+1)/18*SPAN,y-.16+sag((i+1)/18),s*z),r:.0085});w.scatter(row-1,struts(wires,3),steel,(o,i)=>{o.position.set((i-2)*SPAN,0,0)},line);line.position.z=-27
 const pulse=w.scatter(12,new THREE.SphereGeometry(.05,8,6).scale(2.6,1,1),new THREE.MeshBasicMaterial({color:new THREE.Color(MINT).multiplyScalar(3.2)}),()=>undefined,line);line.traverse(o=>{o.castShadow=false})
 // Marker posts on the far shoulder, verge grass on both
 const post=w.scatter(9,mergeGeometries([plain(new THREE.CylinderGeometry(.045,.045,.62,w.seg(10)).translate(0,.31,0)),plain(new THREE.SphereGeometry(.045,w.seg(10),6).translate(0,.62,0))]),white,()=>undefined)
 const blade=new THREE.BufferGeometry();blade.setAttribute('position',new THREE.Float32BufferAttribute([-.012,0,0,.012,0,0,.02,.5,.0,.004,.5,0,.07,1,0],3));blade.setIndex([0,1,2,0,2,3,3,2,4]);blade.computeVertexNormals()
 const TILE=11,verge=w.group(),N=w.mobile?700:1500,tuft=w.scatter(N,blade,w.mat(0x646c7e,{roughness:.9,side:THREE.DoubleSide}),(o,i)=>{const near=i%5>1,k=Math.floor(w.rand()*26)/26,z=near?2.60+w.rand()*2.1:-2.7-w.rand()*2.4;o.position.set((k+(w.rand()-.5)*.045)*TILE,0,z);o.rotation.set((w.rand()-.5)*.5,w.rand()*TAU,(w.rand()-.5)*.35);o.scale.set(1,.10+w.rand()*(near?.17:.30),1);const v=.62+w.rand()*.6;return new THREE.Color(v,v,v*1.04)},verge)
 for(const k of [-2,-1,1]){const m=tuft.clone();m.position.x=k*TILE;m.castShadow=false;verge.add(m)}tuft.castShadow=false
 const edge='calm((S-vec2(.5,.38))/vec2(.54,.46))';ink(verge,edge);ink(post,edge);ink(line,'smoothstep(.02,.14,S.x)*smoothstep(.98,.86,S.x)');ink(mast,'smoothstep(.03,.12,S.x)*smoothstep(.97,.88,S.x)');ink(blades,'smoothstep(.03,.12,S.x)*smoothstep(.97,.88,S.x)')
 w.lamp(0xffbd94,30,[-9,3.2,-7],22)
 w.motes(30,{box:[17,3,4],center:[0,1.6,1],size:.022,color:0xf4e6dc,power:1.1,flow:[-.5,.02,0],opacity:.45})
 const o=new THREE.Object3D(),wrap=(x:number,l:number)=>x-l*Math.floor(x/l+.5)
 return(t:number)=>{const d=t*2.6;run.value=d;c.drive(d/WHEEL.r,0);const bob=.006*Math.sin(t*2.1)+.003*Math.sin(t*3.7);c.real.group.position.y=bob
  farm.forEach(([x,z,s],i)=>{const px=wrap(x-d*.16,LOOP);o.rotation.set(0,.34,0);o.position.set(px,0,z);o.scale.setScalar(s);o.updateMatrix();mast.setMatrixAt(i,o.matrix);o.position.set(px+Math.sin(.34)*.52*s,(H+.05)*s,z+Math.cos(.34)*.52*s);o.rotation.set(0,.34,-t*(.62+.10*(i%3))-i*1.7,'YXZ');o.updateMatrix();blades.setMatrixAt(i,o.matrix)});mast.instanceMatrix.needsUpdate=blades.instanceMatrix.needsUpdate=true;o.scale.setScalar(1);o.rotation.set(0,0,0,'XYZ')
  line.position.x=-(d*.42%SPAN)+3
  for(let i=0;i<12;i++){const [y,z]=ARMS[i%3]!,u=(t*.10+i*.317)%1,span=i%4-2;o.position.set((span+u)*SPAN,y-.16+sag(u),(i%2?1:-1)*z);o.updateMatrix();pulse.setMatrixAt(i,o.matrix)}pulse.instanceMatrix.needsUpdate=true
  for(let i=0;i<9;i++){o.position.set((i-4)*4.4-d%4.4,0,-2.62);o.updateMatrix();post.setMatrixAt(i,o.matrix)}post.instanceMatrix.needsUpdate=true
  verge.position.x=-(d%TILE)}
}
export default {
 kind:'theme',id:'electric-mobility',title:'Electric mobility',
 create:(ctx:ArtworkContext)=>ctx.mode==='front'?createWorld(ctx,look,bay):createWorld(ctx,{...look,camera:{pos:[4.6,1.62,19.4],target:[0,1.42,0],fov:12.6,drift:.3},sun:{dir:[-1.15,.62,.62],color:0xf6f0f4,power:1.9,area:8},print:{keep:[90,99],air:0,patch:[.5,.42,.78,.9]}},road)
} satisfies ThemeAsset
