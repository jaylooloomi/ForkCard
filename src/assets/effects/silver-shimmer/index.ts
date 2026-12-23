import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Two sheets of drawn silver wire undulating through each other; light runs along every filament where the wave faces the lamp. */
const WAVE=/* glsl */`uniform float uBack;
/* Sheet geometry at x: centre, half width (it pinches and turns over, going negative), crest phase. */
vec3 sheet(float x,float k){float t=uTime*.17+k*2.7,base=mix(-1.95,-1.62,uBack)+(k*2.-1.)*.12;
 float mid=base+.40*sin(x*.62+t+k*1.6)+.13*sin(x*1.45-t*1.4)+.055*x,wide=(.30+.62*cos(x*.47-t*.8+k*2.1+.5))*mix(1.,.8,uBack);
 return vec3(mid,wide,x*.9-t*1.8+k*2.);}
`
export default {
 kind:'effect',id:'silver-shimmer',title:'Silver shimmer',
 create:ctx=>{
  const uBack={value:ctx.mode==='back'?1:0}
  return createFx(ctx,'silver-shimmer',fx=>{
  fx.field(WAVE+/* glsl */`
  vec4 wires(vec2 p,float k,float count){
   vec3 g=sheet(p.x,k);float w=abs(g.y)+.05,v=(p.y-g.x)/(g.y<0.?-w:w);if(abs(v)>1.35)return vec4(0.);
   /* wires bow inside the sheet so spacing is never mechanical */
   float a=v+.11*sin(v*3.+p.x*.8+uTime*.2),u=a*count*.5,id=floor(u),f=abs(fract(u)-.5)*2.,aa=clamp(fwidth(u)*2.,.02,2.);
   float r=h11(id+k*50.),thick=mix(.30,.62,r),line=smoothstep(thick+aa,thick-aa*.6,f);line=mix(line,.42,smoothstep(.7,1.5,aa));
   float inside=smoothstep(1.,.90,abs(v));
   /* Cylindrical highlight per wire × broad sheet reflection × a pulse of light travelling along it */
   float turn=sin(g.z+v*1.5),broad=smoothstep(-.35,.95,turn),hot=pow(max(0.,sin(g.z*1.35+v*2.2+.6*r+uLook.x*1.2)),9.);
   float run=pow(.5+.5*sin(p.x*1.7-uTime*mix(.7,1.5,r)+r*40.),14.),round=1.-f*f*.75;
   float l=clamp((.10+.55*broad)*round+hot*.75+run*.40,0.,1.);
   vec3 c=mix(vec3(.20,.24,.33),vec3(.70,.76,.85),smoothstep(0.,.55,l));c=mix(c,vec3(1.),smoothstep(.55,.95,l));
   float veil=inside*(.10+.16*broad);
   vec4 o=body(mix(vec3(.46,.51,.62),vec3(.30,.36,.48),uDark),veil*mix(1.,.8,uDark));
   return over(o,body(c,line*inside*mix(.94,.35+.65*l,uDark)));}
  vec4 fx(vec2 p){
   vec4 c=vec4(0.);
   for(float k=0.;k<2.;k++){vec3 g=sheet(p.x-.08,k);float w=abs(g.y)+.05,d=abs(p.y+.17-g.x)-w;c=over(c,body(vec3(.18,.20,.30),mix(.26,.34,uDark)*smoothstep(.22,-.20,d)));}
   c=over(c,wires(p,0.,15.));c=over(c,wires(p,1.,19.));
   float win=mix(smoothstep(1.5,2.3,p.x)*.32,.38,uBack);return c*(1.-win);}`,{uBack})
  /* needle glints ride the crests */
  fx.sprites(58,WAVE+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float rate=mix(.26,.60,s.z),n=floor(uTime*rate+s.x),t=fract(uTime*rate+s.x),x=mix(-4.6,4.6,fract(s.y+n*.618));
   vec3 g=sheet(x,step(.5,s.w));pos=vec3(x,g.x+g.y*(h11(n*3.1+s.w*77.)*2.-1.)*.92,0.);
   float crest=smoothstep(.1,.9,sin(g.z*1.35));size=vec2(mix(.10,.50,pow(fract(s.w*7.),4.)));angle=.10;fade=pow(sin(t*3.1416),4.)*(.25+.75*crest);}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){vec2 a=abs(q);float d=length(q),x=exp(-a.y*36.)*pow(max(0.,1.-a.x),2.)+exp(-a.x*36.)*pow(max(0.,1.-a.y),2.),core=exp(-d*d*120.);
   vec4 c=body(vec3(.24,.30,.44),(1.-uDark)*.40*pow(max(0.,1.-d),2.)*fade);return over(c,glow(vec3(.72,.82,1.),(x*.55+pow(max(0.,1.-d),3.)*.35)*fade*uDark,(core+x*.9)*fade));}`,{uBack})
 },4)}
} satisfies EffectAsset
