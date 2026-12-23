import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { hash, noise, smooth, TAU } from '../../kit/noise.ts'

const look:Look={
 sky:{top:0xbfe3ee,horizon:0xffe4d4,ground:0xd9c4dc,power:1.05},fog:{color:0xe9e2ee,near:14,far:34},
 sun:{dir:[-.75,1.15,1.0],color:0xfff0d8,power:3.5,area:5},ambient:.8,
 camera:{pos:[0,.35,12],target:[0,.12,0],fov:30,drift:.34},
 exposure:1,bloom:.28,bloomThreshold:1.2,tilt:.10,focusY:.52,saturation:1.08,contrast:1.05,shadowTint:0x8f8fd0,lightTint:0xffe0c0,
 print:{air:.55,keep:[1.45,1.7],patch:[.60,.50,.47,.64]}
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
type Limb={a:THREE.Vector3;b:THREE.Vector3;ra:number;rb:number;ca?:number;cb?:number}
/** Thousands of tapered twigs in one mesh: trees, coral, vines. */
function limbs(list:readonly Limb[],sides:number,mat:THREE.Material,w:World,parent?:THREE.Object3D){
 const P:number[]=[],N:number[]=[],U:number[]=[],C:number[]=[],I:number[]=[],T=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3(),n=new THREE.Vector3(),c=new THREE.Color()
 for(const l of list){T.subVectors(l.b,l.a);const len=T.length();T.normalize();X.set(Math.abs(T.y)>.9?1:0,Math.abs(T.y)>.9?0:1,0).cross(T).normalize();Y.crossVectors(T,X);const s=P.length/3
  for(let r=0;r<2;r++){const o=r?l.b:l.a,k=r?l.rb:l.ra;c.set((r?l.cb:l.ca)??0xffffff);for(let j=0;j<=sides;j++){const a=j/sides*TAU;n.copy(X).multiplyScalar(Math.cos(a)).addScaledVector(Y,Math.sin(a));P.push(o.x+n.x*k,o.y+n.y*k,o.z+n.z*k);N.push(n.x,n.y,n.z);U.push(j/sides,r*len);C.push(c.r,c.g,c.b)}}
  P.push(l.b.x+T.x*l.rb,l.b.y+T.y*l.rb,l.b.z+T.z*l.rb);N.push(T.x,T.y,T.z);U.push(.5,len);C.push(c.r,c.g,c.b);for(let j=0;j<sides;j++){const k=s+j,e=k+sides+1;I.push(k,k+1,e,k+1,e+1,e,e,e+1,s+2*(sides+1))}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return w.add(g,mat,[0,0,0],parent)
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
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
/** A sheet being folded: loose facets, each remembering its creases (`bary`) and which hinge it hangs from (`fold`). */
type Sheet={P:number[];U:number[];B:number[];C:number[];H:number[]}
const sheet=():Sheet=>({P:[],U:[],B:[],C:[],H:[]})
/** Add flat polygons. `out` is a point behind every facet, so the printed side faces away from it. */
function crease(s:Sheet,pts:readonly V3[],faces:readonly (readonly number[])[],color:THREE.ColorRepresentation,o:{m?:THREE.Matrix4;out?:V3;hinge?:number}={}){
 const c=new THREE.Color(color),v=pts.map(p=>V(...p)),n=V(0,0,0),e=V(0,0,0),out=V(...(o.out??[0,0,-50]))
 for(const face of faces){const f=[...face];n.crossVectors(e.subVectors(v[f[1]!]!,v[f[0]!]!).clone(),V(0,0,0).subVectors(v[f[2]!]!,v[f[0]!]!));if(n.dot(e.copy(v[f[0]!]!).sub(out))<0){f.reverse();n.negate()}
  const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z),uv=(q:THREE.Vector3)=>ay>=ax&&ay>=az?[q.x,q.z]:az>=ax?[q.x,q.y]:[q.z,q.y]
  for(let i=1;i<f.length-1;i++)for(const [k,j] of [0,i,i+1].entries()){const q=v[f[j]!]!;s.U.push(...uv(q));const w=o.m?q.clone().applyMatrix4(o.m):q;s.P.push(w.x,w.y,w.z);s.B.push(k===0?1:0,k===1||i<f.length-2?1:0,k===2||i>1?1:0);s.C.push(c.r,c.g,c.b);s.H.push(o.hinge??0)}}
}
const unfold=(s:Sheet)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(s.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(s.U,2));g.setAttribute('bary',new THREE.Float32BufferAttribute(s.B,3));g.setAttribute('color',new THREE.Float32BufferAttribute(s.C,3));g.setAttribute('fold',new THREE.Float32BufferAttribute(s.H,1));g.computeVertexNormals();return g}
const at=(p:V3,r:V3=[0,0,0],k:number|V3=1)=>new THREE.Matrix4().compose(V(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),typeof k==='number'?V(k,k,k):V(...k))
/** Washi: long fibres, burnished creases, a contrasting reverse side and an optional printed motif. */
function washi(w:World,o:{back?:number;motif?:string;bend?:string}={}){
 const clock={value:0};w.clocks.push(clock);const m=w.mat(0xffffff,{vertexColors:true,flatShading:true,side:THREE.DoubleSide,roughness:.84}).clone()
 m.onBeforeCompile=s=>{s.uniforms.uT=clock
  s.vertexShader='attribute vec3 bary;attribute float fold;uniform float uT;varying vec3 vB;varying vec2 vQ;varying float vH;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvB=bary;vQ=uv;vH=fold;vec3 O=vec3(modelMatrix[3]);\n#ifdef USE_INSTANCING\nO=(modelMatrix*instanceMatrix[3]).xyz;\n#endif\n${o.bend??''}`)
  s.fragmentShader=`varying vec3 vB;varying vec2 vQ;varying float vH;uniform float uT;${NOISE}${SEIGAIHA}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   {vec3 c=diffuseColor.rgb;${o.motif??''}${o.back===undefined?'':`if(!gl_FrontFacing)c=${gl(o.back)};`}
   vec2 fq=vQ+.02*n1(vQ*9.);float fib=.5*n1(fq*vec2(120.,13.))+.5*n1(fq*vec2(17.,140.));c*=.90+.17*fib;vec2 fr=mat2(.77,.64,-.64,.77)*fq;c=mix(c,vec3(.95,.93,.88),.13*smoothstep(.82,.94,n1(fr*vec2(130.,19.)+3.)));
   vec3 e3=vB/max(fwidth(vB),vec3(1e-5));float e=min(e3.x,min(e3.y,e3.z));c=mix(c,min(c*1.22+.05,vec3(1.)),.60*smoothstep(1.7,.4,e));diffuseColor.rgb=c;}`).replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*.07;\n#include <opaque_fragment>')}
 m.customProgramCacheKey=()=>JSON.stringify(o);return m
}
/** Overlapping blue-ocean-wave scales, returned as line strength. */
const SEIGAIHA='float seig(vec2 p){float r0=floor(p.y*2.);for(float k=-1.;k<2.;k++){float r=r0+k,o=.5*mod(r,2.);vec2 c=vec2(floor(p.x-o+.5)+o,r*.5);float d=length(p-c);if(d<.5){float l=min(abs(d-.48),abs(d-.30));float w=max(fwidth(d),.010);return max(smoothstep(w*1.15,w*.35,l),smoothstep(.10,.075,d))*smoothstep(.085,.030,fwidth(p.x)+fwidth(p.y)*.5);}}return 0.;}'
const fine=(s:Sheet,mat:THREE.Material,w:World,parent?:THREE.Object3D)=>w.add(unfold(s),mat,[0,0,0],parent)

/** Traditional crane, head along +x. Hinge 1 is the wing root, hinge 2 the half-wing fold. */
function craneSheet(body:number,wing=body,beak=body){
 const s=sheet(),mid:V3=[0,.05,0]
 for(const q of [-1,1]){
  crease(s,[[0,.36,0],[.38,.03,0],[-.38,.03,0],[0,.05,q*.18],[0,-.18,0],[.16,.16,q*.085],[-.16,.16,q*.085]],[[0,1,5],[0,5,3],[1,3,5],[0,6,2],[0,3,6],[6,3,2],[1,4,3],[4,2,3]],body,{out:mid})
  crease(s,[[.14,-.12,0],[.32,.19,0],[.27,.03,q*.062],[1.02,.76,0],[.66,.40,q*.036]],[[0,4,2],[0,3,4],[1,2,4],[1,4,3]],body,{out:[.5,.32,0]})
  crease(s,[[1.03,.79,0],[1.32,.56,0],[.92,.67,q*.040],[.98,.60,0]],[[0,1,2],[2,1,3]],beak,{out:[1.02,.68,0]})
  crease(s,[[-.14,-.12,0],[-.32,.20,0],[-.27,.03,q*.080],[-1.16,.84,0],[-.68,.42,q*.045]],[[0,2,4],[0,4,3],[1,4,2],[1,3,4]],body,{out:[-.55,.35,0]})
  const z=(k:number)=>q*k;crease(s,[[.36,.09,z(.05)],[0,.15,z(.05)],[-.36,.09,z(.05)],[.29,.10,z(.64)],[-.03,.145,z(.64)],[-.38,.10,z(.64)]],[[0,3,4],[0,4,1],[1,4,5],[1,5,2]],wing,{out:[0,-50,0],hinge:1})
  crease(s,[[.29,.10,z(.64)],[-.03,.145,z(.64)],[-.38,.10,z(.64)],[-.24,.10,z(1.58)],[-.12,.125,z(1.05)]],[[0,3,4],[0,4,1],[1,4,2],[4,3,2]],wing,{out:[0,-50,0],hinge:2})}
 return s
}
const BEND='float zs=sign(position.z);if(fold>1.5){vec2 h=vec2(transformed.y-.1,abs(transformed.z)-.64);float b=BB;h=mat2(cos(b),-sin(b),sin(b),cos(b))*h;transformed.y=.1+h.x;transformed.z=zs*(.64+h.y);}if(fold>.5){vec2 h=vec2(transformed.y-.1,abs(transformed.z)-.05);float b=AA;h=mat2(cos(b),-sin(b),sin(b),cos(b))*h;transformed.y=.1+h.x;transformed.z=zs*(.05+h.y);}'
/** Hero crane: the paper itself is refolded each frame, so its shadows stay true. */
function crane(w:World,parent:THREE.Object3D,mat:THREE.Material,s:Sheet){
 const g=unfold(s),p=g.getAttribute('position') as THREE.BufferAttribute,base=Float32Array.from(p.array),mesh=w.add(g,mat,[0,0,0],parent);mesh.frustumCulled=false
 return(a:number,b:number)=>{for(let i=0;i<p.count;i++){const h=s.H[i]!;if(!h)continue;let y=base[i*3+1]!-.1,z=Math.abs(base[i*3+2]!);const q=Math.sign(base[i*3+2]!);if(h>1){const d=z-.64,yy=y*Math.cos(b)+d*Math.sin(b);z=.64+d*Math.cos(b)-y*Math.sin(b);y=yy}const d=z-.05,yy=y*Math.cos(a)+d*Math.sin(a);z=.05+d*Math.cos(a)-y*Math.sin(a);p.setXYZ(i,base[i*3]!,yy+.1,q*z)}p.needsUpdate=true}
}
/** Accordion rosette or fan, pleats alternating toward the viewer. */
function fan(s:Sheet,c:V3,r0:number,r1:number,pleats:number,deep:number,col:number,o:{from?:number;to?:number;tip?:number;m?:THREE.Matrix4}={}){
 const a0=o.from??0,a1=o.to??TAU,n=pleats*2;for(let i=0;i<n;i++){const p=(k:number,r:number):V3=>{const a=a0+(a1-a0)*k/n,u=k%2?1:0,q=r*(r===r1&&u?1-(o.tip??.035):1);return[c[0]+Math.cos(a)*q,c[1]+Math.sin(a)*q,c[2]+(u?deep*(r===r0?.45:1):0)]};crease(s,[p(i,r0),p(i,r1),p(i+1,r1),p(i+1,r0)],[[0,1,2,3]],col,{m:o.m})}
}
/** Three fans gathered into a cumulus. */
const cloud=(s:Sheet,x:number,y:number,z:number,k:number,a=0xffffff,b=0xeef2fb,c=0xfbe9ea)=>{for(const [dx,dy,dz,r,col] of [[-.50,0,0,.40,a],[.08,.0,-.07,.62,b],[.66,.0,.02,.36,c],[-.90,0,-.05,.26,c],[1.02,0,-.06,.22,a]] as const)fan(s,[x+dx*k,y+dy*k,z+dz*k],r*k*.12,r*k,9,.05*k,col,{from:0,to:Math.PI})}
/** Mountain folded from one square: a leaning ridge and a snow-white turned-over tip. */
function peak(s:Sheet,x:number,y:number,z:number,h:number,hw:number,col:number,o:{lean?:number;deep?:number;cap?:number;snow?:number}={}){
 const d=o.deep??hw*.55,l=o.lean??.15,A:V3=[x,y+h,z],L:V3=[x-hw,y,z],R:V3=[x+hw,y,z],C:V3=[x+l*hw,y,z+d],G:V3=[x+l*hw*.2-.10*hw,y+h*.50,z+d*.62],t=o.cap??.30,mixV=(a:V3,b:V3,k:number):V3=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k],a=mixV(A,L,t),b=mixV(A,G,t*1.45),c=mixV(A,R,t*1.15)
 crease(s,[A,L,R,C,G,a,b,c],[[5,6,4,1],[1,4,3],[6,7,2,4],[4,2,3]],col);crease(s,[A,a,b,c],[[0,1,2],[0,2,3]],o.snow??0xffffff)
}
/** Pleated paper fir. */
function fir(s:Sheet,m:THREE.Matrix4,a:number,b:number,c:number){for(const [y,h,r,col] of [[.18,.62,.44,a],[.52,.56,.35,b],[.84,.50,.25,c]] as const)for(let i=0;i<18;i++){const p=(k:number):V3=>{const q=r*(k%2?.68:1),t=k/18*TAU;return[Math.cos(t)*q,y,Math.sin(t)*q]};crease(s,[[0,y+h,0],p(i),p(i+1)],[[0,1,2]],col,{m,out:[0,y,0]})}for(let i=0;i<4;i++){const p=(k:number,y:number):V3=>[Math.cos(k*Math.PI/2)*.05,y,Math.sin(k*Math.PI/2)*.05];crease(s,[p(i,0),p(i+1,0),p(i+1,.25),p(i,.25)],[[0,1,2,3]],0xb98a62,{m,out:[0,.1,0]})}}
/** Crumpled ground: a coarse triangulated sheet. */
function ground(s:Sheet,x0:number,x1:number,z0:number,z1:number,nx:number,nz:number,h:(x:number,z:number)=>number,col:(x:number,z:number,i:number)=>number|THREE.Color){const p=(i:number,j:number):V3=>{const x=x0+(x1-x0)*(i+(j%2?.5:0)+.3*(hash(i,j,1)-.5))/nx,z=z0+(z1-z0)*(j+.3*(hash(i,j,2)-.5))/nz;return[x,h(x,z),z]};for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const q=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],f=j%2?[[0,1,2],[0,2,3]]:[[0,1,3],[1,2,3]];f.forEach((t,k)=>crease(s,q,[t],col(q[0]![0],q[0]![2],i*37+j*7+k),{out:[0,-90,0]}))}}
/** Creased paper sky. */
const backdrop=(w:World,size:readonly [number,number],pos:V3,stops:readonly [number,number,number],n:number)=>shade(w,new THREE.PlaneGeometry(...size),`vec2 p=q*vec2(${(n*size[0]/size[1]).toFixed(2)},${n.toFixed(2)});p.x+=p.y*.5;vec2 i=floor(p),f=p-i;float k=step(1.,f.x+f.y),v=h1(i+k*17.3);vec3 c=mix(${gl(stops[0],1.2)},${gl(stops[1],1.15)},smoothstep(.12,.46,q.y+(v-.5)*.05));c=mix(c,${gl(stops[2],1.15)},smoothstep(.40,1.,q.y+(v-.5)*.05));c*=.955+.075*v;float e=min(min(f.x,f.y),min(1.-max(f.x,f.y),abs(f.x+f.y-1.)*.7));c=mix(c,vec3(1.),.30*smoothstep(fwidth(p.y)*1.5,0.,e));c*=.97+.06*n1(q*vec2(900.,120.));o=vec4(c,1.);`,pos,{opaque:true,order:-9})
const threads=(w:World,list:readonly V3[],parent?:THREE.Object3D,up=7)=>{const m=limbs(list.map(p=>({a:V(...p),b:V(p[0],p[1]+up,p[2]),ra:.0038,rb:.0038})),4,w.mat(0xfff6e4,{vertexColors:true,roughness:.5}),w,parent);m.castShadow=false;return m}
/** Seated fox: body and tail in one sheet, head in another. */
function fox(w:World,parent:THREE.Object3D,mat:THREE.Material){
 const g=w.group(parent),b=sheet(),O=0xf08a3c,D=0xd96a28,I=0xfff4e4,K=0x3b2a35,c:V3=[0,.25,0];crease(b,[[-.30,0,.10],[-.03,.0,.34],[.32,0,.10],[.06,0,-.28],[-.02,.74,-.02],[.16,.40,.06]],[[0,1,4],[1,2,5],[1,5,4],[2,3,5],[3,4,5],[3,0,4]],O,{out:c});crease(b,[[-.03,.02,.352],[-.15,.10,.262],[-.02,.56,.105],[.08,.12,.312]],[[0,1,2],[0,2,3]],I,{out:c});crease(b,[[-.17,.0,.24],[-.05,0,.40],[-.09,.16,.30],[.05,0,.37]],[[0,1,2],[1,3,2]],K,{out:c})
 crease(b,[[.22,.0,-.02],[.70,.12,.06],[.86,.50,-.02],[.52,.40,-.10],[.60,.30,.10]],[[0,1,4],[0,4,3],[4,1,2],[3,4,2]],D);crease(b,[[.80,.36,.045],[.70,.44,.02],[.92,.78,-.04],[.93,.52,-.02]],[[0,3,2],[0,2,1]],I);fine(b,mat,w,g)
 const h=w.group(g,-.02,.76,.06),s=sheet(),hc:V3=[0,.05,-.05],e:V3[]=[[0,.17,.09],[-.32,.05,0],[.32,.05,0],[0,-.22,.30],[-.27,.46,-.02],[.27,.46,-.02],[-.07,.21,.05],[.07,.21,.05],[-.13,-.09,.13],[.13,-.09,.13],[0,.02,.20],[0,-.12,-.08]];crease(s,e,[[1,8,10],[8,3,10],[2,10,9],[9,10,3],[1,10,0],[0,10,2],[1,0,6],[0,2,7],[6,0,7]],O,{out:hc});crease(s,e,[[1,6,4],[7,2,5]],D,{out:hc});crease(s,[[-.31,.05,.008],[-.13,-.09,.138],[0,-.215,.302],[-.10,.0,.160],[.31,.05,.008],[.13,-.09,.138],[.10,.0,.160]],[[0,1,3],[1,2,3],[4,6,5],[5,6,2]],I,{out:hc});crease(s,e,[[1,11,8],[8,11,3],[2,9,11],[9,3,11],[4,1,11],[5,11,2],[4,6,11],[7,5,11]],D,{out:hc});for(const q of [-1,1]){crease(s,[[q*.13,.075,.135],[q*.075,.045,.182],[q*.15,.03,.128]],[[0,1,2]],K,{out:hc});crease(s,[[q*.255,.17,.012],[q*.115,.235,.052],[q*.245,.37,.0]],[[0,1,2]],0x5a3a40,{out:hc})}crease(s,[[-.035,-.18,.29],[.035,-.18,.29],[0,-.225,.318]],[[0,1,2]],K,{out:hc});fine(s,mat,w,h);return{g,h}
}
/** Four-blade pinwheel on a lacquered stick. */
function pinwheel(w:World,parent:THREE.Object3D,mat:THREE.Material,a:number,b:number,len:number){
 const g=w.group(parent),s=sheet();for(let k=0;k<4;k++){const m=at([0,0,0],[0,0,k*Math.PI/2]);crease(s,[[0,0,.05],[.52,-.02,0],[.42,.40,-.01],[.20,.17,.17]],[[0,1,3],[1,2,3]],a,{m});crease(s,[[0,0,.055],[.20,.17,.17],[.42,.40,-.01]],[[0,1,2]],b,{m,out:[0,9,0]})}const spin=w.group(g,0,0,.08);fine(s,mat,w,spin);w.ball(.045,w.mat(0xf6c64a,{roughness:.3,clearcoat:1}),[0,0,.08],spin,14);w.cyl(.017,.017,len,w.mat(0xfff4e2,{roughness:.4}),[0,-len/2,0],g,8);return{g,spin}
}

