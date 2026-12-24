import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, mix, smooth, TAU } from '../../kit/noise.ts'

/** Morning in the lobby: cool daylight from the tall window on the right. */
const morning:Look={
 sky:{top:0x9fb0c2,horizon:0x7c8a9a,ground:0x2c343e,power:.9},
 sun:{dir:[1.55,1.7,-.55],color:0xfff1dc,power:3.2,area:4.6},ambient:.75,
 camera:{pos:[.80,1.02,10.9],target:[.02,1.60,0],fov:36.6,drift:.40},
 exposure:1.0,bloom:.42,bloomThreshold:1.25,tilt:.10,focusY:.5,shadowTint:0x74808f,lightTint:0x85837e,saturation:1.02,contrast:1.08,
 print:{keep:[90,99],air:0,patch:[.62,.5,.80,.94]}
}
/** Late afternoon: the whole hall, with the wave running its full length. */
const afternoon:Look={
 sky:{top:0xa8b4c2,horizon:0x8b97a5,ground:0x2e353f,power:.9},
 sun:{dir:[1.2,1.6,.45],color:0xffeedb,power:2.3,area:7},ambient:.8,
 camera:{pos:[-.7,1.62,16.4],target:[0,.98,0],fov:12.0,drift:.42},
 exposure:1.02,bloom:.38,bloomThreshold:1.25,tilt:.08,focusY:.45,shadowTint:0x74808f,lightTint:0x86837c,saturation:1.02,contrast:1.06,
 print:{keep:[90,99],air:0,patch:[.5,.42,.68,.92]}
}
const ACCENT=0xd8452a
const LIB=/* glsl */`
float hh(vec2 v){vec3 k=fract(vec3(v.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
float nn(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float hair(float d,float t){float e=max(fwidth(d),1e-5);return smoothstep(t+e,max(t-e*.3,0.),abs(d))*min(1.,2.4*t/e+.12);}
float joint(float v,float s,float t){return hair((fract(v/s+.5)-.5)*s,t);}
float inside(float d){float e=max(fwidth(d),1e-5);return smoothstep(e,-e,d);}
`
type Tune={color?:string;glow?:string;last?:string}
/** A material tuned in place: `p` world point, `q` place in the printed area; `last` may rewrite the finished pixel `o`. */
function tune<M extends THREE.Material>(from:M,o:Tune):M{
 const to=from.clone() as M,before=from.onBeforeCompile,key=from.customProgramCacheKey(),id='ks'+(o.color??'')+(o.glow??'')+(o.last??'')
 to.onBeforeCompile=(x,r)=>{before.call(from,x,r)
  x.vertexShader='varying vec3 kP,kQ;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 a=vec4(transformed,1.);\n#ifdef USE_INSTANCING\na=instanceMatrix*a;\n#endif\nkP=(modelMatrix*a).xyz;kQ=gl_Position.xyw;}')
  const at='vec3 p=kP;vec2 q=kQ.xy/kQ.z*.5+.5;';let f=x.fragmentShader
  if(o.color)f=f.replace('#include <color_fragment>',`#include <color_fragment>\n{${at}vec3 c=diffuseColor.rgb;${o.color}diffuseColor.rgb=c;}`)
  if(o.glow)f=f.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n{${at}vec3 c=vec3(0.);${o.glow}totalEmissiveRadiance+=c;}`)
  if(o.last)f=f.replace('#include <dithering_fragment>',`#include <dithering_fragment>\n{${at}vec4 o=gl_FragColor;${o.last}gl_FragColor=o;}`)
  x.fragmentShader='varying vec3 kP,kQ;\n'+LIB+f}
 to.customProgramCacheKey=()=>id+key;return to
}
/** What polished steel sees in this hall: tall windows to one side, a ring of light above, a dark floor below. */
function hall(w:World){
 const W=w.mobile?512:1024,H=W/2,d=new Uint16Array(W*H*4),half=THREE.DataUtils.toHalfFloat,one=half(1)
 for(let j=0,k=0;j<H;j++){const lat=((j+.5)/H-.5)*Math.PI,y=Math.sin(lat);for(let i=0;i<W;i++,k+=4){
  const a=((i+.5)/W-.5)*TAU
  // Azimuth 0 looks along +x; the windows stand between −75° and +20°.
  const up=smooth(-.02,.06,y),wall=mix(.34,.12,smooth(0,.75,y)),floor=mix(.20,.035,smooth(0,-.60,y));let L=mix(floor,wall,up)
  const u=(a+1.31)/1.66,bay=u*5,f=bay-Math.floor(bay),win=u>0&&u<1?smooth(.05,.09,f)*smooth(.95,.91,f)*smooth(.04,.08,y)*smooth(.80,.74,y):0;L+=win*(3.0+2.4*y)
  if(u>0&&u<1)L+=smooth(.05,.12,f)*smooth(.95,.88,f)*smooth(-.03,-.06,y)*smooth(-.55,-.10,y)*.34
  // A weaker opening behind the viewer, and the light slot round the ceiling plate.
  const b=Math.abs(Math.atan2(Math.sin(a-2.25),Math.cos(a-2.25)));L+=smooth(.42,.34,b)*smooth(.05,.12,y)*smooth(.62,.52,y)*1.5;L+=smooth(.030,.012,Math.abs(y-.90))*3.2
  const cool=win>.2?1:.35;d[k]=half(L*(1-.07*cool));d[k+1]=half(L);d[k+2]=half(L*(1+.10*cool));d[k+3]=one}}
 const t=new THREE.DataTexture(d,W,H,THREE.RGBAFormat,THREE.HalfFloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;return t
}
/** Fine steel wires: never thinner than the pixel can carry, paler instead. Instance: foot of the wire, its length as height. */
function wires(w:World,n:number,o:{color:number;alpha:number;radius:number;top:number;/** heights, 0..1 of top, between which they fade away */from:number;to:number}){
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uScale:w.pointScale,c:{value:new THREE.Color(o.color)},k:{value:new THREE.Vector3(o.alpha,o.radius,o.top)},uFade:{value:new THREE.Vector2(o.to,o.from)}},
  vertexShader:'uniform float uScale;uniform vec3 k;varying float vA,vY;varying vec2 vS;void main(){vec4 a=modelMatrix*instanceMatrix*vec4(0.,position.y+.5,0.,1.);vec4 v=viewMatrix*a;float px=-v.z/uScale,r=max(k.y,px*.55);v.x+=position.x*2.*r;vA=k.x*max(.34,min(1.,k.y/(px*.55)));vY=a.y/k.z;vS=vec2(position.x*2.,0.);gl_Position=projectionMatrix*v;}',
  fragmentShader:'uniform vec3 c;uniform vec2 uFade;varying float vA,vY;varying vec2 vS;void main(){float s=.75+.45*sqrt(max(0.,1.-vS.x*vS.x));gl_FragColor=vec4(c*s,vA*smoothstep(uFade.x,uFade.y,vY));}'})
 const s=w.scatter(n,new THREE.PlaneGeometry(1,1),m,()=>{});s.castShadow=s.receiveShadow=false;s.renderOrder=3;return s
}
type Ball={x:number;z:number}
/** The sculpture: one polished sphere on every wire, their mirror images under the floor, and the wires themselves. */
function field(w:World,balls:readonly Ball[],r:number,top:number,chosen:number,env:THREE.Texture,fade:string,line:{alpha:number;from:number;to:number},mirrored=true){
 const sink='o.rgb=mix(vec3(.105,.122,.146),o.rgb*.62,smoothstep(.03,.24,q.y));',n=balls.length,geo=(a:number,b:number)=>new THREE.SphereGeometry(1,a,b),steel=w.mat(0xffffff,{metalness:1,roughness:.07,envMap:env,envMapIntensity:1.35}),tint=()=>0xf2f5f8,lacquer=w.mat(ACCENT,{roughness:.22,clearcoat:1,clearcoatRoughness:.05,envMap:env,glow:.16})
 const near=w.scatter(n,geo(w.mobile?10:16,w.mobile?7:10),steel,tint),far=w.scatter(n,geo(w.mobile?7:10,w.mobile?5:7),tune(steel,{last:`${sink}o.a=${fade};`}),tint);far.castShadow=far.receiveShadow=false;if(!mirrored)far.removeFromParent()
 const one=w.ball(1,lacquer,[0,0,0],undefined,28),ghost=w.add(one.geometry,tune(lacquer,{last:`${sink}o.a=${fade};`}));ghost.castShadow=ghost.receiveShadow=false;if(!mirrored)ghost.removeFromParent()
 const wire=wires(w,n,{color:0xa9b6c4,radius:.0035,top,...line}),o=new THREE.Object3D()
 return{set(height:(b:Ball,i:number)=>number){for(let i=0;i<n;i++){const b=balls[i]!,y=height(b,i),mark=i===chosen,k=mark?r*1.22:r;if(mark){one.position.set(b.x,y,b.z);ghost.position.set(b.x,-y,b.z);one.scale.setScalar(k);ghost.scale.setScalar(k)}o.scale.setScalar(mark?.0001:k);o.position.set(b.x,y,b.z);o.updateMatrix();near.setMatrixAt(i,o.matrix);o.position.y=-y;o.updateMatrix();far.setMatrixAt(i,o.matrix);o.position.y=y+k;o.scale.set(1,top-y-k,1);o.updateMatrix();wire.setMatrixAt(i,o.matrix)}
  near.instanceMatrix.needsUpdate=far.instanceMatrix.needsUpdate=wire.instanceMatrix.needsUpdate=true}}
}
type Ring=readonly [y:number,cx:number,cz:number,a:number,b:number]
const bare=(g:THREE.BufferGeometry,color:number)=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);const c=new THREE.Color(color),n=q.getAttribute('position').count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);q.setAttribute('color',new THREE.BufferAttribute(a,3));return q}
/** Cloth over smooth rings, with folds that deepen towards the hem. */
function cloth(rings:readonly Ring[],n:number,fold=0){
 const rows:number[][]=[],at=(i:number)=>rings[clamp(i,0,rings.length-1)]!;for(let i=0;i<rings.length-1;i++)for(let s=0;s<4;s++){const t=s/4,[p,q,r,u]=[at(i-1),at(i),at(i+1),at(i+2)];rows.push(q.map((_,k)=>.5*(2*q[k]!+(r[k]!-p[k]!)*t+(2*p[k]!-5*q[k]!+4*r[k]!-u[k]!)*t*t+(3*q[k]!-p[k]!-3*r[k]!+u[k]!)*t**3)))}rows.push([...rings[rings.length-1]!])
 const pos:number[]=[],ix:number[]=[];rows.forEach(([y,cx,cz,a,b],j)=>{const k=fold*(1-smooth(0,.62,j/(rows.length-1)));for(let i=0;i<n;i++){const f=i/n*TAU,m=1+k*(Math.sin(f*7+.8)+.5*Math.sin(f*11+2));pos.push(cx!+Math.cos(f)*a!*m,y!,cz!+Math.sin(f)*b!*m);if(j){const p=(j-1)*n+i,q=(j-1)*n+(i+1)%n,r=j*n+i,s=j*n+(i+1)%n;ix.push(p,r,s,p,s,q)}}})
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g
}
/** Sleeve, leg, neck: a tube whose thickness changes on the way, closed at both ends. */
function limb(points:readonly V3[],radii:readonly number[],n:number){
 const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),s=points.length*5,g=new THREE.TubeGeometry(c,s,1,n),p=g.getAttribute('position'),N=g.getAttribute('normal'),at=new THREE.Vector3();for(let i=0;i<=s;i++){const t=i/s*(radii.length-1),k=Math.min(radii.length-2,Math.floor(t)),r=mix(radii[k]!,radii[k+1]!,smooth(0,1,t-k));c.getPointAt(i/s,at);for(let j=0;j<=n;j++){const q=i*(n+1)+j;p.setXYZ(q,at.x+N.getX(q)*r,at.y+N.getY(q)*r,at.z+N.getZ(q)*r)}}
 const ends=[0,1].map(e=>{const b=new THREE.SphereGeometry(radii[e?radii.length-1:0]!,n,6);b.translate(...points[e?points.length-1:0]!);return b});return[g,...ends]
}
type Look2={coat:number;legs:number;hair:number;skin:number;pose:'clasped'|'easy'|'sitting';long?:number;up?:number}
/** A person 1.72 tall facing +z: long coat, real shoulders, and a head that can look up. */
function person(w:World,o:Look2){
 const g=w.group(),n=w.seg(26),m=w.seg(12),sit=o.pose==='sitting',hem=o.long??.50,parts:THREE.BufferGeometry[]=[],put=(c:number,...list:THREE.BufferGeometry[])=>{for(const q of list)parts.push(bare(q,c))},shift=sit?-.42:0
 const T=(y:number)=>y+shift
 // Legs and shoes
 for(const d of [-1,1]){const x=d*.085,knee:V3=sit?[x*1.15,.50,.40]:[x,.48,.015],foot:V3=sit?[x*1.15,.08,.42]:[x*1.06,.08,d*.02-.01];put(o.legs,...limb([[x,sit?.50:.90,0],knee,foot],[.092,.066,.050],m));const shoe=new THREE.SphereGeometry(1,m,8);shoe.scale(.046,.042,.125);shoe.translate(foot[0],.038,foot[2]+.05);put(0x17191d,shoe)}
 // Coat with collar
 put(o.coat,cloth(sit?[[.36,0,.02,.20,.17],[.45,0,.03,.215,.20],[.56,0,.0,.195,.150],[.76,0,-.02,.185,.130],[.92,0,-.01,.205,.128],[1.00,0,0,.150,.098],[1.05,0,.005,.075,.068]]:[[hem,0,-.01,.225,.170],[hem+.02,0,-.01,.232,.176],[.80,0,-.005,.205,.150],[1.02,0,0,.180,.128],[1.20,0,.005,.196,.134],[1.335,0,0,.208,.122],[1.415,0,-.005,.160,.098],[1.465,0,0,.078,.070]],n,sit?0:.030))
 if(sit)put(o.coat,...limb([[-.10,.53,.05],[-.10,.55,.38]],[.105,.085],m),...limb([[.10,.53,.05],[.10,.55,.38]],[.105,.085],m))
 const collar=new THREE.TorusGeometry(.074,.022,8,n);collar.rotateX(Math.PI/2-.16);collar.scale(1,1.5,.95);collar.translate(0,T(1.468),-.004);put(o.coat,collar)
 // Arms: hands behind the back, by the side, or in the lap
 for(const d of [-1,1]){const S:V3=[d*.178,T(1.352),0],[E,H]:[V3,V3]=o.pose==='clasped'?[[d*.290,1.105,-.105],[d*.050,.955,-.215]]:sit?[[d*.265,T(1.10),.06],[d*.07,.63,.27]]:[[d*.262,1.10,-.025],[d*.250,.865,.055]];put(o.coat,...limb([S,E,H],[.066,.054,.043],m));const hand=new THREE.SphereGeometry(1,m,8);hand.scale(.034,.040,.030);hand.translate(H[0]*(o.pose==='clasped'?.35:1),H[1]-(o.pose==='clasped'?.012:.045),H[2]+(o.pose==='clasped'?-.012:.012));put(o.skin,hand)}
 put(o.skin,...limb([[0,T(1.44),0],[0,T(1.54),.012]],[.048,.044],m))
 const skinMat=w.mat(0xffffff,{roughness:.82,vertexColors:true}),body=w.add(mergeGeometries(parts),skinMat,[0,0,0],g)
 // Head, pivoting at the nape
 const h=w.group(g,0,T(1.525),.004),hp:THREE.BufferGeometry[]=[],face=new THREE.SphereGeometry(1,n,w.seg(18));{const p=face.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),jaw=1-.26*smooth(-.1,-.95,y);p.setXYZ(i,x*.074*jaw,y*.108,z*.092*(1-.10*smooth(-.2,-1,y)))}face.computeVertexNormals()}face.translate(0,.098,.012);hp.push(bare(face,o.skin));const nose=new THREE.SphereGeometry(1,8,6);nose.scale(.011,.020,.016);nose.translate(0,.090,.104);hp.push(bare(nose,o.skin));for(const d of [-1,1]){const ear=new THREE.SphereGeometry(1,8,6);ear.scale(.010,.024,.016);ear.translate(d*.074,.088,.0);hp.push(bare(ear,o.skin))}
 const hair=new THREE.SphereGeometry(1,n,w.seg(18));{const p=hair.getAttribute('position');for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const front=smooth(.05,.75,z),low=smooth(.25,-.6,y);x*=.086*(1-.10*low);z*=z>0?.094*(1-.42*front*low):.108;y=y*.106-(1-front)*low*.012;if(front>.2&&y<.045)y=mix(y,.045,smooth(.2,.6,front));p.setXYZ(i,x,y,z)}hair.computeVertexNormals()}hair.translate(0,.118,.0);hp.push(bare(hair,o.hair))
 const head=w.add(mergeGeometries(hp),skinMat,[0,0,0],h);void head;void body;h.rotation.x=-(o.up??0);return{g,h}
}
/** Its double under the floor. */
function double(w:World,o:THREE.Object3D,fade:string){const made=new Map<THREE.Material,THREE.Material>(),c=o.clone(true);w.scene.add(c);const holder=w.group();holder.scale.y=-1;holder.add(c);c.traverse(m=>{if(!(m instanceof THREE.Mesh))return;const from=m.material as THREE.Material;let to=made.get(from);if(!to){to=tune(from,{last:`o.rgb*=.80;o.a=${fade};`});made.set(from,to)}m.material=to;m.castShadow=m.receiveShadow=false});return c}
/** Polished dark stone: the reflected hall shows through it by the law of the glancing angle. Its alpha is that of the reflection below. */
function floor(w:World,size:readonly [number,number],lines:string,o:{near:number;far:number}){
 const m=w.mat(0xffffff,{roughness:.55,transparent:true,depthWrite:false,envMapIntensity:.25}).clone();m.blending=THREE.CustomBlending;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneFactor
 const g=new THREE.PlaneGeometry(...size);g.rotateX(-Math.PI/2);const f=w.add(g,tune(m,{color:`c=vec3(.060,.070,.084)*(.90+.20*nn(p.xz*vec2(2.,7.)));${lines}`,last:`vec3 e=normalize(cameraPosition-p);float F=${o.near.toFixed(3)}+${o.far.toFixed(3)}*pow(1.-abs(e.y),4.);o.a=clamp(1.-F,0.,1.);`}),[0,0,0]);f.castShadow=false;f.renderOrder=1;return f
}
/** Wall, floor and everything mirrored in it share one veil in the picture plane, so no seam shows where they meet; it lets go along a ragged, unhurried edge. */
const veil=(cx:number,cy:number,rx:number,ry:number,core:number,wide:number,rag=.20)=>`(1.-smoothstep(${core.toFixed(3)},1.,length((q-vec2(${cx.toFixed(3)},${cy.toFixed(3)}))/vec2(${rx.toFixed(3)},${ry.toFixed(3)}))+(nn(q*vec2(${(wide*5).toFixed(2)},6.5)+3.)-.5)*${rag.toFixed(3)}+(nn(q*vec2(${(wide*15).toFixed(2)},19.))-.5)*${(rag*.3).toFixed(3)}))`
/** Light that brightens what is printed but lays no ink of its own. */
function inkless(m:THREE.Mesh){const k=m.material as THREE.Material;k.blending=THREE.CustomBlending;k.blendSrc=THREE.SrcAlphaFactor;k.blendDst=THREE.OneFactor;k.blendSrcAlpha=THREE.ZeroFactor;k.blendDstAlpha=THREE.OneFactor;return m}
/** Hero: rings of spheres on wires rise and fall as one wave above a single visitor. */
function hero(w:World){
 const env=hall(w),RX=1.50,RZ=1.22,TOP=5.75,RING=4.42,fade=veil(.64,.45,.47,.52,.40,1)
 // One sphere on every wire, wires on even rings
 const balls:Ball[]=[{x:0,z:0}],rings=w.mobile?9:11;for(let i=1;i<=rings;i++){const n=Math.round(TAU*i*.98);for(let k=0;k<n;k++){const a=(k+(i%2)*.5)/n*TAU,r=i/rings;balls.push({x:Math.cos(a)*r*RX,z:Math.sin(a)*r*RZ})}}
 let chosen=0,best=9;balls.forEach((b,i)=>{const d=Math.hypot(b.x-.34,b.z-1.17);if(d<best){best=d;chosen=i}})
 const F=field(w,balls,.060,TOP,chosen,env,fade,{alpha:.50,from:.64,to:.86})
 // A slim ring of light hangs round the wires; they rise through it and are lost in the height of the hall
 const dark=w.mat(0x2b323a,{roughness:.5,metalness:.4}),halo=w.group(w.scene,0,RING,0);halo.scale.set(1,1,(RZ+.16)/(RX+.16));const body=w.lathe([[RX+.135,.0],[RX+.185,.0],[RX+.19,.006],[RX+.19,.058],[RX+.182,.064],[RX+.138,.064],[RX+.13,.058],[RX+.13,.006],[RX+.135,.0]],w.mat(0xe2e5e7,{roughness:.45,metalness:.25}),[0,0,0],halo,false);void body
 const lit=new THREE.RingGeometry(RX+.140,RX+.180,w.seg(96),1);lit.rotateX(Math.PI/2);w.add(lit,w.mat(0xfff2e0,{glow:2.3}),[0,-.0015,0],halo).castShadow=false
 const rod=tune(dark,{last:'o.a*=smoothstep(.995,.90,q.y);'});for(const a of [.62,2.52,4.71])w.cyl(.0065,.0065,1.6,rod,[Math.cos(a)*(RX+.16),RING+.86,Math.sin(a)*(RZ+.16)],undefined,8)
 // The far wall and its window, once above the floor and once below
 const wallAt=-4.6;const wall=w.add(new THREE.PlaneGeometry(30,34),tune(new THREE.MeshBasicMaterial({color:0xffffff,fog:false}),{color:`float y=abs(p.y),v=clamp(y/7.,0.,1.);c=mix(vec3(.330,.375,.425),vec3(.130,.156,.190),smoothstep(.0,.85,v));c*=.93+.14*nn(vec2(p.x*1.1,y*.35));c*=1.-.34*joint(p.x,.62,.012);
   float x=p.x-1.72,win=inside(max(abs(x)-.78,max(.14-y,y-6.3)));vec3 day=mix(vec3(.90,.94,.96),vec3(.42,.58,.78),smoothstep(.2,5.6,y));float roof=.75+.42*hh(vec2(floor(p.x*3.1),3.))+.16*hh(vec2(floor(p.x*7.3),5.));day=mix(day,vec3(.50,.60,.70),inside(y-roof)*.70);day=mix(day,vec3(.27,.35,.38),smoothstep(.04,-.04,y-.34-.22*nn(vec2(p.x*2.6,2.))-.07*nn(vec2(p.x*9.,7.)))*.70);
   float bar=max(max(hair(abs(x)-.26,.016),hair(y-2.35,.016)),hair(y-4.45,.016));day=mix(day,vec3(.14,.17,.20),bar);c=mix(c,day*1.08,win);c+=vec3(.40,.46,.52)*exp(-1.9*max(0.,abs(x)-.78))*.30*smoothstep(6.8,2.,y);`,
  last:`o.a=${fade}*.96;if(p.y<0.)o.rgb*=.72;`}),[0,0,wallAt]);wall.castShadow=wall.receiveShadow=false
 floor(w,[12,12],`float r=length(p.xz/vec2(${RX},${RZ}));c+=vec3(.16,.18,.20)*hair((r-1.12)*1.2,.006)+vec3(.05,.056,.062)*max(joint(p.x,.9,.004),joint(p.z-.3,.9,.004));`,{near:.17,far:.56})
 // The visitor, hands behind the back
 const v=person(w,{coat:ACCENT,legs:0x20252c,hair:0x3a2a22,skin:0xc79072,pose:'clasped',up:.42});v.g.scale.setScalar(.66);v.g.position.set(-.70,0,1.55);v.g.rotation.y=Math.PI-.52;const twin=double(w,v.g,fade),twinHead=twin.children[twin.children.length-1]!;w.contact(-.70,1.53,.30,.22,.55,.004).renderOrder=2
 inkless(w.beam(0xdfeaf6,.24,.62,1.25,5.6,[1.25,2.7,-1.6],[0,0,-.42])).renderOrder=4
 w.motes(34,{box:[3.2,4.2,2.6],center:[.3,2.4,.2],size:.018,color:0xe8f0f8,power:1.2,flow:[-.02,-.03,.01]})
 return(time:number)=>{
  const t=time+11.4
  // A swell crosses the rings; over most of a minute it winds itself into a slow spiral and back.
  const turn=smooth(.15,.85,.5-.5*Math.cos(t*TAU/52)),w1=t*.46,w2=t*.40
  F.set(b=>{const rho=Math.hypot(b.x/RX,b.z/RZ),a=Math.atan2(b.z/RZ,b.x/RX),swell=.72*Math.sin(1.62*b.x+.95*b.z-w1+.6)+.12*Math.sin(2.9*b.x-1.6*b.z-w1*1.55),spiral=.74*rho*Math.sin(a-w2+2.1*rho)+.24*Math.cos(3.6*rho-w2*1.5);return 2.72+mix(swell,spiral,turn)})
  const nod=.40+.05*Math.sin(t*.37),yaw=.16*Math.sin(t*.23+.5);v.h.rotation.set(-nod,yaw,0);twinHead.rotation.copy(v.h.rotation);v.g.rotation.z=.012*Math.sin(t*.6);twin.rotation.copy(v.g.rotation)
 }
}
/** Wide: the hall from the side. The same wave, drawn out to its full length, runs from the desk to the bench. */
function lobby(w:World){
 const env=hall(w),TOP=2.52,LX=5.0,LZ=.62,fade=`(${veil(.5,.36,.54,.70,.50,3,.08)}*smoothstep(.985,.80,q.y))`,depth=(x:number)=>LZ*Math.sqrt(Math.max(0,1-(x/LX)**2))
 // The plan is a long leaf: rows run out towards both tips
 const balls:Ball[]=[],dx=w.mobile?.200:.158,dz=.155;for(let j=-3;j<=3;j++)for(let i=-40;i<=40;i++){const x=(i+(j&1)*.5)*dx,z=j*dz;if(Math.abs(x)<LX&&Math.abs(z)<=depth(x)*.93+.001)balls.push({x,z})}
 let chosen=0,best=9;balls.forEach((b,i)=>{const d=Math.hypot(b.x-.95,b.z-.47);if(d<best){best=d;chosen=i}});const F=field(w,balls,.053,TOP,chosen,env,fade,{alpha:.46,from:.998,to:1},false)
 const shell=w.mat(0xd9dde1,{roughness:.55}),dark=w.mat(0x2b323a,{roughness:.5,metalness:.4}),stone=w.mat(0xd3d6d8,{roughness:.5}),oak=w.mat(0x8f7358,{roughness:.55,grain:'wood',grainScale:1,grainDepth:.4}),light=w.mat(0xfff1de,{glow:2.8})
 const leaf=(k:number)=>{const q=new THREE.Shape(),n=w.seg(64);for(let i=0;i<=n;i++){const a=i/n*TAU,x=Math.cos(a)*(LX+k),y=Math.sin(a)*(LZ+k);if(i)q.lineTo(x,y);else q.moveTo(x,y)}return q}
 const slab=new THREE.ExtrudeGeometry(leaf(.13),{depth:.07,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2});slab.rotateX(Math.PI/2);w.add(slab,shell,[0,TOP+.105,0]);const line=new THREE.ExtrudeGeometry(leaf(.10),{depth:.012,bevelEnabled:false});line.rotateX(Math.PI/2);w.add(line,light,[0,TOP+.026,0]).castShadow=false;const under=new THREE.ShapeGeometry(leaf(.075),1);under.rotateX(Math.PI/2);w.add(under,shell,[0,TOP+.008,0]).castShadow=false
 const rod=tune(dark,{last:'o.a*=smoothstep(1.,.90,q.y);'});for(let i=0;i<5;i++)w.cyl(.008,.008,1.2,rod,[(i-2)*2.1,TOP+.70,0],undefined,6)
 // Tall windows between piers, once above the floor and once below
 const wall=w.add(new THREE.PlaneGeometry(40,14),tune(new THREE.MeshBasicMaterial({color:0xffffff,fog:false}),{color:`float y=abs(p.y),bay=1.62,x=(fract(p.x/bay+.5)-.5)*bay;vec3 pier=mix(vec3(.300,.340,.390),vec3(.150,.178,.212),smoothstep(0.,2.7,y));pier*=1.+.10*smoothstep(.62,.80,abs(x));
   float win=inside(max(abs(x)-.60,max(.10-y,y-2.36)));vec3 day=mix(vec3(.74,.795,.83),vec3(.42,.565,.73),smoothstep(.2,2.5,y));float far_=.56+.30*hh(vec2(floor(p.x*2.3),3.))+.12*hh(vec2(floor(p.x*5.9),5.)),near_=.30+.17*nn(vec2(p.x*3.1,2.))+.06*nn(vec2(p.x*11.,7.));day=mix(day,vec3(.52,.62,.71),inside(y-far_)*.60);day=mix(day,vec3(.30,.38,.40),smoothstep(.03,-.03,y-near_)*.62);
   float bar=max(hair(x,.010),hair(y-1.62,.010));day=mix(day,vec3(.16,.19,.22),bar);c=mix(pier,day,win);`,
  last:`o.a=${fade}*.94;if(p.y<0.)o.rgb*=.72;`}),[0,0,-2.7]);wall.castShadow=wall.receiveShadow=false
 floor(w,[22,9],`c+=vec3(.045,.05,.056)*max(joint(p.x,1.62,.006),joint(p.z+.2,1.1,.006));c+=vec3(.10,.115,.125)*hair(abs(p.z)-.62*sqrt(max(0.,1.-p.x*p.x/25.))-.16,.008)*step(abs(p.x),4.9);`,{near:.17,far:.56})
 // Reception: one long block that seems to float on its own light; on it a slim screen and a single branch
 const desk=w.group(w.scene,-3.72,0,.62);w.box(1.92,.345,.46,stone,[0,.194,0],desk,.018);w.box(1.80,.020,.36,w.mat(0xfff1de,{glow:1.5}),[0,.011,0],desk,.004).castShadow=false;w.box(1.92,.012,.10,oak,[0,.376,-.10],desk,.004);const screen=w.group(desk,.42,.38,-.06);screen.rotation.y=Math.PI-.35;w.box(.20,.13,.010,dark,[0,.095,0],screen,.006);w.box(.05,.05,.03,dark,[0,.02,0],screen,.006);w.lathe([[.001,0],[.030,0],[.042,.035],[.030,.085],[.016,.105],[.018,.118],[.001,.118]],w.mat(0x3a424c,{roughness:.35}),[-.72,.37,.02],desk);w.tube([[-.72,.47,.02],[-.70,.60,.03],[-.64,.72,.02],[-.58,.80,.04]],.004,oak,desk);w.scatter(9,new THREE.SphereGeometry(.013,8,6),w.mat(0xe9e4dc,{roughness:.7}),(o,i)=>{o.position.set(-.715+.016*i+.012*Math.sin(i*2.3),.55+.029*i,.03+.012*Math.cos(i*3.1))},desk)
 const bench=w.group(w.scene,3.62,0,.86);w.box(1.55,.045,.30,oak,[0,.180,0],bench,.012);w.box(1.38,.158,.22,dark,[0,.079,0],bench,.008);for(const o of [desk,bench])double(w,o,fade)
 // People: one looks up, two talk, one waits, one welcomes
 const K=.385,cast:[Look2,number,number,number][]=[[{coat:ACCENT,legs:0x20252c,hair:0x2a211d,skin:0xc79072,pose:'clasped',up:.34},1.18,1.02,Math.PI+.62],[{coat:0x9aa5b1,legs:0x2b323b,hair:0x1f1b1a,skin:0xa8714f,pose:'easy'},-1.62,.98,1.15],[{coat:0x6f6a64,legs:0x2c2f34,hair:0x6d4b34,skin:0xe0b090,pose:'easy',long:.66},-1.20,.92,-1.05],[{coat:0x8b96a3,legs:0x343b45,hair:0x2a211d,skin:0xd8a27f,pose:'sitting'},3.48,.88,-.25],[{coat:0x5b5752,legs:0x23282f,hair:0x1f1b1a,skin:0xc08a68,pose:'easy'},-3.85,.26,.25]]
 const folk=cast.map(([o,x,z,yaw])=>{const f=person(w,o);f.g.scale.setScalar(K);f.g.position.set(x,o.pose==='sitting'?-.012:0,z);f.g.rotation.y=yaw;const c=double(w,f.g,fade);w.contact(x,z,.15,.10,.5,.004).renderOrder=2;return{...f,c,ch:c.children[c.children.length-1]!}});w.contact(-3.72,.62,1.12,.36,.5,.003).renderOrder=2;w.contact(3.62,.86,.86,.24,.45,.003).renderOrder=2
 w.motes(40,{box:[10,2.2,2],center:[0,1.3,.4],size:.014,color:0xe8f0f8,power:1.2,flow:[-.03,-.02,0]})
 return(t:number)=>{
  F.set(b=>1.52+.36*Math.sin(1.42*b.x-t*.52+.9*b.z+.4)*(.72+.28*Math.cos(b.x*.32))+.105*Math.sin(2.7*b.x-t*.83-2.2*b.z)+.05*Math.sin(.6*b.x+t*.21))
  folk.forEach((f,i)=>{const up=i===0?.34+.05*Math.sin(t*.37):i===3?-.26+.04*Math.sin(t*.31):.03*Math.sin(t*.7+i*2),yaw=i===0?.20*Math.sin(t*.21+.5):.10*Math.sin(t*.33+i*1.7);f.h.rotation.set(-up,yaw,0);f.ch.rotation.copy(f.h.rotation);if(i!==3)f.g.rotation.z=.010*Math.sin(t*.6+i*1.9);f.c.rotation.copy(f.g.rotation)})
 }
}
export default {
 kind:'theme',id:'kinetic-sculpture',title:'Kinetic sculpture',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,morning,hero):createWorld(ctx,afternoon,lobby)
} satisfies ThemeAsset
