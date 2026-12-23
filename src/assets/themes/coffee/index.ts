import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, smooth, mixRGB, rgb, TAU } from '../../kit/noise.ts'

const look:Look={
 sky:{top:0x24140d,horizon:0x8a5a34,ground:0x1c110b,power:.8},fog:{color:0x3a2418,near:9,far:24},
 sun:{dir:[-1.5,1.25,1.0],color:0xffd2a0,power:4.4,area:4.6},ambient:.85,
 camera:{pos:[0,3.6,9.7],target:[0,1.74,0],fov:35.5,drift:.24},
 exposure:1.12,bloom:.7,tilt:.3,focusY:.42,shadowTint:0x7a7690,lightTint:0x8c8270,
 // The bar keeps its things and loses its walls: every surface says for itself how far it prints.
 print:{keep:[90,99],air:0,patch:[.62,.5,.72,.86]}
}
/** Ink that thins out like a wash: `soft` is 1 at the heart of an ellipse and lets go along a ragged, unhurried edge. */
const INK=/* glsl */`float inkH(vec2 v){vec3 k=fract(vec3(v.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}float inkN(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(inkH(i),inkH(i+vec2(1,0)),f.x),mix(inkH(i+vec2(0,1)),inkH(i+vec2(1,1)),f.x),f.y);}
float soft(vec2 v){return 1.-smoothstep(.30,1.,length(v)+(inkN(v*3.1+7.)-.5)*.34+(inkN(v*9.)-.5)*.13);}
`
/** Print the surfaces under `root` only as far as `keep` says (GLSL, 0..1): p is the world point, q its place in the printed area, 0..1. The rest stays bare stock. */
function ink<T extends THREE.Object3D>(root:T,keep:string):T{const made=new Map<THREE.Material,THREE.Material>();root.traverse(o=>{if(!(o instanceof THREE.Mesh||o instanceof THREE.Points)||Array.isArray(o.material)||o.material instanceof THREE.ShaderMaterial)return;const from=o.material as THREE.Material;let to=made.get(from);if(!to){to=from.clone();const before=from.onBeforeCompile,key=from.customProgramCacheKey();to.onBeforeCompile=(x,r)=>{before.call(from,x,r);x.vertexShader='varying vec3 inkP,inkQ;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 inkW=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ninkW=instanceMatrix*inkW;\n#endif\ninkP=(modelMatrix*inkW).xyz;inkQ=gl_Position.xyw;');x.fragmentShader='varying vec3 inkP,inkQ;\n'+INK+x.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>\n{vec3 p=inkP;vec2 q=inkQ.xy/inkQ.z*.5+.5;float a=clamp(${keep},0.,1.);gl_FragColor=vec4(mix(min(gl_FragColor.rgb,vec3(.7)),gl_FragColor.rgb,a),gl_FragColor.a*a);}`)};to.customProgramCacheKey=()=>'ink:'+keep+key;made.set(from,to)}o.material=to});return root}
function palette(w:World){return{
 walnut:w.mat(0x6d4a30,{roughness:.42,grain:'wood',grainScale:2,clearcoat:.35,clearcoatRoughness:.35}),
 dark:w.mat(0x3a2318,{roughness:.55,grain:'wood',grainScale:2}),plaster:w.mat(0x7c6a59,{roughness:.95,grain:'plaster',grainScale:3}),
 porcelain:w.mat(0xf6eee1,{roughness:.2,clearcoat:.9,clearcoatRoughness:.08}),glaze:w.mat(0x5f8a7d,{roughness:.22,clearcoat:.8,clearcoatRoughness:.1}),
 steel:w.mat(0xd9d8d4,{metalness:1,roughness:.2}),copper:w.mat(0xd18d5e,{metalness:1,roughness:.24}),brass:w.mat(0xd9a95a,{metalness:1,roughness:.26}),
 black:w.mat(0x1c1a19,{roughness:.4,clearcoat:.4}),coffee:w.mat(0x2a1109,{roughness:.08,clearcoat:1}),paper:w.mat(0xeadcc3,{roughness:.95,side:THREE.DoubleSide,grain:'plaster'}),
 bean:w.mat(0x5a2f18,{roughness:.36,clearcoat:.5,clearcoatRoughness:.3})}}
type P=ReturnType<typeof palette>
/** Poured tulip: three nested hearts, the shape every barista practises first. */
const latte=(w:World)=>w.paint(256,256,(u,v)=>{
 const x=(u*2-1)*1.04,y=(v*2-1)*1.04,r=Math.hypot(x,y),f=Math.hypot(x*1.02,(y+.13)*1.05-.55*Math.sqrt(Math.abs(x)+.004)*(1-.2*Math.abs(x)))+fbm(x*5,y*5,2,3)*.018
 const band=(a:number,b:number)=>smooth(a-.018,a+.018,f)*(1-smooth(b-.018,b+.018,f)),milk=clamp(1-smooth(.30,.335,f)+band(.42,.55)+band(.63,.72)),rim=smooth(.78,1,r)
 return mixRGB(mixRGB(rgb(0xa35a26),rgb(0x5d2c11),rim),rgb(0xfff4df),milk*.97)})
/** Clear glass as the eye reads it: almost nothing face-on, bright at the rim, with soft-box streaks. */
const clear=(_w:World,color=0xffe9cf,k=1,body=.05)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(color)},k:{value:k},b:{value:body}},vertexShader:'varying vec3 n,e;void main(){vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec3 n,e;uniform vec3 c;uniform float k,b;void main(){vec3 m=normalize(n);m*=sign(dot(m,e));vec3 r=reflect(-e,m);float f=pow(1.-abs(dot(m,e)),2.6),s=smoothstep(.10,.03,abs(r.x+.52))*smoothstep(-.1,.2,r.y)*smoothstep(.95,.6,r.y),q=smoothstep(.05,.0,abs(r.x-.66))*smoothstep(-.4,.1,r.y)*.5;gl_FragColor=vec4(c*(.55*f+2.2*s+1.2*q+b)*k,clamp(b+.55*f+.8*s+.4*q,0.,1.));}'})
/** Blue-hour street behind the bar: the cool half of the palette. */
function street(w:World,x:number,y:number,z:number,wd:number,h:number,p:P,parent?:THREE.Object3D){
 const t=w.paint(192,Math.round(192*h/wd),(u,v)=>{let c=mixRGB(rgb(0x6f8fb8),rgb(0x1c2c4e),smooth(0,.95,v+.10*fbm(u*3,v*3,3,2)));for(let i=0;i<4;i++){const b=.14+.25*i,top=.42+.22*Math.sin(i*2.7+1);if(Math.abs(u-b)<.13&&v<top){c=rgb(0x16203a);const gx=((u-b+.13)*16)%1,gy=(v*13)%1;if(gx>.25&&gx<.72&&gy>.25&&gy<.75&&Math.sin(Math.floor((u-b+.13)*16)*7.3+Math.floor(v*13)*4.1+i)>.25)c=rgb(0xffb35e)}}return c})
 const g=w.add(new THREE.PlaneGeometry(wd,h),w.mat(0xffffff,{map:t,emissiveMap:t,emissive:0xffffff,glow:1.15,roughness:.4}),[x,y,z],parent);g.castShadow=false
 for(const d of [-1,0,1])w.box(.07,h,.09,p.dark,[x+d*wd/2,y,z+.05],parent,.015);for(const d of [-1,.25,1])w.box(wd+.07,.07,.09,p.dark,[x,y+d*h/2,z+.05],parent,.015);return g
}
function beans(w:World,p:P,count:number,place:(i:number)=>V3){
 const g=new THREE.SphereGeometry(.075,w.seg(14),w.seg(10));g.scale(1,.62,.72)
 const a=g.getAttribute('position');for(let i=0;i<a.count;i++){const z=a.getZ(i),y=a.getY(i);if(y>0)a.setY(i,y-.024*Math.exp(-((z/.012)**2)))}g.computeVertexNormals()
 return w.scatter(count,g,p.bean,(o,i)=>{o.position.set(...place(i));o.rotation.set(w.rand()*.7-.35,w.rand()*TAU,w.rand()*.7-.35);const k=.55+w.rand()*.5;return new THREE.Color(k,k*.96,k*.92)})
}
function cup(w:World,p:P,pos:V3,glaze:THREE.Material,scale=1,art?:THREE.Texture){
 const g=w.group(w.scene,...pos);g.scale.setScalar(scale)
 w.lathe([[.001,.0],[.36,.0],[.52,.035],[.66,.09],[.69,.115],[.66,.12],[.5,.075],[.001,.06]],glaze,[0,0,0],g)
 w.lathe([[.001,.07],[.24,.07],[.27,.1],[.42,.27],[.50,.48],[.525,.62],[.51,.635],[.49,.61],[.46,.46],[.38,.29],[.2,.16],[.001,.15]],glaze,[0,0,0],g)
 w.tube([[.47,.54,0],[.68,.56,0],[.74,.40,0],[.60,.25,0],[.40,.26,0]],.042,glaze,g)
 const top=w.add(new THREE.CircleGeometry(.485,w.seg(48)),art?w.mat(0xffffff,{map:art,roughness:.35,clearcoat:.6,clearcoatRoughness:.2}):p.coffee,[0,.565,0],g,[-Math.PI/2,0,.5]);top.castShadow=false
 w.contact(pos[0],pos[2],.95*scale,.8*scale,.6,pos[1]+.008);return g
}
function pendant(w:World,p:P,x:number,y:number,z:number,s=1){const g=w.group(w.scene,x,y,z);g.scale.setScalar(s);w.lathe([[.60,0],[.57,.03],[.44,.30],[.20,.47],[.09,.52],[.08,.64],[.001,.66]],p.copper,[0,0,0],g);w.lathe([[.56,.02],[.42,.29],[.17,.45]],w.mat(0xfff0d0,{side:THREE.BackSide,glow:.5}),[0,0,0],g);w.ball(.13,w.mat(0xffd59a,{glow:9}),[0,.12,0],g,20);ink(w.cyl(.012,.012,5,p.black,[0,3.1,0],g,6),'smoothstep(.995,.94,q.y)');return g}
function backBar(w:World,p:P,width:number,z:number,base:number,shelves:number,keep:string,wall:string){
 const bar=w.group();ink(w.box(width,9,.3,p.plaster,[0,3,z-.6]),wall)
 const bottle=new THREE.LatheGeometry([[.001,0],[.15,0],[.16,.04],[.16,.42],[.06,.58],[.055,.74],[.07,.75],[.07,.79],[.001,.79]].map(([r,y])=>new THREE.Vector2(r,y)),w.seg(18)),jar=new THREE.CylinderGeometry(.17,.17,.4,w.seg(20))
 for(let s=0;s<shelves;s++){const y=base+s*1.25,n=Math.round(width*1.45);w.box(width,.09,.6,p.walnut,[0,y,z],bar);
  w.scatter(n,bottle,w.mat(0xffffff,{roughness:.18,clearcoat:.8}),(o,i)=>{o.position.set((i+.5)/n*width-width/2+(w.rand()-.5)*.12,y+.045,z+(w.rand()-.5)*.14);o.scale.set(.9+w.rand()*.35,.7+w.rand()*.5,.9+w.rand()*.35);if(w.rand()<.32)o.scale.setScalar(.001);return[0x33523f,0x5c3018,0x8b5a2a,0x24373a,0xb8854a][Math.floor(w.rand()*5)]},bar)
  w.scatter(Math.round(n*.4),jar,p.porcelain,o=>{o.position.set((w.rand()-.5)*(width-.6),y+.25,z+.12);return[0xf0e4cf,0xc48a58,0x5f7f74][Math.floor(w.rand()*3)]},bar)}
 ink(bar,keep)
}
/** Hero: a pour-over in progress under a copper pendant, bar glowing behind. */
function hero(w:World){
 const p=palette(w);ink(w.box(9,.5,5,p.walnut,[0,-.25,.4],undefined,.05),'soft((p.xz-vec2(-.02,.95))/vec2(2.10,2.05))*smoothstep(-.09,-.02,p.y)');backBar(w,p,8,-3.4,1.55,2,'.8*(1.-smoothstep(1.35,2.45,abs(p.x)))','.30*soft((q-vec2(.62,.60))/vec2(.40,.36))');pendant(w,p,.62,4.42,-.55)
 w.lamp(0xffb878,17,[.62,4.2,-.2],9);w.lamp(0xff9a55,7,[-2.4,2.6,-2.6],7)
 ink(w.bokeh(9,{center:[-.9,3.6,-2.6],box:[1.6,1.6,.6],size:.10,colors:[0xffb868,0xff8f48,0xffe0ae],power:1.5}),'.7')
 {const g=w.group();street(w,-1.12,3.95,-3.62,1.9,2.0,p,g);ink(g,'.86')}w.lamp(0x7fa8e8,7,[-1.6,3.9,-2.6],6)
 const X=-.34,rig=w.group(w.scene,X,0,0);rig.scale.setScalar(.94)
 // Glass server on a brewing scale
 w.box(1.62,.13,1.42,p.black,[0,.065,0],rig,.05);const readout=w.box(.46,.012,.15,w.mat(0xffb060,{glow:2.2}),[0,.133,.58],rig,.004);readout.castShadow=false;w.contact(X,.05,1.15,1.0,.6)
 const server:[number,number][]=[[.001,.0],[.56,.0],[.66,.06],[.68,.3],[.58,.68],[.37,.92],[.34,1.02],[.42,1.1]];w.lathe([[.001,.03],[.54,.03],[.64,.09],[.655,.3],[.60,.55],[.57,.645]],w.mat(0x3b1608,{roughness:.12,clearcoat:1,clearcoatRoughness:.05,sheen:.0}),[0,.14,0],rig)
 const meniscus=w.add(new THREE.CircleGeometry(.565,w.seg(40)),w.mat(0x8a4214,{roughness:.1,clearcoat:1,glow:.12}),[0,.785,0],rig,[-Math.PI/2,0,0])
 const g=w.lathe(server,clear(w),[0,.14,0],rig);g.castShadow=false;g.renderOrder=3
 const ear=w.tube([[-.50,1.02,0],[-.86,1.00,0],[-.93,.70,0],[-.70,.46,0]],.058,clear(w,0xffe9cf,1.0,.20),rig);ear.renderOrder=3;ear.rotation.y=.35
 w.torus(.375,.035,p.walnut,[0,1.16,0],rig).rotation.x=Math.PI/2
 // Ribbed porcelain dripper with its paper cone
 w.lathe([[.62,0],[.62,.05],[.24,.07],[.22,.12],[.30,.24],[.66,.82],[.70,.88],[.665,.89],[.27,.27],[.16,.14]],p.porcelain,[0,1.22,0],rig)
 w.scatter(24,new THREE.CapsuleGeometry(.013,.66,3,6),p.porcelain,(o,i)=>{const a=i/24*TAU;o.position.set(Math.cos(a)*.475,1.74,Math.sin(a)*.475);o.rotation.set(0,-a,-.56,'YXZ')},rig)
 const lug=w.tube([[.40,1.92,0],[.80,1.90,0],[.80,1.58,0],[.30,1.50,0]],.055,p.porcelain,rig);lug.rotation.y=.5
 w.lathe([[.15,.0],[.63,.80],[.68,.96],[.665,.96],[.60,.78],[.13,0]],p.paper,[0,1.30,0],rig,false)
 const slurry=w.add(new THREE.CircleGeometry(.52,w.seg(40)),w.mat(0x3a1c0d,{roughness:.25,clearcoat:.8,grain:'soil',grainScale:3}),[0,1.99,0],rig,[-Math.PI/2,0,0])
 const foam=w.scatter(40,new THREE.SphereGeometry(.032,8,6),w.mat(0xc98a4c,{roughness:.2,clearcoat:1}),(o)=>{const a=w.rand()*TAU,r=Math.sqrt(w.rand())*.46;o.position.set(Math.cos(a)*r,0,Math.sin(a)*r);o.scale.setScalar(.4+w.rand())},rig)
 // Gooseneck kettle, tilted mid-pour
 const pot=w.mat(0xe2d9cb,{metalness:.92,roughness:.40});const kettle=w.group(w.scene);kettle.scale.setScalar(.70);kettle.rotation.order='YXZ';w.lathe([[.001,-.42],[.50,-.42],[.555,-.405],[.585,-.365],[.590,-.31],[.52,.16],[.36,.36],[.33,.40],[.001,.45]],pot,[0,0,0],kettle).receiveShadow=false;w.ball(.07,p.walnut,[0,.52,0],kettle,16);w.torus(.525,.020,pot,[0,.13,0],kettle).rotation.x=Math.PI/2;w.torus(.36,.022,p.copper,[0,.37,0],kettle).rotation.x=Math.PI/2
 w.tube([[-.50,-.20,0],[-.84,-.16,0],[-.95,.12,0],[-1.05,.42,0],[-1.28,.48,0],[-1.40,.36,0]],.052,pot,kettle);w.tube([[.44,.28,0],[.92,.34,0],[.98,-.02,0],[.80,-.30,0]],.062,p.black,kettle)
 const stream=w.add(new THREE.CylinderGeometry(.021,.014,1,12),w.glass(0xf6f2ea,.7,{roughness:.02}),[0,0,0]);stream.castShadow=false
 cup(w,p,[.60,0,1.72],p.glaze,.76,latte(w)).rotation.y=-.35;beans(w,p,40,i=>{const a=i*2.4,r=.10+Math.sqrt(i)*.085;return[-.62+Math.cos(a)*r*.95,.05,1.98+Math.sin(a)*r*.6]})
 // Copper scoop resting in the spill
 const scoop=w.group(w.scene,-.52,.10,1.70);scoop.rotation.set(0,.5,.1);w.lathe([[.001,-.10],[.12,-.08],[.17,.02],[.175,.08],[.16,.08],[.11,-.06],[.001,-.075]],p.copper,[0,0,0],scoop);w.box(.55,.025,.05,p.copper,[-.42,.06,0],scoop,.012)
 w.steam([X,2.0,.35],1.3,1.6,0xffe8cc,.34);w.steam([.60,.5,1.75],.7,1.1,0xffe8cc,.4,.28);w.motes(60,{box:[4.5,4.5,3],center:[0,2.4,0],size:.03,color:0xffcf94,power:1.6,flow:[.03,.05,0]});w.beam(0xffb878,.42,.44,1.6,3.6,[.62,2.65,-.55]).renderOrder=4
 return(t:number)=>{
  const a=t*1.15,r=.17+.07*Math.sin(t*.37),x=X+Math.cos(a)*r,z=Math.sin(a)*r*.8,yaw=.5,tilt=.26+.02*Math.sin(t*.8),k=.70,ty=2.62+.02*Math.sin(t*.9)
  // Solve the body position from the spout tip so the water always leaves the spout.
  const lx=-1.40*Math.cos(tilt)-.36*Math.sin(tilt),ly=-1.40*Math.sin(tilt)+.36*Math.cos(tilt);kettle.rotation.set(0,yaw,tilt);kettle.position.set(x-lx*Math.cos(yaw)*k,ty-ly*k,z+lx*Math.sin(yaw)*k)
  const y0=ty+.01,y1=1.875;stream.position.set(x-.006,(y0+y1)/2,z);stream.scale.set(1+.14*Math.sin(t*21),y0-y1,1+.14*Math.cos(t*19));slurry.position.y=1.985+.012*Math.sin(t*1.7);foam.rotation.y=.35*Math.sin(t*.4);foam.position.y=slurry.position.y+.006;meniscus.position.y=.785+.004*Math.sin(t*3.1)}
}
/** Wide: the whole espresso bar at dusk, shots pulling. */
function bar(w:World){
 const p=palette(w),enamel=w.mat(0x24483f,{roughness:.24,clearcoat:.9,clearcoatRoughness:.12});ink(w.box(22,.4,3.4,p.walnut,[0,-.2,.3],undefined,.05),'soft((p.xz-vec2(0.,.35))/vec2(5.9,1.65))*smoothstep(-.09,-.02,p.y)');backBar(w,p,24,-2.6,1.2,1,'.9*(1.-smoothstep(4.9,6.8,abs(p.x)))','.28*soft((q-vec2(.5,.55))/vec2(.46,.40))');{const g=w.group();street(w,3.75,1.52,-2.86,3.6,1.5,p,g);ink(g,'.86')}
 for(const x of [-4.1,1.55,4.0])pendant(w,p,x,2.02,-.9,.46);for(const x of [-4.4,.4,4.6])w.lamp(0xffb878,12,[x,2.5,.2],7);w.bokeh(9,{center:[3.7,1.75,-2],box:[2.6,.8,.4],size:.09,colors:[0xffb868,0xff8f48,0xffe0ae],power:1.4})
 // Two-group machine
 const m=w.group(w.scene,-1.2,0,-.1);w.box(3.7,.24,1.5,enamel,[0,.20,0],m,.09);w.box(3.7,1.3,.55,enamel,[0,.86,-.45],m,.12);w.box(3.7,.46,1.35,enamel,[0,1.50,0],m,.14);w.box(3.3,.30,.06,p.steel,[0,1.5,.68],m);w.box(3.3,.05,1.0,p.steel,[0,.345,.12],m);w.box(3.2,.05,1.1,p.brass,[0,1.75,-.05],m)
 w.scatter(22,new THREE.BoxGeometry(.05,.02,.9),p.black,(o,i)=>{o.position.set(-1.55+i*.148,.376,.14)},m);w.scatter(9,new THREE.CylinderGeometry(.19,.14,.24,w.seg(20)),p.porcelain,(o,i)=>{o.position.set(-1.35+i*.33,1.9,-.05+(i%2)*.18)},m)
 const needles:THREE.Object3D[]=[];for(const x of [-.32,.32]){const g=w.group(m,x,1.5,.72);const rot:V3=[Math.PI/2,0,0];w.add(new THREE.CylinderGeometry(.13,.13,.05,w.seg(28)),p.brass,[0,0,0],g,rot);w.add(new THREE.CylinderGeometry(.11,.11,.052,w.seg(28)),w.mat(0xfff2d8,{glow:.35}),[0,0,.004],g,rot);const n=w.group(g,0,0,.036);w.box(.014,.09,.008,p.black,[0,.035,0],n,.003);needles.push(n)}
 const pours:THREE.Mesh[]=[];for(const x of [-1.05,1.05]){w.cyl(.22,.26,.17,p.steel,[x,1.22,.34],m);w.cyl(.24,.22,.12,p.brass,[x,1.09,.34],m);w.add(new THREE.CylinderGeometry(.055,.07,.62,w.seg(16)),p.walnut,[x+.20,1.07,.72],m,[Math.PI/2-.35,0,-.62]);for(const d of [-.06,.06]){const s=w.cyl(.014,.010,1,w.mat(0x9a5220,{roughness:.1,clearcoat:1}),[x+d,.8,.36],m,8);pours.push(s)}
  w.lathe([[.001,0],[.13,0],[.21,.16],[.225,.27],[.205,.27],[.18,.15],[.001,.05]],p.porcelain,[x,.37,.36],m)}
 const wand=w.group(m,1.72,1.3,.62);w.tube([[0,0,0],[.12,-.1,.06],[.14,-.62,.12]],.025,p.steel,wand);w.lathe([[.001,0],[.20,0],[.22,.1],[.19,.33],[.21,.42],[.195,.42],[.17,.32],[.001,.05]],p.steel,[3.05-1.2,.37,.76],m)
 // Grinder, cups and the regular's order
 const g=w.group(w.scene,1.75,0,-.1);w.box(.7,.12,.85,p.black,[0,.06,0],g);w.box(.5,1.05,.52,enamel,[0,.62,-.08],g,.12);w.lathe([[.14,0],[.34,.42],[.36,.62],[.34,.62],[.12,0]],clear(w),[0,1.14,-.08],g,false).renderOrder=3;const hop=beans(w,p,90,()=>{const y=w.rand(),a=w.rand()*TAU,r=Math.sqrt(w.rand())*(.12+.17*y);return[1.75+Math.cos(a)*r,1.2+y*.36,-.18+Math.sin(a)*r]});w.box(.12,.05,.05,w.mat(0xffb060,{glow:3}),[0,.95,.2],g)
 const art=latte(w);cup(w,p,[3.0,0,.55],p.glaze,.72,art);cup(w,p,[-3.75,0,.75],p.porcelain,.62,art);cup(w,p,[4.15,0,.0],p.porcelain,.56,art)
 w.box(.62,.85,.36,w.mat(0xcfa877,{roughness:.8}),[-4.75,.42,-.35],undefined,.05);w.box(.50,.05,.38,p.dark,[-4.75,.84,-.35],undefined,.02);w.box(.40,.32,.02,p.porcelain,[-4.75,.45,-.16],undefined,.008);w.lathe([[.001,0],[.1,.02],[.12,.05],[.1,.08],[.001,.1]],p.bean,[-4.75,.45,-.18]).rotation.x=Math.PI/2;w.lathe([[.001,0],[.24,0],[.27,.3],[.25,.34],[.001,.34]],w.mat(0xc06a42,{grain:'plaster'}),[5.05,0,-.45])
 const leaf=new THREE.SphereGeometry(.12,10,6);leaf.scale(.5,.1,1.5);leaf.translate(0,0,.17);const plant=w.scatter(38,leaf,w.mat(0x4c7a48,{roughness:.5,side:THREE.DoubleSide}),(o,i)=>{o.position.set(0,i*.008,0);o.rotation.set(-.35-w.rand()*.8,i*2.4,0,'YXZ');const k=.7+w.rand()*.6;return new THREE.Color(k,k,k)});plant.position.set(5.05,.36,-.45)
 beans(w,p,60,()=>[-3.0+(w.rand()-.5)*.9,.04,1.05+(w.rand()-.5)*.4]);w.steam([-2.25,.62,.5],.7,1.1,0xfff0dc,.42);w.steam([-.15,.62,.5],.7,1.1,0xfff0dc,.42);w.steam([.72,.75,.8],.9,1.4,0xffffff,.5,.6);w.steam([3.0,.42,.6],.7,1.0,0xfff0dc,.4);w.motes(90,{box:[13,2.6,2],center:[0,1.4,.4],size:.024,color:0xffcf94,flow:[.03,.04,0]})
 return(t:number)=>{pours.forEach((s,i)=>{const k=smooth(0,.8,t%9+(i>1?1.4:.4))*(1-smooth(7.2,7.9,t%9));s.scale.set(k*(1+.12*Math.sin(t*23+i)),.52,k);s.position.y=.80;s.visible=k>.02});needles.forEach((n,i)=>{n.rotation.z=.9-1.7*smooth(0,1.2,t%9+i*.3)*(1-smooth(7,8.4,t%9))+.05*Math.sin(t*9)});hop.position.y=.006*Math.sin(t*34)*smooth(.2,.6,Math.sin(t*.7));plant.rotation.y=.05*Math.sin(t*.8);wand.rotation.z=.02*Math.sin(t*5)}
}
export default {
 kind:'theme',id:'coffee',title:'Coffee',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,hero):createWorld(ctx,{...look,camera:{pos:[0,1.75,8.4],target:[0,.93,0],fov:17,drift:.3},sun:{...look.sun,area:7.5},print:{keep:[90,99],air:0,patch:[.5,.42,.78,.9]}},bar)
} satisfies ThemeAsset
