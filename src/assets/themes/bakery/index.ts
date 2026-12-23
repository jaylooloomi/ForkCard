import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3, type MatOptions } from '../../kit/world.ts'
import { clamp, fbm, smooth, mix, mixRGB, ramp, rgb, noise, hash, TAU, type RGB } from '../../kit/noise.ts'

const look:Look={
 shape:'round',frame:{color:0x4a4038,metal:.9,rough:.42},
 sky:{top:0x9fc0e0,horizon:0xe6ecf2,ground:0x8b7a6a,power:1.0},fog:{color:0xb9c3cf,near:11,far:30},
 sun:{dir:[-1.5,1.35,1.25],color:0xffe3c2,power:3.3,area:4.6},ambient:.72,
 camera:{pos:[0,3.05,9.2],target:[0,1.92,0],fov:35,drift:.26},
 exposure:.98,bloom:.6,tilt:.25,focusY:.3,shadowTint:0x74809a,lightTint:0x8a8272,saturation:1.12
}
type K=(color:number,o?:MatOptions)=>THREE.MeshPhysicalMaterial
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
/** Clear glass as the eye reads it: almost nothing face-on, bright at the rim, with soft-box streaks. */
const clear=(color=0xffffff,k=1,body=.05)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(color)},k:{value:k},b:{value:body}},vertexShader:'varying vec3 n,e;void main(){vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec3 n,e;uniform vec3 c;uniform float k,b;void main(){vec3 m=normalize(n);m*=sign(dot(m,e));vec3 r=reflect(-e,m);float f=pow(1.-abs(dot(m,e)),2.6),s=smoothstep(.10,.03,abs(r.x+.52))*smoothstep(-.1,.2,r.y)*smoothstep(.95,.6,r.y),q=smoothstep(.05,.0,abs(r.x-.66))*smoothstep(-.4,.1,r.y)*.5;gl_FragColor=vec4(c*(.55*f+2.2*s+1.2*q+b)*k,clamp(b+.55*f+.8*s+.4*q,0.,1.));}'})
const CRUST=[rgb(0xf6c47a),rgb(0xdb9a4a),rgb(0xb8692a),rgb(0x7c3d17)]
const crust=(w:World,o:MatOptions={})=>w.mat(0xffffff,{vertexColors:true,roughness:.62,grain:'plaster',grainScale:3,grainDepth:.5,...o})
/** Country boule: banneton flour rings, one opened ear and a scored wheat stalk either side. */
const bouleGeometry=(w:World,q=1)=>sculpt(w,Math.round(120*q),Math.round(84*q),(x,y,z)=>{
 const len=Math.hypot(x,z),top=smooth(.05,.4,y),s=x-.20*Math.sin(z*2.2),d=Math.abs(s),cut=top*smooth(.80,.62,Math.abs(z)),open=smooth(.135,.07,d)*cut,ear=Math.exp(-(((d-.16)/.035)**2))*cut,side=smooth(.24,.32,d)*smooth(.80,.66,len)*top
 const leaf=side*smooth(.34,.10,Math.abs((((z*4.6+d*4.2)%1)+1)%1-.5)),rings=.5+.5*Math.sin(len*44+fbm(x*3,z*3,2,4)),lump=fbm(x*3,z*3+y*2,4,8)
 let c=ramp(CRUST,.42+lump*.42+(1-y)*.18);c=mixRGB(c,rgb(0xfbeed6),clamp((.18+rings*.72)*top*(1-open)*smooth(-.35,.25,noise(x*3,z*3,6))));c=mixRGB(c,rgb(0x6b3212),ear*.75);c=mixRGB(c,mixRGB(rgb(0xf3d29a),rgb(0xd9a055),.5+.5*noise(x*16,z*16,3)),open*.95);c=mixRGB(c,rgb(0xf0cd96),leaf*.9)
 return[(1+lump*.035-open*.055+ear*.045-leaf*.018+rings*.004*top)*(y<-.1?.98:1)*mix(1,.78,smooth(.1,1,Math.abs(y))),c]})
