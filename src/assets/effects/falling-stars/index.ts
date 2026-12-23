import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A meteor shower from one radiant: bright heads burn in, leave tapering wakes, and cool over a quiet star field. */
export default {
 kind:'effect',id:'falling-stars',title:'Falling stars',
 create:ctx=>createFx(ctx,'falling-stars',fx=>{
  fx.field(/* glsl */`vec4 fx(vec2 p){
   vec2 w=rot(.55)*p;float a=fbm(w*vec2(.34,.62)+vec2(uTime*.02,0.)),b=fbm(w*vec2(.5,1.)*1.4+a*1.8-vec2(uTime*.03,0.));
   float sky=smoothstep(mix(1.5,2.6,uDark),-2.4,p.y+(a-.5)*2.6);
   float band=exp(-pow((dot(p,vec2(-.42,.91))+1.15+(a-.5)*1.3)/.85,2.));
   vec3 night=mix(vec3(.12,.20,.62),vec3(.40,.26,.80),smoothstep(.30,.75,b));
   vec4 pale=body(night,clamp(sky*sky*.62+band*b*.26,0.,.72)),dark=vec4(mix(vec3(.10,.16,.42),vec3(.42,.26,.62),b)*(sky*.30+band*b*.85),(sky*.3+band*.1));
   return mix(pale,dark,uDark);}`)
  const STAR=/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),core=smoothstep(.17,.03,d),h=pow(max(0.,1.-d),3.);
   float spike=(smoothstep(.055*(1.-abs(q.y)),0.,abs(q.x))*pow(1.-abs(q.y),2.)+smoothstep(.055*(1.-abs(q.x)),0.,abs(q.y))*pow(1.-abs(q.x),2.));
   vec3 c=mix(vec3(.55,.70,1.),vec3(1.,.78,.42),step(.55,s.w));float k=clamp(core+spike*.85,0.,1.);
   return mix(over(body(mix(vec3(.24,.24,.62),c*.8,.35),h*.38*fade),body(mix(c,vec3(1.,.99,.92),.55),k*fade)),vec4(c*h*.5+mix(c,vec3(1.),.6)*k,k*.6)*fade,uDark);}`
  fx.sprites(150,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float b=pow(s.z,7.);
   pos=vec3(mix(-4.7,4.7,fract(i*92.7+s.x*.4)),mix(-2.75,2.8,pow(s.y,1.35)),0.);size=vec2(mix(.030,.24,b)+.025*s.w);angle=.12;fade=(.52+.48*sin(uTime*mix(.7,1.7,s.x)+s.w*50.))*mix(.75,1.,b);}`,STAR)
  // Each quad is one whole flight path; the fragment runs the head along it and lets the wake cool behind.
  const meteor=(near:boolean)=>[/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float life=uTime/${near?'mix(7.,10.,s.x)':'mix(4.5,7.5,s.x)'}+i+s.y*.12,c=floor(life);vec2 r=h22(vec2(c*1.7+i*97.,s.z*40.));
   float len=${near?'mix(1.7,2.1,r.y)':'mix(.75,1.35,r.y)'};angle=-1.02+(r.x-.5)*.10;size=vec2(${near?'.34':'.15'},len);
   pos=vec3(mix(-3.4,4.2,fract(r.x+i*3.)),${near?'mix(-1.3,.3,r.y)':'mix(-2.1,2.2,h11(r.x*90.+c))'},0.);fade=fract(life);}`,/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){
   float t=fade*${near?'5.2':'4.2'};if(t>2.6)return vec4(0);float run=min(t,1.),hp=-1.06*(1.-pow(1.-run,1.7))*1.9+.92;hp=max(hp,-.90);
   float back=(q.y-hp),alive=smoothstep(1.02,.90,t),ago=clamp(back*.55,0.,1.);
   float w=mix(mix(.30,.13,uDark),.03,clamp(back*.55,0.,1.))*(1.+.5*vnoise(vec2(q.y*9.,s.w*30.))),along=smoothstep(-.03,.02,back)*exp(-back*mix(1.1,3.4,smoothstep(.5,2.2,t)))*smoothstep(1.,.75,q.y);
   float cool=smoothstep(2.5,.7,t),core=smoothstep(w,0.,abs(q.x))*along*cool,halo=exp(-abs(q.x)*${near?'5.2':'4.6'})*along*cool*smoothstep(1.,.6,abs(q.x));
   vec2 hd=vec2(q.x,back*${near?'5.6':'8.'});float hl=length(hd),head=smoothstep(${near?'.24,.07':'.30,.08'},hl)*alive*smoothstep(0.,.06,t),bloom=pow(max(0.,1.-hl),2.4)*alive;
   float cell=floor(q.y*34.),h=h11(cell+s.w*77.),grit=step(.62,h)*smoothstep(.36,.10,length(vec2((q.x-(h11(cell*3.1+s.z*50.)-.5)*.9*min(1.,.25+back)),(fract(q.y*34.)-.5)*${near?'.16':'.2'}))*3.)*along*cool;
   vec3 hot=mix(vec3(1.,.62,.20),vec3(1.,.90,.62),exp(-back*2.2)),tail=mix(vec3(.96,.46,.24),vec3(.45,.50,1.),smoothstep(.1,.95,back));
   vec4 pale=over(body(mix(vec3(.96,.55,.14),vec3(.34,.30,.80),smoothstep(.1,.9,back)),clamp(halo*.62+bloom*.6,0.,1.)),body(mix(hot,vec3(1.,.97,.86),head),clamp(core*.95+head+grit,0.,1.)));
   vec4 dark=vec4(tail*(halo*.62)+vec3(1.,.72,.36)*bloom*.8+hot*(core+grit)+vec3(1.,.98,.92)*head,clamp(core*.5+head,0.,1.));return mix(pale,dark,uDark);}`] as const
  fx.sprites(17,...meteor(false));fx.sprites(7,...meteor(true))
 },3.4)
} satisfies EffectAsset
