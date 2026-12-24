import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, hash, smooth, mix, TAU } from '../../kit/noise.ts'

/** Blue hour: two neutrals (midnight, cool white) and one accent, the amber of lit windows. */
const look:Look={
 sky:{top:0x24457a,horizon:0xb9c6d6,ground:0x1a2a40,power:1},fog:{color:0x8da5bf,near:14,far:52},
 sun:{dir:[-1.7,.62,.62],color:0xffeadb,power:2.5,area:5.4},ambient:.80,
 camera:{pos:[0,2.35,12.6],target:[0,1.83,0],fov:25.3,drift:.26},
 exposure:1,bloom:.5,bloomThreshold:1.1,tilt:.1,focusY:.6,saturation:1.02,shadowTint:0x74809c,lightTint:0x86827c,
 // Sky and ground say for themselves how far they print.
 print:{keep:[90,99],air:0,patch:[.6,.5,.95,.95]}
}
/** One wavefront for everything: spheres grow around `head` with widening spacing, and their crossing with land, wall and sky is drawn.
 * Five rings of falling weight, then a rest. x = the thin line, y = the soft wake just inside it, z = the slow glow it leaves. */
const WAVE=/* glsl */`uniform float uT;float inkH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float inkN(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(inkH(i),inkH(i+vec2(1,0)),f.x),mix(inkH(i+vec2(0,1)),inkH(i+vec2(1,1)),f.x),f.y);}
float soft(vec2 v,float a){return 1.-smoothstep(a,1.,length(v)+(inkN(v*2.6+7.)-.5)*.20+(inkN(v*7.)-.5)*.07);}
float ring(float n){n=mod(n,6.);return n>4.5?0.:1.-.17*n;}
float tau(float d){const float A=.27,B=.036;return(-A+sqrt(A*A+4.*B*d))/(2.*B);}
/** On the ground the first ring of a train carries; its followers are only hinted. */
float lead(float d){float n=mod(floor(uT/1.9-tau(d)+.5),6.);return n<.5?1.:.16;}
vec3 wave(float d,float px){float u=tau(d),s=uT/1.9-u,w=fwidth(u),k=floor(s+.5),f=fract(s);
 float line=(1.-smoothstep(.5*px*w,(.5*px+1.)*w,abs(s-k)))*ring(k)*(1.-smoothstep(.10,.34,w)),g=fract(s/6.);
 return vec3(line,ring(floor(s))*exp(-f*4.)*smoothstep(0.,.05,f),smoothstep(0.,.05,g)*exp(-g*2.6))*exp(-u*.06);}
`
const ICE=new THREE.Color(0xcfe6ff),AMBER=0xffb257
type Print={/** GLSL 0..1: how much ink; W world point, q place in the printed area */cover?:string;/** strength of the travelling line on this surface, .8 unless said */wave?:number;/** wind */sway?:number}
const print=(m:THREE.Material,o:Print)=>{m.userData.print=o;return m}
/** Weld everything rigid into one draw per material and give every surface its ink and the travelling wave. */
function finish(w:World,heads:readonly V3[],cover:string,power={value:heads.map(()=>1)}){
 const clock={value:0},uHead={value:heads.map(h=>new THREE.Vector3(...h))};w.clocks.push(clock);w.scene.updateMatrixWorld(true)
 const sets=new Map<string,{home:THREE.Object3D;mat:THREE.Material;cast:boolean;list:THREE.Mesh[]}>()
 const walk=(o:THREE.Object3D,home:THREE.Object3D)=>{if(o.userData.joint)home=o;if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&o.material instanceof THREE.MeshPhysicalMaterial&&!o.material.transparent){const k=home.uuid+o.material.uuid+o.castShadow,s=sets.get(k)??{home,mat:o.material,cast:o.castShadow,list:[]};s.list.push(o);sets.set(k,s)}for(const c of o.children)walk(c,home)}
 walk(w.scene,w.scene)
 for(const {home,mat,cast,list} of sets.values()){if(list.length<2)continue;const inv=home.matrixWorld.clone().invert()
  const g=mergeGeometries(list.map(m=>{const a=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();for(const k of Object.keys(a.attributes))if(!['position','normal','uv'].includes(k))a.deleteAttribute(k);return a.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld))}))
  for(const m of list){m.removeFromParent();m.geometry.dispose()}const m=new THREE.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;home.add(m)}
 const done=new Set<THREE.Material>();w.scene.traverse(o=>{if(!(o instanceof THREE.Mesh))return;const m=o.material as THREE.Material;if(!(m instanceof THREE.MeshPhysicalMaterial)||done.has(m))return;done.add(m)
  const p=(m.userData.print??{}) as Print,ink=p.cover??cover,k=(p.wave??.8).toFixed(2),n=heads.length
  m.customProgramCacheKey=()=>ink+k+n+(p.sway??0);m.onBeforeCompile=x=>{x.uniforms.uT=clock;x.uniforms.uHead=uHead;x.uniforms.uPower=power
   x.vertexShader='uniform float uT;varying vec3 vW,vQ;\n'+x.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(p.sway?`{vec3 at=instanceMatrix[3].xyz;transformed.x+=position.y*position.y*${p.sway.toFixed(2)}*(sin(uT*1.3+at.x*1.7+at.z*1.1)+.4*sin(uT*2.9+at.x*6.));}`:'')).replace('#include <project_vertex>','#include <project_vertex>\n{vec4 a=vec4(transformed,1.);\n#ifdef USE_INSTANCING\na=instanceMatrix*a;\n#endif\nvW=(modelMatrix*a).xyz;vQ=gl_Position.xyw;}')
   x.fragmentShader=`uniform vec3 uHead[${n}];uniform float uPower[${n}];varying vec3 vW,vQ;\n${WAVE}`+x.fragmentShader.replace('#include <opaque_fragment>',`{float lit=0.;for(int i=0;i<${n};i++){float d=distance(vW,uHead[i]);vec3 v=wave(d,1.3);lit+=(v.x*lead(d)+.05*v.y)*smoothstep(.5,.9,d)*uPower[i];}outgoingLight+=${gl(0xbfe0ff)}*lit*${k};}\n#include <opaque_fragment>`).replace('#include <dithering_fragment>',`#include <dithering_fragment>\n{vec3 W=vW;vec2 q=vQ.xy/vQ.z*.5+.5;gl_FragColor.a*=clamp(${ink},0.,1.);}`)}})
}
const gl=(hex:number,k=1)=>{const c=new THREE.Color(hex).multiplyScalar(k);return`vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`}
/** Painted light (sky, water, haze, arcs): `body` sets vec4 o from uv, world point W and printed place q. `veil` tints what is behind it and adds no ink of its own. */
function shade(w:World,geo:THREE.BufferGeometry,body:string,pos:V3,o:{solid?:boolean;veil?:boolean;order?:number;parent?:THREE.Object3D;rot?:V3;test?:boolean;uniforms?:Record<string,THREE.IUniform>}={}){
 const clock={value:0};w.clocks.push(clock)
 const m=new THREE.ShaderMaterial({transparent:!o.solid,depthWrite:!!o.solid,side:THREE.DoubleSide,...(o.veil?{blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}:{}),uniforms:{uT:clock,...o.uniforms},
  vertexShader:'varying vec2 vU;varying vec3 vW,vQ;flat varying vec3 vN,vS;void main(){vU=uv;vN=normal;vS=vec3(1.);vec4 a=vec4(position,1.);\n#ifdef USE_INSTANCING\na=instanceMatrix*a;vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif\na=modelMatrix*a;vW=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;vQ=gl_Position.xyw;}',
  fragmentShader:`varying vec2 vU;varying vec3 vW,vQ;flat varying vec3 vN,vS;${Object.entries(o.uniforms??{}).map(([k,v])=>`uniform ${typeof v.value==='number'?'float':'vec3'} ${k};`).join('')}${WAVE}void main(){vec2 uv=vU,q=vQ.xy/vQ.z*.5+.5;vec3 W=vW;vec4 o=vec4(0.);${body}gl_FragColor=o;}`})
 const mesh=w.add(geo,m,pos,o.parent,o.rot);mesh.castShadow=mesh.receiveShadow=false;mesh.renderOrder=o.order??0;return mesh
}
function palette(w:World,cover?:string){const whole=(m:THREE.Material)=>cover?print(m,{cover}):m;return{
 white:whole(w.mat(0xe6ecf1,{roughness:.38,clearcoat:.35,clearcoatRoughness:.3})),panel:whole(w.mat(0xf2f6f9,{roughness:.30,clearcoat:.6,clearcoatRoughness:.2})),
 grey:whole(w.mat(0x8795a5,{roughness:.5,metalness:.35})),dark:whole(w.mat(0x222d3b,{roughness:.55})),steel:whole(w.mat(0xcdd6de,{metalness:.95,roughness:.28})),
 concrete:whole(w.mat(0x9aa6b1,{roughness:.9,grain:'plaster',grainScale:3,grainDepth:.4})),stone:w.mat(0x93a1af,{roughness:.92,grain:'stone',grainScale:2,grainDepth:.4}),roof:w.mat(0x2b394d,{roughness:.62}),wall:w.mat(0xdfe4e8,{roughness:.75})}}
