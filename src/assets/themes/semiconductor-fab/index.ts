import * as THREE from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { fract, hash, mix, mixRGB, noise, rgb, smooth } from '../../kit/noise.ts'

const front:Look={
 sky:{top:0xe3edf6,horizon:0xc8d8e6,ground:0x7f93a8,power:.80},fog:{color:0x8fa9c0,near:12,far:36},
 sun:{dir:[-.75,1.7,1.0],color:0xf4f9ff,power:2.5,area:4.6},ambient:.82,
 camera:{pos:[-1.0,2.0,11.5],target:[.10,2.62,0],fov:29.6,drift:.22},
 exposure:1,bloom:.34,bloomThreshold:1.3,tilt:.08,focusY:.6,saturation:1.04,contrast:1.09,shadowTint:0x6f7d90,lightTint:0x7e858c,
 print:{keep:[90,99],air:0,patch:[.62,.5,.70,.72]}
}
const back:Look={
 sky:{top:0xe3edf6,horizon:0xc8d8e6,ground:0x7f93a8,power:.80},fog:{color:0x8fa9c0,near:16,far:48},
 sun:{dir:[-.55,1.5,1.25],color:0xf4f9ff,power:2.7,area:9.6},ambient:.80,
 camera:{pos:[-8.6,2.55,14.2],target:[.35,1.61,.1],fov:15.6,drift:.3},
 exposure:1,bloom:.34,bloomThreshold:1.3,tilt:.10,focusY:.45,saturation:1.04,contrast:1.09,shadowTint:0x6f7d90,lightTint:0x7e858c,
 print:{keep:[90,99],air:0,patch:[.5,.47,.66,.72]}
}
/** The clean room as every polished thing in it sees it: a ceiling of light panels, pale equipment on both sides, a blue-grey floor. */
const ROOM=/* glsl */`uniform float uClock;varying vec3 vAt,vClip;
float h2(vec2 v){vec3 k=fract(vec3(v.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
float n2(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float band(float x,float a,float f){return smoothstep(a+f,a-f,abs(x));}
float joint(float x,float w){float f=fwidth(x)+1e-5,d=abs(fract(x-.5)-.5);return (1.-smoothstep(max(w-f,0.),w+f,d))*min(1.,w*1.6/f+.12);}
float away(vec2 p,vec2 c,vec2 r){return length(max(abs(p-c)-r,0.));}
/** Ceiling at xz: luminous panels in a white frame, softened by blur s. */
vec3 overhead(vec2 c,float s){vec2 g=c/vec2(1.5,1.9)+vec2(.5,.12),f=min(fwidth(g)*.8+s,vec2(.45)),k=fract(g)-.5;float l=band(k.x,.115,f.x)*band(k.y,.40,f.y),b=max(1.-band(k.x,.485,f.x+.004),1.-band(k.y,.488,f.y+.004));return mix(vec3(.50,.58,.66)*(1.-.22*b),vec3(2.7,2.9,3.1),l);}
vec3 room(vec3 p,vec3 r,float s){
 float u=max(r.y,.02),tc=(ROOF-p.y)/u;vec3 c=overhead(p.xz+r.xz*tc,s);c=mix(vec3(.60,.69,.78),c,smoothstep(26.,9.,tc));
 float ts=(r.x>0.?SIDE-p.x:-SIDE-p.x)/(abs(r.x)<1e-3?1e-3*(r.x<0.?-1.:1.):r.x);vec3 h=p+r*ts;
 float win=band(h.y-1.75,.42,.10+s)*smoothstep(-.5,.1,cos(h.z*2.3));vec3 w=mix(vec3(.50,.58,.66)*(.72+.28*smoothstep(0.,3.4,h.y)),vec3(.07,.11,.17),win*.85);
 vec3 f=vec3(.24,.30,.37);float up=smoothstep(-.02-s,.05+s,r.y);
 return mix(mix(f,w,smoothstep(-.6,-.02,r.y)),ts<tc?w:c,up);}
`
type Clock={value:number}
type Dress={tint?:string;occlude?:string;shine?:string;ink?:string;head?:string}
/** A lit surface of the clean room with its own tint, occlusion, reflection and extent of ink (GLSL; p world point, n world normal, r mirrored view, q place in the print 0..1). */
function skin(clock:Clock,color:number,o:THREE.MeshPhysicalMaterialParameters,d:Dress={},roof=6.2,side=3.3){
 const m=new THREE.MeshPhysicalMaterial({color,roughness:.6,metalness:0,...o}),key=JSON.stringify(d)+roof+side,lib=ROOM.replaceAll('ROOF',roof.toFixed(2)).replaceAll('SIDE',side.toFixed(2))
 m.customProgramCacheKey=()=>'fab:'+key
 m.onBeforeCompile=x=>{
  x.uniforms.uClock=clock
  x.vertexShader='varying vec3 vAt,vClip;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 atW=vec4(transformed,1.);\n#ifdef USE_INSTANCING\natW=instanceMatrix*atW;\n#endif\nvAt=(modelMatrix*atW).xyz;vClip=gl_Position.xyw;')
  x.fragmentShader=lib+(d.head??'')+'\n'+x.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\nvec3 p=vAt;vec2 q=vClip.xy/vClip.z*.5+.5;'+(d.tint??''))
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>\n{float ao=1.;${d.occlude??''}reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;}`)
   .replace('#include <opaque_fragment>',`{vec3 n=inverseTransformDirection(normal,viewMatrix),v=normalize(cameraPosition-p),r=reflect(-v,n);float fr=.04+.96*pow(1.-clamp(dot(n,v),0.,1.),5.);${d.shine??''}}\n#include <opaque_fragment>`)
   .replace('#include <dithering_fragment>',`#include <dithering_fragment>\n{float a=1.;${d.ink??''}gl_FragColor.a*=clamp(a,0.,1.);}`)
 }
 return m
}
/** On dark stock the tone sinks as its ink runs out, so that no pale seam is left round the figures. */
const fall=(dark:boolean)=>dark?'gl_FragColor.rgb*=mix(.20,1.,a);':''
const live=<T extends THREE.Object3D>(o:T)=>{o.userData.live=true;return o}
const joint=(w:World,parent:THREE.Object3D,x=0,y=0,z=0)=>{const g=w.group(parent,x,y,z);g.userData.joint=true;return g}
/** Everything rigid between two joints becomes one draw per material. */
function weld(root:THREE.Object3D){
 root.updateMatrixWorld(true);const sets=new Map<string,{home:THREE.Object3D;mat:THREE.Material;list:THREE.Mesh[]}>()
 const walk=(o:THREE.Object3D,home:THREE.Object3D)=>{if(o.userData.joint)home=o;if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!o.userData.live&&o.material instanceof THREE.MeshPhysicalMaterial){const k=home.uuid+o.material.uuid,s=sets.get(k)??{home,mat:o.material,list:[]};s.list.push(o);sets.set(k,s)}for(const c of o.children)walk(c,home)}
 walk(root,root)
 for(const {home,mat,list} of sets.values()){if(list.length<2)continue;const inv=home.matrixWorld.clone().invert(),g=mergeGeometries(list.map(m=>{const c=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));for(const k of Object.keys(c.attributes))if(!['position','normal','uv'].includes(k))c.deleteAttribute(k);return c}));for(const m of list){m.removeFromParent();m.geometry.dispose()}const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;home.add(m)}
}
/** Slab with a soft rim from a flat outline; lies in XY, centred on z = 0. */
function slab(w:World,s:THREE.Shape,T:number,c:number){const g=new THREE.ExtrudeGeometry(s,{depth:T-2*c,bevelEnabled:true,bevelSize:c,bevelOffset:-c,bevelThickness:c,bevelSegments:w.mobile?2:3,curveSegments:w.seg(20)});g.translate(0,0,-T/2+c);return toCreasedNormals(g,.6)}
/** Two discs of radius a (at the origin) and b (at distance l up the y axis) joined by their tangents: a robot link. */
function link(l:number,a:number,b:number){const s=new THREE.Shape(),k=Math.asin((a-b)/l);s.absarc(0,0,a,Math.PI-k,k,false);s.absarc(0,l,b,k,Math.PI-k,false);s.closePath();return s}
/** Raised floor: perforated tiles whose holes thin out into tone with distance. */
const TILES=(s:number)=>`{vec2 g=p.xz/${s.toFixed(2)};float j=max(joint(g.x,.007),joint(g.y,.007));vec2 c=fract(g)-.5,d=fract(c*13.)-.5;float f=max(fwidth(g.x),fwidth(g.y))*13.,h=(1.-smoothstep(.20-f,.20+f,length(d)))*step(max(abs(c.x),abs(c.y)),.423)*clamp(1.6-f*2.2,0.,1.);diffuseColor.rgb*=(1.+.05*(h2(floor(g))-.5))*(1.-.40*j)*(1.-.34*h)*mix(.95,1.,clamp(f,0.,1.));}`
const RADIUS=1.22,WAFER='const float R='+RADIUS.toFixed(3)+';'
/** Patterned silicon. A mirror for the ceiling, ruled by dies; and where the grating of its lines sends light to the eye, thin arcs of true spectrum. */
function waferMaterial(clock:Clock,roof:number,side:number){
 return new THREE.ShaderMaterial({uniforms:{uClock:clock},vertexShader:'varying vec3 vAt,vClip,vN,vT,vB;varying vec2 vUvW;void main(){vUvW=position.xy;vec4 a=modelMatrix*vec4(position,1.);vAt=a.xyz;vN=normalize(mat3(modelMatrix)*vec3(0,0,1));vT=normalize(mat3(modelMatrix)*vec3(1,0,0));vB=normalize(mat3(modelMatrix)*vec3(0,1,0));gl_Position=projectionMatrix*viewMatrix*a;vClip=gl_Position.xyw;}',
  fragmentShader:ROOM.replaceAll('ROOF',roof.toFixed(2)).replaceAll('SIDE',side.toFixed(2))+WAFER+`varying vec3 vN,vT,vB;varying vec2 vUvW;
  vec3 hump(vec3 x,vec3 y){return clamp(1.-x*x-y,0.,1.);}
  vec3 spectrum(float x){return step(0.,x)*step(x,1.)*(hump(vec3(3.5459,2.9323,2.4159)*(x-vec3(.6955,.4923,.2770)),vec3(.0231,.1523,.5261))+hump(vec3(3.9031,3.2118,3.9659)*(x-vec3(.1175,.8676,.6608)),vec3(.8490,.8845,.7395)));}
  // Colour of a grating seen under path difference a (in micrometres per ruling), first four orders.
  vec3 orders(float a){a=abs(a);vec3 c=vec3(0.);for(int m=1;m<5;m++)c+=spectrum((a/float(m)-.40)/.30)/float(m);return c;}
  void main(){vec3 p=vAt,v=normalize(cameraPosition-p),n=normalize(vN),r=reflect(-v,n);vec2 u=vUvW;float d=length(u);
   vec2 pitch=vec2(.150,.186),g=u/pitch+vec2(0.,.5),id=floor(g),k=fract(g),fw=fwidth(g);
   vec2 far=(abs(id+.5-vec2(0.,.5))+.5)*pitch;float die=step(length(far),R-.035);
   float lane=max(1.-smoothstep(.018,.018+fw.x*1.4,min(k.x,1.-k.x)),1.-smoothstep(.015,.015+fw.y*1.4,min(k.y,1.-k.y)));
   // Every die carries the same small floorplan: only a change of sheen.
   vec2 b=k*vec2(3.,4.);float plan=h2(floor(b)+3.7)*.6+.4*h2(floor(k*vec2(6.,3.))+9.1);plan=mix(.5,plan,clamp(1.3-max(fw.x,fw.y)*4.5,0.,1.));
   float fres=.40+.60*pow(1.-max(dot(n,v),0.),5.);vec3 silicon=mix(vec3(.80,.80,1.0),vec3(.62,.82,1.05),smoothstep(-.9,1.1,u.x*.6+u.y));
   vec3 c=room(p,r,.012)*silicon*fres*mix(1.,.80+.34*plan,die);c*=1.-die*lane*.40;c+=vec3(.012,.016,.028);
   vec3 arcs=vec3(0.);for(int i=0;i<3;i++){float s=float(i),t=uClock*.11+s*2.1;vec3 l=vec3(LX+1.7*sin(t)+s*.5,ROOFY,LZ+1.5*cos(t*.83+s)),h=normalize(l-p)+v;float x=dot(h,vT),y=dot(h,vB),wide=.0085+.004*s;
    float a=i==1?x+.10*u.y*u.y:y+(i==0?.13:-.11)*u.x*u.x,o=i==1?y:x,f=fwidth(a);wide=max(wide,f*.8);vec3 hue=orders(.30+abs(o)*2.3)+orders(.85+abs(o)*4.1)*.5;
    arcs+=(mix(vec3(dot(hue,vec3(.33))),hue,.72)*exp(-a*a/(wide*wide))+hue*exp(-a*a*320.)*.10)*(1.-.24*s);}
   c+=arcs*(.42+.50*die*(.6+.8*plan)*(1.-.6*lane));
   float e=fwidth(d);c=mix(c,vec3(.20,.24,.30)+room(p,normalize(r+vec3(0.,.5,0.)),.1)*.5,smoothstep(R-.022-e,R-.022+e,d));
   gl_FragColor=vec4(c,1.);}`.replaceAll('ROOFY',roof.toFixed(2)).replaceAll('LX','-1.5').replaceAll('LZ','3.0')})
}
/** 300 mm disc with its small orientation notch at the bottom. */
function waferShape(){const s=new THREE.Shape(),a=.022;s.absarc(0,0,RADIUS,-Math.PI/2+a,Math.PI*1.5-a,false);s.lineTo(0,-RADIUS+.038);s.closePath();return s}
function parts(clock:Clock,roof:number,side:number,ink=''){const M=(c:number,o:THREE.MeshPhysicalMaterialParameters,d:Dress={})=>skin(clock,c,o,{...(ink?{ink}:{}),...d},roof,side);return{M,
 white:M(0xe6ecf2,{roughness:.36,clearcoat:.5,clearcoatRoughness:.2,envMapIntensity:.8},{shine:'outgoingLight+=room(p,r,.05)*(fr*.9+.03);'}),
 steel:M(0x9aa8b6,{metalness:.85,roughness:.32,envMapIntensity:.5},{shine:'outgoingLight+=diffuseColor.rgb*room(p,r,.09)*.55;'}),
 graphite:M(0x2a333f,{roughness:.42,clearcoat:.4,envMapIntensity:.7},{shine:'outgoingLight+=room(p,r,.06)*fr;'}),
 glass:M(0x101a27,{roughness:.12,envMapIntensity:.4},{shine:'outgoingLight+=room(p,r,.03)*(fr*1.1+.02);'}),
 lamp:M(0x0a2230,{emissive:0x58c8ff,emissiveIntensity:2.6})}}
