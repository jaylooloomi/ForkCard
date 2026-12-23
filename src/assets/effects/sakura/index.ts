import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'
import { fract, hash, mix } from '../../kit/noise.ts'

const VERT=(shadow:boolean)=>/* glsl */`varying vec2 vU;varying vec3 vN;varying float vF,vId;
void main(){vec3 c=instanceMatrix[3].xyz;float k=length(instanceMatrix[0].xyz);vU=uv*2.-1.;vId=float(gl_InstanceID);vN=normalize(mat3(instanceMatrix)*normal);
 vec2 room=vec2(4.98,3.1)-1.62*k-abs(c.xy);vF=smoothstep(.0,.3,min(room.x,room.y));
 vec4 w=instanceMatrix*vec4(position,1.);${shadow?'w.xy+=vec2(.34,-.50)*k+vec2(.02,-.03);':''}gl_Position=projectionMatrix*modelViewMatrix*w;}`
const HEAD=/* glsl */`varying vec2 vU;varying vec3 vN;varying float vF,vId;uniform float uNear;
/* Notched cherry petal: base at the bottom, heart-shaped tip. <0 inside. */
float petal(vec2 u){float v=(u.y+1.)*.5+.085*(1.-smoothstep(0.,.24,abs(u.x)));v=clamp(v,0.,1.);return abs(u.x)-1.42*pow(v,.72)*pow(1.-v,.40);}
float plain(vec2 u){float v=clamp((u.y+1.)*.5+.045*(1.-smoothstep(0.,.20,abs(u.x))),0.,1.);return abs(u.x)-1.42*pow(v,.72)*pow(1.-v,.40);}
float flower(vec2 u,out vec2 l){float a=atan(u.x,u.y),r=length(u),k=6.28319/5.;a=mod(a+k*.5,k)-k*.5;l=vec2(sin(a)*r*1.72,cos(a)*r*2.08-1.);return plain(l)*.55;}
vec3 light(vec3 c,vec3 n,float thin){vec3 L=normalize(vec3(-.42,.60,.68));float f=gl_FrontFacing?1.:-1.,d=dot(n*f,L);
 float through=max(0.,-d)*.8+.25*(1.-abs(n.z));return c*(mix(.80,.66,uDark)+mix(.30,.44,uDark)*smoothstep(-.35,.9,d))+vec3(.20,.045,.07)*through*thin;}`

