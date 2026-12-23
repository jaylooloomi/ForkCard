import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, hash, noise, smooth, mixRGB, rgb, TAU, type RGB } from '../../kit/noise.ts'

const RED=0xf23a22,BLUE=0x1f3fd0,YELLOW=0xffc21f,INK=0x14151c,CREAM=0xfaf2e2,PINK=0xff9cb4
const cobalt:Look={
 sky:{top:0x6f8cff,horizon:0xc3d0ff,ground:0x2a48c8,power:.72},fog:{color:0x2446d6,near:14,far:44},
 sun:{dir:[1.35,1.5,1.35],color:0xfff0d6,power:4.3,area:4.8},ambient:.85,
 camera:{pos:[-.2,3.0,9.9],target:[0,2.42,0],fov:33.6,drift:.36},
 exposure:.98,bloom:.25,tilt:.08,focusY:.5,print:{keep:[7,9],air:.28,patch:[.61,.48,.50,.70]},saturation:1.12,contrast:1.06,shadowTint:0x7a80a0,lightTint:0x86827c
}
const studio:Look={...cobalt,sky:{top:0xfff2dc,horizon:0xffe2bd,ground:0xc98d6a,power:.72},fog:{color:0xffc64a,near:14,far:40},sun:{dir:[-1.2,1.5,1.3],color:0xfff0d8,power:3.7,area:7.5},camera:{pos:[0,2.9,8.4],target:[0,.98,0],fov:17,drift:.28},print:{keep:[7,9],air:.1,patch:[.5,.30,.66,.82]}}
/** Ink only a soft pool of a surface: full inside the ellipsoid at `c` with radii `r`, bare stock at its rim. */
function pool<T extends THREE.Material>(from:T,c:V3,r:V3,k=1):T{
 const m=from.clone() as T,u={uPoolC:{value:new THREE.Vector3(...c)},uPoolR:{value:new THREE.Vector3(...r)},uPoolK:{value:k}}
 m.onBeforeCompile=x=>{Object.assign(x.uniforms,u);x.vertexShader=x.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vPool;').replace('#include <project_vertex>','#include <project_vertex>\nvec4 poolAt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\npoolAt=instanceMatrix*poolAt;\n#endif\nvPool=(modelMatrix*poolAt).xyz;')
  x.fragmentShader=x.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vPool;uniform vec3 uPoolC,uPoolR;uniform float uPoolK;').replace('#include <dithering_fragment>','#include <dithering_fragment>\n{vec3 q=vPool*2.3;float n=sin(q.x+1.7*sin(q.z*.8+q.y))*sin(q.z*1.3+q.y*1.1+1.3*sin(q.x*.7)),e=length((vPool-uPoolC)/uPoolR)+.07*n;gl_FragColor.a=uPoolK*(1.-smoothstep(.25,1.,e));}')}
 m.customProgramCacheKey=()=>'pool';return m
}
const box2=(x:number,y:number,cx:number,cy:number,a:number,b:number)=>Math.abs(x-cx)<a&&Math.abs(y-cy)<b
/** Six modernist sheets: pure grid, shape and one loud colour. */
const poster=(w:World,k:number)=>w.paint(w.mobile?120:168,w.mobile?168:236,(u,v)=>{
 const x=(u-.5)*1.42*.5*2*.7,y=v-.5,C=(h:number)=>rgb(h),r=(a:number,b:number)=>Math.hypot(x-a,y-b);let c:RGB;const bars=(x0:number,y0:number,n:number,W:number)=>{const j=Math.floor((y0-y)/.022);return j>=0&&j<n&&(y0-y)/.022%1<.42&&x>x0&&x<x0+W*(.55+.45*hash(j,k,3))}
 if(k===0){c=C(CREAM);for(let i=0;i<7;i++)if(Math.abs(r(-.12,.06)-(.05+i*.055))<.013)c=C(INK);if(r(.16,-.10)<.17)c=C(RED);if(bars(-.42,-.36,4,.34))c=C(INK)}
 else if(k===1){c=C(RED);const q=((x+y)*7)%1;if(x+y>-.12&&(q+1)%1<.5)c=C(CREAM);if(box2(x,y,-.23,.27,.2,.13))c=C(INK);if(bars(-.42,-.34,5,.3))c=C(CREAM)}
 else if(k===2){c=C(YELLOW);if(r(0,.08)<.30)c=C(BLUE);if(r(0,.08)<.30&&x>0)c=C(CREAM);if(r(0,.23)<.15)c=C(CREAM);if(r(0,-.07)<.15)c=C(BLUE);if(bars(-.42,-.36,4,.4))c=C(INK)}
 else if(k===3){c=C(CREAM);const i=Math.floor((x+.5)*6),j=Math.floor((y+.5)*8),fx=((x+.5)*6)%1,fy=((y+.5)*8)%1,h=hash(i,j,11);if(j>1){const q=Math.floor(h*4),a=q&1?fx:1-fx,b=q&2?fy:1-fy;if(Math.hypot(a,b)<.98)c=C([RED,BLUE,INK,YELLOW,PINK][Math.floor(h*37)%5]!)}if(bars(-.44,-.32,5,.36))c=C(INK)}
 else if(k===4){c=C(INK);for(let i=0;i<9;i++){const a=y-.30+i*.075-.10*Math.sin(x*9+i*.35);if(Math.abs(a)<.016)c=mixRGB(C(PINK),C(RED),i/8)}if(bars(-.42,-.40,3,.4))c=C(CREAM)}
 else{c=C(PINK);if(x<0&&y>-.05&&r(-.0,-.05)<.40)c=C(RED);if(x>0&&y>-.05&&r(0,-.05)<.24)c=C(INK);if(y<-.05&&y>-.30&&x>-.4&&x<.4&&Math.floor((x+.5)*20)%2)c=C(BLUE);if(bars(-.42,-.36,4,.36))c=C(INK)}
 const g=1+.03*noise(u*170,v*230,k);return[c[0]*g,c[1]*g,c[2]*g]})
/** Balloon-section ampersand drawn as one continuous stroke, lifted where it crosses. */
const AMP:readonly V3[]=[[1.02,-1.42,.02],[.62,-.92,.10],[.10,-.24,.22],[-.36,.36,.16],[-.56,.86,.04],[-.36,1.34,-.02],[.08,1.50,-.04],[.46,1.24,-.06],[.44,.80,-.10],[.06,.36,-.18],[-.48,-.02,-.20],[-.88,-.50,-.08],[-.80,-1.10,0],[-.28,-1.46,.02],[.34,-1.30,.02],[.78,-.80,-.10],[.96,-.24,-.10]]
function palette(w:World){return{red:w.mat(RED,{roughness:.2,clearcoat:1,clearcoatRoughness:.05}),blue:w.mat(BLUE,{roughness:.35,clearcoat:.5}),yellow:w.mat(YELLOW,{roughness:.4,clearcoat:.4}),ink:w.mat(INK,{roughness:.32,clearcoat:.6}),cream:w.mat(CREAM,{roughness:.55}),pink:w.mat(PINK,{roughness:.4,clearcoat:.4}),steel:w.mat(0xe4e6ea,{metalness:1,roughness:.22}),white:w.mat(0xffffff,{roughness:.35,clearcoat:.5}),node:w.mat(0xffffff,{roughness:.4,glow:.55}),line:w.mat(0x9fe8ff,{glow:1.5}),wood:w.mat(0xe6b077,{roughness:.55,grain:'wood',grainScale:1.4})}}
type P=ReturnType<typeof palette>
function ampersand(w:World,p:P,parent:THREE.Object3D,r=.27){const c=new THREE.CatmullRomCurve3(AMP.map(v=>new THREE.Vector3(...v)),false,'centripetal');w.add(new THREE.TubeGeometry(c,w.seg(190),r,w.seg(28)),p.red,[0,0,0],parent);for(const q of [AMP[0]!,AMP[AMP.length-1]!])w.ball(r,p.red,q,parent,28);return c}
/** Fan deck of swatches on a rivet; returns the leaves. */
function fan(w:World,p:P,parent:THREE.Object3D,n=11){
 const hues=[0xf23a22,0xf9702a,0xffa01f,0xffc21f,0x9fc93a,0x2fa866,0x1fa5a0,0x2f86e0,0x1f3fd0,0x6a3fc0,0xc83a9a,0xff7a9c],tex=hues.slice(0,n).map(h=>w.paint(48,128,(u,v)=>{const j=Math.floor((v-.10)/.128),y=((v-.10)/.128)%1;if(v<.10||u<.06||u>.94)return rgb(0xfffdf8);if(y<.26)return y>.09&&y<.17&&u>.12&&u<.12+.35*(.6+.4*hash(j,h,1))?rgb(0x55565e):rgb(0xfffdf8);const k=(j-3)/6;return k>0?mixRGB(rgb(h),rgb(0xffffff),k*1.35):mixRGB(rgb(h),rgb(0x0c0d18),-k*1.1)})),leaves:THREE.Group[]=[]
 for(let i=0;i<n;i++){const g=w.group(parent,0,.012+i*.014,0),m=w.box(.36,.012,1.34,w.mat(0xffffff,{map:tex[i]!,roughness:.35,clearcoat:.4}),[0,0,-.55],g,.004);m.rotation.y=0;leaves.push(g)}w.cyl(.045,.045,n*.014+.04,p.steel,[0,n*.007+.01,0],parent,18);return leaves
}
const arrow=()=>{const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(0,-1);s.lineTo(.235,-.775);s.lineTo(.385,-1.13);s.lineTo(.545,-1.06);s.lineTo(.40,-.715);s.lineTo(.725,-.70);s.closePath();return s}

/** Hero: a glossy ampersand being drawn by hand, bezier handles and all. */
function letter(w:World){
 const p=palette(w)
 // Paper sweep
 const cove=new THREE.PlaneGeometry(18,20,1,w.seg(60)),a=cove.getAttribute('position');for(let i=0;i<a.count;i++){const s=(a.getY(i)+10)/20*20,flat=7.2,R=1.7;let y,z;if(s<flat){y=0;z=4.4-s}else if(s<flat+R*Math.PI/2){const q=(s-flat)/R;y=R*(1-Math.cos(q));z=4.4-flat-R*Math.sin(q)}else{y=R+s-flat-R*Math.PI/2;z=4.4-flat-R}a.setXYZ(i,a.getX(i),y,z)}cove.computeVertexNormals();w.add(cove,pool(w.mat(0x2145d8,{roughness:.9}),[0,0,.3],[1.95,2,2.7]),[0,0,0]).castShadow=false
 // Construction grid screened onto the wall
 const grid=w.paint(192,320,(u,v)=>{const x=(u-.5)*6,y=v*10,l=(q:number,W:number)=>smooth(W,W*.4,Math.abs(((q+.5)%1+1)%1-.5)),d=Math.hypot(x,y-3.4);let k=Math.max(l(x*2,.018),l(y*2,.018))*.28;k=Math.max(k,smooth(.035,.015,Math.abs(d-1.85))*.8,smooth(.035,.015,Math.abs(d-1.15))*.45,smooth(.03,.012,Math.abs(x))*.5,smooth(.03,.012,Math.abs(y-3.4))*.5);k*=smooth(2.55,1.75,d);return[k,k,k]});const gm=w.add(new THREE.PlaneGeometry(6,10),new THREE.MeshBasicMaterial({alphaMap:grid,color:0x8fa6ff,transparent:true,depthWrite:false}),[0,4.2,-4.44]);gm.castShadow=gm.receiveShadow=false
 // Plinth of primary solids
 w.cyl(1.18,1.18,.22,p.cream,[0,.11,-.1],undefined,64);w.cyl(.94,.94,.26,p.yellow,[0,.35,-.1],undefined,64);w.contact(0,-.05,1.6,1.4,.45)
 const g=w.group(w.scene,-.04,2.32,-.05);g.scale.setScalar(1.03);const curve=ampersand(w,p,g)
 // Live path: cyan spine with anchors, hovering just off the form
 const H=w.group(g,0,0,.40),spine=w.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve.getPoints(90).map(v=>new THREE.Vector3(v.x,v.y,v.z*.7))),w.seg(150),.0125,6),p.line,[0,0,0],H);spine.castShadow=false
 const pins=[0,.135,.33,.47,.62,.80,1].map(k=>curve.getPoint(k)),anchors=w.scatter(pins.length,new RoundCube(.105),p.node,(o,i)=>void o.position.set(pins[i]!.x,pins[i]!.y,pins[i]!.z*.7),H);void anchors
 const handle=(at:THREE.Vector3)=>{const q=w.group(H,at.x,at.y,at.z*.7+.02),bar=w.cyl(.009,.009,2,p.line,[0,0,0],q,8),k=[w.ball(.058,p.line,[0,1,0],q,16),w.ball(.058,p.line,[0,-1,0],q,16)];bar.castShadow=false;return(len:number,ang:number)=>{q.rotation.z=ang;bar.scale.y=len;k[0]!.position.y=len;k[1]!.position.y=-len}}
 const h1=handle(pins[2]!),h2=handle(pins[5]!),h3=handle(pins[3]!)
 const cursor=w.group(w.scene),cg=w.group(cursor);cg.scale.setScalar(.66);w.extrude(arrow(),.09,p.ink,[0,0,-.03],cg,.055);w.extrude(arrow(),.09,p.white,[0,0,.05],cg,.012)
 // Primary solids at play
 const ball=w.ball(.30,p.yellow,[-1.02,4.72,-1.0],undefined,40),cone=w.group(w.scene,1.12,.012,.62);w.lathe([[.34,.0],[.34,.02],[.001,.72]],p.pink,[0,0,0],cone,false);const stripes=w.paint(8,96,(_u,v)=>Math.floor(v*8)%2?rgb(CREAM):rgb(INK));w.cyl(.21,.21,.92,w.mat(0xffffff,{map:stripes,roughness:.4,clearcoat:.4}),[1.30,.46,-.72],undefined,40);w.contact(1.05,.72,.5,.45,.45);const arch=new THREE.Shape();arch.absarc(0,0,.46,0,Math.PI,false);arch.lineTo(-.24,0);arch.absarc(0,0,.24,Math.PI,0,true);arch.closePath();const half=w.group(w.scene,-1.25,0,-.55);w.extrude(arch,.30,p.cream,[0,.02,-.15],half,.02);half.rotation.y=.35;w.contact(-1.25,-.55,.6,.35,.4)
 const ringG=w.group(w.scene,1.12,4.95,-1.6);w.torus(.30,.095,p.cream,[0,0,0],ringG)
 // Fan deck, ruler and pencil in front
 const deck=w.group(w.scene,-.62,.0,2.0),leaves=fan(w,p,deck,w.mobile?8:10);deck.rotation.y=.1;w.contact(-.6,1.4,1.0,.75,.35);const pencil=w.group(w.scene,.82,.07,1.72);pencil.rotation.set(0,.62,Math.PI/2);w.cyl(.07,.07,.95,p.red,[0,0,0],pencil,6);w.cyl(.014,.07,.22,p.wood,[0,.585,0],pencil,6);w.cyl(.002,.017,.055,p.ink,[0,.72,0],pencil,6)
 w.lamp(0xffffff,9,[-2.2,4.4,3.2],8);w.lamp(0xff5a7a,7,[1.9,1.0,-1.4],5);w.motes(26,{box:[3.6,5,2],center:[0,2.8,1],size:.022,color:0xdfe8ff,power:.9,flow:[.02,.03,0]})
 const tip=new THREE.Vector3()
 return(t:number)=>{
  const drag=Math.sin(t*.7),ease=drag*(1.5-.5*drag*drag),len=.60+.13*ease,ang=-1.02+.30*ease;g.rotation.y=.16*Math.sin(t*.42);h1(len,ang);h2(.42+.05*Math.sin(t*.7+1),.35+.12*ease);h3(.38-.05*ease,1.9+.12*Math.sin(t*.6));H.position.z=.40+.02*Math.sin(t*.9)
  const q=pins[2]!;tip.set(q.x+Math.sin(ang)*len*1,q.y-Math.cos(ang)*len,q.z*.7+.10+H.position.z).multiplyScalar(1.03).applyAxisAngle(new THREE.Vector3(0,1,0),g.rotation.y).add(g.position);cursor.position.copy(tip);cg.rotation.z=.05*Math.cos(t*.7);cg.rotation.y=-.12+.08*Math.sin(t*.5)
  const n=leaves.length,open=.095+.018*Math.sin(t*.5);leaves.forEach((l,i)=>l.rotation.y=.62-(i)*open*(10/n)*1.28);ball.position.y=4.72+.09*Math.sin(t*.9);ball.position.x=-1.02+.03*Math.sin(t*.55);ringG.rotation.set(.55+.35*Math.sin(t*.45),t*.5,0);ringG.position.y=4.95+.07*Math.sin(t*.8+2);cone.rotation.y=t*.3
 }
}
class RoundCube extends THREE.BoxGeometry{constructor(s:number){super(s,s,s*.5)}}
/** Wide: the print studio on deadline, a long poster rolling off the press. */
function press(w:World){
 const p=palette(w),wall=w.add(new THREE.PlaneGeometry(26,9),pool(w.mat(0xffbf2e,{roughness:.95,grain:'plaster',grainScale:7,grainDepth:.4}),[0,1.2,-2.5],[5.6,1.5,9],.55),[0,3,-2.5]);wall.castShadow=false;w.box(22,.3,4.6,pool(w.mat(0xfbf1df,{roughness:.4,clearcoat:.4}),[0,0,0],[6.0,9,1.7]),[0,-.15,.1],undefined,.05)
 // Poster wall
 const sheets:THREE.Group[]=[];for(let i=0;i<6;i++){const x=[-4.55,-3.42,-.60,.42,1.44,4.62][i]!,g=w.group(w.scene,x,2.36,-2.42);w.add(new THREE.PlaneGeometry(.92,1.30),w.mat(0xffffff,{map:poster(w,[3,1,0,2,4,5][i]!),roughness:.8}),[0,-.66,.02],g);w.scatter(2,new THREE.BoxGeometry(.05,.11,.035),p.ink,(o,j)=>void o.position.set(j?.3:-.3,-.02,.035),g);sheets.push(g)}w.box(10.4,.025,.025,p.ink,[0,2.40,-2.40],undefined,.01)
 // Display with a layout in progress
 const ui=w.paint(w.mobile?288:432,w.mobile?176:264,(u,v)=>{const x=u,y=v;let c=rgb(0x2a2c38);if(y>.95){c=rgb(0x1c1d27);for(let i=0;i<3;i++)if(Math.hypot((x-.015-i*.017)*1.63,y-.975)<.009)c=rgb([0xff5f56,0xffbd2e,0x27c93f][i]!);return c}if(x<.05){c=rgb(0x20222d);const j=Math.floor(y*13),fy=(y*13)%1-.5,fx=(x/.05-.5);if(j>2&&Math.abs(fx)<.26&&Math.abs(fy)<.26)c=j===9?rgb(0x4a7aff):rgb(0x8a8ea2);return c}if(x>.80){c=rgb(0x20222d);const X=(x-.80)/.20;if(y>.62){const a=X*1.0,b=(y-.62)/.33;return a>.08&&a<.92&&b>.1&&b<.92?mixRGB(mixRGB(rgb(0xffffff),rgb(RED),(a-.08)/.84),rgb(0x08080c),1-(b-.1)/.82):c}const j=Math.floor(y*18),fy=(y*18)%1;if(y<.6&&X>.1&&X<.9){if(j>6){const i=Math.floor((X-.1)/.8*8);return fy>.1&&fy<.9?rgb([RED,BLUE,YELLOW,INK,PINK,CREAM,0x2fa866,0x6a3fc0][(i+j*3)%8]!):c}if(fy>.35&&fy<.62)return X<.1+.8*hash(j,3,1)?rgb(0x4a7aff):rgb(0x3a3d4d)}return c}
  const ax=(x-.425)*1.63,ay=y-.475,dx=((x*70)%1)<.04||((y*43)%1)<.04;if(dx)c=rgb(0x313443);if(Math.abs(ax)<.28&&Math.abs(ay)<.40){c=rgb(CREAM);if(Math.hypot(ax+.06,ay-.10)<.20)c=rgb(RED);if(ax>.02&&ay<.10&&Math.hypot(ax-.02,ay-.10)<.24)c=rgb(BLUE);if(Math.abs(ax-.15)<.055&&ay>.10&&ay<.34)c=rgb(YELLOW);const j=Math.floor((ay+.34)/.028);if(ay<-.18&&ay>-.34&&((ay+.34)/.028)%1<.42&&ax>-.23&&ax<-.23+.3*(.5+.5*hash(j,1,2)))c=rgb(INK)}const e=Math.max(Math.abs(ax)-.31,Math.abs(ay)-.43);if(Math.abs(e)<.003)c=rgb(0x5fd8ff);for(const [q,r] of [[-.31,-.43],[.31,-.43],[-.31,.43],[.31,.43],[0,.43],[0,-.43],[.31,0],[-.31,0]] as const)if(Math.max(Math.abs(ax-q),Math.abs(ay-r))<.011)c=rgb(0xffffff);return c})
 const m=w.group(w.scene,-2.0,0,-.85);w.box(2.5,1.56,.09,p.white,[0,1.18,0],m,.04);w.box(2.42,.012,.02,p.steel,[0,.42,.045],m,.004);w.add(new THREE.PlaneGeometry(2.38,1.42),w.mat(0xffffff,{map:ui,emissiveMap:ui,emissive:0xffffff,glow:.85,roughness:.25,clearcoat:.8}),[0,1.20,.048],m).castShadow=false;w.box(.34,.60,.06,p.steel,[0,.30,-.08],m,.02);w.box(.72,.035,.50,p.steel,[0,.02,.0],m,.015);w.contact(-2,-.8,1.4,.7,.35,.004);const cur=w.group(m,.2,1.3,.06),cg=w.extrude(arrow(),.02,p.white,[0,0,0],cur,.02);cg.scale.setScalar(.17);cg.castShadow=false
 const kb=w.group(w.scene,-2.12,0,.42);w.box(1.35,.05,.46,p.white,[0,.04,0],kb,.022);w.scatter(56,new THREE.BoxGeometry(.074,.03,.072),w.mat(0xffffff,{roughness:.5}),(o,i)=>{o.position.set(-.598+(i%14)*.092,.078,-.145+Math.floor(i/14)*.096);return i===13?RED:i===42?BLUE:i%14>11?0xd8d6d0:0xf3f1ec},kb);const mouse=w.ball(.13,p.white,[-1.12,.05,.44],undefined,24);mouse.scale.set(.8,.42,1.2)
 // Wide-format press: rollers, carriage, and the sheet it delivers
 const q=w.group(w.scene,2.45,0,-.70);w.box(2.7,.34,.72,p.ink,[0,1.02,0],q,.09);w.box(2.7,.12,.80,p.red,[0,1.25,0],q,.05);for(const x of [-1.42,1.42])w.box(.26,.62,.86,p.white,[x,1.08,0],q,.09);for(const x of [-1.25,1.25]){w.box(.10,.86,.10,p.steel,[x,.45,-.1],q,.02);w.box(.12,.06,.78,p.ink,[x,.04,-.02],q,.025)}for(const [i,c] of [0x19b5d8,0xe8308a,YELLOW,INK].entries())w.box(.16,.20,.20,w.mat(c,{roughness:.3,clearcoat:.8}),[.62+i*.18,1.40,-.05],q,.035);const lcd=w.box(.34,.16,.02,w.mat(0x9fe8ff,{glow:1.3}),[-1.42,1.30,.44],q,.01);lcd.rotation.x=-.2;w.cyl(.17,.17,2.3,p.cream,[0,1.16,-.42],q,32).rotation.z=Math.PI/2
 const car=w.box(.36,.17,.12,p.steel,[0,1.0,.40],q,.03),glow=w.box(.26,.02,.03,w.mat(0x9ff0ff,{glow:3}),[0,.90,.44],q,.008);glow.castShadow=false
 const long=w.paint(w.mobile?192:288,w.mobile?192:288,(u,v)=>{const V=v*2,x=u-.5,y=V%1-.5,k=Math.floor(V);let c=rgb(k?CREAM:PINK);if(k){for(let i=0;i<8;i++){const a=i/8*TAU+.2,d=Math.hypot(x*2.1-Math.cos(a)*.52,y*1.1-Math.sin(a)*.30);if(d<.17)c=rgb([RED,BLUE,YELLOW,INK][i%4]!)}if(Math.hypot(x*2.1,y*1.1)<.12)c=rgb(RED)}else{const s=((x*2.1+y*1.1)*4+20)%1;if(s<.5)c=rgb(BLUE);if(Math.hypot(x*2.1,y*1.1)<.36)c=rgb(CREAM);if(Math.hypot(x*2.1-.08,y*1.1)<.24)c=rgb(RED)}if(Math.abs(x)>.485)c=rgb(0xfffdf8);return c});long.wrapT=THREE.RepeatWrapping
 const drop=new THREE.PlaneGeometry(2.1,2.0,2,w.seg(44)),da=drop.getAttribute('position');for(let i=0;i<da.count;i++){const s=(1-(da.getY(i)+1)/2)*2.0,top=.86,R=.22;let y,z;if(s<top-R){y=top-s;z=.02*Math.sin(s*5)}else{const e=(s-(top-R))/R;if(e<Math.PI/2){y=R*(1-Math.sin(e));z=R*(1-Math.cos(e))}else{y=.004+.012*Math.sin((e-1.57)*1.3)**2;z=R+(e-Math.PI/2)*R}}da.setXYZ(i,da.getX(i),y,z)}drop.computeVertexNormals();const sheet=w.add(drop,w.mat(0xffffff,{map:long,roughness:.45,side:THREE.DoubleSide}),[0,.012,.42],q);void sheet
 // Dimensional glyph, fan, cutting mat, tubes
 const g=w.group(w.scene,-4.62,.86,-.10);g.scale.setScalar(.48);ampersand(w,p,g,.30);w.box(1.05,.10,.70,p.blue,[-4.62,.05,-.1],undefined,.03);w.contact(-4.62,-.05,.9,.55,.4,.004)
 const mat=w.paint(160,112,(u,v)=>{const a=Math.min((u*16)%1,1-(u*16)%1),b=Math.min((v*11)%1,1-(v*11)%1);return a<.05||b<.05?rgb(0x7fd0b0):rgb(0x1f8a6a)});w.box(1.5,.03,.92,w.mat(0xffffff,{map:mat,roughness:.7}),[-3.62,.016,.72],undefined,.01).rotation.y=.10;const deck=w.group(w.scene,-.30,.03,1.05),leaves=fan(w,p,deck,w.mobile?7:9);deck.scale.setScalar(.70);const knife=w.group(w.scene,-3.5,.06,.78);knife.rotation.set(0,.5,Math.PI/2);w.box(.09,.74,.05,p.yellow,[0,0,0],knife,.022);w.box(.055,.22,.012,p.steel,[0,.45,0],knife,.004);w.box(1.15,.02,.13,p.steel,[-3.72,.045,1.0],undefined,.006).rotation.y=.10
 const tubes=w.group(w.scene,4.72,0,-.45);w.lathe([[.001,.02],[.33,0],[.36,.05],[.36,.72],[.33,.72],[.33,.06]],p.white,[0,0,0],tubes,false);w.scatter(6,new THREE.CylinderGeometry(.085,.085,1.35,w.seg(20)),w.mat(0xffffff,{roughness:.6}),(o,i)=>{const a=i*1.05;o.position.set(Math.cos(a)*.18,.82+.10*(i%3),Math.sin(a)*.18);o.rotation.set(Math.sin(a)*.10,0,-Math.cos(a)*.12);return[RED,CREAM,BLUE,0xf7dcb0,PINK,CREAM][i]!},tubes);w.contact(4.72,-.4,.6,.5,.4,.004);w.ball(.20,p.pink,[4.05,.20,.62],undefined,32);w.contact(4.05,.62,.3,.25,.45,.004)
 w.lamp(0xffffff,8,[-3.4,2.7,2.6],7);w.lamp(0xffe0b0,7,[2.8,2.6,2.2],7);w.motes(30,{box:[11,2.3,2],center:[0,1.2,.6],size:.018,color:0xffffff,power:.8,flow:[.02,.02,0]})
 return(t:number)=>{
  long.offset.y=(t*.035)%1;const s=Math.sin(t*2.1),e=s*(1.5-.5*s*s);car.position.x=.98*e;glow.position.x=.98*e;cur.position.set(.18+.42*Math.sin(t*.5),1.28+.22*Math.sin(t*.73),.06);leaves.forEach((l,i)=>l.rotation.y=.80-i*(.17+.02*Math.sin(t*.5)));sheets.forEach((g,i)=>g.rotation.x=.02+.018*Math.sin(t*.8+i*1.7));g.rotation.y=.25+.25*Math.sin(t*.45);(lcd.material as THREE.MeshPhysicalMaterial).emissiveIntensity=1.2+.3*Math.sin(t*1.8);mouse.position.x=-1.12+.03*Math.sin(t*.5)
 }
}
export default {
 kind:'theme',id:'graphic-design',title:'Graphic design',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,cobalt,letter):createWorld(ctx,studio,press)
} satisfies ThemeAsset