/** Hero: a crane of printed washi crosses the pleated sun, strung like a paper theatre. */
function theatre(w:World){
 const plain=washi(w),two=washi(w,{back:0xfff3e2});backdrop(w,[26,18],[0,.4,-9],[0xffd0b8,0xb4e0ea,0x4fb0da],9)
 const sun=w.group(w.scene,.12,1.02,-3.4),disc=sheet(),ring=sheet();fan(disc,[0,0,.10],.16,1.12,30,.15,0xffe08c);fan(ring,[0,0,-.12],1.02,1.72,44,.17,0xffb456,{tip:.02});fan(disc,[0,0,.26],.0,.26,14,.05,0xfff0cf);const d1=fine(disc,plain,w,sun),d2=fine(ring,plain,w,sun);d1.castShadow=d2.castShadow=false;threads(w,[[-.6,1.55,0],[.6,1.55,0]],sun)
 // Folded ranges, pale to deep
 const far=sheet(),mid=sheet(),near=sheet();for(const [x,h,b] of [[-2.0,2.4,1.3],[-1.0,3.2,1.6],[.3,2.7,1.5],[1.3,3.4,1.5],[1.95,2.5,.9]] as const)peak(far,x,-3.1,-6.2,h,b,0xb9b6e4,{lean:.3,cap:.26,snow:0xfffaf6});for(const [x,h,b] of [[-1.65,2.0,1.1],[-.5,2.55,1.3],[.75,2.0,1.15],[1.7,2.4,1.1]] as const)peak(mid,x,-3.05,-4.3,h,b,0x7f94d6,{lean:-.25,cap:.24});for(const [x,h,b] of [[-1.35,1.6,.95],[-.2,1.15,.85],[.85,1.75,1.0],[1.6,1.3,.8]] as const)peak(near,x,-3.0,-2.3,h,b,0x3f6cae,{lean:.2,cap:.20,snow:0xdff0fb});for(const s of [far,mid,near])fine(s,plain,w)
 // Meadow
 const gh=(x:number,z:number)=>-2.62+.22*noise(x*.9+2,z*.8)+.20*smooth(-.2,-1.8,z)-.10*smooth(1.2,2.6,z),turf=sheet(),pal=[0x9ed8b4,0x7cc8a2,0x63b894,0xb6e0b4,0x8dd0b8];ground(turf,-3.2,3.2,-2.3,3.0,11,8,gh,(_x,_z,i)=>pal[Math.floor(hash(i,4)*5)]!);ink(fine(turf,plain,w),pool(0,.1,2.35,3.0,.5))
 const trees=sheet();for(const [x,z,k,t] of [[-1.42,-.55,1.05,0],[-1.02,-1.1,.78,1],[-1.55,.25,.70,1],[1.36,-.75,1.12,1],[1.6,-.1,.75,0],[.98,-1.35,.70,0],[.35,-1.5,.52,1]] as const){const c=t?[0x2f8f84,0x44a893,0x66c0a4]:[0x24707e,0x3a8f92,0x5bb0a4];fir(trees,at([x,gh(x,z)-.03,z],[0,x*5,0],k),c[0]!,c[1]!,c[2]!)}fine(trees,plain,w)
 // Tulips folded from pink squares
 const bloom=sheet();for(let k=0;k<5;k++){const a=k/5*TAU,p=(q:number,r:number,y:number):V3=>[Math.cos(q)*r,y,Math.sin(q)*r];crease(bloom,[[0,.22,0],p(a,.075,.30),p(a+TAU/10,.10,.43),p(a+TAU/5,.075,.30)],[[0,1,3],[1,2,3]],0xffffff,{out:[0,.32,0]})}crease(bloom,[[-.009,0,0],[.009,0,0],[.009,.24,0],[-.009,.24,0]],[[0,1,2,3]],0x7fc49a);crease(bloom,[[0,0,0],[.12,.10,.04],[.16,.24,.02],[.03,.08,-.02]],[[0,1,3],[1,2,3]],0x7fc49a);const tint=[0xf58aa4,0xffc24a,0xf26a5a,0xfff0ee,0xc79be8];w.scatter(26,unfold(bloom),washi(w,{bend:'transformed.x+=.12*position.y*position.y*sin(uT*1.4+O.x*4.+O.z);'}),(o,i)=>{let x=-1.45+hash(i,1)*2.9;const z=.35+hash(i,2)*1.75;if(Math.abs(x-.80)<.36&&z>.9)x-=.9;o.position.set(x,gh(x,z)-.02,z);o.rotation.y=i*2.1;o.scale.setScalar(.75+.45*hash(i,3));return tint[i%5]!})
 const F=fox(w,w.scene,plain);F.g.position.set(.60,gh(.60,1.35)-.02,1.35);F.g.rotation.y=-.62;F.g.scale.setScalar(.92);w.contact(.66,1.35,.62,.40,.35,gh(.60,1.35)+.05)
 const P=[pinwheel(w,w.scene,two,0xf2a0b8,0xfff3e2,1.6),pinwheel(w,w.scene,two,0x58b8c8,0xfff3e2,1.2)];P[0]!.g.position.set(-1.02,-1.42,1.25);P[0]!.g.rotation.set(0,.28,.05);P[1]!.g.position.set(-.50,-1.92,1.7);P[1]!.g.rotation.set(0,.10,-.07);P[1]!.g.scale.setScalar(.72)
 // The crane
 const rig=w.group(w.scene,.02,.62,.5),bird=w.group(rig),print=washi(w,{back:0xfff1dc,motif:`if(gl_FrontFacing&&vH>.5){float k=seig(vQ.yx*2.3+.1);c=mix(c,${gl(0xffc45c)},k*.78);}`}),flap=crane(w,bird,print,craneSheet(0xe23c2c,0xe23c2c,0xd02c26));bird.scale.setScalar(1.12);threads(w,[[.0,.40,0]],rig)
 // Clouds and a small flock
 const puffs=[[-.98,2.02,-1.1,.62],[1.02,2.52,-1.9,.66],[1.12,-.60,-1.3,.52],[-1.25,-.35,-2.0,.60]].map(([x,y,z,k])=>{const g=w.group(w.scene,x,y,z),s=sheet();cloud(s,0,0,0,k!);fine(s,plain,w,g).castShadow=false;threads(w,[[.05*k!,.60*k!,-.07*k!]],g);return g})
 const small=craneSheet(0xffffff),line=new THREE.CylinderGeometry(.0034,.0034,6,4);line.translate(0,3,0);const flock=w.scatter(5,unfold(small),washi(w,{back:0xfff3e2,bend:BEND.replace('BB','.08+.34*sin(uT*3.1+O.x*3.-.8)').replace('AA','.16+.40*sin(uT*3.1+O.x*3.)')}),(_o,i)=>[0xffd166,0x3fb4c4,0xf28aa4,0xfff6ea,0xa48ae0][i]);const strings=w.scatter(5,line,w.mat(0xfff6e4,{roughness:.5}),()=>{});flock.castShadow=strings.castShadow=false;const o=new THREE.Object3D()
 w.motes(26,{box:[4,5,3],center:[0,.4,1.2],size:.03,color:0xffffff,power:1.0,flow:[.05,-.03,0],opacity:.7})
 return(t:number)=>{const b=t*1.55;flap(.17+.36*Math.sin(b),.06+.27*Math.sin(b-.95));rig.position.set(.02+.05*Math.sin(t*.37),.62+.07*Math.sin(b-.5)+.04*Math.sin(t*.5),.5);bird.rotation.set(1.02+.06*Math.sin(t*.45),-.16+.08*Math.sin(t*.31),.34+.05*Math.sin(b-1.1),'ZYX');d1.rotation.z=t*.05;d2.rotation.z=-t*.035;sun.rotation.y=.05*Math.sin(t*.4)
  P[0]!.spin.rotation.z=-t*1.5-.9*Math.sin(t*.6);P[1]!.spin.rotation.z=t*1.9+.7*Math.sin(t*.7+1);F.h.rotation.set(-.24+.06*Math.sin(t*.5),.26*Math.sin(t*.33),.12*Math.sin(t*.42));puffs.forEach((g,i)=>{g.position.x=[-.98,1.02,1.12,-1.25][i]!+.12*Math.sin(t*.16+i*2);g.rotation.z=.03*Math.sin(t*.6+i)})
  for(let i=0;i<5;i++){o.position.set([-1.18,-.80,-1.32,1.20,.80][i]!+.12*Math.sin(t*.25+i),[1.25,2.75,.35,1.72,2.05][i]!+.05*Math.sin(t*.9+i*2),[-1.2,-2.0,-1.7,-1.5,-2.2][i]!);{const L=i>2;o.rotation.set(L?-.9:.9,(L?Math.PI:0)+.2*Math.sin(t*.3+i),(L?-1:1)*(.22+.08*Math.sin(t*.4+i)),'ZYX')}o.scale.setScalar([.26,.22,.20,.24,.18][i]!);o.updateMatrix();flock.setMatrixAt(i,o.matrix);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();strings.setMatrixAt(i,o.matrix)}flock.instanceMatrix.needsUpdate=strings.instanceMatrix.needsUpdate=true}
}

