import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx, type Fx } from '../../kit/fx.ts'

/** Curved, lit, two-sided sheet drawn in one instanced call. The hollow side is painted before the
 * domed side, so a cupped petal occludes itself correctly without a depth buffer. */
const VERT=(glsl:string)=>/* glsl */`attribute vec4 aSeed;attribute float aIndex,aPass;uniform float uShade;varying vec2 vQ;varying vec3 vN;varying vec4 vS;varying vec3 vF;varying float vPass;
mat3 euler(vec3 a){vec3 c=cos(a),s=sin(a);return mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.)*mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y)*mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x);}
${glsl}
void main(){vec2 q=position.xy,p;float size,fade,blur,lift;mat3 R;place(aSeed,aIndex,p,size,R,fade,blur,lift);
 float k=1.+uShade*(.10+lift*.35);vec3 a=bend(q,aSeed),n=cross(bend(q+vec2(.02,0),aSeed)-a,bend(q+vec2(0,.02),aSeed)-a);vec3 w=R*a;vN=R*normalize(n);
 p+=w.xy*size*(1.+.22*w.z)*k+uShade*vec2(.55,-.75)*(lift+w.z*.8)*size;vQ=q;vS=aSeed;vF=vec3(fade,blur,lift);vPass=aPass;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`
const FRAG=(glsl:string)=>/* glsl */`uniform float uShade;varying vec2 vQ;varying vec3 vN;varying vec4 vS;varying vec3 vF;varying float vPass;
${glsl}
void main(){if(vF.x<.004)discard;vec4 c;if(uShade>.5){float a=smoothstep(-.02-vF.z*.10,.10+vF.z*.22,outline(vQ,vS));c=body(SHADOW,a*vF.x*mix(.42,.20,min(1.,vF.z))*(1.+uDark*.35));}
 else{if((vPass<.5)!=gl_FrontFacing)discard;float d=outline(vQ,vS),w=fwidth(d)+.004+vF.y*.12,a=smoothstep(-w*.6,w*.6,d-vF.y*.06);if(a<.004)discard;vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);c=body(paint(vQ,vS,n,gl_FrontFacing,vF.y),a*vF.x*(1.-.18*vF.y));}
 if(c.a<.004)discard;gl_FragColor=c;}`
