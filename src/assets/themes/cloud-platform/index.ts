import * as THREE from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ArtworkContext, ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { dataTexture } from '../../kit/surface.ts'
import { clamp, fbm, hash, mix, smooth, TAU } from '../../kit/noise.ts'

/** Warm white in the sun, blue-grey in the shade, and one ember of morning: the light that climbs the stairs. */
const EMBER=0xff7a32,MIST=0xc3d1e4,YAW=Math.PI/4
const look:Look={
 sky:{top:0x9db8dc,horizon:0xe9eef6,ground:0xaebdd2,power:.95},
 sun:{dir:[1.15,1.25,.22],color:0xffe8cd,power:4.7,area:5.2},ambient:.66,
 camera:{pos:[0,0,0],target:[-1.78,1.0,-.64],fov:19.8,drift:.35},
 exposure:1.0,bloom:.42,bloomThreshold:1.25,tilt:0,saturation:1.05,contrast:1.05,shadowTint:0x748092,lightTint:0x8a847c,
 // Clouds make their own soft edge, so nothing here needs a frame of ink.
 print:{keep:[900,999],air:0,patch:[.6,.5,.76,.9]}
}
/** Seen from the corner, so that both walls of every terrace show: one in the sun, one in the shade. */
const eye=(t:V3,pitch:number,far:number,yaw=YAW):V3=>[t[0]+far*Math.cos(pitch)*Math.sin(yaw),t[1]+far*Math.sin(pitch),t[2]+far*Math.cos(pitch)*Math.cos(yaw)]
const NOISE=/* glsl */`float inkH(vec2 v){vec3 k=fract(vec3(v.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}float inkN(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(inkH(i),inkH(i+vec2(1,0)),f.x),mix(inkH(i+vec2(0,1)),inkH(i+vec2(1,1)),f.x),f.y);}
`
/** Finish every lit surface under `root` with a line of GLSL on vec4 c: p is the world point, q its place in the printed area, 0..1. */
function finish<T extends THREE.Object3D>(root:T,code:string):T{const made=new Map<THREE.Material,THREE.Material>();root.traverse(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material)||o.material instanceof THREE.ShaderMaterial)return;const from=o.material as THREE.Material;let to=made.get(from);if(!to){to=from.clone();to.onBeforeCompile=x=>{x.vertexShader='varying vec3 inkP,inkQ;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 inkW=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ninkW=instanceMatrix*inkW;\n#endif\ninkP=(modelMatrix*inkW).xyz;inkQ=gl_Position.xyw;');x.fragmentShader='varying vec3 inkP,inkQ;\n'+NOISE+x.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>\n{vec3 p=inkP;vec2 q=inkQ.xy/inkQ.z*.5+.5;vec4 c=gl_FragColor;${code}gl_FragColor=c;}`)};to.customProgramCacheKey=()=>'finish:'+code;made.set(from,to)}o.material=to});return root}
const gl=(hex:number,k=1)=>{const c=new THREE.Color(hex).multiplyScalar(k);return`vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`}
/** How much pale sky this stock can take: a tint on white, a breath on black. */
const pale=(ctx:ArtworkContext)=>{const c=new THREE.Color(ctx.backdrop??'#f4e5d0');return mix(.16,1,smooth(.06,.45,.21*c.r+.72*c.g+.07*c.b))}
/** Weld every rigid part under `root` into one mesh per material; groups marked `joint` keep moving. */
function weld(root:THREE.Object3D){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map<THREE.Material,THREE.Mesh[]>()
 const walk=(o:THREE.Object3D)=>{if(o!==root&&o.userData.joint)return;if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&o.material instanceof THREE.MeshPhysicalMaterial&&!o.material.transparent)sets.set(o.material,[...(sets.get(o.material)??[]),o]);for(const c of o.children)walk(c)};walk(root)
 for(const [mat,list] of sets){if(list.length<2)continue;const parts=list.map(m=>{const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()) as THREE.BufferGeometry;for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld))}),merged=mergeGeometries(parts);for(const g of parts)g.dispose();for(const m of list){m.removeFromParent();m.geometry.dispose()}const m=new THREE.Mesh(merged,mat);m.castShadow=list.some(o=>o.castShadow);m.receiveShadow=true;root.add(m)}
 return root
}
/** Four cloud studies, modelled as heaps of vapour: how thick the heap is decides how much light comes through and where it thins to nothing.
 * R light, G open sky, B depth of the heap, A cover. The sun stands high at the right. */
function vapour(w:World){
 const W=w.mobile?176:320,H=W/2,data=new Uint8Array(W*2*H*2*4),L=[.62,.78] as const
 for(let k=0;k<4;k++){const balls:number[][]=[],R=(i:number,s:number)=>hash(i,k*13+s,71)
  const heap=(x:number,y:number,z:number,r:number,d:number,id:number)=>{balls.push([x,y,z,r]);if(!d)return;const n=d===2?7:5;for(let i=0;i<n;i++){const q=id*29+i*5+d*97,a=(R(q,1)*1.25-.12)*Math.PI,e=(R(q,2)-.3)*1.3,s=r*(.42+.24*R(q,4));heap(x+Math.cos(a)*Math.cos(e)*r*.92,y+Math.sin(a)*Math.cos(e)*r*.80,z+Math.sin(e)*r*.9,s,d-1,q)}}
  const n=6,peak=[.36,.62,.48,.70][k]!;for(let i=0;i<n;i++){const f=(i+.5)/n,h=Math.exp(-(((f-peak)/.24)**2));heap((f*2-1)*.70,.16+.12*h,(R(i,9)-.5)*.2,.115+.115*h,2,i+1)}
  const T=new Float32Array(W*H),Z=new Float32Array(W*H).fill(-1),X=new Float32Array(W*H),Y=new Float32Array(W*H)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i/W*2-1,v=j/H,m=j*W+i;X[m]=u+.034*fbm(u*7+k*9,v*7,4,3);Y[m]=v+.034*fbm(u*7-3,v*7+k*5,4,8)}
  for(const [bx,by,bz,r] of balls as [number,number,number,number][]){const x0=Math.max(0,Math.floor((bx-r-.06+1)/2*W)),x1=Math.min(W-1,Math.ceil((bx+r+.06+1)/2*W)),y0=Math.max(0,Math.floor((by-r-.06)*H)),y1=Math.min(H-1,Math.ceil((by+r+.06)*H));for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const m=j*W+i,d=((X[m]!-bx)**2+(Y[m]!-by)**2)/(r*r);if(d>=1)continue;const c=Math.sqrt(1-d)*r,h=bz+c,o=Z[m]!,e=clamp(.5+.5*(h-o)/.05);T[m]=T[m]!+c;Z[m]=o<-.9?h:mix(o,h,e)+.05*e*(1-e)}}
  const at=(a:Float32Array,i:number,j:number)=>a[Math.min(H-1,Math.max(0,Math.round(j)))*W+Math.min(W-1,Math.max(0,Math.round(i)))]!
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const m=j*W+i,o=((j+(k>>1)*H)*W*2+i+(k&1)*W)*4,u=i/W*2-1,v=j/H,t=T[m]!,s=W*.012
   const nx=-(at(Z,i+s,j)-at(Z,i-s,j))*(t>0?1:0)/(.048),ny=-(at(Z,i,j+s)-at(Z,i,j-s))*(t>0?1:0)/(.048),l=Math.hypot(nx,ny,1);let deep=0;for(let q=1;q<=9;q++)deep+=at(T,i+L[0]*q*W*.013,j+L[1]*q*W*.013)*(1-q*.08)
   const through=Math.exp(-deep*1.15),face=clamp((clamp(nx/l*.9,-1,1)*L[0]+clamp(ny/l*.9,-1,1)*L[1]+.30/l)*.78+.32),fluff=.5+.5*fbm(u*13,v*13,4,k+3),a=1-Math.exp(-t*(9+7*fluff)),foot=smooth(0,.16,v+.05*fbm(u*5,k,3,6)),side=smooth(1,.80,Math.abs(u)+.06*fbm(v*6,k+2,3,5))
   data[o]=clamp(.30*through+.70*face*(.45+.55*through)+.05*(fluff-.5))*255;data[o+1]=clamp(.5+.5*ny/l)*255;data[o+2]=clamp(t*1.5)*255;data[o+3]=clamp(a*foot*side*smooth(1,.90,v))*255}}
 return dataTexture(data,W*2,H*2)
}
/** A sea of cloud: every puff is [right, height, toward the eye, width, tallness, strength] in world units around the camera's target. Far rows are drawn first; terraces cut them by depth. */
type Puff=readonly [number,number,number,number,number,number]
function sea(w:World,L:Look,puffs:readonly Puff[],o:{half:number;keep:string;drift?:number;haze?:readonly [number,number]}){
 const t={value:0};w.clocks.push(t);const T=new THREE.Vector3(...L.camera.target),f=T.clone().sub(new THREE.Vector3(...L.camera.pos)),r=f.clone().cross(new THREE.Vector3(0,1,0)).normalize(),flat=new THREE.Vector3(-r.z,0,r.x).multiplyScalar(-1);if(flat.dot(f)>0)flat.multiplyScalar(-1)
 const list=[...puffs].sort((a,b)=>a[2]-b[2]),P:number[]=[],Q:number[]=[];list.forEach(([x,y,d,s,h,a],i)=>{P.push(x,y,d,s);Q.push(i%4,hash(i,3,5)<.5?-h:h,a,hash(i,7,5))})
 const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.getAttribute('position'));g.setAttribute('aP',new THREE.InstancedBufferAttribute(new Float32Array(P),4));g.setAttribute('aQ',new THREE.InstancedBufferAttribute(new Float32Array(Q),4));g.instanceCount=list.length
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t,map:{value:vapour(w)},r:{value:r},d:{value:flat},o:{value:T},k:{value:new THREE.Vector2(o.half,o.drift??.03)},z:{value:new THREE.Vector2(...(o.haze??[-30,-4]))}},
  vertexShader:'attribute vec4 aP,aQ;uniform float t;uniform vec3 r,d,o;uniform vec2 k,z;varying vec2 v;varying vec3 inkQ;varying float A,F;void main(){vec2 u=position.xy+.5;if(aQ.y<0.)u.x=1.-u.x;v=(u*vec2(.994,.988)+vec2(.003,.006)+vec2(mod(aQ.x,2.),floor(aQ.x*.5)))*.5;float x=mod(aP.x+t*k.y*(.6+.8*aQ.w)+k.x,2.*k.x)-k.x,s=1.+.035*sin(t*.13+aQ.w*40.);vec3 c=vec3(o.x,0.,o.z)+r*x+d*aP.z;c.y=aP.y+.03*sin(t*.17+aQ.w*30.);A=aQ.z*smoothstep(1.,.72,abs(x)/k.x);F=smoothstep(z.y,z.x,aP.z);vec4 e=viewMatrix*vec4(c,1.);e.xy+=vec2(position.x*aP.w*s,(position.y+.5)*aP.w*.5*abs(aQ.y)*(2.-s));gl_Position=projectionMatrix*e;inkQ=gl_Position.xyw;}',
  fragmentShader:`varying vec2 v;varying vec3 inkQ;varying float A,F;uniform sampler2D map;${NOISE}void main(){vec4 m=texture2D(map,v);if(m.a<.004)discard;vec2 q=inkQ.xy/inkQ.z*.5+.5;float l=smoothstep(.10,.80,m.r);vec3 c=mix(${gl(0x8ea6c8,.92)},${gl(0xc9d6e8,.98)},m.g);c=mix(c,${gl(0xfff3e4,1.08)},l);c+=${gl(0xffd9b0,.22)}*(1.-m.a)*smoothstep(.35,.8,m.r);c=mix(c,${gl(0xdbe4f0)},F*.75);gl_FragColor=vec4(c,m.a*A*clamp(${o.keep},0.,1.));}`}))
 m.frustumCulled=false;m.renderOrder=2;w.scene.add(m);return m
}
/** Morning air behind everything: colour and ink both thin out from its heart. */
function air(w:World,L:Look,k:number,body:string){const T=new THREE.Vector3(...L.camera.target),f=T.clone().sub(new THREE.Vector3(...L.camera.pos)).normalize(),m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:k}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,.9999,1.);}',fragmentShader:`varying vec2 q;uniform float k;${NOISE}float haze(vec2 v){return pow(clamp(1.-length(v)-(inkN(v*1.9+3.)-.5)*.30-(inkN(v*4.7)-.5)*.10,0.,1.),1.3);}void main(){vec3 c=vec3(1.);float a=0.;${body}gl_FragColor=vec4(c,clamp(a*k,0.,1.));}`}));void f;m.frustumCulled=false;m.renderOrder=-9;w.scene.add(m);return m}
function palette(w:World){return{
 stone:w.mat(0xe9e7e3,{roughness:.62,clearcoat:.18,clearcoatRoughness:.5}),wall:w.mat(0xdedfe2,{roughness:.8}),glow:w.mat(EMBER,{glow:1.7}),bead:w.mat(0xff6d1f,{glow:2.3}),
 ink:w.mat(0x353c48,{roughness:.38,metalness:.35,clearcoat:.4,clearcoatRoughness:.2}),slate:w.mat(0x77839a,{roughness:.42,metalness:.25,clearcoat:.3}),silver:w.mat(0xc6ced8,{roughness:.28,metalness:.75}),white:w.mat(0xf3f3f1,{roughness:.32,clearcoat:.6,clearcoatRoughness:.15}),
 ember:w.mat(EMBER,{roughness:.34,clearcoat:.7,clearcoatRoughness:.15})}}
type P=ReturnType<typeof palette>
const slab=(s:number,r:number,k=1)=>{const a=s/2*k,q=new THREE.Shape();r=Math.min(r*k,a*.98);q.moveTo(-a+r,-a);q.lineTo(a-r,-a);q.absarc(a-r,-a+r,r,-Math.PI/2,0,false);q.lineTo(a,a-r);q.absarc(a-r,a-r,r,0,Math.PI/2,false);q.lineTo(-a+r,a);q.absarc(-a+r,a-r,r,Math.PI/2,Math.PI,false);q.lineTo(-a,-a+r);q.absarc(-a+r,-a+r,r,Math.PI,Math.PI*1.5,false);return q}
/** One terrace: a bevelled cap over a recessed line of light, on a shaft that sinks into the cloud. */
function terrace(w:World,p:P,g:THREE.Object3D,x:number,y:number,z:number,s:number,r:number,depth:number,cap=.10,turn=0){
 const lie=(shape:THREE.Shape,h:number,m:THREE.Material,top:number,b:number)=>{const o=w.extrude(shape,h-2*b,m,[x,top-h+b,z],g,b),raw=o.geometry;o.geometry=toCreasedNormals(raw,.5);raw.dispose();return o.rotateY(turn).rotateX(-Math.PI/2)}
 lie(slab(s-.03,r),cap,p.stone,y,.015);lie(slab(s,r,.945),.022,p.glow,y-cap+.001,0).castShadow=false;lie(slab(s,r,.955),depth,p.wall,y-cap-.021,.006)
}
/** A flight of `n` steps from `a` down to `b` (both on the edge of a terrace), cast in one piece with a sloping soffit. */
function flight(w:World,p:P,g:THREE.Object3D,a:V3,b:V3,wide:number,n:number){
 const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),h=(a[1]-b[1])/n,t=len/n,q=new THREE.Shape();q.moveTo(-.02,0);for(let i=0;i<n;i++){q.lineTo(t*i+(i?0:0),-h*i);q.lineTo(t*i,-h*(i+1));q.lineTo(t*(i+1),-h*(i+1))}q.lineTo(len+.02,-h*n-.02);q.lineTo(len+.02,-h*n-.10);q.lineTo(len-.05,-h*n-.10);q.lineTo(-.02,-.17)
 const m=w.extrude(q,wide-.012,p.stone,[a[0],a[1],a[2]],g,.006);m.geometry.translate(0,0,-(wide-.012)/2);m.rotation.y=Math.atan2(-dz,dx);return m
}
/** Beads of light on their way: a polyline, evenly strung, fading in at the foot and out at the top. */
function beads(w:World,mat:THREE.Material,path:readonly V3[],n:number,r:number,speed:number){
 const v=path.map(q=>new THREE.Vector3(...q)),at=[0];for(let i=1;i<v.length;i++)at.push(at[i-1]!+v[i]!.distanceTo(v[i-1]!));const all=at[at.length-1]!,m=w.scatter(n,new THREE.SphereGeometry(r,w.seg(12),w.seg(8)),mat,()=>{}),o=new THREE.Object3D(),a=new THREE.Vector3();m.castShadow=m.receiveShadow=false
 return(t:number)=>{for(let i=0;i<n;i++){const f=(((i+t*speed*n/all)/n)%1+1)%1,s=f*all;let k=1;while(k<at.length-1&&at[k]!<s)k++;a.lerpVectors(v[k-1]!,v[k]!,clamp((s-at[k-1]!)/(at[k]!-at[k-1]!)));o.position.copy(a);o.scale.setScalar(Math.max(.001,smooth(0,.05,f)*smooth(1,.95,f)*(i%5?.78:1.25)));o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.instanceMatrix.needsUpdate=true}
}
/** Storage: three platters with a hairline of shadow between them and one ember each. */
function storage(w:World,p:P,g:THREE.Object3D,x:number,y:number,z:number,r:number,turn:number){const o=w.group(g,x,y,z),h=r*.46;o.rotation.y=turn;w.cyl(r*.9,r*.9,.02,p.ink,[0,.01,0],o);for(let i=0;i<3;i++){const y0=.02+i*(h+r*.085);w.lathe([[.001,y0],[r-.022,y0],[r-.006,y0+.006],[r,y0+.022],[r,y0+h-.022],[r-.006,y0+h-.006],[r-.022,y0+h],[.001,y0+h]],p.white,[0,0,0],o,false);w.cyl(r*.93,r*.93,r*.09,p.slate,[0,y0+h+r*.042,0],o);w.add(new THREE.CylinderGeometry(r+.0015,r+.0015,h*.20,w.seg(20),1,true,-.62,.42),p.slate,[0,y0+h*.5,0],o).castShadow=false;w.add(new THREE.CylinderGeometry(r+.002,r+.002,h*.20,w.seg(6),1,true,.02,.11),p.glow,[0,y0+h*.5,0],o).castShadow=false}w.cyl(r*.72,r*.76,.012,p.silver,[0,.02+3*h+2*r*.085+.004,0],o);return o}
/** Compute: a small stack of nodes with drive bays and a lit edge. */
function compute(w:World,p:P,g:THREE.Object3D,x:number,y:number,z:number,s:number,turn:number,n=3){const o=w.group(g,x,y,z),part=(a:number,b:number,c:number,m:THREE.Material,at:V3,r=.006)=>w.add(new RoundedBoxGeometry(a,b,c,1,r),m,at,o);o.rotation.y=turn;o.scale.setScalar(s);w.box(.86,.04,.70,p.ink,[0,.02,0],o,.015);for(let i=0;i<n;i++){const y0=.19+i*.29;w.box(.92,.255,.76,p.white,[0,y0,0],o,.045);part(.80,.165,.03,p.ink,[0,y0,.372],.013);for(let k=0;k<5;k++)part(.072,.105,.02,p.slate,[-.32+k*.092,y0,.386],.008);part(.13,.026,.014,p.glow,[.29,y0+.028,.388]);part(.13,.014,.012,p.silver,[.29,y0-.030,.388],.004);for(let k=0;k<6;k++)part(.012,.11,.022,p.slate,[.457,y0,(k-2.5)*.062],.004)}return o}
/** Protection: a pillowed shield with an open keyhole, on a slim foot. */
function shield(w:World,p:P,g:THREE.Object3D,x:number,y:number,z:number,s:number,turn:number){
 const o=w.group(g,x,y,z);o.rotation.y=turn;o.scale.setScalar(s);const form=(k:number)=>{const q=new THREE.Shape();q.moveTo(0,.50*k);q.bezierCurveTo(.13*k,.42*k,.27*k,.38*k,.40*k,.375*k);q.bezierCurveTo(.41*k,.02*k,.32*k,-.32*k,0,-.52*k);q.bezierCurveTo(-.32*k,-.32*k,-.41*k,.02*k,-.40*k,.375*k);q.bezierCurveTo(-.27*k,.38*k,-.13*k,.42*k,0,.50*k);return q}
 w.extrude(form(1),.09,p.white,[0,.66,-.055],o,.035);w.extrude(form(.80),.02,p.ink,[0,.665,.052],o,.022)
 w.add(new THREE.CylinderGeometry(.082,.082,.03,w.seg(28)),p.glow,[0,.72,.092],o,[Math.PI/2,0,0]);const slot=new THREE.Shape();slot.moveTo(-.034,0);slot.lineTo(.034,0);slot.lineTo(.058,-.20);slot.lineTo(-.058,-.20);w.extrude(slot,.014,p.glow,[0,.70,.088],o,.006)
 w.cyl(.20,.22,.045,p.ink,[0,.022,0],o);w.cyl(.035,.045,.14,p.silver,[0,.10,0],o);return o
}
/** Network: six services held around one, turning slowly on a pin. */
function network(w:World,p:P,g:THREE.Object3D,x:number,y:number,z:number,s:number){
 const o=w.group(g,x,y,z);o.scale.setScalar(s);w.cyl(.20,.22,.045,p.ink,[0,.022,0],o);w.cyl(.018,.024,.42,p.silver,[0,.22,0],o);const spin=w.group(o,0,.66,0);spin.userData.joint=true
 const dot:V3[]=[[.40,.14,.05],[.10,.36,-.16],[-.34,.18,-.12],[-.30,-.16,.22],[.06,-.10,.40],[.24,-.20,-.28]],rod=(a:V3,b:V3,r:number)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),m=w.add(new THREE.CylinderGeometry(r,r,A.distanceTo(B),w.seg(8)),p.silver,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],spin);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize())}
 w.ball(.135,p.ember,[0,0,0],spin,28);dot.forEach((d,i)=>{w.ball(i%3?.070:.088,i%2?p.white:p.ink,d,spin,22);rod([0,0,0],d,.013);if(i!==2)rod(d,dot[(i+1)%6]!,.008)});weld(spin);return spin
}
/** A visitor, about one unit tall, facing +z: coat, scarf of morning light, hands in the pockets. */
function visitor(w:World,p:P,g:THREE.Object3D,x:number,y:number,z:number,s:number,turn:number){
 const o=w.group(g,x,y,z);o.scale.setScalar(s);o.rotation.y=turn;const coat=w.mat(0x3f4a5c,{roughness:.8}),leg=w.mat(0x2a303b,{roughness:.8}),skin=w.mat(0xd3a07c,{roughness:.6}),hair=w.mat(0x2a211d,{roughness:.6}),flat=(m:THREE.Mesh,k:number)=>{m.scale.z=k;return m}
 for(const d of [-1,1]){w.lathe([[.030,.03],[.036,.10],[.040,.28],[.052,.46]],leg,[d*.052,0,0],o);w.box(.058,.035,.135,p.white,[d*.056,.018,.022],o,.015)}
 flat(w.lathe([[.128,.36],[.122,.42],[.106,.56],[.112,.68],[.122,.76],[.108,.815],[.050,.850],[.001,.855]],coat,[0,0,0],o),.66)
 for(const d of [-1,1])w.tube([[d*.105,.785,0],[d*.142,.67,-.012],[d*.138,.55,.010],[d*.098,.50,.055]],.030,coat,o)
 w.torus(.052,.021,p.ember,[0,.852,.004],o).rotation.x=Math.PI/2;w.cyl(.030,.034,.06,skin,[0,.875,0],o,14);const head=w.ball(.064,skin,[0,.945,.004],o,20);head.scale.set(.92,1.12,1);const top=w.ball(.069,hair,[0,.957,-.010],o,20);top.scale.set(.95,1.06,.98);return weld(o)
}
/** Walls lose themselves in the mist between two heights; fine casting joints keep their scale readable. */
const sink=(from:number,to:number)=>`float m=smoothstep(${from.toFixed(2)},${to.toFixed(2)},p.y),y=p.y*1.6,l=abs(fract(y)-.5)/max(fwidth(y),1e-4);c.rgb*=1.-.09*smoothstep(1.4,.5,l)*(1.-m);c.rgb=mix(c.rgb,${gl(MIST,.92)},m*.9);c.a*=mix(1.,smoothstep(.0,.15,q.y),m);`
const S=1.05,RUN=1.75,RISE=.72,OFF=.27
/** Hero: five terraces and one path of light, from the cloud to the morning. */
function stairs(w:World,L:Look,k:number){
 const p=palette(w),G=w.group(),A=S/2
 air(w,L,k,`c=mix(${gl(0xffe7d2)},${gl(0x9fbde2)},smoothstep(.22,.80,q.y));a=1.05*haze((q-vec2(.62,.58))/vec2(.46,.50));`);air(w,L,1,`c=${gl(MIST,.90)};a=1.8*haze((q-vec2(.60,.20))/vec2(.56,.36))*smoothstep(.0,.13,q.y)*mix(smoothstep(.02,.20,q.x),smoothstep(.17,.36,q.x),smoothstep(.14,.30,q.y));`)
 const at:V3[]=[[0,0,0]];for(let i=1;i<5;i++){const [x,y,z]=at[i-1]!;at.push(i&1?[x-RUN,y+RISE,z+2*OFF]:[x+2*OFF,y+RISE,z-RUN])}
 at.forEach(([x,y,z],i)=>terrace(w,p,G,x,y,z,S,.27,y+3.4+i*.1))
 const path:V3[]=[];const lift=.045;{const [x,,z]=at[0]!;flight(w,p,G,[x-OFF,0,z+A],[x-OFF,-RISE*2,z+A+(RUN-S)*2],.34,24);path.push([x-OFF,-RISE*1.55+lift+.03,z+A+(RUN-S)*1.55],[x-OFF,lift+.02,z+A],[x-OFF,lift,z+OFF])}
 for(let i=1;i<5;i++){const [x,y,z]=at[i-1]!,[a,b,c]=at[i]!;if(i&1){flight(w,p,G,[a+A,b,z+OFF],[x-A,y,z+OFF],.34,12);path.push([x-A,y+lift+.02,z+OFF],[a+A,b+lift+.02,c-OFF],[a+OFF,b+lift,c-OFF])}else{flight(w,p,G,[x+OFF,b,c+A],[x+OFF,y,z-A],.34,12);path.push([x+OFF,y+lift+.02,z-A],[a-OFF,b+lift+.02,c+A],[a-OFF,b+lift,c+OFF])}}
 const top=at[4]!;path.push([top[0]-.02,top[1]+lift,top[2]+.02])
 storage(w,p,G,at[0]![0]+.13,at[0]![1],at[0]![2]-.13,.235,YAW);compute(w,p,G,at[1]![0]-.13,at[1]![1],at[1]![2]+.13,.58,YAW*.55);shield(w,p,G,at[2]![0]+.13,at[2]![1],at[2]![2]-.13,.62,YAW)
 const spin=network(w,p,G,at[3]![0]-.13,at[3]![1],at[3]![2]+.13,.66);visitor(w,p,G,top[0]+.16,top[1],top[2]-.14,.46,YAW+.95);weld(G)
 finish(G,sink(-.10,-1.05));
 const run=beads(w,p.bead,path,34,.030,.16)
 const puff:Puff[]=[];for(let n=0;n<11;n++){const d=3.1-n*.86,c=n>6?6:7;for(let i=0;i<c;i++)puff.push([(i+.5+.7*(hash(i,n,2)-.5))/c*6.2-3.1,-1.12+.16*hash(i,n,4)+.03*n,d+.5*(hash(i,n,6)-.5),1.9+.8*hash(i,n,8),.72+.22*hash(i,n,9),.96-.045*n])}
 for(let i=0;i<7;i++)puff.push([-2.7+i*.9+.2*hash(i,2,3),-1.02+.12*hash(i,3,3),3.45+.2*hash(i,4,3),2.1+.7*hash(i,5,3),.72,1]);puff.push([-1.5,1.05,-.1,1.15,.60,.60],[1.2,2.15,-2.2,1.1,.58,.50])
 sea(w,L,puff,{half:3.1,haze:[-6.5,.5],keep:'mix(smoothstep(.02,.20,q.x),smoothstep(.15,.33,q.x),smoothstep(.14,.30,q.y))*smoothstep(1.,.90,q.x)*smoothstep(.0,.11,q.y+.05*(inkN(q*vec2(9.,4.))-.5))'})
 w.motes(18,{box:[3.5,4.5,2],center:[-.6,2,1],size:.020,color:0xffe0b8,power:1.2,flow:[.02,.03,0],opacity:.5})
 return(t:number)=>{run(t);spin.rotation.y=t*.16}
}
/** A slim arched deck between two platforms, with posts and a hand line; returns the way across. */
function bridge(w:World,p:P,g:THREE.Object3D,a:V3,b:V3,wide=.17):V3[]{
 const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz),n=14,up=(f:number)=>(b[1]-a[1])*f+len*.045*Math.sin(f*Math.PI),q=new THREE.Shape();q.moveTo(0,0);for(let i=1;i<=n;i++)q.lineTo(len*i/n,up(i/n));for(let i=n;i>=0;i--)q.lineTo(len*i/n,up(i/n)-.030-.030*Math.abs(i/n*2-1)**2);q.lineTo(0,0)
 const m=w.extrude(q,wide-.01,p.stone,[a[0],a[1],a[2]],g,.005);m.geometry.translate(0,0,-(wide-.01)/2);m.rotation.y=Math.atan2(-dz,dx);const sx=-dz/len*wide*.46,sz=dx/len*wide*.46
 for(const s of [-1,1]){const line:V3[]=[];for(let i=0;i<=7;i++){const f=i/7,x=a[0]+dx*f+sx*s,y=a[1]+up(f),z=a[2]+dz*f+sz*s;line.push([x,y+.115,z]);w.add(new THREE.BoxGeometry(.010,.12,.010),p.silver,[x,y+.055,z],g)}w.tube(line,.0075,p.silver,g)}
 return Array.from({length:9},(_,i)=>[a[0]+dx*i/8,a[1]+up(i/8)+.05,a[2]+dz*i/8] as V3)
}
/** Insight: four rounded bars, the last one lit. */
function chart(w:World,p:P,g:THREE.Object3D,x:number,y:number,z:number,s:number,turn:number){const o=w.group(g,x,y,z);o.scale.setScalar(s);o.rotation.y=turn;w.box(1.02,.05,.36,p.ink,[0,.025,0],o,.02);[.30,.46,.40,.72].forEach((h,i)=>w.box(.17,h,.20,i===3?p.ember:i===1?p.slate:p.white,[-.36+i*.24,.05+h/2,0],o,.035));return o}
/** Wide: an archipelago of platforms above the cloud, strung together by bridges and one unhurried current of light. */
function isles(w:World,L:Look,k:number){
 const p=palette(w),G=w.group(),far=w.group()
 air(w,L,k,`c=mix(${gl(0xffe9d6)},${gl(0xa6c2e4)},smoothstep(.30,.85,q.y));a=.95*haze((q-vec2(.5,.50))/vec2(.56,.42));`);air(w,L,1,`c=${gl(MIST,.90)};a=1.9*haze((q-vec2(.5,.22))/vec2(.56,.38))*smoothstep(.0,.14,q.y);`)
 // [x, height, z, size, corner, turn]
 const at=[[-5.12,.20,.40,1.22,.40,.5],[-3.44,.46,-.55,.98,.48,0],[-1.74,.28,.50,1.60,.46,.35],[.50,.80,-.35,1.90,.94,0],[2.62,.40,.60,1.20,.38,.62],[4.02,.62,-.50,1.0,.49,0],[5.40,.24,.35,1.16,.40,.3]] as const
 for(const [x,y,z,s,r,turn] of at)terrace(w,p,G,x,y,z,s,r,y+2.6,.11,turn)
 const gate=(i:number,to:number):V3=>{const [x,y,z,s]=at[i]!,[X,,Z]=at[to]!,fz=z+s*.26,d=Math.atan2(Z+at[to]![3]*.26-fz,X-x);return[x+Math.cos(d)*s*.40,y-.002,clamp(fz+Math.sin(d)*s*.40,z-s*.42,z+s*.42)]},path:V3[]=[]
 for(let i=0;i<at.length;i++){const [x,y,z,s]=at[i]!;path.push([x,y+.05,z+s*.27]);if(i<at.length-1)path.push(...bridge(w,p,G,gate(i,i+1),gate(i+1,i)))}
 storage(w,p,G,-5.38,.20,.22,.26,.2);storage(w,p,G,-4.84,.20,.16,.19,.2).scale.y=.8;compute(w,p,G,-3.44,.46,-.72,.50,.30,2)
 for(const [x,z,n] of [[-2.20,.26,4],[-1.70,.18,3],[-1.22,.14,2]] as const)compute(w,p,G,x,.28,z,.44,.22,n)
 const spin=network(w,p,G,.44,.80,-.62,1.02);shield(w,p,G,2.62,.40,.42,.76,.12);storage(w,p,G,3.92,.62,-.68,.22,.2);chart(w,p,G,5.48,.24,.12,.64,.15)
 visitor(w,p,G,1.06,.80,-.16,.42,-2.3);visitor(w,p,G,4.30,.62,-.52,.40,.9);weld(G);finish(G,sink(-.15,-.95))
 for(const [x,y,z,s] of [[-4.7,-.42,-6.2,1.0],[-1.5,-.22,-7.0,1.15],[3.55,-.30,-6.4,1.05]] as const)terrace(w,p,far,x,y,z,s,s*.42,2.4,.10,.4)
 storage(w,p,far,-1.5,-.22,-7.05,.24,.2);compute(w,p,far,3.55,-.30,-6.5,.5,.2,3);storage(w,p,far,-4.7,-.42,-6.25,.20,.2);weld(far);finish(far,sink(-.40,-.75)+`c.rgb=mix(c.rgb,${gl(0xc9d7ea)},.46);`)
 const run=beads(w,p.bead,path,64,.034,.20),puff:Puff[]=[];for(let n=0;n<13;n++){const d=3.2-n*1.0,c=n>8?8:10;for(let i=0;i<c;i++)puff.push([(i+.5+.7*(hash(i,n,2)-.5))/c*16-8,-1.10+.18*hash(i,n,4)+.02*n,d+.6*(hash(i,n,6)-.5),2.3+1.0*hash(i,n,8),.70+.24*hash(i,n,9),.98-.036*n])}
 for(let i=0;i<11;i++)puff.push([-7.6+i*1.5+.4*hash(i,2,3),-.90+.14*hash(i,3,3),3.55+.25*hash(i,4,3),2.5+.8*hash(i,5,3),.66,1])
 sea(w,L,puff,{half:8,haze:[-9,.5],drift:.045,keep:'smoothstep(.0,.10,q.x+.04*(inkN(q*vec2(5.,9.))-.5))*smoothstep(1.,.90,q.x+.04*(inkN(q*vec2(5.,9.)+4.)-.5))*smoothstep(.0,.16,q.y+.06*(inkN(q*vec2(14.,4.))-.5))'})
 w.motes(26,{box:[13,2.4,3],center:[0,1.2,1],size:.022,color:0xffe0b8,power:1.1,flow:[.05,.015,0],opacity:.45})
 return(t:number)=>{run(t);spin.rotation.y=t*.14}
}
const LOOK:Look={...look,camera:{...look.camera,pos:eye([-1.78,1.0,-.64],.385,18)}},HOME:V3=[0,.42,0]
const WIDE:Look={...look,sun:{dir:[1.05,1.15,.62],color:0xffe8cd,power:4.7,area:7.6},camera:{pos:eye(HOME,.25,17,-.10),target:HOME,fov:10.9,drift:.45},print:{...look.print,patch:[.5,.46,.80,.9]}}
export default {
 kind:'theme',id:'cloud-platform',title:'Cloud platform',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,LOOK,w=>stairs(w,LOOK,pale(ctx))):createWorld(ctx,WIDE,w=>isles(w,WIDE,pale(ctx)))
} satisfies ThemeAsset