/** Hero: a robot holds one wafer up to the light like a hand mirror. */
function hero(w:World,dark:boolean){
 const clock:Clock={value:0},ROOF=6.2,SIDE=3.3,FAR=-17,P=parts(clock,ROOF,SIDE)
 const pool='float e=min(length((q-vec2(.62,.58))/vec2(.60,.56)),length((q-vec2(.62,.15))/vec2(.62,.34)))+(n2(q*vec2(3.,4.))-.5)*.10;a=1.-smoothstep(.20,1.,e);a*=a*(3.-2.*a);'+fall(dark),air=(c:number,o:THREE.MeshPhysicalMaterialParameters,d:Dress={})=>skin(clock,c,o,{ink:pool,...d},ROOF,SIDE)
 w.add(new THREE.PlaneGeometry(6.6,32),air(0x8ba5bc,{roughness:.42,envMapIntensity:.7},{tint:TILES(1.1),occlude:'ao=(.40+.60*smoothstep(0.,.95,length(p.xz-vec2(0.,-.1))-.40))*(.72+.28*smoothstep(0.,1.4,3.3-abs(p.x)));',shine:'outgoingLight+=room(p,r,.10)*fr*.55*(.6+.4*n2(p.xz*2.));'}),[0,0,-3],w.scene,[-Math.PI/2,0,0]).castShadow=false
 const ceiling=w.add(new THREE.PlaneGeometry(6.6,32),air(0x000000,{roughness:1,envMapIntensity:0},{shine:'outgoingLight=overhead(p.xz,.004)*vec3(1.12,1.12,1.10);'}),[0,ROOF,-3],w.scene,[Math.PI/2,0,0]);ceiling.castShadow=false
 // The bay behind: tool fronts on both sides, a rail with one pod on its way, a bright far end.
 const shell=air(0xa3b8cb,{roughness:.55,envMapIntensity:.8},{occlude:'ao=(.70+.30*smoothstep(0.,1.2,p.y))*(.80+.20*smoothstep(0.,1.,6.2-p.y));'}),pane=air(0x18263a,{roughness:.2,envMapIntensity:.5},{shine:'outgoingLight+=room(p,r,.05)*fr*.8;'}),spark=air(0x0a2230,{emissive:0x58c8ff,emissiveIntensity:2.2}),bright=air(0xb7cadb,{emissive:0xcfe2f4,emissiveIntensity:.16})
 for(const s of [-1,1])live(w.add(new THREE.PlaneGeometry(32,ROOF),shell,[s*3.32,ROOF/2,-3],w.scene,[0,-s*Math.PI/2,0])).castShadow=false
 w.add(new THREE.PlaneGeometry(6.7,ROOF),bright,[0,ROOF/2,FAR]).castShadow=false
 const N=7,Z=(i:number)=>-1.6-i*2.2,far=(n:number,g:THREE.BufferGeometry,m:THREE.Material,f:(o:THREE.Object3D,i:number)=>void)=>{w.scatter(n,g,m,f).castShadow=false};far(N*2,new THREE.BoxGeometry(1.0,3.0,2.12),shell,(o,i)=>{o.position.set((i%2?1:-1)*2.95,1.5,Z(i>>1))});far(N*2,new THREE.BoxGeometry(.02,.62,1.42),pane,(o,i)=>{o.position.set((i%2?1:-1)*2.445,1.95,Z(i>>1))});far(N*2,new THREE.BoxGeometry(.30,.09,.86),shell,(o,i)=>{o.position.set((i%2?1:-1)*2.32,.92,Z(i>>1))})
 far(N*2,new THREE.BoxGeometry(.03,.05,.62),spark,(o,i)=>{o.position.set((i%2?1:-1)*2.44,2.52,Z(i>>1)+.35)});far(N*2,new THREE.BoxGeometry(.03,.16,2.0),pane,(o,i)=>{o.position.set((i%2?1:-1)*2.445,.08,Z(i>>1))})
 far(N,new THREE.BoxGeometry(.44,.44,.46),pane,(o,i)=>{o.position.set((i%3?-1:1)*2.30,1.19,Z(i)+.12)})
 w.box(.10,.12,22,shell,[-1.75,4.55,-7.5],undefined,.02);const pod=joint(w,w.scene,-1.75,0,-6);w.box(.52,.26,.72,shell,[0,4.32,0],pod,.05);for(const s of [-1,1])w.box(.46,.52,.07,shell,[0,3.95,s*.33],pod,.02);w.box(.44,.42,.46,pane,[0,3.93,0],pod,.05)
 // Robot: flange, column, two equal links, wrist, ceramic blade.
 const L=.99,S:[number,number]=[-.08,.86],base=w.group()
 w.lathe([[.001,.0],[.56,.0],[.57,.02],[.57,.05],[.55,.07],[.43,.075],[.42,.10],[.405,.42],[.385,.455],[.001,.46]],P.white,[0,0,0],base,false);w.scatter(12,new THREE.CylinderGeometry(.018,.018,.016,8),P.steel,(o,i)=>{const a=i/12*Math.PI*2;o.position.set(Math.cos(a)*.50,.074,Math.sin(a)*.50)},base)
 w.cyl(.409,.411,.020,P.lamp,[0,.385,0],base,56).castShadow=false;w.cyl(.335,.350,.05,P.steel,[0,.475,0],base,48);w.add(slab(w,link(.40,.30,.225),.30,.05),P.white,[S[0],S[1]-.40,-.13],base)
 const turn=(parent:THREE.Object3D,r:number,z0:number,z1:number)=>{const c=(m:THREE.Material,k:number,a:number,b:number)=>w.add(new THREE.CylinderGeometry(k,k,b-a,w.seg(44)),m,[0,0,(a+b)/2],parent,[Math.PI/2,0,0]);c(P.white,r,z0,z1);c(P.steel,r*.80,z1-.004,z1+.012);c(P.graphite,r*.66,z1+.006,z1+.018);c(P.white,r*.60,z1+.012,z1+.034)}
 const upper=joint(w,w.scene,S[0],S[1],.10),lower=joint(w,w.scene,0,0,.285);w.add(slab(w,link(L,.215,.165),.17,.035),P.white,[0,0,.02],upper);turn(upper,.215,-.10,.125);w.add(slab(w,link(L,.165,.105),.13,.03),P.white,[0,0,0],lower);turn(lower,.17,-.14,.085)
 {const groove=(p:THREE.Object3D,a:number,b:number,z:number,k:number)=>w.box(k,b-a,.012,P.graphite,[0,(a+b)/2,z],p,.005);groove(upper,.34,.80,.102,.030);groove(lower,.30,.84,.062,.022)}
 const wrist=joint(w,w.scene,0,1.9,.285);turn(wrist,.115,-.10,.10);const hand=joint(w,wrist)
 w.cyl(.075,.085,.20,P.steel,[0,.20,-.02],hand,32);w.box(.26,.13,.10,P.white,[0,.36,-.02],hand,.03)
 // The blade reaches up behind the disc and holds it by the rim.
 const C=2.0,RO=RADIUS+.115,RI=RADIUS-.16,A0=Math.PI*1.5-.80,A1=Math.PI*1.5+.80,blade=new THREE.Shape(),cradle=new THREE.Shape(),bx=.105,on=(r:number,a:number):[number,number]=>[Math.cos(a)*r,C+Math.sin(a)*r]
 blade.moveTo(-bx,.38);blade.lineTo(bx,.38);blade.lineTo(bx,.52);blade.bezierCurveTo(bx,.66,.20,.70,.40,C-RO+.10);blade.lineTo(.30,C-RI);blade.lineTo(-.30,C-RI);blade.lineTo(-.40,C-RO+.10);blade.bezierCurveTo(-.20,.70,-bx,.66,-bx,.52);blade.closePath()
 cradle.absarc(0,C,RO,A0,A1,false);{const [x,y]=on(RO+.0,A1+.085),[u,v]=on(RI,A1+.085);cradle.bezierCurveTo(x,y,u,v,...on(RI,A1))}cradle.absarc(0,C,RI,A1,A0,true);{const [x,y]=on(RI,A0-.085),[u,v]=on(RO,A0-.085);cradle.bezierCurveTo(x,y,u,v,...on(RO,A0))}
 {const h=new THREE.Path();h.absarc(0,.60,.024,0,Math.PI,false);h.absarc(0,.46,.024,Math.PI,Math.PI*2,false);h.closePath();blade.holes.push(h)}
 w.add(slab(w,cradle,.05,.012),P.white,[0,0,-.045],hand)
 w.add(slab(w,blade,.05,.012),P.white,[0,0,-.045],hand);for(const s of [-1,1])w.cyl(.014,.014,.012,P.steel,[s*.075,.44,-.012],hand,12).rotation.x=Math.PI/2
 const disc=live(new THREE.Mesh(new THREE.ShapeGeometry(waferShape(),w.seg(96)),waferMaterial(clock,ROOF,SIDE)));disc.position.set(0,C,.004);hand.add(disc)
 {const g=new THREE.ExtrudeGeometry(waferShape(),{depth:.012,bevelEnabled:false,curveSegments:w.seg(96)}),m=w.add(g,P.steel,[0,C,-.010],hand);m.scale.set(1.002,1.002,1)}
 for(const a of [58,122,232,308]){const r=a/180*Math.PI,g=w.group(hand,Math.cos(r)*(RADIUS+.018),C+Math.sin(r)*(RADIUS+.018),-.012);g.rotation.z=r-Math.PI/2;w.box(.085,.05,.07,P.graphite,[0,.008,0],g,.014);w.box(.060,.050,.016,P.graphite,[0,-.018,.030],g,.006);w.box(.05,.16,.022,P.white,[0,-.03,-.030],g,.006)}
 w.contact(0,-.05,.85,.70,.45,.004)
 w.motes(26,{box:[4,4.6,3],center:[0,2.8,.8],size:.010,color:0xe8f4ff,power:1.4,flow:[.004,-.05,0],wobble:.05,opacity:.35})
 weld(w.scene)
 return(t:number)=>{clock.value=t
  // Wrist on a slow ellipse, elbow by the law of cosines.
  const x=.03+.05*Math.sin(t*.23),y=1.93+.045*Math.sin(t*.31+.8),dx=x-S[0],dy=y-S[1],d=Math.hypot(dx,dy),a=Math.acos(Math.min(1,d/(2*L))),dir=Math.atan2(dy,dx)-a,ex=S[0]+Math.cos(dir)*L,ey=S[1]+Math.sin(dir)*L
  upper.rotation.z=dir-Math.PI/2;lower.position.set(ex,ey,.285);lower.rotation.z=Math.atan2(y-ey,x-ex)-Math.PI/2;wrist.position.set(x,y,.42)
  hand.rotation.set(-.215+.045*Math.sin(t*.27+.4),-.24+.14*Math.sin(t*.19+.9),.012*Math.sin(t*.23+2),'YXZ')
  pod.position.z=-3-13*fract(t*.022+.16)}
}
/** Smoked pod: 25 wafers show as fine lines through the shell. */
const podSkin=(w:World)=>w.paint(128,128,(u,v)=>{const x=Math.abs(u-.5),y=Math.abs(v-.5),e=Math.max(x-.34,y-.33),frame=smooth(-.012,.012,e),line=smooth(.24,.40,Math.abs(fract(v*30)-.5)),shell=mixRGB(rgb(0x1d2c40),rgb(0x2a3d55),v),inside=mixRGB(rgb(0x2e4660),rgb(0x9fbdd6),line*(.55+.35*(1-x*2)));return mixRGB(inside,shell,frame)})
/** One gowned engineer, one unit tall, reading a tablet. */
function engineer(w:World,P:ReturnType<typeof parts>,pos:V3,yaw:number,h:number){
 const suit=P.M(0xe2ebf3,{roughness:.82,envMapIntensity:.85},{tint:'diffuseColor.rgb*=1.+.20*(n2(vec2(p.x*7.+p.z*7.,p.y*11.+p.x*3.))-.5);',occlude:'ao=.80+.20*smoothstep(.2,1.5,p.y);'}),boot=P.M(0x8fa6bb,{roughness:.7}),glove=P.M(0x3f7fb8,{roughness:.5}),mask=P.M(0xa9c6df,{roughness:.8}),g=joint(w,w.scene,...pos);g.rotation.y=yaw;g.scale.setScalar(h)
 for(const s of [-1,1]){w.lathe([[.046,.10],[.056,.17],[.054,.28],[.064,.40],[.078,.50]],suit,[s*.072,0,-.004+s*.012],g);w.lathe([[.001,.02],[.050,.03],[.054,.12],[.058,.175],[.050,.18]],boot,[s*.072,0,-.004+s*.012],g);w.box(.088,.055,.175,boot,[s*.075,.0275,.030+s*.012],g,.025)}
 const body=joint(w,g);w.lathe([[.001,.435],[.126,.44],[.140,.50],[.128,.59],[.134,.69],[.130,.765],[.092,.825],[.052,.85],[.001,.855]],suit,[0,0,0],body).scale.z=.70;w.box(.010,.36,.006,mask,[0,.62,.103],body,.002)
 for(const s of [-1,1]){w.tube([[s*.118,.785,-.004],[s*.168,.725,0],[s*.190,.62,.012],[s*.158,.575,.085],[s*.106,.585,.160]],.040,suit,body);w.ball(.027,glove,[s*.100,.588,.178],body,12).scale.set(.8,.9,1.2)}
 const pad=w.group(body,0,.605,.195);pad.rotation.x=-.62;w.box(.225,.150,.012,P.graphite,[0,0,0],pad,.005);live(w.add(new THREE.PlaneGeometry(.205,.130),P.M(0x05131f,{emissive:0x9fdcff,emissiveIntensity:1.1}),[0,0,-.0075],pad,[0,Math.PI,0])).castShadow=false
 const head=joint(w,body,0,.86,0);w.lathe([[.112,-.075],[.104,-.045],[.078,-.012],[.070,.02],[.079,.065],[.078,.105],[.056,.142],[.001,.155]],suit,[0,0,0],head);w.ball(.062,mask,[0,.040,.030],head,20).scale.set(.86,.62,.86);w.ball(.064,P.glass,[0,.086,.031],head,24).scale.set(.98,.52,.90);w.torus(.047,.006,P.graphite,[0,.086,.064],head).scale.set(1.12,.62,1)
 return{g,body,head}
}
/** The bay: tool after tool, pods on their docks, and overhead the hoists that come, lower one pod, take it up again and move on together. */
function bay(w:World,dark:boolean){
 const clock:Clock={value:0},ROOF=5.6,SIDE=12,pool='float e=min(length((q-vec2(.5,.50))/vec2(.60,.54)),length((q-vec2(.5,.16))/vec2(.60,.34)))+(n2(q*vec2(7.,3.))-.5)*.08;a=1.-smoothstep(.40,1.,e);a*=a*(3.-2.*a)*smoothstep(.99,.86,q.y);'+fall(dark),run='a=1.-smoothstep(.415,.505,abs(q.x-.5)+(n2(q*vec2(9.,5.))-.5)*.03);a*=a*(3.-2.*a)*smoothstep(.99,.80,q.y);'+fall(dark),P=parts(clock,ROOF,SIDE,run)
 const TW=2.92,N=11,X=(k:number)=>(k-3)*TW+.35,PORT=.66,DOCK=X(3)+PORT,STEP=2*TW,RAIL=3.58
 // Honed tiles; the fronts stand in them again, darker and softer.
 const mirror=`vec3 fronts(vec2 h){float k=fract((h.x-(${(.35-TW/2).toFixed(3)}))/${TW}),win=band(k-.5,.33,.03)*band(h.y-2.12,.30,.10),port=band(abs(k-.5)-${(PORT/TW).toFixed(3)},.105,.02)*band(h.y-1.18,.30,.08),kick=1.-smoothstep(.08,.16,h.y),gap=1.-band(k-.5,.488,.008);return mix(vec3(.38,.46,.54),vec3(.05,.075,.11),max(max(win,port),max(kick,gap)*.8))*(1.-smoothstep(2.6,2.9,h.y)*.3);}`
 w.add(new THREE.PlaneGeometry(56,14),skin(clock,0x8ba5bc,{roughness:.42,envMapIntensity:.7},{ink:pool,head:mirror,tint:TILES(1.1),occlude:'ao=.50+.50*smoothstep(0.,1.1,p.z-.02);',shine:'float t=max(p.z-.02,0.)/max(-r.z,.02);vec3 h=p+r*t;outgoingLight=mix(outgoingLight,fronts(h.xy),clamp((fr*1.1+.10)*exp(-t*.42),0.,.62));'},ROOF,SIDE),[6,0,5],w.scene,[-Math.PI/2,0,0]).castShadow=false
 w.add(new THREE.PlaneGeometry(56,7),skin(clock,0x93abc1,{roughness:.8,envMapIntensity:.8},{ink:pool,tint:'diffuseColor.rgb*=1.-.22*joint(p.x/1.46+.38,.006);',occlude:'ao=.95+.12*smoothstep(2.7,4.2,p.y);'},ROOF,SIDE),[6,3.5,-1.4]).castShadow=false
 const cab=P.M(0xbccad8,{roughness:.42,clearcoat:.4,clearcoatRoughness:.3,envMapIntensity:.8},{occlude:'ao=.72+.28*smoothstep(0.,1.1,p.y);',shine:'outgoingLight+=room(p,r,.12)*(fr*.8+.02);'}),panel=P.M(0xd9e2eb,{roughness:.36,clearcoat:.5,clearcoatRoughness:.2,envMapIntensity:.8},{shine:'outgoingLight+=room(p,r,.08)*(fr*.8+.03);'}),shut=P.M(0xffffff,{map:podSkin(w),roughness:.28,clearcoat:.8,clearcoatRoughness:.12},{shine:'outgoingLight+=room(p,r,.05)*(fr+.015);'})
 // Inside the tools: a dim process chamber, or a screen with its layout.
 const view=w.paint(320,96,(u,v)=>{const x=Math.abs(u-.5)*3.33,disc=Math.hypot(x/.62,(v-.34)/.060),plate=smooth(1.06,.94,disc),rim=plate*smooth(.72,1,disc),base=smooth(.02,0,Math.abs(v-.20))*smooth(.34,.30,x),top=smooth(.030,.012,Math.abs(v-.84))*smooth(1.30,1.22,x),wash=Math.exp(-x*x*1.1)*smooth(.95,.2,v)*.16+top*0,post=smooth(.035,.02,Math.abs(x-1.10))*.35,k=.030+wash+.10*(1-v)*.2;return[k*.55+.34*plate*.5+.5*rim+.80*top-.02*post,k*.95+.44*plate*.5+.62*rim+.92*top-.03*post,k*1.35+.58*plate*.5+.74*rim+1.*top-.04*post]})
 const screen=w.paint(192,128,(u,v)=>{const x=u*12,y=v*8;let c=rgb(0x0c1c2b);if(v>.86)c=rgb(0x1b3a54);else if(u<.60&&v<.80&&v>.10&&u>.06){const s=(u-.06)/.54,f=.30+.30*noise(s*5,3,4)+.18*s;c=v<f+.10&&v>.12?mixRGB(rgb(0x123450),rgb(0x2f86bd),smooth(.1,f+.1,v)):rgb(0x10263a);if(Math.abs(v-f-.10)<.014)c=rgb(0xaee4ff)}else if(u>.66&&u<.94&&v<.80&&v>.10){const k=Math.hypot((u-.80)*1.5,v-.56);if(k<.18)c=(Math.floor(x*3)+Math.floor(y*3))%5?rgb(0x3f93c4):rgb(0x9adcff);else if(v<.32&&fract(v*16)>.5)c=rgb(0x2b5c80)}return c})
 const lit=P.M(0x05080c,{map:view,emissive:0xffffff,emissiveMap:view,emissiveIntensity:1.0,roughness:.15},{shine:'outgoingLight+=room(p,r,.03)*fr;'}),ui=P.M(0x05080c,{emissive:0xffffff,emissiveMap:screen,emissiveIntensity:1.25,roughness:.3})
 const spots:V3[]=[],bar=(a:number,b:number,c:number,m:THREE.Material,at:V3,g:THREE.Object3D)=>w.add(new THREE.BoxGeometry(a,b,c),m,at,g)
 for(let k=0;k<N;k++){const x=X(k),odd=k%2===0,g=w.group(w.scene,x,0,0)
  w.box(TW-.05,2.78,1.2,cab,[0,1.39,-.60],g,.035);w.box(TW-.12,.14,.04,P.graphite,[0,.07,.005],g,.01)
  for(const y of [.62,1.66,2.58])bar(TW-.12,.010,.008,P.graphite,[0,y,.002],g)
  for(const s of [-1,1]){const px=s*PORT;w.box(.80,.98,.05,panel,[px,1.15,.02],g,.02);w.box(.62,.62,.03,P.glass,[px,1.22,.040],g,.02);w.box(.70,.07,.56,panel,[px,.865,.30],g,.02);w.box(.40,.60,.30,cab,[px,.53,.16],g,.03);bar(.34,.012,.008,P.lamp,[px,.862,.583],g);spots.push([x+px,1.17,.31])}
  if(odd){w.box(1.26,.62,.03,P.graphite,[-.52,2.12,.012],g,.03);live(w.add(new THREE.PlaneGeometry(.80,.50),ui,[-.70,2.12,.0290],g)).castShadow=false;for(let i=0;i<4;i++)bar(.20,.035,.012,panel,[-.08,1.96+i*.105,.028],g);for(let i=0;i<7;i++)bar(.86,.018,.010,P.graphite,[.76,1.90+i*.07,.004],g)}
  else{w.box(2.10,.64,.03,P.graphite,[-.10,2.12,.012],g,.04);live(w.add(new THREE.PlaneGeometry(1.98,.54),lit,[-.10,2.12,.0290],g)).castShadow=false}
  bar(.030,.44,.020,P.lamp,[TW/2-.16,2.12,.010],g)}
 // Pods wait on most docks; the one under the hoist stays free.
 const rest=spots.filter((s,i)=>Math.abs(s[0]-DOCK)>.1&&hash(i,4,2)>.34),body=new THREE.BoxGeometry(.54,.50,.50),podAt=(s:V3)=>(o:THREE.Object3D,y=0)=>{o.position.set(s[0],s[1]+y,s[2])}
 w.scatter(rest.length,body,shut,(o,i)=>podAt(rest[i]!)(o));w.scatter(rest.length,new THREE.BoxGeometry(.58,.035,.54),panel,(o,i)=>podAt(rest[i]!)(o,.262));w.scatter(rest.length,new THREE.BoxGeometry(.26,.03,.26),P.graphite,(o,i)=>podAt(rest[i]!)(o,.325));w.scatter(rest.length,new THREE.BoxGeometry(.12,.05,.12),P.graphite,(o,i)=>podAt(rest[i]!)(o,.295))
 // Overhead rail and its vehicles.
 const Zr=.31;w.box(42,.10,.10,P.steel,[5,RAIL,Zr],undefined,.02);w.box(42,.035,.24,P.white,[5,RAIL-.065,Zr],undefined,.01);w.scatter(12,new THREE.BoxGeometry(.045,1.6,.045),P.steel,(o,i)=>{o.position.set((i-3)*TW-.6,RAIL+.85,Zr)}).castShadow=false
 const cars=[0,1,2,3,4].map(()=>{const g=joint(w,w.scene,0,RAIL,Zr);w.box(.86,.22,.60,P.white,[0,-.215,0],g,.06);w.box(.40,.07,.30,P.graphite,[0,-.105,0],g,.02);for(const s of [-1,1])w.box(.075,.62,.56,P.white,[s*.395,-.60,0],g,.03);bar(.30,.022,.010,P.lamp,[0,-.215,.300],g)
  const load=joint(w,g,0,-.66,0);w.add(body,shut,[0,0,0],load);w.box(.58,.035,.54,panel,[0,.262,0],load,.01);w.box(.12,.05,.12,P.graphite,[0,.295,0],load,.01);w.box(.34,.05,.34,P.white,[0,.340,0],load,.015)
  const belts=live(w.scatter(4,new THREE.BoxGeometry(.030,1,.006),P.graphite,()=>{},g));return{g,load,belts}})
 const EX=X(1)+.30,EZ=1.40,who=engineer(w,P,[EX,0,EZ],-1.0,1.74);w.contact(EX,EZ,.42,.30,.42,.004);w.contact(6,.22,20,.55,.35,.003)
 weld(w.scene);const o=new THREE.Object3D()
 return(t:number)=>{clock.value=t
  const c=fract(t/22+.352),go=smooth(0,.30,c),down=smooth(.35,.53,c)*(1-smooth(.68,.86,c))
  cars.forEach(({g,load,belts},i)=>{const here=i===1?down:0,y=-.66-(RAIL-.66-1.17)*here;g.position.x=DOCK+(i-2+go)*STEP;load.position.y=y;for(let j=0;j<4;j++){const top=-.30,low=y+.36;o.position.set((j%2?1:-1)*.12,(top+low)/2,(j<2?1:-1)*.12);o.scale.set(1,Math.max(.01,top-low),1);o.updateMatrix();belts.setMatrixAt(j,o.matrix)}belts.instanceMatrix.needsUpdate=true})
  who.head.rotation.set(.20-.22*smooth(.2,.8,.5+.5*Math.sin(t*.33+1)),.34*smooth(.3,.9,.5+.5*Math.sin(t*.33+1)),0);who.body.rotation.z=.010*Math.sin(t*.37);who.body.rotation.x=.006*Math.sin(t*1.2)}
}
export default {kind:'theme',id:'semiconductor-fab',title:'Semiconductor fab',create:ctx=>{const n=parseInt((ctx.backdrop??'#f4e5d0').slice(1),16),dark=(n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11<110;return ctx.mode==='front'?createWorld(ctx,front,w=>hero(w,dark)):createWorld(ctx,back,w=>bay(w,dark))}} satisfies ThemeAsset
