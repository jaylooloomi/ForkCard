import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

type P=readonly [number,number]
/** Strip builder: every primitive (trace, via, chip, passive) shares one vertex layout and one draw. */
class Board{
 pos:number[]=[];uv:number[]=[];info:number[]=[];index:number[]=[]
 private vert(x:number,y:number,u:number,v:number,i:readonly number[]){this.pos.push(x,y,0);this.uv.push(u,v);this.info.push(...i);return this.pos.length/3-1}
 private quad(a:number,b:number,c:number,d:number){this.index.push(a,b,c,b,d,c)}
 /** Mitred ribbon. uv = distance travelled, side −1..1. info = length, phase, kind 0, hue. */
 trace(points:readonly P[],phase:number,hue:number,half=.085){
  let total=0;const at=[0];for(let i=1;i<points.length;i++){total+=Math.hypot(points[i]![0]-points[i-1]![0],points[i]![1]-points[i-1]![1]);at.push(total)}
  const rows=points.map((p,i)=>{const a=points[Math.max(0,i-1)]!,b=points[Math.min(points.length-1,i+1)]!,n=(q:P,r:P):P=>{const l=Math.hypot(r[0]-q[0],r[1]-q[1])||1;return[-(r[1]-q[1])/l,(r[0]-q[0])/l]},m=i?n(a,p):n(p,b),o=i<points.length-1?n(p,b):m,sx=m[0]+o[0],sy=m[1]+o[1],k=2/(sx*sx+sy*sy)*half
   return[this.vert(p[0]+sx*k,p[1]+sy*k,at[i]!,1,[total,phase,0,hue]),this.vert(p[0]-sx*k,p[1]-sy*k,at[i]!,-1,[total,phase,0,hue])] as const})
  for(let i=1;i<rows.length;i++)this.quad(rows[i-1]![0],rows[i-1]![1],rows[i]![0],rows[i]![1])
  return total
 }
 /** kind 1 via (a = arrival time of the pulse), 2 chip, 3 passive */
 plate(x:number,y:number,w:number,h:number,kind:number,a:number,b:number,hue:number){const i=[a,b,kind,hue];this.quad(this.vert(x-w,y-h,-1,-1,i),this.vert(x+w,y-h,1,-1,i),this.vert(x-w,y+h,-1,1,i),this.vert(x+w,y+h,1,1,i))}
}
const offset=(points:readonly P[],d:number):P[]=>points.map((p,i)=>{const a=points[Math.max(0,i-1)]!,b=points[Math.min(points.length-1,i+1)]!,n=(q:P,r:P):P=>{const l=Math.hypot(r[0]-q[0],r[1]-q[1])||1;return[-(r[1]-q[1])/l,(r[0]-q[0])/l]},m=i?n(a,p):n(p,b),o=i<points.length-1?n(p,b):m,sx=m[0]+o[0],sy=m[1]+o[1],k=2/(sx*sx+sy*sy)*d;return[p[0]+sx*k,p[1]+sy*k]})
/** Living motherboard: length-matched buses leave one processor, and data ripples outward in chevrons. */
export default {
 kind:'effect',id:'circuit-pulses',title:'Circuit pulses',
 create:ctx=>createFx(ctx,'circuit-pulses',fx=>{
  const front=fx.face==='front',b=new Board(),pitch=.115,[cx,cy]=front?[-2.35,-1.95]:[.55,-.66],r=front?.62:.40
  /** Centre line, number of lanes, how far successive lanes stop short, hue. */
  const buses:[P[],number,number,number][]=front?[
   [[[cx+r,cy+.05],[-.55,cy+.05],[.25,cy+.85],[.75,cy+.85],[1.38,-.47],[1.38,2.95]],7,.34,0],
   [[[cx+r,cy-.62],[.4,cy-.62],[.75,-2.92],[4.8,-2.92]],3,.6,1],
   [[[cx,cy+r],[cx,-.75],[cx-.55,-.20],[cx-.55,1.30],[cx+.15,2.0],[cx+.15,3.0]],7,.30,0],
   [[[cx-r,cy+.08],[-3.75,cy+.08],[-4.35,-1.27],[-4.35,1.7],[-4.35,3.]],5,.46,1],
   [[[cx-r,cy-.62],[-4.0,cy-.62],[-4.9,-2.95]],3,.2,0]
  ]:[
   [[[cx-r,cy+.02],[-.55,cy+.02],[-1.05,-.14],[-4.85,-.14]],5,.62,0],
   [[[cx,cy+r],[cx,.95],[cx-.62,1.57],[cx-.62,3.]],5,.34,1],
   [[[cx,cy-r],[cx,-1.35],[cx-.62,-1.97],[cx-.62,-3.05]],5,.22,0],
   [[[cx+r,cy+.02],[1.75,cy+.02],[2.20,-.21],[4.95,-.21]],5,.62,1]
  ]
  buses.forEach(([line,lanes,stagger,hue],n)=>{for(let k=0;k<lanes;k++){
   const lane=offset(line,(k-(lanes-1)/2)*pitch),last=lane[lane.length-1]!,prev=lane[lane.length-2]!,len=Math.hypot(last[0]-prev[0],last[1]-prev[1]),cut=Math.min(len*.82,(.12+stagger*(((k*5+n*3)%lanes)+.4*fx.rand()))),end:P=[last[0]+(prev[0]-last[0])*cut/len,last[1]+(prev[1]-last[1])*cut/len];lane[lane.length-1]=end
   const phase=n*.37+Math.abs(k-(lanes-1)/2)*.045,total=b.trace(lane,phase,hue);b.plate(end[0],end[1],.17,.17,1,total,phase,hue)
  }})
  // Decoupling capacitors hug the package, as they do on a real board.
  const caps:[number,number,boolean][]=front?[[cx+.95,cy+.62,true],[cx+1.25,cy+.62,true],[cx-1.02,cy+.72,false],[cx+.80,cy-.36,false],[.62,-2.02,true],[.92,-2.02,true]]:[[cx+.66,cy+.38,true],[cx+.90,cy+.38,true],[cx-.72,cy-.34,false]]
  caps.forEach(([x,y,up])=>b.plate(x,y,up?.075:.15,up?.15:.075,3,up?1:0,0,0))
  b.plate(cx,cy,r*1.62,r*1.62,2,0,0,0)
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.pos,3));g.setAttribute('aUv',new THREE.Float32BufferAttribute(b.uv,2));g.setAttribute('aInfo',new THREE.Float32BufferAttribute(b.info,4));g.setIndex(b.index)
  const mesh=new THREE.Mesh(g,fx.material('attribute vec2 aUv;attribute vec4 aInfo;varying vec2 vU;varying vec4 vI;void main(){vU=aUv;vI=aInfo;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',/* glsl */`varying vec2 vU;varying vec4 vI;
  const float SPEED=1.75,GAP=6.4;
  /* Seconds since the newest pulse left this point; pulses are born at the chip on a shared beat. */
  float since(float s,float ph){return mod(uTime-s/SPEED-ph*2.2,GAP*.5);}
  vec3 tone(float h,float k){return h<.5?mix(vec3(.0,.62,.70),vec3(.20,.95,.92),k):mix(vec3(.93,.45,.10),vec3(1.,.68,.26),k);}
  float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
  void main(){vec4 o=vec4(0.);float kind=vI.z;
   if(kind<.5){float y=vU.y*.085,aa=fwidth(y),w=.0165,line=smoothstep(w+aa,w-aa*.3,abs(y)),t=since(vU.x,vI.y),tail=exp(-t*2.3)*smoothstep(0.,.03,t),head=exp(-t*13.)*smoothstep(0.,.025,t);
    o=body(vec3(.08,.10,.12),smoothstep(.045,.0,abs(y+.020))*.20*(1.-uDark));
    vec3 cu=mix(mix(vec3(.15,.36,.38),vec3(.52,.33,.18),vI.w),mix(vec3(.16,.34,.36),vec3(.40,.27,.16),vI.w),uDark)*(1.+.35*smoothstep(-.012,.012,y));o=over(o,body(cu,line*mix(.80,.85,uDark)));
    float halo=exp(-abs(y)*42.)*tail*smoothstep(1.,.72,abs(vU.y));o=over(o,glow(tone(vI.w,uDark),halo*.80+line*tail*.9,line*head));}
   else if(kind<1.5){float d=length(vU)*.17,aa=fwidth(d),t=since(vI.x,vI.y),hit=exp(-t*2.2)*smoothstep(0.,.05,t),ring=smoothstep(.062+aa,.062-aa,d)*smoothstep(.026-aa,.026+aa,d);
    o=body(vec3(.08,.10,.12),smoothstep(.095,.03,length(vU*.17+vec2(-.012,.02)))*.28*(1.-uDark));o=over(o,body(mix(vec3(.80,.58,.32),vec3(.72,.54,.32),uDark)*(1.+.25*vU.y),ring));o=over(o,body(vec3(.05,.07,.08),smoothstep(.026+aa,.026-aa,d)));
    float wave=smoothstep(.022,.0,abs(d-.06-t*.16))*exp(-t*4.);o=over(o,glow(tone(vI.w,uDark),(pow(max(0.,1.-d/.17),2.)*.9+wave)*hit*smoothstep(.17,.14,d),ring*hit*.75));}
   else if(kind<2.5){vec2 p=vU*1.62;float beat=exp(-mod(uTime,GAP*.5)*1.6),aa=fwidth(p.x);
    float sh=smoothstep(.34,-.12,rbox(p+vec2(-.05,.08),vec2(.92),.08))*smoothstep(1.62,1.35,max(abs(p.x),abs(p.y)));o=body(vec3(.05,.07,.09),sh*.42);
    // Gull-wing leads on all four sides.
    vec2 q=abs(p.x)>abs(p.y)?p:p.yx;float n=fract(q.y*6.+.5)-.5,lead=smoothstep(.24+aa*6.,.24-aa*6.,abs(n))*step(abs(q.y),.84)*smoothstep(1.17+aa,1.17-aa,abs(q.x))*step(.9,abs(q.x));o=over(o,body(vec3(.80,.80,.78)*(.72+.38*smoothstep(1.14,.98,abs(q.x))),lead));
    float d=rbox(p,vec2(1.),.07),in_=smoothstep(aa,-aa,d);vec3 c=mix(vec3(.085,.10,.115),vec3(.15,.17,.19),smoothstep(-1.,1.,p.y*.7-p.x*.5));c+=.05*(vnoise(p*46.)-.5);float bev=smoothstep(-.075,-.015,d);c+=vec3(.20,.22,.24)*bev*smoothstep(-.4,1.,dot(normalize(p),normalize(vec2(-.6,.8))));
    // Exposed die: floor-planned blocks that light with the clock.
    float die=rbox(p,vec2(.56),.03);if(die<.0){vec2 u=(p+.56)/1.12*vec2(5.,5.);vec2 id=floor(u),f=abs(fract(u)-.5);float block=smoothstep(.46,.41,max(f.x,f.y)),wv=exp(-mod(uTime-length(id-2.)*.10,GAP*.5)*2.4),h=h21(id+3.);c=mix(vec3(.09,.12,.15),mix(vec3(.16,.27,.32),vec3(.32,.24,.20),h),block);c+=block*.10*step(.5,fract((u.x+h*3.)*4.))*.8;c=mix(c,mix(vec3(.10,.92,.92),vec3(1.,.72,.30),step(.72,h)),block*wv*(.45+.5*h));}
    c+=vec3(.55,.62,.66)*smoothstep(.022,.0,abs(die))*.55;float pin=length(p-vec2(-.80,.80));c=mix(c,vec3(.72,.74,.74),smoothstep(.055+aa,.055-aa,pin)*.7);
    o=over(o,body(c,in_));float hal=exp(-max(d,0.)*6.)*beat*.55*smoothstep(1.62,1.2,max(abs(p.x),abs(p.y)));o=over(o,glow(tone(0.,uDark),hal*(1.-in_),0.));}
   else{vec2 q=vI.x>.5?vU.yx:vU;vec2 p=q*vec2(1.,.5);float d=rbox(p,vec2(.86,.36),.06),aa=fwidth(p.x)+fwidth(p.y);vec3 c=abs(p.x)>.50?vec3(.80,.81,.80):vec3(.55,.40,.27);c*=.80+.35*smoothstep(-.4,.4,vU.y);o=body(vec3(.05,.07,.09),smoothstep(.22,-.1,rbox(p+vec2(-.05,.07),vec2(.84,.34),.06))*.35);o=over(o,body(c,smoothstep(aa,-aa*.2,d)));}
   if(o.a+o.r+o.g+o.b<.004)discard;gl_FragColor=o;}`));mesh.position.z=1.05;mesh.frustumCulled=false;mesh.name='printed-circuit';fx.group.add(mesh)
 },4.2)
} satisfies EffectAsset
