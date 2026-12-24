import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { random, hash, TAU } from '../../kit/noise.ts'

/** Low evening sun from the left: warm roofs, cool faces, amber rooms. */
const evening:Look={
 sky:{top:0x6f9bd0,horizon:0xf0dcc6,ground:0xa9a8a6,power:1.0},fog:{color:0xe9e4de,near:24,far:46},
 sun:{dir:[-1.62,.86,.22],color:0xffc790,power:6.2,area:5.4},ambient:.60,
 camera:{pos:[1.95,13.7,18.5],target:[.06,.22,.12],fov:19.2,drift:.6},
 exposure:.92,bloom:.34,bloomThreshold:1.15,tilt:.2,focusY:.5,shadowTint:0x74809a,lightTint:0x8a8478,saturation:1.04,contrast:1.06,
 print:{keep:[90,99],air:0,patch:[.62,.5,.80,.92]}
}
/** The same house half an hour later, seen from its forecourt. */
const dusk:Look={
 sky:{top:0x5b7fb8,horizon:0xb4b6c2,ground:0x5a6678,power:.80},fog:{color:0xa9b0be,near:21,far:52},
 sun:{dir:[-1.7,.62,.95],color:0xffcaa0,power:2.5,area:7.4},ambient:.95,
 camera:{pos:[-1.4,3.1,20],target:[0,1.02,3],fov:10.5,drift:.5},
 exposure:1.10,bloom:.42,bloomThreshold:1.1,tilt:.12,focusY:.42,shadowTint:0x737e90,lightTint:0x88857e,saturation:1.05,
 print:{keep:[90,99],air:0,patch:[.5,.42,.66,.9]}
}
const LIB=/* glsl */`
float hh(vec2 v){vec3 k=fract(vec3(v.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
float nn(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float ff(vec2 v){return .55*nn(v)+.29*nn(v*2.13+4.)+.16*nn(v*4.4+9.);}
// Rounded rectangle, signed distance.
float rr(vec2 v,vec2 h,float r){vec2 d=abs(v)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
// A line of half width t round zero, never finer than the pixel can hold.
float hair(float d,float t){float e=max(fwidth(d),1e-5);return smoothstep(t+e,max(t-e*.3,0.),abs(d))*min(1.,2.4*t/e+.12);}
float joint(float v,float s,float t){return hair((fract(v/s+.5)-.5)*s,t);}
float inside(float d){float e=max(fwidth(d),1e-5);return smoothstep(e,-e,d);}
// Washes thin out along a ragged, unhurried edge.
float soft(vec2 v){return 1.-smoothstep(.34,1.,length(v)+(nn(v*3.1+7.)-.5)*.32+(nn(v*9.)-.5)*.12);}
`
type Tune={head?:string;color?:string;rough?:string;glow?:string;ink?:string;flip?:number;soft?:boolean;uniforms?:Record<string,{value:unknown}>}
let serial=0
/** One physical material, tuned in place: `p` world point, `u` surface coordinates, `q` place in the printed area. `flip` shades a mirror image exactly as its original. */
function tune<M extends THREE.Material>(from:M,o:Tune):M{
 const to=from.clone() as M,before=from.onBeforeCompile,key=from.customProgramCacheKey(),id='hq'+(o.color??'')+(o.rough??'')+(o.glow??'')+(o.ink??'')+(o.flip??'')+(o.soft??'')+(o.head??'')
 to.onBeforeCompile=(x,r)=>{before.call(from,x,r);const n=++serial,P='hP'+n,U='hU'+n,Q='hQ'+n,vary=`varying vec3 ${P},${Q};varying vec2 ${U};\n`;Object.assign(x.uniforms,o.uniforms)
  let v=x.vertexShader,f=x.fragmentShader;const at=`vec3 p=${P};vec2 u=${U},q=${Q}.xy/${Q}.z*.5+.5;`
  v=vary+v.replace('#include <project_vertex>',`#include <project_vertex>\n{vec4 a=vec4(transformed,1.);\n#ifdef USE_INSTANCING\na=instanceMatrix*a;\n#endif\n${P}=(modelMatrix*a).xyz;${U}=uv;${Q}=gl_Position.xyw;}`)
  if(o.flip!==undefined)v=v.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal.y*=-1.;').replace('#include <worldpos_vertex>',`#include <worldpos_vertex>\n#if defined(USE_ENVMAP)||defined(USE_SHADOWMAP)\nworldPosition.y=${(2*o.flip).toFixed(4)}-worldPosition.y;\n#endif`)
  if(o.soft)f=f.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
  if(o.color)f=f.replace('#include <color_fragment>',`#include <color_fragment>\n{${at}vec3 c=diffuseColor.rgb;${o.color}diffuseColor.rgb=c;}`)
  if(o.rough)f=f.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n{${at}float k=roughnessFactor;${o.rough}roughnessFactor=k;}`)
  if(o.glow)f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n{${at}vec3 c=vec3(0.);${o.glow}totalEmissiveRadiance+=c;}`)
  if(o.ink)f=f.replace('#include <dithering_fragment>',`#include <dithering_fragment>\n{${at}gl_FragColor.a*=clamp(${o.ink},0.,1.);}`)
  x.vertexShader=v;x.fragmentShader=vary+(f.includes('float hh(vec2')?'':LIB)+(o.head??'')+f}
 to.customProgramCacheKey=()=>id+key;return to
}
type Station={x:number;z:number;nx:number;nz:number;tx:number;tz:number}
type Rail={L:number;at:(s:number)=>Station}
/** Rounded rectangle in plan, walked by arc length from the middle of its front side to the right. */
function rail(a:number,b:number,r:number):Rail{
 const sx=a-r,sz=b-r,q=r*Math.PI/2,legs=[sx,2*sz,2*sx,2*sz,sx],L=4*(sx+sz+q)
 return{L,at(s){s=(s%L+L)%L;let x=0,z=b,h=0
  for(let i=0;i<5;i++){const nx=Math.sin(h),nz=Math.cos(h),leg=legs[i]!;if(s<=leg||i===4)return{x:x+nz*s,z:z-nx*s,nx,nz,tx:nz,tz:-nx};s-=leg;x+=nz*leg-nx*r;z+=-nx*leg-nz*r
   if(s<=q){const g=h+s/r,mx=Math.sin(g),mz=Math.cos(g);return{x:x+mx*r,z:z+mz*r,nx:mx,nz:mz,tx:mz,tz:-mx}}s-=q;h+=Math.PI/2;x+=Math.sin(h)*r;z+=Math.cos(h)*r}
  throw Error('unreachable')}}
}
/** A storey, a slab, a parapet: a bevelled bar carried along the rail between two offsets. Open runs end in a half round. u = arc length, v = height 0..1. */
function sweep(R:Rail,s0:number,s1:number,lo:number,hi:number,y0:number,y1:number,bevel=.014,step=.10){
 const closed=s1-s0>=R.L-1e-6,hw=(hi-lo)/2,m=(hi+lo)/2,st:[number,number][]=[]
 if(closed){const n=Math.ceil(R.L/step);for(let i=0;i<=n;i++)st.push([s0+R.L*i/n,0])}
 else{const k=9,a=s0+hw,b=s1-hw,n=Math.max(1,Math.ceil((b-a)/step));for(let i=0;i<k;i++)st.push([a,(i/k-1)*Math.PI/2]);for(let i=0;i<=n;i++)st.push([a+(b-a)*i/n,0]);for(let i=1;i<=k;i++)st.push([b,i/k*Math.PI/2])}
 const T=Math.PI/2,sec:[number,number,number][]=[[1,-T,0],[1,-T/2,0],[1,0,0],[1,0,1],[1,T/2,1],[1,T,1],[-1,T,1],[-1,T/2,1],[-1,0,1],[-1,0,0],[-1,-T/2,0],[-1,-T,0]],M=sec.length,b=Math.min(bevel,hw*.9,(y1-y0)*.45)
 const pos:number[]=[],nor:number[]=[],uv:number[]=[],ix:number[]=[]
 st.forEach(([s,f],i)=>{const c=R.at(s),cf=Math.cos(f),sf=Math.sin(f)
  for(const [g,t,top] of sec){const dx=g*c.nx*cf+c.tx*sf,dz=g*c.nz*cf+c.tz*sf,r=hw-b+b*Math.cos(t),y=(top?y1-b:y0+b)+b*Math.sin(t);pos.push(c.x+c.nx*m+dx*r,y,c.z+c.nz*m+dz*r);nor.push(dx*Math.cos(t),Math.sin(t),dz*Math.cos(t));uv.push(s+sf*hw,(y-y0)/(y1-y0))}
  if(i)for(let j=0;j<M;j++){const p=(i-1)*M,n=i*M,k=(j+1)%M;ix.push(p+j,n+j,n+k,p+j,n+k,p+k)}})
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return g
}
/** The upstand round the edge of a roof: it follows the rounded ends of an open run. */
function rim(R:Rail,a:number,b:number,W:number,y0:number,y1:number,back:number,thick:number,step=.10){
 const hw=W/2,full=b-a>=R.L-1e-6;if(full)return[sweep(R,a,b,hw-back-thick,hw-back,y0,y1,.008,step),sweep(R,a,b,-hw+back,-hw+back+thick,y0,y1,.008,step)]
 const way:[number,number,number][]=[],k=10,p=a+hw,q=b-hw,n=Math.max(1,Math.ceil((q-p)/step));for(let i=0;i<k;i++)way.push([p,(i/k-1)*Math.PI/2,1]);for(let i=0;i<=n;i++)way.push([p+(q-p)*i/n,0,1]);for(let i=1;i<k;i++)way.push([q,i/k*Math.PI/2,1]);for(let i=k;i>0;i--)way.push([q,i/k*Math.PI/2,-1]);for(let i=n;i>=0;i--)way.push([p+(q-p)*i/n,0,-1]);for(let i=1;i<=k;i++)way.push([p,-i/k*Math.PI/2,-1])
 const pos:number[]=[],nor:number[]=[],uv:number[]=[],ix:number[]=[],sec=[[0,y0,1,0],[0,y1,1,0],[0,y1,0,1],[-thick,y1,0,1],[-thick,y1,-1,0],[-thick,y0,-1,0]] as const,M=sec.length
 way.push(way[0]!);way.forEach(([s,f,g],i)=>{const c=R.at(s),dx=g*c.nx*Math.cos(f)+c.tx*Math.sin(f),dz=g*c.nz*Math.cos(f)+c.tz*Math.sin(f);for(const [o,y,nr,ny] of sec){const rr=hw-back+o;pos.push(c.x+dx*rr,y,c.z+dz*rr);nor.push(dx*nr,ny,dz*nr);uv.push(s,y)}if(i)for(let j=0;j<M;j+=2){const u=(i-1)*M+j,v=i*M+j;ix.push(u,v,v+1,u,v+1,u+1)}})
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);return[g]
}
/** Plan outline as a shape, y up the page = −z. */
function outline(a:number,b:number,r:number,cx=0,cz=0){const s=new THREE.Shape(),x0=cx-a,x1=cx+a,y0=-cz-b,y1=-cz+b;s.moveTo(x0+r,y0);s.lineTo(x1-r,y0);s.absarc(x1-r,y0+r,r,-Math.PI/2,0,false);s.lineTo(x1,y1-r);s.absarc(x1-r,y1-r,r,0,Math.PI/2,false);s.lineTo(x0+r,y1);s.absarc(x0+r,y1-r,r,Math.PI/2,Math.PI,false);s.lineTo(x0,y0+r);s.absarc(x0+r,y0+r,r,Math.PI,Math.PI*1.5,false);return s}
/** Broadleaf crown of single leaves whose normals follow the clusters, so light rolls round it; a tree one unit tall. */
function crownGeo(n:number,seed:number,leaf:number,blobs:readonly (readonly [number,number,number,number])[]){
 const R=random(seed),pos:number[]=[],nor:number[]=[],col:number[]=[],e=new THREE.Euler(),a=new THREE.Vector3(),c=new THREE.Vector3(),q=new THREE.Vector3(),N=new THREE.Vector3(),total=blobs.reduce((s,b)=>s+b[3]*b[3],0)
 for(const [bx,by,bz,br] of blobs){const k=Math.round(n*br*br/total);for(let i=0;i<k;i++){const y=1-2*(i+.5)/k,f=i*2.39996+R(),d=Math.sqrt(1-y*y),rad=.74+.30*R();N.set(d*Math.cos(f),y,d*Math.sin(f));c.set(bx,by,bz).addScaledVector(N,br*rad);q.set(c.x,(c.y-.66)*1.15,c.z).normalize();const nn=N.clone().multiplyScalar(.75).addScaledVector(q,.55).add(a.set(R()-.5,R()-.5,R()-.5).multiplyScalar(.55)).normalize()
  e.set(R()*TAU,R()*TAU,R()*TAU);const s=leaf*(.7+.6*R()),v=([[-.5,0],[0,-.9],[.5,0],[0,.9]] as const).map(([x,z])=>new THREE.Vector3(x*s,0,z*s).applyEuler(e).add(c)),sh=(.52+.48*rad**2)*(.70+.42*Math.min(1,Math.max(0,(c.y-.40)/.5)))*(.88+.24*R())
  for(const j of [0,1,2,0,2,3]){const p=v[j]!;pos.push(p.x,p.y,p.z);nor.push(nn.x,nn.y,nn.z);col.push(sh,sh,sh)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g
}
function trunkGeo(w:World){const limb=(a:V3,b:V3,r0:number,r1:number)=>{const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length(),g=new THREE.CylinderGeometry(r1,r0,l,w.seg(8),1,true);g.translate(0,l/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...a);return g}
 return mergeGeometries([limb([0,-.02,0],[.012,.40,.006],.022,.015),limb([.012,.38,.006],[-.09,.62,.03],.013,.006),limb([.012,.39,.006],[.10,.60,-.03],.012,.006),limb([.012,.36,.006],[.03,.72,.01],.012,.005),limb([.01,.33,.004],[.02,.56,.10],.009,.005)])}
type Spot=readonly [x:number,z:number,h:number,tint:number,y?:number]
/** Trees in two draws; the wind only turns each a hair. */
function grove(w:World,leafMat:THREE.Material,bark:THREE.Material,spots:readonly Spot[],crown:THREE.BufferGeometry,trunk:THREE.BufferGeometry){
 const o=new THREE.Object3D(),pose=(i:number,t:number)=>{const [x,z,h,,y]=spots[i]!;o.position.set(x,y??0,z);o.rotation.set(.012*Math.sin(t*.7+i*2.1),hash(i,3,7)*TAU,.014*Math.sin(t*.85+i*1.3));const b=.92+.22*hash(i,5,2);o.scale.set(h*b,h,h*b);o.updateMatrix()}
 const set=(m:THREE.InstancedMesh,t:number)=>{for(let i=0;i<spots.length;i++){pose(i,t);m.setMatrixAt(i,o.matrix)}m.instanceMatrix.needsUpdate=true}
 const c=w.scatter(spots.length,crown,leafMat,(p,i)=>{pose(i,0);p.position.copy(o.position);p.rotation.copy(o.rotation);p.scale.copy(o.scale);return new THREE.Color(spots[i]![3]).multiplyScalar(.9+.2*hash(i,9,1))}),k=w.scatter(spots.length,trunk,bark,(p,i)=>{pose(i,0);p.position.copy(o.position);p.rotation.copy(o.rotation);p.scale.copy(o.scale)})
 return{crown:c,trunk:k,sway:(t:number)=>{set(c,t);set(k,t)}}
}
/** Small people with a real gait: coats, arms, legs, heads and hair are five draws for all of them. */
function crowd(w:World,tints:readonly (readonly [coat:number,legs:number,hair:number])[],height:number){
 const n=tints.length,cloth=w.mat(0xffffff,{roughness:.9}),skin=w.mat(0xffffff,{roughness:.65}),body=new THREE.LatheGeometry(([[.001,.43],[.092,.43],[.098,.50],[.086,.62],[.102,.74],[.100,.79],[.066,.825],[.030,.84],[.028,.875],[.001,.88]] as const).map(([r,y])=>new THREE.Vector2(r,y)),w.seg(14));body.scale(1,1,.66)
 const leg=new THREE.CylinderGeometry(.046,.029,.44,w.seg(9));leg.translate(0,-.22,0);const shoe=new THREE.SphereGeometry(.036,8,6);shoe.scale(.9,.7,1.7);shoe.translate(0,-.445,.024);const legs=mergeGeometries([leg,shoe]),arm=new THREE.CapsuleGeometry(.026,.30,4,w.seg(8));arm.translate(0,-.165,0)
 const head=new THREE.SphereGeometry(.058,w.seg(14),w.seg(10));head.scale(.92,1.12,1);const hair=new THREE.SphereGeometry(.0625,w.seg(14),w.seg(10),0,TAU,0,1.75);hair.scale(.98,1.12,1.02);hair.rotateX(-.42)
 const mk=(c:number,g:THREE.BufferGeometry,m:THREE.Material,tint:(i:number)=>number)=>w.scatter(c,g,m,(_,i)=>tint(i)),C=mk(n,body,cloth,i=>tints[i]![0]),A=mk(n*2,arm,cloth,i=>tints[i>>1]![0]),G=mk(n*2,legs,cloth,i=>tints[i>>1]![1]),H=mk(n,head,skin,i=>[0xd9a684,0xb98060,0x8a5a40,0xe2b697][i%4]!),K=mk(n,hair,cloth,i=>tints[i]![2]),all=[C,A,G,H,K]
 const root=new THREE.Object3D(),part=new THREE.Object3D();root.add(part);const put=(m:THREE.InstancedMesh,i:number,x:number,y:number,z:number,rx=0,rz=0)=>{part.position.set(x,y,z);part.rotation.set(rx,0,rz);part.updateMatrix();root.updateMatrix();m.setMatrixAt(i,part.matrix.premultiply(root.matrix))}
 return{all,/** phase in steps; gait 0 = standing */pose(i:number,x:number,y:number,z:number,yaw:number,phase:number,gait=1,nod=0){const s=Math.sin(phase),k=height*(.94+.12*hash(i,4,4));root.position.set(x,y+(.445*k-.0)*(1-Math.cos(.42*gait*s))*-.6+.0*k,z);root.rotation.set(0,yaw,0);root.scale.setScalar(k)
   put(C,i,0,.035,0,.04*gait);put(H,i,0,.965,.012,nod);put(K,i,0,.972,.004,nod);for(const d of [0,1]){const q=d?1:-1;put(G,i*2+d,q*.045,.48,0,q*.42*gait*s);put(A,i*2+d,q*.112,.80,0,-q*.36*gait*s,q*.10)}},
  done(){for(const m of all)m.instanceMatrix.needsUpdate=true}}
}
type House={rail:Rail;/** half width, half depth, corner radius of the centre line */plan:readonly [number,number,number];lift:number;h:number;t:number;w:number;runs:readonly (readonly [number,number])[]}
/** The house: a ring of storeys lifted off the ground, that grows by one terrace after another towards the back. */
function house(w:World,H:House,clock:{value:number}){
 const {rail:R,lift,h,t,w:W}=H,step=w.mobile?.17:w.face==='front'?.085:.11,hw=W/2,white:THREE.BufferGeometry[]=[],glass:THREE.BufferGeometry[]=[],inset=.075
 const paint=w.mat(0xf3efe8,{roughness:.56,clearcoat:.12,clearcoatRoughness:.5}),shade=w.mat(0x3b4148,{roughness:.5,metalness:.4})
 const floors:{y:number;a:number;b:number}[]=[],pitch=w.face==='front'?.165:.24;let y=lift
 const bays=(g:THREE.BufferGeometry,a:number,b:number)=>{const full=b-a>=R.L-1e-6,run=full?R.L:b-a-W,n=Math.round(run/pitch),q=g.getAttribute('uv');for(let i=0;i<q.count;i++)q.setX(i,(q.getX(i)-(full?0:a+hw))*n/run/2);return g}
 // Every roof is a surface of its own: pale gravel, and between the beds a walk of oak boards.
 const tops=H.runs.map((_,i)=>lift+(i+1)*(h+t)),deck=tune(paint,{color:`float d=rr(p.xz,vec2(${H.plan[0].toFixed(3)},${H.plan[1].toFixed(3)}),${H.plan[2].toFixed(3)});float top=0.;${tops.map((y,i)=>`top=max(top,(1.-smoothstep(.0015,.003,abs(p.y-${y.toFixed(4)})))*${i===tops.length-1&&tops.length>1?'.5':'1.'});`).join('')}
  float walk=inside(abs(d)-${(W*.17).toFixed(3)})*step(.75,top),board=joint(d,.028,.0022);vec3 gravel=vec3(.66,.645,.615)*(.90+.18*nn(p.xz*95.)),oak=vec3(.52,.385,.265)*(.88+.22*nn(vec2(d*36.,p.x*2.+p.z*2.)))*(1.-.42*board);
  c=mix(c,mix(gravel,oak,walk),top*inside(abs(d)-${(hw-.034).toFixed(3)}));`})
 white.push(sweep(R,0,R.L,-hw,hw,y-t,y,.018,step))
 for(const [a,b] of H.runs){glass.push(bays(sweep(R,a+inset,b-(b-a>=R.L-1e-6?-inset:inset),-hw+inset,hw-inset,y-.004,y+h+.004,.002,step),a,b));white.push(sweep(R,a,b,-hw,hw,y+h,y+h+t,.018,step));floors.push({y,a,b});y+=h+t
  // A low upstand keeps the roof garden in.
  white.push(...rim(R,a,b,W,y-.01,y+.045,.012,.023,step))}
 const shell=w.add(mergeGeometries(white),deck)
 // Rooms behind the glass: desks low, a line of light under every ceiling, and people who come and go.
 const back=w.face==='back',rooms=tune(w.mat(0x18222c,{roughness:.12,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:back?.5:1.25}),{uniforms:{uTime:clock},head:'uniform float uTime;\n',glow:`float id=floor(u.x),f=fract(u.x),lv=floor((p.y-${(lift-.003).toFixed(4)})/${(h+t).toFixed(4)}),k=hh(vec2(id,lv*7.+3.)),on=smoothstep(.10,.30,k+.10*sin(uTime*.21+hh(vec2(id,lv+7.))*40.));
   float v=clamp(u.y,0.,1.),lamp=smoothstep(.80,.97,v)*(.55+.45*smoothstep(.02,.10,.5-abs(f-.5))),desk=1.-.66*smoothstep(.30,.24,v)*smoothstep(.12,.26,.5-abs(f-.5)),wall=(.80+.20*nn(vec2(id*3.1+f*2.,v*2.)))*(1.-.30*step(.72,hh(vec2(id,lv+31.)))*smoothstep(.30,.34,v)*step(abs(f-.36),.10)*step(v,.74));
   // Now and then someone stands behind the glass
   float who=step(.80,hh(vec2(id,lv+17.))),x=(f-.62-.10*sin(uTime*.13+id*3.))*${(pitch*2/h).toFixed(3)},wide=(v<.30?.040:mix(.050,.070,(v-.30)/.22))*sqrt(clamp(1.-pow(max(0.,v-.51)/.085,2.),0.,1.)),body=max(smoothstep(.010,-.004,abs(x)-wide)*step(.02,wide),smoothstep(.046,.034,length(vec2(x,v-.635))));
   vec3 warm=mix(vec3(1.,.42,.15),vec3(1.,.64,.34),v)*(${back?'.46+.62*v+1.3*lamp':'.22+.85*v*v+2.6*lamp'})*desk*wall*(1.-.74*who*body);c=mix(vec3(.10,.085,.085)*(.5+v),warm*${back?'1.4':'1.15'},on);`})
 const panes=w.add(mergeGeometries(glass),rooms);panes.castShadow=false
 // Fins on both faces of every storey, one exact rhythm all the way round and round the ends.
 const fins:[number,number,number,number][]=[],r=hw-inset+.012;for(const f of floors)for(const g of [1,-1]){const full=f.b-f.a>=R.L-1e-6,run=full?R.L:f.b-f.a-W,n=Math.round(run/pitch);for(let i=0;i<n+(full?0:1);i++)fins.push([(full?0:f.a+hw)+run*i/n,0,g,f.y]);if(!full){const k=Math.round(r*Math.PI/2/pitch);for(let i=1;i<=k;i++){const a=i/(k+.0)*Math.PI/2;if(g>0||i<k){fins.push([f.a+hw,-a,g,f.y]);fins.push([f.b-hw,a,g,f.y])}}}}
 const fin=w.scatter(fins.length,new THREE.BoxGeometry(.013,h+.01,.042),paint,(o,i)=>{const [s,a,g,fy]=fins[i]!,c=R.at(s),dx=g*c.nx*Math.cos(a)+c.tx*Math.sin(a),dz=g*c.nz*Math.cos(a)+c.tz*Math.sin(a);o.position.set(c.x+dx*r,fy+h/2,c.z+dz*r);o.rotation.y=Math.atan2(dx,dz)});fin.castShadow=false
 return{rail:R,step:h+t,shell,panes,fin,paint,shade,top:y,floors,hw}
}
/** Ground that runs out into the bare stock. */
const flat=(g:THREE.BufferGeometry)=>{g.rotateX(-Math.PI/2);return g}
const GREENS=[0x7f9468,0x8ea274,0x6f865f,0x98a97c]
/** Hero: the ring at the end of the day, garden and still pool inside. */
function hero(w:World){
 const clock={value:0};w.clocks.push(clock)
 const R=rail(1.20,2.20,.98),W=.66,L=R.L,H=house(w,{rail:R,plan:[1.20,2.20,.98],lift:.40,h:.30,t:.075,w:W,runs:[[0,L],[L*.155,L*.80],[L*.335,L*.665]]},clock)
 const WL=-.035,G=-.24,pool={x:-.10,z:.42,a:.52,b:.98,r:.46}
 // Forecourt, lawn, and the plinth the house stands on
 const wash='(1.-smoothstep(.62,1.,pow(pow(abs((p.x-.42)/(p.x<.42?mix(2.72,3.35,max(smoothstep(-2.,-3.6,p.z),smoothstep(2.9,3.7,p.z))):3.3)),2.6)+pow(abs((p.z+.35)/(p.z<-.35?6.4:5.7)),2.6),1./2.6)+(nn(p.xz*1.3+7.)-.5)*.15+(nn(p.xz*4.)-.5)*.07))',ground=outline(14,16,2);ground.holes.push(outline(1.6,2.6,1.25))
 const park=`float d=rr(p.xz,vec2(1.76,2.80),1.54),front=smoothstep(2.4,2.7,p.z);vec3 lawn=mix(vec3(.275,.325,.190),vec3(.385,.420,.255),ff(p.xz*1.7))*(.94+.12*nn(p.xz*38.));lawn*=.96+.05*smoothstep(-.2,.2,sin((p.x+p.z*.35)*9.));
  vec3 stone=vec3(.510,.480,.440)*(.95+.08*nn(floor(p.xz/vec2(.30,.20)+.5)*3.7)+.04*nn(p.xz*30.));float j=max(joint(p.x,.30,.004),joint(p.z,.20,.004));stone*=1.-.30*j;
  float way=min(d-.16,max(abs(p.x)-.92,-(p.z-2.2)));float cut=inside(way);c=mix(lawn,stone,cut);c=mix(c,vec3(.72,.69,.64),hair(way,.014));`
 const land=w.add(flat(new THREE.ShapeGeometry(ground,w.seg(24))),tune(w.mat(0xffffff,{roughness:.92}),{color:park,ink:wash}),[0,G,0]);land.castShadow=false
 const plinth=outline(1.76,2.80,1.54);plinth.holes.push(outline(pool.a,pool.b,pool.r,pool.x,pool.z));const pg=new THREE.ExtrudeGeometry(plinth,{depth:.226,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelOffset:-.012,bevelSegments:2,curveSegments:w.seg(26)});flat(pg)
 const court=`float d=rr(p.xz,vec2(.87,1.87),.65),e=rr(p.xz-vec2(${pool.x.toFixed(3)},${pool.z.toFixed(3)}),vec2(${pool.a},${pool.b}),${pool.r});vec3 stone=vec3(.70,.67,.62)*(.96+.07*nn(floor(p.xz/vec2(.22,.22)+.5)*5.3)+.03*nn(p.xz*34.));stone*=1.-.26*max(joint(p.x,.22,.0035),joint(p.z,.22,.0035));
  vec3 lawn=mix(vec3(.330,.400,.210),vec3(.450,.490,.270),ff(p.xz*2.6))*(.92+.15*nn(p.xz*44.));float wander=abs(p.x-.36-.17*sin(p.z*1.9+.6))-.075;float g=inside(d+.17)*inside(-(e-.10))*inside(-wander);c=mix(stone,lawn,g);c=mix(c,vec3(.80,.78,.74),inside(abs(e-.045)-.045));if(p.y<-.006)c=vec3(.74,.71,.66);`
 w.add(pg,tune(w.mat(0xffffff,{roughness:.86}),{color:court}),[0,-.238,0])
 for(let i=0;i<4;i++)w.box(1.9,.06,.32,H.paint,[0,-.078-i*.048,2.80+i*.15],undefined,.010)
 // Columns under the open front, a glazed ground floor under the rest
 const cols:number[]=[];for(let i=-4;i<=4;i++)cols.push(i*.31);const col=w.scatter(cols.length*2,new THREE.CylinderGeometry(.026,.026,.33,w.seg(14)),H.paint,(o,i)=>{const c=R.at(cols[i>>1]!),d=i%2?.23:-.23;o.position.set(c.x+c.nx*d,.163,c.z+c.nz*d)});void col
 const lg=sweep(R,L*.125,L*.875,-W/2+.15,W/2-.13,-.01,.33,.002,.12),lq=lg.getAttribute('uv');for(let i=0;i<lq.count;i++)lq.setX(i,lq.getX(i)/.33);const lobby=w.add(lg,H.panes.material as THREE.Material);lobby.castShadow=false
 // Gardens on the terraces, sun panels on the highest roof
 const crown=crownGeo(w.mobile?300:620,5,.040,[[0,.72,0,.20],[-.13,.62,.05,.15],[.14,.64,-.05,.15],[.03,.60,.13,.14],[-.04,.63,-.13,.14],[.05,.85,.02,.12],[-.10,.78,-.03,.12]]),trunk=trunkGeo(w),leaf=tune(w.mat(0xffffff,{roughness:.85,vertexColors:true,side:THREE.DoubleSide}),{soft:true}),bark=w.mat(0x5d5046,{roughness:.9})
 const tuft=crownGeo(w.mobile?26:46,8,.30,[[0,.5,0,.5]]);const beds:V3[]=[],along=(f:number,a:number,b:number,d:number,n:number)=>{const yy=H.floors[f]!.y+.375;for(let i=0;i<n;i++){const s=a+(b-a)*(i+.5)/n,c=R.at(s),e=d+(hash(i,f,6)-.5)*.05;beds.push([c.x+c.nx*e,yy,c.z+c.nz*e])}}
 along(0,-L*.13,L*.135,.19,34);along(0,-L*.12,L*.125,-.19,26);along(1,L*.185,L*.315,.19,17);along(1,L*.69,L*.785,.19,13)
 w.scatter(beds.length,tuft,leaf,(o,i)=>{o.position.set(...beds[i]!);o.position.y-=.012;o.rotation.y=i*2.4;o.scale.set(.085+.03*hash(i,1),.055+.045*hash(i,2),.085+.03*hash(i,3));return GREENS[i%4]!})
 const cells=tune(w.mat(0x1c2a3c,{roughness:.16,clearcoat:1,metalness:.2}),{color:'c*=1.-.0*u.x;c=mix(c,vec3(.32,.38,.46),max(joint(u.x,.25,.012),joint(u.y,.5,.018))*.7);'}),rows:number[]=[];for(let s=L*.375;s<L*.626;s+=.148)rows.push(s)
 w.scatter(rows.length*2,new THREE.BoxGeometry(.118,.010,.205),cells,(o,i)=>{const c=R.at(rows[i>>1]!),d=i%2?.125:-.115;o.position.set(c.x+c.nx*d,H.top+.045,c.z+c.nz*d);o.rotation.set(0,Math.atan2(c.nx,c.nz),0)})
 // Trees: the garden inside, a loose park outside
 const inner:Spot[]=[[-.46,-1.42,1.06,0x8ea274],[.12,-1.66,1.16,0x7f9468],[.56,-1.22,1.00,0x98a97c],[-.60,-.86,.80,0x7f9468],[-.02,-.86,1.30,0xe6a04a],[.62,-.38,.80,0x8ea274],[.66,1.42,.80,0x7f9468],[-.70,1.62,.72,0x98a97c]]
 const outer:Spot[]=([[-1.42,3.66,.92,0x7f9468],[1.50,3.66,.92,0x98a97c],[-1.42,4.46,.86,0x8ea274],[1.50,4.46,.86,0x7f9468],[2.20,2.50,1.04,0x6f865f],[2.24,1.30,1.02,0x8ea274],[2.24,.10,1.06,0x7f9468],[2.22,-1.10,1.04,0x98a97c],[2.06,-2.25,1.10,0x6f865f],[-1.46,-2.92,1.06,0x8ea274]] as const).map(([x,z,h,c])=>[x,z,h,c,G] as const)
 for(let i=0;i<34;i++){const a=(i*.618034)%1,b=hash(i,57);outer.push([-1.6+4.5*a-.2*b,-3.25-3.3*b,.95+.5*hash(i,71),GREENS[i%4]!,G])}
 const g1=grove(w,leaf,bark,inner,crown,trunk),g2=grove(w,leaf,bark,outer,crown,trunk);for(const [x,z,h] of inner)w.contact(x,z,.26*h,.24*h,.42,.004)
 // The still pool: the whole courtyard once more, upside down, under a skin of water
 const ghosts=new Map<THREE.Material,THREE.Material>(),mirror=(m:THREE.Mesh)=>{let k=ghosts.get(m.material as THREE.Material);if(!k){k=tune(m.material as THREE.Material,{flip:WL});ghosts.set(m.material as THREE.Material,k)}const c=m instanceof THREE.InstancedMesh?Object.assign(new THREE.InstancedMesh(m.geometry,k,m.count),{instanceMatrix:m.instanceMatrix,instanceColor:m.instanceColor}):new THREE.Mesh(m.geometry,k);c.scale.y=-1;c.position.y=2*WL-m.position.y;c.receiveShadow=true;c.frustumCulled=false;w.scene.add(c)}
 for(const m of [H.shell,H.panes,H.fin,g1.crown,g1.trunk])mirror(m)
 const deep=w.add(flat(new THREE.PlaneGeometry(9,9)),new THREE.ShaderMaterial({vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){gl_FragColor=vec4(mix(vec3(.30,.42,.60),vec3(.70,.66,.64),smoothstep(1.,-4.,p.z)),1.);}'}),[0,-4.2,0]);deep.castShadow=deep.receiveShadow=false
 const water=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:clock},vertexShader:'varying vec3 p;void main(){vec4 a=modelMatrix*vec4(position,1.);p=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}',
  fragmentShader:`varying vec3 p;uniform float uTime;${LIB}void main(){vec3 e=normalize(cameraPosition-p);float d=rr(p.xz-vec2(${pool.x},${pool.z}),vec2(${pool.a},${pool.b}),${pool.r});vec2 v=p.xz*5.;float n=ff(v+vec2(uTime*.10,uTime*.06))-ff(v*1.3-vec2(uTime*.07,-uTime*.09)+5.);float f=.10+.9*pow(1.-e.y,4.);vec3 body=mix(vec3(.045,.085,.095),vec3(.12,.20,.20),smoothstep(-.25,0.,d));body+=vec3(.10,.12,.13)*n*.6;float glint=smoothstep(.34,.52,n)*.10;float a=clamp(.50-.30*f+.18*smoothstep(-.10,0.,d),.0,1.);gl_FragColor=vec4(body+vec3(1.,.84,.62)*glint,a);}`})
 const face=w.add(flat(new THREE.ShapeGeometry(outline(pool.a+.01,pool.b+.01,pool.r),w.seg(24))),water,[pool.x,WL,pool.z]);face.castShadow=false;face.renderOrder=2
 w.lamp(0xffb273,2.4,[.05,.34,-.35],2.6)
 // A footbridge, benches, and the people of the evening
 w.box(1.30,.022,.15,H.paint,[pool.x,.012,.98],undefined,.008)
 const bench=w.mat(0xa88560,{roughness:.6});for(const [x,z,r] of [[.60,.42,Math.PI/2],[-.62,-.55,.5]] as const)w.box(.26,.035,.075,bench,[x,.055,z],undefined,.01).rotation.y=r
 const loop=rail(.70,1.32,.58),gate=rail(.22,1.10,.20),plaza=rail(.62,.50,.36),walk=H.rail,P=crowd(w,[[0x2f3a4c,0x23272f,0x2a2120],[0xe9e2d6,0x4a5364,0x5a3f2c],[0x8c96a3,0x2b3038,0x1f1b1a],[0xc98a4c,0x2f3440,0x2a2120],[0x46566b,0x2a2d34,0x8a6a48],[0xd8d5cf,0x363c48,0x1f1b1a],[0x5c6470,0x22262d,0x3a2a22],[0xf0ebe2,0x3a4150,0x2a2120],[0x34404f,0x20242b,0x6a5038],[0xf0ebe2,0x2b3038,0x3a2a22],[0x5a6a80,0x22262d,0x1f1b1a],[0xd8d5cf,0x2f3440,0x5a3f2c],[0x3c4656,0x1f2329,0x2a2120],[0xc98a4c,0x2a2d34,0x1f1b1a]],.245)
 const stairs=(z:number)=>z<2.80?0:z>3.41?G:-.048*Math.ceil((z-2.805)/.15)
 w.motes(26,{box:[3.4,1.8,5],center:[0,1.0,0],size:.022,color:0xffe2b0,power:1.1,flow:[.03,.02,.01]})
 return(t:number)=>{
  g1.sway(t);g2.sway(t)
  for(let i=0;i<14;i++){const v=.105+.02*hash(i,8);if(i<4){const s=loop.L*(i*.27+.05)+(i%2?-1:1)*t*v,c=loop.at(s);P.pose(i,c.x+.02,.004,c.z+.14,Math.atan2(c.tx,c.tz)+(i%2?Math.PI:0),s*26)}
   else if(i<7){const s=gate.L*((i-4)*.31+.1)+t*v,c=gate.at(s),z=c.z+3.25;P.pose(i,c.x-.1+(i-5)*.12,stairs(z),z,Math.atan2(c.tx,c.tz),s*26)}
   else if(i>8&&i<11){const s=t*v*.8*(i%2?1:-1)+(i%2?-1.0:.75),c=walk.at(s);P.pose(i,c.x,H.floors[0]!.y+H.step,c.z,Math.atan2(c.tx,c.tz)+(i%2?0:Math.PI),s*26)}
   else if(i>10){const s=plaza.L*((i-11)*.36+.62)+t*v*(i===12?-1:1),c=plaza.at(s);P.pose(i,c.x+.02,G,c.z+4.22,Math.atan2(c.tx,c.tz)+(i===12?Math.PI:0),s*26)}
   else P.pose(i,i===7?pool.x-.16:pool.x-.04,.024,.98,i===7?Math.PI-.35:Math.PI+.5,0,0,.05*Math.sin(t*.5+i))}
  P.done()
 }
}
/** A closed band of a rounded-off body: half length a, half width b at each height, on a squarish oval plan. */
function hull(w:World,bands:readonly (readonly [y:number,a:number,b:number])[],m:THREE.Material,parent:THREE.Object3D){
 const n=w.seg(56),pos:number[]=[],ix:number[]=[],e=2/4.6,rows=bands.length;for(const [y,a,b] of bands)for(let i=0;i<=n;i++){const t=i/n*TAU,c=Math.cos(t),q=Math.sin(t);pos.push(a*Math.sign(c)*Math.abs(c)**e,y,-b*Math.sign(q)*Math.abs(q)**e)}
 for(let j=1;j<rows;j++)for(let i=0;i<n;i++){const p=(j-1)*(n+1)+i,q=j*(n+1)+i;ix.push(p,p+1,q+1,p,q+1,q)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Array.from({length:pos.length/3*2},(_,i)=>i%2?0:pos[(i>>1)*3]!),2));g.setIndex(ix);g.computeVertexNormals();return w.add(g,m,[0,0,0],parent)
}
/** A small driverless shuttle, the same at both ends: pale sill and roof, one clear band of dark glass between them. */
function shuttle(w:World,white:THREE.Material){
 const g=w.group(),glass=tune(w.mat(0x10161d,{roughness:.16,envMapIntensity:.35}),{glow:'float v=smoothstep(.22,.66,p.y+.22);c=vec3(1.,.56,.28)*(.015+.075*v)+vec3(1.,.70,.40)*1.5*smoothstep(.80,.86,v)*smoothstep(.97,.91,v);'}),trim=w.mat(0x23282e,{roughness:.6}),lit=w.mat(0xffe9c8,{glow:3.2}),tail=w.mat(0xffa050,{glow:1.4})
 hull(w,[[.10,.60,.24],[.11,.74,.285],[.16,.80,.300],[.26,.815,.306],[.335,.808,.303],[.345,.795,.294]],white,g);hull(w,[[.335,.800,.297],[.50,.775,.290],[.66,.725,.272],[.70,.705,.262]],glass,g);hull(w,[[.685,.722,.272],[.70,.722,.272],[.735,.690,.255],[.755,.60,.21],[.76,.001,.001]],white,g);hull(w,[[.05,.62,.23],[.12,.64,.24]],trim,g)
 for(const x of [-.17,.17])w.box(.010,.52,.010,trim,[x,.40,.299],g,.003)
 const wheels:THREE.Object3D[]=[];for(const x of [-.52,.52]){w.add(new THREE.CylinderGeometry(.128,.128,.03,w.seg(28)),trim,[x,.125,.292],g,[Math.PI/2,0,0]);const k=w.group(g,x,.108,.300);w.add(new THREE.CylinderGeometry(.108,.108,.036,w.seg(28)),w.mat(0x15181c,{roughness:.8}),[0,0,0],k,[Math.PI/2,0,0]);w.add(new THREE.CylinderGeometry(.074,.074,.042,w.seg(24)),white,[0,0,0],k,[Math.PI/2,0,0]);for(let i=0;i<3;i++)w.box(.118,.007,.0445,trim,[0,0,0],k,.002).rotation.z=i*Math.PI/3;wheels.push(k)}
 w.box(.010,.018,.34,lit,[.812,.285,0],g,.004);w.box(.010,.014,.34,tail,[-.812,.285,0],g,.004);return{g,wheels}
}
/** Cyclist going home: upright bicycle, two-segment legs solved from the pedals. */
function cyclist(w:World){
 const g=w.group(),frame=w.mat(0xc98a4c,{roughness:.35,clearcoat:.6}),black=w.mat(0x1b1e22,{roughness:.7}),coat=w.mat(0xe6dfd2,{roughness:.9}),cloth=w.mat(0x2c3646,{roughness:.9}),skin=w.mat(0xb98060,{roughness:.6}),wheels:THREE.Object3D[]=[]
 for(const x of [-.52,.52]){const k=w.group(g,x,.34,0);w.torus(.325,.022,black,[0,0,0],k);w.scatter(7,new THREE.CylinderGeometry(.004,.004,.62,4),w.mat(0xc9ccd0,{metalness:.6,roughness:.4}),(o,i)=>{o.rotation.z=i*Math.PI/7},k);wheels.push(k)}
 for(const t of [[[-.52,.34,0],[-.16,.86,0]],[[-.52,.34,0],[-.06,.32,0]],[[-.06,.32,0],[-.18,.92,0]],[[-.06,.32,0],[.40,.80,0]],[[-.15,.78,0],[.38,.86,0]],[[.52,.34,0],[.36,.98,0]]] as const)w.tube(t,.019,frame,g);w.tube([[.36,.98,0],[.34,1.06,.0],[.26,1.08,.18]],.014,black,g);w.tube([[.34,1.06,0],[.26,1.08,-.18]],.014,black,g);w.box(.24,.05,.13,black,[-.20,.95,0],g,.02)
 const torso=w.add(new THREE.CapsuleGeometry(.125,.40,5,w.seg(12)),coat,[-.10,1.27,0],g,[0,0,-.20]);torso.scale.z=1.25;w.ball(.105,skin,[.02,1.68,0],g,16).scale.y=1.15;const helmet=w.add(new THREE.SphereGeometry(.125,w.seg(16),w.seg(10),0,TAU,0,1.6),coat,[.01,1.71,0],g,[0,0,-.1]);helmet.scale.set(1.15,.95,1)
 for(const d of [-1,1])w.tube([[-.02,1.44,d*.15],[.12,1.24,d*.19],[.26,1.09,d*.17]],.038,coat,g)
 const limb=(r0:number,r1:number,m:THREE.Material)=>{const q=new THREE.CylinderGeometry(r1,r0,1,w.seg(9));q.translate(0,.5,0);return w.add(q,m,[0,0,0],g)},legs=[-1,1].map(d=>({d,up:limb(.075,.058,cloth),low:limb(.055,.036,cloth),shoe:w.box(.19,.05,.07,black,[0,0,0],g,.02)}))
 const lay=(m:THREE.Object3D,ax:number,ay:number,bx:number,by:number,z:number)=>{const dx=bx-ax,dy=by-ay;m.position.set(ax,ay,z);m.rotation.z=Math.atan2(-dx,dy);m.scale.y=Math.hypot(dx,dy)}
 return{g,ride(roll:number){for(const k of wheels)k.rotation.z=-roll/.34;legs.forEach(({d,up,low,shoe},i)=>{const a=-roll*.42/.34+i*Math.PI,px=-.06+.16*Math.cos(a),py=.34+.16*Math.sin(a),hx=-.18,hy=.98,ex=px-hx,ey=py-hy,l=Math.min(.86,Math.hypot(ex,ey)),k=.44,e=Math.sqrt(Math.max(0,k*k-l*l/4)),kx=hx+ex/2-ey/l*e,ky=hy+ey/2+ex/l*e;lay(up,hx,hy,kx,ky,d*.09);lay(low,kx,ky,px-.02,py+.05,d*.09);shoe.position.set(px+.02,py+.02,d*.09)})}}
}
/** Wide: the forecourt at dusk, every storey awake. */
function approach(w:World){
 const clock={value:0};w.clocks.push(clock)
 const plan=[4.45,2.0,1.35] as const,R=rail(...plan),W=1.15,L=R.L,G=-.22,H=house(w,{rail:R,plan,lift:.56,h:.46,t:.105,w:W,runs:[[0,L],[L*.115,L*.80],[L*.28,L*.635]]},clock)
 const wash='(1.-smoothstep(.70,1.,pow(pow(abs(p.x/6.9),3.)+pow(abs((p.z-1.2)/(p.z<1.2?6.:4.6)),3.),1./3.)+(nn(p.xz*vec2(.8,1.6)+3.)-.5)*.16+(nn(p.xz*3.)-.5)*.06))'
 // Forecourt, basins, road and the far verge
 const land=`vec3 stone=vec3(.40,.395,.39)*(.95+.09*nn(floor(p.xz/vec2(.42,.28)+.5)*3.7));stone*=1.-.28*max(joint(p.x,.42,.005),joint(p.z,.28,.005));vec3 lawn=mix(vec3(.200,.270,.150),vec3(.290,.350,.200),ff(p.xz*1.7))*(.92+.14*nn(p.xz*30.));vec3 road=vec3(.135,.145,.165)*(.94+.10*ff(p.xz*vec2(3.,14.)));
  float side=inside(5.15-abs(p.x)),r=inside(abs(p.z-4.72)-.56);c=mix(stone,lawn,max(side*step(p.z,3.95),inside(5.42-p.z)));c=mix(c,road,r);c=mix(c,vec3(.58,.56,.54),hair(abs(p.z-4.72)-.60,.035));c=mix(c,vec3(.52,.51,.50),hair(p.z-4.72,.012)*step(.5,fract(p.x*.8))*r);`
 const ground=new THREE.PlaneGeometry(40,24);flat(ground);w.add(ground,tune(w.mat(0xffffff,{roughness:.86}),{color:land,ink:wash}),[0,G,0]).castShadow=false
 const plinth=outline(5.25,2.80,1.75),pg=new THREE.ExtrudeGeometry(plinth,{depth:.205,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelOffset:-.012,bevelSegments:2,curveSegments:w.seg(24)});flat(pg)
 w.add(pg,tune(w.mat(0xffffff,{roughness:.72}),{color:`vec3 stone=vec3(.58,.57,.555)*(.96+.07*nn(floor(p.xz/.34+.5)*5.3));stone*=1.-.22*max(joint(p.x,.34,.004),joint(p.z,.34,.004));float g=inside(rr(p.xz,vec2(3.2,.85),.5));c=mix(stone,mix(vec3(.20,.27,.14),vec3(.30,.36,.20),ff(p.xz*2.6)),g);`}),[0,G+.003,0])
 for(let i=0;i<4;i++)w.box(3.1,.056,.34,H.paint,[0,-.028-i*.05,2.72+i*.17],undefined,.010)
 for(const x of [-1.62,1.62])w.box(.10,.30,.92,H.paint,[x,-.10,2.98],undefined,.02)
 // Columns before a glazed lobby that opens in the middle, where the garden shows
 const cols:number[]=[];for(let i=-6;i<=6;i++)cols.push(i*.62);w.scatter(cols.length*2,new THREE.CylinderGeometry(.042,.042,.48,w.seg(16)),H.paint,(o,i)=>{const c=R.at(cols[i>>1]!),d=i%2?.46:-.42;o.position.set(c.x+c.nx*d,.23,c.z+c.nz*d)})
 const lobby=(g:THREE.BufferGeometry)=>{const q=g.getAttribute('uv');for(let i=0;i<q.count;i++)q.setX(i,q.getX(i)/.62);return g},gap=.98,hall=H.panes.material as THREE.Material;for(const [a,b] of [[gap,L*.5],[L*.5,L-gap]] as const)w.add(lobby(sweep(R,a,b,-W/2+.24,W/2-.30,-.01,.462,.002,.2)),hall).castShadow=false
 // Trees: tall ones in the garden, a short avenue at either end
 const crown=crownGeo(w.mobile?340:900,5,.033,[[0,.72,0,.20],[-.13,.62,.05,.15],[.14,.64,-.05,.15],[.03,.60,.13,.14],[-.04,.63,-.13,.14],[.05,.85,.02,.12],[-.10,.78,-.03,.12]]),trunk=trunkGeo(w),leaf=tune(w.mat(0xffffff,{roughness:.85,vertexColors:true,side:THREE.DoubleSide}),{soft:true}),bark=w.mat(0x4c423c,{roughness:.9})
 const inner:Spot[]=[[-2.6,.1,1.62,0x7f9468],[-1.5,-.35,1.80,0x8ea274],[-.25,.05,1.72,0xd99a45],[1.05,-.3,1.66,0x7f9468],[2.35,.1,1.50,0x98a97c]],outer:Spot[]=([[-5.55,2.9,1.50],[-6.0,1.5,1.66],[-5.75,.1,1.74],[5.55,3.0,1.46],[6.0,1.6,1.62],[5.75,.2,1.72],[-4.95,3.55,1.12],[4.95,3.6,1.10]] as const).map(([x,z,h],i)=>[x,z,h,GREENS[i%4]!,G] as const)
 for(let i=0;i<20;i++)outer.push([-6.2+12.4*((i*.618034)%1),-3.6-1.6*hash(i,57),1.5+.7*hash(i,71),GREENS[i%4]!,G])
 const g1=grove(w,leaf,bark,inner,crown,trunk),g2=grove(w,leaf,bark,outer,crown,trunk)
 const tuft=crownGeo(w.mobile?24:40,8,.30,[[0,.5,0,.5]]),beds:V3[]=[];for(let i=0;i<46;i++){const s=(i-22.5)*.178,c=R.at(s);beds.push([c.x+c.nx*.40,H.floors[0]!.y+H.step,c.z+c.nz*.40])}for(let i=0;i<34;i++){const x=(i%17)*.17+1.95;beds.push([i<17?-x:x,G+.09,2.98+.0*i])}
 w.scatter(beds.length,tuft,leaf,(o,i)=>{o.position.set(...beds[i]!);o.position.y-=.015;o.rotation.y=i*2.4;const k=i<46?1:1.5;o.scale.set((.13+.04*hash(i,1))*k,(.08+.06*hash(i,2))*k,(.13+.04*hash(i,3))*k);return GREENS[i%4]!})
 // Low lights along the forecourt, a breath of evening behind the roofs
 const posts=w.scatter(10,new THREE.CylinderGeometry(.014,.014,.20,8),H.shade,(o,i)=>{o.position.set((i<5?-1:1)*(1.95+(i%5)*.72),G+.10,3.46)});posts.castShadow=false;w.scatter(10,new THREE.SphereGeometry(.028,12,8),w.mat(0xffc890,{glow:3.4}),(o,i)=>{o.position.set((i<5?-1:1)*(1.95+(i%5)*.72),G+.215,3.46)}).castShadow=false
 const air=w.add(new THREE.PlaneGeometry(44,16),tune(new THREE.MeshBasicMaterial({color:0xffffff,fog:false}),{color:'float v=clamp((p.y+.4)/3.6,0.,1.);c=mix(vec3(.86,.55,.42),vec3(.36,.42,.62),smoothstep(.05,.85,v));c=mix(c,vec3(.10,.13,.11),smoothstep(6.2,7.2,abs(p.x)));',ink:'.46*soft(vec2(p.x/7.6,(p.y-.7)/2.5))'}),[0,1,-7]);air.castShadow=air.receiveShadow=false
 for(const [x,z] of [[-2.6,1.2],[2.6,1.2]] as const)w.lamp(0xffa55c,5,[x,.32,z],3.2);w.lamp(0xffb070,3.2,[0,.46,.3],3.6)
 // Who is about at this hour
 const bus=shuttle(w,H.paint),rider=cyclist(w);bus.g.scale.setScalar(.86);rider.g.scale.setScalar(.268);const kin=(o:THREE.Object3D)=>o.traverse(m=>{if(m instanceof THREE.Mesh)m.material=tune(m.material as THREE.Material,{ink:'1.-smoothstep(5.2,6.1,abs(p.x))'})});kin(bus.g);kin(rider.g)
 const shade1=w.contact(0,4.45,.86,.36,.6,G+.012),shade2=w.contact(0,5.08,.26,.10,.45,G+.013)
 const tones:[number,number,number][]=[[0x2f3a4c,0x23272f,0x2a2120],[0xe9e2d6,0x4a5364,0x5a3f2c],[0xc98a4c,0x2f3440,0x2a2120],[0x46566b,0x2a2d34,0x8a6a48],[0xd8d5cf,0x363c48,0x1f1b1a],[0x5c6470,0x22262d,0x3a2a22],[0xf0ebe2,0x3a4150,0x2a2120],[0x34404f,0x20242b,0x6a5038],[0x8c96a3,0x2b3038,0x1f1b1a],[0xe0d6c6,0x2b3038,0x3a2a22]],P=crowd(w,tones,.40),stairs=rail(.95,1.15,.5),fore=rail(3.9,.20,.18)
 const tread=(z:number)=>z<2.72?0:z>3.40?G:-.05*Math.ceil((z-2.725)/.17)
 w.motes(24,{box:[10,1.8,3],center:[0,1.0,2.4],size:.022,color:0xffd8a4,power:1.3,flow:[.04,.02,0]})
 return(t:number)=>{
  g1.sway(t);g2.sway(t)
  // The shuttle glides in, waits at the steps and leaves; the cyclist comes the other way.
  const T=30,c=((t+9)%T)/T,ease=(x:number)=>x*x*(3-2*x),x=c<.34?-6.4+4.0*(1-(1-c/.34)**2):c<.52?-2.4:-2.4+8.8*ease((c-.52)/.48);bus.g.position.set(x,G+.006,4.45);for(const k of bus.wheels)k.rotation.z=-x/(.108*.86);shade1.position.x=x
  const rx=6.4-12.8*(((t+7.2)%19)/19);rider.g.position.set(rx,G+.006,5.08);rider.g.rotation.y=Math.PI;rider.ride((6.4-rx)/.268);shade2.position.x=rx
  for(let i=0;i<10;i++){const v=.15+.03*hash(i,8);if(i<3){const s=stairs.L*(i*.34+.12)+t*v,q=stairs.at(s),z=q.z+2.55;P.pose(i,q.x,tread(z),z,Math.atan2(q.tx,q.tz),s*17)}
   else if(i<7){const d=i%2?1:-1,s=fore.L*(i*.23+.07)+d*t*v,q=fore.at(s);P.pose(i,q.x,G,q.z+3.86,Math.atan2(q.tx,q.tz)+(d<0?Math.PI:0),s*17)}
   else{const [px,pz,yaw]=([[-2.05,2.62,1.2],[-1.80,2.60,-1.3],[2.35,2.56,.4]] as const)[i-7]!;P.pose(i,px,0,pz,yaw+.10*Math.sin(t*.4+i),0,0,.06*Math.sin(t*.6+i))}}
  P.done()
 }
}
export default {
 kind:'theme',id:'headquarters',title:'Headquarters',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,evening,hero):createWorld(ctx,dusk,approach)
} satisfies ThemeAsset
