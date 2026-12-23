import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'
import { random } from '../../kit/noise.ts'

const NOISE=/* glsl */`
float gn(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 float a=dot(h22(i)*2.-1.,f),b=dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),c=dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),d=dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1));
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float gf(vec2 p){float a=.6,v=0.;for(int i=0;i<FX_OCTAVES-1;i++){v+=a*gn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}`
type P=[number,number]
const PERIOD='7.'
/** Jagged channel by midpoint displacement, plus branches that fork forward and thin out. */
function bolt(from:P,to:P,rand:()=>number){
 const jag=(a:P,b:P,amp:number,depth:number):P[]=>{if(!depth)return[a,b];const dx=b[0]-a[0],dy=b[1]-a[1],k=(rand()-.5)*amp,m:P=[(a[0]+b[0])/2-dy*k,(a[1]+b[1])/2+dx*k];return[...jag(a,m,amp*.92,depth-1),...jag(m,b,amp*.92,depth-1).slice(1)]}
 const main=jag(from,to,.42,6),out=[{path:main,wide:1,start:0,span:1}],n=main.length
 for(const at of [.16,.30,.41,.55,.68,.80]){const i=Math.floor(at*n+rand()*4),o=main[i]!,q=main[Math.min(n-1,i+6)]!,len=(1-at)*1.9+.55,a=Math.atan2(q[1]-o[1],q[0]-o[0])+(rand()<.5?-1:1)*(.45+rand()*.5)
  const end:P=[o[0]+Math.cos(a)*len,o[1]+Math.sin(a)*len*.8],b=jag(o,end,.5,5);out.push({path:b,wide:.48,start:at,span:.45})
  const j=Math.floor(b.length*(.35+rand()*.3)),u=b[j]!,a2=a+(rand()<.5?-1:1)*.6;out.push({path:jag(u,[u[0]+Math.cos(a2)*len*.45,u[1]+Math.sin(a2)*len*.36],.5,4),wide:.26,start:at+.2,span:.3})}
 return out
}

