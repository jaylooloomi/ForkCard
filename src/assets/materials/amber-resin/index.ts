import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, noise } from '../../kit/noise.ts'

/** Baltic amber: honey lit from within, flow bands, sun-spangle fractures, air pearls and one forty-million-year-old gnat. */
export default {
 kind:'material',id:'amber-resin',title:'Amber resin',
 create:ctx=>surface(ctx,{
  id:'amber-resin',ink:'#260d02',accent:'#6d2400',background:'#e4923f',relief:1,
  material:{clearcoat:1,clearcoatRoughness:.05,ior:1.54},
  edge:{color:0xb3560f,roughness:.1,clearcoat:1},
  paint(x,y,o){const q=fbm(x*.6,y*.6,3,4),g=noise(x*40,y*40,8)*.006;o.r=.90+g;o.g=.60+.03*q+g;o.b=.20+.02*q;o.rough=.14;o.h=.016*fbm(x*.45,y*.45,2,9)},
  glsl:{head:`
   float ah(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float an(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(ah(i),ah(i+vec2(1,0)),f.x),mix(ah(i+vec2(0,1)),ah(i+vec2(1,1)),f.x),f.y);}
   float af(vec2 p){float a=.5,v=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*an(p);p=m*p+3.1;a*=.5;}return v;}
   float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,r=b-a;return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.));}
   float ell(vec2 p,vec2 c,vec2 r,float a){p-=c;float k=cos(a),s=sin(a);p=vec2(k*p.x+s*p.y,-s*p.x+k*p.y);return (length(p/r)-1.)*min(r.x,r.y);}
   // Disc-shaped stress fracture: foil-bright radial crescent on one side.
   float spangle(vec2 p,vec2 c,vec2 r,float a,vec2 L){p-=c;float k=cos(a),s=sin(a);p=vec2(k*p.x+s*p.y,-s*p.x+k*p.y)/r;float l=length(p);if(l>1.)return 0.;float t=atan(p.y,p.x);float ray=.55+.45*an(vec2(t*7.,l*2.5+c.x));return (smoothstep(1.,.93,l)*(.10+.75*smoothstep(-.4,.9,dot(p,normalize(vec2(-.6,.8)+L)))*ray*l)+.35*smoothstep(.90,.96,l)*smoothstep(1.,.97,l));}
   vec2 pearl(vec2 p,vec2 c,float r){vec2 q=(p-c)/r;float l=length(q);return vec2(smoothstep(1.,.9,l)*smoothstep(.55,.95,l),smoothstep(.30,.12,length(q-vec2(-.35,.4)))+.4*smoothstep(1.,.8,l)*smoothstep(.2,.9,dot(q,vec2(.6,-.7))));}
  `,body:`
   vec2 p=vCard+normal.xy*.8,L=uLook;vec2 e=vec2(4.98,3.105)-abs(vCard);float d=min(e.x,e.y);
   vec2 w=vec2(af(p*.33+1.),af(p*.33+6.));
   float deep=af(p*vec2(.32,.5)+w*2.2-L*.18),veil=af(p*vec2(.5,1.7)+w*3.2+8.-L*.08);
   float calm=smoothstep(2.4,.4,vCard.x)*smoothstep(-2.0,-1.2,vCard.y);
   float glow=exp(-dot((p-vec2(-1.6,.9)+L*.5)*vec2(.23,.36),(p-vec2(-1.6,.9)+L*.5)*vec2(.23,.36)));
   float t=clamp(.12+.76*glow+.42*(deep-.5)+.02,0.,1.);
   vec3 cognac=vec3(.17,.028,.003),flame=vec3(.72,.235,.018),honey=vec3(.92,.47,.06),light=vec3(1.,.67,.17);
   vec3 c=t<.33?mix(cognac,flame,t*3.):t<.66?mix(flame,honey,t*3.-1.):mix(honey,light,t*3.-2.);
   float band=smoothstep(.50,.54,veil)-smoothstep(.54,.66,veil);c=mix(c,c*vec3(.80,.58,.40),band*mix(.65,.28,calm));
   vec2 q=p-L*.30;
   float sp=spangle(q,vec2(.9,-2.05),vec2(.62,.40),.4,L)+spangle(q,vec2(2.1,-2.5),vec2(.34,.20),-.5,L)+spangle(q,vec2(-1.1,-2.55),vec2(.30,.17),.9,L)+spangle(q,vec2(1.45,2.25),vec2(.50,.30),-.35,L)+.8*spangle(q,vec2(4.2,.1),vec2(.5,.7),.2,L);
   c=mix(c,vec3(1.,.86,.46),clamp(sp,0.,1.)*.85);
   vec2 b=pearl(q,vec2(-.35,-1.95),.085)+pearl(q,vec2(-.10,-2.18),.05)+pearl(q,vec2(-.52,-2.25),.036)+pearl(q,vec2(.12,-1.72),.03)+pearl(q,vec2(1.55,-1.55),.06)+pearl(q,vec2(1.20,1.55),.045)+pearl(q,vec2(-4.55,1.4),.05)+pearl(q,vec2(1.62,1.3),.03);
   c*=1.-.6*clamp(b.x,0.,1.);c+=vec3(1.,.85,.5)*b.y*.5;
   // The gnat, inked in depth with a soft halo of cloudy resin around it.
   vec2 g=(p-L*.22-vec2(-2.95,-2.12));float ga=.42;g=mat2(cos(ga),-sin(ga),sin(ga),cos(ga))*g*1.18;
   float ab=min(ell(g,vec2(-.33,-.05),vec2(.30,.066),.16),ell(g,vec2(.02,.03),vec2(.135,.105),.0));ab=min(ab,ell(g,vec2(.20,.0),vec2(.068,.066),0.));
   float lg=min(seg(g,vec2(.0,-.04),vec2(.12,-.30)),seg(g,vec2(.12,-.30),vec2(.30,-.52)));
   lg=min(lg,min(seg(g,vec2(-.05,-.04),vec2(-.16,-.30)),seg(g,vec2(-.16,-.30),vec2(-.10,-.60))));
   lg=min(lg,min(seg(g,vec2(-.10,-.03),vec2(-.38,-.27)),seg(g,vec2(-.38,-.27),vec2(-.62,-.50))));
   lg=min(lg,min(seg(g,vec2(.22,.05),vec2(.34,.20)),seg(g,vec2(.34,.20),vec2(.52,.24))));lg=min(lg,min(seg(g,vec2(.24,.03),vec2(.40,.10)),seg(g,vec2(.40,.10),vec2(.56,.08))));lg=min(lg,seg(g,vec2(.24,-.03),vec2(.38,-.20)));
   float wing=min(ell(g,vec2(-.26,.24),vec2(.36,.105),-.52),ell(g,vec2(-.36,.13),vec2(.37,.085),-.16));
   float halo=exp(-dot(g,g)*2.2);c=mix(c,vec3(.98,.62,.17),halo*.62);
   float wi=smoothstep(.012,-.012,wing),wv=smoothstep(.016,.0,abs(wing))+.35*smoothstep(.80,.95,sin(dot(g,vec2(26.,40.))))*wi;
   c=mix(c,c*vec3(.72,.50,.34),wi*.6);c=mix(c,vec3(.20,.06,.01),clamp(wv,0.,1.)*.6*step(wing,.02));
   float body=smoothstep(.012,-.012,ab);c=mix(c,mix(vec3(.10,.028,.006),vec3(.42,.17,.04),smoothstep(-.02,-.09,ab)*.5+.35*step(.55,sin(g.x*52.))*step(g.x,-.08)),body*.94);
   c=mix(c,vec3(.13,.035,.006),smoothstep(.020,.006,lg)*.88);
   c=mix(c,vec3(.32,.05,.0),exp(-d*4.2)*.75);
   float line=smoothstep(.05,.07,d)*(1.-smoothstep(.08,.12,d));
   totalEmissiveRadiance+=c*.40+vec3(.9,.5,.16)*line*.45;
   diffuseColor.rgb=c*.58;`}
 })
} satisfies MaterialAsset
