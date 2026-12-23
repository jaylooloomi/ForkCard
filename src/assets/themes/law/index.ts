import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, mix, mixRGB, ridge, rgb, smooth, TAU, type RGB } from '../../kit/noise.ts'

const hall:Look={
 sky:{top:0xbcc6da,horizon:0x8f93a8,ground:0x3a3440,power:.8},fog:{color:0x7d849c,near:12,far:34},
 sun:{dir:[1.45,1.35,1.05],color:0xffd9a0,power:5.2,area:4.8},ambient:.55,
 camera:{pos:[-.1,1.55,9.8],target:[0,2.08,0],fov:33,drift:.34},
 exposure:.98,bloom:.5,tilt:.2,focusY:.62,shadowTint:0x707a98,lightTint:0x90846c,print:{keep:[9,11],air:.4,patch:[.66,.5,.62,.84]}
}
const autumn:Look={
 sky:{top:0x1f78dc,horizon:0x8cc6f4,ground:0xb0a080,power:1.0},fog:{color:0xcfe0ee,near:16,far:60},
 sun:{dir:[-1.35,1.15,1.25],color:0xffe6bd,power:4.2,area:7},ambient:.6,
 camera:{pos:[.6,1.15,12.6],target:[0,1.20,0],fov:12.7,drift:.42},
 exposure:.98,bloom:.3,tilt:.14,focusY:.45,shadowTint:0x7884a0,lightTint:0x8c857a,saturation:1.12,print:{keep:[9,11],air:.5,patch:[.5,.4,.58,.64]}
}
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
/** Tapered fluted shaft with entasis, base at the origin. */
function shaft(w:World,r:number,h:number,flutes=20){const g=new THREE.CylinderGeometry(r*.84,r,h,w.mobile?flutes*2:flutes*4,6,true);g.translate(0,h/2,0);const q=g.getAttribute('position');for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),y=q.getY(i)/h,k=(1-.075*Math.abs(Math.sin(Math.atan2(z,x)*flutes/2))**.6)*(1+.03*Math.sin(y*Math.PI));q.setX(i,x*k);q.setZ(i,z*k)}g.computeVertexNormals();return g}
const marble=(w:World,a:number,b:number,vein:number,s=1)=>w.paint(256,256,(u,v)=>{const x=u*s,y=v*s,k=ridge(x*2.4+.7*fbm(x*3,y*3,4,2),y*3.2,5,4),q=ridge(x*6+3,y*5,4,8);return mixRGB(mixRGB(rgb(a),rgb(b),.5+.6*fbm(x*3,y*3,4,6)),rgb(vein),clamp(smooth(.80,.99,k)*.7+smooth(.88,1,q)*.25))})
// Allegory of Justice, 7.5 heads tall: gown, sash, raised right arm for the balance, left hand on the hilt.
const gown=(x:number,y:number,z:number)=>{const a=Math.atan2(z,x),swing=Math.sin(a*9+1.6*Math.sin(y*1.4)+.9*Math.sin(a*2))*.5+.5*Math.sin(a*17+y*1.1+2*Math.sin(a*3));return .036*swing*smooth(1.72,.5,y)}
const figure:Field=(x,y,z)=>{
 const gw=y<1.8?gown(x,y,z):0,t=clamp(y/1.72),rx=mix(.44,.185,t**.72),rz=mix(.36,.15,t**.8),cx=.02*Math.sin(y*2);let d=Math.max((Math.hypot((x-cx)/rx,z/rz)-1)*Math.min(rx,rz)*.86-gw,y-1.75,-y)
 d=smin(d,limb(x,y,z,[-.10,1.55,.05],[-.17,.86,.25],.16,.13)-gw*.5,.09);d=smin(d,limb(x,y,z,[-.17,.86,.25],[-.20,.10,.20],.11,.12)-gw,.10)
 d=smin(d,limb(x,y,z,[0,1.70,0],[0,2.14,.0],.165,.20),.09);d=smin(d,Math.min(Math.hypot(x+.10,y-2.11,z-.13),Math.hypot(x-.10,y-2.11,z-.13))-.105,.05);d=smin(d,limb(x,y,z,[-.25,2.33,-.01],[.25,2.33,-.01],.085,.085),.09);d=smin(d,limb(x,y,z,[0,2.36,-.01],[0,2.58,.015],.082,.07),.05)
 const sash=Math.abs((x*.78+(y-2.0)*.62)-.02)-.12;d-=.016*smooth(.03,-.02,sash)*(.55+.45*Math.sin((x*.78+(y-2)*.62)*70))*smooth(1.6,1.75,y)*smooth(-.35,-.1,z);d+=.005*Math.sin((x*.5+y)*46+3*Math.sin(x*9))*smooth(1.65,1.8,y)*smooth(2.34,2.2,y)
 if(y<1.42)return smin(d,limb(x,y,z,[.24,2.30,-.10],[.40,.75,-.20],.09,.17)-gw*.7,.06)
 d=smin(d,limb(x,y,z,[-.29,2.33,0],[-.60,2.42,.12],.082,.060),.05);d=smin(d,limb(x,y,z,[-.60,2.42,.12],[-.74,2.80,.22],.056,.038),.03);d=smin(d,Math.hypot(x+.75,y-2.85,(z-.23))-.052,.03)
 d=smin(d,limb(x,y,z,[.29,2.33,0],[.45,1.98,.05],.082,.062),.05);d=smin(d,limb(x,y,z,[.45,1.98,.05],[.46,1.64,.26],.058,.038),.03);d=smin(d,Math.hypot(x-.46,y-1.60,z-.28)-.052,.03)
 // Short cape falling from the shoulder
 d=smin(d,limb(x,y,z,[.24,2.30,-.10],[.40,.75,-.20],.09,.17)-gw*.7,.06);return d
}
const headField:Field=(x,y,z)=>{
 let d=(Math.hypot(x/.128,(y-.02)/.172,z/.150)-1)*.128;d=smin(d,(Math.hypot(x/.092,(y+.085)/.10,(z-.055)/.092)-1)*.09,.05);d=smin(d,limb(x,y,z,[0,.045,.138],[0,-.028,.168],.013,.021),.022);d=smin(d,Math.hypot(x,y+.142,z-.105)-.026,.03)
 d=smin(d,Math.hypot(x*.62,(y+.078)*1.9,z-.128)-.021,.012);d+=.010*Math.exp(-(((y+.079)/.006)**2))*smooth(.045,.02,Math.abs(x))*smooth(.08,.12,z)
 const a=Math.atan2(x,-z),hair=Math.max((Math.hypot(x/.152,(y-.05)/.178,(z+.030)/.166)-1)*.15,(z-.075)+.35*(y-.10)*-1-.02+(y<.05?.10:0));return smin(smin(d,hair-.007*Math.sin(a*16+y*40),.012),Math.hypot(x,(y-.05)*1.1,z+.205)-.082-.006*Math.sin(a*8+y*70),.03)
}
type P=ReturnType<typeof palette>
const palette=(w:World)=>({gold:w.mat(0xe6b04e,{metalness:1,roughness:.27}),bronze:w.mat(0xc08c4a,{metalness:1,roughness:.36}),steel:w.mat(0xe2e6ec,{metalness:1,roughness:.16}),
 stone:w.mat(0xffffff,{map:marble(w,0xf0ebe2,0xd9d5d0,0xa49e9c),roughness:.30,clearcoat:.4,clearcoatRoughness:.25}),dark:w.mat(0xffffff,{map:marble(w,0x5a2028,0x3d141c,0xcfa090),roughness:.14,clearcoat:.9}),wood:w.mat(0x7a3f22,{roughness:.32,grain:'wood',grainScale:1,grainDepth:.6,clearcoat:.7,clearcoatRoughness:.2}),oxblood:w.mat(0x8e1f28,{roughness:.75,grain:'fabric',grainScale:6,grainDepth:.5}),paper:w.mat(0xf3e7cc,{roughness:.9})})