function sheets(fx:Fx,count:number,vertex:string,fragment:string){
 const n=fx.mobile?Math.ceil(count*.6):count,seeds=new Float32Array(n*4).map(()=>fx.rand()),index=new Float32Array(n).map((_,i)=>(i+.5)/n)
 for(const shade of [1,0]){
  const one=new THREE.PlaneGeometry(2,2,8,10),g=new THREE.InstancedBufferGeometry(),pos=one.getAttribute('position'),ix=[...one.index!.array],m=pos.count,passes=shade?1:2,p=new Float32Array(m*3*passes),side=new Float32Array(m*passes),all:number[]=[]
  for(let k=0;k<passes;k++){p.set(pos.array as Float32Array,k*m*3);side.fill(k,k*m,(k+1)*m);for(const v of ix)all.push(v+k*m)}
  g.setIndex(all);g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aPass',new THREE.BufferAttribute(side,1));g.setAttribute('aSeed',new THREE.InstancedBufferAttribute(seeds,4));g.setAttribute('aIndex',new THREE.InstancedBufferAttribute(index,1));g.instanceCount=n;one.dispose()
  const mesh=new THREE.Mesh(g,fx.material(VERT(vertex),FRAG(fragment),{uShade:{value:shade}}));mesh.position.z=1.1;mesh.frustumCulled=false;mesh.name=shade?'cast-shadows':'sheets';fx.group.add(mesh)
 }
}
const BOAT=/* glsl */`
#define SHADOW vec3(.09,.16,.17)
/* Petals ride a slow current seen in perspective: far (top) is small, near (bottom) is large. */
float far01(float y){return clamp((y+3.1)/6.2,0.,1.);}
vec2 boat(float k){float a=h11(k*3.7+1.),b=h11(k*9.1+4.),t=fract(b+uTime*mix(.010,.017,a)),lane=fract(k*.382+.21);float y=mix(-2.75,2.7,lane);return vec2(mix(-6.5,6.5,t),y+.28*sin(t*9.+k)+.05*sin(uTime*.7+k*2.));}
`
const PETAL=/* glsl */`
float outline(vec2 q,vec4 s){float x=q.x*.6,t=clamp((q.y+.97)/1.94,0.,1.),w=.50*pow(max(0.,sin(3.1416*pow(t,1.12))),.70)*mix(1.,.62,smoothstep(.72,.98,t))*mix(.72,1.,smoothstep(0.,.42,t));return w-.004-abs(x+.03*sin(q.y*2.+s.x*9.));}
`
const COUNT=20
/** Still pond at dawn: lotus petals drift like little boats and every one writes rings on the water. */
export default {
 kind:'effect',id:'lotus-petals',title:'Lotus petals',
 create:ctx=>createFx(ctx,'lotus-petals',fx=>{
  const n=fx.mobile?Math.ceil(COUNT*.6):COUNT
  fx.field(BOAT+/* glsl */`
  float water(vec2 p){float h=0.;for(int j=0;j<${n};j++){float k=float(j);vec2 b=boat(k);float f=far01(b.y),z=mix(1.25,.5,f);vec2 d=(p-b)/z;d.y*=2.1;float r=length(d);if(r>2.6)continue;
    float phase=r*11.-uTime*1.8-k*2.4,env=.80*exp(-r*1.5)*smoothstep(2.2,1.,r)*smoothstep(.1,.55,r)*(.55+.45*sin(uTime*.6+k*1.9));h+=sin(phase)*env*z;}
   float s=mix(1.,2.4,far01(p.y));h+=.20*(vnoise(vec2(p.x*.7,p.y*2.3)*s+vec2(uTime*.16,-uTime*.1))+.4*vnoise(vec2(p.x*1.7+p.y,p.y*5.)*s-uTime*.13)-.7);return h;}
  vec4 fx(vec2 p){float e=.02;float h=water(p);vec2 g=vec2(water(p+vec2(e,0))-h,water(p+vec2(0,e))-h)/e;float l=dot(g,normalize(vec2(-.35,.9)))*.16;
   float hi=smoothstep(.02,.85,l),lo=smoothstep(.02,.95,-l),f=far01(p.y);
   vec4 pond=body(mix(vec3(.20,.47,.46),vec3(.52,.66,.70),f),mix(.20,.07,f)*(1.-uDark*.25));
   vec4 dark=body(vec3(.05,.30,.33),lo*mix(.42,.36,uDark));vec4 light=mix(body(vec3(1.,.985,.95),hi*.85),glow(mix(vec3(.45,.86,.84),vec3(1.,.72,.78),f),hi*.36,hi*hi*.16),uDark);
   return over(over(pond,dark),light);}`)
  sheets(fx,COUNT,BOAT+PETAL+/* glsl */`
  vec3 bend(vec2 q,vec4 s){float x=q.x*.6,c=mix(.75,1.15,s.x);return vec3(x*(1.-.5*c*x*x),q.y*.95,c*(x*x*1.25+.30*q.y*q.y*(1.+.35*q.y))-.10);}
  void place(vec4 s,float i,out vec2 p,out float size,out mat3 R,out float fade,out float blur,out float lift){
   float k=floor(i*${n}.);p=boat(k);float f=far01(p.y);size=mix(1.02,.34,f)*mix(.80,1.12,s.x);
   float yaw=s.y*6.28+uTime*(s.z-.5)*.22+.18*sin(uTime*.4+k),bob=uTime*(.9+s.w*.5)+k*2.;mat3 flat_=euler(vec3(-.98+.07*sin(bob),.07*cos(bob*.8),0.));R=flat_*euler(vec3(.06*sin(bob*.7),0.,yaw));
   fade=1.;blur=0.;lift=.22;}`,PETAL.replace('float outline','#define SHADOW vec3(.05,.17,.19)\nfloat outline')+/* glsl */`
  vec3 paint(vec2 q,vec4 s,vec3 n,bool front,float blur){
   float x=q.x*.6,t=(q.y+.97)/1.94,d=outline(q,s),w=max(.05,d+abs(x)),u=x/w;
   vec3 base=vec3(.99,.95,.80),mid=mix(vec3(.99,.80,.84),vec3(1.,.90,.90),s.y),tip=mix(vec3(.90,.24,.48),vec3(.95,.45,.60),s.y);
   vec3 c=mix(base,mid,smoothstep(.02,.35,t));float v=pow(.5+.5*cos(u*38.+sin(t*5.)*.6),3.)*smoothstep(.03,.2,t)*smoothstep(1.,.75,t);
   float blush=smoothstep(.30,1.0,t+.12*abs(u)+.05*(v-.5));c=mix(c,tip,blush);c=mix(c,mix(tip,c,.35),v*.20);c=mix(c,tip*.92,smoothstep(.045,.0,d)*.55);if(!front)c=mix(c,tip,.30);
   vec3 L=normalize(vec3(-.45,.62,.66));float nl=dot(n,L),dif=smoothstep(-.45,1.,nl),sp=pow(max(0.,dot(n,normalize(L+vec3(0,0,1)))),26.);
   vec3 shade=mix(vec3(.60,.42,.62),vec3(1.05,1.03,1.),dif);return c*shade+tip*.22*max(0.,-nl)+vec3(1.)*sp*.22;}`)
 })
} satisfies EffectAsset