/** Rolled croissant: seven overlapping turns, dark at each lip, buttery in between. */
const croissantGeometry=(w:World,q=1)=>{const turns=7,turn=(u:number,a:number)=>{const v=u<.5?u:1-u;return((v+.012*Math.sin(a+.6))*turns+.5)%1}
 return loft(w,Math.round(98*q),Math.round(18*q),u=>{const a=(u-.5)*3.5;return[Math.sin(a)*.42,.15+.02*Math.sin(u*TAU),-Math.cos(a)*.42+.2]},(u,a)=>{const f=turn(u,a),r=.034+.205*Math.pow(Math.max(0,Math.sin(Math.PI*clamp(u*.96+.02))),.8)*(.84+.24*Math.pow(f,.7)-(f>.94?(f-.94)*3:0));return[Math.cos(a)*r,Math.sin(a)*r*.86]},(u,a)=>{const f=turn(u,a),st=.5+.5*Math.sin(a*9+u*30);return ramp(CRUST,.10+.50*smooth(.62,.98,f)+.13*st*f+.16*(1-Math.sin(Math.PI*u))+.06*clamp(-Math.sin(a)))})}
const baguetteGeometry=(w:World,L=1.9,q=1)=>loft(w,Math.round(80*q),Math.round(18*q),u=>[0,(u-.5)*L,0],(u,a)=>{const r=.135*Math.pow(Math.sin(Math.PI*clamp(u*.94+.03)),.34),f=((u*5.2+Math.sin(a)*.34)%1+1)%1,t=smooth(.1,.8,Math.cos(a)),k=t*smooth(.24,.10,Math.abs(f-.5));return[Math.cos(a)*r*(1-k*.10),Math.sin(a)*r]},(u,a)=>{const f=((u*5.2+Math.sin(a)*.34)%1+1)%1,t=smooth(.1,.8,Math.cos(a)),d=Math.abs(f-.5);return mixRGB(mixRGB(ramp(CRUST,.34+.35*fbm(u*9,a*1.3,3,2)+.2*(1-Math.cos(a))*.5),rgb(0x6d3414),t*Math.exp(-(((d-.24)/.05)**2))*.7),rgb(0xf8e3b8),t*smooth(.22,.12,d)*.95)})
/** Willow basket: alternating over-under weave pressed into the wall itself. */
function basket(w:World,pos:V3,r0:number,r1:number,h:number){
 const willow=w.mat(0xffffff,{vertexColors:true,roughness:.7,side:THREE.DoubleSide}),rows=9,stakes=22,g=w.group(w.scene,...pos)
 w.add(loft(w,rows*7,stakes*8,u=>[0,u*h,0],(u,a)=>{const k=Math.sin(u*rows*Math.PI),s=Math.floor(u*rows)%2?1:-1,r=mix(r0,r1,Math.sin(u*1.4))+.026*Math.abs(k)+.02*s*Math.sin(a*stakes)*Math.abs(k);return[Math.cos(a)*r,Math.sin(a)*r]},(u,a)=>{const k=Math.abs(Math.sin(u*rows*Math.PI)),s=Math.floor(u*rows)%2?1:-1;return mixRGB(rgb(0x5a3517),rgb(0xc99355),clamp(.25+.6*k+.28*s*Math.sin(a*stakes)*k))}),willow,[0,0,0],g)
 w.scatter(40,new THREE.CapsuleGeometry(.03,.14,3,8),w.mat(0xb9814a,{roughness:.6}),(o,i)=>{const a=i/40*TAU;o.position.set(Math.cos(a)*r1*1.02,h+.01,Math.sin(a)*r1*1.02);o.rotation.set(Math.PI/2-.5,0,a,'ZXY');o.rotation.set(.55,-a,Math.PI/2,'YXZ')},g);w.contact(pos[0],pos[2],r0*1.6,r0*1.5,.6,pos[1]+.008);return g
}
const linen=(w:World)=>w.paint(128,128,(u,v)=>{const s=(x:number)=>Math.max(smooth(.02,.01,Math.abs(x-.14)),smooth(.012,.005,Math.abs(x-.19)),smooth(.02,.01,Math.abs(x-.86)),smooth(.012,.005,Math.abs(x-.81))),k=.5+.5*Math.sin(u*400)*Math.sin(v*400);return mixRGB(mixRGB(rgb(0xf5efe3),rgb(0xe4dccb),k*.4),rgb(0x4d74a0),Math.max(s(u),s(v))*.85)})
const tiles=(w:World,nx:number,ny:number)=>w.paint(256,256,(u,v)=>{const x=u*nx,y=v*ny,fx=x%1,fy=y%1,e=Math.min(fx,1-fx,fy,1-fy),r=Math.hypot(fx-.5,fy-.5),a=Math.atan2(fy-.5,fx-.5),id=hash(Math.floor(x),Math.floor(y),3),k=Math.max(smooth(.05,.0,Math.abs(r-.26-.08*Math.cos(a*4))),smooth(.09,.05,r),smooth(.62,.70,r));return mixRGB(mixRGB(mixRGB(rgb(0xf3f1ea),rgb(0xe0e4e6),id),rgb(0x3a65a0),k*.88),rgb(0xb9b4a8),smooth(.035,.012,e))})
/** Hero: first loaves of the day. The oven burns behind, dawn comes cool from the left. */
function hero(w:World){
 const white=w.mat(0xe9e6df,{roughness:.95,grain:'plaster',grainScale:2}),oak=w.mat(0xb98a5c,{roughness:.6,grain:'wood',grainScale:1,grainDepth:.35}),dark=w.mat(0x5a3b27,{roughness:.55,grain:'wood',grainScale:1,grainDepth:.3}),iron=w.mat(0x2b2927,{metalness:.7,roughness:.5}),brass=w.mat(0xd8a552,{metalness:1,roughness:.28})
 // Whitewashed oven breast with an arched mouth
 const wall=new THREE.Shape();wall.moveTo(-4,-1);wall.lineTo(4,-1);wall.lineTo(4,7);wall.lineTo(-4,7);wall.lineTo(-4,-1);const R=1.06,Y=2.62,Z=-2.1,hole=new THREE.Path();hole.moveTo(-R,Y);hole.lineTo(-R,Y+.38);hole.absarc(0,Y+.38,R,Math.PI,0,true);hole.lineTo(R,Y);hole.lineTo(-R,Y);wall.holes.push(hole);w.extrude(wall,.5,white,[0,0,Z-.5],undefined,.03)
 const brick=new THREE.BoxGeometry(.225,.34,.62);w.scatter(17,brick,w.mat(0xffffff,{roughness:.9,grain:'stone',grainScale:1}),(o,i)=>{const a=(i+.5)/17*Math.PI;o.position.set(Math.cos(a)*(R+.17),Y+.38+Math.sin(a)*(R+.17),Z-.22);o.rotation.z=a-Math.PI/2;return new THREE.Color([0xb5673f,0xa65532,0xc27a4c,0x9a4b2f][i%4]!)})
 w.scatter(6,brick,w.mat(0xffffff,{roughness:.9,grain:'stone',grainScale:1}),(o,i)=>{o.position.set((i%2?1:-1)*(R+.17),Y+.01+.13*Math.floor(i/2)*1.0,Z-.22);o.scale.set(1.5,.36,1);return new THREE.Color([0xb5673f,0xa65532,0xc27a4c][i%3]!)})
 w.box(3.1,.16,.86,w.mat(0x8f8a84,{roughness:.7,grain:'stone',grainScale:2}),[0,Y-.08,Z+.24],undefined,.04)
 const vault=w.add(new THREE.SphereGeometry(1.5,w.seg(32),w.seg(20)),w.mat(0x6e3a22,{side:THREE.BackSide,roughness:1,grain:'stone',grainScale:3,glow:.10,emissive:0xff6a1c}),[0,Y+.25,Z-1.5]);vault.castShadow=vault.receiveShadow=false;w.box(3,.1,3,w.mat(0x59422f,{roughness:1,grain:'stone'}),[0,Y-.06,Z-1.6])
 const glow=w.lamp(0xff7a2a,20,[-.35,Y+.75,Z-1.15],7),k1=fire(w,[-.55,Y-.02,Z-1.75],1.15,1.25,3.4,1),k2=fire(w,[-.15,Y-.02,Z-1.9],.9,.9,2.6,5);w.scatter(9,new THREE.CylinderGeometry(.06,.07,.8,8),w.mat(0x2a1710,{roughness:1,glow:.5,emissive:0xff3c08}),(o,i)=>{o.position.set(-.5+(w.rand()-.5)*.6,Y+.04+i*.014,Z-1.6+(w.rand()-.5)*.3);o.rotation.set(Math.PI/2,0,w.rand()*3)})
 const inside=w.add(bouleGeometry(w),crust(w),[.60,Y+.16,Z-1.15]);inside.scale.setScalar(.30)
 // Delft splash-back and hooks
 const band=w.add(new THREE.PlaneGeometry(7,1.75),w.mat(0xffffff,{map:tiles(w,14,3.5),roughness:.18,clearcoat:.8,clearcoatRoughness:.1}),[0,1.55,Z+.06]);band.castShadow=false;w.box(7,.09,.13,oak,[0,2.42,Z+.09]);w.box(7,.3,.34,dark,[0,5.35,Z+.2],undefined,.05)
 // Bench: floured board, boule, croissants, baguettes
 w.box(9,.4,5.2,oak,[0,-.2,.6],undefined,.05);const board=w.cyl(1.02,1.02,.12,dark,[-.12,.06,.75],undefined,56);board.scale.z=.86;w.contact(-.12,.75,1.35,1.15,.6)
 const boule=w.add(bouleGeometry(w),crust(w),[-.12,.60,.75]);boule.scale.set(.90,.66,.86);boule.rotation.order='YXZ';boule.rotation.set(.30,.55,0)
 const g=croissantGeometry(w),cr=crust(w,{roughness:.32,clearcoat:.55,clearcoatRoughness:.3});for(const [x,y,z,r,s] of [[-.72,.03,2.10,.45,.78],[.06,.03,2.28,-.35,.80],[-.33,.26,2.12,.05,.70]] as const){const m=w.add(g,cr,[x,y,z]);m.rotation.y=r;m.scale.setScalar(s);if(y<.1)w.contact(x,z+.02,.5*s*1.3,.42*s*1.3,.5,.012)}
 const cloth=w.add(new THREE.PlaneGeometry(2.1,1.3,30,20),w.mat(0xffffff,{map:linen(w),roughness:.95,side:THREE.DoubleSide,grain:'fabric',grainScale:3}),[-.35,.022,2.32],w.scene,[-Math.PI/2,0,.12]);{const p=cloth.geometry.getAttribute('position');for(let i=0;i<p.count;i++)p.setZ(i,.012+.022*Math.max(0,noise(p.getX(i)*3,p.getY(i)*3,5)));cloth.geometry.computeVertexNormals()}
 basket(w,[.94,0,-.35],.36,.46,.78);const bg=baguetteGeometry(w);w.scatter(5,bg,crust(w,{roughness:.5}),(o,i)=>{const q=[[-.18,-.10,.10,-.06],[.10,-.16,-.12,-.10],[.16,.10,-.17,.05],[-.12,.14,.14,.10],[0,0,-.02,0]][i]!;o.position.set(.94+q[0]!,1.12-(i%2)*.10,-.35+q[1]!);o.rotation.set(q[3]!,-1.57+[.35,-.5,-.2,.55,0][i]!,q[2]!)})
 // Peel sliding a fresh loaf from the sill
 const peel=w.group(w.scene,0,Y+.03,Z+.35),blade=new THREE.Shape();blade.absellipse(0,0,.46,.44,0,TAU);w.extrude(blade,.035,oak,[0,0,0],peel,.012).rotation.x=-Math.PI/2;const handle=w.cyl(.04,.045,3.2,oak,[0,.02,2.0],peel,14);handle.rotation.x=Math.PI/2;peel.rotation.order='YXZ';peel.rotation.y=.95;peel.rotation.x=-.02
 const loaf=w.add(bouleGeometry(w),crust(w),[0,.20,0],peel);loaf.scale.set(.36,.36,.34)
 // Rolling pin, wheat and flour
 const pin=w.group(w.scene,.86,.13,1.72);pin.rotation.y=.95;const roll=w.cyl(.12,.12,.80,oak,[0,0,0],pin,28);roll.rotation.z=Math.PI/2;for(const s of [-1,1]){const h=w.lathe([[.001,0],[.045,0],[.035,.06],[.055,.16],[.04,.23],[.001,.24]],dark,[s*.40,0,0],pin);h.rotation.z=-s*Math.PI/2}w.contact(.86,1.72,.42,.52,.5,.012)
 const ear=new THREE.SphereGeometry(.035,8,6);ear.scale(.7,1.7,.6);const wheat=w.group(w.scene,-1.30,4.78,Z+.42);w.scatter(9*14,ear,w.mat(0xe2b45c,{roughness:.55}),(o,i)=>{const s=Math.floor(i/14)-4,j=i%14,a=s*.10,y=-.62-j*.038;o.position.set(Math.sin(a)*-y*1.5+(j%2?.024:-.024),y+Math.abs(s)*.02,(s%2)*.05);o.rotation.z=a+(j%2?.5:-.5)+Math.PI},wheat);w.scatter(9,new THREE.CylinderGeometry(.008,.010,.75,5),w.mat(0xc99d4d),(o,i)=>{const a=(i-4)*.10;o.position.set(Math.sin(a)*.42,-.32,0);o.rotation.z=a},wheat);w.torus(.075,.022,w.mat(0x4d74a0),[0,-.16,0],wheat).rotation.x=Math.PI/2
 w.box(.42,.06,.06,brass,[1.12,4.86,Z+.24]);const ladle=w.group(w.scene,1.12,4.84,Z+.30);w.tube([[0,0,0],[.02,-.35,0],[0,-.72,.02]],.02,brass,ladle);w.lathe([[.001,-.16],[.12,-.12],[.17,0],[.16,.0],[.11,-.105],[.001,-.14]],brass,[0,-.80,.05],ladle)
 w.scatter(90,new THREE.SphereGeometry(.018,6,4),w.mat(0xfffaf0,{roughness:1}),o=>{const a=w.rand()*TAU,r=Math.sqrt(w.rand());o.position.set(.35+Math.cos(a)*r*1.1,.005,1.75+Math.sin(a)*r*.6);o.scale.set(.5+w.rand()*1.6,.35,.5+w.rand()*1.4)})
 w.steam([-.1,1.15,.7],1.5,1.7,0xfff6ea,.42,.3);w.motes(70,{box:[4,4.6,3.2],center:[-.2,2.3,.6],size:.03,color:0xfff2dc,power:1.0,flow:[.05,-.05,0]});w.motes(26,{box:[1.7,1.4,.8],center:[-.1,Y+.8,Z-.9],size:.045,color:0xff9040,power:6,flow:[.05,.5,.05],wobble:.1})
 return(t:number)=>{const c=t%10,s=smooth(.4,2.6,c)*(1-smooth(6.4,8.8,c));peel.position.set(-.10+.62*s,Y+.05+.015*Math.sin(s*Math.PI),Z-.62+1.02*s);loaf.rotation.y=.3+.12*s;const f=.85+.10*Math.sin(t*7.1)+.07*Math.sin(t*12.7+1)+.05*Math.sin(t*19.3);glow.intensity=20*f;k1.value=.92+.12*Math.sin(t*3.1);k2.value=.88+.14*Math.sin(t*4.3+2);wheat.rotation.z=.035*Math.sin(t*.9);ladle.rotation.z=.05*Math.sin(t*1.25+.6);roll.rotation.x=.25*Math.sin(t*.7)}
}
/** Wide: the shop counter as the street outside turns blue to gold. */
function shop(w:World){
 const oak=w.mat(0x9a6a42,{roughness:.55,grain:'wood',grainScale:2}),dark=w.mat(0x5a3b27,{roughness:.55,grain:'wood',grainScale:1,grainDepth:.3}),marble=w.mat(0xf0ede6,{roughness:.2,clearcoat:.6}),china=w.mat(0xf8f4ec,{roughness:.2,clearcoat:.9}),brass=w.mat(0xd8a552,{metalness:1,roughness:.26}),sage=w.mat(0x55789c,{roughness:.6,grain:'plaster',grainScale:3})
 w.box(24,.22,3.2,marble,[0,-.11,.2],undefined,.05);w.box(24,1.2,.2,sage,[0,-.8,1.6]);const back=w.add(new THREE.PlaneGeometry(26,4.4),w.mat(0xffffff,{map:tiles(w,52,8.8),roughness:.2,clearcoat:.7}),[0,1.6,-2.4]);back.castShadow=false;(back.material as THREE.MeshPhysicalMaterial).map!.wrapS=THREE.RepeatWrapping
 // Bread wall
 const bg=baguetteGeometry(w,1.2,.55),bo=bouleGeometry(w,.4);for(const y of [1.22,2.05])w.box(11.4,.08,.7,oak,[-2.6,y,-2.05],undefined,.02);for(let i=0;i<5;i++)w.box(.08,3,.66,dark,[-7.6+i*2.6,1.4,-2.1],undefined,.02)
 w.scatter(7,bo,crust(w),(o,i)=>{o.position.set(-4.75+i*.82+(i>2?.25:0)+(i>5?.3:0),1.46,-1.98);o.scale.set(.33,.30,.31);o.rotation.y=i*1.3});w.scatter(15,bg,crust(w),(o,i)=>{const b=Math.floor(i/5),j=i%5;o.position.set(-4.55+b*2.6+j*.30,.58-(j%2)*.03,-2.05+(j%2)*.14);o.rotation.set(-.14,w.rand()*1.0-2.07,-.20+(w.rand()-.5)*.16);o.scale.setScalar(.92+w.rand()*.14);const k=.9+w.rand()*.2;return new THREE.Color(k,k*.98,k*.95)})
 // Crates of rolls and flour sacks between the baguette bays
 for(let b=0;b<3;b++){const x=-2.85+b*2.6;w.box(.86,.34,.5,oak,[x,.22,-1.95],undefined,.02);w.scatter(7,bo,crust(w),(o,i)=>{o.position.set(x-.28+(i%4)*.19+(i>3?.09:0),.44+(i>3?.11:0),-1.86+(i%2)*.06);o.scale.setScalar(.125);o.rotation.y=w.rand()*TAU})}
 // Dawn window
 const t0=w.paint(256,128,(u,v)=>{let c=ramp([rgb(0xffcf9a),rgb(0xf6b9a0),rgb(0x9fb3d4),rgb(0x6f93c4)],v*1.05+.10*fbm(u*4,v*3,4,2));for(let i=0;i<6;i++){const b=.06+.18*i,h=.36+.20*hash(i,4,4),d=Math.abs(u-b);if(d<.095&&v<h+Math.max(0,.10-d*1.2)){c=mixRGB(rgb([0x8c7f92,0xa28a90,0x7d7a94][i%3]!),rgb(0xe0b59a),v*.5);const x=((u-b+.095)/.19*3)%1,y=(v*7)%1;if(v<h-.04&&x>.3&&x<.7&&y>.25&&y<.8)c=hash(i,Math.floor((u-b+.095)/.19*3),Math.floor(v*7))>.6?rgb(0xffd88a):rgb(0x59597a)}}return c})
 const win=w.add(new THREE.PlaneGeometry(4.3,2.1),w.mat(0xffffff,{map:t0,emissiveMap:t0,emissive:0xffffff,glow:1.25}),[5.5,1.55,-2.3]);win.castShadow=false;for(let i=0;i<4;i++)w.box(.09,2.2,.14,china,[3.35+i*1.433,1.55,-2.2],undefined,.02);for(const y of [.5,1.7,2.6])w.box(4.4,.09,.14,china,[5.5,y,-2.2],undefined,.02)
 const sway:THREE.Object3D[]=[];for(const x of [-3.2,.1,3.1]){const g=w.group(w.scene,x,2.02,-.7);sway.push(g);w.lathe([[.42,0],[.40,.03],[.30,.17],[.10,.27],[.06,.33],[.001,.34]],china,[0,0,0],g);w.ball(.09,w.mat(0xffd9a0,{glow:7}),[0,.05,0],g,16);w.lamp(0xffc98c,5,[x,1.85,-.5],5)}
 // Baguette basket
 basket(w,[-4.25,0,-.05],.40,.50,.62);w.scatter(8,bg,crust(w,{roughness:.5}),(o,i)=>{const a=i/7*TAU,k=i===7?0:.22;o.position.set(-4.25+Math.cos(a)*k,.92-(i%3)*.07,-.05+Math.sin(a)*k);o.rotation.set(Math.sin(a)*.18,-1.57+(i%3-1)*.4,-Math.cos(a)*.18)})
 // Croissants on a copper tray
 const tray=w.box(1.9,.05,1.0,w.mat(0xc98254,{metalness:1,roughness:.3}),[-2.55,.04,.45],undefined,.02);tray.rotation.y=.03;w.contact(-2.55,.45,1.2,.75,.5,.01);w.scatter(9,croissantGeometry(w,.6),crust(w,{roughness:.32,clearcoat:.55,clearcoatRoughness:.3}),(o,i)=>{const top=i>6;o.position.set(top?-2.85+(i-7)*.6:-3.22+(i%4)*.46+(i>3?.2:0),top?.30:.07,top?.42:.26+(i>3?.44:0));o.scale.setScalar(.50);o.rotation.y=.35+(w.rand()-.5)*.6})
 // Strawberry cream cake under glass: the focal point
 const X=-.35,stand=w.lathe([[.001,0],[.36,.0],[.34,.05],[.10,.12],[.075,.30],[.12,.38],[.74,.42],[.78,.46],[.75,.475],[.001,.46]],china,[X,0,.35]);w.contact(X,.35,.6,.5,.6,.008);stand.receiveShadow=true
 const layer=(y:number,h:number,r:number,m:THREE.Material)=>w.lathe([[.001,0],[r-.03,0],[r,.03],[r,h-.03],[r-.03,h],[.001,h]],m,[X,y,.35],undefined,false),sponge=w.mat(0xe7b465,{roughness:.95,grain:'soil',grainScale:3}),cream=w.mat(0xfff7ea,{roughness:.5,sheen:.4});for(let i=0;i<3;i++){layer(.475+i*.19,.13,.58,sponge);layer(.605+i*.19,.06,.605,cream)}
 const berry=sculpt(w,20,16,(x,y,z)=>[(1+.22*y)*(1-.03*Math.pow(Math.max(0,Math.sin(Math.atan2(z,x)*9)*Math.sin(y*14)),6)),mixRGB(rgb(0xd21f2c),rgb(0xf0593f),smooth(.55,1,y))]);w.scatter(15,berry,w.mat(0xffffff,{vertexColors:true,roughness:.25,clearcoat:.8,clearcoatRoughness:.2}),(o,i)=>{const a=i*2.39996,r=i<1?0:i<6?.21:.43;o.position.set(X+Math.cos(a)*r,1.12+(i<6?.05:0),.35+Math.sin(a)*r);o.scale.set(.085,.115,.085);o.rotation.set(Math.PI+(w.rand()-.5)*.6,0,(w.rand()-.5)*.6)});w.scatter(12,new THREE.SphereGeometry(.075,w.seg(14),w.seg(10)),cream,(o,i)=>{const a=i/12*TAU;o.position.set(X+Math.cos(a)*.54,1.07,.35+Math.sin(a)*.54);o.scale.set(1,.85,1)})
 const dome=w.lathe([[.70,0],[.70,.42],[.60,.72],[.32,.93],[.001,.98]],clear(0xeaf4ff,.8,.02),[X,.48,.35]);dome.castShadow=false;dome.renderOrder=4;w.ball(.06,brass,[X,1.50,.35],undefined,16)
 // Macaron tower
 const M=1.55;w.lathe([[.001,0],[.42,0],[.46,.04],[.44,.055],[.001,.05]],china,[M,0,.35]);w.contact(M,.35,.62,.55,.5,.008);const shell=new THREE.SphereGeometry(.115,w.seg(18),w.seg(12));shell.scale(1,.42,1);const hues=[0xe98fa4,0xa9c58a,0xf1cf74,0xc9a5d6,0xf0b48c],at=(i:number):[V3,number]=>{let n=0;for(let l=0;l<5;l++){const c=[11,9,7,4,1][l]!;if(i<n+c){const r=[.345,.27,.19,.10,0][l]!,a=(i-n)/c*TAU+l*.4;return[[M+Math.cos(a)*r,.13+l*.165,.35+Math.sin(a)*r],hues[(l+(i%2))%5]!]}n+=c}return[[0,-9,0],0]}
 w.scatter(64,shell,w.mat(0xffffff,{roughness:.5}),(o,i)=>{const[p,c]=at(i>>1);o.position.set(p[0],p[1]+(i%2?.045:-.045),p[2]);o.rotation.x=i%2?0:Math.PI;return c});const fill=w.cyl(.106,.106,.03,cream,[0,-9,0],undefined,18);fill.visible=false;w.scatter(32,new THREE.CylinderGeometry(.106,.106,.036,w.seg(18)),cream,(o,i)=>{o.position.set(...at(i)[0])})
 // Brass balance scales, still settling
 const sc=w.group(w.scene,3.05,0,.05);w.lathe([[.001,0],[.34,0],[.35,.06],[.12,.12],[.05,.2],[.04,.9],[.06,.94],[.001,1.0]],brass,[0,0,0],sc);const beam=w.group(sc,0,.95,0);w.tube([[-.68,.02,0],[-.3,.06,0],[0,.02,0],[.3,.06,0],[.68,.02,0]],.024,brass,beam);w.contact(3.05,.05,.5,.42,.55,.008)
 const pans=[-1,1].map(s=>{const g=w.group(sc,s*.68,.97,0);w.lathe([[.001,-.62],[.18,-.60],[.28,-.53],[.29,-.52],[.18,-.58],[.001,-.60]],brass,[0,0,0],g);for(let i=0;i<3;i++){const a=i/3*TAU;w.tube([[0,0,0],[Math.cos(a)*.28,-.53,Math.sin(a)*.28]],.006,brass,g)}if(s<0){const m=w.ball(.2,w.mat(0xfffbf2,{roughness:1}),[0,-.53,0],g,20);m.scale.y=.6}else for(const i of [0,1])w.cyl(.07-.02*i,.07-.02*i,.13,w.mat(0x6a6a68,{metalness:1,roughness:.4}),[-.07+i*.15,-.53,0],g,18);return g})
 // Tins, flowers by the window
 const jar=w.lathe([[.001,0],[.24,0],[.25,.04],[.25,.62],[.20,.70],[.20,.76]],clear(0xe8f2ff,.8,.05),[4.35,0,-.45]);jar.castShadow=false;jar.renderOrder=4;w.cyl(.215,.215,.05,oak,[4.35,.78,-.45],undefined,28);w.scatter(60,new THREE.CylinderGeometry(.085,.085,.03,w.seg(14)),w.mat(0xcd8f4c,{roughness:.8,grain:'soil'}),(o,i)=>{const a=i*2.4,r=.12;o.position.set(4.35+Math.cos(a)*r,.05+i*.0095,-.45+Math.sin(a)*r);o.rotation.set((w.rand()-.5)*.5,0,(w.rand()-.5)*.5)})
 const bun=w.add(bouleGeometry(w,.7),crust(w),[4.02,.25,.80]);bun.scale.set(.40,.29,.38);bun.rotation.order='YXZ';bun.rotation.set(.3,.5,0);w.contact(4.02,.80,.52,.46,.55,.008)
 w.steam([-2.55,.4,.5],1.3,1.2,0xffffff,.34);w.steam([4.02,.5,.85],.7,1.0,0xffffff,.32);w.motes(80,{box:[12,2.6,2],center:[0,1.2,.4],size:.022,color:0xffe9c8,power:1.1,flow:[.03,.03,0]})
 return(t:number)=>{const a=.10*Math.sin(t*1.15)*(.65+.35*Math.sin(t*.29));beam.rotation.z=a;pans.forEach((g,i)=>{const s=i?1:-1;g.position.set(Math.cos(a)*s*.68,.95+Math.sin(a)*s*.68+.02,0);g.rotation.z=.05*Math.sin(t*1.9+i)});sway.forEach((g,i)=>{g.rotation.z=.025*Math.sin(t*.8+i*1.9)})}
}
export default {
 kind:'theme',id:'bakery',title:'Bakery',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,hero):createWorld(ctx,{...look,camera:{pos:[0,2.0,8.6],target:[0,.93,0],fov:17,drift:.3},sun:{...look.sun,dir:[-1.1,1.5,1.5],area:7},exposure:.9},shop)
} satisfies ThemeAsset
