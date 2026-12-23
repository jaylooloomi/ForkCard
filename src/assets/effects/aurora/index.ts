import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Polar curtains: three folded sheets of light hanging over a low horizon, each with its own hem, rays and drift. */
export default {
 kind:'effect',id:'aurora',title:'Aurora',
 create:ctx=>createFx(ctx,'aurora',fx=>{
  fx.field(/* glsl */`uniform float uBack;
  /* The miniature window is a dark room even on white stock: there light must add, not print as ink. */
  float room(vec2 p){float f=smoothstep(.0,-.09,length(vec2(p.x-3.165,max(p.y-1.51,0.)))-1.40)*smoothstep(-2.92,-2.83,p.y),b=smoothstep(-.45,-.54,p.y)*smoothstep(-2.92,-2.83,p.y)*smoothstep(4.58,4.49,abs(p.x));return max(uDark,mix(f,b,uBack));}
  float dk=0.;
  vec4 lit(vec3 c,float halo,float core){
   halo=clamp(halo,0.,1.);core=clamp(core,0.,1.);vec4 dark=vec4(c*halo+core,max(core*.9,halo*.18));
   float a=pow(halo,.68)*.94;vec4 ink=vec4(mix(c*c*.55+c*.38,c,halo)*a,a);ink=vec4(mix(ink.rgb,mix(vec3(1.),c,.08),core),max(ink.a,core));return mix(ink,dark,dk);}
  /* Recede behind the copy, the QR corner and the miniature world. */
  float stage(vec2 p){float copy=smoothstep(-1.85,-.75,p.y)*(1.-smoothstep(.9,2.,p.x)),win=smoothstep(1.5,2.3,p.x);
   float front=(1.-.55*copy)*(1.-.42*win),back=(1.-.62*smoothstep(-.85,.2,p.y))*(1.-smoothstep(.2,1.7,p.x)*smoothstep(-1.,-.15,p.y))*(1.-.22*smoothstep(-.4,-.8,p.y));return mix(front,back,uBack);}
  /* One sheet. hem = lower edge; rays climb from it and fan out towards the zenith. */
  vec4 curtain(vec2 p,float base,float amp,float seed,float gain,float tall){
   float t=uTime*.16+seed*9.,w=p.x+.32*sin(p.y*.9+t);
   float fold=w*.74+.55*sin(w*.83+t*.9)+.24*sin(w*2.1-t*1.3+seed*4.);
   float hem=base+amp*sin(fold*1.25+seed*5.)+amp*.34*sin(fold*3.3+t)+p.x*.07;
   float d=p.y-hem,r=fold*2.2-p.x*.10*d;
   /* Where a pleat turns edge-on we look through more of the sheet, so it burns brighter. */
   float pleat=pow(.5+.5*cos(fold*1.25+seed*5.+.7),2.);
   float broad=vnoise(vec2(r*1.15-t*.8,seed*31.+t*.35)),mid=vnoise(vec2(r*3.6+t*.4,seed*17.)),fine=vnoise(vec2(r*11.,seed*7.+t*.8));
   float ray=(.16+.44*mid+.62*fine*fine)*(.16+.90*smoothstep(.22,.85,broad)+.5*pleat);
   float len=tall*(.42+.9*broad*mid+.35*fine),sheet=smoothstep(-.13,.05,d)*exp(-max(d,0.)/len);
   float lip=exp(-abs(d-.05)*mix(11.,3.5,mid))*(.06+.94*pow(broad,1.6));
   vec3 c=mix(vec3(.16,.96,.58),vec3(.05,.70,.90),smoothstep(.10,.75,d/tall+.35*(mid-.5)));
   c=mix(c,vec3(.50,.28,.98),smoothstep(.55,1.5,d/tall+.3*mid));
   c=mix(vec3(1.,.24,.62),c,smoothstep(-.10,.16,d));
   return lit(c,(sheet*ray*1.5+lip*.55)*gain,lip*ray*.40*gain);
  }
  vec4 fx(vec2 p){
   dk=room(p);
   float hz=mix(-2.02,-1.62,uBack),t=uTime;
   /* Night air: a dusk-ink wash gives pale stock a sky for the light to live in. */
   float cloud=fbm(p*vec2(.42,.8)+vec2(t*.02,3.)),low=smoothstep(hz+2.3,hz-1.1,p.y+.9*(cloud-.5));
   vec4 c=body(mix(vec3(.10,.24,.36),vec3(.07,.10,.27),smoothstep(hz+.5,hz-1.2,p.y)),low*mix(.80,.30,dk));
   vec2 g=p*5.2,id=floor(g),f=fract(g)-.5;float h=h21(id);
   float star=step(.80,h)*smoothstep(.10,.0,length(f-(h22(id)-.5)*.7))*(.45+.55*sin(t*(1.+2.*h)+h*60.));
   c=over(c,vec4(vec3(.86,.95,1.)*star,star)*low*.9);
   c=over(c,curtain(p,hz+1.15,.30,.37,.50,.85));
   c=over(c,curtain(p,hz+.42,.42,.71,.78,1.15));
   c=over(c,curtain(p,hz-.42,.40,.13,1.,1.45));
   return c*stage(p);}`,{uBack:{value:ctx.mode==='back'?1:0}})
 },9)
} satisfies EffectAsset
