import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, mix, mixRGB, rgb, smooth, TAU, type RGB } from '../../kit/noise.ts'

const clinic:Look={
 sky:{top:0xbfe3e6,horizon:0x5fa3a8,ground:0x17363b,power:.75},fog:{color:0x2c6a70,near:11,far:26},
 sun:{dir:[-.9,1.5,1.25],color:0xfff1dd,power:3.9,area:4.4},ambient:.62,
 camera:{pos:[.1,2.95,9.7],target:[0,2.02,0],fov:33,drift:.36},
 exposure:1.02,bloom:.26,bloomThreshold:1.3,tilt:.2,focusY:.5,shadowTint:0x6c8088,lightTint:0x86827a,print:{keep:[9,11],air:0,patch:[.60,.5,.95,1.05]}
}
const dusk:Look={
 sky:{top:0x0a2f86,horizon:0xdf9aa6,ground:0x26335a,power:.95},fog:{color:0xa88aa6,near:13,far:50},
 sun:{dir:[1.5,.8,1.1],color:0xffc7b0,power:2.0,area:7},ambient:.95,
 camera:{pos:[-.5,1.75,12.6],target:[0,1.06,0],fov:12.2,drift:.4},
 exposure:1.08,bloom:.7,tilt:.22,focusY:.42,shadowTint:0x68739a,lightTint:0x90807a,print:{keep:[9,11],air:.4,patch:[.5,.4,.58,.62]}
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
/** Two-stage heartbeat, 0..1 */
const beat=(t:number)=>{const p=t*1.05%1;return Math.exp(-(((p-.16)/.07)**2))+.5*Math.exp(-(((p-.42)/.08)**2))}

// Interventricular groove, from the root of the pulmonary trunk to the apex.
const groove=(x:number,y:number,z:number)=>Math.abs(x-(.20-.34*(y-.35)*.35+.10*Math.sin(y*3)))+Math.max(0,-z)*3
const heartField:Field=(x,y,z)=>{
 let d=limb(x,y,z,[.14,.20,-.04],[.34,-.70,.08],.64,.30);d=smin(d,limb(x,y,z,[-.26,.14,.18],[.06,-.60,.20],.49,.30),.12)
 d=smin(d,limb(x,y,z,[-.50,.56,.02],[-.46,.18,.04],.29,.33),.07);d=smin(d,limb(x,y,z,[.52,.62,-.08],[.36,.56,-.16],.20,.30),.07);d=smin(d,limb(x,y,z,[.50,.56,.20],[.62,.36,.22],.13,.08),.05)
 return d+.035*Math.exp(-((groove(x,y,z)/.055)**2))*smooth(.62,.3,y)+.008*fbm(x*6+z*3,y*6-z*2,3,4)
}
const heartTint=(x:number,y:number,z:number):RGB=>{
 const fat=clamp(Math.exp(-((groove(x,y,z)/.11)**2))*smooth(.7,.2,y)*.85+Math.exp(-(((y-.40-.12*x)/.09)**2))*.8*(fbm(x*5,z*5+y,3,8)*.5+.7)),fibre=.5+.5*fbm(x*3+y*5,y*3-x*4+z*3,4,2)
 return mixRGB(mixRGB(rgb(0x8d1c22),rgb(0xc8423c),fibre),rgb(0xe9b581),fat*.8)
}
/** Drop a drawn line onto the muscle so the coronary vessels hug it. */
const onHeart=(p:V3,lift:number):V3=>{let [x,y,z]=p;for(let i=0;i<8;i++){const e=.01,d=heartField(x,y,z)-lift,gx=(heartField(x+e,y,z)-heartField(x-e,y,z))/.02,gy=(heartField(x,y+e,z)-heartField(x,y-e,z))/.02,gz=(heartField(x,y,z+e)-heartField(x,y,z-e))/.02;x-=d*gx;y-=d*gy;z-=d*gz}return[x,y,z]}
function heart(w:World,parent:THREE.Object3D){
 const wet={roughness:.3,clearcoat:.85,clearcoatRoughness:.16},red=w.mat(0xc4302c,wet),blue=w.mat(0x3f62a8,wet),deep=w.mat(0x8f1a1e,wet)
 w.add(sculpt(heartField,[-1.05,-1.25,-.85],[1.05,1.1,.9],w.mobile?38:58,heartTint),w.mat(0xffffff,{...wet,vertexColors:true}),[0,0,0],parent)
 w.tube([[-.02,.42,.02],[-.10,.86,.06],[-.06,1.18,0],[.18,1.36,-.10],[.44,1.22,-.22],[.52,.88,-.32],[.52,.4,-.40]],.172,red,parent)
 for(const [x,h,l] of [[-.03,1.62,-.10],[.15,1.72,.02],[.33,1.60,.12]] as const){w.tube([[x,1.22,-.08],[x+l*.4,1.44,-.09],[x+l,h,-.10]],.062,red,parent);w.add(new THREE.CircleGeometry(.045,w.seg(16)),deep,[x+l,h+.002,-.10],parent,[-Math.PI/2,0,0])}
 w.tube([[.06,.38,.34],[.12,.72,.34],[.26,.95,.18],[.52,1.0,0],[.84,.98,-.06]],.150,blue,parent);w.tube([[.24,.94,.18],[.02,1.02,.02],[-.34,.98,-.16],[-.72,.94,-.16]],.112,blue,parent)
 w.tube([[-.50,.50,.02],[-.48,.92,0],[-.46,1.40,-.02]],.150,blue,parent);w.tube([[-.44,.1,-.12],[-.40,-.36,-.26],[-.38,-.66,-.30]],.125,blue,parent)
 for(const s of [-1,1])for(const y of [.60,.76])w.tube([[s*.5,y-.04,-.22],[s*.72,y,-.25],[s*.93,y+.05,-.26]],.062,red,parent)
 const vein=(pts:V3[],r:number,m:THREE.Material)=>w.tube(pts.map(p=>onHeart(p,r*.1)),r,m,parent)
 vein([[.17,.46,.7],[.20,.2,.8],[.19,-.08,.8],[.26,-.38,.7],[.31,-.66,.6],[.36,-.92,.35]],.030,red);vein([[.24,.38,.7],[.27,.1,.8],[.26,-.2,.75],[.33,-.5,.65]],.024,blue)
 vein([[.20,.12,.8],[.42,-.04,.7],[.60,-.24,.5],[.68,-.45,.3]],.020,red);vein([[.21,-.16,.8],[.38,-.34,.7],[.52,-.58,.45]],.017,red);vein([[-.10,.44,.7],[-.34,.28,.7],[-.50,.02,.6],[-.42,-.24,.6],[-.2,-.42,.6]],.026,red);vein([[-.44,.10,.6],[-.24,-.06,.8],[-.04,-.24,.8]],.017,red);vein([[.19,-.02,.8],[.02,-.14,.8],[-.08,-.34,.8]],.015,blue)
}
/** Back-lit chest film: spine, clavicles, ribs, lungs and the heart shadow. */
const film=(w:World)=>w.paint(192,232,(u,v)=>{
 const x=(u-.5)*2,y=(v-.5)*2,a=Math.abs(x),lung=smooth(1,.72,Math.hypot((a-.40)/.34,(y-.06)/(.70-.12*(a-.4))))
 const edge=smooth(.08,0,Math.abs(Math.hypot(a/.82,(y+.02)/1.02)-.86)),rib=smooth(.55,.95,Math.sin((y*8.2+a*a*5.4-a*1.3)*Math.PI*.8))*smooth(.86,.62,a)*smooth(.05,.16,a)*smooth(-.78,-.62,y)*smooth(.84,.7,y)
 const spine=smooth(.10,.055,a)*(.72+.28*smooth(-.2,.5,Math.sin(y*34))),clav=smooth(.055,.02,Math.abs(y-.76-.10*Math.sin(a*4.2)))*smooth(.78,.7,a)*smooth(.04,.1,a),core=smooth(1,.55,Math.hypot((x-.13)/.36,(y+.22)/.36))
 const k=clamp(.36-.26*lung+.34*rib+.42*spine+.44*clav+.36*core*(1-spine*.4)+.10*edge+.04*fbm(x*9,y*9,3,6))*smooth(1,.94,a)*smooth(1,.95,Math.abs(y));return mixRGB(rgb(0x05202e),rgb(0xd8f4ff),k)})
/** Patient monitor: three sweeping traces with phosphor decay. */
function monitorScreen(w:World){const u={uTime:{value:0}};w.clocks.push(u.uTime);return new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 q;uniform float uTime;
  float g(float x,float c,float s){x=(x-c)/s;return exp(-x*x);}
  float ecg(float x){x=fract(x);return .13*g(x,.18,.03)-.12*g(x,.27,.010)+g(x,.30,.013)-.26*g(x,.335,.012)+.22*g(x,.52,.05);}
  float pulse(float x){x=fract(x);return g(x,.3,.09)+.42*g(x,.52,.10);}
  float resp(float x){return .5+.5*sin(x*6.283);}
  float line(float d,float w){return exp(-d*d/(w*w));}
  void main(){float x=q.x/.76,h=fract(uTime/4.),age=fract(h-x+1.),fade=pow(1.-age,.7)*smoothstep(0.,.02,age);vec3 c=vec3(.004,.018,.024);
   vec2 gr=abs(fract(q*vec2(14.,10.))-.5);c+=vec3(.0,.03,.035)*smoothstep(.47,.5,max(gr.x,gr.y));float s=x*4.2;
   float d1=q.y-(.66+.24*ecg(s)),d2=q.y-(.36+.14*pulse(s+.04)),d3=q.y-(.12+.10*resp(s*.25));float m=step(x,1.)*fade;
   float sl=1.+18.*abs(ecg(s+.004)-ecg(s-.004));c+=m*(vec3(.15,2.2,.95)*line(d1,.016*min(sl,2.6))+vec3(2.2,.35,.28)*line(d2,.015)+vec3(.25,1.1,2.4)*line(d3,.014));
   vec2 k=q-vec2(.88,.76);k*=vec2(9.,8.);k.y-=abs(k.x)*.75;float b=fract(uTime*1.05);float r=.62+.16*exp(-pow((b-.16)/.07,2.));c+=vec3(1.9,.22,.2)*smoothstep(r,r-.12,length(k));
   for(int i=0;i<3;i++){float y=.44-float(i)*.15;vec2 e=abs(q-vec2(.88,y));float v=.5+.3*sin(uTime*(.6+.2*float(i))+float(i)*2.);float a=step(e.y,.035)*step(e.x,.085);c+=a*mix(vec3(.02,.05,.06),i==0?vec3(.15,1.4,.7):i==1?vec3(1.5,.4,.3):vec3(.25,.8,1.7),step((q.x-.795)/.17,v));}
   gl_FragColor=vec4(c*1.25,1.);}`})}
function monitor(w:World,g:THREE.Object3D,width:number,height:number,shell:THREE.Material,dark:THREE.Material){
 w.box(width+.18,height+.22,.24,shell,[0,0,-.13],g,.07);w.box(width+.06,height+.06,.05,dark,[0,.02,-.01],g,.02);const s=w.add(new THREE.PlaneGeometry(width,height),monitorScreen(w),[0,.02,.018],g);s.castShadow=s.receiveShadow=false
}
/** Theatre lamp: seven-lens petal head on a jointed arm. */
function theatreLamp(w:World,g:THREE.Object3D,white:THREE.Material,steel:THREE.Material){
 w.lathe([[.001,.26],[.30,.26],[.70,.20],[.98,.08],[1.0,.0],[.93,-.05],[.90,-.02],[.001,-.02]],white,[0,0,0],g);w.torus(.96,.035,steel,[0,0,0],g).rotation.x=Math.PI/2
 const lens=w.scatter(7,new THREE.CylinderGeometry(.225,.245,.05,w.seg(28)),w.mat(0xeaf8ff,{glow:2.7}),(o,i)=>{const a=i/6*TAU,r=i<6?.60:0;o.position.set(Math.cos(a)*r,-.045,Math.sin(a)*r)},g);lens.castShadow=false
 w.scatter(7,new THREE.TorusGeometry(.25,.022,w.seg(8),w.seg(28)),steel,(o,i)=>{const a=i/6*TAU,r=i<6?.60:0;o.position.set(Math.cos(a)*r,-.06,Math.sin(a)*r);o.rotation.x=Math.PI/2},g)
 w.lathe([[.001,-.40],[.05,-.40],[.06,-.34],[.055,-.06]],white,[0,0,0],g)
}
/** Hero: the cardiologist's bench. A beating heart model under the theatre lamp. */
function hero(w:World){
 const steel=w.mat(0xd3dcde,{metalness:1,roughness:.24}),white=w.mat(0xe9f1f0,{roughness:.3,clearcoat:.7,clearcoatRoughness:.15}),shell=w.mat(0x86a9b2,{roughness:.32,clearcoat:.7,clearcoatRoughness:.15}),dark=w.mat(0x14272c,{roughness:.35,clearcoat:.5}),top=w.mat(0x4c7f86,{roughness:.28,clearcoat:.6,clearcoatRoughness:.2,grain:'stone',grainScale:2,grainDepth:.15}),rubber=w.mat(0x15506b,{roughness:.38,clearcoat:.55,clearcoatRoughness:.3})
 w.add(new THREE.PlaneGeometry(4.6,5.2),soak(top,[.05,0,.1],[2.2,9,2.5],.1,.55),[.05,0,.1],w.scene,[-Math.PI/2,0,0]).castShadow=false
 // One floor stand carries the light box with the film of the day and, over the top, the theatre lamp
 const L=w.group(w.scene,.80,3.10,-2.12);w.box(1.60,2.06,.14,shell,[0,0,0],L,.06);const f=film(w),pane=w.add(new THREE.PlaneGeometry(1.44,1.86),w.mat(0xffffff,{map:f,emissiveMap:f,glow:1.0,roughness:.4}),[0,0,.08],L);pane.castShadow=false;w.box(1.3,.07,.08,steel,[0,.95,.12],L,.02)
 w.tube([[1.74,.06,-2.0],[1.74,1.6,-2.0],[1.74,3.2,-2.0],[1.74,4.35,-2.0],[1.58,4.90,-1.86],[1.05,5.04,-1.45],[.35,4.92,-.92],[-.10,4.60,-.6]],.05,shell);w.lathe([[.001,0],[.34,0],[.36,.03],[.31,.08],[.10,.12],[.06,.22]],shell,[1.74,0,-2.0]);for(const y of [2.5,3.7]){w.box(.26,.07,.07,steel,[1.66,y,-2.06],undefined,.02);w.cyl(.075,.075,.12,dark,[1.74,y,-2.0],undefined,20)}w.ball(.085,steel,[-.10,4.58,-.6],undefined,20)
 // Monitor on its arm
 const mon=w.group(w.scene,-1.02,2.05,-1.75);mon.rotation.y=.28;monitor(w,mon,1.30,1.0,white,dark);w.cyl(.05,.05,2,steel,[-1.08,1.0,-1.95]);w.cyl(.34,.40,.09,white,[-1.08,.045,-1.95])
 w.scatter(3,new THREE.CylinderGeometry(.035,.035,.03,w.seg(14)),dark,(o,i)=>{o.position.set(.30+i*.13,-.555,.0);o.rotation.x=Math.PI/2},mon)
 // Heart on its turned stand
 w.lathe([[.001,0],[.60,0],[.63,.03],[.60,.08],[.44,.12],[.14,.16],[.08,.24],[.001,.26]],dark,[0,0,0]);w.lathe([[.001,.0],[.34,.0],[.35,.02],[.001,.03]],steel,[0,.115,0]);w.cyl(.035,.045,1.0,steel,[.02,.66,0]);const h=w.group(w.scene,-.06,2.06,.05);h.scale.setScalar(1.02);h.rotation.set(.04,-.12,.02);const hm=w.group(h);heart(w,hm);fuse(hm)
 // Lamp
 const lamp=w.group(w.scene,-.10,4.58,-.6),bowl=w.group(lamp,0,-.27,0);lamp.rotation.set(-.42,0,-.14);bowl.scale.setScalar(.76);theatreLamp(w,bowl,shell,steel);fuse(lamp)
 w.lamp(0xeaf6ff,13,[-.28,4.0,.35],7);w.lamp(0xff6a58,2.4,[.4,1.0,1.3],3.4);w.lamp(0x49d6d0,4,[-1.9,2.3,-1.2],5);w.lamp(0x9fe0ff,4,[1.4,3.1,-2.2],4)
 const shaft=w.beam(0xd6f1ff,.20,.62,1.35,3.9,[-.12,2.42,-.25],[.05,0,-.03]);hush(shaft).renderOrder=4
 // Stethoscope sprawled across the bench
 const ring:V3[]=[[-1.42,.07,.94],[-1.15,.07,1.12],[-.78,.07,1.42],[-.20,.07,1.60],[.42,.07,1.46],[.72,.07,1.14],[.46,.10,.94],[.06,.15,1.12],[.02,.08,1.52],[.26,.10,1.80],[.44,.14,1.80]]
 w.tube(ring,.058,rubber);w.ball(.085,rubber,[-1.45,.08,.92],undefined,18);for(const [a,b,c] of [[[-1.70,.09,.74],[-1.98,.10,.74],[-2.12,.10,.93]],[[-1.68,.09,1.14],[-1.90,.10,1.32],[-2.12,.10,1.24]]] as [V3,V3,V3][]){w.tube([[-1.45,.08,.92],a,b,c],.026,steel);w.ball(.056,dark,c,undefined,14)}const chest=w.group(w.scene,.80,.06,1.72);chest.rotation.set(.16,.2,-.05);w.lathe([[.001,0],[.31,0],[.33,.025],[.33,.06],[.27,.10],[.13,.13],[.10,.20],[.13,.24],[.13,.27],[.001,.28]],steel,[0,0,0],chest);w.torus(.325,.024,dark,[0,.045,0],chest).rotation.x=Math.PI/2;w.tube([[-.05,.17,0],[-.22,.17,0],[-.34,.10,.0]],.045,steel,chest)
 // Bottles, swabs and a dish
 const amber=w.mat(0x7c3d10,{roughness:.12,clearcoat:1}),cap=w.mat(0xf2efe8,{roughness:.4});const bottle:[number,number][]=[[.001,0],[.17,0],[.18,.03],[.18,.42],[.10,.52],[.09,.60]];for(const [x,z,s] of [[1.12,-.85,1.15],[1.48,-.55,.9]] as const){w.lathe(bottle.map(([r,y])=>[r*s,y*s]),amber,[x,0,z]);w.cyl(.105*s,.105*s,.15*s,cap,[x,.66*s,z],undefined,24);w.cyl(.196*s,.196*s,.24*s,cap,[x,.23*s,z],undefined,32);w.box(.02,.08*s,.012,w.mat(0x2f9a96,{roughness:.5}),[x,.23*s,z+.198*s],undefined,.003);w.box(.08*s,.02,.012,w.mat(0x2f9a96,{roughness:.5}),[x,.23*s,z+.198*s],undefined,.003)}
 for(const [x,z,r,s] of [[0,0,.95,.6],[1.12,-.85,.36,.6],[1.48,-.55,.3,.6],[.80,1.72,.46,.6],[-1.08,-1.95,.6,.5]] as const)w.contact(x,z,r,r*.9,s)
 hush(w.motes(46,{box:[4,4.6,3],center:[0,2.5,.2],size:.024,color:0xcff4ff,power:1.1,flow:[.02,.035,0]}))
 fuse(w.scene,[h,lamp,mon])
 return(t:number)=>{const b=beat(t);hm.scale.set(1+.030*b,1-.018*b,1+.040*b);hm.rotation.y=.05*Math.sin(t*.42);h.rotation.y=-.12+.10*Math.sin(t*.27);lamp.rotation.z=-.14+.025*Math.sin(t*.5);lamp.rotation.x=-.42+.018*Math.sin(t*.37+1);mon.rotation.y=.28+.012*Math.sin(t*.4)}
}
/** Air ambulance. Nose toward −X. */
function helicopter(w:World){
 const g=w.group(),red=w.mat(0xd0382f,{roughness:.25,clearcoat:.9}),white=w.mat(0xf4f1ea,{roughness:.25,clearcoat:.9}),dark=w.mat(0x16222c,{roughness:.12,clearcoat:1}),steel=w.mat(0x9aa4aa,{metalness:1,roughness:.35})
 const f:Field=(x,y,z)=>{let d=Math.hypot(x/1.35,y,z*1.12)-.24;d=d*.9;d=smin(d,limb(x,y,z,[.24,.09,0],[.98,.13,0],.085,.032),.10);return smin(d,limb(x,y,z,[-.08,.24,0],[.22,.22,0],.055,.05),.08)}
 const paint=(x:number,y:number,z:number):RGB=>{const nose=x<-.11&&y>-.055&&y<.17&&(Math.abs(z)<.2||x<-.12),door=x>-.06&&x<.13&&y>-.01&&y<.13&&Math.abs(z)>.12;return nose||door?rgb(0x122232):y<-.03-.12*x||x>.72?rgb(0xd0382f):rgb(0xf4f1ea)}
 w.add(sculpt(f,[-.42,-.32,-.30],[1.1,.40,.30],w.mobile?46:70,paint),w.mat(0xffffff,{vertexColors:true,roughness:.22,clearcoat:1,clearcoatRoughness:.08}),[0,0,0],g)
 const fin=new THREE.Shape();fin.moveTo(.86,.10);fin.lineTo(1.02,.40);fin.lineTo(1.11,.40);fin.lineTo(1.05,.10);w.extrude(fin,.018,red,[0,0,-.009],g,.008);w.box(.10,.015,.42,red,[.86,.13,0],g,.006)
 for(const z of [-.17,.17]){w.tube([[-.34,-.30,z],[-.26,-.345,z],[.28,-.345,z]],.014,steel,g);for(const x of [-.12,.16])w.tube([[x,-.18,z*.6],[x,-.34,z]],.011,steel,g)}
 w.cyl(.02,.03,.16,steel,[.05,.34,0],g,10);
 const rotor=w.group(g,.05,.43,0),blade=w.scatter(4,new THREE.BoxGeometry(1.0,.008,.055),dark,(o,i)=>{const a=i/4*TAU;o.position.set(Math.cos(a)*.52,0,-Math.sin(a)*.52);o.rotation.y=a},rotor);w.cyl(.04,.04,.03,dark,[0,0,0],rotor,12);blade.castShadow=false
 const disc=w.add(new THREE.CircleGeometry(1.0,w.seg(48)),w.mat(0xcad6e4,{transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide,roughness:.5}),[0,.0,0],rotor,[-Math.PI/2,0,0]);disc.castShadow=false
 const tail=w.group(g,1.06,.24,.03);w.scatter(2,new THREE.BoxGeometry(.24,.02,.006),dark,(o,i)=>{o.rotation.z=i*Math.PI/2},tail)
 const beacon=w.mat(0xff4a3a,{glow:4});w.ball(.022,beacon,[.52,.235,0],g,10);w.ball(.026,w.mat(0xfff2d8,{glow:8}),[-.30,-.12,0],g,10);fuse(g,[rotor,tail]);return{g,rotor,tail}
}
/** Box ambulance, nose toward −X. */
function ambulance(w:World){
 const g=w.group(),white=w.mat(0xf6f3ec,{roughness:.25,clearcoat:.9}),teal=w.mat(0x1f9c98,{roughness:.3,clearcoat:.8}),dark=w.mat(0x101c26,{roughness:.1,clearcoat:1}),tyre=w.mat(0x17181b,{roughness:.8}),steel=w.mat(0xb8c0c4,{metalness:1,roughness:.3}),coral=w.mat(0xe85a4a,{roughness:.35,clearcoat:.6})
 const body=new THREE.Shape();body.moveTo(.72,.0);body.lineTo(.72,.60);body.lineTo(-.18,.60);body.lineTo(-.20,.50);body.lineTo(-.34,.48);body.lineTo(-.52,.26);body.lineTo(-.72,.21);body.lineTo(-.76,.0);body.closePath();w.extrude(body,.50,white,[0,.17,-.25],g,.035)
 for(const z of [-.292,.292]){w.box(1.42,.07,.012,teal,[-.01,.35,z],g,.004);w.box(1.42,.025,.012,coral,[-.01,.285,z],g,.004);const win=new THREE.Shape();win.moveTo(-.25,.38);win.lineTo(-.25,.52);win.lineTo(-.35,.52);win.lineTo(-.46,.38);w.extrude(win,.006,dark,[0,.10,z-.003],g,.004);w.box(.24,.11,.012,dark,[.42,.615,z],g,.02);w.box(.045,.16,.014,teal,[.10,.59,z],g,.006);w.box(.16,.045,.014,teal,[.10,.59,z],g,.006)}
 const glassy=w.box(.02,.24,.46,dark,[-.452,.55,0],g,.008);glassy.rotation.z=-.70;for(const x of [-.46,.42])for(const z of [-.22,.22]){const t=w.add(new THREE.CylinderGeometry(.135,.135,.10,w.seg(24)),tyre,[x,.135,z*1.16],g,[Math.PI/2,0,0]);t.castShadow=true;w.add(new THREE.CylinderGeometry(.065,.065,.108,w.seg(18)),steel,[x,.135,z*1.16],g,[Math.PI/2,0,0])}
 w.box(.03,.05,.40,steel,[-.785,.22,0],g,.01);for(const z of [-.19,.19])w.box(.03,.05,.09,w.mat(0xfff0cf,{glow:7}),[-.782,.315,z],g,.01)
 w.box(.10,.05,.44,dark,[-.24,.835,0],g,.015);const l=w.mat(0x38a8ff,{glow:3}),r=w.mat(0xff5a4c,{glow:3});const a=w.box(.09,.06,.17,l,[-.24,.85,-.125],g,.02),b=w.box(.09,.06,.17,r,[-.24,.85,.125],g,.02);fuse(g,[a,b]);return{g,l,r}
}
/** Wide: the emergency entrance at blue hour. Helicopter settling onto the roof pad. */
function campus(w:World){
 const stone=w.mat(0xd9dde2,{roughness:.8,grain:'plaster',grainScale:3,grainDepth:.4}),slab=w.mat(0x9aa7b4,{roughness:.6}),road=w.mat(0x3c4458,{roughness:.34,grain:'soil',grainScale:12,grainDepth:.3}),kerb=w.mat(0x8f96a3,{roughness:.8}),dark=w.mat(0x1d2836,{roughness:.4}),lawn=w.mat(0x4a7a66,{roughness:.95,grain:'foliage',grainScale:12}),teal=w.mat(0x2fd6c4,{glow:3.2}),line=w.mat(0xdfe6ea,{roughness:.6}),mullion=w.mat(0xeef2f4,{roughness:.4})
 const at:V3=[.2,0,.3],r:V3=[6.4,9,2.5];w.box(30,.2,3.2,soak(road,at,r),[0,-.1,2.0],undefined,.03);w.box(30,.26,14,soak(lawn,at,[6.4,9,3.4]),[0,-.12,-6.5],undefined,.03);w.box(30,.14,.16,soak(kerb,at,r),[0,.02,.42],undefined,.03);w.scatter(16,new THREE.BoxGeometry(.55,.006,.05),soak(line,at,r),(o,i)=>{o.position.set(i*1.1-8,.003,1.72)})
 w.box(7.6,.05,1.6,soak(w.mat(0x77818f,{roughness:.5,grain:'stone',grainScale:4}),[1.2,0,-.3],[3.9,9,2.5],.5),[1.2,.035,-.25],undefined,.02)
 // Hospital: podium, ward block and stair tower
 const lit:THREE.Color[]=[0xffd9a0,0xffc47c,0xfff0d2,0x8fd6e6,0x24384f,0x1b2c42].map(c=>new THREE.Color(c));const block=(x:number,y:number,z:number,bw:number,bh:number,bd:number,cols:number,rows:number)=>{
  w.box(bw,bh,bd,stone,[x,y+bh/2,z],undefined,.03);const cw=bw/cols,rh=bh/rows;
  const panes=w.scatter(cols*rows,new THREE.BoxGeometry(cw*.80,rh*.58,.02),new THREE.MeshBasicMaterial({color:new THREE.Color(1.25,1.25,1.25)}),(o,i)=>{o.position.set(x-bw/2+(i%cols+.5)*cw,y+(Math.floor(i/cols)+.52)*rh,z+bd/2+.004);const c=lit[Math.min(5,Math.floor(w.rand()**.8*6.4))]!;return c.clone().multiplyScalar(.75+w.rand()*.5)});panes.castShadow=false
  w.scatter(cols*rows,new THREE.BoxGeometry(cw*.02+.008,rh*.6,.035),mullion,(o,i)=>{o.position.set(x-bw/2+(i%cols+.36)*cw,y+(Math.floor(i/cols)+.52)*rh,z+bd/2+.012)});w.scatter(rows,new THREE.BoxGeometry(bw+.06,.03,.10),mullion,(o,i)=>{o.position.set(x,y+(i+1)*rh-.02,z+bd/2+.03)})}
 block(2.55,.06,-1.9,3.3,1.62,1.3,11,5);block(-.55,.06,-1.6,3.1,1.02,1.4,9,3);block(4.65,.06,-1.7,1.15,1.16,1.3,4,3);w.box(3.2,.06,1.46,slab,[-.55,1.10,-1.6],undefined,.02);w.box(3.4,.07,1.36,slab,[2.55,1.71,-1.9],undefined,.02)
 w.box(.62,1.98,.62,w.mat(0x2f8f93,{roughness:.45}),[1.02,1.05,-1.08],undefined,.03);for(const [a,b] of [[.13,.40],[.40,.13]] as const)w.box(a,b,.05,teal,[1.02,1.62,-.75],undefined,.02)
 // Entrance: canopy, glowing lobby, bollards
 w.box(1.7,.075,.95,mullion,[-.55,.60,-.55],undefined,.03);w.box(1.66,.02,.03,teal,[-.55,.60,-.065],undefined,.008);for(const x of [-1.28,.18])w.cyl(.025,.025,.56,dark,[x,.32,-.16],undefined,12);const lobby=w.box(1.5,.46,.04,w.mat(0xffd8a0,{glow:1.7}),[-.55,.31,-.88],undefined,.01);lobby.castShadow=false;w.scatter(7,new THREE.BoxGeometry(.022,.46,.05),dark,(o,i)=>{o.position.set(-1.27+i*.24,.31,-.86)})
 const people=w.scatter(4,new THREE.CapsuleGeometry(.035,.12,4,10),w.mat(0xffffff,{roughness:.7}),(o,i)=>{o.position.set([-.95,-.80,-.2,.35][i]!,.18,[-.6,-.55,-.62,-.1][i]!);return[0xdff2f0,0x2f8f93,0xf0ede6,0x35506e][i]});w.scatter(4,new THREE.SphereGeometry(.032,12,8),w.mat(0xd9a07c,{roughness:.6}),(o,i)=>{o.position.set([-.95,-.80,-.2,.35][i]!,.32,[-.6,-.55,-.62,-.1][i]!)})
 // Helipad on the podium roof
 w.lathe([[.001,.0],[.86,.0],[.90,.03],[.90,.07],[.86,.09],[.001,.09]],w.mat(0x3c4a5c,{roughness:.6}),[-.95,1.16,-1.55],undefined,false);const ring=w.torus(.72,.014,w.mat(0xffd27a,{glow:1.6}),[-.95,1.255,-1.55]);ring.rotation.x=Math.PI/2;w.scatter(12,new THREE.SphereGeometry(.022,8,6),w.mat(0x7ff0d8,{glow:5}),(o,i)=>{o.position.set(-.95+Math.cos(i/12*TAU)*.86,1.27,-1.55+Math.sin(i/12*TAU)*.86)})
 const heli=helicopter(w);heli.g.scale.setScalar(.80);const amb=ambulance(w);amb.g.scale.setScalar(.92)
 // Trees and street lamps
 const trunk=w.mat(0x4a3a34,{roughness:.9}),leaves:V3[]=[[-3.2,0,-.7],[-4.35,0,-1.1],[-5.4,0,-.5],[3.7,0,-.35],[5.15,0,-.55],[5.85,0,-1],[-2.5,0,-1.4]];w.scatter(leaves.length,new THREE.CylinderGeometry(.02,.035,.5,8),trunk,(o,i)=>{const p=leaves[i]!;o.position.set(p[0],.28,p[2])});const leaf=new THREE.IcosahedronGeometry(.085,0);w.scatter(leaves.length*(w.mobile?46:90),leaf,w.mat(0xffffff,{roughness:.85}),(o,i)=>{const p=leaves[i%leaves.length]!,a=w.rand()*TAU,y=w.rand(),r=Math.sqrt(w.rand())*.34*Math.sin(Math.PI*(.12+.8*y));o.position.set(p[0]+Math.cos(a)*r,.42+y*.82,p[2]+Math.sin(a)*r);o.rotation.set(w.rand()*3,w.rand()*3,0);o.scale.setScalar(.6+w.rand()*.7);return new THREE.Color([0x2c5f56,0x3a7a63,0x4c8f6c][i%3]!).multiplyScalar(.6+.5*y)})
 const posts=[-3.7,3.05,5.25];for(const x of posts){w.tube([[x,0,.5],[x,.98,.5],[x+.05,1.10,.5],[x+.26,1.12,.5]],.014,dark);w.box(.15,.02,.05,w.mat(0xffdba6,{glow:7}),[x+.27,1.105,.5],undefined,.006)}
 // Distant city and hills
 const towers=Array.from({length:44},(_,i)=>{const near=i%2;return{x:(i-22)*.86+w.rand()*.4,h:(near?.7:1.35)+w.rand()**2*(near?1.0:1.7),b:.45+w.rand()*.5,z:near?-12:-17}})
 w.air(w.scatter(towers.length,new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff}),(o,i)=>{const q=towers[i]!;o.position.set(q.x,q.h/2-.2,q.z);o.scale.set(q.b,q.h,.6);return i%2?0x4d5590:0x7a72a4}))
 w.air(w.scatter(w.mobile?120:240,new THREE.PlaneGeometry(.045,.055),new THREE.MeshBasicMaterial({color:new THREE.Color(1.7,1.25,.8),fog:false}),(o,i)=>{const q=towers[(i*2+1)%towers.length]!,c=Math.floor(q.b/.11);o.position.set(q.x-q.b/2+(Math.floor(w.rand()*(c-1))+1)*.11,.25+Math.floor(w.rand()*(q.h-.55)/.12)*.12,q.z+.32)}))
 w.lamp(0xffc98a,5,[-.55,.42,-.3],3.2);w.lamp(0xffd2a0,3.4,[-3.4,1.0,.6],3);const wash=w.lamp(0x4aa8ff,2,[-2.0,.9,1.1],2.6);w.lamp(0x36e0cc,2.2,[1.02,1.6,-.45],1.8)
 w.steam([4.4,1.75,-2.3],.8,.9,0xcfd8f0,.22,.25);w.motes(40,{box:[12,2.2,2],center:[0,1.2,.6],size:.016,color:0xffd9b0,power:.9,flow:[.05,.02,0]});w.contact(-.95,-1.55,.7,.5,.5,1.262)
 fuse(w.scene,[heli.g,amb.g,people])
 return(t:number)=>{
  const h=.5-.5*Math.cos(t*TAU/16);heli.g.position.set(-.86+.12*Math.sin(t*TAU/16),1.60+.40*h,-1.45);heli.g.rotation.set(.03*Math.sin(t*1.1),.42+.10*Math.sin(t*TAU/16+.6),.05*Math.sin(t*TAU/16));heli.rotor.rotation.y=-t*14.3;heli.tail.rotation.z=t*17
  const s=(t+8.6)/22%1,x=mix(8.2,-8.2,s);amb.g.position.set(x,.004+.006*Math.sin(t*7),1.16);wash.position.x=x-.2;const p=.5+.5*Math.sin(t*3.1);amb.l.emissiveIntensity=1+7*p;amb.r.emissiveIntensity=1+7*(1-p);wash.intensity=1+2.2*p
 }
}
export default {
 kind:'theme',id:'medicine',title:'Medicine',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,clinic,hero):createWorld(ctx,dusk,campus)
} satisfies ThemeAsset
