import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, noise } from '../../kit/noise.ts'

/** Venetian opaline: milk folded into clear glass. Scattered light is blue, light that survives the depth turns to fire. */
export default {
 kind:'material',id:'opal-glass',title:'Opal glass',
 create:ctx=>surface(ctx,{
  id:'opal-glass',ink:'#1e2440',accent:'#8a3f4c',background:'#c7d0e2',relief:1,
  material:{clearcoat:1,clearcoatRoughness:.06,ior:1.5},
  edge:{color:0xf2c9a4,roughness:.1,clearcoat:1},
  paint(x,y,o){const q=fbm(x*.6,y*.6,3,4),g=noise(x*40,y*40,8)*.004;o.r=.80+.03*q+g;o.g=.85+.02*q+g;o.b=.95+g;o.rough=.16;o.h=.014*fbm(x*.5,y*.5,2,9)},
  glsl:{head:`
   float oh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float on(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(oh(i),oh(i+vec2(1,0)),f.x),mix(oh(i+vec2(0,1)),oh(i+vec2(1,1)),f.x),f.y);}
   float of(vec2 p){float a=.5,v=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*on(p);p=m*p+3.1;a*=.5;}return v;}
   vec3 hue(float h){return .5+.5*cos(6.2832*(h+vec3(0.,.33,.67)));}
   // Pinfire: tilted silica domains, each flashing one colour at its own angle.
   vec3 fire(vec2 p,vec2 L,float s){vec2 g=floor(p),f=p-g;float b=9.,b2=9.;vec2 id=g;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(i,j),c=vec2(oh(g+o+s),oh(g+o+s+17.));vec2 r=o+c-f;float d=dot(r,r);if(d<b){b2=b;b=d;id=g+o;}else if(d<b2)b2=d;}
    float a=oh(id+s+3.)*6.2832,t=oh(id+s+9.);float on_=pow(.5+.5*cos(a+dot(L,vec2(cos(a),sin(a)))*5.+t*9.),3.);return hue(t*.9+dot(L,vec2(.5,.35))+.12*dot(f,vec2(1.)))*on_*smoothstep(.0,.45,sqrt(b2)-sqrt(b));}
  `,body:`
   vec2 p=vCard+normal.xy*1.1,L=uLook;vec2 e=vec2(4.98,3.105)-abs(vCard);float d=min(e.x,e.y);
   vec2 w=vec2(of(p*.38+1.),of(p*.38+7.));vec2 z=p*vec2(.30,.55)+w*2.6+vec2(uTime*.006,0.);
   float milk=of(z-L*.10),fold=1.-abs(2.*of(z*1.25+4.-L*.2)-1.);fold=pow(fold,5.);
   float dens=smoothstep(.28,.72,milk);
   vec3 blue=vec3(.26,.50,.90),white=vec3(.80,.87,.98),amber=vec3(.98,.50,.22),rose=vec3(.86,.62,.80);
   float calm=smoothstep(2.4,-.2,vCard.x)*smoothstep(-2.3,-1.1,vCard.y);
   vec3 c=mix(mix(blue,white,.42*calm),white,dens*.88);
   c=mix(c,white*1.02,fold*.25);
   // Thin places and the lower edge transmit the warm end of the spectrum.
   float low=smoothstep(-1.0,-3.4,vCard.y+.35*(milk-.5)*2.);
   c=mix(c,amber,clamp(low*(1.-.45*dens)*.80,0.,1.));c=mix(c,rose,.18*(1.-dens)*(1.-low));
   c=mix(c,amber*1.05,exp(-d*7.)*.55);
   vec3 fl=fire(p*2.4+.5*w-L*.25,L+vec2(.05*sin(uTime*.31),.0),2.)+.6*fire(p*4.6+5.-L*.1,L,5.);
   c=mix(c,c*.60+fl*.62,clamp(max(fl.r,max(fl.g,fl.b)),0.,1.)*mix(.85,.10,calm)*smoothstep(.35,.65,of(p*.7+3.)));
   float line=smoothstep(.05,.07,d)*(1.-smoothstep(.08,.12,d));
   totalEmissiveRadiance+=c*.30+vec3(.4)*line;
   diffuseColor.rgb=c*.52;`}
 })
} satisfies MaterialAsset
