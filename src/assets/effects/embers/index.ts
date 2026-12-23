import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

const NOISE=/* glsl */`
float gn(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 float a=dot(h22(i)*2.-1.,f),b=dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),c=dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),d=dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1));
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float gf(vec2 p){float a=.6,v=0.;for(int i=0;i<FX_OCTAVES-1;i++){v+=a*gn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}`

/** The last hour of a bonfire: faceted charcoal breathing along the lower edge, sparks torn upward on curling air. */
export default {
 kind:'effect',id:'embers',title:'Embers',
 create:ctx=>createFx(ctx,'embers',fx=>{
  fx.field(NOISE+/* glsl */`
  vec3 heat(float h){return h<.5?mix(vec3(.34,.02,.0),vec3(1.,.27,.03),h*2.):mix(vec3(1.,.27,.03),vec3(1.,.83,.42),h*2.-1.);}
  /* One convex chunk of charcoal: nearest of seven tilted planes, so every lump has real facets. */
  vec4 coal(vec2 q,float id,float breath,float px){
   float z=9.,z2=9.;vec3 n=vec3(0,0,1);
   for(int k=0;k<7;k++){float fk=float(k),h=h11(id*17.3+fk*3.7),a=fk*1.0472+h*1.1,ct=k==6?.95:mix(.2,.62,h11(id*5.1+fk*9.2)),st=sqrt(1.-ct*ct);
    vec3 m=vec3(cos(a)*st,sin(a)*st,ct);float d=(mix(.62,.86,h11(id+fk*7.7))-dot(m.xy,q))/ct;if(d<z){z2=z;z=d;n=m;}else z2=min(z2,d);}
   float e=px*1.6,a=smoothstep(-e,e,z);if(a<=0.)return vec4(0);
   float grain=gf(q*3.1+id*9.),fine=gn(q*13.+id*31.),lit=max(0.,dot(n,normalize(vec3(-.35,.8,.45))));
   vec3 c=mix(vec3(.075,.062,.06),vec3(.17,.14,.13),lit)*(1.+fine*.5);
   float ash=smoothstep(-.12,.34,grain+n.y*.42+lit*.18-.12);c=mix(c,vec3(.56,.52,.49)*(.5+.6*lit)*(1.+fine*.35),ash*.62);
   float under=smoothstep(.35,-.75,q.y+n.y*.35),seam=smoothstep(.2,0.,z2-z);
   float hot=clamp((under*.95+seam*.42-ash*.5+grain*.75+fine*.18)*breath,0.,1.);
   c=mix(c,heat(hot),smoothstep(.16,.62,hot));
   return vec4(c,a);}
  uniform float uSink;vec4 fx(vec2 p){
   p.y+=uSink;float px=fwidth(p.x),y=p.y+3.1,wind=.72+.4*gn(vec2(p.x*.32-uTime*.22,uTime*.16));
   vec2 q=rot(.6)*vec2(p.x*.42,y*.42-uTime*.2);float n=gf(q+.6*vec2(gn(q*1.3+4.),gn(q*1.3+9.)));
   float air=exp(-y*mix(1.25,.95,uDark))*(1.+n*1.5)*smoothstep(4.4,1.2,y);air=max(0.,air)*wind;
   vec4 c=glow(mix(vec3(.98,.24,.05),vec3(1.,.5,.14),air),air*mix(.62,.72,uDark),0.);
   if(y<1.5){
    float bed=smoothstep(.86,.35,y+.22*gn(vec2(p.x*.9,3.))),core=bed*(.7+.5*gn(vec2(p.x*1.7,y*2.-uTime*.3)));c=over(c,vec4(heat(clamp(core*wind*1.15,0.,1.)),1.)*bed);
    for(int r=0;r<3;r++){float fr=float(r),sp=mix(.40,.50,fr*.5),row=.66-.20*fr,gx=p.x/sp+fr*.37+20.,i0=floor(gx);
     for(int k=-2;k<3;k++){float id=i0+float(k),h=h11(id*1.31+fr*57.+44.),h2=h11(id*2.77+fr*13.+90.);
      vec2 o=vec2((gx-id-.5-(h-.5)*.3)*sp,y-row-(h2-.5)*.2-.1*sin(id*.9+fr*2.));float s=mix(.22,.33,h2);
      float breath=wind*(.72+.42*sin(uTime*(.7+h*.6)+h2*20.));
      vec4 l=coal(rot((h-.5)*2.4)*o/s,id+fr*61.,breath,px/s);
      l.rgb*=mix(.62,1.,fr*.5);c=over(c,body(l.rgb,l.a));}}}
   return c;}`,{uSink:{value:fx.face==='back'?.26:0}})
  // Two depths of sparks: fine distant grit, then a few large, slower, slightly defocused flakes.
  const place=(near:number)=>/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float speed=mix(.075,.19,s.x)*${near?'.8':'1.'},life=uTime*speed+s.y,t=fract(life),cyc=floor(life),r1=h11(cyc*3.1+i*911.),r2=h11(cyc*5.7+i*377.);
   float w=s.x*30.+cyc*4.,top=mix(2.2,5.8,pow(r2,1.3));
   pos=vec3(mix(-4.7,4.7,r1)+.42*sin(t*6.+w)*(.3+t)+.22*sin(t*15.+w*2.)*t+t*.75,-2.5+top*(1.-pow(1.-t,1.7)),0.);
   vec2 v=vec2(2.5*cos(t*6.+w)*(.3+t)+3.3*cos(t*15.+w*2.)*t+.75,top*1.7*pow(1.-t,.7)+.4);angle=-atan(v.x,v.y);
   float r=${near?'mix(.07,.115,s.z)':'mix(.030,.066,s.z*s.z)'};size=vec2(r,r*mix(1.1,3.1,clamp(length(v)/9.,0.,1.)))*1.5;
   fade=smoothstep(0.,.05,t)*pow(1.-t,.8)*(.72+.28*sin(uTime*(6.+8.*s.x)+s.y*40.));}`
  const look=(soft:number)=>/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){
   float d=length(q),body0=smoothstep(${soft?'.62,.18':'.46,.26'},d+.07*sin(atan(q.y,q.x)*3.+s.w*20.)),core=smoothstep(.40,.10,d),halo=pow(max(0.,1.-d),2.);
   vec3 rim=mix(mix(vec3(.88,.20,.03),vec3(.72,.07,.01),uDark),mix(vec3(.93,.24,.02),vec3(1.,.33,.04),uDark),fade),hot=mix(vec3(.98,.34,.04),mix(vec3(1.,.52,.06),vec3(1.,.88,.5),uDark),smoothstep(.0,.6,fade));
   vec4 g=vec4(rim*halo*.75,halo*mix(.55,.1,uDark));vec4 b=vec4(mix(rim,hot,core),1.)*body0;
   return over(g,b)*smoothstep(0.,.35,fade)${soft?'*.72':''};}`
  fx.sprites(130,place(0),look(0));fx.sprites(16,place(1),look(1))
 },4.4)
} satisfies EffectAsset
