import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ArtworkContext, ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { mix, smooth, TAU } from '../../kit/noise.ts'

/** Gold is the machine. The one accent is the cold light of the chip and of the signals on their way to it. */
const ICE=0xa9dcff
const look:Look={
 sky:{top:0x2a4270,horizon:0x4b6796,ground:0x0c1426,power:.9},
 sun:{dir:[-1.0,1.05,1.15],color:0xfff0da,power:2.5,area:3.7},ambient:.55,
 camera:{pos:[0,2.05,9.6],target:[0,2.86,0],fov:33.4,drift:.26},
 exposure:1.0,bloom:.6,tilt:0,saturation:1.05,contrast:1.05,shadowTint:0x6c7a96,lightTint:0x8a8478,
 print:{keep:[90,99],air:0,patch:[.60,.5,.76,.92]}
}
const INK=/* glsl */`float inkH(vec2 v){vec3 k=fract(vec3(v.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}float inkN(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(inkH(i),inkH(i+vec2(1,0)),f.x),mix(inkH(i+vec2(0,1)),inkH(i+vec2(1,1)),f.x),f.y);}
float inkF(vec2 v){return .52*inkN(v)+.27*inkN(v*2.1+4.)+.14*inkN(v*4.3+9.)+.07*inkN(v*9.1+2.);}
float calm(vec2 v){return 1.-smoothstep(.34,1.,length(v)+(inkF(v*1.7+3.)-.5)*.30);}
`
const f=(x:number)=>x.toFixed(4)
/** sRGB hex as a linear GLSL literal. */
const gl=(hex:number,k=1)=>{const c=new THREE.Color(hex).multiplyScalar(k);return`vec3(${f(c.r)},${f(c.g)},${f(c.b)})`}
/** 0 on dark stock … 1 on pale stock: night air soaks into a dark card, on white paper it has to stay a wash of blue. */
const paleness=(ctx:{backdrop?:string})=>{const n=parseInt((ctx.backdrop??'#f4e5d0').slice(1),16);return smooth(.12,.62,((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)/255)}
const tone=(dark:number,pale:number,k:number)=>new THREE.Color(dark).lerp(new THREE.Color(pale),k)
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
type Shade={parent?:THREE.Object3D;rot?:V3;/** solid = writes depth, light = adds, stamp = only sets how far the ink reaches, wall = both at once, for what lies behind everything */kind?:'solid'|'light'|'stamp'|'wall';order?:number;uniforms?:Record<string,{value:unknown}>}
/** Painted-light surface. `body` sets vec4 o from uv q, world position W, place in the print S (0..1) and time t; linear HDR. */
function shade(w:World,geo:THREE.BufferGeometry,body:string,pos:V3,o:Shade={}){
 const clock={value:0};w.clocks.push(clock);const blend=o.kind==='light'?{blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}:o.kind==='stamp'?{blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.ZeroFactor}:o.kind==='wall'?{blending:THREE.NoBlending}:{}
 const m=new THREE.ShaderMaterial({transparent:o.kind!=='solid',depthWrite:o.kind==='solid',side:THREE.DoubleSide,...blend,uniforms:{t:clock,...o.uniforms},vertexShader:'varying vec2 q;varying vec3 W,C;void main(){q=uv;vec4 p=modelMatrix*vec4(position,1.);W=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;C=gl_Position.xyw;}',
  fragmentShader:`varying vec2 q;varying vec3 W,C;uniform float t;${Object.entries(o.uniforms??{}).map(([k,v])=>`uniform ${typeof v.value==='number'?'float':v.value instanceof THREE.Vector2?'vec2':'vec3'} ${k};`).join('')}${INK}void main(){vec4 o=vec4(0.);vec2 S=C.xy/C.z*.5+.5;${body}gl_FragColor=o;}`})
 const mesh=w.add(geo,m,pos,o.parent,o.rot);mesh.castShadow=mesh.receiveShadow=false;mesh.renderOrder=o.order??0;return mesh
}
/** The three attributes and the index every mergeable part has in common. */
function plain(g:THREE.BufferGeometry){const out=new THREE.BufferGeometry(),n=g.getAttribute('position').count;for(const k of ['position','normal','uv'])out.setAttribute(k,(g.getAttribute(k)??new THREE.Float32BufferAttribute(new Float32Array(n*2),2)).clone() as THREE.BufferAttribute);out.setIndex(g.index?Array.from(g.index.array):Array.from({length:n},(_,i)=>i));return out}
/** Collapse a hand-built prop into one draw per material. */
function bake<T extends THREE.Object3D>(root:T):T{
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map<THREE.Material,THREE.Mesh[]>()
 root.traverse(o=>{if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!(o.material instanceof THREE.ShaderMaterial)&&!o.userData.live){const m=o.material as THREE.Material;sets.set(m,[...(sets.get(m)??[]),o])}})
 for(const [mat,list] of sets){if(list.length<2)continue
  const parts=list.map(o=>plain(o.geometry).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld))),merged=mergeGeometries(parts);for(const p of parts)p.dispose()
  const mesh=new THREE.Mesh(merged,mat);mesh.castShadow=list.some(o=>o.castShadow);mesh.receiveShadow=true;for(const o of list){o.removeFromParent();o.geometry.dispose()}root.add(mesh)}
 return root
}

// ───────────────────────────── the refrigerator ─────────────────────────────
type Stage={y:number;r:number;h:number}
/** Six plates, each colder than the one above: 300 K down to 10 mK. Heights in units above the floor. */
const STAGES:readonly Stage[]=[{y:5.30,r:1.22,h:.10},{y:4.54,r:1.13,h:.060},{y:3.80,r:1.05,h:.075},{y:3.08,r:.93,h:.060},{y:2.46,r:.82,h:.060},{y:1.86,r:.74,h:.085}]
/** Where the machine stands, and its size: the metal needs to know its own axis and plates. */
type Seat={x:number;y:number;z:number;s:number}
/** Metal lit like jewellery: three strip lights and a cold room are reflected analytically, darkness gathers under every plate, turned faces throw the
 * fan-shaped highlight of a lathe, and `signal` lets pulses of light run down a line (0 = first gap). */
