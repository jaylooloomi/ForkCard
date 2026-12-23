import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { cells, clamp, fbm, hash, noise, smooth, mix, mixRGB, rgb, TAU, type RGB } from '../../kit/noise.ts'

const seaside:Look={
 sky:{top:0x8fd0ea,horizon:0xf2f6ee,ground:0xc0a888,power:.76},fog:{color:0xd8ecec,near:16,far:60},
 sun:{dir:[1.35,1.45,.95],color:0xfff0cf,power:4.8,area:4.8},ambient:.98,
 camera:{pos:[-.3,3.2,9.6],target:[0,2.20,0],fov:33.8,drift:.34},
 exposure:.88,bloom:.3,tilt:.16,focusY:.45,print:{keep:[7,9],air:.15,patch:[.61,.48,.50,.70]},saturation:1.12,shadowTint:0x748a9c,lightTint:0x8a857a
}
const firing:Look={
 sky:{top:0x16303c,horizon:0x2f5a66,ground:0x1a1a1c,power:.8},fog:{color:0x173038,near:11,far:26},
 sun:{dir:[-1.3,1.35,1.3],color:0xffd2a4,power:2.7,area:7.5},ambient:.95,
 camera:{pos:[0,2.35,8.5],target:[0,1.03,0],fov:17,drift:.28},
 exposure:1.08,bloom:.8,tilt:.18,focusY:.45,print:{keep:[7,9],air:.1,patch:[.5,.30,.66,.82]},shadowTint:0x688088,lightTint:0x8e8270
}
/** Ink only a soft pool of a surface: full inside the ellipsoid at `c` with radii `r`, bare stock at its rim. */
function pool<T extends THREE.Material>(from:T,c:V3,r:V3,k=1):T{
 const m=from.clone() as T,u={uPoolC:{value:new THREE.Vector3(...c)},uPoolR:{value:new THREE.Vector3(...r)},uPoolK:{value:k}}
 m.onBeforeCompile=x=>{Object.assign(x.uniforms,u);x.vertexShader=x.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPool;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 poolAt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\npoolAt=instanceMatrix*poolAt;\n#endif\nvPool=(modelMatrix*poolAt).xyz;')
  x.fragmentShader=x.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPool;uniform vec3 uPoolC,uPoolR;uniform float uPoolK;').replace('#include <dithering_fragment>','#include <dithering_fragment>\n{vec3 q=vPool*2.3;float n=sin(q.x+1.7*sin(q.z*.8+q.y))*sin(q.z*1.3+q.y*1.1+1.3*sin(q.x*.7)),e=length((vPool-uPoolC)/uPoolR)+.07*n;gl_FragColor.a=uPoolK*(1.-smoothstep(.25,1.,e));}')}
 m.customProgramCacheKey=()=>'pool';return m
}
function rods(w:World,list:readonly(readonly[V3,V3])[],r:number,m:THREE.Material,parent?:THREE.Object3D){const up=new THREE.Vector3(0,1,0);return w.scatter(list.length,new THREE.CylinderGeometry(r,r,1,w.seg(12)),m,(o,i)=>{const [a,b]=list[i]!,p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),d=q.clone().sub(p);o.position.copy(p).add(q).multiplyScalar(.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(up,d.normalize())},parent)}
/** Reactive glaze: breaks pale on the rim, pools dark at the foot, runs and speckles in between. */
const glaze=(w:World,rim:number,body:number,foot:number,s:number,clay=0xc98a5e)=>w.paint(96,96,(u,v)=>{const run=fbm(u*9,v*2.2,4,s)*.16+.05*Math.sin(u*TAU*5+s),line=.17+.06*noise(u*8+.01,1,s)+.03*Math.sin(u*TAU*3+s),k=v+run;let c=k>.72?mixRGB(rgb(body),rgb(rim),smooth(.72,.96,k)):mixRGB(rgb(foot),rgb(body),smooth(.12,.62,k));const q=cells(u*26,v*20,s);if(q.d1<.16*q.id)c=mixRGB(c,rgb(foot),.6);if(v<line)c=mixRGB(rgb(clay),rgb(0x8a5638),clamp(.4+noise(u*40,v*40,s)*.4));else if(v<line+.03)c=mixRGB(c,rgb(foot),.7);return c})
const FORMS:readonly(readonly(readonly[number,number])[])[]=[
 [[.001,.01],[.12,0],[.21,.10],[.24,.24],[.18,.40],[.085,.50],[.08,.60],[.11,.65],[.09,.65],[.06,.58]],
 [[.001,.01],[.10,0],[.12,.03],[.25,.14],[.30,.27],[.285,.27],[.22,.15],[.001,.06]],
 [[.001,.01],[.15,0],[.17,.03],[.18,.34],[.16,.42],[.17,.45],[.15,.45],[.14,.38],[.14,.06]],
 [[.001,.01],[.09,0],[.13,.05],[.10,.18],[.065,.40],[.07,.66],[.10,.74],[.08,.74],[.05,.64]],
 [[.001,.01],[.13,0],[.27,.13],[.28,.24],[.16,.33],[.10,.35],[.11,.39],[.08,.39],[.07,.34]],
 [[.001,.01],[.16,0],[.19,.05],[.21,.20],[.20,.24],[.19,.24],[.17,.06],[.001,.05]]]
const latheGeo=(w:World,k:number)=>{const f=FORMS[k]!,s=new THREE.SplineCurve(f.map(([r,y])=>new THREE.Vector2(r,y))).getPoints(w.seg(34)).map(v=>v.set(Math.max(.0005,v.x),v.y)),g=new THREE.LatheGeometry(s,w.seg(28)),p=g.getAttribute('position'),u=g.getAttribute('uv');let top=0;for(let i=0;i<p.count;i++)top=Math.max(top,p.getY(i));for(let i=0;i<p.count;i++)u.setY(i,p.getY(i)/top);return g}
type Spot={p:V3;s:number;form:number;tone:number}
/** All finished ware, batched by form and glaze. */
function ware(w:World,spots:readonly Spot[],mats:readonly THREE.Material[],parent?:THREE.Object3D){for(let f=0;f<FORMS.length;f++)for(let m=0;m<mats.length;m++){const l=spots.filter(q=>q.form===f&&q.tone===m);if(l.length)w.scatter(l.length,latheGeo(w,f),mats[m]!,(o,i)=>{const q=l[i]!;o.position.set(...q.p);o.scale.setScalar(q.s);o.rotation.y=i*1.9+f;const k=.93+.09*hash(i,f,m);return new THREE.Color(k,k,k)},parent)}}
function palette(w:World){const gl=(m:THREE.Texture)=>w.mat(0xffffff,{map:m,roughness:.16,clearcoat:1,clearcoatRoughness:.06});return{
 celadon:gl(glaze(w,0xe8f4e4,0x86c2ac,0x3f8a80,3)),cobalt:gl(glaze(w,0x7fb8e0,0x1f55b4,0x0f2a6a,7)),honey:gl(glaze(w,0xffe0a0,0xe08a2e,0x7a3a14,11)),milk:gl(glaze(w,0xfffdf6,0xf4ecdc,0xc8b49a,5)),bisque:w.mat(0xe2a07a,{roughness:.95,grain:'plaster',grainScale:2,grainDepth:.4}),raw:w.mat(0xb98a6a,{roughness:.7,grain:'plaster',grainScale:2,grainDepth:.4}),
 clay:w.mat(0xb8603a,{roughness:.34,clearcoat:.55,clearcoatRoughness:.35,grain:'plaster',grainScale:2,grainDepth:.25}),wood:w.mat(0xb58a5c,{roughness:.65,grain:'wood',grainScale:2}),old:w.mat(0x8a6040,{roughness:.7,grain:'wood',grainScale:2}),steel:w.mat(0xd2d6d8,{metalness:1,roughness:.28}),blue:w.mat(0x2f7fc0,{roughness:.5,clearcoat:.3,grain:'wood',grainScale:1.5,grainDepth:.5}),lime:w.mat(0xfbf6ea,{roughness:.95,grain:'plaster',grainScale:5,grainDepth:.7}),iron:w.mat(0x2a2c30,{roughness:.45,metalness:.6})}}
type P=ReturnType<typeof palette>
const VASE=(()=>{const c=new THREE.SplineCurve([[.31,0],[.44,.09],[.60,.25],[.66,.42],[.58,.58],[.38,.73],[.235,.84],[.225,.91],[.30,.97],[.345,1]].map(([r,y])=>new THREE.Vector2(r,y))).getPoints(120);return(v:number)=>{let i=1;while(i<c.length-1&&c[i]!.y<v)i++;const a=c[i-1]!,b=c[i]!;return mix(a.x,b.x,clamp((v-a.y)/(b.y-a.y||1)))}})()
/** Pot profile under the potter's hands: stage 0 centred cone → 1 bowl → 2 shouldered vase. */
function pulled(q:number,v:number){const cone=.52*(1-.30*v)*(v>.9?Math.sqrt(1-((v-.9)/.1)**2*.55):1),bowl=.30+.56*Math.pow(v,.75),vase=VASE(v),a=smooth(0,1,q),b=smooth(1,2,q);return mix(mix(cone,bowl,a),vase,b)}
/** Lattice normals by central differences: the same shading as re-walking every triangle, at a fraction of the cost. */
function relight(g:THREE.BufferGeometry,C:number,R:number,wrap:boolean){
 let flip=0;const W=(C+1)*3
 return()=>{
  if(!flip)g.computeVertexNormals();const a=g.getAttribute('normal') as THREE.BufferAttribute,n=a.array as Float32Array,p=g.getAttribute('position').array as Float32Array,s=flip||1;let dot=0
  for(let j=0;j<=R;j++)for(let i=0;i<=C;i++){const k=j*W+i*3,l=i>0?k-3:wrap?k+W-6:k,r=i<C?k+3:wrap?k-W+6:k,u=j>0?k-W:k,d=j<R?k+W:k,ax=p[r]!-p[l]!,ay=p[r+1]!-p[l+1]!,az=p[r+2]!-p[l+2]!,bx=p[d]!-p[u]!,by=p[d+1]!-p[u+1]!,bz=p[d+2]!-p[u+2]!,x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax,q=s/(Math.sqrt(x*x+y*y+z*z)||1);if(!flip)dot+=n[k]!*x*q+n[k+1]!*y*q+n[k+2]!*z*q;n[k]=x*q;n[k+1]=y*q;n[k+2]=z*q}
  if(!flip){a.setUsage(THREE.DynamicDrawUsage);flip=dot<0?-1:1;if(flip<0)for(let i=0;i<n.length;i++)n[i]=-n[i]!}a.needsUpdate=true
 }
}
function throwing(w:World,m:THREE.Material,parent:THREE.Object3D){
 const S=w.seg(64),R=w.seg(48),g=new THREE.PlaneGeometry(1,1,S,R*2),p=g.getAttribute('position') as THREE.BufferAttribute;p.setUsage(THREE.DynamicDrawUsage);const mesh=w.add(g,m,[0,0,0],parent);mesh.frustumCulled=false
 const ang=Float32Array.from({length:(S+1)*2},(_,i)=>i%2?Math.sin((i>>1)/S*TAU):Math.cos((i>>1)/S*TAU)),out=p.array as Float32Array,shade=relight(g,S,R*2,true)
 return(q:number,t:number)=>{const H=mix(mix(.70,.76,smooth(0,1,q)),2.02,smooth(1,2,q)),wall=mix(.40,.055,smooth(.0,.9,q)),s1=Math.sin(t*9),c1=Math.cos(t*9),s2=Math.sin(t*13),c2=Math.cos(t*13),pit=mix(H-.06,.10,smooth(.1,.8,q));let o=0
  for(let j=0;j<=R*2;j++){const inside=j>R,v=inside?1-(j-R)/R:j/R,base=pulled(q,v),rib=.0032*smooth(.02,.12,v),rs=rib*Math.sin(v*H*62),rc=rib*Math.cos(v*H*62),keep=smooth(0,.12,v),w1=.012*v,w2=.008*v*v,y=inside?Math.max(v*H,pit):v*H+(j===R?.012:0)
   for(let i=0;i<=S;i++,o+=3){const c=ang[i*2]!,s=ang[i*2+1]!;let r=base+rs*c+rc*s+w1*(s*c1+c*s1)+w2*(2*s*c*c2+(c*c-s*s)*s2);if(inside)r=v<.02?.001:Math.max(.001,(r-wall)*keep);else if(j===R)r-=wall*.35;out[o]=c*r;out[o+1]=y;out[o+2]=s*r}}
  p.needsUpdate=true;shade();return H}
}
/** Loop tool, needle, rib and wire: the kit every bench has. */
function tools(w:World,p:P,parent:THREE.Object3D){for(let i=0;i<4;i++){const g=w.group(parent,-.36+i*.24,.035,.02*(i%2));g.rotation.set(-Math.PI/2,0,.12*Math.sin(i*3));w.lathe([[.012,-.36],[.03,-.33],[.036,-.12],[.026,.05],[.02,.10]],[p.wood,p.blue,p.old,p.wood][i]!,[0,0,0],g);w.lathe([[.021,.08],[.021,.17],[.010,.18]],p.steel,[0,0,0],g,false);if(i%2){const r=w.torus(.058,.008,p.steel,[0,.235,0],g);r.scale.y=1.2}else w.cyl(.003,.008,.18,p.steel,[0,.26,0],g,8)}}

/** Hero: a vase rising on the wheel, sea light through the arch. */
function wheel(w:World){
 const p=palette(w)
 const tile=w.paint(w.mobile?192:288,w.mobile?192:288,(u,v)=>{const a=u*6,b=v*6,i=Math.floor(a),j=Math.floor(b),x=a-i,y=b-j,g=Math.min(x,1-x,y,1-y);return g<.028?rgb(0xe6d6c0):mixRGB(rgb(0xc4744c),rgb(0xe2a077),clamp(.25+.6*hash(i,j,4)+.35*fbm(a*1.3,b*1.3,3,2)))});w.add(new THREE.PlaneGeometry(9,9),pool(w.mat(0xffffff,{map:tile,roughness:.7}),[.05,0,.2],[1.95,9,2.35]),[0,0,-.4],w.scene,[-Math.PI/2,0,0]).castShadow=false
 // Lime-washed wall with an arched opening
 const wall=new THREE.Shape();wall.moveTo(-4,0);wall.lineTo(4,0);wall.lineTo(4,7.5);wall.lineTo(-4,7.5);wall.closePath();const h=new THREE.Path();h.moveTo(-.30,1.70);h.lineTo(1.62,1.70);h.lineTo(1.62,3.72);h.absarc(.66,3.72,.96,0,Math.PI,false);h.closePath();wall.holes.push(h);w.extrude(wall,.5,pool(p.lime,[.2,2.8,-2.5],[2.2,3.2,9],.26),[0,0,-2.75],undefined,.05);const jamb=new THREE.Shape();jamb.moveTo(-.44,1.56);jamb.lineTo(1.76,1.56);jamb.lineTo(1.76,3.72);jamb.absarc(.66,3.72,1.10,0,Math.PI,false);jamb.closePath();jamb.holes.push(h);w.extrude(jamb,.5,p.lime,[0,0,-2.66],undefined,.03);w.box(2.2,.09,.72,p.lime,[.66,1.68,-2.42],undefined,.035)
 // Sea, headland and village through it
 const view=w.paint(w.mobile?160:224,w.mobile?160:256,(u,v)=>{let c=v>.43?mixRGB(rgb(0xe4f2ee),rgb(0x6fbde6),smooth(.43,1,v)):mixRGB(rgb(0x1f8fb4),rgb(0x54c0c8),smooth(.43,.02,v));if(v>.5)c=mixRGB(c,rgb(0xffffff),smooth(.10,.5,fbm(u*4,v*9,5,3))*.85);if(v<.43)c=mixRGB(c,rgb(0xe8fbf6),smooth(.35,.8,noise(u*18,v*70,5))*.6);const hill=.43+.13*Math.exp(-(((u-.98)/.30)**2))+.02*fbm(u*9,1,3,6);if(v>.425&&v<hill)c=mixRGB(rgb(0x6f8f78),rgb(0xc9b48a),clamp(.5+fbm(u*20,v*20,3,4)));for(let i=0;i<9;i++){const x=.74+i*.03,b=.44+.055*Math.exp(-(((x-.98)/.2)**2))+(i%3)*.012;if(Math.abs(u-x)<.013&&v>b&&v<b+.034)c=rgb(0xffffff);if(i%4===1&&Math.hypot(u-x,(v-b-.034))<.012)c=rgb(0x2f7fc0)}return c});w.add(new THREE.PlaneGeometry(6.4,6.6),new THREE.MeshBasicMaterial({map:view,fog:false,color:new THREE.Color(1.05,1.05,1.05)}),[.9,3.1,-6.2]).castShadow=false
 const boat=w.group(w.scene,-.1,2.62,-6.0);const sail=new THREE.Shape();sail.moveTo(0,0);sail.lineTo(0,.42);sail.lineTo(.24,.02);sail.closePath();w.add(new THREE.ShapeGeometry(sail),new THREE.MeshBasicMaterial({color:0xffffff,fog:false}),[0,.04,0],boat).castShadow=false;w.box(.30,.045,.05,new THREE.MeshBasicMaterial({color:0x33485c,fog:false}),[.04,.01,0],boat,.015).castShadow=false
 for(const s of [-1,1]){const g=w.group(w.scene,.66+s*1.02,2.86,-2.18);g.rotation.y=s>0?-1.12:.42;const W=.70;w.box(W,2.20,.05,p.blue,[s*W/2,0,0],g,.012);w.scatter(14,new THREE.BoxGeometry(W*.78,.055,.03),p.blue,(o,i)=>{o.position.set(s*W/2,-.93+i*.143,.035);o.rotation.x=.55},g)}
 // Olive bough outside, dipping into frame
 const leafG=new THREE.SphereGeometry(.10,8,6);leafG.scale(.42,.07,1.75);const bough=w.group(w.scene,1.35,4.62,-3.3);w.tube([[.6,.3,0],[0,-.05,.05],[-.55,-.30,.1],[-1.05,-.72,.12]],.028,p.old,bough);w.scatter(w.mobile?56:90,leafG,w.mat(0xffffff,{roughness:.6,side:THREE.DoubleSide}),(o)=>{const s=w.rand(),x=mix(.6,-1.1,s),y=mix(.3,-.75,Math.pow(s,1.1))-.02;o.position.set(x+(w.rand()-.5)*.22,y+(w.rand()-.5)*.34,.06+(w.rand()-.5)*.3);o.rotation.set(w.rand()*1.6-.8,w.rand()*TAU,w.rand()*1.2-.6);return new THREE.Color().setHSL(.24+w.rand()*.05,.26,.30+w.rand()*.24)},bough)
 // Shelves of finished ware, left
 for(const y of [2.05,2.98,3.92]){w.box(1.36,.08,.52,p.wood,[-1.28,y,-1.96],undefined,.02);w.box(.07,.22,.40,p.old,[-.86,y-.13,-1.98],undefined,.02)}const mats=[p.celadon,p.cobalt,p.honey,p.milk],s:Spot[]=[];const row=(y:number,l:readonly(readonly[number,number,number,number])[])=>l.forEach(([x,f,t,k])=>s.push({p:[x,y,-1.92],s:k,form:f,tone:t}));row(2.09,[[-1.55,5,0,1.0],[-1.02,0,1,.95]]);row(3.02,[[-1.68,3,3,.92],[-1.22,4,2,.98],[-.86,2,0,.72]]);row(3.96,[[-1.35,1,1,1.0],[-.90,0,3,.86]]);ware(w,s,mats)
 // Kick wheel
 const K=w.group(w.scene,.10,0,.15);w.box(1.98,.13,1.42,p.wood,[0,1.02,0],K,.04);rods(w,[-.86,.86].flatMap(x=>[-.56,.56].map(z=>[[x*1.04,0,z*1.04],[x,1.0,z]] as [V3,V3])),.075,p.old,K);rods(w,[[[-.88,.34,.57],[.88,.34,.57]],[[-.88,.34,-.57],[.88,.34,-.57]]],.045,p.old,K);const fly=w.group(K,0,.30,0);w.cyl(.70,.72,.13,p.old,[0,0,0],fly,48);w.torus(.71,.03,p.iron,[0,0,0],fly).rotation.x=Math.PI/2;w.scatter(6,new THREE.CylinderGeometry(.035,.035,.03,12),p.steel,(o,i)=>{const a=i/6*TAU;o.position.set(Math.cos(a)*.55,.075,Math.sin(a)*.55)},fly);w.cyl(.05,.05,.9,p.steel,[0,.72,0],K,18)
 w.lathe([[.80,1.08],[.90,1.10],[.92,1.24],[.90,1.25],[.86,1.13],[.50,1.11]],w.mat(0x3f9a94,{roughness:.3,clearcoat:.7}),[0,0,0],K,false);const head=w.group(K,0,1.24,0);w.cyl(.68,.68,.06,p.steel,[0,0,0],head,56);w.scatter(3,new THREE.TorusGeometry(1,.006,5,w.seg(48)),p.iron,(o,i)=>{o.position.y=.032;o.rotation.x=Math.PI/2;o.scale.setScalar(.60-i*.05)},head);const pot=w.group(head,0,.03,0);pot.scale.setScalar(1.17);const shape=throwing(w,p.clay,pot),slip=w.scatter(18,new THREE.SphereGeometry(.04,8,6),p.clay,(o,i)=>{const a=i*2.4,r=.52+.13*hash(i,1,1);o.position.set(Math.cos(a)*r,.035,Math.sin(a)*r);o.scale.set(1+hash(i,2,1),.35,1+hash(i,3,1))},head);void slip;w.contact(.10,.15,1.35,1.1,.5)
 // Bench clutter: water bowl, sponge, clay, tools, first pieces
 const bowl=w.group(w.scene,.86,1.085,.52);bowl.scale.setScalar(.72);w.add(latheGeo(w,1),p.cobalt,[0,0,0],bowl);w.add(new THREE.CircleGeometry(.262,w.seg(28)),w.mat(0x9a6a4a,{roughness:.06,clearcoat:1}),[0,.215,0],bowl,[-Math.PI/2,0,0]).castShadow=false;const sp=w.box(.24,.12,.17,w.mat(0xf2b63f,{roughness:.95,grain:'soil',grainScale:1}),[-.72,1.145,.60],undefined,.045);sp.rotation.y=.4
 const front=w.group(w.scene,-.36,0,1.50);w.box(1.62,.46,.62,p.wood,[0,.23,0],front,.035);const tl=w.group(front,.12,.46,.06);tl.rotation.y=.25;tools(w,p,tl);w.add(latheGeo(w,1),p.celadon,[-.52,.46,-.03],front).scale.setScalar(.86);const f2=w.group(w.scene,1.04,0,1.22);w.add(latheGeo(w,4),p.honey,[0,0,0],f2).scale.setScalar(1.35);w.contact(1.04,1.22,.55,.46,.6);w.contact(-.36,1.50,1.2,.62,.6)
 w.motes(46,{box:[3.4,4.6,2.6],center:[.1,2.5,.4],size:.024,color:0xfff2d0,power:1.2,flow:[-.03,.02,0]});const drops=w.scatter(14,new THREE.SphereGeometry(.018,8,6),w.mat(0xc98a64,{roughness:.1,clearcoat:1}),()=>undefined);w.lamp(0xbfe6f0,6,[-1.8,3.0,2.4],7);w.lamp(0xffd2a0,4,[1.7,1.2,1.7],4)
 const o=new THREE.Object3D()
 return(t:number)=>{
  const c=t%24,q=c<9?2:c<11.5?2*(1-smooth(9,11.5,c)):c<12.5?0:c<17?smooth(12.5,17,c):1+smooth(17,24,c);const spin=t*4.2;head.rotation.y=spin%TAU;fly.rotation.y=(t*2.1)%TAU;const H=shape(q,t);void H;for(let i=0;i<14;i++){const f=(t*1.4+hash(i,1,1))%1,a=hash(i,Math.floor(t*1.4+hash(i,1,1)),3)*TAU,r=.62+.34*f;o.position.set(.10+Math.cos(a)*r,1.29+.16*f*4*(1-f),.15+Math.sin(a)*r);o.scale.setScalar(.7*(1-f)*smooth(0,.1,f)+.001);o.updateMatrix();drops.setMatrixAt(i,o.matrix)}drops.instanceMatrix.needsUpdate=true
  bough.rotation.z=.03*Math.sin(t*.7);bough.rotation.x=.04*Math.sin(t*.53+1);boat.position.x=-.1+.35*Math.sin(t*.10);boat.position.y=2.62+.015*Math.sin(t*1.2);boat.rotation.z=.04*Math.sin(t*1.1)
 }
}
/** Wide: opening the kiln after dark, last heat still in the ware. */
function kiln(w:World){
 const p=palette(w);w.box(24,.3,5,pool(w.mat(0x6a5548,{roughness:.75,grain:'stone',grainScale:7}),[0,0,0],[6.0,9,1.7]),[0,-.15,-.2],undefined,.03);w.box(24,7,.3,pool(w.mat(0x3f6a70,{roughness:.95,grain:'plaster',grainScale:6,grainDepth:.6}),[0,1.1,-2.5],[5.6,1.5,9],.4),[0,3,-2.6])
 // Brick chamber with an arched mouth
 const bt=w.paint(w.mobile?256:384,w.mobile?160:240,(u,v)=>{const rows=17,y=v*rows,j=Math.floor(y),x=u*15+(j%2)*.5,i=Math.floor(x),a=x-i,b=y-j,k=hash(i,j,5),mor=a<.045||b<.09;return mor?rgb(0xb09a86):mixRGB(mixRGB(rgb(0x9a4a30),rgb(0xd88a5c),k),rgb(0x3a221c),clamp(.12+.35*fbm(u*7,v*6,3,2)))}),brick=w.mat(0xffffff,{map:bt,roughness:.9,grain:'stone',grainScale:3,grainDepth:.6});const F=w.group(w.scene,0,0,-.55),sh=new THREE.Shape();sh.moveTo(-1.55,0);sh.lineTo(1.55,0);sh.lineTo(1.55,1.45);sh.quadraticCurveTo(1.45,2.16,0,2.22);sh.quadraticCurveTo(-1.45,2.16,-1.55,1.45);sh.closePath();const mouth=new THREE.Path();mouth.moveTo(-.92,.24);mouth.lineTo(.92,.24);mouth.lineTo(.92,1.12);mouth.absarc(0,1.12,.92,0,Math.PI,false);mouth.closePath();sh.holes.push(mouth);const face=w.extrude(sh,.85,brick,[0,0,-.45],F,.03),fp=face.geometry.getAttribute('position'),fu=face.geometry.getAttribute('uv'),fn=face.geometry.getAttribute('normal');for(let i=0;i<fp.count;i++)fu.setXY(i,Math.abs(fn.getZ(i))>.5?(fp.getX(i)+1.6)/3.2:(fp.getZ(i)+fp.getX(i)*.3+1)/3.2,fp.getY(i)/2.3)
 const vous=w.scatter(15,new THREE.BoxGeometry(.155,.23,.12),w.mat(0xffffff,{roughness:.9,grain:'stone',grainScale:1}),(o,i)=>{const a=(i+.5)/15*Math.PI;o.position.set(Math.cos(a)*1.04,1.12+Math.sin(a)*1.04,.43);o.rotation.z=a-Math.PI/2;return mixColor(0xb8603c,0xe0a070,hash(i,2,9))},F);void vous
 const hot=w.paint(96,96,(u,v)=>{const d=Math.hypot((u-.5)*1.6,(v-.35)*1.3),k=clamp(1-d*.9+.12*fbm(u*5,v*5,3,3));return mixRGB(rgb(0x7a1c06),rgb(0xffb04a),k)}),cave=w.add(new THREE.PlaneGeometry(1.9,1.9),w.mat(0xffffff,{map:hot,emissiveMap:hot,emissive:0xffffff,glow:.62}).clone(),[0,1.12,-.42],F);cave.castShadow=false;w.box(1.84,.05,.72,p.bisque,[0,.24,-.06],F,.012);w.box(1.80,.045,.60,p.bisque,[0,.92,-.10],F,.012);rods(w,[-.80,0,.80].map(x=>[[x,.26,-.12],[x,.92,-.12]] as [V3,V3]),.03,p.bisque,F)
 const ember=(c:number,g:number)=>w.mat(c,{roughness:.35,emissive:0xff4a10,glow:g,clearcoat:.6}),em=[ember(0xe07a3a,1.25),ember(0xd8925a,.8),ember(0xb8502a,1.6)];const inside:Spot[]=[];for(let i=0;i<5;i++)inside.push({p:[-.62+i*.31,.265,-.06],s:.78,form:[2,0,5,4,1][i]!,tone:i%3});for(let i=0;i<4;i++)inside.push({p:[-.50+i*.34,.945,-.08],s:.92,form:[1,3,4,0][i]!,tone:(i+1)%3});ware(w,inside,em,F)
 const door=w.group(F,1.0,1.12,.46);door.rotation.y=-.62;const dg=w.cyl(.98,.98,.17,brick,[.98,0,0],door,48);dg.rotation.x=Math.PI/2;w.torus(.98,.045,p.iron,[.98,0,.06],door);w.box(1.9,.09,.05,p.iron,[.95,.42,.11],door,.015);w.box(1.9,.09,.05,p.iron,[.95,-.42,.11],door,.015);const hand=w.torus(.11,.024,p.steel,[1.62,0,.13],door);void hand;w.cyl(.07,.07,.04,w.mat(0xffb050,{glow:4}),[.98,0,.09],door,20).rotation.x=Math.PI/2;w.lathe([[.24,2.05],[.22,2.2],[.22,2.44],[.30,2.45],[.30,2.52],[.22,2.55],[.001,2.55]],p.iron,[-.9,0,-.15],F,false);w.contact(0,-.3,2.1,1.1,.55)
 const heat=w.lamp(0xff7a28,34,[0,1.05,.25],6),low=w.lamp(0xff8a3a,8,[0,.35,1.0],4)
 // Shelves: raw and bisque on the left, glazed on the right
 const rack=(x:number,W:number)=>{const g=w.group(w.scene,x,0,-1.35);rods(w,[-1,1].flatMap(s=>[-.22,.22].map(z=>[[s*W/2,0,z],[s*W/2,2.02,z]] as [V3,V3])),.035,p.old,g);for(const y of [.36,1.02,1.68])w.box(W+.12,.055,.56,p.wood,[0,y,0],g,.014);w.contact(x,-1.3,W*.62,.42,.5)};rack(-3.55,2.5);rack(3.95,2.3);const L:Spot[]=[],R:Spot[]=[];for(let r=0;r<3;r++){const y=[.39,1.05,1.71][r]!;for(let i=0;i<6;i++)L.push({p:[-4.62+i*.43,y,-1.32+.06*(i%2)],s:.80,form:(i*2+r)%6,tone:(i+r)%5<3?0:1});for(let i=0;i<5;i++)R.push({p:[3.03+i*.46,y,-1.32+.06*(i%2)],s:.86,form:(i*5+r*2+1)%6,tone:(i*3+r)%4})}ware(w,L,[p.bisque,p.raw]);ware(w,R,[p.celadon,p.cobalt,p.honey,p.milk])
 // Cooling board in front, wheel with a finished bowl, clay and tongs
 w.box(2.5,.07,.52,p.wood,[2.35,.34,.72],undefined,.02);rods(w,[1.3,3.4].flatMap(x=>[.55,.9].map(z=>[[x,0,z],[x,.32,z]] as [V3,V3])),.035,p.old);ware(w,[{p:[1.42,.375,.72],s:.95,form:4,tone:2},{p:[1.95,.375,.74],s:.88,form:1,tone:0},{p:[2.45,.375,.72],s:.88,form:0,tone:1},{p:[2.92,.375,.74],s:.95,form:5,tone:3},{p:[3.36,.375,.70],s:.80,form:3,tone:0}],[p.celadon,p.cobalt,p.honey,p.milk]);w.contact(2.35,.75,1.6,.5,.5)
 const K=w.group(w.scene,-2.25,0,.55);w.lathe([[.40,0],[.36,.05],[.30,.12],[.28,.55],[.34,.62],[.56,.64],[.58,.76],[.56,.77],[.53,.67],[.2,.66]],w.mat(0x3f9a94,{roughness:.3,clearcoat:.8}),[0,0,0],K,false);const turn=w.group(K,0,.74,0);w.cyl(.42,.42,.045,p.steel,[0,0,0],turn,44);const last=w.group(turn,0,.02,0);last.scale.setScalar(1.35);w.add(latheGeo(w,0),p.clay,[0,0,0],last);w.contact(-2.25,.58,.7,.5,.55);const block=w.box(.62,.42,.46,p.clay,[-3.35,.21,.62],undefined,.05);block.rotation.y=.35;w.box(.40,.28,.34,p.raw,[-3.98,.14,.80],undefined,.05).rotation.y=-.3;w.contact(-3.55,.7,.75,.42,.5);w.box(.92,.34,.42,p.wood,[-1.18,.17,.78],undefined,.025);w.contact(-1.18,.8,.7,.4,.5);const tl=w.group(w.scene,-1.16,.345,.80);tl.scale.setScalar(.9);tools(w,p,tl)
 const buckets:[number,number][]=[[4.40,0x7fc0b4],[4.98,0x2a5ab0]];for(const [x,c] of buckets){const g=w.group(w.scene,x,0,.45);w.lathe([[.001,0],[.19,0],[.23,.42],[.245,.43],[.225,.43],[.18,.05]],p.steel,[0,0,0],g,false);w.add(new THREE.CircleGeometry(.215,w.seg(26)),w.mat(c,{roughness:.1,clearcoat:1}),[0,.36,0],g,[-Math.PI/2,0,0]).castShadow=false;w.contact(x,.45,.32,.28,.5)}
 w.motes(70,{box:[1.7,2.4,1.2],center:[0,1.6,.25],size:.026,color:0xff9a3a,power:3.2,flow:[.05,.42,.06],wobble:.10});w.motes(50,{box:[11,2.4,2],center:[0,1.3,.3],size:.018,color:0xffc890,power:1.1,flow:[.02,.02,0]});w.steam([-.35,1.45,.1],1.5,1.2,0xffb27a,.24,.25);w.lamp(0x4aa0b4,12,[-5.0,2.4,.6],6);w.lamp(0xffd8a8,10,[3.6,2.5,.7],5)
 return(t:number)=>{const k=1+.07*Math.sin(t*2.1)+.05*Math.sin(t*3.7+1);(cave.material as THREE.MeshPhysicalMaterial).emissiveIntensity=.62*k;heat.intensity=11*k;low.intensity=6*k;em.forEach((m,i)=>m.emissiveIntensity=[.42,.26,.6][i]!*(1+.10*Math.sin(t*1.3+i*2)));turn.rotation.y=(t*1.4)%TAU;door.rotation.y=-.62+.02*Math.sin(t*.5)}
}
const mixColor=(a:number,b:number,k:number)=>{const c:RGB=mixRGB(rgb(a),rgb(b),k);return new THREE.Color().setRGB(...c,THREE.SRGBColorSpace)}
export default {
 kind:'theme',id:'ceramics',title:'Ceramics',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,seaside,wheel):createWorld(ctx,firing,kiln)
} satisfies ThemeAsset
