import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'
import { TAU, fract, mix, smooth } from '../../kit/noise.ts'

/** Swan and dove plumes rocking down on their own air cushion. Barbs, splits, down and quill are drawn per feather; the vane itself is a bent sheet. */
const VERTEX=/* glsl */`varying vec2 vQ;varying vec3 vN;varying vec3 vId;varying float vFade;varying vec2 vCard;
void main(){vCard=(instanceMatrix*vec4(position,1.)).xy;vFade=1.+instanceMatrix[3].z;vQ=position.xy;vId=instanceColor;vN=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`
/** Feather plane: y −1 quill … 1 tip, x across (vane reaches ±.34). */
const FRAGMENT=/* glsl */`uniform float uShade,uBack;varying vec2 vQ;varying vec3 vN;varying vec3 vId;varying float vFade;varying vec2 vCard;
void main(){
 vec2 q=vQ;float sd=vId.x*40.;q.x-=.055*sin(q.y*1.9+.5);float side=sign(q.x),ax=abs(q.x),y=q.y,px=max(fwidth(q.x),.002);
 float along=clamp((y+.62)/1.58,0.,1.);
 float w=(side<0.?.215:.315)*pow(max(0.,sin(pow(along,.62)*3.1416)),.62)*step(-.62,y)*step(y,.965);
 /* barbs sweep towards the tip; b is constant along one barb */
 float b=y-ax*mix(1.35,.75,along),row=b*46.,barb=.5+.5*cos(row*6.2832),wide=smoothstep(1.2,.45,fwidth(row));
 float clump=vnoise(vec2(b*7.+sd,side*3.+sd)),split=smoothstep(.82,.89,vnoise(vec2(b*3.4+sd*1.7,side*5.+sd*2.))),reach=w*(1.-.17*clump)-split*w*(.38+.4*clump)*smoothstep(.05,.35,ax/max(w,.01));
 reach+=.010*(barb-.5)*wide;
 float vane=smoothstep(px*1.2,-px*1.2,ax-reach)*step(.001,w);
 /* loose afterfeather near the quill */
 float dn=smoothstep(-.80,-.56,y)*smoothstep(-.10,-.46,y),fz=vnoise(vec2(b*21.+sd,ax*9.))*.6+vnoise(vec2(b*47.,ax*21.+sd))*.4;
 float down=dn*smoothstep(.30*dn+.05,.02,ax)*smoothstep(.34,.72,fz+.22*(1.-ax*4.));
 float quill=smoothstep(px,-px,ax-mix(.017,.0035,smoothstep(-1.,.95,y)))*step(-.985,y)*step(y,.93);
 float alpha=max(max(vane*.97,down*.72),quill);/* white plumes thin out behind white lettering on dark stock */
 alpha*=vFade*(1.-mix(.10,.52,uDark)*mix(smoothstep(-1.55,-.85,vCard.y)*(1.-smoothstep(.9,1.8,vCard.x)),smoothstep(-.7,-.1,vCard.y),uBack));if(alpha<.01)discard;
 if(uShade>.5){float s=mix(.36,.42,uDark)*alpha;gl_FragColor=vec4(vec3(.15,.14,.22)*s,s);return;}
 float k=vId.y;vec3 lit=vec3(.995,.985,.965),mid=vec3(.84,.86,.91),deep=mix(vec3(.33,.38,.54),vec3(.47,.51,.64),uDark);
 if(k>.80){lit=vec3(1.,.90,.87);mid=vec3(.88,.60,.60);deep=vec3(.52,.28,.36);}else if(k>.55){lit=vec3(.86,.89,.94);mid=vec3(.46,.53,.66);deep=vec3(.20,.25,.38);}
 /* each half vane curls away from the quill, so one side takes the key and the other rolls into shade */
 vec3 n=normalize(vN*sign(vN.z+1e-4)+vec3(side*(.22+ax*1.7),-.10,0.));float key=clamp(dot(n,normalize(vec3(-.55,.62,.62))),0.,1.);
 float l=clamp(.36+.80*key,0.,1.)*(1.-.30*split*smoothstep(.0,.25,ax))*(1.-.16*(1.-barb)*wide)*(1.-.18*smoothstep(.45,.75,clump));
 vec3 c=l<.5?mix(deep,mid,l*2.):mix(mid,lit,l*2.-1.);
 if(k>.55&&k<=.80)c*=1.-.42*smoothstep(.55,.75,sin(b*21.+sd))*smoothstep(-.25,.1,y);
 c=mix(c,lit,down*(1.-vane)*.75);c*=1.-.35*smoothstep(.045,.012,ax)*(1.-quill);
 /* light leaking through the thin outer vane */
 c+=vec3(.16,.12,.08)*smoothstep(.45,1.,ax/max(w,.02))*vane*(1.-l);
 c=mix(c,mix(vec3(.80,.72,.62),vec3(1.,.98,.93),smoothstep(-.013,.004,q.x)),quill);
 gl_FragColor=vec4(min(c,1.)*alpha,alpha);}`
