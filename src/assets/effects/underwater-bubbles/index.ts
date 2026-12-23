import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Looking up from the reef: trains of wobbling air rise from a few vents through shafts of sea light. */
export default {
 kind:'effect',id:'underwater-bubbles',title:'Underwater bubbles',
 create:ctx=>createFx(ctx,'underwater-bubbles',fx=>{
  fx.field(/* glsl */`
  float web(vec2 uv,float t){vec2 p=mod(uv*6.28318,6.28318)-250.,i=p;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)*200.),p.y/(cos(i.y+k)*200.)));}return pow(abs(1.17-pow(c*.25,1.4)),8.);}
  vec4 fx(vec2 p){float y=p.y+3.1,n=fbm(rot(.5)*vec2(p.x*.3+uTime*.05,p.y*.42));
   float deep=smoothstep(5.8,.2,y)*(.55+.75*n);vec2 src=p-vec2(5.6,6.4);float a=atan(src.x,-src.y);
   float ray=smoothstep(.42,.85,vnoise(vec2(a*9.+uTime*.10,3.))*.6+vnoise(vec2(a*21.-uTime*.13,9.))*.4)*smoothstep(-3.2,1.6,p.y);
   float floorL=smoothstep(1.5,.2,y),c=web(vec2(p.x,y*2.3)*.17+.03*vec2(n),uTime*.42+20.)*floorL;
   vec3 sea=mix(vec3(.10,.62,.72),vec3(.05,.34,.58),smoothstep(3.6,0.,y));
   vec4 k=mix(body(sea,deep*.50),vec4(sea*vec3(.55,.62,.72)*deep*.55,deep*.5),uDark);
   k=over(k,mix(body(vec3(.93,1.,.98),ray*.40*smoothstep(3.4,1.2,y+n)),vec4(vec3(.30,.78,.82)*ray*.26,0.),uDark));
   return over(k,mix(body(vec3(.96,1.,.95),min(1.,c)*.75),vec4(vec3(.42,.95,.88)*c*.42,0.),uDark));}`)
  const BUB=(near:boolean)=>/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){
   float wob=uTime*(3.+3.*s.w)+s.x*40.,a0=atan(q.y,q.x);q*=1.08+.035*sin(a0*2.+wob)+.02*sin(a0*3.-wob*1.3);
   float d=length(q),e=${near?'.09':'fwidth(d)*1.2'},a=smoothstep(1.,1.-e-.01,d);if(a<=0.)return vec4(0);
   float z=sqrt(max(0.,1.-d*d)),fr=pow(1.-z,2.4);vec3 n=vec3(q,z);
   vec3 water=mix(vec3(.16,.55,.66),vec3(.12,.50,.62),uDark),lift=mix(vec3(.80,.97,.98),vec3(.55,.92,.95),uDark);
   /* A bubble is a diverging lens: sky light pools low inside, the rim goes dark, then flares. */
   vec3 c=mix(water,lift,smoothstep(.35,-.95,q.y+q.x*-.25)*.85);float rim=smoothstep(.52,.90,d)*smoothstep(1.02,.93,d);
   c=mix(c,mix(vec3(.02,.24,.36),vec3(.04,.26,.36),uDark),rim*smoothstep(-.7,.8,q.y)*.85);
   float bounce=smoothstep(.11,.0,abs(d-.80))*pow(max(0.,dot(normalize(q+.0001),normalize(vec2(.45,-.90)))),3.);
   vec3 film=.5+.5*cos(6.283*(vec3(0.,.33,.67)+d*1.6+q.y*.5+s.z));c+=film*fr*.30;c+=bounce*.75;
   float alpha=mix(.16,.92,smoothstep(.45,.97,d))+bounce*.5;
   vec2 h=rot(.72)*(q-vec2(-.42,.48));float glint=smoothstep(1.,.45,length(h/vec2(.27,.115)))+.75*smoothstep(1.,.3,length((q-vec2(-.66,.10))/vec2(.065,.10)));
   vec4 k=body(c,clamp(alpha,0.,1.)*a*${near?'.62':'1.'});return over(k,body(vec3(1.),clamp(glint,0.,1.)*a*${near?'.8':'1.'}))*fade;}`
  // Vents repeat, so bubbles arrive in trains; larger ones climb faster and zigzag wider.
  const rise=(size:string,speed:string,loose:string)=>/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float r=${size},life=uTime*(${speed})+s.y,t=fract(life),c=floor(life),v=floor(h11(c*3.3+i*511.)*6.),vx=-4.1+v*1.62+.5*sin(v*4.7);
   float up=t*(1.+.18*t)/1.18,z=t*mix(16.,26.,s.x)+s.z*30.;pos=vec3(vx+(h11(c*7.7+i*211.)-.5)*(${loose})*(.35+t)+.16*sin(z)*(.4+t)+.35*sin(uTime*.25+v)*t,-3.0+up*5.9,0.);
   float q=.10*sin(z*2.);size=vec2(r*(1.+q),r*(1.-q))*mix(.82,1.12,t);angle=.22*cos(z);fade=smoothstep(0.,.05,t)*smoothstep(1.,.93,t);}`
  fx.sprites(120,rise('mix(.022,.055,s.z)','mix(.09,.15,s.x)','2.2'),BUB(false))
  fx.sprites(46,rise('mix(.08,.20,s.z*s.z)','mix(.10,.16,s.z)','1.9'),BUB(false))
  fx.sprites(7,rise('mix(.30,.46,s.z)','mix(.085,.12,s.z)','3.4'),BUB(false))
  fx.sprites(4,rise('mix(.55,.75,s.z)','mix(.10,.13,s.z)','4.'),BUB(true))
 },4.2)
} satisfies EffectAsset