function metal(w:World,seat:Seat,color:number,rough:number,o:{turned?:boolean;signal?:number;power?:number}={}){
 const m=new THREE.MeshPhysicalMaterial({color,roughness:rough,metalness:1,envMapIntensity:.55}),clock={value:0};w.clocks.push(clock)
 m.onBeforeCompile=x=>{x.uniforms.t=clock
  x.vertexShader='varying vec3 vW;varying vec2 vLine;\n'+x.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>\nvec4 mw=vec4(transformed,1.);vLine=vec2(uv.x,0.);\n#ifdef USE_INSTANCING\nmw=instanceMatrix*mw;vLine.y=fract(sin(float(gl_InstanceID)*12.9898+4.1)*4375.85);\n#endif\nvW=(modelMatrix*mw).xyz;`)
  x.fragmentShader='uniform float t;varying vec3 vW;varying vec2 vLine;\n'+`
  float strip(float a,float c,float w,float s){return smoothstep(w+s,max(0.,w-s),abs(a-c));}
  vec3 studio(vec3 r,float s){float a=atan(r.x,r.z),e=smoothstep(-.80,-.35,r.y)*smoothstep(1.,.80,r.y);vec3 c=mix(${gl(0x1a1c26)},${gl(0x7c8494)},smoothstep(-.7,.95,r.y))*.85;
   c+=e*(vec3(3.1,2.85,2.5)*strip(a,-1.02,.24,s)+vec3(1.25,1.2,1.1)*strip(a,.36,.055,s*.8)+vec3(.50,.45,.40)*strip(a,-.20,.30,.55)+vec3(1.15,1.55,2.2)*strip(a,1.55,.15,s)+vec3(.8,1.0,1.4)*strip(a,-2.55,.2,s));return c;}\n`+x.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec3 P=(vW-vec3(${f(seat.x)},${f(seat.y)},${f(seat.z)}))/${f(seat.s)},n=inverseTransformDirection(normal,viewMatrix),E=normalize(cameraPosition-vW),R=reflect(-E,n);float rad=length(P.xz),shut=1.;
   ${STAGES.map(s=>`{float u=${f(s.y-s.h/2)}-P.y,o=P.y-${f(s.y+s.h/2)},k=smoothstep(${f(s.r*1.05)},${f(s.r*.55)},rad);if(u>-.01)shut*=1.-.62*k*exp(-max(u,0.)*5.5);if(o>-.01)shut*=1.-.42*k*exp(-max(o,0.)*9.);}`).join('')}
   shut*=mix(.55,1.,smoothstep(.05,.75,rad+max(0.,P.z)*.5));
   vec3 c=studio(R,${f(.05+rough*.55)});
   ${o.turned?`if(abs(n.y)>.75){vec2 p=P.xz/max(rad,1e-3);vec3 T=vec3(-p.y,0.,p.x);float sway=.20*sin(t*.23);vec3 L1=normalize(vec3(-.75+sway,sign(n.y)*.55,.75)),L2=normalize(vec3(.95+sway,sign(n.y)*.5,-.25));float a=dot(T,normalize(L1+E)),b=dot(T,normalize(L2+E));float fan=pow(max(0.,1.-a*a),46.),fan2=pow(max(0.,1.-b*b),60.);float px=fwidth(rad)*170.;float cut=1.+.10*sin(rad*170.)*smoothstep(2.4,.6,px);c=vec3(.25,.25,.28)+(vec3(2.3,2.05,1.75)*fan+vec3(.75,1.0,1.45)*fan2)*cut;}`:''}
   totalEmissiveRadiance+=diffuseColor.rgb*c*shut*${f(o.power??.62)};diffuseColor.rgb*=.35+.65*shut;
   ${o.signal===undefined?'':`float s=(${f(o.signal)}+vLine.x)/6.,k=fract(s*.9-t*.10-vLine.y)-.5;float on=step(.45,fract(vLine.y*7.3));totalEmissiveRadiance+=${gl(ICE,3.4)}*on*exp(-k*k*9000.);`}}`)}
 m.customProgramCacheKey=()=>'cold:'+JSON.stringify([seat,color,rough,o]);m.defines={...m.defines,USE_UV:''};return m
}
type Metals={gold:THREE.Material;plate:THREE.Material;pale:THREE.Material;steel:THREE.Material;lid:THREE.Material}
const metals=(w:World,seat:Seat):Metals=>({gold:metal(w,seat,0xf8b569,.20),plate:metal(w,seat,0xf7b065,.26,{turned:true}),pale:metal(w,seat,0xfbdcb0,.24),steel:metal(w,seat,0xc9d0da,.22),lid:metal(w,seat,0xcdd3dc,.30,{turned:true})})
/** A plate with its ports: a centre opening, a ring of line-of-sight holes and a crown of small ones. */
function plateGeometry(w:World,s:Stage,n:number){
 const shape=new THREE.Shape();shape.absarc(0,0,s.r-.012,0,TAU,false);const hole=(x:number,y:number,r:number)=>{const p=new THREE.Path();p.absarc(x,y,r,0,TAU,true);shape.holes.push(p)};for(let i=0;i<n;i++){const a=(i+.5)/n*TAU;hole(Math.cos(a)*s.r*.50,Math.sin(a)*s.r*.50,s.r*.105)}
 const g=new THREE.ExtrudeGeometry(shape,{depth:s.h-.024,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:w.mobile?1:2,curveSegments:w.seg(44)});g.translate(0,0,-(s.h-.024)/2);g.rotateX(-Math.PI/2);const P=g.getAttribute('position'),N=g.getAttribute('normal');for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),d=Math.hypot(x,z),ny=N.getY(i),k=Math.sqrt(Math.max(0,1-ny*ny));if(d>s.r-.014&&k>.2)N.setXYZ(i,x/d*k,ny,z/d*k)}g.translate(0,s.y,0);return g
}
/** One microwave line across a gap of height `h`, drawn on a cylinder of radius `r`: a parallel swing, a full relief loop or a straight run. */
function lineGeometry(w:World,r:number,h:number,kind:'swing'|'loop'|'straight',fine=true){
 const pts:THREE.Vector3[]=[],at=(x:number,y:number,d=0)=>{const a=x/r;pts.push(V(Math.sin(a)*(r+d),y,Math.cos(a)*(r+d)))},N=kind==='loop'?44:22
 if(kind==='loop'){const R=Math.min(.115,h*.21);for(let i=0;i<=6;i++)at(0,-h*.36*i/6*(1),.0);for(let i=1;i<N;i++){const s=i/N,a=s*TAU;at(R*(1-Math.cos(a))*1.0,-h*.36-R*Math.sin(a)*1.05-(h*.28)*s,.062*Math.sin(Math.PI*s)*(s<.5?1:1)+.045*(s-.5)*Math.sin(Math.PI*s)*4)}for(let i=0;i<=6;i++)at(0,-h*(.64+.36*i/6))}
 else for(let i=0;i<=N;i++){const s=i/N,k=kind==='swing'?Math.sin(Math.PI*smooth(.16,.84,s))**2:0;at(k*.17,-h*s,k*.05)}
 return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'centripetal'),w.seg(Math.round((kind==='loop'?56:kind==='swing'?28:4)*(fine?1:.7))),fine?.0112:.019,w.seg(fine?7:6),false)
}
/** The whole golden chandelier, hanging from y = 5.35 down to the chip. */
function fridge(w:World,parent:THREE.Object3D,seat:Seat,fine=true){
 const g=w.group(parent,seat.x,seat.y,seat.z),m=metals(w,seat);g.scale.setScalar(seat.s);const core=w.group(g)
 STAGES.forEach((s,i)=>{w.add(plateGeometry(w,s,i<2?6:8),i?m.plate:m.lid,[0,0,0],core)})
 // Screws round every rim, seen from above and below
 const screws=fine?24:14;w.scatter(STAGES.length*screws,new THREE.CylinderGeometry(.013,.013,1,6),m.steel,(o,i)=>{const s=STAGES[Math.floor(i/screws)]!,a=(i%screws+.5)/screws*TAU;o.position.set(Math.cos(a)*s.r*.94,s.y,Math.sin(a)*s.r*.94);o.scale.set(1,s.h+.022,1)},g).castShadow=false
 // Carrying rods with their collars
 const rods:{x:number;z:number;y:number;h:number;k:number}[]=[];for(let i=0;i<5;i++){const a=STAGES[i]!,b=STAGES[i+1]!,y0=b.y+b.h/2,y1=a.y-a.h/2;for(let j=0;j<6;j++){const t=(j/6+(i%2?.085:0)+.045)*TAU,R=b.r*(j%2?.70:.88);rods.push({x:Math.cos(t)*R,z:Math.sin(t)*R,y:(y0+y1)/2,h:y1-y0,k:j%2?.55:1})}}
 w.scatter(rods.length,new THREE.CylinderGeometry(.021,.021,1,w.seg(14)),m.pale,(o,i)=>{const r=rods[i]!;o.position.set(r.x,r.y,r.z);o.scale.set(r.k,r.h,r.k)},g)
 w.scatter(rods.length*2,new THREE.CylinderGeometry(.036,.040,.050,w.seg(12)),m.gold,(o,i)=>{const r=rods[i>>1]!;o.position.set(r.x,r.y+(i%2?1:-1)*(r.h/2-.025),r.z);o.scale.set(r.k*1.1,1,r.k*1.1);if(i%2)o.rotation.x=Math.PI},g)
 // Cold machinery down the middle: pulse tubes, still, heat exchangers, mixing chamber
 const Y=(i:number,side:1|-1)=>STAGES[i]!.y+side*STAGES[i]!.h/2,col=(r:number,i:number,x:number,z:number,mat:THREE.Material)=>w.cyl(r,r,Y(i,-1)-Y(i+1,1),mat,[x,(Y(i,-1)+Y(i+1,1))/2,z],core,24)
 col(.115,0,-.17,.02,m.steel);col(.085,0,.17,.10,m.steel);col(.15,0,.05,-.28,m.steel);col(.095,1,-.17,.02,m.steel);col(.065,1,.17,.10,m.steel);col(.13,1,.05,-.28,m.steel);col(.11,2,.05,-.28,m.steel)
 for(const [i,x,z,r] of [[1,-.17,.02,.17],[1,.17,.10,.13],[2,-.17,.02,.15],[2,.17,.10,.11]] as const)w.cyl(r,r,.075,m.gold,[x,Y(i,1)+.037,z],core,24)
 const coil=(R:number,r:number,y0:number,y1:number,turns:number,mat:THREE.Material)=>{const p:V3[]=[],n=turns*14;for(let i=0;i<=n;i++){const a=i/14*TAU;p.push([Math.cos(a)*R,y0+(y1-y0)*i/n,Math.sin(a)*R])}w.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>V(...q))),w.seg(turns*24),r,w.seg(8),false),mat,[0,0,0],core)}
 w.cyl(.25,.25,.23,m.gold,[0,Y(3,1)+.115,0],core,40);w.cyl(.265,.265,.028,m.pale,[0,Y(3,1)+.235,0],core,40);coil(.17,.016,Y(3,1)+.27,Y(2,-1)-.03,7,m.steel)
 coil(.225,.026,Y(4,1)+.04,Y(3,-1)-.03,5,m.pale);w.cyl(.14,.14,Y(3,-1)-Y(4,1),m.gold,[0,(Y(3,-1)+Y(4,1))/2,0],core,28)
 for(let i=0;i<3;i++)w.cyl(.17,.17,.055,i%2?m.pale:m.steel,[0,Y(4,-1)-.05-i*.075,0],core,32);w.cyl(.235,.235,.21,m.gold,[0,Y(5,1)+.105,0],core,40);w.cyl(.25,.25,.026,m.pale,[0,Y(5,1)+.215,0],core,40);w.cyl(.05,.05,Y(4,-1)-Y(5,1),m.steel,[0,(Y(4,-1)+Y(5,1))/2,0],core,16)
 // Microwave lines in exact banks; each line keeps its place from the top plate to the chip
 const kinds=['swing','loop','swing','loop','straight'] as const,banks=[-.98,.10,1.10,2.4,3.75],per=fine?8:5,count=banks.length*per,gap=fine?.088:.150,ends:{r:number;a:number;y:number}[]=[]
 kinds.forEach((kind,i)=>{const b=STAGES[i+1]!,r=b.r*.80,y0=Y(i,-1),h=y0-Y(i+1,1),place=(k:number)=>banks[Math.floor(k/per)]!+(k%per-(per-1)/2)*gap*Math.min(1.25,.9/r)
  const s=w.scatter(count,lineGeometry(w,r,h,kind,fine),metal(w,seat,i%2?0xf0c08c:0xf5aa5c,.20,{signal:i}),(o,k)=>{o.position.y=y0;o.rotation.y=place(k)},g);s.castShadow=i!==1&&i!==3
  for(let k=0;k<count;k++)ends.push({r,a:place(k),y:y0},{r,a:place(k),y:y0-h})})
 w.scatter(ends.length,new THREE.CylinderGeometry(fine?.0195:.030,fine?.0195:.030,fine?.060:.075,6),m.pale,(o,i)=>{const e=ends[i]!;o.position.set(Math.sin(e.a)*e.r,e.y+(i%2?.030:-.030),Math.cos(e.a)*e.r);o.rotation.y=e.a},g).castShadow=false
 // Attenuators on the coldest gaps
 const pads:{r:number;a:number;y:number}[]=[];for(const i of [2,4])for(const e of ends.slice(i*count*2,(i+1)*count*2))if(e.y<STAGES[i]!.y-.2)pads.push(e);w.scatter(pads.length,new THREE.CylinderGeometry(fine?.024:.036,fine?.024:.036,.115,w.seg(10)),m.steel,(o,i)=>{const e=pads[i]!;o.position.set(Math.sin(e.a)*e.r,e.y+.13,Math.cos(e.a)*e.r)},g).castShadow=false
 bake(core);return{g,m,seat}
}
/** The payload under the last plate: a gold frame with the processor in it. */
function payload(w:World,F:ReturnType<typeof fridge>,fine=true){
 const {g,m,seat}=F,p=w.group(g,0,1.30,.06);p.rotation.y=-.24;const y5=STAGES[5]!.y-STAGES[5]!.h/2-1.30
 const frame=new THREE.Shape(),rr=(s:THREE.Path,a:number,b:number,r:number)=>{s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.absarc(a-r,-b+r,r,-Math.PI/2,0,false);s.lineTo(a,b-r);s.absarc(a-r,b-r,r,0,Math.PI/2,false);s.lineTo(-a+r,b);s.absarc(-a+r,b-r,r,Math.PI/2,Math.PI,false);s.lineTo(-a,-b+r);s.absarc(-a+r,-b+r,r,Math.PI,Math.PI*1.5,false)}
 rr(frame,.300,.300,.05);const win=new THREE.Path();rr(win,.205,.205,.02);frame.holes.push(win);w.extrude(frame,.05,m.gold,[0,0,-.025],p,.010);w.box(.44,.44,.030,m.pale,[0,0,-.030],p,.008)
 for(const s of [-1,1]){w.box(.060,y5-.28,.040,m.gold,[s*.235,.28+(y5-.28)/2,0],p,.010);w.box(.12,.030,.11,m.pale,[s*.235,y5-.015,0],p,.008)}w.scatter(8,new THREE.CylinderGeometry(.013,.013,.024,8).rotateX(Math.PI/2),m.steel,(o,i)=>{const a=i>>1,b=i&1;o.position.set(a===0||a===2?(b?1:-1)*.262:(b?1:-1)*.10,a<2?.262*(a?1:1):-.262,.040)},p).castShadow=false
 // The processor: a lattice of qubits, neighbours lighting up together
 shade(w,new THREE.PlaneGeometry(.405,.405),`vec2 g=q*5.,i=floor(g),c=fract(g)-.5;float px=fwidth(g.x);vec3 k=${gl(0x0a1830)}+${gl(0x2a5c9c)}*.55*smoothstep(.75,.0,length(q-.5));
  float n=.5+.5*sin(t*.7+i.x*1.3+i.y*2.1+2.*inkN(i*.7+t*.22)),m=.5+.5*sin(t*.7+1.1+(i.x+i.y)*1.1);float arm=max(step(abs(c.x),.055)*step(abs(c.y),.27),step(abs(c.y),.055)*step(abs(c.x),.27));float wire=max(smoothstep(.028+px,.028,abs(c.x)),smoothstep(.028+px,.028,abs(c.y)))*(1.-arm);
  k+=${gl(ICE)}*(arm*(1.6+5.*n*n)+wire*(.30+1.3*m*m)+exp(-dot(c,c)*14.)*(.20+1.25*n*n));float e=max(abs(q.x-.5),abs(q.y-.5));k=mix(k,${gl(0xf0c070,1.2)},smoothstep(.478,.484,e));o=vec4(k,1.);`,[0,0,-.0135],{parent:p,kind:'solid'})
 // Lines fan in from the last plate to the edge of the package
 if(fine){const lines:THREE.BufferGeometry[]=[],n=9;for(let i=0;i<n;i++){const s=(i-(n-1)/2)/((n-1)/2),x=s*.175,X=s*.46,z=.30-.14*s*s;lines.push(plain(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(X,y5,z),V(X,y5-.05,z),V(mix(X,x,.45),y5-.13,mix(z,.03,.5)),V(x,.385,.012),V(x,.30,.0)],false,'centripetal'),w.seg(22),.0112,w.seg(8),false)))}
  w.add(mergeGeometries(lines),metal(w,seat,0xffd08e,.2,{signal:5,power:1.9}),[0,0,0],p);w.scatter(n*2,new THREE.CylinderGeometry(.0195,.0195,.055,6),m.pale,(o,i)=>{const s=((i>>1)-(n-1)/2)/((n-1)/2);if(i%2)o.position.set(s*.175,.330,0);else o.position.set(s*.46,y5-.027,.30-.14*s*s)},p).castShadow=false}
 bake(p);return p
}

// ───────────────────────────── the room ─────────────────────────────
const air=(pale:number)=>({top:{value:tone(0x070d1e,0x2f3f5b,pale)},low:{value:tone(0x233852,0x8e9db9,pale)},glow:{value:tone(0x4d6f9c,0xbcc9de,pale)}})
/** Cold air on a camera-facing sheet: `mass` (GLSL) says where it gathers. */
const cold=(w:World,size:readonly [number,number],pos:V3,mass:string,k:number,seed:number,glow:{value:unknown},scale=1)=>shade(w,new THREE.PlaneGeometry(...size),`float y=W.y,x=W.x;vec2 p=vec2(x*1.05+t*.045*${f(seed%2?1:-1)}+${f(seed*3.7)},y*2.0+t*.05)*${f(scale)};float n=inkF(p+.7*inkF(p*1.7+t*.03));float a=0.;${mass}o=vec4(mix(glow,vec3(.80,.88,1.),.45),clamp(a,0.,1.)*${f(k)});`,pos,{order:pos[2]>0?6:-1,uniforms:{glow}})
/** Hero: the chandelier hangs in a cold blue room; signals run down to the chip that glows at its tip. */
const hero=(pale:number)=>(w:World)=>{
 const seat:Seat={x:0,y:0,z:0,s:1},F=fridge(w,w.scene,seat),frame=w.mat(0xcdd4de,{metalness:.35,roughness:.42}),joint=w.mat(0x39424f,{metalness:.6,roughness:.5}),{top,low,glow}=air(pale)
 payload(w,F)
 // Night blue that lightens towards the cold floor; wall and floor are one print
 const wash='float wash=calm((S-vec2(.60,.47))/vec2(.415+.06*smoothstep(.4,.05,S.y),.60));'
 shade(w,new THREE.PlaneGeometry(16,14),wash+`float v=clamp((W.y+.6)/6.8,0.,1.);vec3 c=mix(low,top,smoothstep(.02,.88,v));vec2 p=(W.xy-vec2(0.,1.25));c=mix(c,glow,.72*exp(-dot(p*vec2(.62,.85),p*vec2(.62,.85))));float px=fwidth(W.x),j=abs(fract((W.x+.72)/1.44)-.5)*1.44;c*=1.-.16*smoothstep(.012+px,.0,abs(j-.72)-.003)*smoothstep(.2,2.5,W.y);o=vec4(c,.97*wash);`,[0,3,-3.4],{kind:'wall',order:-9,uniforms:{top,low,glow}})
 shade(w,new THREE.PlaneGeometry(14,8),`vec2 g=W.xz;float v=.6/6.8,far=smoothstep(-.6,-3.4,g.y);vec3 wall=mix(mix(low,top,smoothstep(.02,.88,v)),glow,.72*exp(-g.x*g.x*.384-1.13));vec3 c=mix(${gl(0x0b1222)},low*.55,${f(.25+.55*pale)});float r=length(g);c+=glow*.42*exp(-abs(g.x)*2.4)*smoothstep(3.4,.2,abs(g.y-.6))+${gl(0xffcf8a,.40)}*exp(-g.x*g.x*6.)*smoothstep(1.9,.0,abs(g.y+.2));float a=fwidth(r);for(int i=0;i<2;i++){float d=abs(r-(i==0?1.30:1.36));c+=glow*(i==0?.9:.35)*smoothstep(.006+a,.0,d);}o=vec4(mix(c,wall,far),1.);`,[0,0,0],{rot:[-Math.PI/2,0,0],order:-4,uniforms:{top,low,glow}})
 shade(w,new THREE.PlaneGeometry(14,8),wash+'o=vec4(0.,0.,0.,max(wash*.97,calm((W.xz-vec2(0.,-.2))/vec2(2.5,2.6))));',[0,.0005,0],{rot:[-Math.PI/2,0,0],kind:'stamp',order:-3})
 // It hangs from above: rods and pulse-tube bellows run up and leave the card at its edge, so that nothing frames the picture
 const rig=w.group();for(const x of [-1,1]){w.cyl(.018,.018,1.7,frame,[x*.74,6.22,0],rig,12);w.cyl(.044,.050,.055,joint,[x*.74,5.378,0],rig,16);w.cyl(.050,.058,.040,joint,[x*.74,5.62,0],rig,16)}const bellows=new THREE.LatheGeometry(Array.from({length:73},(_,i)=>new THREE.Vector2(.074+.012*Math.cos(i*Math.PI/2),i*.014)),w.seg(24));for(const x of [-.26,.26])w.add(bellows,joint,[x,5.36,-.16],rig);bake(rig)
 const chip=w.lamp(ICE,2.6,[.0,1.05,2.1],4);w.lamp(0xffc98a,4,[-2.6,3.4,2.6],7)
 // Cold air sinks from the tip and spreads over the floor
 cold(w,[5.6,2.6],[0,1.29,.95],'a=(.25+.75*smoothstep(.30,.72,n))*exp(-max(y,0.)*2.1)*smoothstep(-.02,.10,y)*(1.-smoothstep(.9,2.2,abs(x)))+.55*smoothstep(.30,.75,n)*exp(-pow(x/(.34+.5*max(0.,1.1-y)),2.))*smoothstep(1.35,.55,y)*smoothstep(0.,.3,y);',.5,0,glow)
 cold(w,[5.6,2.6],[0,1.29,-.9],'a=(.25+.75*smoothstep(.30,.72,n))*exp(-max(y,0.)*1.9)*smoothstep(-.02,.10,y)*(1.-smoothstep(.9,2.2,abs(x)));',.7,1,glow)
 w.motes(34,{box:[3.4,5,2.4],center:[0,2.7,.6],size:.016,color:0xcfe2ff,power:1.3,flow:[.01,-.05,0],opacity:.6})
 shade(w,new THREE.PlaneGeometry(3.2,3.2),`float d=length(q-.5)*2.;o=vec4(${gl(ICE)}*(.46+.07*sin(t*.7))*exp(-d*d*8.)*smoothstep(1.,.6,d),1.);`,[0,1.30,-.25],{kind:'light',order:-2})
 return(t:number)=>{F.g.rotation.y=.035*Math.sin(t*.17);chip.intensity=2.6+.5*Math.sin(t*.7)}
}

// ───────────────────────────── back: the laboratory ─────────────────────────────
type S5=readonly [number,number,number,number,number]
/** Organic form: elliptical rings swept along a spline. Points are [x,y,z, radius in the plane of the spine, radius across it]. */
function loft(w:World,pts:readonly S5[],mat:THREE.Material,parent:THREE.Object3D,sides=16){
 const n=w.seg(pts.length*5),m=w.seg(sides),spine=new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])),false,'centripetal'),size=new THREE.CatmullRomCurve3(pts.map(p=>V(p[3],p[4],0)),false,'catmullrom',.5),P:number[]=[],I:number[]=[],N=V(0,0,0),B=V(0,0,0),q=V(0,0,0)
 for(let i=0;i<=n;i++){const u=i/n,o=spine.getPoint(u),T=spine.getTangent(u),r=size.getPoint(u);N.crossVectors(V(0,0,1),T).normalize();B.crossVectors(T,N);for(let j=0;j<m;j++){const a=j/m*TAU;q.copy(o).addScaledVector(N,Math.cos(a)*Math.max(.001,r.x)).addScaledVector(B,Math.sin(a)*Math.max(.001,r.y));P.push(q.x,q.y,q.z);if(i<n){const k=i*m+j,l=i*m+(j+1)%m;I.push(k,l,k+m,l,l+m,k+m)}}}
 for(const [ring,flip] of [[0,false],[n,true]] as const){const o=spine.getPoint(ring/n),k=P.length/3,b=ring*m;P.push(o.x,o.y,o.z);for(let j=0;j<m;j++)flip?I.push(k,b+j,b+(j+1)%m):I.push(k,b+(j+1)%m,b+j)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return w.add(g,mat,[0,0,0],parent)
}
/** A researcher at work, seated, looking along +x. Metres. */
function researcher(w:World,parent:THREE.Object3D){
 const g=w.group(parent),coat=w.mat(0xe4e7ec,{roughness:.8}),knit=w.mat(0x33415c,{roughness:.9}),cloth=w.mat(0x252c3a,{roughness:.9}),skin=w.mat(0xd2a07c,{roughness:.55}),hair=w.mat(0x2a201c,{roughness:.55}),dark=w.mat(0x171b22,{roughness:.5}),body=w.group(g)
 loft(w,[[-.02,.50,0,.135,.180],[0,.62,0,.130,.168],[.035,.80,0,.122,.176],[.030,.95,0,.112,.196],[.015,1.035,0,.085,.150],[.02,1.075,0,.056,.070]],coat,body,22);loft(w,[[.070,.72,0,.100,.075],[.075,.90,0,.084,.080],[.050,1.05,0,.058,.055],[.045,1.11,0,.050,.052]],knit,body,14)
 loft(w,[[-.16,.60,0,.030,.150],[-.135,.48,0,.045,.185],[-.06,.42,0,.06,.19]],coat,body,14)
 for(const s of [-1,1]){loft(w,[[.0,.545,s*.085,.092,.092],[.20,.560,s*.10,.083,.080],[.42,.545,s*.11,.066,.064],[.455,.44,s*.11,.062,.058],[.43,.26,s*.11,.050,.050],[.415,.09,s*.11,.040,.042]],cloth,body,14);loft(w,[[.36,.045,s*.11,.040,.042],[.46,.045,s*.112,.042,.046],[.56,.032,s*.115,.028,.042],[.60,.028,s*.115,.012,.025]],dark,body,12)}
 for(const s of [-1,1]){loft(w,[[.015,.985,s*.165,.060,.052],[.02,.92,s*.212,.056,.052],[.085,.765,s*.235,.050,.047],[.13,.745,s*.225,.048,.044],[.29,.775,s*.165,.037,.036],[.345,.785,s*.145,.034,.033]],coat,body,14);loft(w,[[.335,.785,s*.148,.026,.028],[.385,.788,s*.132,.020,.040],[.43,.782,s*.125,.012,.034],[.455,.775,s*.122,.006,.022]],skin,body,10)}
 const head=w.group(g,.055,1.12,0);loft(w,[[-.012,-.05,0,.046,.048],[.0,.03,0,.044,.045]],skin,head,12);loft(w,[[.030,.045,0,.048,.034],[.024,.085,0,.074,.056],[.012,.140,0,.092,.070],[.004,.195,0,.095,.074],[.0,.240,0,.070,.056],[.0,.262,0,.020,.016]],skin,head,20)
 loft(w,[[.112,.150,0,.010,.010],[.118,.128,0,.014,.013],[.108,.116,0,.008,.010]],skin,head,8)
 loft(w,[[-.070,.050,0,.022,.040],[-.052,.095,0,.052,.070],[-.030,.155,0,.076,.082],[-.016,.215,0,.088,.081],[-.004,.262,0,.066,.058],[.0,.284,0,.018,.016]],hair,head,20);loft(w,[[.052,.246,0,.030,.052],[.082,.224,0,.020,.054],[.092,.205,0,.008,.046]],hair,head,12)
 for(const s of [-1,1]){w.ball(.017,skin,[.0,.140,s*.076],head,10).scale.set(1,1.5,.5);w.torus(.019,.0028,dark,[.090,.158,s*.031],head).rotation.y=Math.PI/2-s*.28;w.box(.075,.004,.003,dark,[.050,.160,s*.064],head,.001).rotation.y=s*.22}
 bake(body);bake(head);return{g,head,body}
}
const RACK={w:.56,h:1.72,d:.50}
/** Wide: closed cryostat, open cryostat, control racks, and someone reading the fringes. */
const lab=(pale:number)=>(w:World)=>{
 const {top,low,glow}=air(pale),alu=w.mat(0xc6ced9,{metalness:.40,roughness:.40}),joint=w.mat(0x39424f,{metalness:.6,roughness:.5}),white=w.mat(0xd3e0f2,{roughness:.36,clearcoat:.5,clearcoatRoughness:.25}),graphite=w.mat(0x272d38,{roughness:.46,metalness:.45}),hose=w.mat(0xa9b1bd,{roughness:.35,metalness:.8}),cord=w.mat(0xdfe4ec,{roughness:.4}),goldish=w.mat(0xf2b468,{metalness:1,roughness:.28,envMapIntensity:1.6})
 const A=-3.38,O=-1.42,K=.62,D=3.05
 // Room and floor are one print
 const wash='float wash=max(calm((S-vec2(.47,.40))/vec2(.52,.68)),.86*calm((S-vec2(.83,.36))/vec2(.23,.62)));'
 shade(w,new THREE.PlaneGeometry(22,9),wash+`float v=clamp(W.y/2.9,0.,1.);vec3 c=mix(low,top,smoothstep(.0,1.,v));vec2 p=(W.xy-vec2(${f(O)},.45))*vec2(.62,1.05);c=mix(c,glow,.60*exp(-dot(p,p)));p=(W.xy-vec2(3.6,1.35))*vec2(.60,1.);c=mix(c,glow,.42*exp(-dot(p,p)));float px=fwidth(W.x),j=abs(fract(W.x/1.12)-.5)*1.12;c*=1.-.15*smoothstep(.010+px,.0,abs(j-.56)-.002);c*=1.-.12*smoothstep(.02,.0,abs(W.y-.16)-.004);o=vec4(c,.97*wash);`,[0,2,-1.9],{kind:'wall',order:-9,uniforms:{top,low,glow}})
 shade(w,new THREE.PlaneGeometry(22,6),`vec2 g=W.xz;vec3 wall=mix(low,glow,.60*exp(-pow((g.x-(${f(O)}))*.62,2.)-.22));vec3 c=mix(${gl(0x0b1222)},low*.6,${f(.25+.55*pale)});float d=smoothstep(2.4,.0,abs(g.y-.5));
  c+=${gl(0xffd29a,.34)}*exp(-pow((g.x-(${f(O)}))*2.5,2.)-pow((g.y+.02)*1.7,2.))+glow*.75*exp(-pow((g.x-(${f(A)}))*2.1,2.))*d+glow*.55*exp(-pow((g.x-3.6)*1.1,2.))*d+glow*.22*d*smoothstep(1.3,.6,abs(g.x-(${f(K+.56)})));vec2 e=vec2(abs(fract(g.x/1.12)-.5)*1.12,abs(fract(g.y/1.12+.3)-.5)*1.12),a=fwidth(g);c*=1.-.14*max(smoothstep(.004+a.x,.0,.56-e.x),smoothstep(.004+a.y,.0,.56-e.y));o=vec4(mix(c,wall,smoothstep(-.5,-1.9,g.y)),1.);`,[0,0,.4],{rot:[-Math.PI/2,0,0],order:-4,uniforms:{low,glow}})
 shade(w,new THREE.PlaneGeometry(22,6),wash+'o=vec4(0.,0.,0.,max(wash*.97,calm((S-vec2(.5,.20))/vec2(.50,.22))));',[0,.0005,.4],{rot:[-Math.PI/2,0,0],kind:'stamp',order:-3})
 for(const [x,rx,rz,k] of [[A,.75,.55,.5],[O,.62,.5,.35],[K+.56,1.25,.55,.7],[D+.45,1.2,.6,.45]] as const)w.contact(x,-.1,rx,rz,k,.004)
 // Two frames of the same kind
 for(const x of [A,O]){const g=w.group(w.scene,x,0,-.1),H=2.08,X=.62,Z=.40;for(const a of [-1,1]){for(const b of [-1,1]){w.box(.036,H,.036,alu,[a*X,H/2,b*Z],g,.007);w.box(.085,.014,.085,joint,[a*X,.007,b*Z],g,.004)}w.box(.036,.036,Z*2,alu,[a*X,H-.018,0],g,.007);w.box(.036,.036,Z*2,alu,[a*X,.10,0],g,.007)}for(const b of [-1,1]){w.box(X*2,.036,.036,alu,[0,H-.018,b*Z],g,.007);w.box(X*2,.036,.036,alu,[0,1.895,b*Z*.72],g,.007)}bake(g)}
 // Open machine
 const s=.350,F=fridge(w,w.scene,{x:O,y:0,z:-.1,s},false);payload(w,F,false)
 // Closed machine: the vacuum can with its flanges, lid and pump head
 const can=w.group(w.scene,A,0,-.1);w.lathe([[.001,.34],[.22,.345],[.36,.375],[.405,.44],[.410,.52]],white,[0,0,0],can);w.add(new THREE.CylinderGeometry(.410,.410,1.30,w.seg(64),1,true),white,[0,1.17,0],can);for(const y of [.86,1.30,1.80])w.lathe([[.408,y-.030],[.446,y-.028],[.450,y-.020],[.450,y+.020],[.446,y+.028],[.408,y+.030]],alu,[0,0,0],can,false)
 w.cyl(.46,.46,.040,alu,[0,1.855,0],can,64);w.cyl(.095,.095,.17,alu,[-.12,1.96,.05],can,28);w.cyl(.115,.115,.05,graphite,[-.12,2.06,.05],can,28);w.cyl(.065,.065,.12,hose,[.16,1.93,.10],can,24);w.box(.20,.10,.14,graphite,[.02,1.92,-.14],can,.02)
 w.tube([[.16,1.99,.10],[.17,2.12,.10],[.30,2.17,.06],[.62,2.14,-.12]],.032,hose,can);w.tube([[-.12,2.08,.05],[-.14,2.17,.02],[-.34,2.19,-.06],[-.62,2.14,-.14]],.022,hose,can)
 const bolts=(r:number,y:number,n:number)=>w.scatter(n,new THREE.CylinderGeometry(.010,.010,.070,6),alu,(o,i)=>{const a=i/n*TAU;o.position.set(Math.cos(a)*r,y,Math.sin(a)*r)},can).castShadow=false;bolts(.432,.86,32);bolts(.432,1.30,32);bolts(.436,1.815,32)
 shade(w,new THREE.CylinderGeometry(.4115,.4115,.022,w.seg(64),1,true),`float a=q.x*${f(TAU)};o=vec4(${gl(ICE)}*(1.2+.9*sin(a*2.-t*.5)),1.);`,[0,1.62,0],{parent:can,kind:'solid'});bake(can)
 // Control racks: every face is drawn, the patch cords hang as one loop, repeated port by port
 const racks=w.group(w.scene,0,0,-.35);for(let i=0;i<3;i++){const x=K+i*.585;w.box(RACK.w,RACK.h,RACK.d,graphite,[x,RACK.h/2+.05,0],racks,.014);w.box(RACK.w-.06,.05,RACK.d-.06,joint,[x,.025,0],racks,.006)}bake(racks)
 for(let i=0;i<3;i++)shade(w,new THREE.PlaneGeometry(RACK.w-.055,RACK.h-.06),`vec2 p=vec2(q.x*.505,q.y*1.66);float u=p.y/.083,row=floor(u),y=(fract(u)-.5)*.083,x=p.x,id=${f(i*7+1)};float px=fwidth(p.x),py=fwidth(p.y);float kind=abs(row-11.5)==3.5?0.:inkH(vec2(row,id));vec3 c=${gl(0x171c26)};c=mix(c,${gl(0x2f3746)},smoothstep(.036+py,.036,abs(y)));
   float X=(x-.2525);if(row<1.||row>18.)c=${gl(0x1c222d)};else if(kind<.52){float m=abs(fract(x/.0505)-.5)*.0505,r=length(vec2((fract(x/.0505)-.5)*.0505,y+.006));if(abs(X)<.227){c=mix(c,${gl(0xd8a565,.85)},smoothstep(.0125+px,.0125,r));c=mix(c,${gl(0x10141c)},smoothstep(.0065+px,.0065,r));float on=.5+.5*sin(t*(.5+.6*inkH(vec2(floor(x/.0505),row+id)))+inkH(vec2(row,floor(x/.0505)))*20.);c+=${gl(ICE)}*step(m,.0045)*step(abs(y-.024),.003)*(.25+1.9*on*on);}}
   else if(kind<.72){float s=step(abs(X),.21)*step(abs(y),.024);c=mix(c,${gl(0x0c1424)},s);float g=.5+.32*sin(X*70.+row*2.-t*.8)*cos(X*19.+t*.21);c+=s*${gl(ICE)}*1.3*smoothstep(.10,.0,abs((y+.024)/.048-g));}
   else{float v=smoothstep(.0022+py,.0022,abs(fract(y/.0125)-.5)*.0125-.0018);c=mix(c,${gl(0x0d1118)},v*step(abs(X),.20)*step(abs(y),.027));c+=${gl(ICE)}*1.2*step(abs(X-.226),.004)*step(abs(y),.004);}
   o=vec4(c,1.);`,[K+i*.585,RACK.h/2+.05,-.35+RACK.d/2+.003],{kind:'solid'})
 {const parts:THREE.BufferGeometry[]=[],tips:V3[]=[],z=-.35+RACK.d/2;for(let i=0;i<3;i++)for(const y of [1.3605,.7795])for(let j=0;j<4;j++){const x=K+i*.585+(j-1.5)*.0505,e=.101,d=.36,p=(a:number,b:number,c:number)=>V(x+e*a,y-d*b,z+c+(b>.1?j*.016:0));parts.push(plain(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p(-1,0,0),p(-1,.012,.045),p(-1,.45,.056),p(-.72,.86,.060),p(0,1,.060),p(.72,.86,.060),p(1,.45,.056),p(1,.012,.045),p(1,0,0)],false,'centripetal'),w.seg(34),.0072,w.seg(7),false)));tips.push([x-e,y,z+.02],[x+e,y,z+.02])}w.add(mergeGeometries(parts),cord);for(const g of parts)g.dispose();w.scatter(tips.length,new THREE.CylinderGeometry(.0115,.0115,.045,8).rotateX(Math.PI/2),goldish,(o,i)=>{o.position.set(...tips[i]!)}).castShadow=false}
 // Cable ladder overhead, its bundle dropping into both machines
 const tray=w.group(),TY=2.20,TZ=-.52;for(const z of [-.13,.13])w.box(6.3,.045,.014,alu,[-.95,TY,TZ+z],tray,.004);bake(tray);w.scatter(38,new THREE.BoxGeometry(.018,.012,.26),alu,(o,i)=>{o.position.set(-4.02+i*.166,TY-.012,TZ)},tray).castShadow=false
 {const parts:THREE.BufferGeometry[]=[],run=(p:THREE.Vector3[],r:number)=>parts.push(plain(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p,false,'centripetal'),w.seg(40),r,w.seg(7),false)));
  for(let j=0;j<7;j++){const z=TZ-.09+j*.030,y=TY+.012;const X=K+(2-Math.floor(j/2.4))*.585+.06-(j%2.4)*.036;run([V(X,RACK.h+.05,-.40),V(X,2.0,-.41),V(X-.035,2.13,-.45),V(X-.14,y,z),V(X-.26,y,z),V((X+O)/2,y,z),V(O+.74+j*.012,y,z),V(O+.60+j*.012,y,z),V(O+.40-j*.028,2.17,z*.7),V(O+.30-j*.045,1.88,-.02)],.0095);if(j<5)run([V(O+.6,y+.018,z),V(-2.4,y+.018,z),V(A+.74+j*.012,y+.018,z),V(A+.60+j*.012,y+.018,z),V(A+.42-j*.03,2.16,z*.7),V(A+.32-j*.045,1.875,.0)],.0095)}w.add(mergeGeometries(parts),cord).castShadow=false;for(const g of parts)g.dispose()}
 // Line lights
 const tube=new THREE.MeshBasicMaterial({color:tone(0xcfe0ff,0x9db4dc,pale).multiplyScalar(2.6-1.55*pale)});for(const [x,l] of [[-2.4,2.6],[.9,2.6],[3.75,1.7]] as const){const m=w.box(l,.016,.030,tube,[x,2.47,-.9],undefined,.007);m.castShadow=false}
 // The desk: fringes on the wall, on the screens, and one person reading them
 const desk=w.group(w.scene,D,0,-.05);desk.scale.setScalar(.87);const top2=.735;w.box(1.62,.030,.72,white,[.86,top2,0],desk,.012);for(const x of [.12,1.60])for(const z of [-.30,.30])w.box(.030,top2,.030,joint,[x,top2/2,z],desk,.006);w.box(1.48,.05,.02,joint,[.86,top2-.05,-.30],desk,.006)
 const fringe=`vec3 c=${gl(0x0a1730)};vec2 u=(q-vec2(.08,.14))/vec2(.86,.74);float px=fwidth(u.x),py=fwidth(u.y);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec2 e=abs(fract(u*vec2(8.,4.))-.5);c+=${gl(0x2a4778)}*.35*max(step(.5-px*5.,e.x),step(.5-py*3.,e.y));float g=.5+.43*exp(-u.x*1.7)*cos(u.x*34.-t*.55);float d=abs(u.y-g)/(1.+abs(12.*exp(-u.x*1.7)*sin(u.x*34.-t*.55))*.75);c+=${gl(ICE)}*2.3*smoothstep(.018+py,.004,d);c+=${gl(ICE)}*.16*smoothstep(g,g-.5,u.y)*step(u.y,g);float i=floor(u.x*30.),xx=(i+.5)/30.,yy=.5+.43*exp(-xx*1.7)*cos(xx*34.-t*.55)+(inkH(vec2(i,3.))-.5)*.10;vec2 b=(u-vec2(xx,yy))*vec2(ASPECT,1.);c+=${gl(0xf5b26a)}*1.5*smoothstep(.024,.014,length(b));}`
 const chevron=`vec3 c=${gl(0x0a1730)};vec2 u=(q-.08)/.84;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float d=(u.x-.5)*7.,tau=u.y*13.+.12*sin(t*.3),W2=1.+d*d,P=sin(sqrt(W2)*tau*.5);P=P*P/W2;c=mix(${gl(0x0d2148)},${gl(0x4d8fd0)},smoothstep(0.,.5,P));c=mix(c,${gl(0xe2f3ff)}*1.5,smoothstep(.45,1.,P));}`
 const panel=(size:readonly [number,number],pos:V3,rot:V3,body:string,parent?:THREE.Object3D)=>{const g=w.group(parent??w.scene,...pos);g.rotation.set(...rot);w.box(size[0]+.030,size[1]+.030,.022,graphite,[0,0,-.013],g,.008);if(!parent)shade(w,new THREE.PlaneGeometry(size[0]+.5,size[1]+.5),`vec2 d=abs(q-.5)*vec2(${f(size[0]+.5)},${f(size[1]+.5)})-vec2(${f(size[0]/2-.04)},${f(size[1]/2-.04)});float r=length(max(d,0.))+min(max(d.x,d.y),0.);o=vec4(${gl(0x0a1222)},.42*smoothstep(.26,-.05,r));`,[.02,-.06,-.10],{parent:g,order:-3});shade(w,new THREE.PlaneGeometry(...size),body.replaceAll('ASPECT',f(size[0]/size[1]))+'o=vec4(c,1.);',[0,0,.001],{parent:g,kind:'solid'});return g}
 panel([1.10,.62],[D+.62,1.62,-1.35],[0,0,0],fringe);panel([.62,.62],[D+1.56,1.62,-1.35],[0,0,0],chevron)
 for(const [x,z,a,b] of [[1.02,-.06,-.74,chevron],[1.42,.14,-.95,fringe]] as const){const g=panel([.52,.31],[x,1.10,z],[0,a,0],b,desk);w.box(.045,.26,.018,joint,[0,-.22,-.05],g,.005);w.box(.20,.012,.14,joint,[0,-.345,-.03],g,.005)}
 w.box(.15,.014,.42,joint,[.47,top2+.022,.0],desk,.005);w.lathe([[.001,0],[.034,0],[.036,.005],[.037,.085],[.034,.085],[.032,.01],[.001,.01]],white,[.62,top2+.015,.29],desk,false)
 const seat=w.group(desk,.0,0,0);w.box(.44,.055,.46,graphite,[-.02,.445,0],seat,.026);w.box(.040,.46,.42,graphite,[-.255,.86,0],seat,.018).rotation.z=.10;w.box(.020,.30,.05,joint,[-.245,.58,0],seat,.008);w.cyl(.022,.022,.32,alu,[-.02,.27,0],seat,14);for(let i=0;i<5;i++){const a=i/5*TAU+.3,b=w.box(.27,.022,.032,alu,[-.02+Math.cos(a)*.13,.085,Math.sin(a)*.13],seat,.008);b.rotation.y=-a;w.ball(.026,graphite,[-.02+Math.cos(a)*.26,.03,Math.sin(a)*.26],seat,10)}bake(seat)
 const who=researcher(w,desk);bake(desk)
 w.lamp(ICE,2.4,[D+.7,1.35,.55],2.6);w.lamp(0xffd6a4,2.2,[O+.35,1.45,.95],1.9);w.lamp(0xd6e4ff,2.6,[A+.75,1.15,1.25],2.1)
 cold(w,[3.4,1.1],[O,.55,.55],`a=.8*smoothstep(.34,.78,n)*exp(-max(y,0.)*5.)*smoothstep(-.01,.05,y)*(1.-smoothstep(.5,1.5,abs(x-(${f(O)}))))+.5*smoothstep(.30,.75,n)*exp(-pow((x-(${f(O)}))/(.13+.6*max(0.,.38-y)),2.))*smoothstep(.45,.2,y)*smoothstep(0.,.08,y);`,.6,2,glow,2.2)
 shade(w,new THREE.PlaneGeometry(1.3,1.3),`float d=length(q-.5)*2.;o=vec4(${gl(ICE)}*(.42+.06*sin(t*.7))*exp(-d*d*8.)*smoothstep(1.,.6,d),1.);`,[O,.455,-.28],{kind:'light',order:-2})
 w.motes(40,{box:[9,2.2,1.6],center:[0,1.2,.3],size:.010,color:0xcfe2ff,power:1.2,flow:[.012,-.02,0],opacity:.5})
 return(t:number)=>{who.head.rotation.set(.05*Math.sin(t*.31),-.10+.16*Math.sin(t*.23),-.05+.05*Math.sin(t*.41));who.body.scale.y=1+.004*Math.sin(t*1.5)}
}
export default {
 kind:'theme',id:'quantum-computer',title:'Quantum computer',
 create:(ctx:ArtworkContext)=>ctx.mode==='front'?createWorld(ctx,look,hero(paleness(ctx))):createWorld(ctx,{...look,camera:{pos:[1.1,1.42,13],target:[0,.955,0],fov:10.15,drift:.28},sun:{dir:[-.8,1.2,1.1],color:0xf4f2ff,power:2.2,area:5.4},ambient:.7,print:{keep:[90,99],air:0,patch:[.5,.42,.78,.9]}},lab(paleness(ctx)))
} satisfies ThemeAsset
