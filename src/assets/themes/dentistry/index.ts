import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, hash, mix, mixRGB, noise, rgb, smooth, TAU, type RGB } from '../../kit/noise.ts'

const bath:Look={
 sky:{top:0xeaf7ff,horizon:0xffe9df,ground:0xf2cfc6,power:1.0},fog:{color:0xcdeee2,near:11,far:30},
 sun:{dir:[1.35,1.5,1.5],color:0xfff0dc,power:3.3,area:4.4},ambient:.58,
 camera:{pos:[-.15,2.5,9.6],target:[0,2.02,0],fov:33,drift:.34},
 exposure:.86,bloom:.2,bloomThreshold:1.4,tilt:.12,focusY:.5,shadowTint:0x7a8c92,lightTint:0x8a8380,saturation:1.25,contrast:1.16,print:{keep:[9,11],air:0,patch:[.60,.5,.95,1.05]}
}
const surgery:Look={...bath,camera:{pos:[.5,1.62,12.4],target:[.1,1.02,0],fov:11.2,drift:.42},sun:{dir:[-1.3,1.25,1.5],color:0xffe9cc,power:4.4,area:7},ambient:.62,exposure:.84,tilt:.16,focusY:.45,print:{keep:[9,11],air:0,patch:[.5,.5,.95,1.05]}}
/** White things on pale stock need a line of their own: the surface turns to deep `tint` where it curves away from the eye. */
const rim=<M extends THREE.Material>(from:M,tint=0x5f9ea6,k=1.7):M=>{const m=from.clone() as M,c=new THREE.Color(tint),v=`vec3(${[c.r,c.g,c.b].map(n=>n.toFixed(3)).join()})`;m.onBeforeCompile=x=>{x.fragmentShader=x.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight*=mix(vec3(1.),${v},pow(1.-abs(dot(normalize(vViewPosition),normal)),${k.toFixed(2)}));\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'rim'+v+k;return m}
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
const box3=(x:number,y:number,z:number,a:number,b:number,c:number,r:number)=>{const i=Math.abs(x)-a+r,j=Math.abs(y)-b+r,k=Math.abs(z)-c+r;return Math.hypot(Math.max(i,0),Math.max(j,0),Math.max(k,0))+Math.min(Math.max(i,j,k),0)-r}
/** Upper-first-molar anatomy: four cusps, fissures, cervical waist and two roots. Origin at the neck. */
const molar:Field=(x,y,z)=>{
 const waist=1-.17*smooth(.75,-.1,y);let d=box3(x/waist,y-.56,z/waist,.86,.58,.72,.46)
 for(const [a,b,h] of [[-.42,.34,.90],[.42,.34,.90],[-.42,-.34,.95],[.42,-.34,.95]] as const)d=smin(d,Math.hypot(x-a,(y-h)*.95,z-b)-.36,.13)
 d+=.10*Math.exp(-((x/.085)**2))*smooth(.75,1.05,y)+.08*Math.exp(-((z/.085)**2))*smooth(.75,1.05,y)+.030*Math.exp(-((x/.09)**2))*smooth(.35,1.0,y)*smooth(.3,.6,Math.abs(z))
 let r=limb(x,y,z,[-.40,.12,0],[-.62,-1.12,0],.36,.13);r=smin(r,limb(x,y,z,[.40,.12,0],[.56,-1.12,.05],.36,.13),.12);return smin(d,r,.16)
}
const enamel=(x:number,y:number,z:number):RGB=>{const root=smooth(.10,-.14,y+.05*Math.cos(x*5)),pit=Math.max(Math.exp(-((x/.05)**2)),Math.exp(-((z/.05)**2)))*smooth(.85,1,y);return mixRGB(mixRGB(mixRGB(rgb(0xf6efe2),rgb(0xffffff),smooth(.2,1.1,y)),rgb(0xf0d4ad),root*.85),rgb(0xe8cfae),pit*.5+.05*fbm(x*4,y*4+z*3,3,2))}
/** Soap film: clear in the middle, inked where the skin is seen edge on. */
const soap=<M extends THREE.Material>(from:M):M=>{const m=from.clone() as M;m.onBeforeCompile=x=>{x.fragmentShader=x.fragmentShader.replace('#include <opaque_fragment>','float film=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.8);diffuseColor.a=.10+.80*film;outgoingLight*=mix(vec3(1.),vec3(.16,.55,.55),film);\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'soap';return m}
type P=ReturnType<typeof palette>
const palette=(w:World)=>({
 white:rim(w.mat(0xfbf8f3,{roughness:.24,clearcoat:.8,clearcoatRoughness:.12})),mint:w.mat(0x66c4ab,{roughness:.3,clearcoat:.6,clearcoatRoughness:.2}),teal:w.mat(0x1f8f80,{roughness:.36,clearcoat:.5}),coral:w.mat(0xff6a52,{roughness:.22,clearcoat:.9,clearcoatRoughness:.1}),
 blush:w.mat(0xf29a88,{roughness:.42,grain:'stone',grainScale:2,grainDepth:.2}),steel:w.mat(0x9fb6bd,{metalness:1,roughness:.24}),yellow:w.mat(0xffc93c,{roughness:.3,clearcoat:.8}),skin:w.mat(0xe2a57f,{roughness:.55}),dark:w.mat(0x2a4650,{roughness:.5}),wood:w.mat(0xc98d50,{roughness:.6,grain:'wood',grainScale:2})})
/** 5-head-tall cleaner in overalls. `reach` poses the arms: shoulder angles in radians. */
function cleaner(w:World,p:P,parent:THREE.Object3D,suit:THREE.Material,reach:readonly [number,number]){
 const g=w.group(parent),limbGeo=(r:number,l:number)=>new THREE.CapsuleGeometry(r,l,4,w.seg(10))
 for(const s of [-1,1]){w.add(limbGeo(.042,.15),suit,[s*.048,.14,0],g);w.add(new RoundedBoxGeometry(.07,.05,.125,2,.02),p.dark,[s*.05,.025,.022],g)}
 w.add(limbGeo(.082,.11),suit,[0,.335,0],g).scale.set(1,1,.78);w.box(.10,.09,.02,p.white,[0,.36,.062],g,.008);w.cyl(.03,.03,.05,p.skin,[0,.47,0],g,10)
 w.ball(.075,p.skin,[0,.545,0],g,18).scale.set(.92,1.06,.95);for(const s of [-1,1])w.ball(.0095,p.dark,[s*.028,.55,.069],g,8);w.ball(.012,p.skin,[0,.535,.074],g,8)
 w.lathe([[.093,.0],[.090,.012],[.080,.045],[.045,.08],[.001,.09]],p.yellow,[0,.57,0],g);w.box(.11,.010,.055,p.yellow,[0,.573,.075],g,.004)
 const arms=reach.map((a,i)=>{const s=i?1:-1,q=w.group(g,s*.092,.40,0);q.rotation.set(-a,0,s*.16);w.add(limbGeo(.028,.10),suit,[0,-.06,0],q);const f=w.group(q,0,-.13,0);f.rotation.x=-.35;w.add(limbGeo(.023,.09),p.white,[0,-.05,0],f);w.ball(.028,p.teal,[0,-.12,0],f,10);return q});return{g,arms}
}
/** Loose tiles, each printed whole or not at all: the tiling ends in its own stepped edge and the bare stock is the grout. */
const tiles=(w:World,m:THREE.Material,cols:number,rows:number,size:number,pos:V3,tint:(i:number,j:number)=>number,keep:(x:number,y:number)=>boolean,flat=false)=>{const at:(readonly [number,number,number,number])[]=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=pos[0]+(i-(cols-1)/2)*size,y=flat?pos[2]-j*size:pos[1]+j*size;if(keep(x,y))at.push([x,y,i,j])}
 return w.scatter(at.length,new RoundedBoxGeometry(size*.95,size*.95,.06,w.mobile?1:2,.018),m,(o,n)=>{const [x,y,i,j]=at[n]!;if(flat){o.position.set(x,pos[1],y);o.rotation.x=-Math.PI/2}else{o.position.set(x,y,pos[2]);o.rotation.set((w.rand()-.5)*.014,(w.rand()-.5)*.014,0)}return tint(i,j)})}
const GLAZE=[0x2a9583,0x35a592,0x49b5a1,0x23877a,0x3dab97],glaze=(i:number,j:number)=>hash(i,j,7)<.07?0xf08a72:GLAZE[Math.floor(hash(i,j,3)*5)]!
/** Hero: a molar the size of a monument gets its morning polish. */
function hero(w:World){
 const p=palette(w),wx=.52,wy=3.62
 tiles(w,w.mat(0xffffff,{roughness:.2,clearcoat:.8}),11,11,.38,[-.12,-.03,2.36],(i,j)=>(i+j)%2?0xf4f8f4:0x2fa28f,(x,z)=>x<1.52-.09*z&&Math.hypot((x+.20)/1.90,(z-.62)/1.95)<.95+.16*noise(x*1.7+3,z*1.7,2),true)
 tiles(w,w.mat(0xffffff,{roughness:.16,clearcoat:1,clearcoatRoughness:.06}),15,18,.29,[.10,.30,-2.74],glaze,(x,y)=>Math.hypot((x-.10)/2.05,(y-2.50)/2.28)<.95+.20*noise(x*1.3,y*1.3,5)&&Math.hypot(x-wx,y-wy)>.94)
 // Porthole onto a clear morning
 const day=w.add(new THREE.CircleGeometry(1.0,w.seg(56)),new THREE.MeshBasicMaterial({map:w.paint(160,160,(u,v)=>{const c=smooth(.02,.34,fbm(u*4.2,v*7,4,3)+.12-Math.abs(v-.42)*.9);return mixRGB(mixRGB(rgb(0xffe7cf),rgb(0x86c9ee),smooth(.05,.85,v)),rgb(0xffffff),c)}),color:new THREE.Color(1.25,1.25,1.25)}),[wx,wy,-2.70]);day.castShadow=false
 w.torus(1.0,.085,p.white,[wx,wy,-2.62]);w.box(.05,1.95,.06,p.white,[wx,wy,-2.64]);w.box(1.95,.05,.06,p.white,[wx,wy,-2.64])
 // Pedestal
 w.lathe([[.001,0],[1.34,0],[1.36,.03],[1.36,.17],[1.33,.20],[1.12,.21],[1.11,.24],[1.11,.38],[1.08,.41],[.001,.41]],p.blush,[-.06,0,0],undefined,false);w.torus(1.115,.018,p.coral,[-.06,.30,0]).rotation.x=Math.PI/2
 const tooth=w.group(w.scene,-.08,1.49,0);tooth.rotation.y=-.38;w.add(sculpt(molar,[-1.1,-1.35,-.95],[1.1,1.45,.95],w.mobile?42:66,enamel),rim(w.mat(0xffffff,{vertexColors:true,roughness:.13,clearcoat:1,clearcoatRoughness:.05,sheen:.4,sheenColor:0xffe9dd}),0x5a93a6,1.5),[0,0,0],tooth);w.contact(-.66,-.22,.34,.26,.75,.418);w.contact(.44,.22,.34,.26,.75,.418);w.contact(-.06,0,1.75,1.4,.35,.02)
 // Toothbrush sweeping in from the upper right
 const brush=w.group(w.scene,-.12,2.74,.10),tilt=w.group(brush);tilt.rotation.set(.10,.16,.27);w.box(1.12,.16,.40,p.white,[.02,.46,0],tilt,.075);w.tube([[.50,.46,0],[.92,.44,0],[1.32,.55,0],[1.70,.74,0],[2.02,.90,0]],.105,p.coral,tilt);w.ball(.105,p.coral,[2.02,.90,0],tilt,20);for(const [x,y,r] of [[.84,.445,0],[1.52,.645,.46],[1.64,.708,.48]] as const){const o=w.torus(.108,.018,x<1?p.white:p.teal,[x,y,0],tilt);o.rotation.set(0,Math.PI/2,r,'ZYX')}
 w.scatter(7*4*(w.mobile?7:14),new THREE.CylinderGeometry(.010,.013,.36,5),w.mat(0xffffff,{roughness:.35}),(o,i)=>{const t=i%28,k=Math.floor(i/28),a=k*2.4,r=.046*Math.sqrt(k/14),cx=(t%7-3)*.148,cz=(Math.floor(t/7)-1.5)*.092;o.position.set(cx+Math.cos(a)*r,.21,cz+Math.sin(a)*r);o.rotation.set((w.rand()-.5)*.16,0,(w.rand()-.5)*.16);o.scale.y=.92+.16*w.rand();return Math.floor(t/7)%3?0xffffff:0x7fdccb},tilt)
 // Lather
 const suds=rim(w.mat(0xffffff,{roughness:.08,clearcoat:1}),0x63b7b4,1.4),lather=w.scatter(w.mobile?110:210,new THREE.SphereGeometry(1,w.seg(14),w.seg(9)),suds,(o,i)=>{const a=w.rand()*TAU,r=Math.sqrt(w.rand())*.74,drip=i%9===0;const x=-.12+Math.cos(a)*r,z=Math.sin(a)*r*.75;o.position.set(x,(drip?2.55-.3*w.rand():2.66+.16*(1-r))+.02*w.rand(),drip?.66+.03*w.rand():z);o.scale.setScalar(.035+.075*w.rand()**2.2);return i%5?0xffffff:0xc9f5ea})
 // Scaffold with its crew
 const pipe=w.group(w.scene,-1.10,0,.62),deck=[1.02,2.02];for(const x of [-.36,.32])for(const z of [-.24,.24]){w.cyl(.020,.020,2.72,p.steel,[x,1.36,z],pipe,10);w.cyl(.05,.06,.03,p.dark,[x,.02,z],pipe,12)}
 for(const y of deck){w.box(.80,.035,.56,p.wood,[-.02,y,0],pipe,.012);for(const z of [-.24,.24])w.tube([[-.36,y+.34,z],[.32,y+.34,z]],.014,p.steel,pipe)}w.tube([[-.36,.12,.24],[.32,.94,.24]],.012,p.steel,pipe);w.tube([[-.36,1.12,.24],[.32,1.94,.24]],.012,p.steel,pipe)
 for(let i=0;i<9;i++)w.box(.17,.014,.014,p.steel,[-.20,.12+i*.10,.275],pipe,.004)
 const a=cleaner(w,p,pipe,p.teal,[1.5,1.25]);a.g.position.set(-.04,2.04,.06);a.g.rotation.y=1.35;const mop=w.group(a.g,.02,.36,.22);mop.rotation.x=1.28;w.cyl(.011,.011,.74,p.wood,[0,.16,0],mop,8);w.scatter(18,new THREE.SphereGeometry(.03,8,6),p.white,(o,i)=>{o.position.set((w.rand()-.5)*.12,.53+.05*w.rand(),(w.rand()-.5)*.10)},mop)
 const b=cleaner(w,p,pipe,p.coral,[1.9,.3]);b.g.position.set(.06,1.04,.05);b.g.rotation.y=1.1;w.cyl(.055,.042,.10,p.yellow,[-.26,1.09,.12],pipe,16)
 // Abseiler on the far shoulder, and the foreman
 const rope=w.group(w.scene,.60,2.58,.70);w.tube([[-.10,.10,-.22],[.03,-.02,.0],[.02,-.72,.06]],.008,p.dark,rope);const c=cleaner(w,p,rope,p.teal,[2.7,1.7]);c.g.position.set(.02,-.93,.10);c.g.rotation.set(-.16,Math.PI+.35,0)
 const d=cleaner(w,p,w.scene,p.coral,[.25,2.2]);d.g.position.set(.72,.0,1.55);d.g.rotation.y=-.75;d.g.scale.setScalar(1.22);w.cyl(.13,.10,.20,p.yellow,[1.05,.10,1.34],undefined,24);w.scatter(16,new THREE.SphereGeometry(.05,10,8),suds,(o)=>{const q=w.rand()*TAU,r=w.rand()*.10;o.position.set(1.05+Math.cos(q)*r,.20+w.rand()*.03,1.34+Math.sin(q)*r);o.scale.setScalar(.4+w.rand()*.6)});w.contact(.72,1.55,.22,.16,.5,.024);w.contact(1.05,1.34,.22,.18,.45,.024)
 // Tube of paste lying in the foreground
 const tube=w.group(w.scene,-.72,.19,1.95);tube.rotation.set(0,.36,0);const body=new THREE.CylinderGeometry(.17,.17,.86,w.seg(28),8);{const q=body.getAttribute('position');for(let i=0;i<q.count;i++){const k=smooth(.05,-.43,q.getY(i));q.setX(i,q.getX(i)*(1-.92*k));q.setZ(i,q.getZ(i)*(1+.35*k))}body.computeVertexNormals()}
 const sheet=w.paint(128,96,(u,v)=>{const s=Math.sin((v*3.2+Math.sin(u*TAU*2)*.10)*Math.PI);return v>.34&&v<.66?mixRGB(rgb(0xff7a66),rgb(0xffffff),smooth(-.1,.1,s)):rgb(0xfdfaf5)});w.add(body,w.mat(0xffffff,{map:sheet,roughness:.2,clearcoat:1}),[0,0,0],tube,[Math.PI/2,0,-Math.PI/2]);w.cyl(.085,.10,.14,p.teal,[.50,0,0],tube,20).rotation.z=-Math.PI/2;w.contact(-.72,1.95,.72,.34,.5,.024)
 w.lamp(0xfff2e6,9,[-1.7,3.1,2.6],7);w.lamp(0xbdf5e6,3,[1.6,.9,1.6],4)
 // Free bubbles
 const bubble=w.scatter(w.mobile?12:20,new THREE.SphereGeometry(1,w.seg(22),w.seg(14)),soap(w.mat(0xbfeeea,{transparent:true,roughness:.03,clearcoat:1,iridescence:1,iridescenceIOR:1.5,envMapIntensity:1.4})),()=>{});bubble.castShadow=false;bubble.renderOrder=4;const seeds=Array.from({length:bubble.count},()=>[w.rand(),w.rand(),w.rand(),w.rand()] as const),o=new THREE.Object3D()
 const star=new THREE.Shape();for(let i=0;i<8;i++){const q=i/8*TAU,r=i%2?.055:.30;star[i?'lineTo':'moveTo'](Math.cos(q)*r,Math.sin(q)*r)}const glints=[[.52,2.36,.78],[-.55,2.16,.86]].map(q=>{const m=w.add(new THREE.ShapeGeometry(star),new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,2.2,2.1),transparent:true,depthWrite:false}),q as unknown as V3);m.castShadow=false;return m})
 fuse(w.scene,[tooth,brush,lather,a.g,c.g,d.g,b.g,rope]);for(const q of [a,b,c,d])fuse(q.g,q.arms.concat(mop))
 return(t:number)=>{
  const s=Math.sin(t*2.6);brush.position.set(-.10+.17*s,2.745+.018*Math.cos(t*5.2),.10);brush.rotation.z=.025*s;lather.position.x=.018*s;lather.scale.y=1+.006*Math.sin(t*5.2+1)
  a.arms[0]!.rotation.x=-1.5+.16*Math.sin(t*2.1);mop.rotation.x=1.28+.10*Math.sin(t*2.1);a.g.rotation.x=.04*Math.sin(t*2.1);b.arms[0]!.rotation.x=-1.9+.35*Math.sin(t*1.7);b.g.rotation.y=1.1+.12*Math.sin(t*.8);rope.rotation.z=.05*Math.sin(t*.9);c.arms[1]!.rotation.x=-1.7+.45*Math.sin(t*2.4);d.arms[1]!.rotation.x=-2.2+.35*Math.sin(t*1.5);d.g.rotation.z=.02*Math.sin(t*1.5)
  for(let i=0;i<seeds.length;i++){const q=seeds[i]!,f=(q[0]+t*(.045+.04*q[1]))%1,k=smooth(0,.10,f)*smooth(1,.93,f);o.position.set((q[1]-.5)*2.5+.10*Math.sin(t*.8+q[2]*20),1.0+f*3.35,.35+q[2]*.9);o.scale.setScalar(Math.max(.0001,k*(.045+.12*q[3]**2)));o.updateMatrix();bubble.setMatrixAt(i,o.matrix)}bubble.instanceMatrix.needsUpdate=true
  glints.forEach((g,i)=>{const k=Math.max(0,Math.sin(t*1.05+i*2.6))**6;g.scale.setScalar(.001+k);g.rotation.z=t*.25+i})
 }
}
/** Panoramic dental film. */
const panorama=(w:World)=>w.paint(256,128,(u,v)=>{const x=(u-.5)*2,c=v-.50-.16*x*x+.02;let k=.10+.10*fbm(u*8,v*8,3,4);const jaw=smooth(1,.8,Math.hypot(x/.98,(v-.5)/.62));for(const s of [1,-1]){const d=s*c,n=Math.floor((x+1)*8),f=(x+1)*8-n-.5,l=d-.012,crown=smooth(.46,.36,Math.abs(f))*smooth(0,.03,l)*smooth(.17,.13,l),root=smooth(.32-.9*Math.max(0,l-.12),.20-.9*Math.max(0,l-.12),Math.abs(f))*smooth(.1,.13,l)*smooth(.38,.30,l);k=Math.max(k,crown*.95,root*.62)}k*=jaw;return mixRGB(rgb(0x07202c),rgb(0xdff6ff),clamp(k*smooth(.94,.8,Math.abs(x))))})
/** Wide: sunny surgery with the chair at centre stage. */
function room(w:World){
 const p=palette(w),cushion=w.mat(0x26a08d,{roughness:.42,clearcoat:.35,clearcoatRoughness:.4,grain:'leather',grainScale:5,grainDepth:.08}),leafy=w.mat(0x5aa26c,{roughness:.55,side:THREE.DoubleSide})
 tiles(w,w.mat(0xffffff,{roughness:.16,clearcoat:.8}),26,9,.44,[0,-.03,1.46],(i,j)=>(i+j)%2?0xf7f1ea:0xee947f,(x,z)=>Math.hypot(x/5.75,(z+.15)/1.9)<.93+.12*noise(x*1.1,z*1.4,4),true)
 tiles(w,w.mat(0xffffff,{roughness:.15,clearcoat:1}),16,4,.25,[-3.62,.985,-2.18],glaze,(x,y)=>y>1.6?x>-4.8&&x<-2.7:x>(y>1.1&&y<1.4?-5.6:-5.2)&&x<(y>1.4?-2.1:-1.75))
 // Window wall
 const view=w.paint(320,128,(u,v)=>{const sky=mixRGB(rgb(0xfff0dc),rgb(0x8fd0f0),smooth(.2,1,v)),cloud=smooth(.05,.35,fbm(u*9,v*6,4,3)),h=.30+.10*fbm(u*5,1,3,7),t=.22+.12*fbm(u*14,2,4,9);return v<t?mixRGB(rgb(0x5fae7c),rgb(0x9fd59b),clamp(v/t*.8+.3*fbm(u*40,v*40,2,1))):v<h?rgb(0xa9d9c3):mixRGB(sky,rgb(0xffffff),cloud)}),vista=w.add(new THREE.PlaneGeometry(3.7,1.7),new THREE.MeshBasicMaterial({map:view,color:new THREE.Color(1.5,1.5,1.45)}),[1.62,1.52,-2.17]);vista.castShadow=false
 for(let i=0;i<5;i++)w.box(i%4?.05:.09,1.84,.09,i%4?p.white:p.teal,[-.25+i*.935,1.52,-2.12],undefined,.012);for(const y of [.64,1.95,2.42])w.box(3.84,y===1.95?.05:.09,.10,y===1.95?p.white:p.teal,[1.62,y,-2.12],undefined,.012);w.box(4.1,.07,.26,p.wood,[1.62,.60,-2.03],undefined,.02)
 // Chair: one continuous padded contour on a sculpted column
 const chair=w.group(w.scene,.15,0,.25),line:[number,number][]=[[-1.42,.52],[-1.05,.60],[-.62,.72],[-.22,.72],[.10,.70],[.42,.90],[.78,1.18],[1.05,1.36]],pad=(from:number,to:number,h:number,off:number,depth:number,m:THREE.Material)=>{const c=new THREE.CatmullRomCurve3(line.map(q=>new THREE.Vector3(q[0],q[1],0))),n=w.seg(20),up:THREE.Vector2[]=[],down:THREE.Vector2[]=[];for(let i=0;i<=n;i++){const t=mix(from,to,i/n),q=c.getPoint(t),g=c.getTangent(t),e=Math.sqrt(Math.max(0,1-(Math.abs(i/n-.5)*2)**14));up.push(new THREE.Vector2(q.x-g.y*(off+h*e),q.y+g.x*(off+h*e)));down.push(new THREE.Vector2(q.x-g.y*(off-h*e*.55),q.y+g.x*(off-h*e*.55)))}return w.extrude(new THREE.Shape([...down,...up.reverse()]),depth,m,[0,0,-depth/2],chair,.045)}
 pad(0,1,.05,-.09,.50,p.white);pad(.0,.385,.075,.03,.52,cushion);pad(.395,.56,.075,.03,.56,cushion);pad(.57,.86,.09,.03,.54,cushion);const head=w.group(chair,1.10,1.42,0);head.rotation.z=.70;w.box(.34,.15,.40,cushion,[.03,.05,0],head,.07);w.box(.36,.05,.10,p.steel,[-.12,-.07,0],head,.02);w.box(.38,.05,.42,p.white,[.03,-.045,0],head,.024)
 for(const z of [-.36,.36]){w.box(.62,.07,.09,cushion,[.02,1.0,z],chair,.034);w.tube([[.26,.98,z],[.32,.82,z],[.24,.66,z]],.025,p.steel,chair)}
 const base=w.group(w.scene,.15,0,.25);w.lathe([[.001,0],[.42,0],[.44,.03],[.40,.07],[.24,.10],[.18,.2],[.16,.36],[.20,.52],[.001,.54]],p.white,[-.08,0,0],base);w.box(1.0,.06,.52,p.white,[-.18,.03,0],base,.03);w.box(.75,.09,.34,p.steel,[-.10,.55,0],base,.03);w.contact(.05,.25,1.35,.55,.5)
 // Delivery unit, screen and light on one post
 const post=w.group(w.scene,-1.05,0,-.75);w.cyl(.045,.055,2.35,p.teal,[0,1.17,0],post,20);w.lathe([[.001,0],[.26,0],[.27,.04],[.08,.08]],p.teal,[0,0,0],post);const tray=w.group(post,-.12,1.02,.62);w.tube([[.12,.0,-.62],[.04,-.02,-.3],[0,-.05,0]],.032,p.white,tray);w.box(.86,.05,.42,p.steel,[-.05,0,0],tray,.02);w.box(.92,.10,.10,p.white,[-.05,-.02,.25],tray,.03)
 for(let i=0;i<4;i++){const x=-.35+i*.20,m=[p.coral,p.mint,p.white,p.teal][i]!;w.add(new THREE.CylinderGeometry(.013,.020,.26,w.seg(12)),p.steel,[x,.10,.27],tray,[.35,0,0]);w.add(new THREE.CylinderGeometry(.024,.020,.09,w.seg(12)),m,[x,.0,.235],tray,[.35,0,0]);w.tube([[x,-.05,.24],[x-.02,-.30,.30],[x+.05,-.44,.18],[x+.08,-.24,-.02],[x+.04,-.03,-.10]],.011,m,tray)}
 w.scatter(6,new THREE.CylinderGeometry(.006,.006,.26,6),p.dark,(o,i)=>{o.position.set(-.38+i*.07,.032,-.06);o.rotation.x=Math.PI/2},tray)
 const scr=w.group(post,.02,1.66,.12);scr.rotation.y=.10;w.box(.98,.56,.05,p.dark,[0,0,0],scr,.03);const film=panorama(w),sp=w.add(new THREE.PlaneGeometry(.90,.48),w.mat(0xffffff,{map:film,emissiveMap:film,glow:1.1}),[0,0,.028],scr);sp.castShadow=false
 const arm=w.group(w.scene,-1.05,2.22,-.75);w.tube([[0,0,0],[.75,.10,.2],[1.45,.02,.55]],.032,p.teal,arm);w.ball(.055,p.steel,[1.45,.02,.55],arm,16);w.tube([[1.45,.02,.55],[1.62,-.05,.72],[1.66,-.22,.86]],.026,p.teal,arm);const lampHead=w.group(arm,1.66,-.30,.92);lampHead.rotation.set(.5,0,.35);w.box(.60,.12,.26,p.white,[0,0,0],lampHead,.05);const strip=w.box(.46,.02,.16,w.mat(0xfff6e2,{glow:5}),[0,-.062,0],lampHead,.008);strip.castShadow=false;w.tube([[-.34,-.02,.05],[-.36,-.12,.16],[-.22,-.14,.2]],.014,p.steel,lampHead)
 hush(w.beam(0xfff1d6,.35,.14,.52,1.0,[.78,1.40,.25],[0,0,.25])).renderOrder=4
 // Stool
 const stool=w.group(w.scene,1.92,0,.78);w.lathe([[.001,0],[.23,0],[.25,.05],[.24,.10],[.001,.12]],cushion,[0,.50,0],stool);w.cyl(.028,.028,.42,p.steel,[0,.30,0],stool,14);w.scatter(5,new RoundedBoxGeometry(.28,.03,.05,2,.012),p.steel,(o,i)=>{const a=i/5*TAU;o.position.set(Math.cos(a)*.14,.075,Math.sin(a)*.14);o.rotation.y=-a},stool);w.scatter(5,new THREE.SphereGeometry(.032,12,8),p.dark,(o,i)=>{const a=i/5*TAU;o.position.set(Math.cos(a)*.27,.032,Math.sin(a)*.27)},stool);w.contact(1.92,.78,.34,.24,.45)
 // Cabinets, basin and specimens
 w.box(3.44,.78,.62,p.teal,[-3.65,.42,-1.80],undefined,.03);w.box(3.54,.07,.70,w.mat(0xf08c78,{roughness:.2,clearcoat:.7}),[-3.65,.835,-1.78],undefined,.02);for(let i=0;i<6;i++){w.box(.52,.64,.03,i%3===1?p.mint:p.white,[-5.05+i*.56,.44,-1.48],undefined,.02);w.box(.16,.018,.03,p.steel,[-5.05+i*.56,.70,-1.45],undefined,.006)}
 w.lathe([[.001,.02],[.20,.02],[.27,.10],[.28,.12],[.25,.11],[.18,.05],[.001,.045]],p.white,[-2.55,.85,-1.70]);w.tube([[-2.55,.86,-1.98],[-2.55,1.22,-1.98],[-2.55,1.28,-1.86],[-2.55,1.18,-1.74]],.022,p.steel)
 const model=w.group(w.scene,-3.55,1.13,-1.72);model.scale.setScalar(.24);w.add(sculpt(molar,[-1.1,-1.35,-.95],[1.1,1.45,.95],w.mobile?22:34,enamel),w.mat(0xffffff,{vertexColors:true,roughness:.13,clearcoat:1}),[0,0,0],model);w.cyl(.24,.26,.05,p.coral,[-3.55,.885,-1.72],undefined,28)
 w.cyl(.08,.07,.18,p.mint,[-4.35,.95,-1.70],undefined,20);for(let i=0;i<3;i++){const g=w.group(w.scene,-4.38+i*.04,1.0,-1.70);g.rotation.set(0,i*1.1,-.22+i*.2);w.cyl(.011,.013,.34,[p.coral,p.teal,p.yellow][i]!,[0,.14,0],g,8);w.box(.05,.08,.02,p.white,[.018,.30,0],g,.008)}
 const shelf=[1.92];for(const y of shelf){w.box(2.6,.05,.26,p.wood,[-3.9,y,-2.03],undefined,.012);w.scatter(9,new THREE.CylinderGeometry(.075,.075,.22,w.seg(18)),w.mat(0xffffff,{roughness:.25,clearcoat:.7}),(o,i)=>{o.position.set(-5.0+i*.19,y+.135,-2.03);o.scale.y=.75+.5*w.rand();return[0xf7faf6,0xa6dcca,0xf9b9a8,0xf5d58c][Math.floor(w.rand()*4)]})}
 // Aquarium for nervous patients
 const tank=w.group(w.scene,4.55,.62,-1.55);w.box(1.7,.62,.62,p.mint,[0,-.31,0],tank,.03);w.box(1.66,.05,.60,p.white,[0,.88,0],tank,.02);w.box(1.58,.02,.50,w.mat(0xe9fbff,{glow:2}),[0,.85,0],tank,.006).castShadow=false;w.box(1.6,.78,.03,w.mat(0x3fb4c9,{glow:.55,roughness:.4}),[0,.43,-.26],tank,.005);w.box(1.6,.08,.52,w.mat(0xf6d9a6,{roughness:.9,grain:'soil'}),[0,.06,0],tank,.02)
 w.scatter(26,new THREE.ConeGeometry(.022,.42,5),leafy,(o,i)=>{o.position.set(-.7+1.4*w.rand(),.24,-.18+.22*w.rand());o.rotation.z=(w.rand()-.5)*.5;o.scale.y=.6+w.rand()*.8;return[0x7ccf8a,0x4fa77a,0xf08a86][i%3]},tank);w.scatter(9,new THREE.DodecahedronGeometry(.07,1),p.blush,(o)=>{o.position.set(-.65+1.3*w.rand(),.11,.05+.12*w.rand());o.scale.setScalar(.5+w.rand())},tank)
 const pane=w.box(1.62,.80,.54,w.glass(0xd8fbff,.24,{depthWrite:true,side:THREE.FrontSide}),[0,.44,0],tank,.02);pane.castShadow=false;pane.renderOrder=5;w.lamp(0x8fefff,1.5,[4.55,1.2,-1.3],2.2)
 const fishShape=new THREE.SphereGeometry(.07,w.seg(14),w.seg(10));{const q=fishShape.getAttribute('position');for(let i=0;i<q.count;i++){const x=q.getX(i),k=smooth(-.02,-.07,x);q.setXYZ(i,x*1.35-k*.05,q.getY(i)*(.80+k*2.2*Math.abs(q.getY(i))/.03),q.getZ(i)*.42*(1-k*.8))}fishShape.computeVertexNormals()}
 const fish=Array.from({length:4},(_,i)=>{const g=w.group(tank);w.add(fishShape,w.mat([0xff7a3c,0xffc93c,0xff7a3c,0xf4f6ff][i]!,{roughness:.25,clearcoat:.8}),[0,0,0],g);const f=new THREE.Shape();f.moveTo(0,0);f.lineTo(-.07,.055);f.lineTo(-.055,0);f.lineTo(-.07,-.055);const tail=w.add(new THREE.ShapeGeometry(f),w.mat(0xffb36a,{side:THREE.DoubleSide,roughness:.4}),[-.085,0,0],g);for(const s of [-1,1])w.ball(.010,p.dark,[.055,.015,s*.024],g,8);return{g,tail}})
 // Foreground foliage and framed poster
 w.lathe([[.001,0],[.20,0],[.27,.42],[.25,.46],[.22,.42],[.001,.40]],p.coral,[3.02,0,-1.35]);const leaf=new THREE.SphereGeometry(.17,10,6);leaf.scale(.45,.07,1.5);leaf.translate(0,0,.27);const plant=w.scatter(34,leaf,leafy,(o,i)=>{o.position.set(0,i*.014,0);o.rotation.set(-.45-w.rand()*.85,i*2.4,0,'YXZ');return new THREE.Color().setHSL(.38,.36,.42+.18*w.rand())});plant.position.set(3.02,.44,-1.35)
 w.contact(-3.65,-1.5,2.0,.4,.4);w.contact(4.55,-1.25,1.0,.35,.4);w.contact(-1.05,-.75,.4,.3,.4);hush(w.motes(40,{box:[9,2,2],center:[0,1.3,0],size:.016,color:0xfff2da,power:.7,flow:[.02,.02,0]}))
 fuse(w.scene,[chair,arm,scr,...fish.map(f=>f.g),tray]);fuse(chair);fuse(arm);fuse(tray)
 return(t:number)=>{
  const l=.5-.5*Math.cos(t*TAU/18);chair.position.y=-.03+.10*l;chair.rotation.z=-.035*l;arm.rotation.y=.05*Math.sin(t*.4);arm.rotation.z=.012*Math.sin(t*.55+1);lampHead.rotation.x=.5+.05*Math.sin(t*.7);tray.rotation.y=.06*Math.sin(t*.33+2);plant.rotation.y=.05*Math.sin(t*.7);scr.rotation.y=.10+.03*Math.sin(t*.3)
  fish.forEach((f,i)=>{const s=.26+.05*i,a=t*s+i*1.7,x=Math.sin(a)*.60,dir=Math.cos(a);f.g.position.set(x,.30+i*.13+.03*Math.sin(t*1.1+i),-.05+.10*Math.cos(a*2+i));f.g.rotation.y=Math.PI*(.5-.5*clamp(dir*4,-1,1))+.12*Math.sin(t*5+i);f.tail.rotation.y=.5*Math.sin(t*6+i*2)})
 }
}
export default {
 kind:'theme',id:'dentistry',title:'Dentistry',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,bath,hero):createWorld(ctx,surgery,room)
} satisfies ThemeAsset
