import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Lightness of the bare stock, 0..1 in display values: the paler it is, the less room there is above it for light. */
const tone=(hex='#f4e5d0')=>{const n=parseInt(hex.slice(1),16);return((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)/255}

/** A line of light no thicker than a hair runs round the rim. It is a real lamp: every side of the card is lit by the
 * exact length of tail that stands on it, so the pool turns the corners with it and shows the grain of the stock. */
export default {
 kind:'effect',id:'edge-light',title:'Edge light',
 create:ctx=>createFx(ctx,'edge-light',fx=>{
  fx.field(/* glsl */`uniform sampler2D tStock;uniform float uTooth,uBack,uTone;
  const vec2 HALF=vec2(5.0333,2.95);const float R=.16,LAP=31.6585,ARC=.25133; /* path, its corner radius, its length, a quarter turn */
  /* Brightness u behind the head: a soft nose, then a long tail that has died away after one lap. */
  float tail(float u){float k=max(0.,1.-u/LAP);return (.72*exp(-u*.34)+.28*exp(-u*.95))*k*k;}
  /* Length of the way round to the point of the path nearest to p, counter-clockwise from the lower left. */
  float way(vec2 p){vec2 s=HALF-R,q=abs(p)-s;float a=2.*s.x,b=2.*s.y;
   if(q.x>0.&&q.y>0.){float t=atan(q.y,q.x)/1.570796;if(p.y<0.)return p.x>0.?a+ARC*(1.-t):2.*a+2.*b+3.*ARC+ARC*t;return p.x>0.?a+b+ARC+ARC*t:2.*a+b+2.*ARC+ARC*(1.-t);}
   if(q.y>q.x)return p.y<0.?p.x+s.x:a+b+2.*ARC+s.x-p.x;
   return p.x>0.?a+ARC+p.y+s.y:2.*a+b+3.*ARC+s.y-p.y;}
  float rim(vec2 p){vec2 q=abs(p)-HALF+R;return length(max(q,0.))+min(max(q.x,q.y),0.)-R;}
  /* Light one side of the rim throws on the card: x runs along the side from its start, y away from it. */
  float side(vec2 q,float len,float begin,float head,float lean){
   float ub=mod(head-begin,LAP),b=min(ub,len),D=q.y*q.y+.24,x=clamp(q.x,0.,b);
   float part=(b-q.x)/sqrt(D+(b-q.x)*(b-q.x))+q.x/sqrt(D+q.x*q.x);
   return max(0.,part)*.5*tail(ub-x)*(.24/D)*clamp(1.-lean,.6,1.5);}
  float pool(vec2 p,float head,vec2 slope){vec2 s=HALF-R;float a=2.*s.x,b=2.*s.y;slope*=1.3;
   return side(vec2(p.x+s.x,p.y+HALF.y),a,0.,head,slope.y)+side(vec2(p.y+s.y,HALF.x-p.x),b,a+ARC,head,-slope.x)
    +side(vec2(s.x-p.x,HALF.y-p.y),a,a+b+2.*ARC,head,-slope.y)+side(vec2(s.y-p.y,p.x+HALF.x),b,2.*a+b+3.*ARC,head,slope.x);}
  vec4 fx(vec2 p){
   vec2 w=vec2(p.x*1.0416667*mix(1.,-1.,uBack),p.y);vec2 slope=(texture2D(tStock,vec2(p.x/9.96,p.y/6.21)+.5).xy*2.-1.)*uTooth;slope.x*=mix(1.,-1.,uBack);
   float turn=uTime/15.-.1333,head=LAP*(turn-.010*sin(turn*12.566+.6));
   float s=way(w),d=abs(rim(w)),px=fwidth(p.y),u=mod(head-s,LAP),v=mod(head-s+LAP*.5,LAP);
   float one=tail(u),two=tail(v)*.34;
   /* The short nose ahead of the head thins out but stays as hot as the head itself. */
   float ahead=max(exp(-(LAP-u)*(LAP-u)/.014)*step(LAP*.5,u),.34*exp(-(LAP-v)*(LAP-v)/.014)*step(LAP*.5,v)),I=clamp(max(one+two,ahead),0.,1.),heat=max(smoothstep(.42,.95,one+two),smoothstep(0.,.06,exp(-(LAP-u)*(LAP-u)/.014)*step(LAP*.5,u)));
   /* The stroke tapers with its brightness and is filtered by the pixel, so a thumbnail keeps an even hairline. */
   float hw=mix(.004,.0165,sqrt(I)),ww=max(hw,px*.5),core=smoothstep(ww+px*.6,ww-px*.6,d)*min(1.,hw/ww+.25),bloom=exp(-d*d/.0045)*.5+exp(-d/.085)*.35;
   float lit=pool(w,head,slope)+.34*pool(w,head-LAP*.5,slope);
   vec3 amber=vec3(1.,.60,.24),cream=vec3(1.,.93,.82);
   vec4 dk=vec4(amber*(lit*.50+bloom*I*.55)+cream*core*sqrt(I)*.95,core*I*.7+lit*.05);
   vec4 lt=body(mix(vec3(1.,.70,.38),vec3(1.,.79,.50),clamp(lit*1.4,0.,1.)),clamp(lit*.86,0.,.7));
   lt=over(lt,body(vec3(1.,.55,.16),clamp(bloom*I*.75,0.,.8)));lt=over(lt,body(mix(vec3(.93,.45,.08),vec3(1.,.62,.20),heat),core*clamp(sqrt(I)*1.15,0.,1.)));
   /* White on white cannot be seen: on pale stock the hot heart stays inside an amber sheath. */
   float thin=hw*.52,tw=max(thin,px*.4);lt=over(lt,body(vec3(1.,.97,.90),smoothstep(tw+px*.5,tw-px*.5,d)*heat*sqrt(I)*.95));
   /* Wood, metal and grey board stand between paper and night: there a tint alone goes milky, so half of it is light. */
   vec4 o=mix(lt,dk,max(uDark,.62*smoothstep(.86,.62,uTone)));
   float grain=(h21(gl_FragCoord.xy)+h21(gl_FragCoord.xy+17.3)-1.)/255.;
   o.rgb=max(o.rgb+grain*smoothstep(0.,.02,dot(o.rgb,vec3(1.))),0.);return o;}`,{tStock:{value:ctx.stock??null},uTooth:{value:ctx.stock?1:0},uBack:{value:ctx.mode==='back'?1:0},uTone:{value:tone(ctx.backdrop)}})
 },5)
} satisfies EffectAsset