/** Heat lightning over a storm front: one slow stroke at a time blooms inside billowing thunderheads, then ebbs. */
export default {
 kind:'effect',id:'lightning-glow',title:'Lightning glow',
 create:ctx=>createFx(ctx,'lightning-glow',fx=>{
  // One soft stroke per seven seconds: eased attack, long exponential ebb. Never a strobe.
  const STROKE=/* glsl */`
  float phase(){return mod(uTime,${PERIOD});}float pick(){return mod(floor(uTime/${PERIOD}),3.);}
  float power(){float t=phase()-1.1;return t<0.?0.:smoothstep(0.,.34,t)*exp(-max(0.,t-.34)*.95)*smoothstep(5.8,4.6,t);}`
  const bank=(front:boolean)=>NOISE+STROKE+/* glsl */`
  float ridge(float x,float s){return s<4.?-1.38+.42*sin(x*.62+1.4)+.26*sin(x*1.35+.3):-2.18+.34*sin(x*.78+4.4)+.20*sin(x*1.7+2.);}
  float puff(vec2 p){float a=.52,v=0.;for(int i=0;i<FX_OCTAVES;i++){float n=gn(p);v+=a*sqrt(n*n+.004)*2.3;p=mat2(1.6,1.2,-1.2,1.6)*p*1.08+3.7;a*=.5;}return v;}
  float den(vec2 p,float s,float k){return (ridge(p.x-uTime*.03*(s<4.?1.:1.8),s)-p.y)*1.15+(puff(vec2(p.x-uTime*.03*(s<4.?1.:1.8),p.y-uTime*.008)*k+s)-.62)*1.15;}
  vec4 storm(vec2 p,float k,float s,vec2 hot){
   vec2 q=p+.13*vec2(gn(p*1.7+s),gn(p*1.7+s+6.));float d=den(q,s,k);if(d<=0.)return vec4(0);float a=1.-exp(-d*7.);
   vec2 to=hot-p;float r=length(to),P=power(),near=exp(-r*r*.17);to/=max(r,.001);
   float sky=exp(-(max(0.,den(q+vec2(-.05,.16),s,k)-d*.35)*1.1+max(0.,den(q+vec2(-.12,.42),s,k)-d*.35)*.9)),side=exp(-max(0.,den(q+to*.15,s,k)-d*.45)*1.5-max(0.,den(q+to*.36,s,k)-d*.45)*.9)*1.15;
   vec3 c=mix(mix(vec3(.23,.25,.42),vec3(.045,.05,.11),uDark),mix(vec3(.60,.64,.82),vec3(.20,.24,.40),uDark),smoothstep(.12,.80,sky));
   vec3 blaze=mix(vec3(.55,.42,1.),vec3(.95,.93,1.),near*side);float g=P*(near*(.22+1.05*side)+.10);c=mix(c,blaze,clamp(g,0.,.96));
   return body(c,a*FRONT);}
  vec4 fx(vec2 p){float v=pick();vec2 hot=v<.5?vec2(-1.2,-1.2):v<1.5?vec2(.2,-1.35):vec2(-2.4,-1.4);
   vec4 c=vec4(0);BACKDROP
   return over(c,storm(p,SCALE,SEED,hot));}`
  .replace('FRONT',front?'.97':'mix(.90,.94,uDark)').replace('SCALE',front?'.85':'1.2').replace('SEED',front?'6.':'2.')
  .replace('BACKDROP',front?'':/* glsl */`float P=power(),n=.5+gf(rot(.4)*vec2(p.x*.28-uTime*.02,p.y*.45))*1.3;float air=smoothstep(3.6,-1.6,p.y)*n;vec2 o=p-hot;float bloom=P*exp(-dot(o,o)*.12);
   c=mix(body(mix(vec3(.42,.44,.72),vec3(.62,.50,1.),bloom),clamp(air*.42+bloom*.42,0.,.8)),vec4(vec3(.12,.13,.28)*air*.6+vec3(.44,.38,.95)*bloom*.34,air*.45),uDark);`)
  fx.field(bank(false)).renderOrder=0
  // Channels are mitred ribbons (no beading at joints); a second, wider ribbon carries the corona.
  const pos:number[]=[],info:number[]=[],idx:number[]=[],routes:[P,P][]=[[[2.6,2.3],[-3.5,-1.9]],[[-2.6,1.7],[2.4,-2.1]],[[1.1,1.2],[-4.2,-1.3]]]
  for(const pass of [0,1])routes.forEach(([a,b],v)=>{for(const {path,wide,start,span} of bolt(a,b,random(Math.floor(41+v*17))))path.forEach((p,i)=>{
   const q=path[Math.max(0,i-1)]!,r=path[Math.min(path.length-1,i+1)]!,l=Math.hypot(r[0]-q[0],r[1]-q[1])||1,t=i/(path.length-1),w=((pass?.040:.30)*wide*(1-.72*t)+(pass?.013:.02))*(wide===1?Math.min(1,.12+t*7):1),nx=-(r[1]-q[1])/l*w,ny=(r[0]-q[0])/l*w,k=pos.length/3
   const lim=(x:number,m:number)=>Math.max(-m,Math.min(m,x));pos.push(lim(p[0]+nx,4.9),lim(p[1]+ny,3),0,lim(p[0]-nx,4.9),lim(p[1]-ny,3),0);info.push(-1,start+t*span,v,pass,1,start+t*span,v,pass);if(i)idx.push(k-2,k-1,k,k-1,k+1,k)})})
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aInfo',new THREE.Float32BufferAttribute(info,4));g.setIndex(idx)
  const m=new THREE.Mesh(g,fx.material(STROKE+/* glsl */`attribute vec4 aInfo;varying vec4 vI;varying float vP;void main(){vI=aInfo;float t=phase()-1.1,on=step(abs(aInfo.z-pick()),.5);vP=on*power()*smoothstep(aInfo.y-.25,aInfo.y,t*3.6);gl_Position=projectionMatrix*modelViewMatrix*vec4(position*max(.0001,on),1.);}`,
  /* glsl */`varying vec4 vI;varying float vP;void main(){if(vP<.004)discard;float x=abs(vI.x);vec4 c;
   if(vI.w<.5){float h=pow(1.-x,2.4)*vP;c=mix(body(vec3(.50,.34,1.),h*.42),vec4(vec3(.46,.36,1.)*h*.42,0.),uDark);}
   else{float k=smoothstep(1.,.25,x)*smoothstep(0.,.35,vP);c=mix(over(body(vec3(.42,.26,.96),smoothstep(1.,.6,x)*min(1.,vP*2.)),body(vec3(1.,.99,1.),smoothstep(.75,.35,x)*k)),vec4(vec3(.93,.92,1.)*k,k*.8),uDark);}
   gl_FragColor=c;}`));m.position.z=1.05;m.frustumCulled=false;m.renderOrder=1;fx.group.add(m)
  fx.field(bank(true)).renderOrder=2
 },1.55)
} satisfies EffectAsset
