import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'
import { TAU, mix, smooth } from '../../kit/noise.ts'

/** Wing centre relative to its hinge: the quad is centred so the kit can fence it tightly. */
const CX=.48,CY=-.06
const COUNT=9 // the kit keeps 6 on phones, so wing pairs stay whole
const VERTEX=/* glsl */`varying vec2 vQ;varying vec3 vN;varying vec3 vKind;
void main(){vQ=position.xy+vec2(${CX},${CY});vKind=instanceColor;vN=normalize(mat3(instanceMatrix)*vec3(0.,0.,1.));gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`
/** Wing plane: x outward from the hinge, y towards the head. */
const FRAGMENT=/* glsl */`uniform float uShade;varying vec2 vQ;varying vec3 vN;varying vec3 vKind;
float foreR(float a){return .98*pow(max(0.,cos((a-.74)*1.42)),.40)*(1.-.12*exp(-pow((a-.34)/.24,2.)))*(1.+.05*exp(-pow((a-.98)/.16,2.)));}
float hindR(float a,float tail){return .70*pow(max(0.,cos((a+.66)*1.42)),.46)*(1.+.022*cos(a*24.))*(1.+tail*.62*exp(-pow((a+1.02)/.085,2.)));}
/* Veins leave the hinge, skirt an open discal cell and fork before the margin. */
float veins(float a,float m,float n,float off){float k=(a+off)*n,f=abs(fract(k)-.5)*2.,wid=mix(.30,.10,m);float ray=smoothstep(1.-wid,1.-wid*.25,f)*smoothstep(.40,.52,m);
 float cell=smoothstep(.055,.0,abs(m-.50-.05*cos(a*7.)));float base=smoothstep(.955,.99,abs(sin(k*1.57)))*step(m,.5)*.6;return max(max(ray,cell*.85),base);}
void main(){
 vec2 q=vQ;float r=length(q),a=atan(q.y,q.x),aa=max(fwidth(r)*1.1,.006);
 float sp=vKind.x*2.,tail=smoothstep(1.5,1.9,sp),f=foreR(a),h=hindR(a,tail),inF=smoothstep(aa,-aa,r-f),inH=smoothstep(aa,-aa,r-h),alpha=max(inF,inH);
 if(alpha<.01)discard;
 if(uShade>.5){float s=mix(.26,.42,uDark);gl_FragColor=vec4(vec3(.16,.09,.13)*s,s)*alpha;return;}
 bool fore=inF>.5;float m=fore?r/max(f,.01):r/max(h,.01),v=fore?veins(a,m,3.1,.9):veins(a,m,3.4,1.9),scale=vnoise(q*vec2(46.,46.))*.5+vnoise(q*110.)*.5;
 vec3 c,ink=mix(vec3(.075,.045,.05),vec3(.19,.13,.14),uDark);float fine=1.-smoothstep(.10,.32,fwidth(a*11.));
 if(sp<.5){ /* monarch */
  c=mix(vec3(1.,.60,.12),vec3(.90,.27,.03),smoothstep(.1,.95,m));c=mix(c,ink,v*.92);
  float edge=smoothstep(.80,.86,m);if(fore)edge=max(edge,smoothstep(.98,1.16,a)*smoothstep(.35,.55,m));c=mix(c,ink,edge);
  float k=fore?10.:11.;vec2 g=vec2(a*k,(m-.90)*k);float dots=smoothstep(.34,.20,length(vec2(fract(g.x)-.5,g.y+.12*(h11(floor(g.x)+3.)-.5)))/(.60+.40*h11(floor(g.x))));c=mix(c,vec3(1.,.95,.86),dots*edge*(.25+.75*fine));
 }else if(sp<1.5){ /* morpho: structural blue that swings with wing attitude */
  float sheen=.5+.5*sin(vN.x*3.4+vN.y*2.6+m*1.5+uTime*.2);c=mix(vec3(.03,.16,.62),vec3(.16,.62,1.),sheen);c=mix(c,vec3(.55,.92,1.),pow(sheen,5.)*.65);c=mix(c,vec3(.02,.08,.34),v*.55);
  float edge=smoothstep(fore?.70:.80,fore?.90:.92,m+.05*sin(a*9.));c=mix(c,ink*.8,edge);vec2 g=vec2(a*9.,(m-.91)*9.);c=mix(c,vec3(.86,.94,1.),smoothstep(.26,.13,length(vec2(fract(g.x)-.5,g.y))/(.45+.55*h11(floor(g.x)+7.)))*(fore?1.:.45)*(.25+.75*fine));
 }else{ /* swallowtail */
  c=mix(vec3(1.,.93,.55),vec3(1.,.78,.18),m);float bars=fore?smoothstep(.55,.80,sin(m*17.+1.2-a*.6))*step(.55,a)*step(m,.8):0.;c=mix(c,ink,max(bars,v*.75));
  float edge=smoothstep(.76,.81,m);c=mix(c,ink,edge);vec2 g=vec2(a*9.,(m-.885)*9.);c=mix(c,vec3(1.,.86,.40),smoothstep(.40,.27,length(vec2(fract(g.x)-.5,g.y*1.15)))*edge*(.35+.65*fine));
  if(!fore){c=mix(c,vec3(.12,.36,.82),smoothstep(.10,.0,abs(m-.70))*.8);c=mix(c,vec3(.88,.18,.10),smoothstep(.09,.05,length(q-vec2(.20,-.47))));}
 }
 /* fine scale rows, a furry base, thin-wing translucency and one soft key */
 c*=.86+.26*scale;c=mix(c,ink*2.2,smoothstep(.20,.04,r)*.7);
 vec3 L=normalize(vec3(-.45,.62,.70));float nl=abs(dot(vN,L)),gloss=pow(abs(dot(vN,normalize(L+vec3(0.,0.,1.)))),24.);
 c*=mix(.50,.74,uDark)+.62*nl;c+=vec3(1.,.95,.88)*gloss*.16;if(!fore)c*=1.-.34*smoothstep(.16,0.,r-f)*step(a,.35);
 gl_FragColor=vec4(min(c,1.)*alpha,alpha);}`
