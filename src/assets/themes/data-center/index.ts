import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { dataTexture } from '../../kit/surface.ts'
import { clamp, hash, mixRGB, noise, rgb, smooth, TAU, type RGB } from '../../kit/noise.ts'

/** One metre is one unit. Graphite and cool white carry the room; azure is the only colour, and it means "alive". */
const COOL=0xe4edfb,AZURE=0x1f8bff
const look:Look={
 sky:{top:0xa6aeba,horizon:0xe6e8ec,ground:0x4e535b,power:.95},
 sun:{dir:[-1.25,1.5,1.9],color:0xf3f6ff,power:2.5,area:4.4},ambient:.7,
 camera:{pos:[0,1.4,2.6],target:[0,1.4,-2],fov:78.4,drift:.07},
 exposure:1.0,bloom:.5,bloomThreshold:1.2,tilt:0,saturation:.96,contrast:1.06,shadowTint:0x7c8085,lightTint:0x80838a,
 // The aisle is its own silhouette; only the polished floor thins out, and says so itself.
 print:{keep:[900,999],air:0,patch:[.6,.5,.76,.9]}
}
/** Ink that thins out like a wash along a ragged, unhurried edge. */
const INK=/* glsl */`float inkH(vec2 v){vec3 k=fract(vec3(v.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}float inkN(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(inkH(i),inkH(i+vec2(1,0)),f.x),mix(inkH(i+vec2(0,1)),inkH(i+vec2(1,1)),f.x),f.y);}
float soft(vec2 v){return 1.-smoothstep(.30,1.,length(v)+(inkN(v*3.1+7.)-.5)*.30+(inkN(v*9.)-.5)*.10);}
`
/** Print the surfaces under `root` only as far as `keep` says (GLSL, 0..1): p is the world point, q its place in the printed area, 0..1. The rest stays bare stock. */
function ink<T extends THREE.Object3D>(root:T,keep:string):T{const made=new Map<THREE.Material,THREE.Material>();root.traverse(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material)||o.material instanceof THREE.ShaderMaterial)return;const from=o.material as THREE.Material;let to=made.get(from);if(!to){to=from.clone();const before=from.onBeforeCompile,key=from.customProgramCacheKey();to.onBeforeCompile=(x,r)=>{before.call(from,x,r);x.vertexShader='varying vec3 inkP,inkQ;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 inkW=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ninkW=instanceMatrix*inkW;\n#endif\ninkP=(modelMatrix*inkW).xyz;inkQ=gl_Position.xyw;');x.fragmentShader='varying vec3 inkP,inkQ;\n'+INK+x.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>\n{vec3 p=inkP;vec2 q=inkQ.xy/inkQ.z*.5+.5;gl_FragColor.a*=clamp(${keep},0.,1.);}`)};to.customProgramCacheKey=()=>'ink:'+keep+key;made.set(from,to)}o.material=to});return root}
/** Light laid over a surface: adds colour, never ink. `body` sets vec3 c from uv q and world point W at time t. */
function light(w:World,geo:THREE.BufferGeometry,body:string,o:{pos?:V3;rot?:V3;parent?:THREE.Object3D;uniforms?:Record<string,{value:unknown}>;order?:number}={}){
 const t={value:0};w.clocks.push(t);const types=Object.entries(o.uniforms??{}).map(([k,v])=>`uniform ${v.value instanceof THREE.Texture?'sampler2D':v.value instanceof THREE.Color?'vec3':'float'} ${k};`).join('')
 const id=!!geo.getAttribute('aId'),m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{t,...o.uniforms},
  vertexShader:`${id?'attribute vec2 aId;':''}varying vec2 q,id;varying vec3 W;void main(){q=uv;id=${id?'aId':'vec2(0.)'};vec4 p=modelMatrix*vec4(position,1.);W=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec2 q,id;varying vec3 W;uniform float t;${types}void main(){vec3 c=vec3(0.);${body}gl_FragColor=vec4(c,1.);}`})
 const mesh=w.add(geo,m,o.pos,o.parent,o.rot);mesh.castShadow=mesh.receiveShadow=false;mesh.renderOrder=o.order??3;return mesh
}
/** Weld every rigid part under `root` into one mesh per material; groups marked `joint` keep moving. */
function weld(root:THREE.Object3D){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map<THREE.Material,THREE.Mesh[]>()
 const walk=(o:THREE.Object3D)=>{if(o!==root&&o.userData.joint)return;if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&o.material instanceof THREE.MeshPhysicalMaterial&&!o.material.transparent)sets.set(o.material,[...(sets.get(o.material)??[]),o]);for(const c of o.children)walk(c)};walk(root)
 for(const [mat,list] of sets){if(list.length<2)continue;const parts=list.map(m=>{const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()) as THREE.BufferGeometry;for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld))}),merged=mergeGeometries(parts);for(const g of parts)g.dispose();for(const m of list){m.removeFromParent();m.geometry.dispose()}const m=new THREE.Mesh(merged,mat);m.castShadow=list.some(o=>o.castShadow);m.receiveShadow=true;root.add(m)}
 return root
}
/** Flat rectangles in one mesh, each with its own quarter of the rack atlas; aId = place in the row, phase. */
type Quad={o:V3;u:V3;v:V3;k:number;id:number;phase:number}
function quads(list:readonly Quad[]){
 const P:number[]=[],N:number[]=[],U:number[]=[],D:number[]=[],I:number[]=[],a=new THREE.Vector3(),b=new THREE.Vector3()
 list.forEach((q,i)=>{a.set(...q.u);b.set(...q.v);const n=a.clone().cross(b).normalize();for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]] as const){P.push(q.o[0]+q.u[0]*s+q.v[0]*t,q.o[1]+q.u[1]*s+q.v[1]*t,q.o[2]+q.u[2]*s+q.v[2]*t);N.push(n.x,n.y,n.z);U.push((q.k+.004+.992*s)/4,t);D.push(q.id,q.phase)}I.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)})
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aId',new THREE.Float32BufferAttribute(D,2));g.setIndex(I);return g
}
/** Four rack fillings, painted once: what stands behind the door, and the map of its lights (accent, white, phase). Units of 44.5 mm, 47 to a rack. */
const FILL=['ccccccncccccccncccccc--','ssssncccccccncsssscc-','nccccccccccncccccccccc-','ccssssncccccccssssncc'] as const
const TALL:Record<string,number>={c:2,s:3,n:1,'-':1}
function racks(w:World){
 const W=w.mobile?512:1024,H=w.mobile?640:1280,slots=FILL.map(f=>{const at:{c:string;y:number;h:number;i:number}[]=[];let y=0;for(const [i,c] of [...f].entries()){at.push({c,y,h:TALL[c]!,i});y+=TALL[c]!}return at.map(s=>({...s,y:s.y/y,h:s.h/y,n:y}))})
 const face=new Uint8Array(W*H*4),lamp=new Uint8Array(W*H*4),put=(d:Uint8Array,k:number,c:readonly number[])=>{for(let i=0;i<3;i++)d[k+i]=clamp(c[i]!)*255;d[k+3]=255}
 const box=(x:number,y:number,cx:number,cy:number,rx:number,ry:number,e=.002)=>(1-smooth(rx-e,rx+e,Math.abs(x-cx)))*(1-smooth(ry-e,ry+e,Math.abs(y-cy)))
 for(let j=0;j<H;j++){const v=(j+.5)/H,at=slots.map(s=>s.find(o=>v>=o.y&&v<o.y+o.h)??s[s.length-1]!)
  for(let i=0;i<W;i++){const r=(i+.5)/W*4,k=Math.floor(r),x=(r-k)*.56,o=at[k]!,U=.0445,h=o.h*o.n*U,y=(v-o.y)/o.h*h,q=(j*W+i)*4,g=hash(o.i,k,3)
   let c:RGB=[.090,.096,.106],a=0,b=0,ph=0;const inside=box(x,y,.28,h/2,.262,h/2-.0035,.0012)
   if(o.c!=='-'){c=mixRGB(c,[.180+.02*g,.189+.02*g,.204+.02*g],inside);c=mixRGB(c,[.30,.33,.37],inside*box(x,y,.28,h-.007,.262,.0012,.001)*.8)
    if(o.c==='c'){const vx=((x/.011)%1+1)%1,vy=((y/.011)%1+1)%1,f=box(x,y,.245,h/2,.165,h/2-.014,.004)*(1-smooth(.26,.40,Math.hypot(vx-.5,vy-.5)));c=mixRGB(c,[.045,.052,.062],f*.95);c=mixRGB(c,[.36,.40,.45],inside*(box(x,y,.040,h/2,.006,h*.28)+box(x,y,.520,h/2,.006,h*.28))*.8)
     a=box(x,y,.468,h*.62,.026,.0075);b=box(x,y,.448,h*.30,.006,.006)*(g>.3?1:0);ph=hash(o.i,k,8)}
    else if(o.c==='s'){const n=8,s=(x-.05)/(.46/n),m=Math.floor(s),t=(s-m)*(.46/n);if(m>=0&&m<n){const cell=box(t,y,.0288,h/2,.0235,h/2-.012);c=mixRGB(c,[.10,.115,.135],cell);c=mixRGB(c,[.27,.30,.34],box(t,y,.0288,h*.70,.017,.018)*.9);a=box(t,y,.0288,h*.24,.014,.0065);ph=hash(m,o.i,k)}}
    else{const n=16,s=(x-.05)/(.40/n),m=Math.floor(s),t=(s-m)*(.40/n);if(m>=0&&m<n){c=mixRGB(c,[.03,.035,.042],box(t,y,.0125,h*.42,.0085,.010));b=box(t,y,.0125,h*.80,.0070,.0042)*(hash(m,o.i,k+5)>.22?1:0);ph=hash(m>>2,o.i,k+9)}a=box(x,y,.492,h*.5,.018,.007)}}
   c=c.map(z=>z*(1+.03*noise(x*60,v*160,2))) as unknown as RGB;put(face,q,c);put(lamp,q,[a,b,ph*Math.max(a,b)])}}
 return{face:dataTexture(face,W,H,true),lamp:dataTexture(lamp,W,H)}
}
/** Status lights: a slow wave of breath walks along the row, every machine keeps a little rhythm of its own. */
const LEDS=`vec3 m=texture2D(map,q).rgb;float n=max(m.r,m.g),h=m.b/max(n,.002),wave=pow(.5+.5*cos(id.x*.52-t*.85+id.y),2.4),own=.5+.5*sin(t*(.5+1.3*h)+h*47.);c=(A*m.r+C*m.g*.75)*(.34+1.5*wave+.34*own)*k;`
function palette(w:World){return{
 shell:w.mat(0x50555d,{roughness:.40,metalness:.72}),dark:w.mat(0x15171a,{roughness:.5,metalness:.3,envMapIntensity:.35}),inner:w.mat(0x25282d,{roughness:.36,metalness:.5,envMapIntensity:.30}),
 alu:w.mat(0xc9d0d8,{roughness:.30,metalness:.9}),steel:w.mat(0x8c96a2,{roughness:.32,metalness:.9}),pane:w.mat(0x1c1f25,{roughness:.12,metalness:.2,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.30}),
 line:w.mat(COOL,{glow:3.6}),accent:w.mat(AZURE,{roughness:.32,clearcoat:.6,clearcoatRoughness:.2}),white:w.mat(0xe6ebf0,{roughness:.5}),grey:w.mat(0x9aa5b2,{roughness:.55})}}
type P=ReturnType<typeof palette>
/** A line of light loses its glare in the floor. */
const dim=(w:World,p:P,o:THREE.Object3D)=>{if(o instanceof THREE.Mesh&&o.material===p.line)o.material=w.mat(COOL,{glow:1.25})}
/** Aisle number on a small plate: strokes only, 0..1 box. */
const plate=(w:World,n:number)=>w.paint(96,96,(u,v)=>{const x=(u-.5)*2,y=(v-.5)*2,line=(ax:number,ay:number,bx:number,by:number)=>{const px=x-ax,py=y-ay,dx=bx-ax,dy=by-ay,h=clamp((px*dx+py*dy)/(dx*dx+dy*dy));return Math.hypot(px-dx*h,py-dy*h)},zero=Math.abs(Math.hypot(x+.34,Math.max(0,Math.abs(y)-.18))-.20),d=Math.min(zero,...(n===1?[line(.36,.38,.36,-.38),line(.36,.38,.22,.26)]:[line(.18,.38,.52,.38),line(.52,.38,.52,0),line(.52,0,.18,0),line(.18,0,.18,-.38),line(.18,-.38,.52,-.38)])),e=Math.min(1-Math.abs(x),1-Math.abs(y));return mixRGB(mixRGB(rgb(0x2a313b),rgb(0xeaf1fa),1-smooth(.045,.085,d)),rgb(0x8f9baa),1-smooth(.03,.06,e))})
/** Hero: the cold aisle seen through its open gate, everything running to one lit door. */
function aisle(w:World){
 const p=palette(w),tex=racks(w),A=.80,H=2.28,T=2.98,N=14,B=.6,L=N*B,S=w.group(),both=[-1,1] as const,E=.33
 const row=(f:(o:THREE.Object3D,z:number,s:number,i:number)=>void)=>(o:THREE.Object3D,i:number)=>{const s=i&1?1:-1,k=i>>1;f(o,-(k+.5)*B,s,k)}
 w.scatter(N*2,new RoundedBoxGeometry(E-.02,H-.10,B-.008,w.mobile?1:2,.010),p.inner,row((o,z,s)=>{o.position.set(s*(A+.02+(E-.02)/2),(H-.10)/2+.10,z)}),S)
 w.scatter(N*2,new RoundedBoxGeometry(.024,H-.15,B-.036,w.mobile?1:2,.008),p.inner,row((o,z,s)=>{o.position.set(s*(A+.012),(H-.15)/2+.125,z)}),S)
 const list:Quad[]=[];for(let i=0;i<N;i++)for(const s of both)list.push({o:[s*(A-.0015),.16,-(i+.5)*B-s*.25],u:[0,0,s*.50],v:[0,H-.22,0],k:Math.floor(hash(i,s+2,6)*3.999),id:i,phase:s*.35})
 const faces=w.add(quads(list),w.mat(0xffffff,{map:tex.face,roughness:.6,metalness:.2,envMapIntensity:.25}),[0,0,0],S);faces.castShadow=false
 light(w,quads(list.map(q=>({...q,o:[q.o[0]*.9975,q.o[1],q.o[2]]}))),LEDS,{parent:S,uniforms:{map:{value:tex.lamp},A:{value:new THREE.Color(0x3d9dff)},C:{value:new THREE.Color(COOL)},k:{value:3.4}}})
 // Handles: one slim upright per door, all on one line to the vanishing point
 w.scatter(N*2,new RoundedBoxGeometry(.016,.44,.014,1,.005),p.alu,row((o,z,s)=>{o.position.set(s*(A-.010),1.16,z+B*.44)}),S)
 for(const s of both){
  w.box(E-.05,.10,L,p.dark,[s*(A+.05+(E-.05)/2),.05,-L/2],S,.004);w.box(.016,.026,L,p.line,[s*(A+.018),.052,-L/2],S,.004).castShadow=false
  // Glazed containment above the cabinets, mullions on the cabinet joints
  w.box(.02,T-H,L,p.pane,[s*(A+.02),(T+H)/2,-L/2],S,.004);w.box(.05,.035,L,p.inner,[s*(A+.01),H+.006,-L/2],S,.008)
  w.box(.035,.022,L,p.line,[s*(A-.055),T-.018,-L/2],S,.004).castShadow=false
  // End panel, number plate, gate post
  w.box(E,H-.006,.034,p.shell,[s*(A+.03+E/2),H/2,.018],S,.009);w.box(E-.075,1.16,.004,p.dark,[s*(A+.03+E/2),.80,.0350],S,.002)
  w.scatter(9,new RoundedBoxGeometry(.0165,1.13,.020,2,.007),p.shell,(o,i)=>{o.position.set(s*(A+.03+E/2)+(i-4)*.0268,.80,.044)},S)
  w.add(new THREE.PlaneGeometry(.17,.17),w.mat(0xffffff,{map:plate(w,s<0?1:2),roughness:.45}),[s*(A+.03+E/2),1.72,.0372],S).castShadow=false
  w.box(.046,T+.06,.085,p.alu,[s*(A+.006),(T+.06)/2,.030],S,.010)
 }
 w.scatter(N*2,new THREE.BoxGeometry(.03,T-H,.022),p.inner,row((o,z,s)=>{o.position.set(s*(A+.006),(T+H)/2,z-B/2)}),S)
 w.box(A*2+.06,.06,.085,p.alu,[0,T+.03,.030],S,.010);w.box(A*2+E*2+.06,.045,.09,p.shell,[0,T+.085,-.01],S,.010)
 w.box(A*2,.03,L,p.dark,[0,T+.012,-L/2],S,.004);w.scatter(N,new THREE.BoxGeometry(A*2,.035,.03),p.inner,(o,i)=>{o.position.set(0,T-.015,-(i+1)*B)},S)
 // The door at the end: two leaves of glass in front of a bright lobby
 const D=w.group(S,0,0,-L);w.box(A*2,T-H+.02,.06,p.inner,[0,(T+H)/2,0],D,.006);w.box(.05,H,.07,p.alu,[-A+.02,H/2,.02],D,.008);w.box(.05,H,.07,p.alu,[A-.02,H/2,.02],D,.008);w.box(A*2,.05,.07,p.alu,[0,H-.02,.02],D,.008)
 light(w,new THREE.PlaneGeometry(A*2,H),`float y=q.y,x=abs(q.x-.5)*2.,r=max(x,abs(y-.47)*2.05);c=mix(vec3(1.75,1.80,1.88),vec3(.60,.77,1.06),smoothstep(.18,1.02,r));c=mix(c,vec3(.50,.62,.80)*(.45+.75*exp(-x*x*5.)),smoothstep(.02,-.01,y-.47)*smoothstep(.16,.20,r));for(int i=0;i<3;i++){float e=.22+.26*float(i);c*=1.-.30*smoothstep(.022,.008,abs(r-e))*step(.0,y);}c+=vec3(.9,.97,1.05)*.9*smoothstep(.02,.006,abs(r-.74))*step(.47,y)*step(x,.70);`,{parent:D,pos:[0,H/2,-.30],order:-2})
 w.add(new THREE.PlaneGeometry(A*2.2,H*1.05),p.dark,[0,H/2,-.32],D).castShadow=false
 const leaves=both.map(s=>{const g=w.group(D,s*A*.48,0,.01);g.userData.joint=true;g.name='leaf';for(const x of [-1,1])w.box(.03,H-.08,.035,p.steel,[x*(A*.48-.018),H/2-.02,0],g,.006);for(const y of [.05,H-.09])w.box(A*.94,.035,.035,p.steel,[0,y,0],g,.006);w.box(.025,.70,.03,p.dark,[-s*(A*.48-.085),1.1,.03],g,.008);w.add(new THREE.PlaneGeometry(A*.9,.30),w.glass(0xeaf2ff,.22,{roughness:.5,envMapIntensity:.4}),[0,1.12,.004],g).castShadow=false;return weld(g)})
 // Light spilling from the four lines
 const spill=(b:string)=>`vec3 C=vec3(.66,.82,1.);float d=-W.z;${b}`
 for(const s of both)light(w,new THREE.PlaneGeometry(L,T),spill(`float y=abs(W.y),f=exp(-y*5.5),g=exp(-(${T.toFixed(2)}-y)*4.2);c=C*(f*.20+g*.16)*(.75+.25*cos(d*.45-t*.5));`),{parent:S,pos:[s*(A-.004),T/2,-L/2],rot:[0,-s*Math.PI/2,0],order:2})
 light(w,new THREE.PlaneGeometry(A*2,L),spill(`float x=${A.toFixed(2)}-abs(W.x);c=C*(exp(-x*5.)*.26);`),{parent:S,pos:[0,T-.012,-L/2],rot:[Math.PI/2,0,0],order:2})
 // Everything again, upside down, under a polished floor
 {const g=w.add(new THREE.PlaneGeometry(A*2,T),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide}),[0,T/2,.02]);g.receiveShadow=false}
 weld(S);const M=S.clone(true);M.scale.y=-1;M.traverse(o=>{if(o.name==='leaf')leaves.push(o as THREE.Group);dim(w,p,o)});M.traverse(o=>{o.castShadow=false;if(o instanceof THREE.Mesh&&(o.material as THREE.Material).transparent)o.renderOrder-=8});w.scene.add(M)
 const POOL='smoothstep(.015,.17,q.y+.03*(inkN(q*vec2(7.,5.))-.5))*(1.-smoothstep(.26,.43,abs(q.x-.593)+.05*(inkN(q*vec2(5.,9.)+3.)-.5)))';ink(M,POOL)
 const tile=w.paint(64,64,(u,v)=>{const e=Math.min(u,1-u,v,1-v);return mixRGB([.37,.39,.425],[.17,.18,.20],1-smooth(.008,.03,e))});tile.wrapS=tile.wrapT=THREE.RepeatWrapping;const F=8,K=A*2/3;tile.repeat.set(F/K,F*2/K);tile.offset.set(.5-F/K/2+.0,0)
 const floor=w.add(new THREE.PlaneGeometry(F,F*2),w.mat(0xffffff,{map:tile,roughness:.35,metalness:.1,transparent:true,envMapIntensity:.45}),[0,0,-F*2/2+1.6],w.scene,[-Math.PI/2,0,0]);floor.castShadow=false;floor.renderOrder=-1
 ink(floor,`(${POOL})*(abs(p.x)<1.12?1.:smoothstep(-1.3,-.1,p.z))*(1.-.66*pow(1.-abs(normalize(cameraPosition-p).y),2.8))`)
 light(w,new THREE.PlaneGeometry(A*2,L+.5),spill(`float x=${A.toFixed(2)}-abs(W.x);c=C*((exp(-x*6.)*.30+.05)*smoothstep(-.5,.1,d)+.42*exp(-(8.4-d)*.75)*smoothstep(0.,.35,x));`),{pos:[0,.004,-L/2+.25],rot:[-Math.PI/2,0,0],order:0})
 // Cable tray across the head of the aisle, bundles combed and dropped into both rows
 const tray=w.group(w.scene,0,3.24,-.20),R=1.20;for(const z of [-.13,.13])w.box(R*2,.055,.012,p.steel,[0,0,z],tray,.004);w.scatter(13,new THREE.BoxGeometry(.024,.014,.26),p.steel,(o,i)=>{o.position.set(-R+.06+i*(R*2-.12)/12,-.018,0)},tray)
 const lay=(n:number,mat:THREE.Material,z0:number)=>{for(let i=0;i<n;i++){const z=z0+i*.034,s=i&1?1:-1;w.tube([[-R-.0,.012,z],[-.5,.014,z],[.5,.013,z],[R,.012,z]],.015,mat,tray);void s}};lay(3,p.grey,-.10);lay(2,p.accent,.004);lay(1,p.white,.075)
 for(const s of both)for(let i=0;i<5;i++){const x=s*(A+.10+i*.045),z=-.02+.004*i;w.tube([[x-s*.22,.016,z-.06],[x-s*.07,.010,z],[x,-.09,z+.02],[x+s*.004,-.34,z+.03],[x+s*.004,-.98,z+.02]],.013,i===1||i===2?p.accent:i===4?p.white:p.grey,tray)}
 for(const x of [-.92,.92])for(const z of [-.13,.13])w.cyl(.007,.007,1.1,p.steel,[x,.52,z],tray,6);weld(tray);ink(tray,'1.-smoothstep(.885,.985,q.y)')
 w.contact(0,.10,1.5,.35,.5)
 w.lamp(COOL,6,[0,1.9,-L+1.1],7);w.lamp(COOL,2.4,[0,2.2,-2.6],5)
 w.motes(26,{box:[1.4,2.6,6],center:[0,1.5,-3.2],size:.012,color:COOL,power:1.1,flow:[.01,.02,.05],opacity:.5})
 return(t:number)=>{const k=t%26,o=.66*smooth(7,11,k)*(1-smooth(17,21,k));leaves.forEach((g,i)=>{g.position.x=(i%2?1:-1)*(A*.48+o)})}
}
/** Swept form: elliptical rings along a spline, points are [x,y,z, half width, half depth]. */
type S5=readonly [number,number,number,number,number]
function loft(w:World,pts:readonly S5[],mat:THREE.Material,parent:THREE.Object3D,ref:V3=[0,0,1],sides=16,density=4){
 const n=w.seg(pts.length*density),m=w.seg(sides),spine=new THREE.CatmullRomCurve3(pts.map(q=>new THREE.Vector3(q[0],q[1],q[2])),false,'centripetal'),size=new THREE.CatmullRomCurve3(pts.map(q=>new THREE.Vector3(q[3],q[4],0)),false,'catmullrom',.5)
 const P:number[]=[],U:number[]=[],I:number[]=[],R=new THREE.Vector3(...ref),X=new THREE.Vector3(),Y=new THREE.Vector3(),q=new THREE.Vector3()
 for(let i=0;i<=n;i++){const o=spine.getPoint(i/n),d=spine.getTangent(i/n),k=size.getPoint(i/n),a=Math.max(.0004,k.x),b=Math.max(.0004,k.y);X.crossVectors(R,d).normalize();Y.crossVectors(d,X);for(let j=0;j<=m;j++){const f=j/m*TAU;q.copy(o).addScaledVector(X,Math.cos(f)*a).addScaledVector(Y,Math.sin(f)*b);P.push(q.x,q.y,q.z);U.push(j/m,i/n);if(i<n&&j<m){const c=i*(m+1)+j;I.push(c,c+1,c+m+1,c+1,c+m+2,c+m+1)}}}
 for(const [ring,flip] of [[0,false],[n,true]] as const){const o=spine.getPoint(ring/n),k=P.length/3,c=ring*(m+1);P.push(o.x,o.y,o.z);U.push(.5,ring/n);for(let j=0;j<m;j++)flip?I.push(k,c+j,c+j+1):I.push(k,c+j+1,c+j)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals()
 const N=g.getAttribute('normal');for(let i=0;i<=n;i++){const a=i*(m+1),b=a+m;q.set(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,q.x,q.y,q.z);N.setXYZ(b,q.x,q.y,q.z)}
 return w.add(g,mat,[0,0,0],parent)
}
/** Engineer on shift, 1.74 m, facing +z, tablet in the left hand. */
function engineer(w:World,p:P){
 const g=w.group(),shirt=w.mat(0xe3e7ec,{roughness:.85,sheen:.3,sheenColor:new THREE.Color(0xffffff)}),cloth=w.mat(0x59616d,{roughness:.9,sheen:.3,sheenColor:new THREE.Color(0xaab6c6)}),skin=w.mat(0xc68d69,{roughness:.55,sheen:.25,sheenColor:new THREE.Color(0xff9a78)}),hair=w.mat(0x2b211c,{roughness:.55,grain:'metal',grainScale:2,grainDepth:.6}),shoe=w.mat(0x2a2e34,{roughness:.5})
 for(const s of [-1,1]){loft(w,[[s*.095,.055,-.075,.030,.040],[s*.096,.060,-.03,.043,.050],[s*.100,.048,.07,.047,.040],[s*.106,.036,.15,.040,.026],[s*.108,.030,.185,.018,.014]],shoe,g,[0,1,0]);w.box(.088,.018,.275,p.white,[s*.102,.010,.052],g,.008)
  loft(w,[[s*.082,.94,-.005,.090,.105],[s*.092,.74,.005,.083,.092],[s*.096,.50,.018,.062,.068],[s*.096,.34,.002,.060,.066],[s*.097,.10,-.012,.056,.066],[s*.098,.055,-.008,.059,.072]],cloth,g)}
 loft(w,[[0,.84,0,.150,.108],[0,.93,0,.168,.118],[0,1.01,0,.158,.110],[0,1.035,0,.155,.107]],cloth,g);loft(w,[[0,1.02,0,.158,.111],[0,1.045,0,.157,.110]],shoe,g)
 const top=w.group(g);loft(w,[[0,.985,0,.164,.117],[0,1.08,.004,.160,.114],[0,1.24,.008,.184,.126],[0,1.36,.000,.196,.116],[0,1.425,-.008,.160,.092],[0,1.47,-.010,.078,.066]],shirt,top,[0,0,1],22)
 for(const s of [-1,1]){const c=w.box(.062,.030,.016,shirt,[s*.036,1.462,.050],top,.006);c.rotation.set(.35,s*.55,-s*.55)}w.box(.012,.30,.004,shirt,[0,1.28,.127],top,.002).rotation.x=.02
 for(const s of [-1,1])w.tube([[s*.060,1.468,.030],[s*.054,1.38,.112],[s*.020,1.22,.142],[0,1.165,.138]],.0055,p.accent,top);w.box(.058,.078,.005,p.white,[0,1.122,.139],top,.004)
 const arm=(s:number,e:V3,h:V3)=>{loft(w,[[s*.176,1.395,-.006,.058,.060],[s*.205,1.33,-.004,.056,.060],[(s*.205+e[0])/2,(1.33+e[1])/2,e[2]*.45,.050,.052],[...e,.044,.046],[(e[0]+h[0])/2,(e[1]+h[1])/2,(e[2]+h[2])/2,.040,.041],[e[0]+(h[0]-e[0])*.88,e[1]+(h[1]-e[1])*.88,e[2]+(h[2]-e[2])*.88,.035,.035]],shirt,top,[.2,0,1])
  const d=new THREE.Vector3(h[0]-e[0],h[1]-e[1],h[2]-e[2]).normalize(),at=(k:number):V3=>[h[0]+d.x*k,h[1]+d.y*k,h[2]+d.z*k];loft(w,[[...at(-.04),.025,.021],[...at(.0),.028,.020],[...at(.035),.036,.016],[...at(.070),.034,.014],[...at(.085),.028,.010]],skin,top,[0,1,0],12);return{d,at}}
 const L=arm(1,[.222,1.115,.035],[.085,1.075,.235]);for(let i=0;i<4;i++){const q=L.at(.075);w.tube([[q[0]-i*.004,q[1]+.004,q[2]-.03+i*.018],[q[0]-.035,q[1]+.004,q[2]-.026+i*.018],[q[0]-.052,q[1]+.022,q[2]-.024+i*.018]],.0075,skin,top)}
 const R=arm(-1,[-.242,1.135,.045],[-.075,1.225,.245]);{const q=R.at(.075);w.tube([[q[0],q[1],q[2]-.012],[q[0]+.032,q[1]-.012,q[2]+.012],[q[0]+.060,q[1]-.040,q[2]+.022]],.0078,skin,top);for(let i=1;i<4;i++)w.tube([[q[0],q[1]-i*.004,q[2]-.012-i*.013],[q[0]+.026,q[1]-.012-i*.004,q[2]-.004-i*.013],[q[0]+.022,q[1]-.038,q[2]-.006-i*.012]],.0078,skin,top)}
 const pad=w.group(top,.018,1.135,.292);pad.rotation.set(-.92,.06,0);w.box(.195,.275,.011,p.dark,[0,0,0],pad,.005);const shot=w.paint(96,136,(u,v)=>{let c:RGB=rgb(0x122034);if(v>.86)c=rgb(0x1f3350);const x=(u-.08)/.84,y=(v-.42)/.38;if(x>0&&x<1&&y>0&&y<1){c=rgb(0x182a42);const f=.45+.25*Math.sin(x*7)+.12*Math.sin(x*17+1);if(y<f)c=rgb(0x2a63a8);if(Math.abs(y-f)<.035)c=rgb(0xd8ebff)}if(v<.36&&v>.06){const n=Math.floor(u*8),k=.08+.22*hash(n,3,2);if(u*8%1>.25&&v<k+.06)c=rgb(0x5fb0ff)}return c});w.add(new THREE.PlaneGeometry(.178,.255),w.mat(0xffffff,{map:shot,emissiveMap:shot,emissive:0xffffff,glow:1.5,roughness:.3}),[0,0,.0062],pad).castShadow=false
 const head=w.group(g,0,1.50,-.004);head.userData.joint=true
 loft(w,[[0,-.07,-.010,.054,.056],[0,.0,.000,.050,.052],[0,.045,.004,.050,.054]],skin,head);loft(w,[[0,.022,.030,.020,.024],[0,.040,.024,.048,.056],[0,.075,.012,.064,.080],[0,.130,.006,.0725,.0915],[0,.185,.000,.0715,.0900],[0,.228,-.006,.050,.066],[0,.247,-.010,.012,.018]],skin,head,[0,0,1],22)
 loft(w,[[0,.070,-.062,.048,.030],[0,.110,-.040,.0735,.060],[0,.160,-.022,.0785,.080],[0,.205,-.012,.0770,.0925],[0,.244,-.010,.060,.078],[0,.268,-.012,.020,.030]],hair,head,[0,0,1],22);const fringe=loft(w,[[-.066,.196,.036,.012,.020],[-.030,.222,.070,.018,.022],[.024,.226,.074,.018,.022],[.066,.198,.036,.012,.020]],hair,head,[0,1,0]);fringe.position.y=-.004
 loft(w,[[0,.150,.094,.006,.006],[0,.122,.108,.010,.012],[0,.108,.104,.011,.008]],skin,head);for(const s of [-1,1]){w.ball(.0085,shoe,[s*.029,.137,.0885],head,10);w.box(.026,.0045,.006,hair,[s*.030,.155,.090],head,.002).rotation.z=-s*.10;loft(w,[[s*.073,.110,-.002,.006,.012],[s*.077,.132,-.006,.007,.018],[s*.074,.152,-.004,.005,.012]],skin,head)}
 w.box(.030,.0040,.005,w.mat(0x9a5a48,{roughness:.6}),[0,.078,.0915],head,.0018)
 weld(top);weld(head);weld(g);return{g,head,top}
}
/** Wide: the row from its own aisle. One cabinet stands open, coolant runs overhead, the shift lead reads the numbers. */
function row(w:World){
 const p=palette(w),tex=racks(w),B=.6,H=2.2,S=w.group(),OPEN=-3,skip=new Set([OPEN,4,5]),ids=Array.from({length:18},(_,i)=>i-9),shut=ids.filter(i=>!skip.has(i)),X=(i:number)=>(i+.5)*B
 w.scatter(shut.length,new RoundedBoxGeometry(B-.008,H-.10,.90,w.mobile?1:2,.010),p.shell,(o,n)=>{o.position.set(X(shut[n]!),(H-.10)/2+.10,-.47)},S)
 w.scatter(shut.length,new RoundedBoxGeometry(B-.030,H-.15,.030,w.mobile?1:2,.009),p.inner,(o,n)=>{o.position.set(X(shut[n]!),(H-.15)/2+.125,-.005)},S)
 const list:Quad[]=shut.map(i=>({o:[X(i)-.26,.155,.0115],u:[.50,0,0],v:[0,H-.21,0],k:Math.floor(hash(i,5,6)*3.999),id:i,phase:0}));list.push({o:[X(OPEN)-.245,.17,-.13],u:[.49,0,0],v:[0,H-.27,0],k:3,id:OPEN,phase:0})
 w.add(quads(list),w.mat(0xffffff,{map:tex.face,roughness:.55,metalness:.25,envMapIntensity:.5}),[0,0,0],S).castShadow=false
 light(w,quads(list.map(q=>({...q,o:[q.o[0],q.o[1],q.o[2]+.002]}))),LEDS,{parent:S,uniforms:{map:{value:tex.lamp},A:{value:new THREE.Color(0x3d9dff)},C:{value:new THREE.Color(COOL)},k:{value:3.2}}})
 w.scatter(shut.length,new RoundedBoxGeometry(.018,.46,.022,2,.007),p.alu,(o,n)=>{o.position.set(X(shut[n]!)+.264,1.15,.022)},S)
 w.box(18*B,.10,.80,p.dark,[0,.05,-.46],S,.004);w.box(18*B-.1,.024,.014,p.line,[0,.070,-.055],S,.004).castShadow=false;for(const s of [-1,1])w.box(.035,H-.0,.93,p.shell,[s*(9*B+.018),H/2,-.46],S,.010)
 // The open cabinet
 {const x=X(OPEN);for(const s of [-1,1]){w.box(.035,H-.10,.90,p.shell,[x+s*(B/2-.020),(H-.10)/2+.10,-.47],S,.008);w.box(.022,H-.22,.03,p.alu,[x+s*.262,H/2+.02,-.115],S,.005);w.box(.008,H-.30,.010,p.line,[x+s*.279,H/2+.02,-.045],S,.003).castShadow=false}
  for(const y of [.115,H-.015])w.box(B-.01,.03,.90,p.shell,[x,y,-.47],S,.008);w.box(B-.03,H-.12,.02,p.dark,[x,H/2,-.90],S,.004)
  const d=w.group(S,x-B/2+.012,0,.0);d.rotation.y=-2.05;w.box(B-.03,.045,.030,p.inner,[(B-.03)/2,.148,0],d,.008);w.box(B-.03,.045,.030,p.inner,[(B-.03)/2,H-.048,0],d,.008);for(const s of [0,1])w.box(.045,H-.15,.030,p.inner,[.022+s*(B-.075),H/2+.05,0],d,.008);const mesh=w.add(new THREE.PlaneGeometry(B-.10,H-.22),w.mat(0x3a4048,{roughness:.85,metalness:.3,transparent:true,opacity:.72,side:THREE.DoubleSide}),[(B-.03)/2,H/2+.05,0],d);mesh.castShadow=false;w.box(.018,.46,.022,p.alu,[B-.055,1.15,-.028],d,.007)}
 // One node drawn out on its rails: cold plates, coolant loop, memory
 const sled=w.group(S,X(OPEN),1.02,.26);sled.userData.joint=true;w.box(.445,.012,.72,p.steel,[0,-.030,-.02],sled,.004);for(const s of [-1,1]){w.box(.010,.060,.72,p.steel,[s*.222,0,-.02],sled,.003);w.box(.014,.022,.60,p.alu,[s*.236,-.01,-.34],sled,.004)}w.box(.470,.078,.016,p.inner,[0,.002,.345],sled,.005);w.box(.10,.012,.02,p.alu,[-.15,.0,.358],sled,.004);w.box(.055,.010,.006,p.line,[.16,.012,.355],sled,.002).castShadow=false
 w.scatter(2,new RoundedBoxGeometry(.105,.034,.105,2,.008),p.alu,(o,i)=>{o.position.set(i?.10:-.10,.004,.08)},sled);w.scatter(16,new THREE.BoxGeometry(.006,.036,.15),p.dark,(o,i)=>{o.position.set((i&1?1:-1)*.10+((i>>1)-3.5)*.011+(i&1?.078:-.078)*0,.003,-.10)},sled);w.scatter(20,new THREE.BoxGeometry(.18,.028,.005),p.steel,(o,i)=>{o.position.set(i<10?-.105:.105,.0,-.20-(i%10)*.013)},sled)
 for(const s of [-1,1])w.tube([[s*.12,.028,.08],[s*.12,.052,.02],[s*.165,.050,-.10],[s*.175,.042,-.30],[s*.175,.040,-.60]],.010,p.accent,sled);w.tube([[-.08,.028,.08],[-.05,.056,.09],[.05,.056,.09],[.08,.028,.08]],.010,p.accent,sled);weld(sled)
 // Coolant distribution: a white cabinet, two mains along the row, a pair of drops for every cabinet
 const cx=X(4)+B/2,C=w.group(S,cx,0,0);const cab=w.mat(0xc4cad2,{roughness:.42,clearcoat:.4,clearcoatRoughness:.3});w.box(B*2-.012,H-.09,.92,cab,[0,H/2+.045,-.46],C,.016);w.box(.006,H-.13,.004,p.dark,[.015,H/2+.045,.0012],C,.001);w.scatter(9,new RoundedBoxGeometry(.44,.013,.012,1,.004),p.steel,(o,i)=>{o.position.set(-.29,.24+i*.034,.002)},C);w.box(.02,.30,.03,p.alu,[-.045,1.10,.018],C,.008);w.box(B*2-.012,.020,.008,p.accent,[0,H-.10,.003],C,.003)
 // Glazed bay: plate exchanger, two pumps and their loop
 {const wx=.31,g=w.group(C,wx,0,.004);w.box(.46,1.66,.006,p.dark,[0,1.10,0],g,.003);for(const x of [-.232,.232])w.box(.014,1.69,.034,p.alu,[x,1.10,.006],g,.005);for(const y of [.262,1.938])w.box(.478,.014,.034,p.alu,[0,y,.006],g,.005);w.box(.40,.010,.012,p.line,[0,1.915,.010],g,.003).castShadow=false
  w.scatter(11,new RoundedBoxGeometry(.014,.46,.020,1,.005),p.steel,(o,i)=>{o.position.set(-.075+i*.0195,1.50,.012)},g);w.box(.24,.03,.022,p.alu,[.022,1.745,.012],g,.006);w.box(.24,.03,.022,p.alu,[.022,1.255,.012],g,.006)
  for(const y of [.86,.52]){w.add(new THREE.CylinderGeometry(.078,.078,.022,w.seg(28)),p.alu,[.03,y,.014],g,[Math.PI/2,0,0]);w.add(new THREE.CylinderGeometry(.050,.050,.030,w.seg(24)),p.inner,[.03,y,.014],g,[Math.PI/2,0,0]);w.tube([[-.17,y,.016],[-.12,y,.016],[-.05,y,.016]],.0135,p.accent,g);w.box(.05,.022,.02,p.steel,[.135,y,.014],g,.005)}
  w.tube([[-.17,.44,.016],[-.17,.9,.016],[-.17,1.60,.016],[-.17,1.80,.016],[-.12,1.835,.016],[.0,1.835,.016]],.0135,p.accent,g);w.tube([[.17,.44,.016],[.17,.9,.016],[.17,1.12,.016],[.13,1.16,.016],[.02,1.17,.016],[.02,1.25,.016]],.0135,p.steel,g)
  w.add(new THREE.PlaneGeometry(.45,1.66),w.glass(0xdfe9f5,.10,{envMapIntensity:.8}),[0,1.10,.034],g).castShadow=false}
 const panel=w.paint(192,128,(u,v)=>{let c:RGB=mixRGB(rgb(0x0f1a2a),rgb(0x162a44),v);const ring=(x:number,y:number,k:number)=>{const dx=(u-x)*1.5,dy=v-y,d=Math.hypot(dx,dy),a=(Math.atan2(dx,-dy)/TAU+.5);if(Math.abs(d-.17)<.022)c=a<k?rgb(0x4fa8ff):rgb(0x29405c)};ring(.20,.62,.66);ring(.50,.62,.48);if(u>.68&&u<.95&&v>.44&&v<.80){const i=Math.floor((v-.44)/.09),y=((v-.44)/.09)%1;if(y>.35&&y<.7)c=u-.68<.27*(.4+.5*hash(i,4,1))?rgb(0xcfe4ff):rgb(0x29405c)}if(v>.10&&v<.32&&u>.06&&u<.95){const f=.21+.05*Math.sin(u*14)+.02*Math.sin(u*33);if(Math.abs(v-f)<.012)c=rgb(0xeaf4ff);else if(v<f)c=rgb(0x1d4a80)}return c})
 w.box(.40,.27,.018,p.dark,[-.29,1.62,.006],C,.008);w.add(new THREE.PlaneGeometry(.375,.25),w.mat(0xffffff,{map:panel,emissiveMap:panel,emissive:0xffffff,glow:1.35,roughness:.25}),[-.29,1.62,.0165],C).castShadow=false
 const gauge=(x:number)=>{w.add(new THREE.CylinderGeometry(.050,.050,.03,w.seg(28)),p.alu,[x,1.30,.012],C,[Math.PI/2,0,0]);w.add(new THREE.CylinderGeometry(.042,.042,.032,w.seg(28)),p.white,[x,1.30,.013],C,[Math.PI/2,0,0]);const n=w.group(C,x,1.30,.031);n.userData.joint=true;w.box(.005,.032,.003,p.dark,[0,.012,0],n,.001).castShadow=false;return n},needles=[gauge(-.36),gauge(-.21)]
 const Y=2.42,Z=2.575,zs=-.20,zr=-.40,main=(y:number,z:number,m:THREE.Material)=>{w.add(new THREE.CylinderGeometry(.048,.048,10.2,w.seg(20)),m,[0,y,z],S,[0,0,Math.PI/2]);for(const s of [-1,1])w.add(new THREE.SphereGeometry(.048,w.seg(16),w.seg(10)),m,[s*5.1,y,z],S)};main(Y,zs,p.accent);main(Z,zr,p.steel)
 w.scatter(18,new THREE.CylinderGeometry(.064,.064,.034,w.seg(20)),p.alu,(o,i)=>{o.position.set(-4.8+(i>>1)*1.2,i&1?Z:Y,i&1?zr:zs);o.rotation.z=Math.PI/2},S)
 const fed=ids.filter(i=>i!==4&&i!==5);w.scatter(fed.length,new THREE.CylinderGeometry(.017,.017,Y-H+.02,w.seg(10)),p.accent,(o,n)=>{o.position.set(X(fed[n]!)-.07,(Y+H)/2-.02,zs)},S);w.scatter(fed.length,new THREE.CylinderGeometry(.017,.017,Z-H+.02,w.seg(10)),p.steel,(o,n)=>{o.position.set(X(fed[n]!)+.07,(Z+H)/2-.02,zr)},S);w.scatter(fed.length,new RoundedBoxGeometry(.052,.034,.052,2,.008),p.alu,(o,n)=>{o.position.set(X(fed[n]!)-.07,H+.12,zs)},S);w.scatter(fed.length,new THREE.CylinderGeometry(.030,.034,.030,w.seg(14)),p.dark,(o,n)=>{o.position.set(X(fed[n]!)-.07,H+.010,zs)},S)
 for(const [x,y,z,m] of [[-.30,Y,zs,p.accent],[.30,Z,zr,p.steel]] as const){w.add(new THREE.CylinderGeometry(.048,.048,y-H+.02,w.seg(20)),m,[cx+x,(y+H)/2,z],S);w.add(new THREE.CylinderGeometry(.072,.072,.03,w.seg(20)),p.alu,[cx+x,H+.02,z],S);w.torus(.055,.008,p.alu,[cx+x,H+.11,z+.075],S)}
 light(w,new THREE.CylinderGeometry(.0495,.0495,10.2,w.seg(20),1,true),`float f=fract(W.x*.22+t*.075),g=smoothstep(.0,.35,f)*smoothstep(1.,.45,f);c=vec3(.03,.20,.55)*g*g*(.35+.65*smoothstep(${(Y-.05).toFixed(2)},${(Y+.05).toFixed(2)},W.y));`,{parent:S,pos:[0,Y,zs],rot:[0,0,Math.PI/2]})
 // Ladder tray with its combed bundle
 const tray=w.group(w.scene,0,2.80,-.58),R=5.28;for(const z of [-.14,.14])w.box(R*2,.036,.012,p.steel,[0,0,z],tray,.004);w.scatter(35,new THREE.BoxGeometry(.022,.012,.28),p.steel,(o,i)=>{o.position.set(-R+.08+i*(R*2-.16)/34,-.018,0)},tray);for(let i=0;i<9;i++)w.add(new THREE.CylinderGeometry(.021,.021,R*2-.1-(i>4?.5:0),w.seg(8)),i===5||i===6?p.accent:i%3===1?p.white:p.grey,[0,i>4?.052:.014,(i>4?.084:.105)-(i>4?i-5:i)*.044],tray,[0,0,Math.PI/2]);w.scatter(fed.length*3,new THREE.CylinderGeometry(.0085,.0085,.62,w.seg(6)),p.grey,(o,i)=>{const n=i%3;o.position.set(X(fed[Math.floor(i/3)]!)-.19+n*.024,-.31,.02)},tray);for(const x of [-4.2,-1.4,1.4,4.2])for(const z of [-.15,.15])w.cyl(.007,.007,1.2,p.steel,[x,.58,z],tray,6);weld(tray);ink(tray,'1.-smoothstep(.80,.90,q.y)')
 weld(C);weld(S);const M=S.clone(true);M.scale.y=-1;M.traverse(o=>{dim(w,p,o);o.castShadow=false;if(o instanceof THREE.Mesh&&(o.material as THREE.Material).transparent)o.renderOrder-=8});w.scene.add(M)
 // Service trolley waiting at the end of the row
 const cart=w.group(w.scene,-4.15,0,.92);cart.rotation.y=.22;for(const [x,z] of [[-.38,-.22],[.38,-.22],[-.38,.22],[.38,.22]] as const){w.cyl(.014,.014,.86,p.alu,[x,.50,z],cart,10);w.add(new THREE.CylinderGeometry(.040,.040,.026,w.seg(18)),p.dark,[x,.042,z],cart,[Math.PI/2,0,0])}for(const y of [.30,.90])w.box(.84,.026,.52,p.white,[0,y,0],cart,.010);w.tube([[-.38,.92,-.22],[-.44,1.02,-.22],[-.46,1.05,0],[-.44,1.02,.22],[-.38,.92,.22]],.012,p.alu,cart)
 w.box(.46,.085,.40,p.inner,[.10,.36,0],cart,.010);w.box(.44,.004,.36,p.steel,[.10,.405,0],cart,.002);const lap=w.group(cart,.02,.915,-.02);lap.rotation.y=-.30;w.box(.34,.014,.24,p.alu,[0,.008,.04],lap,.005);w.box(.29,.002,.12,p.dark,[0,.016,.02],lap,.001);const lid=w.group(lap,0,.014,-.08);lid.rotation.x=-.28;w.box(.34,.22,.010,p.alu,[0,.11,0],lid,.005);w.add(new THREE.PlaneGeometry(.32,.20),w.mat(0xffffff,{map:panel,emissiveMap:panel,emissive:0xffffff,glow:1.2,roughness:.3}),[0,.112,.0056],lid).castShadow=false;w.torus(.075,.016,p.accent,[-.27,.335,.05],cart).rotation.x=Math.PI/2;w.torus(.075,.016,p.accent,[-.27,.365,.05],cart).rotation.x=Math.PI/2;weld(cart);w.contact(-4.15,.92,.62,.42,.5)
 const man=engineer(w,p);man.g.position.set(-.66,0,.74);man.g.rotation.y=-.95;w.contact(-.66,.76,.34,.26,.6)
 const POOL='smoothstep(.015,.125,q.y+.02*(inkN(q*vec2(12.,5.))-.5))*(1.-smoothstep(.37,.48,abs(q.x-.5)+.03*(inkN(q*vec2(9.,6.)+3.)-.5)))';ink(M,POOL)
 const tile=w.paint(64,64,(u,v)=>{const e=Math.min(u,1-u,v,1-v);return mixRGB([.44,.46,.50],[.24,.255,.28],1-smooth(.008,.03,e))});tile.wrapS=tile.wrapT=THREE.RepeatWrapping;tile.repeat.set(16/B,6/B);tile.offset.set(.333,0)
 const floor=w.add(new THREE.PlaneGeometry(16,6),w.mat(0xffffff,{map:tile,roughness:.35,metalness:.1,transparent:true,envMapIntensity:.5}),[0,0,.6],w.scene,[-Math.PI/2,0,0]);floor.castShadow=false;floor.renderOrder=-1;ink(floor,`(${POOL})*.80*smoothstep(-1.3,-.6,p.z)`)
 light(w,new THREE.PlaneGeometry(10.8,1.6),`float z=W.z+.02;c=vec3(.66,.82,1.)*.34*exp(-max(z,0.)*2.6)*smoothstep(-.1,.02,z)*smoothstep(5.4,4.6,abs(W.x));`,{pos:[0,.004,.7],rot:[-Math.PI/2,0,0],order:0})
 w.contact(0,.05,5.9,.30,.45);w.lamp(COOL,.55,[X(OPEN),1.5,.42],1.8);w.lamp(0x9fd0ff,.35,[-.92,1.32,1.0],1.0);w.lamp(COOL,5,[cx,2.3,2.2],5)
 w.motes(30,{box:[11,2.4,2],center:[0,1.4,.9],size:.012,color:COOL,power:1,flow:[.03,.01,0],opacity:.4})
 return(t:number)=>{man.head.rotation.set(.34+.05*Math.sin(t*.31)-.22*smooth(.55,.9,Math.sin(t*.23)),.10*Math.sin(t*.27)+.28*smooth(.55,.9,Math.sin(t*.23)),0);man.top.scale.set(1,1+.0035*Math.sin(t*1.5),1+.010*Math.sin(t*1.5));man.g.rotation.y=-.95+.02*Math.sin(t*.4);needles.forEach((n,i)=>{n.rotation.z=.6-i*.9+.10*Math.sin(t*(.5+.2*i)+i)});sled.position.z=.26+.05*Math.sin(t*.11)}
}
export default {
 kind:'theme',id:'data-center',title:'Data center',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,aisle):createWorld(ctx,{...look,camera:{pos:[.6,1.60,12],target:[0,1.42,0],fov:14.8,drift:.30},sun:{dir:[-.75,1.55,1.5],color:0xf6f8ff,power:3.0,area:6.4},ambient:.8,print:{keep:[900,999],air:0,patch:[.5,.46,.80,.9]}},row)
} satisfies ThemeAsset
