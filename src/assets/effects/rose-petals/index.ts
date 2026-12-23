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
const PETAL=/* glsl */`
#define SHADOW vec3(.20,.02,.05)
/* Broad obcordate petal: narrow claw, full shoulders, a soft notch in the lip. */
float outline(vec2 q,vec4 s){float x=q.x*.92,t=clamp((q.y+.96)/1.9,0.,1.),w=.83*pow(max(0.,sin(3.1416*min(.5,.5*pow(t,.62)+.03))),1.5)*smoothstep(1.35,.55,t*.98)*(1.+.03*sin(q.y*7.+s.x*20.))+.02;
 float lip=.86-.42*x*x-.13*exp(-pow((x-.12*(s.z-.5))/.13,2.))+.022*sin(x*11.+s.y*20.);return min(min(w-abs(x),(lip-q.y)*.8),(q.y+.80+.5*x*x)*.9);}
`
/** A shower of velvet rose petals: heavy, cupped, rolling over their own curled lips. */
export default {
 kind:'effect',id:'rose-petals',title:'Rose petals',
 create:ctx=>createFx(ctx,'rose-petals',fx=>{
  sheets(fx,52,PETAL+/* glsl */`
  vec3 bend(vec2 q,vec4 s){float x=q.x*.92,cup=mix(.45,.85,s.x),lip=max(0.,q.y-.30-.10*sin(s.w*9.)),roll=mix(.9,2.1,s.z);
   float y=q.y-lip*lip*roll*.55,z=cup*(x*x*.75+.32*q.y*q.y)-lip*lip*roll*1.25+.05*sin(x*5.+s.y*20.)*(q.y+1.)*.7;return vec3(x*(1.-.13*cup*x*x),y,z-.12);}
  void place(vec4 s,float i,out vec2 p,out float size,out mat3 R,out float fade,out float blur,out float lift){
   float near=smoothstep(.90,.95,i),far=1.-smoothstep(0.,.5,i);size=mix(mix(.12,.40,smoothstep(0.,.9,i)),.80,near)*mix(.85,1.12,s.x);
   float ph=fract(i*17.31+s.y),t=fract(ph+.06*sin(ph*18.8)+uTime*mix(.055,.095,i)),w=1.1+s.x*.9,a=uTime*w+s.z*40.;
   float drift=mix(5.6,-4.4,pow(fract(s.w*1.0+i*7.77),.8));
   // The large foreground petals fall down the two margins and frame the copy instead of crossing it.
   if(near>.5)drift=(fract(i*41.3)>.5?-4.55:2.05)+1.3*t+(s.w-.5)*.4;
   p=vec2(drift-1.3*t+(.55*sin(a)+.16*sin(2.*a+1.))*mix(.55,1.,s.z),mix(3.95+near*.8,-3.95-near*.8,t)+.22*cos(2.*a));
   R=euler(vec3(-.35+1.25*sin(a*.5+s.x*6.),1.0*cos(a),s.w*6.28+uTime*(s.y-.5)*.9+.5*sin(a)));
   fade=1.;blur=near*.6+far*.1;lift=mix(.35,.95,s.z)+near*.3;}`,PETAL+/* glsl */`
  vec3 paint(vec2 q,vec4 s,vec3 n,bool front,float blur){
   float x=q.x*.92,t=(q.y+.96)/1.9,d=outline(q,s),hueShift=s.y;
   vec3 deep=mix(vec3(.34,.0,.045),vec3(.42,.0,.10),hueShift),mid=mix(vec3(.72,.015,.07),vec3(.80,.03,.15),hueShift),lit=mix(vec3(.93,.10,.13),vec3(.97,.22,.30),hueShift);
   float fan=x/(.18+t),veins=.5+.5*sin(fan*30.+2.5*sin(t*6.+s.x*9.)),nap=vnoise(q*vec2(46.,60.)+s.xy*90.);
   vec3 c=mix(mid,deep,smoothstep(.55,.0,t)*.35+.32*smoothstep(.22,.0,d));c=mix(c,lit,smoothstep(.45,1.,t)*.30);c=mix(c,vec3(.98,.80,.62),smoothstep(.20,.02,t)*.85);
   c*=1.+(.07*(veins-.5)*smoothstep(.0,.5,t)+.09*(nap-.5))*(1.-blur);if(!front)c=mix(c,vec3(.88,.22,.30),.34);
   vec3 L=normalize(vec3(-.45,.62,.66));float nl=dot(n,L),dif=smoothstep(-.25,1.,nl),fres=pow(1.-clamp(abs(n.z),0.,1.),2.2),thru=max(0.,-nl);
   float sp=pow(max(0.,dot(n,normalize(L+vec3(0,0,1)))),16.);
   return c*(.24+.92*dif)+lit*lit*vec3(1.,.35,.35)*thru*.45+mix(lit,vec3(1.,.62,.66),.55)*fres*(.34+.18*uDark)+vec3(1.,.72,.72)*sp*.17+lit*smoothstep(.05,.0,d)*.20*(1.-blur);}`)
 })
} satisfies EffectAsset