function justice(w:World,p:P,fine:boolean,skin:THREE.Material){
 const g=w.group();w.add(sculpt(figure,[-.92,-.06,-.52],[.66,2.98,.56],fine?(w.mobile?72:112):44),skin,[0,0,0],g)
 const head=w.group(g,0,2.735,.02);head.rotation.set(.10,-.16,-.05);w.add(sculpt(headField,[-.2,-.22,-.33],[.2,.26,.24],fine?(w.mobile?32:46):18),skin,[0,0,0],head)
 if(fine){const band=w.add(new THREE.CylinderGeometry(.150,.147,.062,w.seg(40),1,true),w.mat(0xf2ead8,{roughness:.55,side:THREE.DoubleSide,grain:'fabric',grainScale:2}),[0,.042,-.004],head);band.scale.set(.96,1,1.12);for(const s of [-1,1])w.tube([[s*.02,.04,-.17],[s*.10,-.06,-.22],[s*.09,-.22,-.19]],.018,w.mat(0xf2ead8,{roughness:.55,side:THREE.DoubleSide,grain:'fabric',grainScale:2}),head)}
 // Sword, point down
 const sword=w.group(g,.46,1.60,.30);w.box(.052,1.40,.016,p.steel,[0,-.80,0],sword,.007);w.box(.30,.045,.05,p.gold,[0,-.085,0],sword,.02);w.cyl(.022,.022,.20,p.gold,[0,.03,0],sword,12);w.ball(.042,p.gold,[0,.155,0],sword,16)
 const belt=w.torus(.178,.020,p.gold,[0,1.71,.0],g);belt.rotation.x=Math.PI/2;belt.scale.set(1.02,.86,1)
 // Balance
 const beam=w.group(g,-.75,2.93,.24),arm=.40;w.lathe([[.001,.17],[.02,.15],[.012,.11],[.03,.07],[.03,.02],[.001,-.02]],p.gold,[0,0,0],beam);w.tube([[-arm,0,0],[-arm*.55,.045,0],[0,.055,0],[arm*.55,.045,0],[arm,0,0]],.015,p.gold,beam);w.cyl(.008,.008,.14,p.gold,[0,-.02,0],g,8).position.set(-.75,2.88,.24)
 const pans=[-1,1].map(s=>{const q=w.group(beam,s*arm,0,0);w.ball(.024,p.gold,[0,0,0],q,12);for(let i=0;i<3;i++){const a=i/3*TAU+.5;w.scatter(13,new THREE.TorusGeometry(.012,.0035,4,8),p.gold,(o,k)=>{const h=(k+.5)/13;o.position.set(Math.cos(a)*.185*h,-.66*h,Math.sin(a)*.185*h);o.rotation.set(0,k%2*Math.PI/2+a,.25)},q)}w.lathe([[.001,-.725],[.09,-.715],[.17,-.68],[.200,-.655],[.192,-.65],[.16,-.67],[.001,-.70]],p.gold,[0,0,0],q);return q});return{g,beam,pans,head}
}
/** Bound volume lying flat, spine toward the viewer. */
function book(w:World,p:P,b:number,h:number,d:number,cover:THREE.Material,pos:V3,turn:number){const g=w.group(w.scene,...pos);g.rotation.y=turn;w.box(b*.95,h*.80,d*.95,p.paper,[0,h/2,-.012],g,.01);w.box(b,h*.10,d,cover,[0,h*.05,0],g,.012);w.box(b,h*.10,d,cover,[0,h*.95,0],g,.012);const sp=w.add(new THREE.CylinderGeometry(h*.5,h*.5,b,w.seg(18),1,false,-Math.PI/2,Math.PI),cover,[0,h*.5,d/2-.01],g,[0,0,Math.PI/2]);sp.scale.set(1,1,.42);for(const x of [-.36,-.12,.12,.36])w.box(.018,h*.86,.05,p.gold,[x*b,h*.5,d/2+h*.17],g,.006);w.box(.16*b,h*.40,.02,p.oxblood,[0,h*.5,d/2+h*.205],g,.004);return g}
/** Hero: Justice in the last sun of the day. */
function hero(w:World){
 const p=palette(w),grey=w.mat(0xffffff,{map:marble(w,0xc9ccd8,0xaeb3c4,0x868ca4),roughness:.4,clearcoat:.3})
 // Polished floor
 const at:V3=[.1,0,-.2],r:V3=[2.5,9,2.9];w.box(16,.3,8.4,soak(w.mat(0x2c2a35,{roughness:.2}),at,r),[0,-.19,-1.8]);w.scatter(17*12,new RoundedBoxGeometry(.89,.05,.89,1,.012),soak(w.mat(0xffffff,{roughness:.12,clearcoat:1,clearcoatRoughness:.05}),at,r),(o,i)=>{const a=i%17,b=Math.floor(i/17);o.position.set((a-8)*.9,-.025,1.9-b*.9);const k=.86+.2*w.rand();return(a+b)%2?new THREE.Color(0xe6e0d8).multiplyScalar(k):new THREE.Color(0x59303a).multiplyScalar(k)})
 // Apse: engaged columns either side of a tall window
 const wx=.0,wz=-6.2;for(const o of [w.box(4.2,12,.6,grey,[-3.75,4,wz]),w.box(4.2,12,.6,grey,[3.75,4,wz]),w.box(3.6,1.5,.6,grey,[0,.75,wz]),w.box(3.7,.12,.9,p.stone,[0,1.52,wz+.1],undefined,.04)])w.air(o)
 const pane=w.paint(96,192,(u,v)=>{const c=mixRGB(rgb(0xffd08a),rgb(0x5f93d6),smooth(.0,.62,v)),k=.86+.20*fbm(u*3,v*5,4,3);return[c[0]*k,c[1]*k,c[2]*k]}),light=w.add(new THREE.PlaneGeometry(3.4,8),new THREE.MeshBasicMaterial({map:pane,color:new THREE.Color(1.15,1.15,1.2),fog:false}),[wx,5.4,wz-.1]);w.air(light).castShadow=false
 for(let i=0;i<5;i++)w.air(w.box(.055,8,.08,p.bronze,[-1.36+i*.68,5.4,wz+.0]));for(let i=0;i<9;i++)w.air(w.box(3.4,.05,.08,p.bronze,[0,1.9+i*.80,wz+.0]));for(const s of [-1,1])w.air(w.box(.30,9,.42,p.stone,[s*1.86,5.9,wz+.32],undefined,.04))
 const cx=1.62,marbleUp=soak(p.stone,[0,1.6,-2.4],[9,3.9,9],.45),col=shaft(w,.44,6.4);w.scatter(4,col,marbleUp,(o,i)=>{o.position.set(i%2?cx:-cx,.42,i<2?-1.9:-4.2)});w.scatter(4,new RoundedBoxGeometry(1.2,.24,1.2,2,.04),soak(p.stone,[0,0,-2.4],[2.2,9,9],.74),(o,i)=>{o.position.set(i%2?cx:-cx,.12,i<2?-1.9:-4.2)});w.scatter(8,new THREE.TorusGeometry(.46,.085,w.seg(12),w.seg(40)),p.stone,(o,i)=>{o.position.set(i%2?cx:-cx,i<4?.30:.45,(i>>1)%2?-1.9:-4.2);o.rotation.x=Math.PI/2;if(i>3)o.scale.setScalar(.9)})
 // Banners in oxblood silk
 const cloth=new THREE.PlaneGeometry(.80,2.9,w.seg(16),w.seg(26)),banners=[-1,1].map(s=>{const m=w.add(cloth.clone(),w.mat(0xa02630,{roughness:.6,side:THREE.DoubleSide,grain:'fabric',grainScale:5,grainDepth:.5,sheen:.8,sheenColor:0xff9a80}),[s*cx,3.6,-1.34]);const q=m.geometry.getAttribute('position');for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i);q.setZ(i,.05*Math.sin(x*13+y*.8)*(.4+.6*smooth(1.4,-1.4,y)));if(y<-1.1)q.setY(i,y+.30*Math.abs(x)/.40-.15)}m.geometry.computeVertexNormals();w.cyl(.026,.026,.98,p.gold,[s*cx,5.06,-1.34]).rotation.z=Math.PI/2;return m});cloth.dispose()
 // Plinth
 const steps=[[2.3,.14,2.0],[1.95,.14,1.66],[1.55,.10,1.30]] as const;let y=0;for(const [b,h,d] of steps){w.box(b,h,d,p.stone,[.14,y+h/2,0],undefined,.02);y+=h}w.box(1.22,.66,1.0,p.dark,[.14,y+.33,0],undefined,.02);w.box(1.36,.10,1.14,p.stone,[.14,y+.70,0],undefined,.03);y+=.75
 const wreath=w.scatter(38,(()=>{const g=new THREE.SphereGeometry(.05,8,6);g.scale(.42,1,.22);g.translate(0,.04,0);return g})(),p.gold,(o,i)=>{const s=i%2?1:-1,k=(i>>1)/18,a=-Math.PI/2+s*k*2.6;o.position.set(.14+Math.cos(a)*.20,.72+Math.sin(a)*.20,.505);o.rotation.set(.25,0,a+(s>0?0:Math.PI)+(i%4<2?.45:-.45))});wreath.castShadow=false
 const j=justice(w,p,true,w.mat(0xd9a550,{metalness:1,roughness:.33}));j.g.position.set(.20,y,.04);j.g.scale.setScalar(.985);j.g.rotation.y=.16;w.contact(.2,.04,.55,.45,.6,y+.004)
 // Bench: gavel, block and the volumes of precedent
 const bz=2.65;const desk=soak(p.wood,[-.06,.56,bz],[1.46,.58,9],.36);w.box(7,.22,1.05,desk,[0,.28,bz],undefined,.05);w.box(7,1.9,.9,desk,[0,-.7,bz],undefined,.03);const by=.39
 w.lathe([[.001,0],[.27,0],[.29,.03],[.29,.08],[.25,.11],[.001,.115]],p.wood,[.42,by,bz+.10]);w.torus(.272,.014,p.gold,[.42,by+.06,bz+.10]).rotation.x=Math.PI/2
 const gavel=w.group(w.scene,.947,by+.20,bz-.39);gavel.rotation.y=.75;const mallet=w.group(gavel);{const q=w.lathe([[.001,-.23],[.12,-.23],[.135,-.20],[.115,-.15],[.10,-.07],[.105,.0],[.10,.07],[.115,.15],[.135,.20],[.12,.23],[.001,.23]],p.wood,[-.72,.12,0],mallet);q.castShadow=true;for(const s of [-1,1])w.torus(.118,.012,p.gold,[-.72,.12+s*.135,0],mallet).rotation.x=Math.PI/2;w.add(new THREE.CylinderGeometry(.026,.036,.95,w.seg(16)),p.wood,[-.20,.12,0],mallet,[0,0,Math.PI/2])}
 const green=w.mat(0x1f4a3c,{roughness:.5,grain:'leather',grainScale:3,grainDepth:.3,clearcoat:.3}),tan=w.mat(0x8a4b26,{roughness:.5,grain:'leather',grainScale:3,grainDepth:.3,clearcoat:.3});book(w,p,1.0,.19,.66,green,[-.80,by,bz-.06],.10);book(w,p,.90,.16,.60,tan,[-.76,by+.19,bz-.06],-.12)
 w.lamp(0xffcb86,11,[1.5,3.6,2.0],6);w.lamp(0x9db4ff,6,[-1.9,2.6,1.9],6)
 hush(w.beam(0xffd48a,.75,.55,1.3,7.4,[1.35,3.2,-1.4],[.16,0,-.52])).renderOrder=4;hush(w.beam(0xffd48a,.55,.35,.9,7,[.35,3.4,-3.0],[.16,0,-.52])).renderOrder=4
 hush(w.motes(90,{box:[4,5,4],center:[.2,2.5,.2],size:.022,color:0xffe0a6,power:1.5,flow:[-.02,-.03,0]}))
 fuse(w.scene,[j.g,mallet,...banners]);fuse(j.g,[j.beam]);fuse(j.beam,j.pans);j.pans.forEach(q=>fuse(q));fuse(mallet)
 return(t:number)=>{const a=.13*Math.sin(t*.62)+.035*Math.sin(t*1.31+1);j.beam.rotation.z=a;j.pans.forEach((q,i)=>{q.rotation.z=-a+.05*Math.sin(t*1.31+i*.8+.6);q.rotation.x=.03*Math.sin(t*.9+i)})
  const c=t%9,lift=smooth(4.8,5.5,c)*(1-smooth(5.68,5.80,c))+smooth(5.95,6.25,c)*(1-smooth(6.34,6.44,c))*.7;mallet.rotation.z=-.52*lift;banners.forEach((b,i)=>{b.rotation.x=.018*Math.sin(t*.7+i*2);b.rotation.y=.05*Math.sin(t*.5+i*1.3)})}
}
/** Wide: the courthouse on an October noon. */
function court(w:World){
 const stone=w.mat(0xf1e8d6,{roughness:.8,grain:'stone',grainScale:3,grainDepth:.3}),shade=w.mat(0xd8ccb6,{roughness:.85,grain:'stone',grainScale:3,grainDepth:.3}),glassy=w.mat(0x36506e,{roughness:.08,clearcoat:1}),gold=w.mat(0xe9b44c,{metalness:1,roughness:.3}),copper=w.mat(0x6fb0a0,{roughness:.5,metalness:.2}),lawn=w.mat(0x86a552,{roughness:.95,grain:'foliage',grainScale:14}),path=w.mat(0xe2d3b8,{roughness:.9,grain:'soil',grainScale:12,grainDepth:.3}),dark=w.mat(0x2e2a2c,{roughness:.5}),red=w.mat(0x9e2430,{roughness:.6,side:THREE.DoubleSide})
 const at:V3=[0,0,-.2],r:V3=[6.5,9,2.9],track=soak(path,at,r);w.box(40,.3,14,soak(lawn,at,r),[0,-.15,-2]);w.box(3.0,.02,6,track,[0,.005,2.6]);w.box(30,.02,1.1,track,[0,.006,1.55])
 // Portico
 const z=-1.4;for(let i=0;i<8;i++)w.box(4.5-i*.05,.055,1.5-i*.12,stone,[0,.03+i*.055,z+1.22-i*.06],undefined,.008);const y=.47;w.box(4.1,.05,1.9,stone,[0,y-.02,z+.1])
 const h=.98,xs=Array.from({length:8},(_,i)=>(i-3.5)*.535);w.scatter(8,shaft(w,.098,h,16),stone,(o,i)=>{o.position.set(xs[i]!,y+.05,z+.88)});w.scatter(16,new RoundedBoxGeometry(.25,.05,.25,2,.01),stone,(o,i)=>{o.position.set(xs[i%8]!,i<8?y+.025:y+h+.075,z+.88)});w.scatter(16,new THREE.SphereGeometry(.042,12,8),stone,(o,i)=>{o.position.set(xs[i>>1]!+(i%2?.085:-.085),y+h+.03,z+.97)});w.scatter(8,new THREE.TorusGeometry(.104,.02,8,w.seg(24)),stone,(o,i)=>{o.position.set(xs[i]!,y+.062,z+.88);o.rotation.x=Math.PI/2})
 const e=y+h+.10;w.box(4.15,.13,.40,stone,[0,e+.065,z+.88],undefined,.01);w.box(4.15,.13,.03,shade,[0,e+.19,z+1.05],undefined,.006);w.box(4.32,.06,.56,stone,[0,e+.28,z+.90],undefined,.014);w.scatter(32,new THREE.BoxGeometry(.055,.045,.05),stone,(o,i)=>{o.position.set((i-15.5)*.134,e+.235,z+1.09)});w.scatter(8,new THREE.CylinderGeometry(.04,.04,.02,w.seg(18)),gold,(o,i)=>{o.position.set(xs[i]!,e+.185,z+1.07);o.rotation.x=Math.PI/2})
 const tri=new THREE.Shape();tri.moveTo(-2.16,0);tri.lineTo(2.16,0);tri.lineTo(0,.56);tri.closePath();const inner=new THREE.Path();inner.moveTo(-1.72,.07);inner.lineTo(0,.47);inner.lineTo(1.72,.07);inner.closePath();tri.holes.push(inner);w.extrude(tri,.10,stone,[0,e+.31,z+1.06],undefined,.018);const back=new THREE.Shape();back.moveTo(-2.1,0);back.lineTo(2.1,0);back.lineTo(0,.54);w.extrude(back,2.0,shade,[0,e+.31,z-1.0],undefined,0)
 // Gilt balance in the tympanum
 const ty=e+.40;w.cyl(.010,.016,.26,gold,[0,ty+.10,z+1.12],undefined,10);w.box(.46,.016,.018,gold,[0,ty+.22,z+1.12],undefined,.005);w.ball(.022,gold,[0,ty+.245,z+1.12],undefined,12);for(const s of [-1,1]){w.lathe([[.001,0],[.05,.012],[.066,.03],[.001,.028]],gold,[s*.22,ty+.07,z+1.12]);for(const q of [-1,1])w.tube([[s*.22,ty+.215,z+1.12],[s*.22+q*.055,ty+.10,z+1.12]],.0035,gold)}w.scatter(20,new THREE.SphereGeometry(.026,8,6),gold,(o,i)=>{const s=i%2?1:-1,k=(i>>1)/9;o.position.set(s*(.36+k*.62),ty+.055+.03*Math.sin(k*8),z+1.11);o.scale.set(1.5,.55,.5);o.rotation.z=s*(i%4<2?.7:-.5)})
 // Cella with bronze doors
 w.box(4.0,h+.2,.1,shade,[0,y+h/2,z+.1]);for(const x of [-1.34,1.34]){w.box(.44,.70,.04,glassy,[x,y+.48,z+.17],undefined,.01);w.box(.56,.06,.08,stone,[x,y+.88,z+.18],undefined,.01)}w.box(.78,.92,.05,w.mat(0x6d4a2a,{metalness:.8,roughness:.4}),[0,y+.46,z+.18],undefined,.01);w.box(.014,.90,.06,dark,[0,y+.46,z+.19]);w.scatter(8,new RoundedBoxGeometry(.28,.17,.02,1,.01),w.mat(0x8a6238,{metalness:.8,roughness:.35}),(o,i)=>{o.position.set(i%2?.19:-.19,y+.12+(i>>1)*.215,z+.21)})
 // Wings
 for(const s of [-1,1]){const x=s*4.05;w.box(3.9,1.32,1.5,stone,[x,.68,z],undefined,.02);w.box(4.0,.10,1.6,stone,[x,1.38,z],undefined,.02);w.box(4.0,.07,1.58,shade,[x,.42,z],undefined,.015);w.box(3.7,.12,1.3,shade,[x,1.48,z],undefined,.02);w.scatter(12,new RoundedBoxGeometry(.30,.52,.04,1,.008),glassy,(o,i)=>{const q=i%6;o.position.set(x+(q-2.5)*.61,i<6?.90:.21,z+.755);if(i>5)o.scale.y=.45});w.scatter(24,new RoundedBoxGeometry(.38,.045,.09,1,.01),stone,(o,i)=>{const q=i%6;o.position.set(x+(q-2.5)*.61,[1.19,.61,.345,.075][i/6|0]!,z+.78)});w.scatter(6,new THREE.BoxGeometry(.016,.52,.05),stone,(o,i)=>{o.position.set(x+(i-2.5)*.61,.90,z+.765)});w.scatter(26,new THREE.CylinderGeometry(.022,.030,.10,8),stone,(o,i)=>{o.position.set(x+(i-12.5)*.142,1.585,z+.60)});w.box(3.7,.03,.09,stone,[x,1.65,z+.60],undefined,.008)}
 // Drum and copper dome
 w.cyl(.86,.90,.34,stone,[0,2.02,z-.9],undefined,40);w.lathe([[.88,0],[.86,.06],[.82,.26],[.66,.50],[.38,.66],[.14,.72],[.001,.73]],copper,[0,2.16,z-.9]);
 // Flags, planters and lamps
 const flags=[-2.62,2.62].map((x,i)=>{w.cyl(.012,.016,2.1,w.mat(0xe6e6e6,{metalness:.6,roughness:.3}),[x,1.05,.2],undefined,10);w.ball(.026,gold,[x,2.12,.2],undefined,12);const g=new THREE.PlaneGeometry(.66,.36,w.seg(18),3);g.translate(.33,0,0);(g.getAttribute('position') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);const m=w.add(g,i?w.mat(0x24477c,{roughness:.6,side:THREE.DoubleSide}):red,[x+.012,1.90,.2]);return m})
 for(const x of [-1.95,1.95]){w.lathe([[.001,0],[.12,0],[.10,.05],[.07,.10],[.16,.24],[.19,.30],[.001,.28]],stone,[x,.0,.62]);w.scatter(60,new THREE.IcosahedronGeometry(.045,1),w.mat(0xffffff,{roughness:.8}),(o,i)=>{const a=w.rand()*TAU,b=Math.acos(1-w.rand()*1.3);o.position.set(x+.19*Math.sin(b)*Math.cos(a),.30+.17*Math.cos(b),.62+.19*Math.sin(b)*Math.sin(a));return[0xd8482f,0xf0a030,0x5f8f3f][i%3]})}
 // Maples ablaze
 const spots:V3[]=[[-5.35,0,.35],[-4.05,0,.55],[4.15,0,.5],[5.25,0,.2]],flame=[0xe0562a,0xf08a2c,0xf6b73a,0xc93a2c,0xf2a030,0xd9482a];for(const [x,,zz] of spots)w.tube([[x,0,zz],[x+.03,.34,zz],[x-.02,.72,zz]],.035,dark);const leaf=new THREE.IcosahedronGeometry(.055,0),per=w.mobile?110:300;w.scatter(spots.length*per,leaf,w.mat(0xffffff,{roughness:.75}),(o,i)=>{const k=i%spots.length,q=spots[k]!,lobe=Math.floor(w.rand()*5),a=lobe*1.26+k,cx=lobe?Math.cos(a)*.24:0,cy=lobe?.86+.10*Math.sin(a*2):1.12,cz=lobe?Math.sin(a)*.20:0,u=w.rand()*TAU,v=Math.acos(2*w.rand()-1),r=.27*Math.cbrt(w.rand());o.position.set(q[0]+cx+r*Math.sin(v)*Math.cos(u),cy+r*Math.cos(v)*.85,q[2]+cz+r*Math.sin(v)*Math.sin(u));o.rotation.set(w.rand()*3,w.rand()*3,0);o.scale.setScalar(.6+w.rand()*.8);return new THREE.Color(flame[k]!).offsetHSL((w.rand()-.5)*.05,0,(w.rand()-.5)*.14)})
 w.scatter(w.mobile?90:190,new THREE.CircleGeometry(.032,5),w.mat(0xffffff,{roughness:.8,side:THREE.DoubleSide}),(o,i)=>{const q=spots[i%4]!;o.position.set(q[0]+(w.rand()-.5)*1.9,.022+.004*w.rand(),q[2]+(w.rand()-.35)*1.4);o.rotation.set(-Math.PI/2+(w.rand()-.5)*.3,0,w.rand()*3,'YXZ');return flame[i%6]})
 // Counsel on their way up
 const suits=[0x26304a,0x4a4f5c,0x6e2430],folk=[[-.62,.0,1.35],[.30,.0,1.62],[-.42,.0,1.42]].map((q,i)=>{const g=w.group(w.scene,q[0]!,0,q[2]!),m=w.mat(suits[i]!,{roughness:.75}),skin=w.mat([0xe0ac85,0x8a5a3c,0xd49a74][i]!,{roughness:.6}),legs=[-1,1].map(s=>{const l=w.group(g,s*.022,.155,0);w.add(new THREE.CapsuleGeometry(.018,.11,4,8),m,[0,-.07,0],l);w.box(.028,.018,.05,dark,[0,-.146,.008],l,.006);return l});w.lathe([[.001,0],[.044,0],[.040,.06],[.056,.135],[.045,.158],[.018,.17],[.001,.172]],m,[0,.14,0],g).scale.z=.7;w.ball(.030,skin,[0,.343,0],g,14).scale.set(.9,1.12,.95);w.ball(.031,dark,[0,.352,-.006],g,12).scale.set(.98,1,.95);for(const s of [-1,1])w.tube([[s*.052,.285,0],[s*.066,.22,.006],[s*.062,.155,.016]],.013,m,g);if(i!==1)w.box(.018,.062,.085,w.mat(0x7a4a28,{roughness:.5}),[.066,.112,.02],g,.006);fuse(g,legs);return{g,legs}})
 // Distant hills and clouds
 for(const [hh,zz,c,s] of [[.95,-22,0xa9c0d4,3],[.62,-16,0x9db488,8]] as const){const g=new THREE.PlaneGeometry(60,4,w.seg(120),1),q=g.getAttribute('position');for(let i=0;i<q.count;i++)if(q.getY(i)>0)q.setY(i,-1+hh+.7*fbm(q.getX(i)*.22,s,4,s));const m=w.air(w.add(g,new THREE.MeshBasicMaterial({color:c}),[0,1,zz]));m.castShadow=false}
 const puffs=[[-7,3.6,-30,1.3],[-2.6,4.3,-30,.9],[5.2,3.9,-30,1.4],[10.5,4.6,-30,1]].map(([x,yy,zz,s],k)=>w.scatter(16,new THREE.SphereGeometry(.7,w.seg(16),w.seg(12)),w.mat(0xffffff,{roughness:1,emissive:0xcfe0f4,glow:.75,fog:false}),(o)=>{const a=(w.rand()-.5)*2;o.position.set(x!+a*2.0*s!,yy!+(.55*(1-a*a)*w.rand())*s!,zz!+w.rand());o.scale.set(s!*(1.1-.5*a*a),s!*(.62-.3*a*a),s!)},w.group(w.scene,0,0,k*.01)))
 for(const q of puffs)w.air(q).castShadow=q.receiveShadow=false
 const n=w.mobile?26:46,fall=w.scatter(n,new THREE.CircleGeometry(.030,5),w.mat(0xffffff,{roughness:.7,side:THREE.DoubleSide,emissive:0x8a3a10,glow:.25}),(o,i)=>flame[i%6]),sd=Array.from({length:n},()=>[w.rand(),w.rand(),w.rand()] as const),o=new THREE.Object3D();fall.receiveShadow=false
 for(const [x,,zz] of spots)w.contact(x,zz,.6,.4,.4,.018);const birds=w.scatter(7,(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.02,-.09,.035,0,0,0,-.02,0,0,.02,0,0,-.02,.09,.035,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(12).fill(0),2));g.computeVertexNormals();return g})(),new THREE.MeshBasicMaterial({color:0x4a5a70,side:THREE.DoubleSide}),()=>{});birds.castShadow=false
 fuse(w.scene,[...flags,...folk.map(f=>f.g)])
 return(t:number)=>{
  flags.forEach((m,k)=>{const q=m.geometry.getAttribute('position');for(let i=0;i<q.count;i++){const x=q.getX(i),a=x/.66;q.setZ(i,.07*a*Math.sin(x*9-t*4.2+k)+.02*a*Math.sin(x*17-t*6))}q.needsUpdate=true;m.geometry.computeVertexNormals()})
  for(let i=0;i<n;i++){const q=sd[i]!,f=(q[0]+t*(.055+.03*q[1]))%1,x=spots[i%4]![0]+(q[1]-.5)*1.3;o.position.set(x+.9*f+.12*Math.sin(t*1.7+q[2]*30),mix(1.15,.03,f),.5+(q[2]-.4)*1.5+.08*Math.cos(t*1.3+i));o.rotation.set(t*2.1+i,t*1.3+i*2,t*.9);o.scale.setScalar(Math.max(.001,smooth(0,.08,f)*smooth(1,.95,f)));o.updateMatrix();fall.setMatrixAt(i,o.matrix)}fall.instanceMatrix.needsUpdate=true
  for(let i=0;i<7;i++){const s=((t*.035+i*.018)%1),k=i-3;o.position.set(mix(-5.6,5.6,s)-Math.abs(k)*.16,2.05+.10*Math.sin(t*.4+i)+k*.03,-3-Math.abs(k)*.1);o.rotation.set(0,0,0);o.scale.set(1,.2+1.4*Math.sin(t*7+i*1.7),1);o.updateMatrix();birds.setMatrixAt(i,o.matrix)}birds.instanceMatrix.needsUpdate=true
  folk.forEach((f,i)=>{const dir=i===1?-1:1,s=((t*.030+[.30,.62,.33][i]!)%1),x=mix(-6.2,6.2,dir>0?s:1-s),q=t*5.2+i;f.g.position.set(x,.017+.006*Math.abs(Math.sin(q)),[1.35,1.75,1.42][i]!);f.g.rotation.y=dir*Math.PI/2;f.legs.forEach((l,k)=>{l.rotation.x=.55*Math.sin(q+k*Math.PI)})});puffs.forEach((q,i)=>{q.position.x=1.2*Math.sin(t*.02+i)})
 }
}
export default {
 kind:'theme',id:'law',title:'Law',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,hall,hero):createWorld(ctx,autumn,court)
} satisfies ThemeAsset