/** Whale from faceted sections, swimming toward +x. */
function whale(w:World,parent:THREE.Object3D,mat:THREE.Material){
 const g=w.group(parent),s=sheet(),S=[[2.02,.02,.10,.05,.06],[1.80,.0,.42,.30,.42],[1.25,-.02,.66,.52,.66],[.55,.0,.74,.60,.74],[-.20,.02,.62,.52,.66],[-.90,.05,.42,.36,.46],[-1.50,.12,.24,.20,.25],[-1.95,.20,.12,.09,.11]] as const,ring=(k:number):V3[]=>{const [x,y,u,d,h]=S[k]!;return[[x,y+u,0],[x-.04,y+u*.72,h*.72],[x,y+.02,h],[x+.03,y-d*.62,h*.74],[x,y-d,0],[x+.03,y-d*.62,-h*.74],[x,y+.02,-h],[x-.04,y+u*.72,-h*.72]]};const top=[0x2c5fae,0x3a74c4,0x2f66b8,0x4a86d2]
 for(let k=0;k<S.length-1;k++){const a=ring(k),b=ring(k+1);for(let j=0;j<8;j++){const n=(j+1)%8,belly=j===2||j===3||j===4||j===5,o={out:[S[k]![0]-.2,S[k]![1],0] as V3},q=[a[j]!,a[n]!,b[n]!,b[j]!],col=belly?(k%2?0xfff6e8:0xf2e6da):top[(k+j)%4]!;crease(s,q,(k+j)%2?[[0,1,2],[0,2,3]]:[[0,1,3],[1,2,3]],col,o)}}
 for(const q of [-1,1]){crease(s,[[1.62,.10,q*.485],[1.70,.16,q*.462],[1.72,.06,q*.462]],[[0,1,2]],0x1a2440,{out:[1.6,0,0]});crease(s,[[.92,-.30,q*.52],[.40,-.32,q*.56],[.16,-.74,q*1.05],[.55,-.50,q*.84]],[[0,3,1],[1,3,2]],0x2c5fae,{out:[0,-9,0]})}
 fine(s,mat,w,g);const tail=w.group(g,-1.92,.20,0),f=sheet();for(const q of [-1,1])crease(f,[[.06,.02,0],[-.30,.10,q*.10],[-.62,.30,q*.72],[-.16,.12,q*.44],[-.36,.10,0]],[[0,3,1],[3,2,1],[0,1,4]],q>0?0x3a74c4:0x2c5fae,{out:[0,-9,0]});fine(f,mat,w,tail);return{g,tail}
}
/** Curled ribbon: a flat strip rolled at its end. */
function curl(s:Sheet,m:THREE.Matrix4,h:number,out:number,r:number,wd:number,col:number){const p:[number,number][]=[],n=9;for(let i=0;i<=n;i++){const k=i/n;p.push([out*k*k,h*(1-(1-k)*(1-k))])}const [cx,cy]=[p[n]![0]+r,p[n]![1]];for(let i=1;i<=16;i++){const a=Math.PI-i*.52,q=r*(1-i*.042);p.push([cx+Math.cos(a)*q,cy+Math.sin(a)*q])}for(let i=0;i<p.length-1;i++){const [x,y]=p[i]!,[u,v]=p[i+1]!;crease(s,[[x,y,-wd],[x,y,wd],[u,v,wd],[u,v,-wd]],[[0,1,2,3]],col,{m,out:[9,0,0]})}}
/** Wide: a folded sea where a paper whale spouts beside sailing boats. */
function sea(w:World){
 const plain=washi(w),two=washi(w,{back:0xfff3e2});backdrop(w,[80,20],[0,4.2,-16],[0xffcaa8,0xaadcea,0x46a8d6],8)
 const sun=w.group(w.scene,1.55,1.75,-7.5),disc=sheet(),ring=sheet();fan(disc,[0,0,.12],.18,1.35,32,.17,0xffb52e);fan(ring,[0,0,-.1],1.25,2.05,48,.19,0xf4703a,{tip:.02});fan(disc,[0,0,.30],0,.30,14,.05,0xfff0cf);const d1=fine(disc,plain,w,sun),d2=fine(ring,plain,w,sun)
 const land=sheet();for(const [x,z,h,b,c] of [[-10.6,-9,2.6,2.0,0xb9b6e4],[-8.4,-9,3.3,2.1,0xb9b6e4],[-6.0,-9.4,2.4,1.9,0xc6c0ea],[7.0,-9,2.7,2.0,0xb9b6e4],[9.2,-9,3.5,2.2,0xb9b6e4],[11.4,-9.4,2.6,1.9,0xc6c0ea],[-9.4,-7,1.9,1.5,0x7f94d6],[-7.2,-7,1.5,1.2,0x7f94d6],[8.2,-7,1.8,1.5,0x7f94d6],[10.2,-7,2.2,1.5,0x7f94d6],[6.4,-6.6,1.1,1.0,0x5b82c6]] as const)peak(land,x,-.45,z,h,b,c,{lean:.25*Math.sign(x),cap:.26});fine(land,plain,w)
 // Pine islet
 const isle=sheet();for(const [x,z,h,b,c] of [[7.0,-3.0,.80,1.05,0x7cc8a2],[6.1,-2.8,.48,.75,0x9ed8b4],[-7.4,-3.2,.62,.95,0x7cc8a2]] as const)peak(isle,x,-.35,z,h,b,c,{lean:.2,cap:.22,snow:0xd6efc6,deep:.9});for(const [x,y,z,k,t] of [[6.35,-.02,-2.35,.62,0],[6.85,.08,-2.4,.80,1],[7.55,-.05,-2.4,.60,0],[7.9,-.10,-2.6,.46,1],[-7.75,-.05,-2.6,.70,1],[-7.1,-.05,-2.6,.55,0]] as const){const c=t?[0x2f8f84,0x44a893,0x66c0a4]:[0x24707e,0x3a8f92,0x5bb0a4];fir(isle,at([x,y,z],[0,x*5,0],k),c[0]!,c[1]!,c[2]!)}fine(isle,plain,w)
 // Accordion waves
 const rows=[[-5.6,.02,.17,.62,0xbfe6ea],[-4.2,-.04,.20,.70,0x9ad8e0],[-2.9,-.10,.23,.78,0x74c6d4],[-1.7,-.16,.26,.86,0x52b0c8],[-.6,-.24,.29,.94,0x3a96ba],[.5,-.34,.31,1.0,0x2f7cac],[1.6,-.47,.33,1.08,0x2a659c],[2.7,-.64,.34,1.16,0x264f88]].map(([z,y,h,d,c],k)=>{const s=sheet(),n=Math.ceil(24/d!)*2,T=(i:number):V3=>[-12+i*d!/2,i%2?h!*(.8+.35*hash(i,k)):0,i%2?0:.24],B=(i:number):V3=>[-12+i*d!/2,-1.1,(i%2?0:.24)+.25],mx=(a:V3,b:V3,q:number):V3=>[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q+.006];for(let i=0;i<n;i++)crease(s,[T(i),T(i+1),B(i+1),B(i)],[[0,1,2,3]],c!);for(let i=1;i<n;i+=2)crease(s,[mx(T(i),T(i),0),mx(T(i),T(i-1),.40),mx(T(i),B(i),.13),mx(T(i),T(i+1),.40)],[[0,1,2],[0,2,3]],0xffffff);const m=ink(fine(s,plain,w),'(1.-smoothstep(6.0,8.9,abs(W.x)*14./(14.-W.z)+.8*inkN(W.xz*.8)))*smoothstep(-1.25,-.55,W.y+.12*inkN(W.xz*1.6))');m.position.set(0,y!,z!);return m})
 const W=whale(w,w.scene,plain),jet=w.group(W.g,1.02,.62,0),js=sheet();for(const [r,h,q,c] of [[0,1.0,.30,0x4fb6dc],[Math.PI,1.08,.28,0xffffff],[.6,.74,.46,0x8fd6ea],[Math.PI-.6,.78,.44,0x4fb6dc],[-.6,.55,.56,0xffffff],[Math.PI+.6,.55,.54,0x8fd6ea]] as const)curl(js,at([0,0,0],[0,r,0]),h,q,.15,.085,c);fine(js,plain,w,jet)
 // Sailing boat, and the first boat every child folds
 const B=w.group(w.scene,3.7,0,.0),bs=sheet(),c0:V3=[0,.15,0];for(const q of [-1,1])crease(bs,[[-.95,.34,0],[1.05,.42,0],[.62,-.12,0],[-.62,-.12,0],[0,.24,q*.30]],[[0,4,3],[4,1,2],[3,4,2]],q>0?0xe8483a:0xc83a34,{out:c0});crease(bs,[[-.02,.30,.02],[-.02,2.05,0],[-.88,.38,.02],[-.40,.62,.18]],[[0,1,3],[1,2,3],[0,3,2]],0xffd166);crease(bs,[[.06,.30,.02],[.06,1.62,0],[.86,.44,.02],[.36,.60,.16]],[[0,3,1],[1,3,2],[0,2,3]],0xfff4e6);fine(bs,two,w,B);w.cyl(.014,.014,1.95,w.mat(0xb98a62,{roughness:.6}),[.02,1.15,-.01],B,8);const pen=w.group(B,.02,2.12,0),ps=sheet();crease(ps,[[0,.09,0],[0,-.09,0],[.18,-.02,.05],[.36,.02,0]],[[0,1,2],[0,2,3],[1,3,2]],0xe8483a);fine(ps,two,w,pen)
 const H=w.group(w.scene,6.0,0,1.05),hs=sheet();for(const q of [-1,1]){crease(hs,[[-.72,.34,0],[.72,.34,0],[.40,-.10,q*.10],[-.40,-.10,q*.10],[0,.06,q*.24]],[[0,4,3],[4,1,2],[3,4,2],[0,1,4]],0xfff6ea,{out:[0,.1,0]});crease(hs,[[-.36,.24,q*.03],[.36,.24,q*.03],[0,.70,0],[0,.24,q*.10]],[[0,3,2],[3,1,2]],0xf7a1b5,{out:[0,.3,0]})}fine(hs,two,w,H)
 // Leaping fish, flock, clouds
 const fs=sheet();for(const q of [-1,1])crease(fs,[[.42,0,0],[.05,.17,0],[.05,-.15,0],[-.26,.0,0],[.08,.0,q*.09],[-.50,.17,0],[-.46,-.17,0]],[[0,1,4],[0,4,2],[4,1,3],[4,3,2],[3,5,6]],0xffffff,{out:[.05,0,0]});const fish=w.scatter(4,unfold(fs),washi(w),(_o,i)=>[0xf7a1b5,0xffd166,0xf26a5a,0xffffff][i])
 const small=craneSheet(0xffffff),line=new THREE.CylinderGeometry(.0044,.0044,5,4);line.translate(0,2.5,0);const flock=w.scatter(7,unfold(small),washi(w,{back:0xfff3e2,bend:BEND.replace('BB','.08+.34*sin(uT*2.9+O.x*2.-.8)').replace('AA','.16+.40*sin(uT*2.9+O.x*2.)')}),(_o,i)=>[0xe8483a,0xffd166,0xfff6ea,0x3fb4c4,0xf28aa4,0xa48ae0,0xe8483a][i]);const strings=w.scatter(7,line,w.mat(0xfff6e4,{roughness:.5}),()=>{});flock.castShadow=strings.castShadow=false
 const puffs=[[-1.0,2.62,-5.0,.95],[-4.6,1.95,-6.0,1.1],[4.7,2.45,-5.4,1.0],[7.9,2.75,-4.5,.8],[-8.0,2.85,-4.6,.8]].map(([x,y,z,k])=>{const g=w.group(w.scene,x,y,z),s=sheet();cloud(s,0,0,0,k!);fine(s,plain,w,g).castShadow=false;threads(w,[[-.45*k!,.36*k!,0],[.62*k!,.33*k!,.0]],g);return g}),o=new THREE.Object3D()
 w.motes(50,{box:[17,3.4,4],center:[0,1.4,1],size:.024,color:0xffffff,power:1.0,flow:[.05,-.02,0],opacity:.7})
 return(t:number)=>{rows.forEach((m,k)=>{m.position.x=(k%2?1:-1)*(.30*Math.sin(t*(.42+.03*k)+k*.9));m.position.y=[.02,-.04,-.10,-.16,-.24,-.34,-.47,-.64][k]!+.035*Math.sin(t*.8+k*1.1)});W.g.position.set(-2.75+.25*Math.sin(t*.13),.10+.10*Math.sin(t*.55),-.25);W.g.rotation.set(.10,-.30,.17+.07*Math.sin(t*.55+1.1));W.tail.rotation.z=-.62+.32*Math.sin(t*.9);const j=smooth(-.5,.45,Math.sin(t*.62+.6));jet.scale.set(.75+.25*j,.55+.45*j,.75+.25*j);jet.rotation.y=.25*Math.sin(t*.4);jet.rotation.z=-.17
  B.position.set(3.7+.25*Math.sin(t*.17),-.02+.06*Math.sin(t*.9),-.05);B.rotation.set(.05*Math.sin(t*.7),.22,.07*Math.sin(t*.9+.8));pen.rotation.y=.4*Math.sin(t*2.2);H.position.set(6.0-.2*Math.sin(t*.2),-.20+.06*Math.sin(t*1.05+1),1.05);H.rotation.set(.04*Math.sin(t*.8),-.25,.09*Math.sin(t*1.05));d1.rotation.z=t*.045;d2.rotation.z=-t*.03
  for(let i=0;i<4;i++){const k=(t*.17+hash(i,6))%1,q=smooth(0,.5,k)*0+k*2.4,air=q<1?q:1,x0=[-6.2,-5.3,1.0,1.8][i]!;o.position.set(x0+air*1.5,-.65+1.55*4*air*(1-air)*(.8+.3*hash(i,2)),[.9,.1,1.0,.2][i]!);o.rotation.set(.2,0,1.15-2.3*air);o.scale.setScalar(.62);o.updateMatrix();fish.setMatrixAt(i,o.matrix)}fish.instanceMatrix.needsUpdate=true
  for(let i=0;i<7;i++){o.position.set([-6.5,-5.6,-7.5,-4.75,-5.3,5.6,6.5][i]!+.2*Math.sin(t*.2+i),[1.95,2.62,2.45,2.05,1.35,1.55,2.05][i]!+.06*Math.sin(t*.9+i*2),[-1.4,-1.8,-1.5,-2.0,-1.2,-2.2,-2.0][i]!);{const L=i>4;o.rotation.set(L?-.9:.9,(L?Math.PI:0)+.2*Math.sin(t*.3+i),(L?-1:1)*(.18+.08*Math.sin(t*.4+i)),'ZYX')}o.scale.setScalar([.50,.40,.36,.36,.30,.34,.30][i]!);o.updateMatrix();flock.setMatrixAt(i,o.matrix);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();strings.setMatrixAt(i,o.matrix)}flock.instanceMatrix.needsUpdate=strings.instanceMatrix.needsUpdate=true
  puffs.forEach((g,i)=>{g.position.x=[-1.0,-4.6,4.7,7.9,-8.0][i]!+.25*Math.sin(t*.12+i*2);g.rotation.z=.02*Math.sin(t*.6+i)})}
}
export default {
 kind:'theme',id:'origami',title:'Origami',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,theatre):createWorld(ctx,{...look,fog:{color:0xe9e2ee,near:18,far:40},sun:{dir:[-.75,1.0,1.0],color:0xfff0d8,power:3.4,area:9},camera:{pos:[0,1.75,14],target:[0,1.18,0],fov:16.6,drift:.34},print:{air:.55,keep:[1.65,2.05],patch:[.5,.42,.60,.66]}},sea)
} satisfies ThemeAsset