/** A gust through a cherry avenue: single petals and a few whole blossoms tumble across three depths. */
export default {
 kind:'effect',id:'sakura',title:'Sakura',
 create:ctx=>createFx(ctx,'sakura',fx=>{
  const bent=()=>{const g=new THREE.PlaneGeometry(2,2,8,8),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,.42*x*x+.20*y*y-.16*y*x*x-.15)}g.computeVertexNormals();return g}
  const total=fx.mobile?Math.ceil(88*.65):88,near={value:total-6}
  // Soft spring air so pale petals separate from pale stock.
  fx.field(/* glsl */`vec4 fx(vec2 p){float n=fbm(rot(.5)*vec2(p.x*.28-uTime*.05,p.y*.45+uTime*.03));float a=smoothstep(3.4,-3.,p.y)*smoothstep(.25,.85,n);
   return body(mix(vec3(.97,.60,.68),vec3(.42,.16,.26),uDark),a*mix(.40,.40,uDark));}`)
  const fall=(o:THREE.Object3D,i:number,t:number,size:number,rate:number,salt:number)=>{
   const h=(k:number)=>hash(i,k,salt),life=t*rate*mix(.8,1.25,h(1))+h(2),u=fract(life),c=Math.floor(life),w=h(3)*40+c*3,s=u*mix(7,12,h(4))+w
   const gust=.55*Math.sin(t*.31)+.3*Math.sin(t*.53+1.7)
   o.position.set(mix(-5.6,4.6,hash(i,c,salt+9))+u*1.7+gust*mix(.5,1.2,size*2)+.36*Math.sin(s),3.3-6.6*u+.10*Math.cos(s*2),0)
   o.rotation.set(.95*Math.cos(s)+(h(5)>.7?u*6.283:0)+mix(-.5,.5,h(6)),.85*Math.sin(s*.9)+mix(-.4,.4,h(7)),mix(-1.1,1.1,h(8))*t*.7-.5*Math.cos(s)+h(9)*6,'ZYX');o.scale.setScalar(size)
  }
  const frag=HEAD+/* glsl */`void main(){float soft=step(uNear,vId),d=petal(vU),e=fwidth(d)+.01+soft*.34,a=smoothstep(e,-e,d+soft*.10)*vF*mix(1.,.72,soft);if(a<.004)discard;
   float v=(vU.y+1.)*.5,h=h11(vId*7.3+2.),fan=vU.x/(.25+v);vec3 c=mix(vec3(.88,.30,.46),mix(vec3(1.,.70,.79),vec3(1.,.83,.88),h),smoothstep(-.05,.75,v));c=mix(c,c*vec3(.98,.84,.89),mix(.75,.1,uDark));
   c*=1.-.10*smoothstep(.55,1.,sin(fan*24.+sin(v*7.)*.5)*.5+.5)*smoothstep(1.,.25,v)*(1.-soft);c*=1.-.14*smoothstep(-.10,.0,d);
   gl_FragColor=vec4(light(c,normalize(vN),1.),1.)*a;}`
  const shade=(sd:string)=>HEAD+/* glsl */`void main(){vec2 l;float d=${sd},a=smoothstep(.20,-.34,d)*vF*mix(.26,.42,uDark)*(1.-step(uNear,vId));if(a<.004)discard;gl_FragColor=vec4(mix(vec3(.48,.16,.24),vec3(0.),uDark)*a,a);}`
  const u={uNear:near},far={uNear:{value:1e5}}
  const petals=fx.pieces(88,bent(),fx.material(VERT(false),frag,u),(o,i,t)=>{const q=i/total,z=i>=total-6?mix(.42,.56,hash(i,3,1)):mix(.10,.27,q*q)*mix(.85,1.15,hash(i,4,1));fall(o,i,t,z,mix(.055,.105,q)*(i>=total-6?1.35:1),5)})
  const blooms=fx.pieces(8,bent(),fx.material(VERT(false),HEAD+/* glsl */`void main(){vec2 l;float d=flower(vU,l),e=fwidth(length(vU))*1.3+.008,a=smoothstep(e,-e,d)*vF,r=length(vU);if(a<.004)discard;
   vec3 c=mix(vec3(.84,.20,.38),vec3(1.,.78,.85),smoothstep(-.95,.15,l.y));c=mix(c,c*vec3(.98,.86,.90),.7*(1.-uDark));c*=1.-.20*smoothstep(-.16,.0,d);c*=1.-.025*sin(l.x/(1.3+l.y)*26.);
   c=light(c,normalize(vN),.8);float q=atan(vU.y,vU.x)*2.8648+.4,k=floor(q),len=.27+.10*h11(k+vId*20.),x=(fract(q)-.5)*r*.349;
   c=mix(c,vec3(.98,.88,.80),smoothstep(.014,.004,abs(x))*step(r,len)*step(.05,r));c=mix(c,vec3(.90,.52,.10),smoothstep(.036,.018,length(vec2(x,r-len))));c=mix(c,vec3(.62,.66,.22),smoothstep(.06,.03,r));
   gl_FragColor=vec4(c,1.)*a;}`),(o,i,t)=>{fall(o,i+200,t,mix(.24,.38,hash(i,5,2)),.062,7);o.rotation.x=.55*Math.sin(t*.7+i*2);o.rotation.y=.55*Math.cos(t*.55+i)})
  for(const [src,mat] of [[petals,fx.material(VERT(true),shade('petal(vU)'),u)],[blooms,fx.material(VERT(true),shade('flower(vU,l)'),far)]] as const){
   const s=new THREE.InstancedMesh(src.geometry,mat,src.count);s.instanceMatrix=src.instanceMatrix;s.frustumCulled=false;s.position.z=1.15;s.renderOrder=-1;fx.group.add(s)}
  blooms.renderOrder=1
 },5.2)
} satisfies EffectAsset
