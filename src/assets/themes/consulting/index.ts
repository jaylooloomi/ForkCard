import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, hash, mix, mixRGB, noise, ridge, rgb, smooth, TAU, type RGB } from '../../kit/noise.ts'

const strategy:Look={
 sky:{top:0x3a2f78,horizon:0xe07a86,ground:0x2a2036,power:.85},fog:{color:0x5a4680,near:12,far:40},
 sun:{dir:[1.15,1.3,1.35],color:0xffd6ae,power:3.0,area:4.4},ambient:.62,
 camera:{pos:[-.2,3.05,9.6],target:[0,1.98,0],fov:33,drift:.38},
 exposure:1.06,bloom:.6,tilt:.24,focusY:.42,shadowTint:0x6c64a0,lightTint:0x90847a,saturation:1.1,print:{keep:[9,11],air:.45,patch:[.66,.5,.56,.68]}
}
const boardroom:Look={...strategy,camera:{pos:[.6,1.72,12.6],target:[0,1.03,0],fov:11.8,drift:.45},sun:{dir:[-1.1,1.3,1.4],color:0xffd2a8,power:2.4,area:7},tilt:.16,focusY:.42,exposure:1.16,print:{keep:[9,11],air:.45,patch:[.5,.4,.58,.66]}}
/** Ink that soaks away round `at`: full up to `core`, gone at one radius `r`. Floors, counters and backdrops end in the bare stock, never at an edge. */
function soak<M extends THREE.Material>(from:M,at:V3,r:V3,core=.35,ink=1):M{
 const m=from.clone() as M,v=(a:V3)=>`vec3(${a.map(n=>n.toFixed(3)).join()})`
 m.onBeforeCompile=x=>{x.vertexShader='varying vec3 vSoak;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 soakAt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nsoakAt=instanceMatrix*soakAt;\n#endif\nvSoak=(modelMatrix*soakAt).xyz;')
  x.fragmentShader='varying vec3 vSoak;\n'+x.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>\nvec3 soakQ=vSoak*2.6;gl_FragColor.a=${ink.toFixed(3)}*(1.-smoothstep(${core.toFixed(3)},1.,length((vSoak-${v(at)})/${v(r)})+.07*sin(soakQ.x+1.8*sin(soakQ.z*.8+soakQ.y))+.05*sin(soakQ.z*2.1+soakQ.x*1.7-soakQ.y)));`)}
 m.customProgramCacheKey=()=>`soak ${v(at)}${v(r)}${core} ${ink}`;return m
}
/** Light without ink: beams, halos and dust brighten what is printed but never print a shape of their own on bare stock. */
const hush=<T extends THREE.Object3D>(o:T):T=>{const k=(o as unknown as THREE.Mesh).material as THREE.Material,add=k.blending===THREE.AdditiveBlending;k.blending=THREE.CustomBlending;k.blendDst=add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor;k.blendSrcAlpha=THREE.ZeroFactor;k.blendDstAlpha=THREE.OneFactor;return o}
/** Merge still meshes sharing a material into one draw each; `live` subtrees stay separate. */
function fuse(root:THREE.Object3D,live:readonly THREE.Object3D[]=[]){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map<string,THREE.Mesh[]>()
 const walk=(o:THREE.Object3D)=>{if(live.includes(o))return;for(const c of o.children)walk(c);if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!o.children.length&&o.material instanceof THREE.MeshPhysicalMaterial){const k=o.material.uuid+o.castShadow+o.renderOrder;sets.set(k,[...(sets.get(k)??[]),o])}}
 walk(root)
 for(const list of sets.values()){if(list.length<2)continue
  const first=list[0]!,parts=list.map(m=>{const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));m.removeFromParent();m.geometry.dispose();return g})
  const m=new THREE.Mesh(mergeGeometries(parts),first.material);m.castShadow=first.castShadow;m.receiveShadow=first.receiveShadow;m.renderOrder=first.renderOrder;root.add(m)}
}
type Field=(x:number,y:number,z:number)=>number
/** Surface nets: turns a signed distance field into a smooth organic mesh. */
function sculpt(f:Field,lo:V3,hi:V3,n:number,tint?:(x:number,y:number,z:number)=>RGB){
 const s=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/n,nx=Math.ceil((hi[0]-lo[0])/s)+1,ny=Math.ceil((hi[1]-lo[1])/s)+1,nz=Math.ceil((hi[2]-lo[2])/s)+1,v=new Float32Array(nx*ny*nz),at=(i:number,j:number,k:number)=>(k*ny+j)*nx+i
 // Probe 4³ blocks first: only those the surface may cross are sampled in full.
 for(let K=0;K<nz;K+=4)for(let J=0;J<ny;J+=4)for(let I=0;I<nx;I+=4){const c=f(lo[0]+(I+1.5)*s,lo[1]+(J+1.5)*s,lo[2]+(K+1.5)*s),far=Math.abs(c)>s*5.2;for(let k=K;k<Math.min(nz,K+4);k++)for(let j=J;j<Math.min(ny,J+4);j++)for(let i=I;i<Math.min(nx,I+4);i++)v[at(i,j,k)]=far?c:f(lo[0]+i*s,lo[1]+j*s,lo[2]+k*s)}
 const id=new Int32Array(v.length).fill(-1),pos:number[]=[],nor:number[]=[],uv:number[]=[],col:number[]=[],ix:number[]=[]
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let c=0,x=0,y=0,z=0
  for(let a=0;a<8;a++)for(const b of [1,2,4]){if(a&b)continue;const q=a|b,A=v[at(i+(a&1),j+(a>>1&1),k+(a>>2))]!,B=v[at(i+(q&1),j+(q>>1&1),k+(q>>2))]!;if(A<0===B<0)continue;const t=A/(A-B);c++;x+=(a&1)+(b===1?t:0);y+=(a>>1&1)+(b===2?t:0);z+=(a>>2)+(b===4?t:0)}
  if(!c)continue;const px=lo[0]+(i+x/c)*s,py=lo[1]+(j+y/c)*s,pz=lo[2]+(k+z/c)*s,e=s*.5,A=f(px+e,py-e,pz-e),B=f(px-e,py-e,pz+e),C=f(px-e,py+e,pz-e),D=f(px+e,py+e,pz+e),gx=A-B-C+D,gy=C+D-A-B,gz=B+D-A-C,l=Math.hypot(gx,gy,gz)||1
  id[at(i,j,k)]=pos.length/3;pos.push(px,py,pz);nor.push(gx/l,gy/l,gz/l);uv.push(px*.5+pz*.3,py*.5);if(tint){const q=new THREE.Color().setRGB(...tint(px,py,pz),THREE.SRGBColorSpace);col.push(q.r,q.g,q.b)}}
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const A=v[at(i,j,k)]!<0;const face=(B:boolean,a:number,b:number,c:number,d:number)=>{if(A===B)return;const q=[id[a]!,id[b]!,id[c]!,id[d]!];if(A)ix.push(q[0]!,q[1]!,q[2]!,q[0]!,q[2]!,q[3]!);else ix.push(q[0]!,q[2]!,q[1]!,q[0]!,q[3]!,q[2]!)}
  face(v[at(i+1,j,k)]!<0,at(i,j-1,k-1),at(i,j,k-1),at(i,j,k),at(i,j-1,k));face(v[at(i,j+1,k)]!<0,at(i-1,j,k-1),at(i-1,j,k),at(i,j,k),at(i,j,k-1));face(v[at(i,j,k+1)]!<0,at(i-1,j-1,k),at(i,j-1,k),at(i,j,k),at(i-1,j,k))}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(tint)g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);return g
}
const smin=(a:number,b:number,k:number)=>{const h=clamp(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h)}
/** Tapered capsule. */
const limb=(x:number,y:number,z:number,a:V3,b:V3,r:number,q:number)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz));return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-mix(r,q,h)}
/** Dusk skyline beyond glass: silhouettes in three depths with lit offices. */
const city=(w:World,W:number,H:number,asp:number)=>w.paint(W,H,(u,v)=>{
 let c=v<.55?mixRGB(rgb(0xffb27c),rgb(0xc4557e),smooth(.12,.55,v)):mixRGB(rgb(0xc4557e),rgb(0x2c2a70),smooth(.55,1,v));c=mixRGB(c,rgb(0xffd8a8),.35*smooth(.1,.4,fbm(u*asp*2,v*9,4,3))*smooth(.9,.4,v))
 for(let l=0;l<3;l++){const n=(4+l*1.6)*asp,x=u*n+l*.37,i=Math.floor(x),f=x-i,h=(.62-.15*l)*(.45+.65*hash(i,l,3))+.06,b=.04+.10*hash(i,l,9);if(f>b&&f<1-b*.6&&v<h+(hash(i,l,5)>.7&&Math.abs(f-.5)<.03?.09:0)){c=[rgb(0x8d4a80),rgb(0x56397a),rgb(0x2a2358)][l]!;const wx=(f-b)/(1-b*1.6)*(4+Math.floor(hash(i,l,7)*4)),wy=v*(46-l*8),on=hash(i*31+Math.floor(wx),Math.floor(wy),l+20);if(l&&wx%1>.28&&wx%1<.8&&wy%1>.3&&wy%1<.78&&on>.62&&v<h-.015)c=on>.9?rgb(0xbfe6ff):rgb(0xffd08a)}}
 return c})
const NOTE=[0xffd84d,0xff8a6a,0x7fd8c0,0xb79af0,0x8cc8ff]
/** Presentation sheet: a rising curve over bars, and a two-by-two with its chosen corner. */
const sheet=(w:World)=>w.paint(300,380,(u,v)=>{
 const x=u,y=v*1.267;let c:RGB=mixRGB(rgb(0xfdfaf4),rgb(0xefe8e0),.3+.4*fbm(u*3,v*3,3,2));const wob=.0025*noise(u*30,v*38,1),put=(col:number,d:number,wd=.007)=>{c=mixRGB(c,rgb(col),smooth(wd+.004,wd-.002,Math.abs(d)))},seg=(col:number,ax:number,ay:number,bx:number,by:number,wd=.007)=>{if(x<Math.min(ax,bx)-.02||x>Math.max(ax,bx)+.02||y<Math.min(ay,by)-.02||y>Math.max(ay,by)+.02)return;const dx=bx-ax,dy=by-ay,h=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));put(col,Math.hypot(x-ax-dx*h,y-ay-dy*h)+wob,wd)}
 for(let i=0;i<5;i++){const bx=.17+i*.145,bh=[.10,.15,.13,.24,.34][i]!;if(x>bx&&x<bx+.095&&y>.70&&y<.70+bh){const hatch=.5+.5*Math.sin((x+y)*190);c=mixRGB(c,rgb(i===4?0xf0654e:0x7f74d8),.72+.2*hatch)}}
 seg(0x2b2740,.12,.70,.92,.70);seg(0x2b2740,.12,.70,.12,1.18);const t=clamp((x-.16)/.68),cy=.80+.30*t*t*(1.25-.25*Math.sin(t*9));if(x>.16&&x<.84)put(0xf0654e,(y-cy)*.72,.010);seg(0xf0654e,.84,1.16,.775,1.135,.010);seg(0xf0654e,.84,1.16,.835,1.09,.010)
 for(const k of [.10,.33,.56])seg(0x2b2740,.12,k,.60,k,k===.33?.004:.007);for(const k of [.12,.36,.60])seg(0x2b2740,k,.10,k,.56,k===.36?.004:.007);if(x>.375&&x<.585&&y>.345&&y<.545)c=mixRGB(c,rgb(0xffd84d),.55);for(const [px,py,r,col] of [[.22,.21,.040,0x7f74d8],[.48,.20,.028,0x7f74d8],[.24,.45,.030,0x7f74d8],[.48,.45,.052,0xf0654e]] as const){const d=Math.hypot(x-px,y-py);c=mixRGB(c,rgb(col),smooth(r+.004,r-.002,d))}
 for(let i=0;i<5;i++){const yy=.52-i*.085;seg(0x7f74d8,.68,yy,.705,yy-.02,.005);seg(0x7f74d8,.705,yy-.02,.735,yy+.03,.005);seg(0x9d98ac,.77,yy,.77+.14*(.5+.5*hash(i,3)),yy,.006)}return c})
type P=ReturnType<typeof palette>
const palette=(w:World)=>({
 ivory:w.mat(0xffffff,{roughness:.2,clearcoat:.9,clearcoatRoughness:.08,vertexColors:true}),bone:w.mat(0xf6e6c8,{roughness:.22,clearcoat:.8,clearcoatRoughness:.1}),night:w.mat(0x3a2c5c,{roughness:.16,clearcoat:1,clearcoatRoughness:.06}),brass:w.mat(0xe0b06a,{metalness:1,roughness:.24}),coral:w.mat(0xf0654e,{roughness:.3,clearcoat:.7}),
 walnut:w.mat(0x5c3a34,{roughness:.26,grain:'wood',grainScale:1,grainDepth:.4,clearcoat:.8,clearcoatRoughness:.12}),dark:w.mat(0x1d1a28,{roughness:.4,clearcoat:.4}),steel:w.mat(0xc6c8d8,{metalness:1,roughness:.25}),white:w.mat(0xf7f3f0,{roughness:.4,clearcoat:.4}),carpet:w.mat(0x4a4168,{roughness:1,grain:'fabric',grainScale:20,grainDepth:.6})})
/** Staunton-pattern horse head, facing +X: arched crest, cut mane, cheek plate, bridle line. */
const horse:Field=(x,y,z)=>{
 const a=Math.abs(z);let d=limb(x,y,z,[-.06,-.02,0],[-.16,.55,0],.33,.225);d=smin(d,limb(x,y,z,[-.16,.55,0],[-.04,.98,0],.225,.165),.08);d=smin(d,limb(x,y,z,[.10,.16,0],[.0,.55,0],.25,.16),.10)
 d=smin(d,limb(x,y,z,[-.02,1.03,0],[.35,.78,0],.168,.112),.06);d=smin(d,limb(x,y,z,[.34,.77,0],[.43,.67,0],.116,.110),.03);d=smin(d,(Math.hypot((x-.05)/.17,(y-.87)/.17,a/.165)-1)*.16,.05);d=smin(d,limb(x,y,a,[.12,1.06,.075],[.24,1.00,.085],.050,.034),.025)
 // Crest cut into locks, forelock and pricked ears
 const t=clamp((1.16-y)/1.0),cx=mix(-.10,-.43,Math.sin(t*1.75)),mane=Math.max(Math.abs(x-cx-.02)-.115,a-.075-.02*t,y-1.17,.10-y)-.02,lock=.040*Math.abs(Math.sin(y*13+x*9));d=smin(d,mane+lock,.02);d=smin(d,limb(x,y,z,[-.02,1.17,0],[.13,1.13,0],.050,.025),.02)
 d=smin(d,limb(x,y,a,[-.05,1.12,.085],[-.02,1.36,.105],.066,.010),.02);d+=.045*smooth(.040,.015,Math.hypot(x-.005,a-.105))*smooth(1.12,1.18,y)
 d+=.030*Math.exp(-((Math.hypot(x-.175,y-.955,a-.150)/.046)**2));d=Math.min(d,Math.hypot(x-.175,y-.955,a-.118)-.036);d+=.030*Math.exp(-((Math.hypot(x-.505,y-.725,a-.066)/.026)**2))+.022*Math.exp(-(((y-.625-.30*(x-.47))/.012)**2))*smooth(.24,.33,x)
 return d+.012*Math.exp(-(((Math.hypot((x-.03)/1.05,y-.86)-.195)/.022)**2))*smooth(.08,.13,a)*smooth(.98,.86,y)
}
/** Ivory darkens where the carving closes in. */
const patina=(x:number,y:number,z:number):RGB=>{const e=.01,gx=horse(x+e,y,z)-horse(x-e,y,z),gy=horse(x,y+e,z)-horse(x,y-e,z),gz=horse(x,y,z+e)-horse(x,y,z-e),l=Math.hypot(gx,gy,gz)||1,open=clamp(horse(x+gx/l*.09,y+gy/l*.09,z+gz/l*.09)/.09),c=mixRGB(rgb(0x7a4a2e),mixRGB(rgb(0xf3dfba),rgb(0xe0c293),clamp(.35+.5*fbm(x*5,y*7,3,3))),smooth(.15,.92,open));return Math.hypot(x-.175,y-.955,Math.abs(z)-.118)<.044?rgb(0x1d1420):c}
const foot:readonly (readonly [number,number])[]=[[.001,0],[.46,0],[.48,.03],[.48,.10],[.42,.15],[.40,.20],[.43,.24],[.42,.30],[.34,.35],[.30,.42]]
function knight(w:World,p:P,m:THREE.Material,par:THREE.Object3D){const g=w.group(par);w.lathe([...foot,[.32,.46],[.34,.50],[.31,.54],[.001,.55]],m,[0,0,0],g);w.torus(.425,.014,p.brass,[0,.18,0],g).rotation.x=Math.PI/2;w.add(sculpt(horse,[-.66,-.1,-.40],[.64,1.42,.40],w.mobile?42:70,patina),m===p.bone?p.ivory:m,[0,.58,0],g);return g}
const pawn=(w:World,m:THREE.Material,par:THREE.Object3D,x:number,z:number,s:number)=>{const o=w.lathe([[.001,0],[.40,0],[.42,.03],[.42,.09],[.33,.15],[.31,.20],[.22,.28],[.14,.48],[.13,.62],[.22,.66],[.22,.70],[.13,.74],[.001,.75]],m,[x,0,z],par);o.scale.setScalar(s);const b=w.ball(.205*s,m,[x,.90*s,z],par,28);w.contact(x,z,.50*s,.44*s,.55,.012);return[o,b]}
function king(w:World,p:P,m:THREE.Material,par:THREE.Object3D,x:number,z:number,s:number){const g=w.group(par,x,0,z);g.scale.setScalar(s);w.lathe([...foot,[.24,.62],[.19,1.05],[.18,1.35],[.27,1.42],[.28,1.47],[.20,1.52],[.18,1.58],[.25,1.80],[.31,2.02],[.30,2.06],[.20,2.12],[.001,2.18]],m,[0,0,0],g);w.torus(.425,.014,p.brass,[0,.18,0],g).rotation.x=Math.PI/2;w.box(.075,.34,.075,p.brass,[0,2.32,0],g,.02);w.box(.24,.075,.075,p.brass,[0,2.36,0],g,.02);w.contact(x,z,.55*s,.48*s,.6,.012);return g}
/** Easel pad with rail, folded pages and coloured tabs. */
function easel(w:World,p:P,par:THREE.Object3D){const tex=sheet(w),pg=new THREE.PlaneGeometry(1.86,2.36,1,w.seg(16));{const q=pg.getAttribute('position');for(let i=0;i<q.count;i++){const v=(q.getY(i)+1.18)/2.36;q.setZ(i,.05*(1-v)**3)}pg.computeVertexNormals()}w.box(1.98,2.56,.06,p.white,[0,0,-.05],par,.03);w.add(pg,w.mat(0xffffff,{map:tex,emissiveMap:tex,emissive:0xffffff,glow:.16,roughness:.75}),[0,-.03,.004],par);w.box(2.02,.14,.10,p.dark,[0,1.24,.02],par,.03);w.scatter(2,new THREE.SphereGeometry(.045,16,10),p.brass,(o,i)=>{o.position.set(i?.62:-.62,1.24,.08)},par);w.box(1.7,.045,.16,p.steel,[0,-1.30,.06],par,.015);w.scatter(3,new THREE.CylinderGeometry(.026,.026,.30,w.seg(12)),w.mat(0xffffff,{roughness:.35,clearcoat:.6}),(o,i)=>{o.position.set(-.5+i*.38,-1.255,.09);o.rotation.z=Math.PI/2;return[0xf0654e,0x7f74d8,0x2b2740][i]},par);for(const s of [-1,1])w.tube([[s*.62,1.2,-.09],[s*.80,-1.3,-.06],[s*.92,-3.0,.10]],.035,p.steel,par)}
/** Hero: one bold move, with the plan on the wall behind it. */
function hero(w:World){
 const p=palette(w);w.air(w.box(12,.34,7,p.walnut,[0,-.40,.2],undefined,.05))
 // The city beyond, no window: only its light and lit offices reach the stock
 const v=w.add(new THREE.PlaneGeometry(13,8),new THREE.MeshBasicMaterial({map:city(w,512,320,1.6),color:new THREE.Color(1.25,1.2,1.25),fog:false}),[.6,3.4,-7]);w.air(v).castShadow=false;w.bokeh(18,{center:[.5,2.4,-5.0],box:[6,2.6,.3],size:.13,colors:[0xffc27a,0xff8f7a,0xa9c8ff],power:1.1})
 const es=w.group(w.scene,-.16,3.16,-1.75);es.rotation.set(-.05,.10,0);es.scale.setScalar(1.05);easel(w,p,es);const note=new THREE.PlaneGeometry(.30,.30,4,4);{const q=note.getAttribute('position');for(let i=0;i<q.count;i++)q.setZ(i,.05*Math.max(0,.10-q.getY(i))**1.3*2.2)}note.computeVertexNormals();const notes=w.scatter(5,note,w.mat(0xffffff,{roughness:.85,side:THREE.DoubleSide}),(o,i)=>{const q=[[.72,.93],[1.02,.66],[.98,.28],[-1.02,-.42],[-.98,-.80]][i]!;o.position.set(q[0]!,q[1]!,.055+i*.002);o.rotation.z=(w.rand()-.5)*.22;return NOTE[i]},es);notes.castShadow=false
 // Board: inlaid squares with a brass margin
 const S=.86,b=w.group(w.scene,.0,0,.62);b.rotation.y=.36;const at:V3=[-.05,0,.65],r:V3=[2.1,9,2.5],rim=soak(p.brass,at,r);w.box(S*6+.36,.20,S*6+.36,soak(p.walnut,at,r),[0,-.115,0],b,.04);for(const s of [-1,1]){w.box(S*6+.10,.012,.022,rim,[0,-.014,s*(S*3+.05)],b,.004);w.box(.022,.012,S*6+.10,rim,[s*(S*3+.05),-.014,0],b,.004)}
 const vein=w.paint(128,128,(u,q)=>{const k=ridge(u*3,q*3,4,6);return mixRGB(rgb(0xffffff),rgb(0xc8bccb),smooth(.86,.99,k)*.8+.2*fbm(u*5,q*5,3,1))});w.scatter(36,new RoundedBoxGeometry(S*.985,.03,S*.985,1,.008),soak(w.mat(0xffffff,{map:vein,roughness:.12,clearcoat:1,clearcoatRoughness:.05}),at,r),(o,i)=>{const a=i%6,c=Math.floor(i/6);o.position.set((a-2.5)*S,-.014,(c-2.5)*S);return(a+c)%2?0xf6e3cd:0x5a4796},b)
 // Pieces, on squares
 const sq=(i:number,j:number):[number,number]=>[(i-2.5)*S,(j-2.5)*S],kn=knight(w,p,p.bone,b);fuse(kn);const shadow=w.contact(0,0,.6,.52,.65,.008);b.add(shadow);const enemy=king(w,p,p.night,b,...sq(4,1),.92);enemy.rotation.y=.2;for(const [i,j] of [[2,0],[5,1]] as const)pawn(w,p.night,b,...sq(i,j),.92);pawn(w,p.bone,b,...sq(1,3),.92);b.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.ShaderMaterial)o.renderOrder=1});for(const o of w.scene.children.slice())if(o instanceof THREE.Mesh&&o.material instanceof THREE.ShaderMaterial&&o.material.uniforms.k&&o!==shadow)b.add(o)
 // Planned route: dashes and target ring in warm light
 const mk=w.mat(0xff8a5c,{glow:1.5}),[ax,az]=sq(2,4),[bx,bz]=sq(3,2),route:V3[]=[];for(let i=0;i<9;i++){const t=i/8;route.push(t<.667?[ax,.006,mix(az,bz,t/.667)]:[mix(ax,bx,(t-.667)/.333),.006,bz])}w.scatter(route.length,new THREE.CylinderGeometry(.050,.050,.008,w.seg(16)),mk,(o,i)=>{o.position.set(...route[i]!)},b).castShadow=false;const goal=w.torus(.36,.016,mk,[bx,.010,bz],b);goal.rotation.x=Math.PI/2;goal.castShadow=false
 w.lamp(0xffcf9e,8,[1.9,3.9,2.6],7);w.lamp(0x8f7cff,12,[-1.9,1.6,1.6],5);w.lamp(0xff7a8c,7,[1.7,1.5,-2.6],5);hush(w.motes(40,{box:[4,4.4,3],center:[0,2.5,.2],size:.022,color:0xffd6b8,power:1.1,flow:[.02,.03,0]}))
 fuse(b,[kn]);fuse(w.scene,[b])
 return(t:number)=>{
  // 12 s: rest, lift, travel the L, settle, admire, return.
  const c=(t+3.4)%12,go=smooth(1.0,3.6,c)-smooth(7.4,10.0,c),lift=smooth(.4,1.2,c)*(1-smooth(3.4,4.05,c))+smooth(6.8,7.6,c)*(1-smooth(9.8,10.45,c)),q=go*3,x=mix(ax,bx,smooth(2,3,q)),z=mix(az,bz,clamp(q/2));kn.position.set(x,.38*lift,z);kn.rotation.set(.05*lift*Math.sin(t*1.5),-.30+.12*Math.sin(t*.5),-.05*lift);shadow.position.set(x+.10*lift,.008,z+.08*lift);(shadow.material as THREE.ShaderMaterial).uniforms.k!.value=.65-.35*lift;const s=.62+.18*lift;shadow.scale.set(s,s*.88,1);mk.emissiveIntensity=1.2+.7*Math.sin(t*1.6);goal.scale.setScalar(1+.05*Math.sin(t*1.6));notes.position.z=.004+.004*Math.sin(t*.8);notes.rotation.x=.004*Math.sin(t*1.1)
 }
}
/** Live wall display: bars, trend, ring and a pipeline that ease in and out. */
function display(w:World){const u={uTime:{value:0}};w.clocks.push(u.uTime);return new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 q;uniform float uTime;
 float bx(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return smoothstep(.006,-.002,max(d.x,d.y));}float curve(float x){return .30+.42*x*x+.05*sin(x*11.);}
 void main(){vec2 p=vec2(q.x*2.35,q.y);vec3 c=mix(vec3(.025,.018,.07),vec3(.06,.04,.14),q.y);float e=.5-.5*cos(uTime*6.2832/14.),g=smoothstep(.05,.6,e);
  c+=vec3(.05,.045,.10)*(bx(p,vec2(.78,.45),vec2(.70,.37))+bx(p,vec2(1.93,.67),vec2(.36,.25))+bx(p,vec2(1.93,.20),vec2(.36,.15)));
  for(int i=0;i<4;i++){float y=.18+float(i)*.17;c+=vec3(.05,.05,.09)*bx(p,vec2(.78,y),vec2(.64,.002));}
  for(int i=0;i<8;i++){float f=float(i)/7.,h=(.10+.34*f*f+.06*sin(f*17.))*mix(.45,1.,smoothstep(f*.5,f*.5+.5,g));c+=(i==7?vec3(1.9,.42,.26):vec3(.50,.36,1.35))*bx(p,vec2(.22+f*1.12,.12+h*.5),vec2(.045,h*.5));}
  float x=(p.x-.18)/1.18,y=curve(x)+.04;float reveal=smoothstep(g*1.15,g*1.15-.04,x);c+=vec3(2.2,1.5,.55)*smoothstep(.012,.003,abs(p.y-y)*.8)*step(0.,x)*step(x,1.)*reveal;vec2 hd=p-vec2(.18+1.18*min(1.,g*1.15-.03),curve(min(1.,g*1.15-.03))+.04);c+=vec3(3.,2.1,.9)*smoothstep(.024,.010,length(hd));
  vec2 r=p-vec2(1.78,.67);float a=atan(r.x,r.y)/6.2832+.5,l=length(r);float ring=smoothstep(.006,.0,abs(l-.135)-.034);vec3 rc=a<.46+.14*g?vec3(.32,1.3,1.05):a<.80?vec3(1.7,.45,.30):vec3(.55,.42,1.4);c+=rc*ring*step(.01,abs(fract(a+.5)-.5));
  for(int i=0;i<4;i++){float y2=.79-float(i)*.08;c+=vec3(.4,.38,.62)*bx(p,vec2(2.10,y2),vec2(.05+.05*fract(float(i)*.37),.010));}
  for(int i=0;i<3;i++){float y2=.29-float(i)*.09,k=.18+.42*fract(.31+float(i)*.41)+.06*sin(uTime*.7+float(i));c+=vec3(.10,.09,.18)*bx(p,vec2(1.93,y2),vec2(.29,.018));c+=mix(vec3(.32,1.2,1.),vec3(1.6,1.1,.4),float(i)*.5)*bx(p,vec2(1.64+k*.29*1.6,y2),vec2(k*.29*1.6,.018));}
  gl_FragColor=vec4(c,1.);}`})}
