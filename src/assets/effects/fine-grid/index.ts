import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Lightness of the bare stock, 0..1 in display values: the paler it is, the less room there is above it for light. */
const tone=(hex='#f4e5d0')=>{const n=parseInt(hex.slice(1),16);return((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)/255}

/** An engineer's grid scored into the card: 1.8 mm cells, a cross at every ninth millimetre. The grooves stay unseen
 * until one slow raking light finds them; the rulers at the rim show where it stands. */
export default {
 kind:'effect',id:'fine-grid',title:'Fine grid',
 create:ctx=>createFx(ctx,'fine-grid',fx=>{
  fx.field(/* glsl */`uniform float uTone,uBack;
  /* The card is 90 x 54 mm: ten by six squares of 9 mm, five cells each, so the grid closes exactly on every edge. */
  const vec2 SQUARE=vec2(1.,1.0416667);const float HAIR=.0125;
  /* Box-filtered stroke of half width h at signed distance d; thinner than a pixel it turns paler, never broken. */
  float stroke(float d,float h,float px){float w=max(h,px*.5);return smoothstep(w+px*.5,w-px*.5,abs(d))*h/w;}
  vec2 lamp(float t){return uBack>.5?vec2(-.3+3.5*sin(t*.23-.9),-1.40+.62*sin(t*.31+.5)):vec2(.20+3.3*sin(t*.23-1.33),-1.60+1.0*sin(t*.31-1.9));}
  float pool(vec2 p,vec2 c){vec2 q=(p-c)/vec2(2.35,1.75);return 1./pow(1.+dot(q,q)*.7,2.2);}
  vec4 fx(vec2 p){
   vec2 c=lamp(uTime)+uLook*.35,g=p/SQUARE*5.,cell=SQUARE/5.,px=vec2(fwidth(p.x),fwidth(p.y));
   vec2 d=(fract(g+.5)-.5)*cell,id=floor(g+.5),major=1.-step(.5,abs(mod(id+.5,5.)-.5));
   vec2 rim=vec2(5.,3.125)-abs(p),to=(c-p)/(length(c-p)+.35);
   float lit=pool(p,c),fine=smoothstep(.34,.16,max(px.x/cell.x,px.y/cell.y));
   /* Cells of a thumbnail are too close to be drawn one by one: there only the squares remain. */
   vec2 weight=mix(vec2(.46*fine),vec2(1.),major),h=HAIR*mix(vec2(.40),vec2(.56),major);
   /* Ruler ticks where a line meets the rim, brighter beside the lamp. */
   vec2 near=exp(-(p-c)*(p-c)/vec2(1.5,.9)),size=mix(vec2(.27),vec2(.40),major);
   vec2 tick=smoothstep(size+.03,size-.03,rim.yx)*(.22+.66*near);
   vec2 seen=weight*lit+tick*mix(vec2(.75*fine),vec2(1.),major);
   vec2 line=vec2(stroke(d.x,h.x,px.x),stroke(d.y,h.y,px.y))*seen;
   /* A scored line has two walls: the one that faces the lamp is bright, the other lies in shade. */
   vec2 o=max(vec2(HAIR),px*.9),wall=vec2(stroke(d.x+o.x,h.x,px.x)-stroke(d.x-o.x,h.x,px.x),stroke(d.y+o.y,h.y,px.y)-stroke(d.y-o.y,h.y,px.y))*to*seen;
   /* No cross may pass for a full stop between two words, or sit on somebody's face in the picture. */
   float copy=mix(smoothstep(-1.75,-1.05,p.y)*(1.-smoothstep(1.2,2.1,p.x)),smoothstep(-.75,-.15,p.y),uBack),print=mix(smoothstep(1.1,2.3,p.x),smoothstep(-.35,-.95,p.y)*smoothstep(4.9,4.2,abs(p.x)),uBack);
   float ink=max(line.x,line.y),relief=(abs(wall.x)>abs(wall.y)?wall.x:wall.y);
   /* Crosses grow and take colour as the light reaches them; one state per cross. */
   vec2 at=floor(p/SQUARE+.5)*SQUARE,k=(p-at)*vec2(1.0416667,1.);float on=pool(at,c),hot=smoothstep(.30,.78,on)*(1.-.75*copy),arm=max(mix(.050,.092,smoothstep(.05,.7,on)),px.x*mix(1.6,3.6,smoothstep(.05,.7,on))),bold=max(.0085,min(px.x*.5,.013));
   vec2 ka=abs(k);float bar=max(stroke(k.x,bold,px.x)*smoothstep(arm+px.y*.5,arm-px.y*.5,ka.y),stroke(k.y,bold,px.y)*smoothstep(arm+px.x*.5,arm-px.x*.5,ka.x))*smoothstep(.02,.22,on+.10*max(near.x,near.y)*step(min(rim.x,rim.y),.9));
   vec3 steel=mix(vec3(.24,.31,.42)*mix(.40,1.,smoothstep(.45,.88,uTone)),vec3(.74,.84,1.),uDark),accent=mix(vec3(.93,.27,.05),vec3(1.,.50,.22),uDark);
   float room=clamp(.20/(1.06-uTone),0.,.9);
   vec4 r=body(mix(vec3(.50,.60,.80),vec3(.62,.76,1.),uDark),lit*mix(.18,.14,uDark)*(1.-.35*print));r.a*=mix(1.,.4,uDark);
   r=over(r,body(steel,clamp(ink*mix(.66,.52,uDark)*(1.-.35*print),0.,1.)));
   r=over(r,body(vec3(.10,.13,.20),max(-relief,0.)*mix(.20,.50,uDark)));
   r=over(r,body(vec3(1.),max(relief,0.)*mix(room*1.4,.38,uDark)*(1.-.4*print)));
   r=over(r,body(mix(steel,accent,hot),bar*mix(.72,1.,hot)*(1.-.45*copy)*(1.-.5*print)));
   float grain=(h21(gl_FragCoord.xy)+h21(gl_FragCoord.xy+17.3)-1.)/255.;
   r.rgb=max(r.rgb+grain*smoothstep(0.,.02,r.a),0.);return r;}`,{uTone:{value:tone(ctx.backdrop)},uBack:{value:ctx.mode==='back'?1:0}})
 },4.6)
} satisfies EffectAsset
