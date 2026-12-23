import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A living line of fire: sheets of flame stretch, split and pinch off along the lower edge. */
export default {
 kind:'effect',id:'flame',title:'Flame',
 create:ctx=>createFx(ctx,'flame',fx=>{
  fx.field(/* glsl */`
  float gn(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
   float a=dot(h22(i)*2.-1.,f),b=dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),c=dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),d=dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1));
   return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
  float gf(vec2 p){float a=.6,v=0.;for(int i=0;i<FX_OCTAVES-1;i++){v+=a*gn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}
  /* One sheet of fire. Returns temperature: 0 outside, 1 at the white-hot root. */
  float sheet(vec2 p,float k,float seed,float tall){
   float y=max(0.,p.y+3.1),t=uTime*1.05;vec2 r=p*k+seed;
   float lift=smoothstep(0.,1.6,y);
   float sway=gn(vec2(r.x*.45,y*.55*k-t*.95))*.62+gn(vec2(r.x*1.1+7.,y*1.05*k-t*1.6))*.32+gn(vec2(r.x*2.7,y*2.1*k-t*2.6))*.10;
   float x=r.x+sway*lift*1.55;
   float tongue=.5+.9*gn(vec2(x*.95,t*.42+seed))+.42*gn(vec2(x*2.3+4.,t*.75));
   float H=tall*(.45+1.05*clamp(tongue,0.,1.35)),h=y/H;
   float lick=gf(vec2(x*2.1,y*.82*k-t*2.1))*1.25;
   return (1.-h)+lick*(.22+.6*h)-.08;}
  vec4 fire(float f,float soft,float dim){
   float a=smoothstep(0.,soft,f);f=clamp(f,0.,1.);
   vec3 c=mix(vec3(.62,.05,.01),vec3(.96,.24,.02),smoothstep(0.,.22,f));c=mix(c,vec3(1.,.56,.06),smoothstep(.16,.46,f));c=mix(c,vec3(1.,.86,.36),smoothstep(.40,.74,f));c=mix(c,vec3(1.,.96,.76),smoothstep(.72,1.,f));
   return vec4(c*dim*a,a*mix(.97,.55+.4*f,uDark));}
  uniform float uTall;vec4 fx(vec2 p){
   float y=p.y+3.1;
   float air=exp(-y*.72)*(.8+.7*gn(vec2(p.x*.4,y*.4-uTime*.5)))*smoothstep(4.6,1.5,y);
   vec4 c=glow(vec3(1.,.34,.07),max(0.,air)*mix(.4,.62,uDark),0.);
   if(y>4.2)return c;
   float back=sheet(p,.72,3.,1.75*uTall),mid=sheet(p,1.05,17.,1.3*uTall),front=sheet(p,1.7,41.,.72*uTall);
   c=over(c,fire(back*.62,.13,.86)*.8);float hot=max(mid*.95,front>0.?.30+front*.72:0.);hot=max(hot,mix(0.,mid*.95+front*.25,smoothstep(0.,.25,front)));c=over(c,fire(hot,.10,1.));
   return c;}`,{uTall:{value:fx.face==='back'?.68:1}})
  fx.sprites(46,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float life=uTime*mix(.22,.5,s.x)+s.y,t=fract(life),c=floor(life),w=s.x*30.+c*4.,top=mix(1.4,4.2,s.w);
   pos=vec3(mix(-4.6,4.6,h11(c*3.1+i*911.))+.3*sin(t*7.+w)*(.3+t)+.35*t,-2.4+top*t,0.);vec2 v=vec2(2.1*cos(t*7.+w)*(.3+t)+.35,top);angle=-atan(v.x,v.y);
   float r=mix(.03,.06,s.z*s.z);size=vec2(r,r*2.4);fade=smoothstep(0.,.08,t)*pow(1.-t,.8);}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),b=smoothstep(.55,.25,d),h=pow(max(0.,1.-d),2.);vec3 c=mix(vec3(.85,.14,.02),vec3(1.,.82,.4),smoothstep(.4,.0,d)*fade);
   return over(vec4(c*h*.6,h*mix(.5,.08,uDark)),vec4(c,1.)*b)*smoothstep(0.,.3,fade);}`)
 },4.2)
} satisfies EffectAsset