/** Wide: the boardroom, five minutes before the client arrives. */
function room(w:World){
 const p=palette(w);w.box(30,.2,9,soak(p.carpet,[.2,0,.1],[6.3,9,2.2]),[0,-.10,0])
 // Panorama behind the room
 const v=w.add(new THREE.PlaneGeometry(17,4.2),new THREE.MeshBasicMaterial({map:city(w,1024,256,4),color:new THREE.Color(1.2,1.15,1.2),fog:false}),[0,1.75,-6]);w.air(v).castShadow=false;w.air(w.box(30,.30,.30,w.mat(0x6a5c8c,{roughness:.6}),[0,.13,-2.4],undefined,.03))
 // Oak fins and the wall display
 const wall=w.group(w.scene,.35,0,-2.05);w.box(3.3,2.7,.10,w.mat(0x4a3440,{roughness:.6,grain:'wood',grainScale:1}),[0,1.35,-.04],wall,.02);w.scatter(9,new RoundedBoxGeometry(.05,2.66,.07,1,.012),p.walnut,(o,i)=>{o.position.set(i<5?-1.62+i*.07:1.34+(i-5)*.09,1.34,.04)},wall);w.box(2.58,1.16,.07,p.dark,[0,1.43,.05],wall,.03);const scr=w.add(new THREE.PlaneGeometry(2.47,1.05),display(w),[0,1.43,.09],wall);scr.castShadow=scr.receiveShadow=false
 // Glass board thick with notes
 const gb=w.group(w.scene,-3.55,1.22,-1.72);gb.rotation.y=.16;const pane=w.box(2.3,1.36,.03,w.glass(0xe8e4ff,.20),[0,0,0],gb,.01);pane.castShadow=false;for(const s of [-1,1]){w.box(.05,2.35,.06,p.steel,[s*1.16,-.12,0],gb,.015);w.box(.08,.04,.60,p.steel,[s*1.16,-1.20,0],gb,.015)}w.box(2.36,.04,.05,p.steel,[0,.69,0],gb,.01);w.box(2.36,.04,.05,p.steel,[0,-.69,0],gb,.01)
 w.scatter(30,new THREE.PlaneGeometry(.165,.165),w.mat(0xffffff,{roughness:.8,side:THREE.DoubleSide,emissive:0xffffff,glow:.10}),(o,i)=>{const c=Math.floor(i/5),r=i%5;o.position.set(-.92+c*.36+(w.rand()-.5)*.04,.52-r*.235-(c%2)*.03,.026);o.rotation.z=(w.rand()-.5)*.16;if(w.rand()<.2)o.scale.setScalar(.001);return NOTE[(c+(w.rand()<.25?2:0))%5]},gb).castShadow=false;const ink=w.mat(0xfff2f0,{glow:.7});for(let i=0;i<4;i++){const x=-.74+i*.36;w.tube([[x,.28-i*.1,.024],[x+.09,.33-i*.1,.024],[x+.18,.24-i*.1,.024]],.006,ink,gb)}
 // Table
 const ty=.72;const top=new THREE.Shape();{const a=2.75,b=.52;for(let i=0;i<=48;i++){const q=i/48*TAU,c=Math.cos(q),s=Math.sin(q),x=a*Math.sign(c)*Math.abs(c)**.42,y=b*Math.sign(s)*Math.abs(s)**.62;top[i?'lineTo':'moveTo'](x,y)}}const tt=w.extrude(top,.05,p.walnut,[.2,ty,.32],undefined,.018);tt.rotation.x=-Math.PI/2;for(const s of [-1,1]){w.box(.16,.66,.50,p.dark,[.2+s*1.55,.36,.32],undefined,.05);w.box(.50,.05,.76,p.dark,[.2+s*1.55,.03,.32],undefined,.02)}w.contact(.2,.32,3.1,.95,.55)
 // Chairs: shells around the table
 const shell=new THREE.CylinderGeometry(.27,.25,.46,w.seg(22),4,true,-1.25,2.5);const leather=w.mat(0xf0654e,{roughness:.5,side:THREE.DoubleSide,grain:'leather',grainScale:3,grainDepth:.2,clearcoat:.2}),grey=w.mat(0x6f63a8,{roughness:.6,side:THREE.DoubleSide,grain:'leather',grainScale:3,grainDepth:.2});for(const [near,m] of [[true,leather],[false,grey]] as const){const xs=near?[-1.75,-.30,1.15,2.45]:[-1.9,-1.0,-.1,.8,1.7,2.5],z=near?1.28:-.52,ry=near?0:Math.PI;w.scatter(xs.length,shell,m,(o,i)=>{o.position.set(xs[i]!,.78,z);o.rotation.y=ry+(i%2?.12:-.10)});w.scatter(xs.length,new THREE.SphereGeometry(.26,w.seg(20),w.seg(10)),m,(o,i)=>{o.position.set(xs[i]!,.52,z);o.scale.set(1,.24,1)});w.scatter(xs.length,new THREE.CylinderGeometry(.022,.022,.46,10),p.steel,(o,i)=>{o.position.set(xs[i]!,.27,z)});w.scatter(xs.length*2,new RoundedBoxGeometry(.50,.025,.04,1,.01),p.steel,(o,i)=>{o.position.set(xs[i>>1]!,.04,z);o.rotation.y=(i%2?1:-1)*.78});for(const x of xs)w.contact(x,z,.32,.25,.45)}
 // Laptops, papers, cups
 const lap=w.paint(96,60,(u,q)=>{const bar=Math.floor(u*8),h=.18+.6*hash(bar,5),k=q>.12&&q<.12+h*.75&&u*8%1>.25;return k?rgb(bar===6?0xff8a6a:0x9c8cff):rgb(0x1a1530)});for(const [x,r] of [[-1.55,.16],[.15,-.1],[1.75,.08]] as const){const g=w.group(w.scene,x,ty+.07,.05);g.rotation.y=Math.PI+r;w.box(.40,.016,.27,p.steel,[0,.008,.04],g,.006);const l=w.group(g,0,.016,-.09);l.rotation.x=-.28;w.box(.40,.26,.012,p.steel,[0,.13,0],l,.006);w.add(new THREE.PlaneGeometry(.37,.23),w.mat(0xffffff,{map:lap,emissiveMap:lap,glow:1.6}),[0,.13,.008],l).castShadow=false}
 const paper=w.mat(0xfffaf2,{roughness:.9});w.scatter(12,new THREE.BoxGeometry(.20,.006,.27),paper,(o,i)=>{o.position.set([-2.1,-1.95,-.65,-.55,.85,1.0][i%6]!+(i>5?.02:0),ty+.074+(i>5?.007:0),.52+(i%2)*.05);o.rotation.y=(w.rand()-.5)*.5});w.scatter(5,new THREE.LatheGeometry([[.001,0],[.045,0],[.062,.10],[.055,.10],[.001,.02]].map(([a,b])=>new THREE.Vector2(a,b)),w.seg(18)),p.white,(o,i)=>{o.position.set([-1.25,-.28,.55,1.35,2.35][i]!,ty+.07,.36+(i%2)*.22)});w.steam([-.28,ty+.16,.58],.22,.5,0xffe8dc,.35)
 const mini=w.group(w.scene,-2.35,ty+.07,.28);mini.scale.setScalar(.15);knight(w,p,p.bone,mini);fuse(mini)
 // Halo lamp over the table
 const halo=w.group(w.scene,.2,2.10,.32);const rg=w.torus(1,.028,w.mat(0xffe3c0,{glow:3.4}),[0,0,0],halo);rg.rotation.x=Math.PI/2;rg.scale.set(1.75,.34,1);rg.castShadow=false;const rm=w.torus(1,.042,p.brass,[0,.035,0],halo);rm.rotation.x=Math.PI/2;rm.scale.set(1.75,.34,1);for(const s of [-1,1])w.cyl(.004,.004,1,p.dark,[s*1.3,.52,0],halo,5)
 // Lounge corner with a tall plant
 const lx=4.65;w.box(1.35,.26,.62,grey,[lx,.30,-1.3],undefined,.10);w.box(1.35,.46,.18,grey,[lx,.58,-1.56],undefined,.08);for(const s of [-1,1])w.box(.17,.36,.64,grey,[lx+s*.66,.42,-1.3],undefined,.07);w.box(.32,.26,.11,p.coral,[lx-.36,.56,-1.36],undefined,.05).rotation.z=.18;w.lathe([[.001,0],[.17,0],[.21,.36],[.19,.38],[.001,.36]],p.brass,[3.15,0,-1.55]);const leaf=new THREE.SphereGeometry(.17,10,6);leaf.scale(.42,.06,1.7);leaf.translate(0,0,.27);const plant=w.scatter(36,leaf,w.mat(0xffffff,{roughness:.5,side:THREE.DoubleSide}),(o,i)=>{o.position.set(0,i*.022,0);o.rotation.set(-.35-w.rand()*.85,i*2.4,0,'YXZ');return[0x3f8f78,0x5fb08a,0x2f6f68][i%3]});plant.position.set(3.15,.38,-1.55);w.contact(lx,-1.25,.95,.45,.5);w.contact(3.15,-1.5,.36,.28,.5);w.cyl(.24,.24,.02,p.walnut,[lx-1.0,.44,-.72],undefined,28);w.cyl(.018,.018,.42,p.brass,[lx-1.0,.22,-.72],undefined,10);w.cyl(.15,.15,.02,p.brass,[lx-1.0,.01,-.72],undefined,24)
 w.lamp(0xffcfa0,13,[.2,1.95,.55],4.6);w.lamp(0x9b86ff,9,[-3.6,1.9,.3],4.6);w.lamp(0xffa58a,7,[4.4,1.6,.2],4);w.lamp(0x8d7bff,4,[.35,1.4,-1.3],3);hush(w.motes(40,{box:[11,2.2,2],center:[0,1.3,.3],size:.016,color:0xffd8c0,power:.9,flow:[.02,.02,0]}))
 fuse(w.scene,[halo,gb,mini]);fuse(halo);fuse(gb)
 return(t:number)=>{halo.rotation.z=.008*Math.sin(t*.6);halo.rotation.y=.012*Math.sin(t*.4);plant.rotation.y=.05*Math.sin(t*.7);gb.rotation.y=.16+.008*Math.sin(t*.5);mini.rotation.y=.4*Math.sin(t*.35)}
}
export default {
 kind:'theme',id:'consulting',title:'Consulting',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,strategy,hero):createWorld(ctx,boardroom,room)
} satisfies ThemeAsset
