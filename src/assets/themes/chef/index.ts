import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, smooth, mix, mixRGB, ramp, rgb, noise, hash, fract, TAU, type RGB } from '../../kit/noise.ts'

const look:Look={
 shape:'round',frame:{color:0xc9ced3,metal:1,rough:.3},
 sky:{top:0x35485a,horizon:0x7f97a8,ground:0x1c2226,power:1.35},fog:{color:0x1b2830,near:10,far:26},
 sun:{dir:[-1.4,1.7,1.5],color:0xdcecff,power:3.4,area:4.8},ambient:1.0,
 camera:{pos:[0,3.75,9.4],target:[0,2.05,0],fov:35,drift:.26},
 exposure:1.08,bloom:.75,tilt:.28,focusY:.42,shadowTint:0x64798c,lightTint:0x8c8478
}
/** Modelled organic form: a sphere pushed along each direction, with colour painted per vertex. */
function sculpt(w:World,su:number,sv:number,f:(x:number,y:number,z:number)=>[number,RGB]){
 const g=new THREE.SphereGeometry(1,w.seg(su),w.seg(sv)),p=g.getAttribute('position'),c=new Float32Array(p.count*3),q=new THREE.Color()
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),[r,k]=f(x,y,z);p.setXYZ(i,x*r,y*r,z*r);q.setRGB(k[0],k[1],k[2],THREE.SRGBColorSpace).toArray(c,i*3)}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return g
}
/** Skin a changing section along a path. section(u,a) → [out, up] offsets in the path frame, colour painted per vertex. */
function loft(w:World,su:number,sv:number,path:(u:number)=>V3,section:(u:number,a:number)=>readonly [number,number],color:(u:number,a:number)=>RGB){
 const nu=w.seg(su),nv=w.seg(sv),pos:number[]=[],col:number[]=[],ix:number[]=[],q=new THREE.Color(),T=new THREE.Vector3(),S=new THREE.Vector3(),U=new THREE.Vector3(),P=new THREE.Vector3(),e=1e-3
 for(let i=0;i<=nu;i++){const u=i/nu;T.set(...path(Math.min(1,u+e))).sub(P.set(...path(Math.max(0,u-e)))).normalize();S.crossVectors(T,U.set(0,Math.abs(T.y)>.98?0:1,Math.abs(T.y)>.98?1:0)).normalize();U.crossVectors(S,T);P.set(...path(u))
  for(let j=0;j<=nv;j++){const a=j/nv*TAU,[x,y]=section(u,a);pos.push(P.x+S.x*x+U.x*y,P.y+S.y*x+U.y*y,P.z+S.z*x+U.z*y);const k=color(u,a);q.setRGB(k[0],k[1],k[2],THREE.SRGBColorSpace);col.push(q.r,q.g,q.b);if(i<nu&&j<nv){const m=i*(nv+1)+j,n=m+nv+1;ix.push(m,n,m+1,n,n+1,m+1)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(ix);g.computeVertexNormals()
 // Weld shading across the seam where the section closes.
 const n=g.getAttribute('normal'),v=new THREE.Vector3(),z=new THREE.Vector3();for(let i=0;i<=nu;i++){const a=i*(nv+1),b=a+nv;v.fromBufferAttribute(n,a).add(z.fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}
 return g
}
/** Licking flame on a camera-facing card; the noise climbs faster than it widens. */
function fire(w:World,pos:V3,width:number,height:number,power=3,seed=0,parent:THREE.Object3D=w.scene){
 const t={value:0},k={value:1};w.clocks.push(t);const m=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:t,p:{value:power},k,s:{value:seed}},vertexShader:'varying vec2 q;void main(){q=uv;vec4 v=modelViewMatrix*vec4(0.,position.y,0.,1.);v.x+=position.x;gl_Position=projectionMatrix*v;}',fragmentShader:`varying vec2 q;uniform float uTime,p,k,s;
 float h(vec2 v){v=fract(v*vec2(123.34,456.21));v+=dot(v,v+45.32);return fract(v.x*v.y);}float n(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 v=vec2((q.x-.5)*2.,q.y);float a=n(vec2(v.x*2.2+s,v.y*2.4-uTime*2.1+s)),b=n(vec2(v.x*5.+s*3.,v.y*4.6-uTime*3.6));v.x+=(a-.5)*1.1*v.y+(b-.5)*.42*v.y;float g=v.y/max(k,.05),lick=.5+.5*sin(v.x*9.+s+a*5.-uTime*2.3);float body=1.-smoothstep(.0,.90*pow(max(0.,1.-g*(.82+.38*lick)),.85)*smoothstep(-.35,.25,g)+.01,abs(v.x));body*=smoothstep(1.06,.82,g*(.82+.38*lick));float d=body*(.62+.75*a+.55*b)*smoothstep(0.,.1,v.y)*smoothstep(1.,.6,v.y+(a-.5)*.5)*(1.08-.45*v.y)*smoothstep(1.,.75,abs((q.x-.5)*2.));vec3 c=mix(vec3(.9,.10,.01),vec3(1.,.42,.06),smoothstep(.18,.55,d));c=mix(c,vec3(1.,.82,.36),smoothstep(.62,1.15,d));gl_FragColor=vec4(c*p*smoothstep(.06,.5,d),1.);}`}))
 m.geometry.translate(0,height/2,0);m.position.set(...pos);m.renderOrder=5;parent.add(m);return k
}
/** Hand-cut glazed tile: every piece keeps its own tone, tilt and pooled glaze edge. */
const zellige=(w:World,nx:number,ny:number)=>w.paint(256,256,(u,v)=>{const x=u*nx,y=v*ny,fx=fract(x),fy=fract(y),e=Math.min(fx,1-fx,fy,1-fy),id=hash(Math.floor(x),Math.floor(y),9),t=clamp(id*.9+(fx-.5)*.25*(id-.5)+.12*noise(x*2,y*2,3));return mixRGB(ramp([rgb(0x123c42),rgb(0x1f5a5c),rgb(0x2f7672),rgb(0x4b938a)],t),rgb(0x0d1a1c),smooth(.055,.02,e)*.9)})
const palette=(w:World)=>({steel:w.mat(0xd5dade,{metalness:.78,roughness:.40,grain:'metal',grainScale:2,grainDepth:.25}),polish:w.mat(0xeef1f3,{metalness:.88,roughness:.2}),copper:w.mat(0xd98654,{metalness:1,roughness:.22}),iron:w.mat(0x3a3f43,{metalness:.35,roughness:.6}),black:w.mat(0x17191b,{roughness:.3,clearcoat:.6}),maple:w.mat(0xc99a66,{roughness:.55,grain:'wood',grainScale:1,grainDepth:.35}),china:w.mat(0xf5f3ee,{roughness:.16,clearcoat:.9}),leaf:w.mat(0xffffff,{vertexColors:true,roughness:.5,side:THREE.DoubleSide})})
type P=ReturnType<typeof palette>
/** Sauté pan: copper outside, steel inside, riveted cast handle leading out along +Z. */
function pan(w:World,p:P,r:number,parent:THREE.Object3D,handle=1.7){
 const g=w.group(parent);w.lathe([[.001,0],[r*.74,0],[r*.84,.05],[r*.97,.24],[r,.30]],p.copper,[0,0,0],g);w.lathe([[r,.30],[r*1.03,.315],[r*.985,.32],[r*.94,.24],[r*.80,.075],[r*.72,.04],[.001,.04]],p.polish,[0,0,0],g)
 const h=w.tube([[0,.22,r*.93],[0,.30,r*1.15],[0,.36,r+handle*.55],[0,.33,r+handle]],.07,p.iron,g);h.scale.x=1.35;const ring=w.torus(.09,.028,p.iron,[0,.33,r+handle+.09],g);ring.rotation.x=Math.PI/2-.1;for(const x of [-.1,.1])w.ball(.035,p.polish,[x,.24,r*.965],g,10);return g
}
/** Chef's knife, tip along −X, edge down. */
function knife(w:World,p:P,parent:THREE.Object3D,L=1.5){
 const g=w.group(parent),s=new THREE.Shape();s.moveTo(0,.16);s.lineTo(0,-.14);s.quadraticCurveTo(-L*.62,-.17,-L,.10);s.quadraticCurveTo(-L*.5,.17,0,.16);const b=w.extrude(s,.012,p.polish,[0,0,-.006],g,.006);b.castShadow=true
 w.box(.10,.24,.07,p.polish,[.03,.03,0],g,.03);const h=new THREE.Shape();h.moveTo(.06,.14);h.quadraticCurveTo(.4,.18,.78,.11);h.quadraticCurveTo(.86,.02,.78,-.09);h.quadraticCurveTo(.66,-.02,.42,-.03);h.quadraticCurveTo(.22,-.02,.06,-.06);h.lineTo(.06,.14);w.extrude(h,.05,p.black,[0,0,-.025],g,.022);for(const x of [.2,.42,.64])for(const z of [-.05,.05])w.ball(.024,p.polish,[x,.055,z],g,10);return g
}
const floret=(w:World)=>sculpt(w,30,22,(x,y,z)=>{const n=noise(x*7,z*7+y*5,2),top=smooth(-.15,.25,y);return[top>.01?.72+.20*top+.13*n*top:mix(.30,.72,top)*(1+.1*n),mixRGB(rgb(0xa9c77a),ramp([rgb(0x1f5a22),rgb(0x3f8b34),rgb(0x7ab84e)],.5+n*.8),top)]})
const prawn=(w:World)=>loft(w,48,12,u=>{const a=-2.2+u*4.0;return[Math.cos(a)*.5,Math.sin(a)*.5,0]},(u,a)=>{const r=(.21*Math.pow(1-u,.55)+.02)*smooth(0,.05,u+.012)*(1+.07*Math.sin(u*40));return[Math.cos(a)*r*(u>.92?2.2:1),Math.sin(a)*r]},(u,a)=>mixRGB(mixRGB(rgb(0xffe3d2),rgb(0xf47a45),smooth(.25,.9,.5+.5*Math.sin(u*40))*.8),rgb(0xd9431e),smooth(.86,.95,u)))
const wedge=(w:World)=>sculpt(w,22,14,(x,y,z)=>{const flat=smooth(.0,-.12,y);return[y<0?mix(1,.22,flat):1,mixRGB(rgb(0xd6261a),mixRGB(rgb(0xf0673c),rgb(0xf6c35c),smooth(.55,.7,Math.abs(Math.sin(Math.atan2(z,x)*2.5)))),flat)]})
const tomato=(w:World,q=1)=>sculpt(w,Math.round(44*q),Math.round(28*q),(x,y,z)=>{const a=Math.atan2(z,x),l=Math.hypot(x,z);return[(1+.035*Math.cos(a*6)*l)*(1-.22*Math.exp(-((l/.28)**2))*(y>0?1:.4))*(1-.14*Math.abs(y)),mixRGB(rgb(0xc81f16),rgb(0xe5532a),smooth(.5,1,y)*.8)]})
const basil=(w:World)=>{const g=new THREE.PlaneGeometry(1,1,w.seg(8),w.seg(10)),q=g.getAttribute('position'),c:number[]=[],k=new THREE.Color();for(let i=0;i<q.count;i++){const v=q.getY(i)+.5,x=q.getX(i)*2,wd=.42*Math.pow(Math.sin(Math.PI*clamp(v*.94+.03)),.75);q.setXYZ(i,x*wd,.20*Math.sin(v*2.6)+.10*x*x-.035*Math.abs(Math.sin(v*16+Math.abs(x)*3)),v);const m=mixRGB(rgb(0x2f7a2c),rgb(0xa7d468),smooth(.12,.0,Math.abs(x))*.7+.15*v);k.setRGB(m[0],m[1],m[2],THREE.SRGBColorSpace);c.push(k.r,k.g,k.b)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g}
/** Ring of blue gas jets licking at the pan base. */
function burner(w:World,p:P,x:number,y:number,z:number,r:number,parent?:THREE.Object3D){
 const g=w.group(parent,x,y,z);w.cyl(r*.8,r*.9,.07,p.iron,[0,.02,0],g,40);w.cyl(r*.62,r*.62,.05,w.mat(0x3a3f43,{metalness:.8,roughness:.4}),[0,.075,0],g,40)
 const jet=new THREE.ConeGeometry(.028,.2,7,1,true);jet.translate(0,.1,0);const f=new THREE.MeshBasicMaterial({color:new THREE.Color(.25,.9,3.4),transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}),m=w.scatter(30,jet,f,(o,i)=>{const a=i/30*TAU;o.position.set(Math.cos(a)*r*.84,.05,Math.sin(a)*r*.84);o.rotation.set(0,-a,-.75,'YXZ')},g);m.castShadow=m.receiveShadow=false;return m
}
/** Hero: the toss. Pan flicks, supper hangs in the air, brandy catches. */
function hero(w:World){
 const p=palette(w),glaze=w.mat(0xffffff,{map:zellige(w,11,11),roughness:.42,clearcoat:.4,clearcoatRoughness:.42,grain:'plaster',grainScale:3,grainDepth:.5})
 const wall=w.add(new THREE.PlaneGeometry(8,8),glaze,[0,3.6,-2.1]);wall.castShadow=false
 // Extraction hood and pan rail
 w.box(7,1.1,1.9,p.steel,[0,5.72,-1.3],undefined,.06);w.box(1.9,.05,.34,w.mat(0xffe1b5,{glow:5}),[0,5.14,-1.0],undefined,.02).castShadow=false;w.lamp(0xffdcae,9,[0,4.9,-.7],7);const rail=w.cyl(.035,.035,7,p.polish,[0,4.62,-1.75],undefined,12);rail.rotation.z=Math.PI/2
 const hung=[-1.28,-.52,1.02].map((x,i)=>{const g=w.group(w.scene,x,4.60,-1.66),r=[.34,.27,.40][i]!;w.torus(.05,.015,p.polish,[0,0,0],g);const h=w.box(.07,.62,.035,p.iron,[0,-.36,0],g,.015);h.castShadow=true;const c=w.lathe([[.001,0],[r*.8,0],[r*.92,.05],[r,.17],[r*1.02,.18],[r*.96,.17],[r*.8,.03],[.001,.03]],p.copper,[0,-.64-r,-.05],g);c.rotation.x=Math.PI/2;return g})
 // Range
 w.box(6,1.0,3.0,p.iron,[0,.35,-.55],undefined,.06);w.box(6,.08,3.1,p.steel,[0,.88,-.55],undefined,.03);const face=w.box(6,.42,.10,p.steel,[0,.60,.98],undefined,.03);face.receiveShadow=true;const bar=w.cyl(.035,.035,5.6,p.polish,[0,.24,1.16],undefined,12);bar.rotation.z=Math.PI/2
 for(let i=0;i<4;i++){const x=-1.05+i*.7,k=w.cyl(.115,.125,.12,p.black,[x,.62,1.09],undefined,28);k.rotation.x=Math.PI/2;w.box(.022,.10,.02,w.mat(0xffffff,{glow:.4}),[x+(i===1?.03:0),.66,1.155],undefined,.006).rotation.z=i===1?-.8:0;w.torus(.15,.010,p.copper,[x,.62,1.035]);}
 burner(w,p,0,.93,-.35,.66);w.lamp(0x4aa0ff,.5,[0,1.06,-.3],1.6);for(let i=0;i<4;i++){const b=w.box(1.95,.06,.075,p.iron,[0,1.13,-.35],undefined,.02);b.rotation.y=i*Math.PI/4}const grate=w.torus(.98,.04,p.iron,[0,1.12,-.35]);grate.rotation.x=Math.PI/2
 // The pan and everything in flight
 const g=w.group(w.scene,0,1.24,-.35),yaw=w.group(g);yaw.rotation.y=.62;pan(w,p,1.0,yaw,1.15)
 const kinds:[THREE.BufferGeometry,THREE.Material,number,number][]=[[floret(w),p.leaf,7,.21],[prawn(w),w.mat(0xffffff,{vertexColors:true,roughness:.32,clearcoat:.5}),7,.30],[wedge(w),w.mat(0xffffff,{vertexColors:true,roughness:.2,clearcoat:.8}),8,.15],[loft(w,14,8,u=>[Math.sin((u-.5)*1.6)*.42,Math.cos((u-.5)*1.6)*.42-.35,0],(u,a)=>[Math.cos(a)*.035,Math.sin(a)*.11],()=>rgb(0xffb81f)),w.mat(0xffffff,{vertexColors:true,roughness:.28,clearcoat:.7}),11,.52],[basil(w),p.leaf,7,.26]]
 const flock=kinds.map(([geo,m,n,s],k)=>{const seeds=Array.from({length:n},(_,i)=>{const a=w.rand()*TAU,r=Math.sqrt(w.rand())*.62;return{x:Math.cos(a)*r,z:Math.sin(a)*r,h:.75+1.35*((i+.5)/n*.7+w.rand()*.3)+(k===4?.25:0),d:w.rand()*.07,sx:w.rand()*TAU,sy:w.rand()*TAU,q:(w.rand()-.5)*9,o:w.rand(),s:s*(.85+w.rand()*.3)}});const mesh=w.scatter(n,geo,m,()=>{});return{mesh,seeds}})
 const drops=w.scatter(26,new THREE.SphereGeometry(.018,8,6),w.mat(0xffc878,{roughness:.05,clearcoat:1,glow:.6}),()=>{}),ds=Array.from({length:26},()=>({a:w.rand()*TAU,r:.3+w.rand()*.75,h:.5+w.rand()*1.7,d:w.rand()*.1}))
 const k1=fire(w,[-.12,1.40,-.95],2.5,3.0,1.35,1),k2=fire(w,[.52,1.40,-.80],1.3,2.0,1.0,6),k3=fire(w,[-.62,1.40,-.60],1.0,1.5,.8,11),blaze=w.lamp(0xff7a28,16,[0,2.3,-1.0],5)
 // Mise en place on the near board
 w.box(7,.3,2.2,p.steel,[0,-.17,2.25],undefined,.05);w.box(2.05,.13,1.0,p.maple,[-.04,.05,1.92],undefined,.05);w.contact(-.04,1.92,1.3,.75,.5,-.012);const kn=knife(w,p,w.scene,1.0);kn.position.set(.18,.135,2.12);kn.rotation.set(-Math.PI/2+.02,0,.07);kn.scale.setScalar(.80)
 const tm=tomato(w),red=w.mat(0xffffff,{vertexColors:true,roughness:.15,clearcoat:1,clearcoatRoughness:.06});for(const [x,z,s,r] of [[-.72,1.90,.27,.2],[-.30,1.72,.24,1.4]] as const){const t=w.add(tm,red,[x,.115+s*.84,z]);t.scale.setScalar(s);t.rotation.set(.12,r,-.1);const cal=new THREE.ConeGeometry(.16,.95,4);cal.scale(1,1,.25);cal.translate(0,.46,0);w.scatter(5,cal,w.mat(0x4c8b34,{roughness:.6}),(o,i)=>{o.position.set(x,.115+s*1.62,z);o.rotation.set(0,i/5*TAU+r,1.75,'YXZ');o.scale.setScalar(s*.75)});w.contact(x,z,s*1.35,s*1.2,.55,.118)}
 const bg=basil(w);w.scatter(9,bg,p.leaf,(o,i)=>{const a=i*2.4;o.position.set(.42+Math.cos(a)*.05,.13+i*.018,1.80+Math.sin(a)*.05);o.rotation.set(-.25-.07*i,a,0,'YXZ');o.scale.setScalar(.42-.022*i)});const gar=sculpt(w,30,20,(x,y,z)=>{const a=Math.atan2(z,x),l=Math.hypot(x,z);return[(.92+.07*Math.abs(Math.cos(a*3.5))*l)*(y>.6?1+.9*(y-.6)*smooth(.55,.1,l):1),mixRGB(rgb(0xf6efe4),rgb(0xc7a3b4),smooth(.6,1,Math.abs(Math.cos(a*7)))*.45)]});const gl=w.add(gar,w.mat(0xffffff,{vertexColors:true,roughness:.5,sheen:.4}),[.80,.27,1.78]);gl.scale.setScalar(.17);w.contact(.80,1.78,.24,.2,.5,.118)
 w.steam([.1,1.9,.2],1.9,2.6,0xe8f2ff,.22,.4);w.motes(46,{box:[1.8,3.2,1.2],center:[0,3.0,-.5],size:.05,color:0xff8a30,power:7,flow:[.08,.95,0],wobble:.22});w.motes(40,{box:[3.2,4,2],center:[0,3,1],size:.022,color:0xd6e8ff,power:.8,flow:[.02,.04,0]})
 const T=2.6,o=new THREE.Object3D(),v=new THREE.Vector3()
 return(t:number)=>{
  // Scoop, flick, hang, catch.
  const c=fract(t/T),wind=smooth(0,.12,c)*(1-smooth(.12,.24,c)),flick=smooth(.13,.24,c)*(1-smooth(.26,.55,c)),land=Math.exp(-(((c-.80)/.05)**2));g.position.set(0,1.24+.16*flick+.05*wind-.06*land,-.35+.10*wind);g.rotation.x=.10*wind-.20*flick;g.rotation.z=.05*flick
  flock.forEach(({mesh,seeds},k)=>{seeds.forEach((s,i)=>{const a=clamp((c-.17-s.d)/(.60+s.h*.02)),air=a>0&&a<1,h=air?4*a*(1-a)*s.h:0,e=air?1:0,spin=smooth(0,1,a)*TAU*Math.round(1+s.o*2);const y=.13+.10*s.o+(k===1?.05:0);v.set(s.x*(1+.32*Math.sin(Math.PI*a)*e),y,s.z*.86);if(!air)v.applyEuler(g.rotation);o.position.set(v.x+g.position.x*(1-e),v.y+(air?1.24+h:g.position.y),v.z+(-.35)-.30*Math.sin(Math.PI*a)*e);o.rotation.set(k===4?-.4+spin:s.sx+spin,s.sy+(k===1?0:s.q*.1),s.q*.05+spin*.5);o.scale.setScalar(s.s);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.instanceMatrix.needsUpdate=true})
  ds.forEach((s,i)=>{const a=clamp((c-.19-s.d)/.5);o.position.set(Math.cos(s.a)*s.r*(.7+.5*a),1.36+4*a*(1-a)*s.h,-.35+Math.sin(s.a)*s.r*.7*(.7+.5*a));o.rotation.set(0,0,0);o.scale.setScalar(a>0&&a<1?.6+.6*Math.sin(i):.001);o.updateMatrix();drops.setMatrixAt(i,o.matrix)});drops.instanceMatrix.needsUpdate=true
  const burst=smooth(.18,.40,c)*(1-smooth(.62,.98,c));k1.value=.42+.56*burst+.03*Math.sin(t*9);k2.value=.40+.55*burst+.05*Math.sin(t*11+1);k3.value=.38+.52*burst+.06*Math.sin(t*10+3);blaze.intensity=3+6*burst+1.6*Math.sin(t*13)+1.1*Math.sin(t*21.7);hung.forEach((h,i)=>{h.rotation.z=.028*Math.sin(t*1.3+i*1.7)})
 }
}
/** Wide: the pass at eight o'clock. Heat lamps, plates, a pot on the boil and a knife that never stops. */
function pass(w:World){
 const p=palette(w),glaze=w.mat(0xffffff,{map:zellige(w,54,11),roughness:.42,clearcoat:.3,clearcoatRoughness:.4});const wall=w.add(new THREE.PlaneGeometry(22,4.5),glaze,[0,1.6,-2.0]);wall.castShadow=false;w.box(22,.24,3.3,p.steel,[0,-.12,.15],undefined,.05)
 w.box(22,.07,.6,p.steel,[0,1.74,-1.7],undefined,.02);const rail=w.cyl(.022,.022,22,p.polish,[0,1.58,-1.36],undefined,10);rail.rotation.z=Math.PI/2
 // Stacked plates and pots on the shelf
 for(const [x,n] of [[-1.2,9],[-.35,6],[3.0,8]] as const)w.scatter(n,new THREE.CylinderGeometry(.30,.20,.035,w.seg(30)),p.china,(o,i)=>{o.position.set(x,1.80+i*.036,-1.68)})
 const hang=Array.from({length:7},(_,i)=>{const x=[-4.6,-1.75,-1.35,-.95,2.45,2.85,4.75][i]!,g=w.group(w.scene,x,1.56,-1.34),s=i%3;w.box(.035,.55,.014,p.polish,[0,-.28,0],g,.006);if(i===0||i===6){const c=w.lathe([[.001,0],[.26,0],[.31,.12],[.33,.13],[.28,.02],[.001,.02]],p.copper,[0,-.78,-.05],g);c.rotation.x=Math.PI/2}else if(s===0)w.lathe([[.001,-.09],[.07,-.07],[.10,0],[.09,0],[.06,-.06],[.001,-.075]],p.polish,[0,-.56,.04],g);else if(s===1){const h=new THREE.Shape();h.absellipse(0,0,.075,.13,0,TAU);w.extrude(h,.012,p.polish,[0,-.66,0],g,.004)}else for(let k=0;k<5;k++){const r=w.torus(.075,.006,p.polish,[0,-.66,0],g);r.scale.y=1.7;r.rotation.y=k/5*Math.PI}return g})
 // Range with stockpot and saucepan
 w.box(3.5,.10,2.0,p.iron,[-3.35,.05,-.15],undefined,.03);const R:readonly [number,number][]=[[-4.05,.52],[-2.62,.42]];for(const [x,r] of R){burner(w,p,x,.10,-.15,r*.95);for(let i=0;i<3;i++){const b=w.box(r*2.5,.04,.05,p.iron,[x,.27,-.15],undefined,.015);b.rotation.y=i*Math.PI/3}}w.lamp(0x4aa0ff,.5,[-3.35,.4,.1],2.0)
 w.lathe([[.001,0],[.50,0],[.53,.04],[.53,.82],[.55,.85],[.50,.85],[.49,.06],[.001,.05]],p.polish,[-4.05,.29,-.15]);for(const s of [-1,1])w.tube([[s*.52-4.05,.92,-.05],[s*.66-4.05,.94,-.05],[s*.66-4.05,.94,-.25],[s*.52-4.05,.92,-.25]],.025,p.polish);const lid=w.group(w.scene,-4.05,1.15,-.15);w.lathe([[.56,0],[.54,.03],[.30,.10],[.001,.13]],p.polish,[0,0,0],lid);w.ball(.055,p.black,[0,.18,0],lid,14)
 const sp=w.group(w.scene,-2.62,.29,-.15);w.lathe([[.001,0],[.42,0],[.44,.04],[.44,.36],[.455,.38],[.42,.38],[.41,.05],[.001,.05]],p.copper,[0,0,0],sp);const h=w.tube([[.42,.30,.06],[.75,.36,.3],[1.12,.38,.62]],.035,p.iron,sp);h.castShadow=true;const sauce=w.add(new THREE.CircleGeometry(.415,w.seg(36)),w.mat(0xc7391c,{roughness:.12,clearcoat:1}),[0,.30,0],sp,[-Math.PI/2,0,0]);const bub=w.scatter(12,new THREE.SphereGeometry(.05,10,6),w.mat(0xd9502a,{roughness:.1,clearcoat:1}),()=>{},sp),bs=Array.from({length:12},()=>[w.rand()*TAU,Math.sqrt(w.rand())*.34,w.rand()])
 // Three finished plates under copper heat lamps
 const X=[-.95,.42,1.79],lampM=w.mat(0xffb060,{glow:8}),hoods:THREE.Object3D[]=[];X.forEach((x,i)=>{const g=w.group(w.scene,x,2.16,.05);hoods.push(g);w.lathe([[.33,-.44],[.31,-.41],[.24,-.18],[.08,-.06],[.05,.02],[.001,.03]],p.copper,[0,0,0],g);w.lathe([[.30,-.42],[.22,-.19],[.06,-.08]],w.mat(0xffd8a0,{side:THREE.BackSide,glow:1.1}),[0,0,0],g);w.ball(.09,lampM,[0,-.32,0],g,18);w.cyl(.01,.01,1,p.black,[0,.5,0],g,6);const b=w.beam(0xffa04e,.42,.28,.66,1.6,[x,.92,.05]);b.renderOrder=4;w.lathe([[.001,.02],[.30,.02],[.36,.04],[.60,.10],[.61,.115],[.58,.115],[.36,.06],[.001,.045]],p.china,[x,0,.35]);w.contact(x,.35,.78,.66,.5,.008)});w.lamp(0xff9a45,9,[-.3,1.55,.35],4);w.lamp(0xff9a45,9,[1.4,1.55,.35],4)
 // Plate 1: sliced sirloin and asparagus
 const meat=sculpt(w,26,18,(x,y,z)=>{const e=smooth(.78,.97,Math.hypot(x,y));return[1,mixRGB(mixRGB(rgb(0xb4384a),rgb(0xd9737a),.5+.5*noise(x*4,y*9,3)),rgb(0x4a2214),e)]});w.scatter(6,meat,w.mat(0xffffff,{vertexColors:true,roughness:.38,clearcoat:.4}),(o,i)=>{o.position.set(X[0]!-.26+i*.085,.185,.30+.015*i);o.scale.set(.135,.10,.034);o.rotation.set(-.55,-.62,.10,'YXZ')});w.scatter(6,loft(w,24,8,u=>[u*.62-.31,0,0],(u,a)=>{const r=.022+.012*smooth(.7,.86,u)*(1-smooth(.92,1,u));return[Math.cos(a)*r,Math.sin(a)*r]},u=>mixRGB(rgb(0xa7c86c),rgb(0x3f7d33),smooth(.3,.9,u))),p.leaf,(o,i)=>{o.position.set(X[0]!+.02+(i%3)*.02,.095+(i>2?.04:0),.52+(i%3)*.05);o.rotation.set(0,.22+(w.rand()-.5)*.2,0)})
 // Plate 2: prawns on saffron rice
 const rice=sculpt(w,44,26,(x,y,z)=>{const n=noise(x*17,z*17+y*13,6);return[1+.07*n,mixRGB(rgb(0xf2b838),rgb(0xffe08a),.5+.5*n)]});const rc=w.add(rice,w.mat(0xffffff,{vertexColors:true,roughness:.5}),[X[1]!,.10,.35]);rc.scale.set(.30,.16,.27);w.scatter(4,prawn(w),w.mat(0xffffff,{vertexColors:true,roughness:.3,clearcoat:.6}),(o,i)=>{const a=i/4*TAU+.5;o.position.set(X[1]!+Math.cos(a)*.14,.27,.35+Math.sin(a)*.12);o.scale.setScalar(.20);o.rotation.set(-.9,-a,.3)});const bg=basil(w);w.scatter(3,bg,p.leaf,(o,i)=>{o.position.set(X[1]!,.30,.36);o.rotation.set(-.7,i/3*TAU,0,'YXZ');o.scale.setScalar(.20)})
 // Plate 3: tomato, mozzarella, basil
 const slice=new THREE.CylinderGeometry(.15,.15,.045,w.seg(28));w.scatter(7,slice,w.mat(0xffffff,{roughness:.22,clearcoat:.7}),(o,i)=>{const a=i/7*TAU;o.position.set(X[2]!+Math.cos(a)*.22,.115+.02*(i%2),.35+Math.sin(a)*.20);o.rotation.set(.22*Math.sin(a),-a,-.30,'YXZ');return i%2?0xd4281b:0xfff6ea});w.scatter(8,bg,p.leaf,(o,i)=>{const a=i*2.4;o.position.set(X[2]!+Math.cos(a)*.1,.17,.35+Math.sin(a)*.09);o.rotation.set(-.55,a,0,'YXZ');o.scale.setScalar(.19)})
 // Prep board: knife rocking through a carrot
 w.box(2.05,.11,1.15,p.maple,[3.72,.055,.36],undefined,.04);w.contact(3.72,.36,1.3,.85,.5,.008);const coin=new THREE.CylinderGeometry(.10,.10,.035,w.seg(22)),orange=w.mat(0xf07a1c,{roughness:.35,clearcoat:.4});w.scatter(11,coin,orange,(o,i)=>{o.position.set(2.96+i*.062+(w.rand()-.5)*.02,.175,.55+(w.rand()-.5)*.05);o.rotation.set(0,0,Math.PI/2-.55+(w.rand()-.5)*.15);const k=.85+w.rand()*.2;return new THREE.Color(k,k,k)})
 const car=w.add(loft(w,40,16,u=>[u*.95,0,0],(u,a)=>{const r=.105*Math.pow(1-u,.35)*smooth(-.02,.02,u)*(1+.03*Math.sin(u*60))+.004;return[Math.cos(a)*r,Math.sin(a)*r]},(u)=>mixRGB(rgb(0xf0781a),rgb(0xb8500e),.35*(.5+.5*Math.sin(u*60)))),w.mat(0xffffff,{vertexColors:true,roughness:.42,clearcoat:.3}),[3.72,.21,.55]);car.rotation.y=.04
 const blade=w.group(w.scene,3.68,.26,.16);blade.rotation.order='YXZ';blade.rotation.y=Math.PI/2+.02;knife(w,p,blade,1.0).position.set(.42,0,0)
 const tm=tomato(w,.7);for(const [x,z,s] of [[4.35,.02,.20],[4.02,-.12,.17]] as const){const t=w.add(tm,w.mat(0xffffff,{vertexColors:true,roughness:.15,clearcoat:1}),[x,.11+s*.84,z]);t.scale.setScalar(s)}
 const tm2=w.scatter(5,floret(w),p.leaf,(o,i)=>{o.position.set(4.28+(i%2)*.18,.20,.42+Math.floor(i/2)*.14);o.scale.setScalar(.13);o.rotation.y=i})
 // Order slips clipped along the shelf
 const slip=w.paint(48,72,(u,v)=>{const l=fract(v*9),n=Math.floor(v*9);return n>0&&n<8&&l>.35&&l<.62&&u>.14&&u<.4+.45*hash(n,2,2)?rgb(0x55606a):rgb(0xfdf8ea)}),slips=[.1,.75,1.4,3.75,4.2].map((x,i)=>{const g=w.group(w.scene,x,1.72,-1.37);const m=w.add(new THREE.PlaneGeometry(.32,.46),w.mat(0xffffff,{map:slip,roughness:.9,side:THREE.DoubleSide}),[0,-.24,.02],g);m.rotation.z=(i%2-.5)*.06;return g})
 w.steam([-4.0,1.2,0],1.3,1.4,0xffffff,.5,.6);w.steam([-2.6,.62,0],.9,1.2,0xffe2d6,.4,.45);for(const x of X)w.steam([x,.2,.4],.7,.9,0xfff0dc,.3);w.motes(60,{box:[12,2.4,2],center:[0,1.2,.4],size:.02,color:0xffd0a0,flow:[.03,.05,0]});const o=new THREE.Object3D()
 return(t:number)=>{const j=smooth(.35,.95,Math.sin(t*.9)*.5+.5);lid.position.y=1.15+.018*j*Math.abs(Math.sin(t*17));lid.rotation.z=.03*j*Math.sin(t*15);const c=fract(t*1.35);blade.rotation.x=0;blade.rotation.z=0;blade.position.y=.27+.17*(1-Math.pow(Math.sin(Math.PI*c),2));blade.children[0]!.rotation.z=-.13*(1-Math.pow(Math.sin(Math.PI*c),2));blade.position.x=3.70+.012*Math.sin(t*.8);hang.forEach((g,i)=>{g.rotation.z=.03*Math.sin(t*1.2+i*1.3)});slips.forEach((g,i)=>{g.rotation.x=.10*Math.sin(t*1.6+i*1.1)});hoods.forEach((g,i)=>{g.rotation.z=.012*Math.sin(t*.8+i)});sauce.position.y=.30+.004*Math.sin(t*5);bs.forEach(([a,r,s],i)=>{const k=fract(t*.7+s!);o.position.set(Math.cos(a!)*r!,.295,Math.sin(a!)*r!);o.scale.setScalar(Math.max(.001,Math.sin(Math.PI*k)*(k<.9?1:0)));o.updateMatrix();bub.setMatrixAt(i,o.matrix)});bub.instanceMatrix.needsUpdate=true;tm2.rotation.y=0}
}
export default {
 kind:'theme',id:'chef',title:'Chef',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,hero):createWorld(ctx,{...look,camera:{pos:[0,2.15,8.6],target:[0,.93,0],fov:17,drift:.3},sun:{...look.sun,area:7,power:3.2},exposure:1.15,tilt:.2},pass)
} satisfies ThemeAsset