export default {
 kind:'effect',id:'floating-feathers',title:'Floating feathers',
 create:ctx=>createFx(ctx,'floating-feathers',fx=>{
  const N=14,skip=fx.mobile?4:0,back=fx.face==='back',s=Array.from({length:N},()=>Array.from({length:7},()=>fx.rand()) as [number,number,number,number,number,number,number])
  const size=(i:number)=>[.30,.33,.36,.40,.44,.48,.53,.60,.66,.74,.84,.92,1.02,1.20][i]!*(back?.95:1)
  const lane=[-1.2,3.9,-4.2,1.5,-2.7,4.2,.2,-4.0,2.9,-1.4,-3.9,1.45,-.4,-2.75]
  /** Swing like a pendulum: fastest and flattest mid-swing, hanging and tilted at each end. */
  const pose=(lift:number)=>(o:THREE.Object3D,j:number,t:number)=>{
   const i=j+skip
   const [a,b,c,d,e,f,g]=s[i]!,z=size(i),life=mix(17,25,a)*(1.15-.25*z),phase=i===13?.66:i===12?.16:i===11?.72:i===9?.60:fract(b+i*.37),u=fract(phase+t/life),w=mix(1.25,.72,smooth(.2,1.2,z)),r=t*w+c*TAU,sw=Math.sin(r),x=lane[i]!+sw*(.32+.55*z)*.62+.22*Math.sin(t*.21+d*TAU)
   o.position.set(x+lift*z,mix(1,-1,u)*(3.02-1.09*z)+.10*z*Math.cos(r*2)-lift*1.5*z,smooth(0,.13,u)*smooth(1,.87,u)-1)
   o.rotation.set(.45*Math.sin(r*.5+e*TAU)-.25,.55*Math.cos(r+.4)+(f-.5)*.5,(g-.5)*1.5+(i%2?1.15:-1.05)-sw*.42,'ZXY')
   o.scale.setScalar(z)
  }
  const sheet=()=>{const g=new THREE.PlaneGeometry(.86,2,6,16),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,-.20*y*y+.05*y-.35*x*x)}g.computeVertexNormals();return g}
  const tint=(j:number)=>new THREE.Color(s[j+skip]![5],[.1,.6,.2,.9,.3,.1,.7,.2,.1,.4,.3,.9,.62,.1][j+skip]!,0)
  fx.pieces(N,sheet(),fx.material(VERTEX,FRAGMENT,{uShade:{value:1},uBack:{value:back?1:0}}),pose(.13),tint).position.z=1.14
  fx.pieces(N,sheet(),fx.material(VERTEX,FRAGMENT,{uShade:{value:0},uBack:{value:back?1:0}}),pose(0),tint)
  /* loose down: tiny barbed tufts floating slower than anything else */
  fx.sprites(26,/* glsl */`varying float vA;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float t=fract(s.x+uTime*mix(.018,.034,s.y));pos=vec3(mix(-4.6,4.6,s.z)+.4*sin(uTime*.4+s.w*30.),mix(2.8,-2.9,t),0.);size=vec2(mix(.05,.15,s.w*s.w));angle=0.;vA=s.y*6.28+uTime*(s.w-.5)*.8;fade=smoothstep(0.,.1,t)*smoothstep(1.,.9,t);}`,
  /* glsl */`varying float vA;vec4 fx(vec2 q,vec4 s,float fade){vec2 r=rot(vA)*q;r.x-=(.55*s.z-.2)*(r.y*r.y-.4);float d=length(vec2(r.x*2.5,r.y*1.05)),barbs=.62+.38*sin((r.y-abs(r.x)*1.2)*26.+s.x*9.),m=smoothstep(1.,.15,d)*mix(1.,barbs,smoothstep(.04,.16,abs(r.x)));
   vec3 c=mix(vec3(.55,.59,.70),vec3(.98,.98,1.),clamp(uDark*.6+.45+q.y*.4-q.x*.2,0.,1.));return body(c,m*fade*.85);}`).position.z=1.12
 },3)
} satisfies EffectAsset
