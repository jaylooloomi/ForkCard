import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** The meadow at blue hour: fireflies wander above swaying grass, each breathing its own slow lamp. */
export default {
 kind:'effect',id:'fireflies',title:'Fireflies',
 create:ctx=>createFx(ctx,'fireflies',fx=>{
  const BLINK=/* glsl */`float lamp(vec4 s){float t=fract(uTime*mix(.16,.27,s.x)+s.y);return .10+.90*smoothstep(0.,.16,t)*pow(1.-smoothstep(.22,.92,t),1.6);}`
  const WANDER=/* glsl */`vec2 wander(vec4 s,float t){float a=t*mix(.22,.42,s.z),b=s.w*40.;return vec2(sin(a+b)*.75+.34*sin(a*2.3+b*1.7)+.10*sin(a*6.1+b),.42*sin(a*1.3+b*2.1)+.22*sin(a*2.9+b)+.06*sin(a*7.3+b*3.));}`
  fx.field(/* glsl */`vec4 fx(vec2 p){float y=p.y+3.1,n=fbm(rot(.5)*vec2(p.x*.3+uTime*.04,y*.45));float a=smoothstep(4.4,.2,y)*(.35+.9*n);
   float low=exp(-y*.9)*(.6+.8*n);return over(body(mix(vec3(.30,.58,.50),vec3(.04,.15,.16),uDark),a*mix(.42,.55,uDark)),mix(body(vec3(.14,.34,.20),low*.42),vec4(vec3(.16,.34,.08)*low*.5,low*.3),uDark));}`)
  // Grass grows to the very edge: jittered blades evaluated per column, taller and paler behind.
  const grass=(back:boolean)=>/* glsl */`vec4 fx(vec2 p){float y=p.y+3.1;if(y>1.75)return vec4(0);vec4 c=vec4(0);float e=fwidth(p.x)*.9+.002;
   for(int r=0;r<2;r++){float sd=float(r)*31.+${back?'3.':'71.'},cell=${back?'.125':'.115'},g=p.x/cell+float(r)*.5+200.,c0=floor(g);
    for(int k=-4;k<5;k++){float id=c0+float(k),h1=h11(id*1.37+sd),h2=h11(id*2.71+sd),h3=h11(id*4.13+sd);if(h3<.22)continue;
     float x0=(id+.2+.6*h2-float(r)*.5-200.)*cell,H=mix(.50,1.52,h1*h1)*(.66+.34*sin(x0*1.9+sd)*sin(x0*.7+1.))*${back?'1.06':'.80'},v=y/H;if(v>1.)continue;
     float wind=.055*sin(uTime*.8+x0*1.1+h2)+.016*sin(uTime*2.1+h1*20.),x=p.x-x0-((h2-.5)*.42+wind)*v*v*H,w=mix(.030,.046,h3)*pow(1.-v,.62)*(.5+.5*smoothstep(0.,.3,v)),a=smoothstep(w+e,w-e,abs(x));if(a<=0.)continue;
     vec3 lo=${back?'mix(vec3(.30,.48,.42),vec3(.03,.10,.09),uDark)':'mix(vec3(.10,.26,.19),vec3(.012,.045,.035),uDark)'},hi=${back?'mix(vec3(.50,.66,.48),vec3(.09,.22,.14),uDark)':'mix(vec3(.38,.56,.24),vec3(.16,.30,.09),uDark)'};
     vec3 k3=mix(lo,hi,v*(.55+.45*step(0.,x)))+vec3(.42,.46,.06)*pow(.5+.5*sin(uTime*.7+h1*30.),3.)*v*v*${back?'.25':'.55'};c=over(c,body(k3,a*${back?'.86':'1.'}));}}
   return c;}`
  fx.field(grass(true))
  const glowFx=(core:string)=>/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),h=pow(max(0.,1.-d),2.6),m=smoothstep(.40,.0,d);vec3 c=mix(vec3(.62,.86,.10),vec3(1.,.86,.18),m);
   vec4 light=over(body(mix(vec3(.66,.74,.05),vec3(.98,.80,.08),m),h*.85*fade),body(vec3(1.,.98,.62),smoothstep(${core})*fade));
   vec4 dark=vec4(c*h*.95+vec3(1.,1.,.78)*smoothstep(${core}),h*.2)*fade;return mix(light,dark,uDark);}`
  fx.sprites(46,BLINK+WANDER+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){vec2 w=wander(s,uTime+90.);pos=vec3(mix(-4.5,4.5,fract(i+s.x*.12))+w.x*.6,mix(-2.3,1.6,pow(s.w,1.5))+w.y*.7,0.);size=vec2(mix(.09,.17,s.z));angle=0.;fade=lamp(s)*.9;}`,glowFx('.16,.04,d'))
  fx.field(grass(false)).position.z=1.1
  // Near insects: warm pool of light, then a tiny body with beating wings, facing its flight.
  const near=/* glsl */`vec3 fly(vec4 s,float i){vec2 h=vec2(mix(-4.1,4.1,i),mix(-1.9,.7,fract(i*3.7+s.y*.35)));vec2 a=wander(s,uTime+50.),b=wander(s,uTime+50.12);return vec3(h+a*.9,atan(b.y-a.y,b.x-a.x));}`
  const lampMesh=fx.sprites(13,BLINK+WANDER+near+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){vec3 f=fly(s,i);pos=vec3(f.xy,0.);size=vec2(mix(.38,.62,s.x));angle=0.;fade=lamp(s);}`,glowFx('.10,.02,d'))
  const bodyMesh=fx.sprites(13,BLINK+WANDER+near+/* glsl */`varying float vL;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){vec3 f=fly(s,i);pos=vec3(f.xy,0.);size=vec2(mix(.15,.22,s.x));pos.x+=cos(f.z)*size.x*.42;pos.y+=sin(f.z)*size.x*.42;angle=f.z;fade=1.;vL=lamp(s);}`,
  /* glsl */`varying float vL;float el(vec2 q,vec2 c,vec2 r){return (length((q-c)/r)-1.)*min(r.x,r.y);}
  vec4 fx(vec2 q,vec4 s,float fade){float e=fwidth(q.x)+.01,beat=.75+.25*sin(uTime*23.+s.y*9.);vec4 c=vec4(0);
   for(int k=0;k<2;k++){float g=k==0?1.:-1.;vec2 w=rot(-g*(1.05+.35*beat))*(q-vec2(.10,g*.05));c=over(c,body(mix(vec3(.45,.55,.50),vec3(.70,.85,.70),uDark),smoothstep(e,-e,el(w,vec2(-.02,0.)+vec2(.36,0.),vec2(.36,.13)))*.34));}
   vec3 shell=mix(vec3(.13,.09,.05),vec3(.20,.15,.09),uDark);c=over(c,body(mix(shell*1.4,vec3(1.,.93,.32),.25+.75*vL),smoothstep(e,-e,el(q,vec2(-.36,0.),vec2(.26,.15)))));
   c=over(c,body(shell,smoothstep(e,-e,el(q,vec2(.0,0.),vec2(.26,.135)))));c=over(c,body(vec3(.72,.24,.08),smoothstep(e,-e,el(q,vec2(.27,0.),vec2(.10,.11)))));c=over(c,body(shell*.7,smoothstep(e,-e,el(q,vec2(.39,0.),vec2(.065,.07)))));
   return c;}`)
  bodyMesh.geometry.setAttribute('aSeed',lampMesh.geometry.getAttribute('aSeed'))
 },3.6)
} satisfies EffectAsset
