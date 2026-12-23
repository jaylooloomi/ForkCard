import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { noise } from '../../kit/noise.ts'

/** Flame-polished cast acrylic: a thick clear block over white paper, stacked edge images, prism glints and a caustic. */
export default {
 kind:'material',id:'clear-acrylic',title:'Clear acrylic',
 create:ctx=>surface(ctx,{
  id:'clear-acrylic',ink:'#10202c',accent:'#0c5a8a',background:'#dee4e6',relief:1,
  material:{clearcoat:1,clearcoatRoughness:.03,ior:1.49},
  edge:{color:0xbfe3f2,roughness:.03,clearcoat:1},
  paint(x,y,o){const g=noise(x*30,y*30,3)*.004;o.r=.885+g;o.g=.915+g;o.b=.94+g;o.rough=.1;o.h=.002*noise(x*.7,y*.7,5)},
  glsl:{head:`
   float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
   vec3 spec(float t){return clamp(abs(fract(t+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
   float web(vec2 p,float t){vec2 i=p;float c=0.;for(int n=1;n<4;n++){float k=t*(1.-3.2/float(n+2));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)*140.),p.y/(cos(i.y+k)*140.)));}c/=3.;return pow(abs(1.17-pow(c*.012,1.4)),8.);}
  `,body:`
   vec2 p=vCard,L=uLook+vec2(.12,-.10);vec2 B=vec2(4.98,3.105);
   float f=box(p,B,.2);
   // Images of the back edge seen through 5 mm of plastic, shifted by parallax and split by dispersion.
   float s=box(p-L*.30-vec2(.05,-.06),B-.24,.16),s2=box(p-L*.16,B-.44,.12);
   vec3 c=diffuseColor.rgb*mix(.92,.78,smoothstep(3.6,-3.6,p.y-.25*p.x));
   vec3 sp=vec3(box(p-L*.30-vec2(.050,-.060),B-.225,.16),s,box(p-L*.30-vec2(.050,-.060),B-.258,.16));
   vec3 shell=smoothstep(vec3(-.020),vec3(.0),sp);
   float side=clamp(dot(normalize(p/B),normalize(vec2(.7,-.75))),-1.,1.);
   vec3 wall=mix(vec3(.30,.55,.70),vec3(.06,.17,.26),smoothstep(-.2,.95,side));
   // Total internal reflection: every wall is one long facet holding one light and one flag, mitred at the corners.
   bool vert=(B.x-abs(p.x))<(B.y-abs(p.y));float len=vert?p.y/B.y:p.x/B.x,sg=vert?sign(p.x):sign(p.y),cutAt=(vert?-.12*sg:.38*sg)+L.x*.5+L.y*.3;
   float facet=smoothstep(cutAt-.012,cutAt+.012,len+.10*sg*(max(abs(p.x)/B.x,abs(p.y)/B.y)-1.)*20.);
   wall=mix(wall,mix(vec3(.90,.97,1.),wall,.40+.35*abs(len)),facet);wall=mix(wall,wall*vec3(.42,.55,.62),(1.-facet)*smoothstep(-.3,.6,side));
   c=mix(c,wall,shell*.95);
   c-=vec3(.13,.09,.07)*exp(-pow(s*9.+.35,2.))*(.4+.6*smoothstep(-.4,.8,side));
   c-=vec3(.34,.24,.18)*exp(-pow(s2*26.,2.));
   float bevel=smoothstep(-.075,-.055,f),hair=smoothstep(-.095,-.08,f)*(1.-smoothstep(-.065,-.05,f));
   c=mix(c,mix(vec3(1.),vec3(.45,.60,.70),smoothstep(-.5,.7,side)),bevel*.8);
   // Dispersed glints thrown on to the paper from the corners and one long prism bar.
   float u=dot(p-vec2(-2.4,-2.15),normalize(vec2(.94,.34))),v=dot(p-vec2(-2.4,-2.15),normalize(vec2(-.34,.94)))+L.x*.35;
   float bar=smoothstep(.0,.05,v)*(1.-smoothstep(.40,.46,v))*smoothstep(-2.1,-.6,u)*(1.-smoothstep(2.0,3.6,u));
   c=mix(c,c*.55+spec(.02+v*1.75)*.55,bar*.50);
   float ca=clamp(web(p*1.15+vec2(3.,7.),uTime*.10+2.),0.,1.);float low=smoothstep(-.7,-3.,p.y)+.35*smoothstep(1.,4.,p.x);
   c+=vec3(.26,.26,.23)*ca*low;
   float r=fract((p.x*.80+p.y*.52+1.3-L.x*.8)*.21);float sheet=smoothstep(.0,.004,r)*(1.-smoothstep(.20,.204,r))+smoothstep(.235,.239,r)*(1.-smoothstep(.262,.266,r));
   c=mix(c,vec3(1.03),sheet*.30);
   totalEmissiveRadiance+=c*.34+vec3(.55)*hair*smoothstep(.5,-.9,side);
   diffuseColor.rgb=c*.66;`}
 })
} satisfies MaterialAsset
