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
const LEAF=/* glsl */`
#define SHADOW vec3(.13,.07,.04)
/* Three European species. X is half-width space, t runs petiole → tip. Lobes and teeth sit on the side veins. */
float kind(vec4 s){return floor(s.w*2.999);}
float along(vec2 q){return clamp((q.y+.66)/1.58,0.,1.);}
float vein(vec2 X,float t){return t-abs(X.x)*.42;}
float outline(vec2 q,vec4 s){float k=kind(s),t=along(q);vec2 X=vec2(q.x*.66+.05*sin(q.y*2.+s.x*6.),q.y);float v=vein(X,t),w,sd=sign(X.x)*.09;
 if(k<.5){float l=.5+.5*cos((v*4.+sd+.28)*6.2832);w=.62*pow(max(0.,sin(3.1416*pow(t,1.3))),.6)*mix(1.,mix(.50,1.02,pow(l,.55)),smoothstep(.04,.24,t)*smoothstep(1.04,.80,t));}
 else if(k<1.5){float z=fract(v*9.+sd),y=fract(v*27.);w=.60*smoothstep(-.02,.2,t)*pow(max(0.,1.-t),.86)*(1.+.42*t)+(.026*(1.-z)+.012*(1.-y))*smoothstep(.12,.25,t)*smoothstep(1.,.8,t);}
 else{w=.47*pow(max(0.,sin(3.1416*pow(t,.92))),.82)+.014*cos((v*9.+sd)*6.2832)*sin(3.1416*t);}
 float d=w-.006-abs(X.x);float stem=.020+.010*smoothstep(-.8,-1.,q.y)-abs(X.x);if(q.y<-.6&&q.y>-.985)d=max(d,stem);return d;}
`
/** October gust: oak, birch and beech leaves torn loose together, each falling with its own weight. */
export default {
 kind:'effect',id:'autumn-leaves',title:'Autumn leaves',
 create:ctx=>createFx(ctx,'autumn-leaves',fx=>{
  sheets(fx,54,LEAF+/* glsl */`
  vec3 bend(vec2 q,vec4 s){float x=q.x*.66,c=mix(.25,.75,s.z);return vec3(x*(1.-.10*c*x*x),q.y*.97-.05*c,c*(x*x*1.1+.16*q.y*q.y)+.10*c*sin(q.y*3.+s.x*6.)*x+.10*sin(uTime*(2.+s.x*2.)+q.y*2.+s.y*30.)*(q.y+.6)*.35);}
  void place(vec4 s,float i,out vec2 p,out float size,out mat3 R,out float fade,out float blur,out float lift){
   float near=smoothstep(.90,.95,i),far=1.-smoothstep(.0,.55,i);size=mix(mix(.17,.54,smoothstep(0.,.9,i)),.98,near)*mix(.88,1.12,s.x);
   float sp=mix(.045,.075,i)*(kind(s)==1.?.85:1.1),ph=fract(i*13.37+s.y),t=fract(ph+.05*sin(ph*12.6)+uTime*sp),w=1.5+s.x*1.3,a=uTime*w+s.z*40.,gust=.35*sin(uTime*.55+t*5.);
   p=vec2(mix(6.4+near*.9,-6.5-near*.9,t)+gust*(.6+i),mix(3.9,-3.6,fract(s.z*1.7+i*5.1))+mix(1.5,-1.9,t)*1.1)+vec2(.42*sin(a),.20*abs(cos(a)))*mix(.5,1.,s.w)*(1.-near*.5);
   R=euler(vec3(.62*sin(a*.5+s.x*6.)+.20,.80*cos(a)*(1.-.5*near),s.y*6.28+uTime*.45*(s.x-.5)*2.+.6*sin(a)));
   fade=1.;blur=near*.55+far*.12;lift=mix(.3,.8,s.x)+near*.25;}`,LEAF+/* glsl */`
  vec3 paint(vec2 q,vec4 s,vec3 n,bool front,float blur){
   float k=kind(s),t=along(q);vec2 X=vec2(q.x*.66+.05*sin(q.y*2.+s.x*6.),q.y);float ax=abs(X.x),v=vein(X,t),N=k<.5?4.:9.,d=outline(q,s),sd=sign(X.x)*.09;
   vec3 lo,mi,hi;if(k<.5){lo=vec3(.36,.15,.06);mi=vec3(.66,.30,.09);hi=vec3(.86,.52,.17);}else if(k<1.5){lo=vec3(.72,.42,.05);mi=vec3(.95,.70,.10);hi=vec3(1.,.86,.34);}else{lo=vec3(.46,.12,.05);mi=vec3(.82,.30,.07);hi=vec3(.97,.56,.16);}
   float blot=fbm(X*3.6+s.xy*37.),age=smoothstep(.22,.0,d+.16*(blot-.55));
   vec3 c=mix(mi,hi,smoothstep(.35,.7,blot));c=mix(c,lo,age*.72);c=mix(c,vec3(.52,.55,.16),smoothstep(.16,.0,ax)*smoothstep(.75,.2,t)*step(.55,s.x)*.55);
   float cell=abs(fract((v+(k<.5?.28/4.:0.))*N+sd+.5)-.5)/N,mid=smoothstep(.022*(1.2-t),.004,ax),side=smoothstep(.013,.002,cell)*smoothstep(.0,.05,d+.02),net=smoothstep(.62,.72,vnoise(X*vec2(34.,34.)+s.x*50.));
   float ribs=max(mid,side*.6)*(1.-blur);c=mix(c,front?mix(hi,vec3(1.,.93,.70),.35):lo*.8,ribs*.62);c*=1.-.10*net*(1.-blur);
   c*=1.-.45*smoothstep(.55,.72,fbm(X*9.+s.zw*20.))*step(.35,s.z);
   if(q.y<-.62&&ax<.034)c=mix(lo,mi,.4);
   n=normalize(n+vec3(sign(X.x)*(.30*cos(v*N*6.2832)*.5+mid*.4),0.,0.)*(front?1.:-1.));
   vec3 L=normalize(vec3(-.45,.62,.66));float nl=dot(n,L),dif=max(0.,nl),thru=max(0.,-nl)*.55+(1.-abs(n.z))*.22,sp=pow(max(0.,dot(n,normalize(L+vec3(0,0,1)))),22.);
   if(!front)c=mix(c,vec3(dot(c,vec3(.4,.45,.15)))*vec3(1.12,.98,.78),.38);
   return c*(.40+.72*dif)+c*c*vec3(1.25,.95,.5)*thru+vec3(1.,.92,.78)*sp*.20+uDark*c*.10;}`)
 })
} satisfies EffectAsset
