import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const lacquer=['#170a2c','#28104a','#3c1767','#571f7d'].map(rgb)
/** One bake serves both faces; only the lighting knows which side it is on. */
const face=(mode:string)=>`\n#define FACE_BACK ${mode==='back'?'1.':'0.'}\n`
/** Ultraviolet nail lacquer with three sizes of cut-film glitter suspended at real depths.
 * Every flake is a tiny tilted mirror; tilt and time decide which ones fire. */
export default {
 kind:'material',id:'glitter-lacquer',title:'Glitter lacquer',
 create:ctx=>{const s=surface(ctx,{
  id:'glitter-lacquer',ink:'#fff4ee',accent:'#ffb98a',background:'#46246a',relief:.5,
  material:{metalness:0,ior:1.52,clearcoat:1,clearcoatRoughness:.03,specularIntensity:.4},edge:{color:0x2a1048,roughness:.25,clearcoat:1},
  paint(x,y,o){
   const cloud=fbm(x*.4+y*.25,y*.5,3,4),drift=smooth(2,9.5,x+.7*(3.1-y)+1.2*cloud),dust=smooth(.45,.8,noise(x*38,y*38,7))
   const c=ramp(lacquer,clamp(.34+.30*cloud+.38*drift)),m=Math.min(x,10-x,y,6.25-y),d=1-.25*smooth(.30,0,m)
   o.r=c[0]*d+.018*dust;o.g=c[1]*d+.008*dust;o.b=c[2]*d+.022*dust
   o.h=.004*fbm(x*1.3,y*1.3,2,11);o.rough=.42
  },
  glsl:{head:face(ctx.mode)+/* glsl */`
   vec4 gH(vec2 p){vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
   float hexa(vec2 p){p=abs(p);return max(p.x*.866+p.y*.5,p.y);}
   // One suspended layer. size = cell pitch, fill = share of cells carrying a flake.
   vec4 flakes(vec2 p,float size,float fill,float salt,vec3 h){
    vec2 q=p/size,i=floor(q),f=fract(q)-.5;vec4 r=gH(i+salt),k=gH(i+salt+37.);if(fill<.012||r.x>=fill)return vec4(0.);
    float a=k.x*6.2832,s=(.24+.20*k.y),c=cos(a),n=sin(a);vec2 u=f-(r.yz-.5)*(1.-2.*s);u=mat2(c,-n,n,c)*u;u.y/=.55+.45*k.z;
    float aa=fwidth(q.x)*1.2,m=smoothstep(s+aa*.5,s-aa*.5,hexa(u))*min(1.,s*1.4/max(aa,.001));
    vec3 N=normalize(vec3((k.zw-.5)*.95,1.));float hit=pow(max(0.,dot(N,h)),70.),lustre=pow(max(0.,dot(N,h)),7.);
    // Hot-stamped film: rose gold, silver-lilac and an occasional aqua flash.
    vec3 film=r.w<.50?vec3(1.,.56,.40):r.w<.85?vec3(.86,.74,1.):vec3(.30,.90,1.);film=mix(film,.6+.4*cos(6.283*(dot(N,h)*3.+vec3(0.,.33,.67))),.25);
    return vec4(vec3(.085,.035,.15)+film*(.34*lustre*lustre+2.4*hit),m);}`,
  body:/* glsl */`
   vec2 look=uLook+vec2(.16*sin(uTime*.45),.14*cos(uTime*.37));vec3 h=normalize(vec3(-.16+look.x*.75+vCard.x*.045,.18+look.y*.75+vCard.y*.05,1.));
   // Heavy film sinks: it lies in a drift along the bottom, climbs the right side and gathers at the rim.
   // Around the copy (and the QR on the back) only dust-fine mica stays in suspension.
   float rim=min(4.98-abs(vCard.x),3.1-abs(vCard.y)),edge=smoothstep(.46,.04,rim);
   float bed=vCard.y+.16*sin(vCard.x*1.3+.6)+.08*sin(vCard.x*3.1),settle=max(smoothstep(-1.45,-2.75,bed-.10*max(0.,vCard.x))*.95,smoothstep(1.65,2.7,vCard.x)*(1.-FACE_BACK));
   float fill=clamp(settle+edge*mix(.45,.85,FACE_BACK),0.,.92);
   vec4 L;vec3 deep=vec3(0.);
   mat2 ra=mat2(.891,.454,-.454,.891),rb=mat2(.485,.875,-.875,.485);
   L=flakes(rb*(vCard+uLook*.09)+1.3,.043,.42,29.,h);deep+=min(L.rgb,vec3(.30))*L.a*mix(.17,.45,fill);
   L=flakes(ra*(vCard+uLook*.075),.085,fill*.60,11.,h);diffuseColor.rgb*=1.-L.a*.6;deep+=L.rgb*L.a*.34;
   L=flakes(rb*(vCard+uLook*.040)+3.7,.135,fill*.52,53.,h);diffuseColor.rgb*=1.-L.a*.8;deep=mix(deep,L.rgb*.62,L.a);
   L=flakes(vCard+uLook*.012+9.1,.235,fill*fill*.52,97.,h);diffuseColor.rgb*=1.-L.a;deep=mix(deep,L.rgb*.90,L.a);
   totalEmissiveRadiance+=deep;
   vec2 q=vCard-vec2(-2.9+uLook.x*.9,2.45+uLook.y*.5);q.y+=.035*q.x*q.x;vec2 b=smoothstep(vec2(1.75,.24),vec2(1.45,.12),abs(q));
   totalEmissiveRadiance+=vec3(.85,.80,1.)*b.x*b.y*.055;`}
 });s.surface.customProgramCacheKey=()=>'surface:glitter-lacquer:'+ctx.mode;return s}
} satisfies MaterialAsset
