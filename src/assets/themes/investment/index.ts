import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, mix, mixRGB, noise, rgb, smooth, TAU, type RGB } from '../../kit/noise.ts'

const terrace:Look={
 sky:{top:0xff8a4e,horizon:0xffeaba,ground:0xd2a48a,power:1.15},fog:{color:0xffd2b4,near:12,far:46},
 sun:{dir:[-1.35,1.0,1.35],color:0xffd3a0,power:4.2,area:4.6},ambient:.72,
 camera:{pos:[.15,2.35,9.8],target:[0,2.06,0],fov:33,drift:.36},
 exposure:.95,bloom:.55,tilt:.24,focusY:.5,shadowTint:0x8a7aa0,lightTint:0x90847a,saturation:1.1,print:{keep:[9,11],air:.5,patch:[.66,.5,.56,.68]}
}
const dawn:Look={
 sky:{top:0xd0408c,horizon:0xffbc62,ground:0x6a5a88,power:1.2},fog:{color:0xffb070,near:14,far:46},
 sun:{dir:[1.2,.75,1.35],color:0xffc48a,power:4.4,area:7},ambient:.75,
 camera:{pos:[-.7,1.0,12.6],target:[0,1.14,0],fov:12,drift:.45},
 exposure:.98,bloom:.7,tilt:.16,focusY:.42,shadowTint:0x7a6fa8,lightTint:0x948070,saturation:1.1,print:{keep:[9,11],air:.45,patch:[.5,.4,.58,.64]}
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
const gilt=(w:World)=>w.mat(0xffd35e,{metalness:1,roughness:.2})
const coin=(w:World,r:number,h:number,seg=22)=>new THREE.LatheGeometry(([[.001,-h*.3],[r*.80,-h*.3],[r*.86,-h*.5],[r*.98,-h*.5],[r,-h*.35],[r,h*.35],[r*.98,h*.5],[r*.86,h*.5],[r*.80,h*.3],[r*.42,h*.3],[r*.34,h*.5],[.001,h*.5]] as const).map(([a,b])=>new THREE.Vector2(a,b)),w.seg(seg))
/** Hero: the family money tree catches the first light. */
function hero(w:World){
 const gold=gilt(w),white=w.mat(0xfdf4ea,{roughness:.35,clearcoat:.5}),stone=w.mat(0xf2dcc8,{roughness:.8,grain:'stone',grainScale:3,grainDepth:.3}),teal=w.mat(0x1f7f86,{roughness:.16,clearcoat:1,clearcoatRoughness:.06}),bark=w.mat(0xffffff,{roughness:.85,vertexColors:true,grain:'wood',grainScale:2,grainDepth:1.6}),copper=w.mat(0xe08a58,{metalness:1,roughness:.24}),soil=w.mat(0x4a3024,{roughness:1,grain:'soil',grainScale:4})
 // Terrace, balustrade and hazy city
 const at:V3=[0,0,.6],r:V3=[2.5,9,2.7],flag=soak(stone,at,r),rail=soak(white,[0,.6,-1.9],[2.35,9,9],.3);w.box(12,.3,7,flag,[0,-.16,.6],undefined,.04);w.scatter(16*8,new RoundedBoxGeometry(.72,.04,.72,1,.010),flag,(o,i)=>{o.position.set((i%16-7.5)*.75,-.012,3.6-Math.floor(i/16)*.75);const k=.90+.14*w.rand();return new THREE.Color(k,k*.985,k*.97)})
 const bz=-1.9;w.box(12,.16,.40,rail,[0,.08,bz],undefined,.03);w.box(12,.13,.46,rail,[0,1.05,bz],undefined,.04);w.scatter(17,new THREE.LatheGeometry(new THREE.SplineCurve([[.06,0],[.09,.04],[.05,.12],[.12,.32],[.055,.56],[.05,.66],[.09,.74],[.08,.82]].map(([a,b])=>new THREE.Vector2(a,b))).getPoints(w.seg(26)),w.seg(18)),rail,(o,i)=>{o.position.set((i-8)*.34+.1,.16,bz)})
 const disc=w.add(new THREE.CircleGeometry(2.3,w.seg(64)),new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,1.75,.95),fog:false}),[1.9,3.5,-30]);w.air(disc).castShadow=false;const halo=w.add(new THREE.PlaneGeometry(22,22),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;void main(){float a=pow(max(0.,1.-length(q)),2.2);gl_FragColor=vec4(1.5,.86,.42,a*.75);}'}),[1.9,3.5,-29.5]);hush(halo).castShadow=false
 for(const [n,z,c,h0,h1] of [[15,-26,0xf2c79a,1.2,4.2],[13,-19,0xe0a084,.6,3.0],[12,-13,0xb87c78,.2,1.7]] as const)w.air(w.scatter(n,new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:c}),(o,i)=>{const h=h0+w.rand()*h1;o.position.set((i-n/2)*(z*-.055)+w.rand()*.4,h/2-.8,z);o.scale.set(.45-z*.012+w.rand()*.5,h,.5)})).castShadow=false
 // Glazed pot
 w.lathe([[.001,.06],[.44,.06],[.47,.0],[.52,.0],[.56,.08],[.72,.34],[.84,.66],[.86,.84],[.93,.88],[.95,.95],[.92,1.0],[.80,.98],[.78,.90],[.001,.90]],teal,[0,0,.1]);for(const y of [.30,.78])w.torus(y<.5?.705:.862,.016,gold,[0,y,.1]).rotation.x=Math.PI/2;w.add(new THREE.CircleGeometry(.80,w.seg(40)),soil,[0,.925,.1],undefined,[-Math.PI/2,0,0]);w.contact(0,.1,1.15,.95,.6)
 w.scatter(16,new THREE.CylinderGeometry(.052,.052,.02,w.seg(18)),gold,(o,i)=>{const a=i/16*TAU,r=.803;o.position.set(Math.cos(a)*r,.56,.1+Math.sin(a)*r);o.rotation.set(Math.PI/2-.42,0,0);o.rotation.set(0,-a+Math.PI/2,0);o.rotateX(Math.PI/2+.42)})
 // Trunk: twin leaders twisting out of flared roots
 const seg=(x:number,y:number,z:number,q:readonly (readonly [number,number,number,number])[],k:number)=>{let d=9;for(let i=0;i<q.length-1;i++){const a=q[i]!,b=q[i+1]!;d=smin(d,limb(x,y,z,[a[0],a[1],a[2]],[b[0],b[1],b[2]],a[3],b[3]),k)}return d}
 const main=[[0,-.08,0,.19],[.08,.35,.02,.140],[-.10,.80,.05,.122],[-.02,1.20,0,.108],[.16,1.62,-.03,.085],[.10,2.05,0,.055]] as const,b1=[[-.06,.92,.04,.11],[-.40,1.30,.10,.082],[-.62,1.66,.06,.05]] as const,b2=[[.04,1.32,0,.10],[.42,1.55,.05,.07],[.70,1.86,.02,.045]] as const,b3=[[.10,1.62,0,.07],[-.14,1.95,-.16,.055],[-.30,2.30,-.10,.035]] as const
 const trunk:Field=(x,y,z)=>{const s=Math.sin(y*2.4)*.05;x-=s*.4;let d=seg(x,y,z,main,.05);d=smin(d,seg(x,y,z,b1,.04),.07);d=smin(d,seg(x,y,z,b2,.04),.07);d=smin(d,seg(x,y,z,b3,.04),.06);for(let i=0;i<5;i++){const a=i*1.257+.4;d=smin(d,limb(x,y,z,[0,.10,0],[Math.cos(a)*.42,-.10,Math.sin(a)*.42],.09,.045),.10)}const a=Math.atan2(z,x);return d+.014*Math.sin(a*7+y*7+2*noise(x*4,y*4))*smooth(1.8,.4,y)}
 const tree=w.group(w.scene,0,.95,.1);w.add(sculpt(trunk,[-.85,-.16,-.55],[.9,2.5,.55],w.mobile?52:84,(x,y,z)=>mixRGB(rgb(0x6d4632),rgb(0xb98560),clamp(.45+.8*fbm(x*8+z*6,y*3,3,5)))),bark,[0,0,0],tree)
 // Crown: jade leaves and struck-gold fruit on five cloud pads
 const pads:readonly (readonly [number,number,number,number,number])[]=[[-.70,1.88,.10,.50,.33],[.74,2.06,.06,.48,.32],[.06,2.28,.20,.60,.38],[-.40,2.66,-.08,.54,.36],[.34,2.84,-.02,.54,.40]],crown=w.group(tree)
 const leaf=new THREE.SphereGeometry(1,w.seg(8),w.seg(5));leaf.scale(.050,.010,.084);leaf.translate(0,0,.07);const on=(o:THREE.Object3D,i:number,out:number)=>{const q=pads[i%pads.length]!,u=w.rand()*TAU,v=Math.acos(1-1.62*w.rand()),r=Math.cbrt(.45+.55*w.rand())*out;o.position.set(q[0]+Math.sin(v)*Math.cos(u)*q[3]*r,q[1]+Math.cos(v)*q[4]*r,q[2]+Math.sin(v)*Math.sin(u)*q[3]*.85*r);return[u,v] as const}
 w.scatter(w.mobile?620:1500,leaf,w.mat(0xffffff,{roughness:.42,clearcoat:.3,side:THREE.DoubleSide}),(o,i)=>{const [u,v]=on(o,i,1);o.rotation.set((w.rand()-.5)*1.4,-u+Math.PI/2+(w.rand()-.5),0,'YXZ');o.scale.setScalar(.8+.5*w.rand());return new THREE.Color([0x3f9a6c,0x74c486,0xa9e0a0,0x4fb283][i%4]!).multiplyScalar(.62+.55*smooth(2.4,.2,v))},crown)
 const fruitN=w.mobile?56:84,fruitGeo=coin(w,.098,.022,20);fruitGeo.rotateX(Math.PI/2);w.scatter(fruitN,fruitGeo,gold,(o,i)=>{const [u]=on(o,i,1.10);o.rotation.set((w.rand()-.5)*.5,Math.PI/2-u+(w.rand()-.5)*.9,(w.rand()-.5)*.4,'YXZ');if(o.position.z<-.1)o.position.z*=-.8;o.scale.setScalar(.85+.35*w.rand())},crown)
 // Watering can pours light on the roots
 const can=w.group(w.scene,-.90,2.02,1.02);can.rotation.y=.42;can.scale.setScalar(.88);const cb=w.group(can);w.lathe([[.001,-.24],[.25,-.24],[.27,-.21],[.235,.18],[.245,.21],[.225,.21],[.22,.17],[.001,.10]],copper,[0,0,0],cb);w.tube([[.22,-.12,0],[.40,-.02,0],[.52,.20,0],[.60,.27,0]],.034,copper,cb);const rose=w.group(cb,.63,.30,0);rose.rotation.z=-.95;w.lathe([[.03,-.05],[.085,.03],[.088,.05],[.001,.062]],copper,[0,0,0],rose);w.tube([[-.22,.12,0],[-.42,.16,0],[-.44,-.05,0],[-.25,-.16,0]],.022,copper,cb);w.tube([[-.18,.20,0],[-.05,.40,0],[.12,.38,0],[.18,.20,0]],.022,copper,cb)
 const drops=w.scatter(w.mobile?40:80,new THREE.SphereGeometry(.013,8,6),w.mat(0xfff0cf,{roughness:.05,clearcoat:1,emissive:0xffc060,glow:1.2}),()=>{});drops.castShadow=false;const ds=Array.from({length:drops.count},()=>[w.rand(),w.rand(),w.rand()] as const),o=new THREE.Object3D()
 // Savings, compounding from left to right
 const stacks:V3[]=[];([[-1.06,1.72,3],[-.72,1.86,6],[-.38,1.98,10],[-.02,2.06,15]] as const).forEach(([x,z,n])=>{for(let i=0;i<n;i++)stacks.push([x+(w.rand()-.5)*.016,.024+i*.040,z+(w.rand()-.5)*.016]);w.contact(x,z,.27,.22,.55,.018)});const spare:V3[]=[[.52,.024,2.12],[.78,.024,1.86],[.40,.024,1.76]];w.scatter(stacks.length+spare.length,coin(w,.152,.040,28),gold,(o,i)=>{o.position.set(...(stacks[i]??spare[i-stacks.length]!));o.rotation.y=w.rand()*TAU})
 // A sprout in a tiny pot: the next generation
 w.lathe([[.001,0],[.14,0],[.19,.24],[.215,.25],[.215,.30],[.18,.30],[.17,.26],[.001,.25]],w.mat(0xe0785a,{roughness:.8,grain:'plaster'}),[1.02,.01,1.55]);w.contact(1.02,1.55,.30,.24,.55,.018);const sprout=w.group(w.scene,1.02,.26,1.55);w.tube([[0,0,0],[.012,.14,0],[-.01,.28,0]],.013,w.mat(0x6fb36a,{roughness:.5}),sprout);const big=new THREE.SphereGeometry(1,14,8);big.scale(.055,.010,.11);big.translate(0,0,.10);w.scatter(4,big,w.mat(0x7cc979,{roughness:.4,side:THREE.DoubleSide}),(o,i)=>{o.position.set(0,i<2?.27:.17,0);o.rotation.set(-.55,i*Math.PI+(i>1?1.2:.3),0,'YXZ')},sprout);w.add(coin(w,.062,.016,18),gold,[-.01,.345,0],sprout,[Math.PI/2,0,0])
 // Loose coins drift down like petals
 const fallG=coin(w,.085,.02,18),fall=w.scatter(7,fallG,gold,()=>{});hush(w.motes(60,{box:[3.4,3.6,2.6],center:[0,2.8,.3],size:.026,color:0xffd68a,power:1.8,flow:[.03,.04,0]}))
 w.lamp(0xffb877,7,[1.6,3.4,-1.4],6);w.lamp(0xffe0b8,6,[-1.5,1.6,3.0],6);hush(w.beam(0xffcf94,.22,.5,1.5,5.4,[.75,3.1,-1.1],[.25,0,-.42])).renderOrder=4
 fuse(w.scene,[tree,can,sprout]);fuse(cb)
 return(t:number)=>{
  crown.rotation.z=.012*Math.sin(t*.9);crown.rotation.y=.03*Math.sin(t*.6);crown.position.x=.012*Math.sin(t*.9+.4);sprout.rotation.z=.07*Math.sin(t*1.2);const pour=.5+.5*Math.sin(t*.55+.3);cb.rotation.z=-.42-.10*pour;can.position.y=2.02+.03*Math.sin(t*.8)
  cb.updateMatrix();can.updateMatrix();const q=new THREE.Vector3(.68,.33,0).applyMatrix4(cb.matrix).applyMatrix4(can.matrix);for(let i=0;i<ds.length;i++){const s=ds[i]!,f=(s[0]+t*1.15)%1,vx=.42+.22*s[1];o.position.set(q.x+vx*f*.62+(s[2]-.5)*.05,q.y-.05*f-1.02*f*f-(s[1]-.5)*.05,q.z-.45*f+(s[2]-.5)*.16*(1+f));const e=smooth(0,.05,f)*smooth(1,.94,f)*(.6+.6*s[2]);o.rotation.set(0,0,0);o.scale.set(e+.0001,e*1.6+.0001,e+.0001);o.updateMatrix();drops.setMatrixAt(i,o.matrix)}drops.instanceMatrix.needsUpdate=true
  for(let i=0;i<7;i++){const f=(i/7+t*.065)%1,x=[-.9,.75,-.35,1.05,.2,-1.1,.5][i]!;o.position.set(x+.10*Math.sin(t*1.1+i*2),mix(3.4,.05,f),.75+.09*i+.08*Math.cos(t*.9+i));o.rotation.set(t*1.9+i,t*.8+i*2,.4*Math.sin(t+i));o.scale.setScalar(Math.max(.0001,smooth(0,.06,f)*smooth(1,.96,f)));o.updateMatrix();fall.setMatrixAt(i,o.matrix)}fall.instanceMatrix.needsUpdate=true
 }
}
// Charging bull, facing +X. Withers at y≈1.5.
const bullBody:Field=(x,y,z)=>{
 const a=Math.abs(z);let d=limb(x,y,z,[.52,1.02,0],[-.72,1.05,0],.39,.30);d=smin(d,limb(x,y,z,[.52,1.30,0],[.10,1.22,0],.27,.22),.16);d=smin(d,limb(x,y,z,[.60,.80,0],[-.40,.90,0],.28,.20),.12);if(x>-.1)d=smin(d,bullHead(x-.96,y-1.16,z),.14)
 d=smin(d,Math.hypot((x-.56)/1.05,(y-.98)/1.2,a-.20)-.27,.10);d=smin(d,Math.hypot((x+.76)/1.0,(y-.98)/1.18,a-.17)-.26,.10)
 // Off fore (planted), hind pair driving back
 d=smin(d,limb(x,y,z,[.46,.86,-.22],[.36,.46,-.24],.165,.085),.07);d=smin(d,limb(x,y,z,[.36,.46,-.24],[.44,.10,-.24],.078,.058),.03);d=smin(d,limb(x,y,z,[.44,.10,-.24],[.50,.03,-.24],.072,.066),.02)
 for(const [s,k] of [[1,0],[-1,.20]] as const){const zz=s*.21;d=smin(d,limb(x,y,z,[-.80+k*.4,.92,zz],[-.74+k,.54,zz],.225,.115),.08);d=smin(d,limb(x,y,z,[-.74+k,.54,zz],[-1.02+k,.34,zz],.108,.070),.04);d=smin(d,limb(x,y,z,[-1.02+k,.34,zz],[-.98+k,.08,zz],.066,.052),.03);d=smin(d,limb(x,y,z,[-.98+k,.08,zz],[-.91+k,.03,zz],.068,.064),.02)}
 // Muscle partings and ribs
 d+=.022*Math.exp(-(((x-.24+.18*(y-1))/.045)**2))*smooth(.05,.2,a)*smooth(.62,.8,y)+.018*Math.exp(-(((x+.46-.25*(y-1))/.045)**2))*smooth(.05,.2,a)*smooth(.62,.8,y)+.006*Math.sin(x*34)*smooth(.12,-.02,Math.abs(x+.10)-.26)*smooth(.1,.25,a)
 return d+.006*fbm(x*7,y*7+z*5,3,3)
}
const bullHead:Field=(x,y,z)=>{const a=Math.abs(z);let d=limb(x,y,z,[-.50,.14,0],[.06,.0,0],.33,.20);d=smin(d,limb(x,y,z,[-.40,-.12,0],[.02,-.22,0],.20,.055),.10);d=smin(d,limb(x,y,z,[.10,.02,0],[.35,-.30,0],.200,.125),.07);d=smin(d,limb(x,y,z,[.34,-.29,.03],[.40,-.35,-.03],.136,.136),.03);d=smin(d,Math.hypot(x-.13,y-.15,z)-.15,.05);d=smin(d,limb(x,y,z,[.20,.06,.10],[.20,.06,-.10],.07,.07),.04);d+=.03*Math.exp(-((Math.hypot(x-.515,y+.300,a-.065)/.026)**2));d+=.012*Math.exp(-(((y+.44+.3*(x-.4))/.012)**2))*smooth(.30,.40,x);const curl=.018*Math.max(0,Math.sin(x*30+3*Math.sin(z*18)))*Math.max(0,Math.sin(z*30+y*22))*smooth(.02,.16,y)*smooth(-.25,.0,x);return d-curl-.010*Math.max(0,Math.sin(a*22+x*17+y*9))*smooth(.0,-.25,x)}
function bull(w:World){
 const g=w.group(),bronze=w.mat(0xd9964a,{metalness:1,roughness:.31}),horn=w.mat(0xfff0cf,{roughness:.2,clearcoat:.9});w.add(sculpt(bullBody,[-1.2,-.06,-.56],[1.6,1.74,.56],w.mobile?72:116),bronze,[0,0,0],g)
 const head=w.group(g,.96,1.16,0);for(const s of [-1,1]){const pts:V3[]=[[.12,.17,s*.13],[.13,.21,s*.28],[.20,.27,s*.39],[.32,.40,s*.40],[.40,.52,s*.34]];pts.slice(0,-1).forEach((q,i)=>{const b=pts[i+1]!,A=new THREE.Vector3(...q),B=new THREE.Vector3(...b),m=w.add(new THREE.CylinderGeometry([.052,.043,.030,.010][i]!,[.060,.052,.043,.030][i]!,A.distanceTo(B)*1.06,w.seg(14)),horn,[(q[0]+b[0])/2,(q[1]+b[1])/2,(q[2]+b[2])/2],head);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize())});const ear=w.ball(.10,bronze,[.0,.10,s*.26],head,16);ear.scale.set(.42,.55,1.25);ear.rotation.x=s*.35;w.ball(.030,w.mat(0x140c08,{roughness:.05,clearcoat:1}),[.235,.052,s*.135],head,14);w.ball(.008,w.mat(0xfff3d8,{glow:3}),[.252,.066,s*.155],head,8)}
 const nose=w.torus(.055,.012,gilt(w),[.525,-.40,0],head);nose.rotation.y=Math.PI/2
 const leg=w.group(g,.50,.90,.22);const f:Field=(x,y,z)=>{let d=limb(x,y,z,[0,0,0],[.20,-.34,0],.165,.088);d=smin(d,limb(x,y,z,[.20,-.34,0],[.02,-.60,0],.080,.055),.03);return smin(d,limb(x,y,z,[.02,-.60,0],[.0,-.69,0],.064,.062),.02)};w.add(sculpt(f,[-.2,-.8,-.2],[.34,.2,.2],w.mobile?26:36),bronze,[0,0,0],leg)
 const tail=w.group(g,-1.02,1.20,0);w.tube([[.08,.0,0],[-.10,.10,0],[-.24,.06,.02],[-.32,-.10,.03],[-.44,-.16,.02]],.028,bronze,tail);const tuft=w.ball(.075,bronze,[-.51,-.17,.02],tail,16);tuft.scale.set(1.5,.7,.7);tuft.rotation.z=.1;return{g,leg,tail}
}
/** Wide: a skyline of candlesticks, and the bull that drives it. */
function skyline(w:World){
 const stone=w.mat(0xcbb2a6,{roughness:.6,grain:'stone',grainScale:4,grainDepth:.35}),gold=gilt(w)
 const at:V3=[.1,0,.4],r:V3=[6.3,9,2.3],quay=soak(stone,at,r);w.box(34,.3,3.4,quay,[0,-.15,.55],undefined,.03);w.scatter(48,new RoundedBoxGeometry(.90,.05,.90,1,.012),quay,(o,i)=>{o.position.set((i%16-7.5)*.94,-.012,1.7-Math.floor(i/16)*.94);const k=.84+.2*w.rand();return new THREE.Color(k,k*.97,k*.95)});w.box(34,.14,.20,soak(w.mat(0xe8d6c8,{roughness:.6}),at,r),[0,.05,-1.05],undefined,.03)
 // River
 const river=w.add(new THREE.PlaneGeometry(60,16),new THREE.ShaderMaterial({uniforms:{uTime:{value:0}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform float uTime;void main(){float d=(p.y+8.)/16.;float r=sin(p.y*3.2+uTime*.8+2.6*sin(p.x*.9+uTime*.2+p.y))*sin(p.x*3.1-uTime*.35+2.*sin(p.y*1.7));vec3 c=mix(vec3(.30,.20,.38),vec3(1.05,.52,.30),smoothstep(.0,.9,d));float sun=exp(-pow((p.x-3.6)/(.35+1.1*(1.-d)),2.));c+=vec3(2.,1.05,.45)*sun*(.35+.65*smoothstep(.1,.8,r));c*=.93+.10*r;gl_FragColor=vec4(c,1.);}'}),[0,-.1,-9.1],undefined,[-Math.PI/2,0,0]);river.castShadow=river.receiveShadow=false;w.clocks.push((river.material as THREE.ShaderMaterial).uniforms.uTime as {value:number});w.air(river)
 const sun=w.add(new THREE.CircleGeometry(1.15,w.seg(64)),new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,1.9,.85),fog:false}),[8.0,1.55,-44]);w.air(sun).castShadow=false;const halo=w.add(new THREE.PlaneGeometry(22,16),new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;void main(){float a=pow(max(0.,1.-length(q)),2.);gl_FragColor=vec4(1.8,.95,.40,a*.8);}'}),[8,1.55,-43.5]);hush(halo).castShadow=false
 // Far haze towers, then the candles
 w.air(w.scatter(40,new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xd98f8e}),(o,i)=>{const h=.6+w.rand()**2*2.4;o.position.set((i-20)*.72+w.rand()*.4,h/2-.1,-20-w.rand()*4);o.scale.set(.4+w.rand()*.5,h,.5)})).castShadow=false
 const n=17,facade=(a:number,b:number)=>w.paint(64,160,(u,v)=>{const x=u*5,y=v*13,f=x-Math.floor(x),g=y-Math.floor(y),on=f>.16&&f<.84&&g>.22&&g<.86,k=noise(Math.floor(x)*5.1,Math.floor(y)*3.7,4);return on?(k>.25?rgb(0xffe2a4):mixRGB(rgb(b),rgb(a),.5+.6*k)):mixRGB(rgb(a),[1,1,1],.12)}),up=facade(0x1fa184,0x0c5e58),down=facade(0xe2604c,0x8a2c34)
 const mist=(m:THREE.Material)=>soak(m,[0,0,-7.4],[8.6,9,9],.35,.62),gilded=mist(gold),[green,red]=[up,down].map(t=>mist(w.mat(0xffffff,{map:t,emissiveMap:t,emissive:0xffffff,glow:.24,roughness:.22,metalness:.2,clearcoat:.8}))) as [THREE.Material,THREE.Material]
 const candles=Array.from({length:n},(_,i)=>{const p=i/(n-1),trend=.22+.98*p**1.35,osc=.20*Math.sin(i*1.9)+.10*Math.sin(i*4.3),lo=trend+osc,rise=Math.cos(i*1.9)>-.35,h=.62+.52*w.rand(),g=w.group(w.scene,(i-(n-1)/2)*.80,0,-7.4+.5*Math.sin(i*2.1)),t=rise?up:down,m=rise?green:red;w.box(.60,h,.46,m,[0,lo+h/2,0],g,.02);w.box(.64,.03,.50,gilded,[0,lo+h+.012,0],g,.008);w.box(.64,.03,.50,gilded,[0,lo-.012,0],g,.008);w.cyl(.018,.026,.34+.2*w.rand(),gilded,[0,lo+h+.17,0],g,10);w.cyl(.022,.022,lo+.1,gilded,[0,lo/2-.05,0],g,10);fuse(g);return{g,top:lo+h,x:g.position.x,z:g.position.z,i}})
 // Moving average, with a spark running along it
 const line=new THREE.CatmullRomCurve3(candles.map((c,i)=>{const q=[candles[Math.max(0,i-1)]!,c,candles[Math.min(n-1,i+1)]!];return new THREE.Vector3(c.x,q.reduce((s,k)=>s+k.top,0)/3+.20,-6.7)}));const ma=w.add(new THREE.TubeGeometry(line,w.mobile?80:140,.015,6),new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,2.2,1.5),fog:false}));ma.castShadow=false;const spark=w.ball(.050,w.mat(0xffe9b8,{glow:9}),[0,0,0],undefined,14);spark.castShadow=false
 // Bull on a dressed granite plinth
 const plinth=w.group(w.scene,-1.15,0,.35),dark=w.mat(0x4d3a4a,{roughness:.22,clearcoat:.8,grain:'stone',grainScale:3,grainDepth:.2});w.box(3.1,.10,1.25,dark,[0,.05,0],plinth,.02);w.box(2.85,.16,1.05,dark,[0,.17,0],plinth,.025);w.box(2.86,.018,1.06,gold,[0,.225,0],plinth,.006);const b=bull(w);b.g.position.set(-1.20,.25,.35);b.g.scale.setScalar(1.13);b.g.rotation.y=-.30;w.contact(-1.15,.35,1.95,.95,.5,.02);w.contact(-1.55,.35,.9,.42,.6,.256);w.contact(-.62,.2,.5,.35,.6,.256)
 // Quay dressing
 for(const x of [-4.6,3.1,5.3]){w.lathe([[.10,0],[.10,.05],[.045,.10],[.028,.2],[.024,1.35],[.05,1.40]],dark,[x,0,-.75],undefined,false);w.ball(.10,w.mat(0xffdca4,{glow:2.6}),[x,1.48,-.75],undefined,18).castShadow=false}
 const stacks:V3[]=[];([[1.55,1.05,4],[1.92,1.12,8],[2.29,1.05,13],[2.66,1.12,19],[3.03,1.05,26]] as const).forEach(([x,z,k])=>{for(let i=0;i<k;i++)stacks.push([x+(w.rand()-.5)*.014,.030+i*.034,z+(w.rand()-.5)*.014]);w.contact(x,z,.25,.2,.55,.018)});w.scatter(stacks.length,coin(w,.150,.034,24),gold,(o,i)=>{o.position.set(...stacks[i]!);o.rotation.y=w.rand()*TAU})
 for(const [x,z,s] of [[-4.0,.35,1],[4.55,.45,1.1]] as const){w.box(.80*s,.30,.42,w.mat(0xe8d6c8,{roughness:.6}),[x,.15,z],undefined,.04);w.scatter(w.mobile?60:130,new THREE.IcosahedronGeometry(.062,1),w.mat(0xffffff,{roughness:.8}),(o,i)=>{const a=w.rand()*TAU,r=Math.sqrt(w.rand());o.position.set(x+Math.cos(a)*r*.37*s,.34+.20*(1-r*r)*w.rand()+.02,z+Math.sin(a)*r*.17);return[0x2f7d5b,0x4c9a6c,0x7fbf83][i%3]})}
 // Gulls
 const wing=new THREE.BufferGeometry();wing.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.03,-.12,.05,0,0,0,-.03,0,0,.03,0,0,-.03,.12,.05,0],3));wing.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(12).fill(0),2));wing.computeVertexNormals();const gulls=w.scatter(6,wing,new THREE.MeshBasicMaterial({color:0xfff2e4,side:THREE.DoubleSide}),()=>{}),o=new THREE.Object3D();gulls.castShadow=false
 const breath=w.steam([.62,.98,.42],.75,.62,0xffe6d2,.42,.7);w.lamp(0xffb070,12,[1.5,1.9,2.2],5);w.lamp(0x8f9cff,7,[-3.6,1.8,1.8],5);hush(w.motes(50,{box:[11,2.4,2],center:[0,1.2,.6],size:.018,color:0xffd9a0,power:1.2,flow:[.05,.03,0]}))
 fuse(w.scene,[b.g,...candles.map(c=>c.g)]);fuse(b.g,[b.leg,b.tail])
 return(t:number)=>{
  for(const c of candles)c.g.position.y=.07*Math.sin(t*.7-c.i*.55);const f=(t*.07)%1,e=smooth(0,.04,f)*smooth(1,.96,f);line.getPointAt(f,spark.position);spark.scale.setScalar(.001+e*(1+.15*Math.sin(t*6)))
  const c=t%5,paw=smooth(.2,.9,c)*(1-smooth(1.1,1.5,c))+smooth(1.6,2.2,c)*(1-smooth(2.4,2.8,c));b.leg.rotation.z=.10+.34*paw;b.tail.rotation.z=.10*Math.sin(t*1.7);b.tail.rotation.x=.22*Math.sin(t*1.3+.5);b.g.scale.set(1.13,1.13*(1+.004*Math.sin(t*1.8)),1.13);breath.scale.x=.8+.3*Math.sin(t*.9)
  for(let i=0;i<6;i++){const s=(t*.028+i*.05)%1;o.position.set(mix(-6,6,s),1.95+.13*Math.sin(t*.5+i*1.3)-i*.05,-2.5-i*.2);o.rotation.set(0,0,.12*Math.sin(t*.6+i));o.scale.set(1,.3+1.1*Math.sin(t*4.2+i*1.9),1);o.updateMatrix();gulls.setMatrixAt(i,o.matrix)}gulls.instanceMatrix.needsUpdate=true
 }
}
export default {
 kind:'theme',id:'investment',title:'Investment',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,terrace,hero):createWorld(ctx,dawn,skyline)
} satisfies ThemeAsset