/** A loose party of monarchs, morphos and swallowtails. Every wing is hinged at the thorax, veined, scaled and lit as it beats. */
export default {
 kind:'effect',id:'butterflies',title:'Butterflies',
 create:ctx=>createFx(ctx,'butterflies',fx=>{
  const skip=fx.mobile?3:0 // phones drop the three smallest, never the hero
  const back=fx.face==='back',s=Array.from({length:COUNT},()=>Array.from({length:8},()=>fx.rand()) as [number,number,number,number,number,number,number,number])
  const mid=new THREE.Vector3(),X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1),q=new THREE.Quaternion(),k=new THREE.Quaternion()
  // Small and far first; the last one is the hero, kept in the open space under the copy.
  const home:readonly (readonly [number,number])[]=back?[[1.2,-.35],[-3.7,-.1],[3.4,-.75],[-1.3,-.45],[4.1,-2.1],[.4,-1.4],[-4.0,-2.2],[2.4,-1.7],[-2.5,-1.35]]:[[-3.9,1.9],[1.35,2.2],[4.35,2.45],[-1.4,-.4],[1.45,-.55],[4.25,-.5],[-4.0,-.75],[1.1,-2.15],[-2.35,-1.80]]
  const size=(i:number)=>[.36,.36,.42,.48,.50,.58,.64,.80,1.0][i]!*(back?.86:1)
  const kind=(i:number)=>[1,0,2,1,0,2,2,1,0][i]!
  /** Beat bursts followed by short glides; the body heaves against every stroke. */
  const fly=(i:number,t:number)=>{
   const [a,b,c,d,e,f]=s[i]!,h=home[i]!,z=size(i),w=mix(15,7.5,smooth(.3,1,z)),effort=.38+.62*smooth(-.35,.45,Math.sin(t*(.55+.3*a)+b*TAU)),beat=t*w+c*TAU
   const p=(u:number)=>[h[0]+.62*Math.sin(u*(.36+.2*d)+a*TAU)+.26*Math.sin(u*(1.05+.4*e)+f*TAU),h[1]+(z>.8?.45:1)*(.34*Math.sin(u*(.47+.2*b)+c*TAU)+.17*Math.sin(u*(1.5+.4*a)+d*TAU))] as const
   const [x,y]=p(t),[x1,y1]=p(t+.12),vx=(x1-x)/.12,vy=(y1-y)/.12
   return{x,y:y-.055*z*Math.sin(beat+.6)*effort,z,flap:mix(.30,.12,effort)+(.5+.5*Math.sin(beat))*1.18*effort,head:-vx*.75+(a-.5)*1.1+(i===COUNT-1?-.35:0),pitch:-.62+vy*.25+.10*Math.sin(beat)*effort,roll:vx*.35+(b-.5)*.5}
  }
  const attitude=(o:THREE.Object3D,v:ReturnType<typeof fly>)=>{q.setFromAxisAngle(Z,v.head).multiply(k.setFromAxisAngle(X,v.pitch)).multiply(k.setFromAxisAngle(Y,v.roll));o.quaternion.copy(q)}
  const wing=(lift:number)=>(o:THREE.Object3D,i:number,t:number)=>{
   const n=(i>>1)+skip,side=i&1?-1:1,v=fly(n,t);attitude(o,v);o.quaternion.multiply(k.setFromAxisAngle(Y,-side*v.flap));mid.set(CX*side*v.z,CY*v.z,0).applyQuaternion(o.quaternion);o.position.set(v.x+lift*v.z+mid.x,v.y-lift*1.5*v.z+mid.y,0);o.scale.set(side*v.z,v.z,v.z)
  }
  const geo=()=>new THREE.PlaneGeometry(.96,1.96),tint=(i:number)=>new THREE.Color(kind((i>>1)+skip)/2,s[(i>>1)+skip]![6],0)
  fx.pieces(COUNT*2,geo(),fx.material(VERTEX,FRAGMENT,{uShade:{value:1}}),wing(.17),tint).position.z=1.14
  fx.pieces(COUNT*2,geo(),fx.material(VERTEX,FRAGMENT,{uShade:{value:0}}),wing(0),tint).position.z=1.2
  /* head, furry thorax, tapered abdomen and clubbed antennae in one mesh */
  const part=(r:number,l:number,y:number)=>{const g=new THREE.SphereGeometry(1,12,10);g.scale(r,l,r);g.translate(0,y,0);return g}
  const feeler=(x:number)=>new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x*.02,.27,.02),new THREE.Vector3(x*.07,.46,.09),new THREE.Vector3(x*.22,.62,.08)),10,.0065,5),club=(x:number)=>{const g=new THREE.SphereGeometry(.017,7,6);g.translate(x*.22,.62,.08);return g}
  const body=mergeGeometries([part(.050,.21,-.17),part(.066,.125,.08),part(.047,.050,.235),feeler(1),feeler(-1),club(1),club(-1)])!
  fx.pieces(COUNT,body,new THREE.MeshPhysicalMaterial({color:0x2a1b17,roughness:.7,sheen:1,sheenRoughness:.5,sheenColor:new THREE.Color(0x8a6a4a),transparent:true,depthTest:false,depthWrite:false}),(o,i,t)=>{const v=fly(i+skip,t);attitude(o,v);o.position.set(v.x,v.y,0);o.scale.setScalar(v.z)}).position.z=1.24
  /* sunlit wing dust hanging where they have been */
  fx.sprites(46,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float t=fract(s.x+uTime*mix(.03,.07,s.y));pos=vec3(mix(-4.6,4.6,s.z)+.35*sin(uTime*.3+s.w*30.),mix(-.3,-2.9,s.w)+(.5-t)*.9,0.);size=vec2(mix(.018,.055,s.y*s.y*s.y));angle=0.;fade=sin(t*3.1416)*(.4+.6*sin(uTime*(1.+s.z)+s.x*40.));}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);return glow(vec3(1.,.70,.28),pow(max(0.,1.-d),1.6)*fade,smoothstep(.4,.1,d)*fade*.7);}`)
 },3)
} satisfies EffectAsset
