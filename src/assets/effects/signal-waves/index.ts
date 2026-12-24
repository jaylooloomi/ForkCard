import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A quiet transmitter in the corner: measured wave fronts leave it in packets, a steered beam gives the arcs their weight,
 * and where a distant answer meets them both trains step back instead of tangling. */
export default {
 kind:'effect',id:'signal-waves',title:'Signal waves',
 create:ctx=>createFx(ctx,'signal-waves',fx=>{
  const front=fx.face==='front'
  fx.field(/* glsl */`
  const vec2 A=${front?'vec2(-4.32,-2.46)':'vec2(4.36,-2.50)'},B=${front?'vec2(4.52,2.66)':'vec2(-4.60,-2.66)'};
  const float RA=${front?'5.4':'5.8'},RB=${front?'4.1':'4.6'},PACK=10.,BEAT=1.15;
  /* A hairline that never drops below one pixel: thinner ones pay with opacity instead. */
  float hair(float d,float w,float px){float h=max(w,px*.6);return smoothstep(h+px*.6,h-px*.6,abs(d))*w/h;}
  /* Antenna pattern: one main lobe and two faint side lobes, never fully silent. */
  float lobe(float a){return .10+.90*exp(-a*a*5.)+.20*exp(-pow(abs(a)-.80,2.)*26.);}
  /* The miniature stays in front: over it the waves are drawn at little more than half strength. */
  float stage(vec2 p){return ${front?'1.-.52*smoothstep(1.,2.,p.x)*(1.-.5*smoothstep(3.6,4.6,p.x))':'1.-.36*smoothstep(-.35,-1.1,p.y)*smoothstep(4.6,3.5,abs(p.x))'};}
  /* Fronts are born tight and open up with distance. x line, y accent share, z veil behind the leading front. */
  vec3 train(vec2 v,float aim,float reach,float d0,float k,float ph,float px){
   float r=length(v),u=log(1.+k*r/d0)/k-uTime/BEAT+ph,id=floor(u+.5),d=(u-id)*(d0+k*r),m=mod(-id,PACK),s=mod(-u,PACK);
   float o=max(0.,1.-m/6.),order=o*o*(3.-2.*o),beam=lobe(atan(v.y,v.x)-aim),air=smoothstep(.17,.45,r)*exp(-pow(r/reach,2.)),w=mix(${front?'.0045,.0188':'.0050,.0200'},order*beam)*(1.+.035*r);
   return vec3(hair(d,w,px)*step(.001,o)*air*(.40+.60*beam),m<.5?1.:0.,exp(-s*.55)*smoothstep(0.,.05,s)*air*beam*beam);}
  vec4 fx(vec2 p){
   float px=length(vec2(dFdx(p.x),dFdy(p.y)))*.72,steer=.16*sin(uTime*.21);vec2 a=p-A,b=p-B;
   vec3 s=train(a,${front?'.36':'2.60'}+steer,RA,.125,.062,0.,px),t=train(b,${front?'-2.66':'.42'}-steer*.7,RB,.150,.050,4.2,px);
   vec3 ink=mix(vec3(.17,.23,.33),vec3(.72,.82,.95),uDark),acc=mix(vec3(.02,.27,.86),vec3(.28,.60,1.),uDark);
   /* Interference: near the balance of the two neither train may win, so both step back and pass through each other as ghosts. */
   float ea=exp(-pow(length(a)/RA,2.)),eb=exp(-pow(length(b)/RB,2.)),even=smoothstep(.15,.75,2.*min(ea,eb)/max(ea+eb,.02))*smoothstep(.02,.12,min(ea,eb));
   float la=s.x*(1.-.72*even),lb=t.x*(1.-.72*even);
   float grain=(h21(gl_FragCoord.xy)-.5)*.012,veil=s.z*.30+t.z*.12;vec4 c=vec4(0.);
   if(veil>.002)c=mix(body(acc,max(0.,veil*.55+grain)),vec4(acc*max(0.,veil*.8+grain),veil*.08),uDark);
   c=over(c,mix(mix(body(ink,la*.92),vec4(ink*la,la*.35),uDark),mix(body(acc,la),vec4(acc*la*1.2,la*.5),uDark),s.y));
   c=over(c,mix(body(ink,lb*.78),vec4(ink*lb*.70,lb*.3),uDark));
   /* The transmitter: a bead in a fine ring that takes a breath with every packet. */
   float r=length(a),beat=fract(uTime/BEAT/PACK),puls=exp(-beat*4.)*smoothstep(0.,.06,beat),bead=smoothstep(.052+px*.6,.052-px*.6,r),ring=hair(r-.118,.0085,px);
   c+=mix(body(acc,.30),vec4(acc*.5,.05),uDark)*exp(-r*r*16.)*puls*(1.-bead);
   c=over(c,mix(body(acc,bead),vec4(mix(acc,vec3(1.),.5)*bead,bead),uDark));c=over(c,mix(body(ink,ring*.8),vec4(ink*ring,ring*.4),uDark));
   /* The answering end only listens: an open ring without a bead. */
   float open=hair(length(b)-.085,.0085,px);c=over(c,mix(body(ink,open*.75),vec4(ink*open*.8,open*.3),uDark));
   return c*stage(p);}`)
 },6.2)
} satisfies EffectAsset