type P=ReturnType<typeof palette>
/** A slender tubular mast, 4.2 units tall, that carries three sectors of panel antennas on two slim rings. Returns the height of the radio centre. */
function mast(w:World,p:P,g:THREE.Object3D,fine:boolean){
 const at=(o:THREE.Object3D,a:number,r:number,y:number)=>{o.position.set(Math.sin(a)*r,y,Math.cos(a)*r);o.rotation.y=a;return o}
 if(fine){w.cyl(.30,.32,.06,p.concrete,[0,.02,0],g,48);w.cyl(.165,.165,.03,p.steel,[0,.06,0],g,40);w.scatter(16,new THREE.CylinderGeometry(.011,.011,.035,6),p.steel,(o,i)=>{at(o,i/16*TAU,.143,.085)},g)}
 w.lathe([[.122,.05],[.104,.12],[.084,.30],[.076,.7],[.069,1.4],[.059,2.3],[.050,3.1],[.045,3.62],[.028,3.68],[.001,3.69]],p.white,[0,0,0],g)
 for(const [y,r] of [[1.22,.0745],[2.28,.0625],[2.95,.0545]] as const)w.cyl(r,r,.018,p.grey,[0,y,0],g,32)
 // Climbing rail with its rungs, and the cable run beside it
 if(fine){const rail=w.group(g);rail.rotation.y=.95;w.box(.012,2.75,.012,p.grey,[0,1.66,.090],rail,.004).rotation.x=-.0125;w.scatter(46,new THREE.BoxGeometry(.062,.006,.008),p.grey,(o,i)=>{const y=.36+i*.058;o.position.set(0,y,.106-.0125*(y-.3))},rail)
  const hatch=w.group(g);hatch.rotation.y=-.25;w.box(.060,.17,.02,p.grey,[0,.42,.078],hatch,.01)}
 // Rings, arms and three straight sector frames
 const top=3.30;for(const y of [top-.20,top+.20]){const t=w.torus(.185,.010,p.steel,[0,y,0],g);t.rotation.x=Math.PI/2;w.scatter(6,new THREE.CylinderGeometry(.008,.008,.15,8),p.steel,(o,i)=>{const a=i/6*TAU+.3;at(o,a,.115,y);o.rotation.set(Math.PI/2,a,0,'YXZ')},g)}
 const panel=new RoundedBoxGeometry(.135,.70,.058,w.mobile?2:4,.022),cap=new RoundedBoxGeometry(.121,.03,.046,2,.01),YAW=-.42
 for(let s=0;s<3;s++){const f=w.group(g);f.rotation.y=YAW+s*TAU/3
  for(const y of [top-.20,top+.20])w.box(.56,.016,.016,p.steel,[0,y,.215],f,.006)
  for(let i=-1;i<2;i++){const x=i*.172;w.cyl(.009,.009,.74,p.steel,[x,top,.232],f,10)
   const q=w.group(f,x,top+(i?0:.012),.292);q.rotation.x=.045;w.add(panel,p.panel,[0,0,0],q);w.add(cap,p.dark,[0,-.352,0],q);if(fine){w.box(.004,.60,.002,p.grey,[-.045,0,.029],q,.001);for(const c of [-.035,0,.035])w.cyl(.007,.007,.05,p.dark,[c,-.385,0],q,8)
    w.box(.082,.15,.044,p.grey,[x*.9,top-.02,.178],f,.012);w.tube([[x,top-.41,.29],[x,top-.49,.25],[x*.7,top-.44,.18],[x*.6,top-.12,.175]],.006,p.dark,f)}}
  // Square massive-array units on the upper collar
  const u=w.group(f,0,top+.60,.125);u.rotation.x=.07;w.box(.185,.285,.062,p.panel,[0,0,0],u,.022);w.box(.06,.05,.09,p.grey,[0,0,-.055],u,.01)}
 // Point-to-point drums
 for(const [a,y,r] of [[-1.05,2.52,.125],[1.25,2.30,.088]] as const){const d=w.group(g);at(d,a,.135,y);const c=w.cyl(r,r*.96,.075,p.panel,[0,0,.03],d,40);c.rotation.x=Math.PI/2;const rim=w.torus(r,.008,p.grey,[0,0,.066],d);rim.scale.z=.8;w.box(.05,.06,.10,p.grey,[0,0,-.045],d,.012)}
 w.cyl(.006,.012,.46,p.white,[0,3.90,0],g,12);for(const a of [.4,2.5,4.6])w.cyl(.005,.005,.26,p.white,[Math.sin(a)*.185,top+.34,Math.cos(a)*.185],g,8)
 const tip=w.ball(.019,w.mat(AMBER,{glow:3.2}),[0,4.14,0],g,16);tip.castShadow=false
 return top
}
/** Gabled houses: walls, roofs with chimneys, and windows that grow warmer when a wave has passed. */
function houses(w:World,p:P,list:readonly {x:number;y:number;z:number;s:number;r:number;long?:number}[],head:V3){
 const gable=(W:number,H:number,R:number)=>{const s=new THREE.Shape();s.moveTo(-W/2,-.4);s.lineTo(W/2,-.4);s.lineTo(W/2,H);s.lineTo(0,H+R);s.lineTo(-W/2,H);s.closePath();return s}
 const W=.52,H=.34,R=.27,L=.78,walls=new THREE.ExtrudeGeometry(gable(W,H,R),{depth:L,bevelEnabled:false});walls.translate(0,0,-L/2)
 const slab=(side:number)=>{const len=Math.hypot(W/2,R)+.055,g=new RoundedBoxGeometry(len,.028,L+.09,1,.01);g.translate(-len/2+.0,0,0);g.rotateZ(Math.atan2(R,W/2));if(side<0)g.rotateY(Math.PI);g.translate(0,H+R+.016,0);return g}
 const roof=mergeGeometries([slab(1),slab(-1),new THREE.BoxGeometry(.075,.22,.075).translate(.11,H+R+.02,-.2)].map(g=>g.index?g.toNonIndexed():g))
 const pose=(o:THREE.Object3D,h:typeof list[number])=>{o.position.set(h.x,h.y,h.z);o.rotation.set(0,h.r,0);o.scale.set(h.s,h.s,h.s*(h.long??1))}
 w.scatter(list.length,walls,p.wall,(o,i)=>{pose(o,list[i]!);return[0xffffff,0xe3e9ee,0xf5efe8][i%3]});w.scatter(list.length,roof,p.roof,(o,i)=>{pose(o,list[i]!);return[0xffffff,0xc9d4e2,0xaebdd2][i%3]})
 // Windows: [side, along, up, width, height]; side 0 = gable end, 1 = long wall
 const panes:[number,number,number,number,number][]=[[0,-.12,.17,.13,.17],[0,.12,.17,.13,.17],[0,0,.42,.10,.12],[1,-.24,.18,.13,.17],[1,-.03,.18,.13,.17],[1,.22,.13,.12,.26]],m=new THREE.Object3D(),o2=new THREE.Object3D()
 const glow=shade(w,new THREE.PlaneGeometry(1,1),`vec3 v=wave(distance(W,uHead),1.);vec2 e=abs(uv-.5);float bar=max(smoothstep(.040,.018,e.x),max(smoothstep(.035,.016,abs(uv.y-.60)),smoothstep(.45,.475,max(e.x,e.y))));float room=.55+.45*smoothstep(1.1,.0,length((uv-vec2(.35,.8))*vec2(1.,.8)));o=vec4(mix(${gl(AMBER)}*room*(1.15+2.0*v.z),${gl(0x3a2c24)},bar*.85),1.);`,[0,0,0],{solid:true,uniforms:{uHead:{value:new THREE.Vector3(...head)}}})
 const inst=new THREE.InstancedMesh(glow.geometry,glow.material as THREE.Material,list.length*panes.length*2);inst.frustumCulled=false;glow.removeFromParent();let k=0
 for(const h of list){pose(m,h);m.updateMatrix();for(const [side,a,u,pw,ph] of panes)for(const back of [0,1]){o2.position.set(side?(back?-1:1)*(W/2+.004):a,u,side?a*(back?-1:1):(back?-1:1)*(L/2+.004));o2.rotation.set(0,side?(back?-1:1)*Math.PI/2:back*Math.PI,0);o2.scale.set(side?pw/(h.long??1):pw,ph,1);o2.updateMatrix();inst.setMatrixAt(k++,o2.matrix.premultiply(m.matrix))}}
 w.scene.add(inst);return inst
}
/** Slender conifers with drooping, uneven tiers. */
function conifers(w:World,list:readonly {x:number;y:number;z:number;s:number}[]){
 const tiers=7,parts:THREE.BufferGeometry[]=[new THREE.CylinderGeometry(.02,.03,.2,6).translate(0,.06,0)]
 for(let i=0;i<tiers;i++){const f=i/tiers,r=.21*(1-f)**.85+.02,h=.30-.10*f,n=w.seg(18),g=new THREE.ConeGeometry(r,h,n,2,true),a=g.getAttribute('position');for(let j=0;j<a.count;j++){const x=a.getX(j),y=a.getY(j),z=a.getZ(j),t=Math.atan2(z,x),k=clamp(.5-y/h),d=1+k*(.24*Math.sin(t*5+i*2.1)+.16*Math.sin(t*9+i*4.7));a.setXYZ(j,x*d,y-k*k*.05*(1+Math.sin(t*5+i*2.1)),z*d)}g.computeVertexNormals();g.translate(0,.22+f*.98,0);parts.push(g)}
 const g=mergeGeometries(parts.map(x=>x.index?x.toNonIndexed():x));return w.scatter(list.length,g,print(w.mat(0x45656f,{roughness:.9}),{wave:.25}),(o,i)=>{const t=list[i]!;o.position.set(t.x,t.y,t.z);o.rotation.set(0,hash(i,3)*TAU,0);o.scale.set(t.s*(.85+.3*hash(i,5)),t.s,t.s*(.85+.3*hash(i,5)));return new THREE.Color().setScalar(.72+.45*hash(i,9))})
}
/** Where the picture lets go of the stock: a wide, unhurried fade toward the text, none at the trimmed right edge. */
const WHOLE='1.'
/** Someone small on the hill with a phone in the hand: a coat, a rucksack, a face lit by the screen. Stands 1 unit tall, looks along +z. */
function walker(w:World,parent:THREE.Object3D){
 const g=w.group(parent),coat=print(w.mat(0xe9eef2,{roughness:.8,grain:'fabric',grainScale:3}),{cover:WHOLE}),dark=print(w.mat(0x1f2938,{roughness:.8}),{cover:WHOLE}),skin=print(w.mat(0xc99676,{roughness:.55}),{cover:WHOLE}),sack=print(w.mat(0x51677f,{roughness:.7}),{cover:WHOLE})
 for(const s of [-1,1]){w.tube([[s*.055,.50,0],[s*.062,.30,.012*s],[s*.060,.07,-.01*s]],.043,dark,g);w.box(.066,.05,.15,dark,[s*.061,.028,.022],g,.024)}
 const torso=w.lathe([[.001,.40],[.108,.405],[.112,.50],[.098,.62],[.108,.74],[.098,.80],[.046,.845],[.001,.85]],coat,[0,0,0],g);torso.scale.z=.72
 for(const s of [-1,1])w.tube(s>0?[[.098,.785,0],[.135,.66,.02],[.105,.60,.13],[.045,.66,.185]]:[[-.098,.785,0],[-.140,.64,-.005],[-.118,.52,.05],[-.098,.47,.075]],.033,coat,g)
 w.ball(.030,skin,[.040,.665,.192],g,12);w.ball(.028,skin,[-.096,.46,.08],g,12);w.box(.155,.24,.09,sack,[0,.66,-.115],g,.035);w.box(.11,.10,.04,sack,[0,.61,-.17],g,.018)
 const head=w.group(g,0,.918,.012);head.userData.joint=true;w.ball(.060,skin,[0,0,0],head,20).scale.set(.90,1.12,.98);w.ball(.066,dark,[0,.018,-.012],head,20).scale.set(.98,1.04,.98);w.torus(.047,.020,sack,[0,-.082,-.006],head).rotation.x=Math.PI/2
 const phone=w.box(.045,.085,.008,dark,[.030,.705,.205],g,.004);phone.rotation.x=-.55;const light=w.add(new THREE.PlaneGeometry(.038,.074),w.mat(0xcfe6ff,{glow:2.6}),[.030,.7072,.2005],g,[-.55+Math.PI,0,0]);light.castShadow=false;return{g,head}
}
const SKY_FRONT='(1.-smoothstep(.26,1.06,length((q-vec2(.70,.60))*vec2(q.x<.70?1.66:.8,q.y<.60?1.0:1.72))+(inkN(q*vec2(4.,6.)+3.)-.5)*.22))',LAND_FRONT='smoothstep(.10,.42,q.x+(inkN(q*vec2(5.,9.)+1.)-.5)*.16)*smoothstep(.015,.17,q.y+(inkN(q*vec2(7.,5.))-.5)*.07-.10*abs(q.x-.62))'
/** The mast and the small figure stand whole on any stock. */
/** Hero: the mast on its hill, the village below hears it. */
function hero(w:World,pale:number){
 const p=palette(w,WHOLE),X=.16,ground=(x:number,z:number)=>{
  const r=Math.hypot((x-X-.05)/1.75,(z+.1)/1.55),hill=1.04*(1-smooth(.10,1.55,r+.05*fbm(x*.9,z*.9,2,4))),far=.9*smooth(-16,-40,z)*(1+.5*fbm(x*.08,z*.08,3,6)),lake=.42*(1-smooth(.62,1.05,Math.hypot((x+2.4)/5.2,(z+13.5)/4.2)+.12*fbm(x*.4,z*.4,3,8)))
  return -.78+hill+.10*fbm(x*.32+3,z*.32,3,2)+far-lake}
 const HEAD:V3=[X,ground(X,0)+3.30,0],G=(x:number,z:number,s=1,r=0,long=1)=>({x,y:ground(x,z)-.01,z,s,r,long})
 // Sky: deep blue above, the last light low over the hills
 shade(w,new THREE.PlaneGeometry(90,60),`float y=q.y+.03*(q.x-.6);vec3 c=mix(${gl(0xf3cfae)},${gl(0xc9cdd6)},smoothstep(.52,.62,y));c=mix(c,${gl(0x6f8fb4)},smoothstep(.58,.72,y));c=mix(c,${gl(0x365a8a)},smoothstep(.67,.86,y));c=mix(c,${gl(0x203c68)},smoothstep(.84,1.02,y));
  vec2 g=q*vec2(46.,62.),i=floor(g),f=fract(g)-.5;float r=inkH(i+3.);if(r>.86){vec2 k=(vec2(inkH(i+7.),inkH(i+11.))-.5)*.6;float d=length((f-k));c+=vec3(.9,.95,1.)*smoothstep(.10,.0,d)*(.25+.75*inkH(i+5.))*(.75+.25*sin(uT*(.6+inkH(i))+r*80.))*smoothstep(.70,.86,y);}
  o=vec4(c,${SKY_FRONT});`,[0,8,-70],{solid:true,order:-9})
 // Three ridges, each paler and further
 for(const [z,y,h,a,b,s] of [[-58,-.6,7,0x8fa3b9,0xd9d2cb,3],[-46,-1.2,5.6,0x64809f,0xaebccb,11],[-38,-1.0,4.0,0x43607f,0x8ea6bf,21]] as const)shade(w,new THREE.PlaneGeometry(60,h),`float x=uv.x*9.+${s}.,n=.55*inkN(vec2(x*.9,1.))+.28*inkN(vec2(x*2.3,5.))+.12*inkN(vec2(x*5.7,9.))+.05*inkN(vec2(x*15.,3.));float H=.42+.56*n,e=fwidth(uv.y);o=vec4(mix(${gl(b)},${gl(a)},smoothstep(.15,.9,uv.y/H)),smoothstep(H+e,H-e,uv.y));`,[0,y+h/2-1.6,z],{veil:true,order:-8+z/100})
 const field=w.paint(512,512,(u,v)=>{const x=(u-.5)*34,z=-(v-.5)*34-11,near=smooth(4.2,1.6,Math.hypot(x-X,z)),k=.5+.5*fbm(x*.55,z*.55,4,7),plot=hash(Math.floor(x*.42+.35*z*.42+2*fbm(x*.12,z*.12,2,3)),Math.floor(z*.30-.12*x),5)
  const c=mix(mix(.29,.40,plot)*(1-near)+near*.36,.44,k*.45);return[c*.96,c*1.16,c*1.27]})
 const land=w.terrain(34,34,150,(x,z)=>ground(x,z-11),w.mat(0xffffff,{map:field,roughness:.95,grain:'foliage',grainScale:26,grainDepth:.5}),[0,0,-11]);land.receiveShadow=true
 shade(w,new THREE.PlaneGeometry(26,16),`vec3 V=normalize(cameraPosition-W);float r=inkN(W.xz*vec2(1.4,5.)+vec2(uT*.12,uT*.05))-.5;vec3 v=wave(distance(W,uHead),1.2);float far=smoothstep(-9.,-19.,W.z);vec3 c=mix(${gl(0x4c6f98)},${gl(0x9fb4c9)},clamp(smoothstep(-8.5,-14.5,W.z)+r*.30,0.,1.));c=mix(c,${gl(0xe8cdb4)},smoothstep(.45,.75,r+.5)*.5*far);c=mix(c,${gl(0x4a6787)},smoothstep(-16.6,-17.6,W.z+r*.9));o=vec4(c+${gl(0xd8ecff)}*(v.x*.7+v.y*.05),${LAND_FRONT});`,[-2,-.985,-13],{solid:true,order:-7,rot:[-Math.PI/2,0,0],uniforms:{uHead:{value:new THREE.Vector3(...HEAD)}}})
 // Lights of the far shore and the mist that lies along it
 const shore=shade(w,new THREE.PlaneGeometry(1,1),`float d=length(uv-.5)*2.;o=vec4(${gl(0xffc784,1.5)},1.);if(d>1.)discard;o.a=smoothstep(.12,.40,q.x);`,[0,0,0],{solid:true}),dots=w.scatter(70,shore.geometry,shore.material as THREE.Material,(o,i)=>{const c=[-3.6,-.6,3.2,5.6][i%4]!,x=c+(hash(i,1)+hash(i,2)-1)*1.5,z=-19.5-3.2*hash(i,4);o.position.set(x,ground(x,z)+.06+.10*hash(i,6),z);o.scale.setScalar(.042+.05*hash(i,7)**2)});shore.removeFromParent();dots.castShadow=dots.receiveShadow=false
 for(const [z,y,h,a] of [[-27.4,-.7,2.6,.95],[-18.2,-.95,.75,.55]] as const)shade(w,new THREE.PlaneGeometry(44,h),`float n=inkN(vec2(uv.x*7.+uT*.012,uv.y*1.5))*.6+inkN(vec2(uv.x*17.-uT*.02,uv.y*3.+4.))*.4;float a=smoothstep(0.,.30,uv.y)*smoothstep(1.,.38,uv.y+.45*(n-.5));o=vec4(${gl(0xb9c7d6)},a*${a.toFixed(2)});`,[0,y+h/2,z],{veil:true,order:-1})
 const m=w.group(w.scene,X,ground(X,0),0);mast(w,p,m,true)
 // Equipment shelter with louvres and a door light
 const hut=w.group(w.scene,X+.60,ground(X+.60,-.28)-.02,-.28);hut.rotation.y=-.35;w.box(.52,.32,.34,p.wall,[0,.17,0],hut,.02);w.box(.58,.035,.40,p.roof,[0,.345,0],hut,.012);w.box(.13,.24,.012,p.roof,[-.13,.135,.172],hut,.006);w.scatter(7,new THREE.BoxGeometry(.17,.009,.02),p.grey,(o,i)=>{o.position.set(.11,.13+i*.021,.172);o.rotation.x=.5},hut)
 const door=w.box(.05,.016,.02,w.mat(AMBER,{glow:3}),[-.13,.285,.18],hut,.005);door.castShadow=false
 // Stepping stones and low path lights climb from the valley to the mast
 const path=new THREE.CatmullRomCurve3([[-.62,1.62],[-.34,1.18],[-.36,.78],[-.10,.46],[.06,.34]].map(([x,z])=>new THREE.Vector3(x,0,z))),spot=(t:number,side=0)=>{const a=path.getPoint(t),d=path.getTangent(t);return new THREE.Vector3(a.x-d.z*side,0,a.z+d.x*side)}
 w.scatter(17,new RoundedBoxGeometry(.135,.02,.062,2,.008),p.stone,(o,i)=>{const t=i/16,a=spot(t),d=path.getTangent(t);o.position.set(a.x,ground(a.x,a.z)+.008,a.z);o.rotation.y=Math.atan2(d.x,d.z)+.1*(hash(i,2)-.5)})
 const posts=[.06,.34,.62,.90].map((t,i)=>spot(t,i%2?.13:-.13));w.scatter(posts.length,new THREE.CylinderGeometry(.008,.008,.10,8),p.dark,(o,i)=>{const a=posts[i]!;o.position.set(a.x,ground(a.x,a.z)+.05,a.z)});const caps=w.scatter(posts.length,new THREE.CylinderGeometry(.012,.012,.018,10),w.mat(AMBER,{glow:3.4}),(o,i)=>{const a=posts[i]!;o.position.set(a.x,ground(a.x,a.z)+.107,a.z)});caps.castShadow=false
 houses(w,p,[G(-1.05,-2.1,.80,.62),G(-.42,-4.4,.86,-.42,1.15),G(1.30,-3.3,.80,-.7),G(-1.55,-5.3,.86,.25),G(.42,-6.6,.9,.5),G(1.75,-6.0,.86,.15,1.2),G(2.5,-9.2,.95,-.5),G(1.1,-9.4,.95,.7)],HEAD)
 conifers(w,[[1.02,-1.15,.62],[1.24,-.85,.46],[.86,-1.75,.74],[-1.50,-1.6,.66],[-.62,-3.0,.52],[.62,-4.0,.62],[.30,-4.7,.5],[-1.05,-4.5,.7],[2.0,-4.4,.72],[-2.1,-4.2,.8],[1.0,-6.6,.7],[-.4,-7.2,.75],[2.4,-7.2,.85],[1.75,-8.2,.8],[.2,-8.9,.8],[3.1,-8.4,.95],[1.46,-1.35,.58]].map(([x,z,s])=>({x,y:ground(x,z)-.03,z,s})))
 // Grass on the crown
 {const blade=new THREE.PlaneGeometry(.011,.10,1,3),a=blade.getAttribute('position'),n=blade.getAttribute('normal');for(let i=0;i<a.count;i++){const y=a.getY(i)+.05;a.setXYZ(i,a.getX(i)*(1-Math.max(0,y/.1)**1.6*.92),y,y*y*2.2);n.setXYZ(i,0,.94,.34)}
  const mat=print(w.mat(0x7f9aa3,{roughness:.95,side:THREE.DoubleSide}),{sway:1.7,wave:.7});const g=w.scatter(w.mobile?2000:4600,blade,mat,o=>{const r=Math.sqrt(w.rand()),t=w.rand()*TAU,x=X+Math.cos(t)*r*1.6,z=.45+Math.sin(t)*r*1.35;o.position.set(x,ground(x,z)-.004,z);o.rotation.y=w.rand()*TAU;const bare=Math.hypot(x-X,z)<.34||path.getPoints(24).some(q=>Math.hypot(q.x-x,q.z-z)<.07);o.scale.setScalar(bare?.001:.34+w.rand()*.55);return new THREE.Color().setScalar(.62+.55*w.rand())});g.castShadow=false}
 // The wavefront in the air, seen edge-on: arcs left and right of the panels
 shade(w,new THREE.PlaneGeometry(7,7),`float sky=${SKY_FRONT};vec2 v=W.xy-uHead.xy;float r=length(v),a=atan(v.y+.10*r,abs(v.x));vec3 f=wave(r,1.5);float open=1.-smoothstep(.36,.80,abs(a)),in_=smoothstep(.34,.50,r);o=vec4(mix(${gl(0xe4f1ff,1.35)},${gl(0x5b88bd)},uPale*(1.-smoothstep(.35,.62,sky))),(f.x+f.y*.14)*open*in_*(1.-smoothstep(1.3,2.7,r))*smoothstep(.12,.40,q.x));`,[HEAD[0],HEAD[1],-.02],{order:4,uniforms:{uHead:{value:new THREE.Vector3(...HEAD)},uPale:{value:pale}}})
 const man=walker(w,w.scene),mx=.60,mz=.98;man.g.position.set(mx,ground(mx,mz)-.004,mz);man.g.scale.setScalar(.36);man.g.rotation.y=-.75
 // Light climbs the feeder to the panels before every train of waves
 const lift=w.scatter(9,new RoundedBoxGeometry(.010,.05,.010,1,.004),w.mat(0xdcedff,{glow:2.4}),()=>{},m);lift.castShadow=false;const o=new THREE.Object3D()
 finish(w,[HEAD],LAND_FRONT)
 return(t:number)=>{
  man.head.rotation.set(-.10-.20*smooth(.1,.9,Math.sin(t*.27)),.10*Math.sin(t*.41),0);man.g.rotation.z=.008*Math.sin(t*.9)
  for(let i=0;i<9;i++){const k=((t/11.4-i*.018)%1+1)%1,y=mix(.35,3.02,smooth(0,.55,k)),r=.088-.0125*(y-.3);o.position.set(Math.sin(.35)*r,y,Math.cos(.35)*r);o.rotation.y=.35;o.scale.setScalar((k<.55?smooth(0,.05,k)*smooth(.55,.48,k):0)*(1-i*.09)+.0001);o.updateMatrix();lift.setMatrixAt(i,o.matrix)}lift.instanceMatrix.needsUpdate=true}
}
const ENDS='smoothstep(.0,.17,q.x+(inkN(q*vec2(9.,5.))-.5)*.08)*smoothstep(1.,.85,q.x+(inkN(q*vec2(9.,5.)+4.)-.5)*.08)*',SKY_BACK=ENDS+'(1.-smoothstep(.66,.92,q.y+.16*abs(q.x-.56)+(inkN(q*vec2(11.,6.)+8.)-.5)*.09))',LAND_BACK=ENDS+'smoothstep(.03,.21,q.y+(inkN(q*vec2(8.,5.))-.5)*.05-.20*abs(q.x-.5)*abs(q.x-.5))'
/** Streamlined rail car along +x: rounded sections that thin into a nose at one end. */
function car(w:World,nose:boolean,L=.80,H=.225,W=.20){
 const n=w.seg(nose?30:8),m=w.seg(26),P:number[]=[],U:number[]=[],I:number[]=[]
 for(let i=0;i<=n;i++){const u=i/n,x=(u-.5)*L,t=nose?clamp((u-.42)/.58):0,top=H*(1-.86*t**2.6),low=.012*t,wide=W*(1-.72*t**2.4),sq=mix(.36,.9,t)
  for(let j=0;j<=m;j++){const a=j/m*TAU,c=Math.cos(a),d=Math.sin(a),e=(v:number)=>Math.sign(v)*Math.abs(v)**sq;P.push(x,low+(top-low)*(.5+.5*e(d)),e(c)*wide/2);U.push(u,j/m);if(i<n&&j<m){const k=i*(m+1)+j;I.push(k,k+m+1,k+1,k+1,k+m+1,k+m+2)}}}
 for(const [ring,flip] of [[0,true],[n,false]] as const){const k=P.length/3,s=ring*(m+1);P.push((ring/n-.5)*L,H*.42,0);U.push(ring/n,.5);for(let j=0;j<m;j++)flip?I.push(k,s+j,s+j+1):I.push(k,s+j+1,s+j)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g
}
/** Wide: city, hills and coast at blue hour; the train keeps its call from mast to mast. */
function coast(w:World,pale:number){
 const p=palette(w),A=new THREE.Vector2(-2.84,-3),B=new THREE.Vector2(1.60,-7),C=new THREE.Vector2(5.75,-4.6),bump=(x:number,z:number,c:THREE.Vector2,rx:number,rz:number)=>1-smooth(.12,1,Math.hypot((x-c.x)/rx,(z-c.y)/rz))
 const ground=(x:number,z:number)=>{const shore=x-(1.25+.8*Math.sin(z*.45+.6)-z*.30+.35*fbm(x*.5,z*.5,3,2)),land=smooth(.8,-.8,shore),head=bump(x,z,C,2.3,1.5);return -.34+.50*land+.09*fbm(x*.5,z*.5,3,5)*land+.42*bump(x,z,A,2.5,2.1)+.56*bump(x,z,B,3,2.6)*land+.80*head*(1+.12*fbm(x*1.4,z*1.4,3,9))+.5*smooth(-9,-15,z)*land}
 const deck=(x:number)=>new THREE.Vector3(x,.44,.95-.036*x*x),aim=(x:number)=>Math.atan2(.072*x,1)
 const spots=[A,B,C].map(c=>({x:c.x,z:c.y,y:ground(c.x,c.y)})),S=.41,HEADS=spots.map(c=>[c.x,c.y+3.3*S,c.z] as V3),power={value:[.3,.3,.3]}
 // Evening sky, warm where the sun went down over the sea
 shade(w,new THREE.PlaneGeometry(90,40),`float y=q.y,g=exp(-pow((q.x-.78)*2.6,2.));vec3 c=mix(mix(${gl(0xc3cbd6)},${gl(0xf6c79c)},g),${gl(0xb9c4d2)},smoothstep(.52,.62,y));c=mix(c,${gl(0x6d8db3)},smoothstep(.55,.72,y));c=mix(c,${gl(0x3c608f)},smoothstep(.68,.90,y));
  vec2 k=q*vec2(110.,34.),i=floor(k),f=fract(k)-.5;float r=inkH(i+3.);if(r>.90)c+=vec3(.9,.95,1.)*smoothstep(.12,.0,length(f-(vec2(inkH(i+7.),inkH(i+11.))-.5)*.6))*(.75+.25*sin(uT*(.6+inkH(i))+r*80.))*smoothstep(.66,.80,y);o=vec4(c,${SKY_BACK});`,[0,6,-60],{solid:true,order:-9})
 for(const [z,h,x,wide,a,b,s] of [[-40,3.6,-7,60,0x8fa3b9,0xccd2d8,5],[-28,2.5,-9,34,0x5f7c9c,0x9db1c6,17]] as const)shade(w,new THREE.PlaneGeometry(wide,h),`float x=uv.x*11.+${s}.,n=.55*inkN(vec2(x*.9,1.))+.28*inkN(vec2(x*2.3,5.))+.12*inkN(vec2(x*5.7,9.))+.05*inkN(vec2(x*15.,3.));float H=(.30+.66*n)*smoothstep(1.,.70,uv.x),e=fwidth(uv.y);o=vec4(mix(${gl(b)},${gl(a)},smoothstep(.15,.9,uv.y/max(H,.05))),smoothstep(H+e,H-e,uv.y));`,[x,.2+h/2,z],{veil:true,order:-8+z/100})
 // Sea with a path of light
 shade(w,new THREE.PlaneGeometry(90,62),`float d=-W.z,r=inkN(vec2(W.x*1.7+uT*.10,W.z*8.-uT*.16))*.5+inkN(vec2(W.x*4.6+7.-uT*.12,W.z*21.))*.5,far=smoothstep(3.,26.,d);float g=exp(-pow((q.x-.78)*mix(5.5,2.8,far),2.));vec3 c=mix(${gl(0x5b7898)},${gl(0x9db3c9)},clamp(far+.40*(r-.5),0.,1.));c=mix(c,${gl(0xf0d3b8)},g*smoothstep(.36,.78,r+.34*far)*.72);c+=${gl(0xffb257,.9)}*smoothstep(.62,.80,r)*.35*smoothstep(-3.2,-4.6,W.x)*smoothstep(1.,4.,d);o=vec4(c,${LAND_BACK});`,[0,0,-28],{solid:true,order:-7,rot:[-Math.PI/2,0,0]})
 const field=w.paint(512,384,(u,v)=>{const x=(u-.5)*26,z=2.6-(1-v)*19,k=.5+.5*fbm(x*.8,z*.8,4,7),plot=hash(Math.floor(x*.7+.3*z+2*fbm(x*.2,z*.2,2,3)),Math.floor(z*.55-.2*x),5),sand=smooth(.10,.02,ground(x,z)),c=mix(.31,.43,plot)*(.86+.28*k);return[mix(c*.94,.66,sand*.6),mix(c*1.12,.68,sand*.6),mix(c*1.22,.70,sand*.6)]})
 {const g=new THREE.PlaneGeometry(26,19,w.seg(190),w.seg(110));g.rotateX(-Math.PI/2);g.translate(0,0,-6.9);const a=g.getAttribute('position');for(let i=0;i<a.count;i++)a.setY(i,ground(a.getX(i),a.getZ(i)));g.computeVertexNormals();w.add(g,w.mat(0xffffff,{map:field,roughness:.95}))}
 for(const c of spots){const g=w.group(w.scene,c.x,c.y-.01,c.z);g.scale.setScalar(S);mast(w,p,g,false);const hut=w.group(w.scene,c.x+.30,c.y-.03,c.z+.05);hut.rotation.y=-.3;w.box(.24,.15,.16,p.wall,[0,.075,0],hut,.01);w.box(.27,.018,.19,p.roof,[0,.158,0],hut,.006)}
 shade(w,new THREE.PlaneGeometry(60,2.2),`float n=inkN(vec2(uv.x*9.+uT*.012,uv.y*1.5))*.6+inkN(vec2(uv.x*23.-uT*.02,uv.y*3.+4.))*.4;o=vec4(${gl(0xc3cdd8)},.75*smoothstep(0.,.35,uv.y)*smoothstep(1.,.35,uv.y+.45*(n-.5))*smoothstep(1.,.6,uv.x));`,[-4,.95,-17],{veil:true,order:-1})
 // City: lit offices in a tight, quiet silhouette
 const lights=shade(w,new THREE.BoxGeometry(1,1,1),`float side=dot(vN,normalize(vec3(.8,.35,.5))),kind=inkH(floor(vS.xy*310.));vec2 size=vec2(abs(vN.x)>.5?vS.z:vS.x,vS.y),n=max(vec2(1.),floor(size*vec2(kind>.66?22.:16.,kind>.33?20.:24.))),g=uv*n,i=floor(g),f=fract(g),gap=kind>.66?vec2(.30,.06):kind>.33?vec2(.20,.24):vec2(.05,.32);vec3 c=mix(${gl(0x2b4462)},${gl(0x8298b2)},clamp(side*.75+.25,0.,1.));vec2 w=fwidth(g);float pane=smoothstep(gap.x-w.x*.5,gap.x+w.x*.5,min(f.x,1.-f.x))*smoothstep(gap.y-w.y*.5,gap.y+w.y*.5,min(f.y,1.-f.y))*step(abs(vN.y),.5)*step(vS.x,vS.y*9.)*step(.05,vS.x),h=inkH(i+17.*floor(vS.xy*97.)+floor(vN.xz*3.));c*=1.-.24*pane;c+=${gl(0xffbd70,1.25)}*pane*step(.70,h)*(.55+.45*inkH(i+9.))*(.9+.1*sin(uT*.5+h*70.));c=mix(c,${gl(0xa4b4c6)},.04+.30*smoothstep(-6.,-10.5,W.z));o=vec4(c,${LAND_BACK});`,[0,0,0],{solid:true})
 const blocks:number[][]=[];for(let i=0;i<40;i++){const u=(i*.618034)%1,x=-8.9+4.5*u,z=-6.1-4.2*hash(i,2),mid=Math.exp(-(((u-.56)/.26)**2)),h=(.34+1.05*mid*(.45+.55*hash(i,4)))*(.8+.35*hash(i,6)),wd=.20+.16*hash(i,8);blocks.push([x,ground(x,z)+h/2-.05,z,wd,h,wd*(.8+.5*hash(i,3))]);if(h>.75){const s=.62+.15*hash(i,9);blocks.push([x,ground(x,z)+h+.05,z,wd*s,.24,wd*s])}}
 blocks.push([-6.35,ground(-6.35,-6.8)+.85,-6.8,.26,1.7,.26],[-6.35,ground(-6.35,-6.8)+1.76,-6.8,.17,.2,.17],[-6.35,ground(-6.35,-6.8)+2.02,-6.8,.018,.42,.018])
 w.scatter(blocks.length,lights.geometry,lights.material as THREE.Material,(o,i)=>{const [x,y,z,a,b,c]=blocks[i]!;o.position.set(x!,y!,z!);o.scale.set(a!,b!,c!)}).receiveShadow=false;lights.removeFromParent()
 const at=(x:number,z:number,s:number,r=0,long=1)=>({x,y:ground(x,z)-.01,z,s,r,long});houses(w,p,[at(-1.35,-1.5,.36,.5),at(-.70,-2.1,.38,-.4,1.2),at(-.05,-1.4,.34,.2),at(.45,-2.9,.40,-.6),at(-4.35,-1.9,.38,.4),at(-.2,-4.2,.42,.3),at(1.1,-4.6,.42,-.5),at(5.05,-3.75,.36,.4)],HEADS[0]!)
 conifers(w,([[-1.75,-1.3,.44],[-1.65,-1.7,.34],[-1.02,-1.9,.40],[-.40,-1.75,.36],[.22,-1.75,.42],[.10,-2.7,.36],[-2.2,-1.5,.36],[-3.7,-1.6,.46],[-3.5,-1.95,.38],[-4.8,-1.6,.42],[-4.0,-2.6,.44],[-1.4,-3.6,.48],[-.9,-4.4,.5],[.5,-4.2,.46],[1.3,-3.9,.42],[.9,-5.5,.5],[2.2,-5.7,.5],[2.5,-6.4,.55],[.2,-6.2,.5],[5.3,-3.9,.38],[6.3,-3.9,.42],[6.6,-4.4,.44],[4.9,-4.4,.34],[-4.95,-.6,.40],[-3.05,-.5,.34]] as const).map(([x,z,s])=>({x,y:ground(x,z)-.03,z,s})))
 // Viaduct: slender piers under one long curve
 const N=52,span=(i:number)=>-6.5+13*(i+.5)/N;w.scatter(N,new RoundedBoxGeometry(.262,.05,.34,2,.012),p.white,(o,i)=>{o.position.copy(deck(span(i)));o.position.y-=.03;o.rotation.y=aim(span(i))});w.scatter(N,new THREE.BoxGeometry(.262,.028,.012),p.grey,(o,i)=>{const x=span(i);o.position.copy(deck(x));o.rotation.y=aim(x);o.translateZ(.158)})
 const pier=new THREE.LatheGeometry([[.052,0],[.030,.18],[.026,.5],[.030,.72],[.075,.79],[.12,.80]].map(([r,y])=>new THREE.Vector2(r,y)),w.seg(20));w.scatter(12,pier,p.white,(o,i)=>{const x=-5.94+i*1.08;o.position.copy(deck(x));o.position.y-=.85;o.scale.set(1,1,.9);o.rotation.y=aim(x)})
 // Train: four cars that follow the curve, windows with people in them
 const shell=print(w.mat(0xf3f6f8,{roughness:.24,clearcoat:.9,clearcoatRoughness:.12}),{wave:.5}),skirt=w.mat(0x2a3a50,{roughness:.5}),cars:THREE.Group[]=[],end=car(w,true),mid=car(w,false),glass=(nose:boolean)=>shade(w,new THREE.PlaneGeometry(nose?.50:.74,.070),`float u=uv.x*${nose?'8.':'12.'},i=floor(u),f=fract(u);float pane=smoothstep(.06,.10,f)*smoothstep(.94,.90,f)*smoothstep(.03,.12,uv.y)*smoothstep(.97,.88,uv.y);vec3 c=${gl(0xffc27a,1.35)}*(.70+.30*uv.y);float h=inkH(vec2(i,${nose?'3.':'8.'}));if(h>.45){vec2 k=(vec2(f,uv.y)-vec2(.35+.3*h,.36))*vec2(.075,.070);c=mix(c,${gl(0x2c2a33)},.85*smoothstep(.0145,.0115,length(k*vec2(1.,.9)))+.85*smoothstep(.022,.019,length((k+vec2(0.,.027))*vec2(1.,.9))));}o=vec4(mix(${gl(0x1c2a3c)},c,pane),${LAND_BACK});`,[0,0,0],{solid:true})
 const panes=[glass(true),glass(false)];for(let i=0;i<4;i++){const tip=i===0||i===3,g=w.group();g.userData.joint=true;const b=w.add(tip?end:mid,shell,[0,.025,0],g);if(i===3)b.rotation.y=Math.PI;w.box(.70,.035,.15,skirt,[tip?(i?.05:-.05):0,.018,0],g,.012);for(const z of [-1,1]){const q=panes[tip?0:1]!.clone();q.position.set(tip?(i?.13:-.13):0,.152,z*.1015);if(z<0)q.rotation.y=Math.PI;g.add(q)}cars.push(g)}for(const q of panes)q.removeFromParent()
 const lamp=w.add(new THREE.SphereGeometry(.012,10,8),w.mat(0xfff1dc,{glow:5}),[.385,.055,.03],cars[0]!);lamp.castShadow=false;const lamp2=lamp.clone();lamp2.position.z=-.03;cars[0]!.add(lamp2);w.box(.05,.02,.03,skirt,[0,.258,0],cars[1]!,.008)
 // A low satellite and a ferry that it reaches beyond the last mast
 const sat=w.group(w.scene,2.75,1.93,-1.2);sat.userData.joint=true;sat.scale.setScalar(.95);const foil=w.mat(0xeab465,{metalness:.55,roughness:.38,grain:'stone',grainScale:2,grainDepth:.35}),cell=w.mat(0xffffff,{map:w.paint(128,64,(u,v)=>{const a=(u*8)%1,b=(v*4)%1,l=a<.05||b<.06;return l?[.75,.82,.90]:[.17,.28,.48]}),roughness:.25,metalness:.3,clearcoat:.8})
 w.box(.115,.135,.115,foil,[0,0,0],sat,.012);w.box(.12,.02,.12,p.white,[0,.07,0],sat,.006);for(const s of [-1,1]){w.cyl(.005,.005,.07,p.steel,[s*.09,0,0],sat,8).rotation.z=Math.PI/2;for(let i=0;i<2;i++){w.box(.150,.115,.008,cell,[s*(.205+i*.158),0,0],sat,.003)}}
 const dish=w.lathe([[.001,0],[.035,.008],[.062,.030],[.060,.034],[.034,.013],[.001,.006]],p.panel,[0,-.10,.02],sat,false);dish.rotation.set(Math.PI+.35,0,0);w.cyl(.003,.003,.05,p.steel,[0,-.115,.03],sat,6)
 const ferry=w.group(w.scene,4.5,0,-8.4);ferry.scale.setScalar(1.7);ferry.userData.joint=true;{const s=new THREE.Shape();s.moveTo(-.30,-.03);s.lineTo(.24,-.03);s.quadraticCurveTo(.32,.02,.36,.075);s.lineTo(-.33,.065);s.closePath();w.extrude(s,.11,p.white,[0,0,-.055],ferry,.008);w.box(.62,.012,.13,p.roof,[0,.02,0],ferry,.004);w.box(.40,.055,.10,p.white,[-.04,.105,0],ferry,.01);w.box(.24,.045,.085,p.white,[-.02,.155,0],ferry,.01);w.cyl(.018,.022,.06,p.roof,[-.10,.20,0],ferry,14);const amber=w.mat(AMBER,{glow:1.5});w.scatter(11,new THREE.BoxGeometry(.018,.018,.004),amber,(o,i)=>{o.position.set(-.215+i*.035,.110,.052)},ferry).castShadow=false}
 // The air: arcs at every mast, strongest where the train is
 const arcs=HEADS.map((h,i)=>{const uW={value:1};shade(w,new THREE.PlaneGeometry(4.4,4.4),`float sky=${SKY_BACK};vec2 v=W.xy-uHead.xy;float r=length(v),a=atan(v.y+.1*r,abs(v.x));vec3 f=wave(r*1.35,1.6);o=vec4(mix(${gl(0xe4f1ff,1.35)},${gl(0x5b88bd)},uPale*(1.-smoothstep(.40,.66,sky))),(f.x+f.y*.10)*uW*(1.-smoothstep(.40,.86,abs(a)))*smoothstep(.20,.34,r)*(1.-smoothstep(.7,1.85,r))*smoothstep(.03,.14,q.x)*smoothstep(.97,.88,q.x));`,[h[0],h[1],h[2]-.05],{order:3+i/9,uniforms:{uHead:{value:new THREE.Vector3(...h)},uW,uPale:{value:pale}}});return uW})
 const down=shade(w,new THREE.PlaneGeometry(2.4,2.4),`float sky=${SKY_BACK};vec2 v=(uv-.5)*2.4;float r=length(v),a=atan(v.x,-v.y);vec3 f=wave(r*1.9,1.5);o=vec4(mix(${gl(0xe4f1ff,1.35)},${gl(0x5b88bd)},uPale*(1.-smoothstep(.40,.66,sky))),f.x*1.3*(1.-smoothstep(.26,.52,abs(a+.06)))*smoothstep(.16,.24,r)*(1.-smoothstep(.45,1.1,r)));`,[0,0,0],{order:4,uniforms:{uPale:{value:pale}}})
 // The call itself: beads from the serving mast to the roof of the train; two masts hold it while it changes hands
 const M=22,beads=w.scatter(M*3,new THREE.SphereGeometry(.0125,10,8),w.mat(0xdcecff,{glow:1.9}),()=>{});beads.castShadow=false;const o=new THREE.Object3D(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),TOUR=34
 finish(w,HEADS,LAND_BACK,power)
 return(t:number)=>{
  const x=mix(-8.2,8.2,((t+12.6)/TOUR%1+1)%1);cars.forEach((g,i)=>{const cx=clamp(x-(i-1.5)*.815,-12,12);g.position.copy(deck(cx));g.rotation.y=aim(cx)})
  b.copy(deck(x+.4));b.y+=.30
  // Coverage by place: each mast takes over where the last one lets go
  const share=[smooth(-6.4,-5.4,x)*smooth(-.35,-1.25,x),smooth(-1.25,-.35,x)*smooth(3.35,2.45,x),smooth(2.45,3.35,x)*smooth(6.4,5.6,x)]
  for(let i=0;i<3;i++){power.value[i]=.22+.9*share[i]!;arcs[i]!.value=.30+.85*share[i]!;a.set(...HEADS[i]!);c.addVectors(a,b).multiplyScalar(.5);c.y+=.34
   for(let j=0;j<M;j++){const k=((j+t*1.1)%M+M)%M/M,u=1-k;o.position.set(u*u*a.x+2*u*k*c.x+k*k*b.x,u*u*a.y+2*u*k*c.y+k*k*b.y,u*u*a.z+2*u*k*c.z+k*k*b.z);o.scale.setScalar(share[i]!*smooth(.10,.2,k)*smooth(1,.97,k)*(.75+.45*k)+.0001);o.updateMatrix();beads.setMatrixAt(i*M+j,o.matrix)}}
  beads.instanceMatrix.needsUpdate=true
  sat.position.set(2.70+.22*Math.sin(t*.09),1.93+.025*Math.sin(t*.13+1),-1.2);sat.rotation.set(.30+.05*Math.sin(t*.17),-.45+.12*Math.sin(t*.11),-.22);down.position.copy(sat.position);down.position.y-=.08
  ferry.position.set(4.55+.5*Math.sin(t*.05),.006*Math.sin(t*.8),-8.4);ferry.rotation.set(.012*Math.sin(t*.7),.12,.010*Math.sin(t*.9+1))}
}
/** 0 on dark stock, 1 on pale: white lines turn to blue ink where the sky has let go. */
const paleness=(backdrop='#f4e5d0')=>smooth(.18,.5,new THREE.Color(backdrop).getHSL({h:0,s:0,l:0}).l)
export default {
 kind:'theme',id:'wireless-network',title:'Wireless network',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,w=>hero(w,paleness(ctx.backdrop))):createWorld(ctx,{...look,camera:{pos:[0,1.18,8.5],target:[0,1.02,0],fov:15.5,drift:.22},sun:{dir:[1.35,.75,1.15],color:0xffe6cf,power:2.7,area:7.2},fog:{color:0x9db1c6,near:9,far:40},focusY:.45,print:{keep:[90,99],air:0,patch:[.5,.42,.8,.95]}},w=>coast(w,paleness(ctx.backdrop)))
} satisfies ThemeAsset
