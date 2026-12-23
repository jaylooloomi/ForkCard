import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, noise, smooth } from '../../kit/noise.ts'

/** Sand-blasted low-iron glass: a palm frond stands behind it, crisp where it touches and dissolving with distance. */
export default {
 kind:'material',id:'frosted-glass',title:'Frosted glass',
 create:ctx=>surface(ctx,{
  id:'frosted-glass',ink:'#16292c',accent:'#23675a',background:'#e4ece4',relief:.6,
  material:{ior:1.5,sheen:.3,sheenRoughness:.5,sheenColor:0xeaf6ff},
  edge:{color:0xa9d6cc,roughness:.06,clearcoat:1},
  paint(x,y,o){
   const g=noise(x*42,y*42,3)+.7*noise(x*57,y*57,7),etch=fbm(x*3,y*3,4,11),q=fbm(x*.5,y*.5,3,15)
   const qx=Math.abs(x-5)-4.78,qy=Math.abs(y-3.125)-2.905,d=-((qx>0&&qy>0?Math.sqrt(qx*qx+qy*qy):Math.max(qx,qy,0))+Math.min(Math.max(qx,qy),0)-.2),clear=1-smooth(.15,.17,d)
   const l=1+(.020*g+.016*etch)*(1-clear)
   o.r=(.845+.02*q)*l;o.g=(.90+.012*q)*l;o.b=(.905-.012*q)*l
   o.rough=.55+.08*g-.47*clear;o.h=(1-clear)*(.0016*g+.0015*etch)-.05*smooth(.17,.0,d);o.ao=1
  },
  glsl:{head:`
   float fh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   // A pinnate frond; b is the blur radius, which grows with the gap behind the glass.
   float frond(vec2 p,vec2 o,float a,float len,float blur){
    float c=cos(a),s=sin(a);p-=o;p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);p.y+=.055*p.x*p.x;float v=0.;
    float u0=clamp(p.x/len,0.,1.);float spine=length(vec2(p.x-u0*len,p.y))-.030;v=max(v,1.-smoothstep(-blur*.5,blur*.5,spine));
    for(int i=0;i<13;i++){float k=(float(i)+.5)/13.,sd=mod(float(i),2.)<.5?1.:-1.;float ang=sd*mix(1.05,.42,k),L=len*.40*sin(3.1416*pow(mix(.10,.97,k),.75));
     vec2 q=p-vec2(k*len,0.);float cc=cos(ang),ss=sin(ang);q=vec2(cc*q.x+ss*q.y,-ss*q.x+cc*q.y);q.y+=sd*.10*q.x*q.x;
     float t=clamp(q.x/L,0.,1.);float w=.165*sin(3.1416*pow(t,.62))+.004;float dd=length(vec2(q.x-t*L,q.y))-w;v=max(v,1.-smoothstep(-blur*.5,blur*.5,dd));}
    return v;}
  `,body:`
   vec2 p=vCard;vec2 e=vec2(4.98,3.105)-abs(p);float d=min(e.x,e.y),clear=1.-smoothstep(.15,.17,d);
   float sway=.035*sin(uTime*.45);
   // Frost scatters what is behind; the polished bevel shows it sharp but bent.
   vec2 q=p+(vec2(fh(p*131.),fh(p*117.+3.))-.5)*.045*(1.-clear)-uLook*.22;q=mix(q,q*.90,clear);float k=1.-.85*clear;
   float near=frond(q,vec2(-5.4,-2.75),.20+sway,5.9,.17*k),mid=frond(q,vec2(-3.4,-4.6),.98+sway*.7,5.4,.8*k),far=frond(q,vec2(4.4,4.3),3.62-sway,6.6,1.1*k),top=frond(q,vec2(5.4,-3.9),2.0-sway,4.6,.55*k);
   float calm=smoothstep(1.9,-.2,p.x)*smoothstep(-2.0,-1.0,p.y);
   vec3 c=diffuseColor.rgb;
   c=mix(c,vec3(.36,.60,.52),far*.42);c=mix(c,vec3(.30,.56,.47),mid*mix(.62,.20,calm));c=mix(c,vec3(.20,.47,.37),top*.6);c=mix(c,vec3(.13,.40,.30),near*mix(.92,.50,calm));
   // Warm sun patch from the room on the other side.
   c+=vec3(.16,.10,.02)*exp(-dot(p-vec2(1.4,1.3)+uLook*.4,p-vec2(1.4,1.3)+uLook*.4)/5.);
   c*=mix(1.,.80,clear);
   float line=smoothstep(.150,.165,d)*(1.-smoothstep(.175,.20,d));
   float spark=step(.9965,fh(floor(p*70.)))*(.5+.5*sin(fh(floor(p*70.)+7.)*40.+uTime*.8+uLook.x*6.));
   totalEmissiveRadiance+=c*.20+vec3(.5)*line*.45+vec3(.35)*spark*(1.-clear);
   diffuseColor.rgb=c*.80;`}
 })
} satisfies MaterialAsset
