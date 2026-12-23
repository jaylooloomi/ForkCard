import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Three depths of falling code: invented stroke glyphs, bright leading characters, phosphor tails that mutate as they fade. */
export default {
 kind:'effect',id:'digital-rain',title:'Digital rain',
 create:ctx=>createFx(ctx,'digital-rain',fx=>{
  fx.field(/* glsl */`uniform float uBack;
  float stage(vec2 p){float copy=smoothstep(-1.75,-.45,p.y)*(1.-smoothstep(.8,1.9,p.x)),win=smoothstep(1.5,2.3,p.x);
   float front=(1.-.62*copy)*(1.-.62*win),back=(1.-.70*smoothstep(-1.,.3,p.y))*(1.-smoothstep(.2,1.7,p.x)*smoothstep(-1.,-.15,p.y));return mix(front,back,uBack);}
  /* The miniature window is a dark room even on white stock: there light must add, not print as ink. */
  float room(vec2 p){float f=smoothstep(.0,-.09,length(vec2(p.x-3.165,max(p.y-1.51,0.)))-1.40)*smoothstep(-2.92,-2.83,p.y),b=smoothstep(-.45,-.54,p.y)*smoothstep(-2.92,-2.83,p.y)*smoothstep(4.58,4.49,abs(p.x));return max(uDark,mix(f,b,uBack));}
  float stroke(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/max(dot(b,b),1e-4),0.,1.));}
  /* An asemic character: a crossbar, a stem and two free strokes on a 3 × 4 lattice, joined like brush katakana. */
  float glyph(vec2 q,float r){
   vec4 h=vec4(h11(r*91.7),h11(r*47.3+3.),h11(r*23.9+7.),h11(r*67.1+11.));
   float top=.86-.18*floor(h.x*3.),sx=.18+.32*floor(h.y*3.);
   float d=stroke(q,vec2(.18,top),vec2(.82,top));
   d=min(d,stroke(q,vec2(sx,.90),vec2(sx-(h.z>.6?.18:0.),.12)));
   vec2 a=vec2(.18+.32*floor(h.z*3.),.5),b=vec2(h.w>.5?.82:.18,h.x>.5?.14:.66);d=min(d,stroke(q,a,b));
   if(h.y>.45)d=min(d,stroke(q,vec2(.18,.14+.36*floor(h.w*2.)),vec2(.82,.14+.36*floor(h.w*2.))));
   if(h.w<.35)d=min(d,length(q-vec2(.80,.84))-.02);
   return d;}
  /* One plane of rain. Column pitch, speed, tail and start are independent, so the eye sees falling strands, not a table. */
  vec4 plane(vec2 p,float w,float seed,float blur,float gain,float dk){
   float col=floor(p.x/w+seed*3.7),r=h11(col*1.7+seed*31.),r2=h11(col*3.3+seed*17.);if(r2<.20)return vec4(0.);
   float x=fract(p.x/w+seed*3.7),hgt=w*1.28,flow=uTime*mix(.8,2.1,r)*(.55+w),y=(p.y+3.1)/hgt+r*9.,row=floor(y);
   float len=mix(9.,24.,r2)*(.24/w+.35),c=(row+flow/hgt)/len+r2*7.,u=fract(c),cyc=floor(c);
   float gone=(1.-u)*len;                       /* rows behind the leading glyph … u=0 is the head */
   float lead=u*len,head=smoothstep(1.02,.0,lead),tail=pow(1.-u,1.7);
   float change=floor(uTime*mix(.7,5.,step(.86,h21(vec2(row,col))))+h21(vec2(col,row))*8.);
   vec2 q=vec2((x-.5)*1.12+.5,(fract(y)-.5)*1.24+.5);float d=glyph(q,h21(vec2(row+cyc*7.,col*3.+change*13.+seed)));
   float th=.052,ink=smoothstep(th+blur,th-blur*.6-.012,d),aura=exp(-max(d,0.)*mix(9.,5.,blur*4.));
   vec3 green=mix(vec3(.03,.62,.42),vec3(.20,1.,.52),tail);
   float a=tail*gain;
   vec4 light=over(body(vec3(.55,.95,.80),aura*(tail*.20+head*.45)*gain),body(mix(vec3(.02,.42,.30),vec3(.00,.17,.13),tail),ink*(.18+.82*tail)*gain));
   light=over(light,body(vec3(.0,.72,.44),ink*head*gain));
   float halo=clamp((ink*.95+aura*.20)*a+aura*head*.45*gain,0.,1.),hot=ink*head*gain*.95;vec4 dark=vec4(green*halo+hot,max(hot*.9,halo*.18));
   return mix(light,dark,dk);}
  vec4 fx(vec2 p){
   /* rain arrives in fronts, densest over the open lower half */
   float dk=room(p),front=.62+.38*vnoise(vec2(p.x*.55+uTime*.05,uTime*.10));
   vec4 c=body(mix(vec3(.62,.88,.78),vec3(.0,.06,.05),dk),.30*smoothstep(.2,-3.1,p.y)*front);
   c=over(c,plane(p,.135,1.,.10,.42*front,dk));c=over(c,plane(p,.235,2.,.035,.95*front,dk));
   if(fract(sin(floor(p.x/.62+7.4)*12.7)*431.)>.52)c=over(c,plane(p,.62,2.,.20,.30,dk));
   return c*stage(p);}`,{uBack:{value:ctx.mode==='back'?1:0}})
 },4)
} satisfies EffectAsset
