import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { cells, clamp, fbm, hash, mixRGB, noise, rgb, smooth, TAU, type RGB } from '../../kit/noise.ts'

const look:Look={
 sky:{top:0x0a0f1c,horizon:0x16283f,ground:0x4f93c9,power:.8},
 sun:{dir:[1.0,.62,.85],color:0xfff0dc,power:6.4,area:3.6},ambient:.62,
 camera:{pos:[0,.35,12],target:[0,.12,0],fov:29,drift:.42},
 exposure:.92,bloom:.6,tilt:0,saturation:1.08,contrast:1.06,shadowTint:0x66788c,lightTint:0x8c867c,
 print:{keep:[3.3,4.4],patch:[.62,.50,.47,.80]}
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
/** Night air: dark ink soaks into dark stock, but on pale stock only a breath of it may remain. */
const night=(ctx:{backdrop?:string},pale:number,dark=.85)=>{const n=parseInt((ctx.backdrop??'#f4e5d0').slice(1),16);return dark+(pale-dark)*smooth(.15,.6,((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)/255)}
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
const LIB=`float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}float f3(vec3 p){float a=.5,v=0.;for(int i=0;i<6;i++){v+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return v;}
vec3 stars(vec2 p,float k){vec3 c=vec3(0.);for(int j=0;j<3;j++){float s=22.+float(j)*21.;vec2 g=p*s,i=floor(g),f=fract(g)-.5;float r=h1(i+float(j)*17.);if(r>.80){vec2 o=(vec2(h1(i+3.7),h1(i+8.1))-.5)*.7;float d=length(f-o),m=pow(h1(i+1.3),6.);float tw=.75+.25*sin(t*(1.+3.*h1(i+5.))+r*90.);c+=mix(vec3(1.,.82,.62),vec3(.66,.82,1.),h1(i+9.))*(.10+2.6*m)*exp(-d*d*(420.-260.*m))*tw;}}return c*k;}`
const f=(x:number)=>x.toFixed(3),v3=(v:readonly number[])=>`vec3(${v.map(f).join(',')})`
/** Living planet: continents, weather, sun-glint, city lights past the terminator, and a scattering limb. */
function planet(w:World,C:V3,R:number,sun:V3,axis:number,spin=.006,k=1,/** how far down from the limb the disc stays printed */deep:readonly [number,number]=[.10,.55]){
 const L=new THREE.Vector3(...sun).normalize().toArray(),geo=new THREE.SphereGeometry(R,w.seg(120),w.seg(80))
 shade(w,geo,`vec3 N=normalize(W-${v3(C)}),Vd=normalize(cameraPosition-W);float a=t*${f(spin)}+${f(axis)};vec3 P=vec3(N.x*cos(a)-N.y*sin(a),N.x*sin(a)+N.y*cos(a),N.z)*${f(k)};float ndl=dot(N,${v3(L)});
  float e=f3(P*5.2+f3(P*9.)*.9),land=smoothstep(.505,.535,e),mt=f3(P*34.);vec3 sea=mix(${gl(0x062448)},${gl(0x1a6f96)},smoothstep(.40,.51,e));vec3 soil=mix(mix(${gl(0x1f4a24)},${gl(0x8a7142)},smoothstep(.40,.62,f3(P*11.+4.))),${gl(0xc8b48c)},smoothstep(.55,.72,mt)*.7)*(.65+.7*mt);vec3 base=mix(sea,soil,land);
  vec3 q3=P*8.+vec3(f3(P*6.+t*.004)*1.8,f3(P*7.+3.)*1.6,0.);float cl=smoothstep(.50,.74,f3(q3)*.72+.34*f3(q3*4.2))*.95;float sh=smoothstep(.50,.74,f3(q3+${v3(L)}*.05)*.72+.34*f3((q3+${v3(L)}*.05)*4.2));
  float day=smoothstep(-.06,.30,ndl);vec3 H=normalize(${v3(L)}+Vd);float gl0=pow(max(dot(N,H),0.),90.)*(1.-land)*(1.-cl);
  vec3 c=base*(1.-.45*sh)*day*1.5+gl0*vec3(2.2,1.7,1.1)*day;c=mix(c,vec3(1.35,1.38,1.42)*(.10+.95*day)*day,cl);c+=vec3(1.,.42,.14)*smoothstep(.0,.10,ndl)*smoothstep(.26,.08,ndl)*(.10+.45*cl);
  float city=(pow(n3(P*210.),4.)*2.2+.5*pow(n3(P*90.),4.))*smoothstep(.50,.62,f3(P*30.))*smoothstep(.35,.62,n3(P*70.))*land*(1.-day)*(1.-cl);c+=vec3(2.6,1.35,.5)*city*1.9;
  float rim=1.-max(dot(N,Vd),0.);c=mix(c,vec3(.30,.62,1.25)*(.06+day),pow(rim,3.2)*.85)+vec3(.35,.75,1.5)*pow(rim,14.)*smoothstep(-.12,.25,ndl)*.8;o=vec4(c,1.-smoothstep(${f(deep[0])},${f(deep[1])},dot(N,Vd)));`,C,{opaque:true,order:-6,lib:LIB})
 const air=shade(w,new THREE.SphereGeometry(R*1.05,w.seg(96),w.seg(64)),`vec3 D=normalize(W-cameraPosition),E=${v3(C)}-cameraPosition;float k=dot(E,D),b=length(E-D*k),alt=(b-${f(R)})/${f(R)};vec3 N=normalize(cameraPosition+D*k-${v3(C)});float s=smoothstep(-.25,.45,dot(N,${v3(L)}));float g=alt>0.?exp(-alt*${f(230*k)}):exp(alt*60.)*.55;vec3 c=mix(vec3(1.5,.62,.24),vec3(.20,.55,1.55),smoothstep(.0,.42,s+alt*${f(20*k)}));c+=vec3(.5,.9,1.3)*exp(-abs(alt)*${f(900*k)});o=vec4(c*g*s*1.5,1.);`,C,{add:true,order:-5});(air.material as THREE.Material).side=THREE.BackSide
}
const sky=(w:World,wide:number)=>shade(w,new THREE.PlaneGeometry(wide,wide*.62),`vec2 p=(q-.5)*vec2(${f(wide/60)},${f(wide*.62/60)});float d=dot(p,normalize(vec2(.55,1.)))-.12;float m=exp(-d*d*16.),du=fb(p*5.+2.);vec3 c=${gl(0x03050c)}+vec3(.030,.034,.060)*m*(.4+1.4*fb(p*3.))+vec3(.05,.025,.05)*m*smoothstep(.45,.75,du)*.8;c*=1.-.6*m*smoothstep(.48,.62,fb(p*7.+9.));c+=stars(p,1.)*(.8+m)+stars(p*1.9+5.,.45)*(.4+1.6*m);o=vec4(c,1.);`,[0,0,-110],{opaque:true,order:-9,lib:LIB})
function palette(w:World){
 const panel=w.paint(256,256,(u,v)=>{const gx=u*8,gy=v*6,ix=Math.floor(gx),iy=Math.floor(gy),e=Math.min(gx-ix,ix+1-gx,(gy-iy)*1.2,(iy+1-gy)*1.2),k=.86+.10*hash(ix,iy,3)+.05*noise(u*30,v*30);let c:RGB=[k,k*.985,k*.95];if(hash(ix,iy,8)>.86)c=mixRGB(c,rgb(0x8a8f94),.6);if(hash(ix,iy,9)>.93)c=rgb(0xc8a04a);if(e<.035)c=mixRGB(c,rgb(0x4a4f55),.75);const rx=gx*4-Math.floor(gx*4),ry=gy*4-Math.floor(gy*4);if(e>.05&&e<.13&&Math.hypot(rx-.5,ry-.5)<.18)c=mixRGB(c,rgb(0x5a5f66),.55);if(Math.abs(v-.10)<.012||Math.abs(v-.90)<.012)c=rgb(0x2f3b52);return c})
 const solar=w.paint(192,384,(u,v)=>{const gx=u*8,gy=v*20,fx=gx-Math.floor(gx),fy=gy-Math.floor(gy),e=Math.min(fx,1-fx,fy,1-fy),k=.75+.5*hash(Math.floor(gx),Math.floor(gy),5);if(Math.abs(u-.5)<.018)return rgb(0xc99b4a);if(e<.028)return rgb(0x8a7a5a);const line=Math.abs((fx*4)%1-.5)<.07?1.5:1;return mixRGB([.06*k*line,.12*k*line,.34*k*line],[.16,.10,.30],hash(Math.floor(gx),Math.floor(gy),6)*.35)})
 return{panel:w.mat(0xffffff,{map:panel,roughness:.5,metalness:.12,grain:'fabric',grainScale:2,grainDepth:.35}),white:w.mat(0xe9ebec,{roughness:.42,metalness:.1}),steel:w.mat(0xb9c0c6,{metalness:1,roughness:.32}),dark:w.mat(0x22272d,{roughness:.45,metalness:.5}),gold:w.mat(0xd9a043,{metalness:1,roughness:.30,grain:'stone',grainScale:3,grainDepth:1.4}),solar:w.mat(0xffffff,{map:solar,roughness:.26,metalness:.35,clearcoat:.8,clearcoatRoughness:.12,emissive:0x23468f,emissiveIntensity:.16,side:THREE.DoubleSide}),lit:w.mat(0xffd9a0,{glow:3.2}),glass:w.mat(0x0b1524,{roughness:.05,metalness:.4,clearcoat:1})}}
type P=ReturnType<typeof palette>
/** Pressurised module along +y from y0 to y1 with end cones, handrails and frames. */
function moduleY(w:World,p:P,g:THREE.Object3D,r:number,y0:number,y1:number){
 const c=r*.42;w.add(new THREE.CylinderGeometry(r,r,y1-y0-2*c,w.seg(40),1,true),p.panel,[0,(y0+y1)/2,0],g);w.lathe([[r*.60,y0],[r*.62,y0+.02],[r,y0+c]],p.white,[0,0,0],g,false);w.lathe([[r,y1-c],[r*.62,y1-.02],[r*.60,y1]],p.white,[0,0,0],g,false)
 for(const y of [y0+c,y1-c])w.torus(r,.014,p.steel,[0,y,0],g).rotation.x=Math.PI/2;for(const y of [y0,y1])w.torus(r*.62,.022,p.dark,[0,y,0],g).rotation.x=Math.PI/2
 const n=8,h=y1-y0-2*c;for(let i=0;i<n;i++){const a=i/n*TAU+.2,x=Math.cos(a)*(r+.022),z=Math.sin(a)*(r+.022);if(i%2)w.cyl(.006,.006,h*.55,p.gold,[x,(y0+y1)/2+(i%4-1)*.05,z],g,5);else w.box(.08,.10,.02,p.white,[Math.cos(a)*r,y0+c+h*(.2+.6*hash(i,Math.round(y0*9))),Math.sin(a)*r],g,.008).rotation.y=-a+Math.PI/2}
}
function truss(p:P,w:World,g:THREE.Object3D,x0:number,x1:number,y:number,z:number,s:number){const L:Limb[]=[],n=Math.round((x1-x0)/(s*1.15)),c=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>[a!*s/2,b!*s/2]),at=(i:number,k:number)=>V(x0+(x1-x0)*i/n,y+c[k%4]![0]!,z+c[k%4]![1]!);for(let i=0;i<=n;i++)for(let k=0;k<4;k++){L.push({a:at(i,k),b:at(i,k+1),ra:.009,rb:.009});if(i<n){L.push({a:at(i,k),b:at(i+1,k),ra:.013,rb:.013});L.push({a:at(i,k),b:at(i+1,k+(i%2?1:3)),ra:.007,rb:.007})}}limbs(L,5,p.steel,w,g)}
/** Twin-blanket solar wing extending along ±y; returns its rotor. */
function wing(w:World,p:P,parent:THREE.Object3D,x:number,y:number,z:number,s:number,len:number,wd:number){const g=w.group(parent,x,y,z),m=w.group(g);g.scale.y=s;w.cyl(.022,.022,len+.1,p.steel,[0,len/2,0],m,8);w.box(wd*2+.10,.045,.05,p.dark,[0,.20,0],m,.01);w.box(wd*2+.10,.035,.04,p.dark,[0,len+.05,0],m,.01);for(const d of [-1,1]){w.box(wd,len-.18,.012,p.solar,[d*(wd/2+.035),.13+len/2,0],m,.003)}
 const rungs=Math.round(len/.16);for(let i=0;i<rungs;i++)w.box(.05,.008,.03,p.gold,[0,.24+i*(len-.2)/rungs,.0],m,.002);bake(m);return m}
function radiator(w:World,p:P,g:THREE.Object3D,pos:V3,n:number,wd:number,h:number){const r=w.group(g,...pos);for(let i=0;i<n;i++){const o=w.box(wd,h,.018,p.white,[0,-(i+.5)*h*.985,(i%2?1:-1)*.03],r,.006);o.rotation.x=(i%2?1:-1)*.10;for(let k=1;k<4;k++)w.box(wd,.006,.024,p.steel,[0,-(i+.5)*h*.985+(k/4-.5)*h,(i%2?1:-1)*.03],r,.002)}return r}
function capsule(w:World,p:P,g:THREE.Object3D){w.lathe([[.17,0],[.18,.05],[.33,.38],[.35,.46],[.35,.50]],p.white,[0,0,0],g,false);w.add(new THREE.CylinderGeometry(.35,.35,.55,w.seg(36),1,true),p.panel,[0,.78,0],g);w.lathe([[.35,1.05],[.30,1.09],[.12,1.10],[.13,1.20],[.20,1.32]],p.steel,[0,0,0],g,false);w.torus(.35,.012,p.gold,[0,.50,0],g).rotation.x=Math.PI/2;for(let i=0;i<4;i++){const a=i*TAU/4+.5;const d=w.box(.11,.13,.02,p.glass,[Math.cos(a)*.262,.24,Math.sin(a)*.262],g,.02);d.rotation.set(0,-a+Math.PI/2,0);d.rotateX(-.42)}}
/** Suited astronaut about 1.9 units tall, facing +z. */
function astronaut(w:World){
 const g=w.group(),suit=w.mat(0xf2f1ec,{roughness:.72,grain:'fabric',grainScale:5,grainDepth:.7}),grey=w.mat(0x8d9499,{roughness:.5,metalness:.4}),red=w.mat(0xc8402c,{roughness:.6}),vis=w.mat(0xf2b34a,{metalness:1,roughness:.08,clearcoat:1})
 loft(w,[[0,-.42,0,.20,.17],[0,-.22,0,.26,.20],[0,.05,0,.30,.22],[0,.26,0,.29,.21],[0,.38,0,.17,.15]],suit,g,undefined,24);w.torus(.185,.028,grey,[0,.39,0],g).rotation.x=Math.PI/2;w.ball(.235,suit,[0,.56,-.02],g,32);const v=w.ball(.205,vis,[0,.565,.065],g,32);v.scale.set(1,.86,.88);w.torus(.19,.022,suit,[0,.565,.10],g).scale.set(1,.88,1)
 w.box(.50,.66,.24,suit,[0,.10,-.28],g,.07);w.box(.42,.12,.20,grey,[0,.47,-.28],g,.04);w.box(.26,.18,.08,grey,[0,.10,.215],g,.025);for(const [x,c] of [[-.07,0xff8a3c],[0,0x7fd6ff],[.07,0x8dff9a]] as const)w.box(.035,.03,.012,w.mat(c,{glow:1.6}),[x,.13,.258],g,.006)
 const limb=(pts:readonly S5[],band?:number)=>{loft(w,pts,suit,g,undefined,16);if(band!==undefined){const a=pts[band]!;w.ball(a[3]*1.10,red,[a[0],a[1],a[2]],g,18).scale.y=.32}}
 limb([[-.25,.24,0,.12,.12],[-.42,.14,.06,.115,.115],[-.56,.10,.22,.10,.10],[-.62,.22,.38,.088,.088],[-.63,.30,.45,.075,.075]],1);limb([[.25,.24,0,.12,.12],[.44,.22,.02,.115,.115],[.60,.36,.08,.10,.10],[.66,.58,.10,.088,.088],[.67,.68,.10,.075,.075]],1);for(const q of [[-.64,.35,.50],[.67,.76,.10]] as const)w.ball(.078,grey,[...q],g,16)
 limb([[-.12,-.38,0,.15,.15],[-.15,-.66,.10,.135,.135],[-.17,-.86,.10,.115,.12],[-.18,-1.10,-.06,.105,.11],[-.18,-1.22,-.10,.10,.10]],2);limb([[.12,-.38,0,.15,.15],[.17,-.62,.20,.135,.135],[.19,-.78,.24,.115,.12],[.20,-1.00,.10,.105,.11],[.20,-1.12,.02,.10,.10]],2);for(const [x,y,z] of [[-.18,-1.30,-.06],[.20,-1.20,.07]] as const)w.box(.19,.13,.30,grey,[x,y,z],g,.055)
 return bake(g) as THREE.Group
}
/** Hero: assembly complex above the blue limb while one crew member drifts on a tether. */
function orbit(w:World){
 const p=palette(w);sky(w,120);planet(w,[-6,-43.2,-22],40,look.sun.dir,.4)
 const S=w.group(w.scene,-.06,.62,0);S.scale.setScalar(.80);S.rotation.set(.16,-.42,-.20);const hull=w.group(S)
 moduleY(w,p,hull,.31,-1.72,-.52);w.ball(.335,p.panel,[0,-.32,0],hull,32);moduleY(w,p,hull,.31,-.12,1.02);w.ball(.30,p.panel,[0,1.2,0],hull,32);moduleY(w,p,hull,.25,1.38,2.12)
 const cross=w.group(hull,0,-.32,.28);cross.rotation.x=Math.PI/2;moduleY(w,p,cross,.27,.02,.92);const side=w.group(hull,-.28,-.32,0);side.rotation.z=Math.PI/2;moduleY(w,p,side,.25,.0,.74);const lab=w.group(hull,.28,-.32,0);lab.rotation.z=-Math.PI/2;moduleY(w,p,lab,.25,.0,.58)
 // Cupola
 const cup=w.group(hull,.0,-1.74,0);cup.rotation.x=Math.PI;w.lathe([[.24,0],[.27,.05],[.25,.10],[.13,.24],[.12,.255],[.001,.26]],p.white,[0,0,0],cup,false);for(let i=0;i<6;i++){const a=i*TAU/6,o=w.box(.12,.13,.02,p.lit,[Math.cos(a)*.198,.165,Math.sin(a)*.198],cup,.01);o.rotation.y=-a+Math.PI/2;o.rotateX(-.70)}
 truss(p,w,hull,-1.42,1.42,.60,-.52,.20);w.box(.16,.42,.26,p.steel,[0,.55,-.36],hull,.03);for(const x of [-.72,.72])w.box(.26,.24,.26,p.gold,[x,.60,-.52],hull,.03)
 for(let i=0;i<10;i++){const a=i*2.4;w.box(.05,.035,.012,p.lit,[Math.cos(a)*.312,-1.35+i*.24,Math.sin(a)*.312],hull,.008).rotation.y=-a+Math.PI/2}
 radiator(w,p,hull,[.40,.46,-.62],4,.34,.30);radiator(w,p,hull,[-.40,.46,-.62],4,.34,.30)
 const dish=w.group(hull,.0,2.2,.0);w.lathe([[.001,0],[.10,.02],[.20,.08],[.26,.16],[.255,.165],[.19,.09],[.001,.02]],p.white,[0,.04,0],dish);w.cyl(.008,.008,.2,p.steel,[0,.14,0],dish,6);w.ball(.022,p.gold,[0,.25,0],dish,10);dish.rotation.set(.75,.0,-.3);bake(hull)
 const wings:THREE.Object3D[]=[];for(const x of [-1.28,1.28])for(const s of [-1,1])wings.push(wing(w,p,S,x,.60+s*.10,-.52,s,1.78,.27))
 const cap=w.group(S,0,-.32,1.24);cap.rotation.x=Math.PI/2;capsule(w,p,cap);bake(cap);cap.scale.setScalar(.82)
 // Manipulator arm
 const arm=w.group(S,.26,.86,.24),seg=(g:THREE.Object3D,l:number)=>{w.cyl(.036,.036,l,p.white,[0,l/2,0],g,14);w.ball(.056,p.dark,[0,0,0],g,16);for(const k of [.2,.8])w.cyl(.040,.040,.03,p.gold,[0,l*k,0],g,14)};seg(arm,.92);const elbow=w.group(arm,0,.92,0);seg(elbow,.80);const wrist=w.group(elbow,0,.80,0);w.ball(.05,p.dark,[0,0,0],wrist,14);w.cyl(.03,.045,.14,p.steel,[0,.09,0],wrist,12);bake(wrist)
 const man=astronaut(w);man.scale.setScalar(.40);const line=w.tube([[.92,-1.62,1.9],[.74,-1.05,1.75],[.95,-.62,1.35],[.62,-.18,.95],[.24,.20,.50]],.0075,p.gold);line.castShadow=false
 const beacons=[[0,2.40,.0,0xff5a3c],[-1.55,.60,-.52,0xff5a3c],[1.55,.60,-.52,0x7dffa0]].map(([x,y,z,c])=>w.ball(.028,w.mat(c!,{glow:6}).clone(),[x!,y!,z!],S,10))
 w.lamp(0x6fb4ff,9,[-2.2,-3.0,3.2],9);w.lamp(0xffd9a8,1.6,[.1,-1.7,.9],2.2,S)
 w.motes(26,{box:[4.5,6.5,4],center:[0,0,2],size:.022,color:0xdfeaff,power:1.4,flow:[.03,.015,.02],opacity:.6})
 return(t:number)=>{S.rotation.set(.16+.02*Math.sin(t*.17),-.42+.10*Math.sin(t*.13),-.20+.012*Math.sin(t*.21));for(const[i,o] of wings.entries())o.rotation.y=.55+.30*Math.sin(t*.16+(i>1?.25:0));arm.rotation.set(.35+.12*Math.sin(t*.31),0,-.30+.14*Math.sin(t*.23));elbow.rotation.set(.35+.2*Math.sin(t*.27+1),0,-1.95+.25*Math.sin(t*.29+.6));wrist.rotation.z=.6*Math.sin(t*.35);man.position.set(.86+.03*Math.sin(t*.37),-1.62+.05*Math.sin(t*.29),1.95);man.rotation.set(-.12+.08*Math.sin(t*.21),-.55+.22*Math.sin(t*.19),.30+.07*Math.sin(t*.26));beacons.forEach((b,i)=>{(b.material as THREE.MeshPhysicalMaterial).emissiveIntensity=.8+7*Math.pow(.5+.5*Math.sin(t*2.2+i*1.9),6)})}
}
/** Wide: a spinning habitat wheel meets orbital sunrise; a ferry lines up with the hub. */
function sunrise(w:World){
 const p=palette(w),sun:V3=[.85,.10,-.62];sky(w,210);planet(w,[4,-203.6,-44.4],200,sun,1.9,.0016,2.4,[.06,.21])
 shade(w,new THREE.PlaneGeometry(130,130),`vec2 p=(q-.5)*60.;float d=length(p);float a=atan(p.y,p.x);float r=.6+.4*sin(a*6.+.4)*sin(a*9.+t*.05);vec3 c=${gl(0xffe6bf,1)}*(6.*smoothstep(1.05,.75,d)+1.1*exp(-d*.55)+.16*exp(-d*.13)*r);c+=vec3(1.,.55,.25)*.5*exp(-abs(p.y)*2.6)*exp(-abs(p.x)*.10);o=vec4(c,1.);`,[38,-6.6,-100],{add:true,order:-8});
 shade(w,new THREE.PlaneGeometry(34,34),`float d=length(q-.5)*2.;o=vec4(${gl(0xffb878,1)}*(.55*exp(-d*7.)+.16*exp(-d*3.))*smoothstep(1.,.6,d),1.);`,[13.6,-2.4,-26],{add:true,order:-4})
 const S=w.group(w.scene,-2.55,.18,-.6);S.rotation.set(1.16,.0,.30);const wheel=w.group(S),rim=w.group(wheel),R=2.18
 // Rim built of 16 habitat blocks with lit window bands
 const win=w.paint(256,64,(u,v)=>{const gx=u*14,gy=v*5,fx=gx-Math.floor(gx),fy=gy-Math.floor(gy),on=hash(Math.floor(gx),Math.floor(gy),4)>.34&&(Math.floor(gy)===1||Math.floor(gy)===3)&&fx>.2&&fx<.8&&fy>.25&&fy<.75;return on?mixRGB(rgb(0xffc878),rgb(0xfff2d0),hash(Math.floor(gx),Math.floor(gy),6)):[0,0,0]})
 const hab=w.mat(0xe4e7ea,{roughness:.42,metalness:.2,emissive:0xffffff,emissiveMap:win,emissiveIntensity:2.6}),block=new THREE.TorusGeometry(R,.20,w.seg(14),w.seg(10),TAU/16*.88);w.scatter(16,block,hab,(o,i)=>{o.rotation.z=i*TAU/16},rim);w.scatter(16,new THREE.TorusGeometry(R,.165,w.seg(12),4,TAU/16*.16),p.dark,(o,i)=>{o.rotation.z=i*TAU/16+TAU/16*.86},rim);w.torus(R+.19,.018,p.steel,[0,0,0],rim);w.torus(R-.22,.024,p.gold,[0,0,0],rim)
 w.scatter(32,new THREE.BoxGeometry(.18,.10,.10),p.white,(o,i)=>{const a=(i+.25)/32*TAU;o.position.set(Math.cos(a)*(R-.02),Math.sin(a)*(R-.02),(i%2?1:-1)*.20);o.rotation.z=a},rim)
 const spokes=w.group(rim);for(let i=0;i<4;i++){const a=i*TAU/4+TAU/32*.5,g=w.group(spokes);g.rotation.z=a;const m=w.group(g);w.add(new THREE.CylinderGeometry(.085,.085,R-.55,w.seg(16),1,true),p.panel,[0,(R+.18)/2,0],m);w.torus(.088,.012,p.dark,[0,R*.4,0],m).rotation.x=Math.PI/2;w.torus(.088,.012,p.dark,[0,R*.65,0],m).rotation.x=Math.PI/2}bake(spokes)
 const L:Limb[]=[];for(let i=0;i<8;i++){const a=(i+.5)*TAU/8+.1,b=a+.09;L.push({a:V(Math.cos(a)*.35,Math.sin(a)*.35,.22),b:V(Math.cos(b)*(R-.2),Math.sin(b)*(R-.2),0),ra:.009,rb:.009},{a:V(Math.cos(b)*.35,Math.sin(b)*.35,-.22),b:V(Math.cos(a)*(R-.2),Math.sin(a)*(R-.2),0),ra:.009,rb:.009})}limbs(L,5,p.steel,w,rim)
 const hub=w.group(S);hub.rotation.x=Math.PI/2;moduleY(w,p,hub,.36,-.62,.72);w.lathe([[.22,.72],[.30,.78],[.30,.95],[.24,1.0],[.20,.98],[.19,.80]],p.dark,[0,0,0],hub,false);w.torus(.245,.012,p.lit,[0,1.0,0],hub).rotation.x=Math.PI/2;moduleY(w,p,hub,.24,-1.35,-.62);truss(p,w,hub,-1.35,1.35,-1.12,0,.16);bake(hub);const wings:THREE.Object3D[]=[];for(const x of [-.95,.95])for(const s of [-1,1])wings.push(wing(w,p,S,x,.0,-1.12,s,1.25,.24))
 // Ferry on approach
 const F=w.group(),white=w.mat(0xf1f1ee,{roughness:.38,clearcoat:.4}),black=w.mat(0x15181c,{roughness:.6});loft(w,[[-1.0,.02,0,.17,.20],[-.9,.03,0,.20,.23],[.2,.03,0,.20,.23],[.62,.02,0,.17,.19],[.92,-.03,0,.10,.12],[1.08,-.07,0,.03,.04],[1.09,-.075,0,.002,.002]],white,F,undefined,28)
 for(const s of [-1,1]){const wg=new THREE.Shape();wg.moveTo(.45,0);wg.lineTo(-.25,.22);wg.lineTo(-.72,.72);wg.lineTo(-1.0,.74);wg.lineTo(-1.0,0);const m=w.extrude(wg,.035,black,[0,-.10,s*.14],F,.012);m.rotation.x=s*Math.PI/2;if(s<0)m.position.y+=.0;const fin=new THREE.Shape();fin.moveTo(-.58,0);fin.lineTo(-1.0,.42);fin.lineTo(-1.14,.42);fin.lineTo(-1.02,0);w.extrude(fin,.02,white,[0,.16,s*.13],F,.008).rotation.x=s*.32;w.lathe([[.06,0],[.10,.14]],p.dark,[-1.02,.03,s*.09],F,false).rotation.z=Math.PI/2}
 w.box(.17,.07,.24,p.glass,[.66,.14,0],F,.02).rotation.z=-.30;for(let i=0;i<5;i++)for(const s of [-1,1])w.box(.05,.04,.012,p.lit,[.34-i*.17,.09,s*.218],F,.008);w.box(1.1,.02,.10,w.mat(0xd8622c,{roughness:.5}),[-.25,.232,0],F,.008);bake(F);const jets=[-1,1].map(s=>{const j=shade(w,new THREE.PlaneGeometry(.9,.22),'float x=q.x,y=abs(q.y-.5)*2.;float a=smoothstep(1.,0.,y/(.25+.6*x))*pow(x,2.2)*(.8+.2*n1(vec2(x*14.+t*22.,0.)));o=vec4(vec3(.7,1.5,3.2)*a*1.6,1.);',[-1.46,.03,s*.09],{parent:F,add:true,order:3});return j})
 F.scale.setScalar(.74)
 // Free-flying tug, debris-free moon
 const moon=w.ball(1.05,w.mat(0xffffff,{map:w.paint(256,128,(u,v)=>{const c=cells(u*18,v*9,3),k=.50+.20*fbm(u*7,v*4,5,2)-.16*smooth(.42,.30,c.d1)*c.id+.12*smooth(.05,.0,Math.abs(c.d1-.36))*c.id;return[k,k*.98,k*.93]}),roughness:1}),[8.9,2.6,-22],undefined,48);moon.castShadow=false
 const tug=w.group();w.box(.34,.26,.26,p.gold,[0,0,0],tug,.03);w.cyl(.06,.09,.10,p.dark,[-.22,0,0],tug,14).rotation.z=Math.PI/2;for(const s of [-1,1])w.box(.20,.012,.52,p.solar,[0,0,s*.42],tug,.004);w.ball(.03,p.lit,[.18,.05,.06],tug,8);bake(tug)
 const lamps=[0,1].map(i=>w.ball(.035,w.mat(i?0x7dffa0:0xff5a3c,{glow:6}).clone(),[(i?1:-1)*1.42,0,-1.12],S,10))
 w.lamp(0x6fb4ff,16,[-3,-3.2,4],11);w.lamp(0xffc68a,14,[4.6,.6,2.2],8);w.motes(40,{box:[17,4,4],center:[0,0,2],size:.02,color:0xffe9cf,power:1.4,flow:[.05,.01,.02],opacity:.6})
 return(t:number)=>{wheel.rotation.z=t*.085;S.rotation.y=.04*Math.sin(t*.13);for(const o of wings)o.rotation.y=.35+.3*Math.sin(t*.14);const k=.5+.5*Math.sin(t*.105);F.position.set(3.55-.9*k,.42+.06*Math.sin(t*.4)-.12*k,.75);F.rotation.set(.34+.05*Math.sin(t*.33),Math.PI-.30+.03*Math.sin(t*.27),.05+.02*Math.sin(t*.5));for(const j of jets)j.scale.x=.75+.25*Math.sin(t*.9);moon.rotation.y=t*.01;tug.position.set(6.7+.25*Math.sin(t*.12),-.72+.1*Math.sin(t*.3),-.4);tug.rotation.set(t*.05,.7+t*.04,.2);lamps.forEach((b,i)=>{(b.material as THREE.MeshPhysicalMaterial).emissiveIntensity=.8+7*Math.pow(.5+.5*Math.sin(t*2.1+i*2.4),6)})}
}
export default {
 kind:'theme',id:'space-station',title:'Space station',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,{...look,print:{...look.print,air:night(ctx,.16)}},orbit):createWorld(ctx,{...look,camera:{pos:[0,.25,14],target:[0,.05,0],fov:17,drift:.4},sun:{dir:[1.1,.35,.55],color:0xffdcb4,power:6,area:7.5},exposure:.95,print:{air:night(ctx,.16),keep:[5.6,7],patch:[.5,.42,.60,.66]}},sunrise)
} satisfies ThemeAsset
