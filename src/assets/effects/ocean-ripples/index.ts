import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Shoreline from above: clear water slides up the card, lays down a lace of foam, and draws back over wet sand. */
export default {
 kind:'effect',id:'ocean-ripples',title:'Ocean ripples',
 create:ctx=>createFx(ctx,'ocean-ripples',fx=>{
  fx.field(/* glsl */`
  float web(vec2 uv,float t){vec2 p=mod(uv*6.28318,6.28318)-250.,i=p;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)*200.),p.y/(cos(i.y+k)*200.)));}return pow(abs(1.17-pow(c*.25,1.4)),8.);}
  /* Distance to the nearest drifting air pocket: foam is what is left between round holes. */
  float lace(vec2 p,float t){vec2 i=floor(p),f=p-i;float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),h=h22(i+g),o=g+.5+.42*sin(t+6.283*h)-f;float d=dot(o,o);if(d<a){b=a;a=d;}else b=min(b,d);}return mix(sqrt(a),1.-(sqrt(b)-sqrt(a)),.25);}
  float swash(float t){return t<.36?1.-pow(1.-t/.36,2.4):1.-smoothstep(.36,1.,t);}
  float edge(float x,float k,float c){return .30*sin(x*.62+k*2.1+c*1.7)+.17*sin(x*1.37-k*1.3+c*2.9)+.10*sin(x*2.9+c*5.1+uTime*.25)+.22*(vnoise(vec2(x*1.7+c*9.,uTime*.16+k*7.))-.5);}
  vec4 fx(vec2 p){
   vec2 wq=p+.10*(vec2(vnoise(p*1.7+uTime*.22),vnoise(p*1.7+9.-uTime*.2))-.5);vec4 c=vec4(0);
   
   /* Wet sand remembers the highest reach and dries upward. */
   float wet=0.,y=wq.y;
   for(int k=0;k<2;k++){float ph=uTime/10.5+float(k)*.5+.17,t=fract(ph),n=floor(ph)+float(k)*31.,reach=mix(-1.75,-1.05,h11(n+3.)),top=mix(-3.3,reach,1.)+edge(p.x,float(k),n);wet=max(wet,smoothstep(top+.05,top-.10,y)*smoothstep(.12,.36,t)*(1.-smoothstep(.62,1.,t)*.75));}
   c=over(c,body(mix(vec3(.62,.47,.32),vec3(.05,.10,.14),uDark),wet*mix(.20,.5,uDark)));
   for(int k=0;k<2;k++){
    float ph=uTime/10.5+float(k)*.5+.17,t=fract(ph),n=floor(ph)+float(k)*31.,reach=mix(-1.75,-1.05,h11(n+3.)),s=swash(t),line=mix(-3.35,reach,s)+edge(p.x,float(k),n)*mix(.35,1.,s),d=line-y;
    if(d<-.1)continue;float fresh=1.-smoothstep(.30,.85,t),film=smoothstep(0.,.05,d),depth=1.-exp(-d*.85);
    vec3 sea=mix(mix(vec3(.40,.84,.80),vec3(.04,.50,.64),depth),mix(vec3(.10,.42,.46),vec3(.02,.16,.28),depth),uDark);
    float sl=vnoise(rot(.4)*wq*vec2(1.6,4.)+vec2(uTime*.2,-uTime*.35))-.5;sea*=1.+sl*.22;
    c=over(c,body(vec3(.03,.16,.22),smoothstep(-.07,.03,d)*smoothstep(.16,.02,d)*.30));
    c=over(c,body(sea,film*mix(.34,.80,depth)));
    float w=web(wq*.16+.02*sl,uTime*.42+float(k)*4.),net=min(w,1.)*film*smoothstep(.05,.6,d);c=over(c,mix(body(vec3(.93,1.,.97),net*.72),vec4(vec3(.45,.95,.90)*net*.55,net*.1),uDark));
    vec2 q=wq*vec2(3.1,3.5)+vec2(0.,-line*1.6)+.62*vec2(vnoise(p*2.3),vnoise(p*2.3+5.))+.34*vec2(vnoise(p*6.1+2.),vnoise(p*6.1+8.));float l1=lace(q,uTime*.5),l2=lace(q*2.3+4.,uTime*.7),patchy=vnoise(p*vec2(1.1,1.8)+n)*.8+.3;
    float reachIn=mix(.32,1.35,smoothstep(.1,.6,t)),band=smoothstep(reachIn,.0,d)*film,hole=mix(.70,.30,band*band*(.35+.65*fresh))+.16*(vnoise(p*2.6+n)-.5);
    float foam=max(smoothstep(hole,hole+.16,l1),.85*smoothstep(hole-.04,hole+.12,l2)*smoothstep(hole-.30,hole-.02,l1))*band*patchy*(.35+.65*fresh);
    foam=max(foam,smoothstep(.15*fresh+.035,.0,abs(d-.03-.02*sin(p.x*9.+l2*4.)))*mix(.55,1.,fresh)*smoothstep(1.,.85,t));foam=clamp(foam*1.35,0.,1.);
    c=over(c,body(vec3(.02,.20,.27),clamp(max(smoothstep(hole,hole+.16,lace(q+vec2(-.10,.16),uTime*.5))*band*patchy,0.)-foam,0.,1.)*.26));
    c=over(c,body(mix(vec3(.99,1.,1.),vec3(.66,.82,.88),uDark)*(.92+.08*l2),foam*.96));}
   return c;}`)
 },4.6)
} satisfies EffectAsset
