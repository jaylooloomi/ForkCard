import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, mix, noise, rgb, mixRGB } from '../../kit/noise.ts'

const warp=rgb('#e2d2ba'),weft=rgb('#cdb4a6')
/** Champagne charmeuse in loose liquid folds. The drape is a live height field in the
 * shader, so folds drift like breath and the satin highlight slides along them. */
export default {
 kind:'material',id:'silk',title:'Silk',
 create:ctx=>surface(ctx,{
  id:'silk',ink:'#3a1a1c',accent:'#7a2f35',background:'#e5cab0',relief:.35,
  material:{metalness:0,ior:1.54,sheen:.5,sheenRoughness:.35,sheenColor:0xf6e6d8},
  edge:{color:0xc9a48c,roughness:.6},
  paint(x,y,o){
   // Eight-harness satin: long warp floats with staggered binding points, plus slub.
   const slub=noise(x*.9,y*46,5),float=Math.sin((y*38+.6*noise(x*2,y*2,2))*6.283),row=Math.floor(y*38)
   const bind=Math.max(0,Math.sin((x*9+row*.375)*6.283)-.8)*5,cloud=fbm(x*.5,y*.5,3,9)
   const c=mixRGB(warp,weft,clamp(.30+.22*cloud+.10*slub)),v=1+.018*float+.03*slub-.05*bind
   o.r=c[0]*v;o.g=c[1]*v;o.b=c[2]*v;o.h=.0016*float+.0014*slub-.002*bind;o.rough=mix(.36,.42,.5+.5*slub)
  },
  glsl:{head:/* glsl */`
   float sH(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
   float sN(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(sH(i),sH(i+vec2(1,0)),f.x),mix(sH(i+vec2(0,1)),sH(i+vec2(1,1)),f.x),f.y);}
   // Liquid folds: one broad drape family bent by slow swirls, one finer that rides on it.
   float drape(vec2 p){
    float t=uTime*.10;vec2 w=vec2(sN(p*.34+vec2(t*.6,1.7)),sN(p*.31+vec2(5.2,-t*.5)))-.5;
    vec2 q=p+w*3.6;float s=dot(q,vec2(.80,.60))*2.35+t*.6;
    float f=.5+.5*sin(s),g=.5+.5*sin(dot(q,vec2(.62,.78))*5.1+1.4+2.*w.x),m=sN(p*.5+9.);
    return pow(f,1.5)*(.42+.30*m)+pow(g,2.)*.13*smoothstep(.35,.8,m);}`,
  body:/* glsl */`
   const float e=.03;float h0=drape(vCard);
   vec2 g=vec2(drape(vCard+vec2(e,0.))-h0,drape(vCard+vec2(0.,e))-h0)/e;
   float calm=mix(.60,1.05,smoothstep(-1.,2.2,vCard.x-.5*vCard.y));g*=calm;
   normal=normalize(normal+vec3(-g*.95,0.));
   vec3 l=normalize(vec3(-.42+uLook.x*.55,.62+uLook.y*.45,.8)),hv=normalize(l+vec3(0.,0.,1.));
   float nh=clamp(dot(normal,hv),0.,1.),shade=smoothstep(-.1,.75,dot(normal,l));
   // Two-colour yarn: warp gold faces the light, rose weft shows where the cloth turns away.
   diffuseColor.rgb*=mix(vec3(.70,.60,.58),vec3(1.02,1.0,.97),shade)*mix(.90,1.04,smoothstep(0.,.45,h0));
   totalEmissiveRadiance+=vec3(1.,.90,.76)*(.24*pow(nh,34.)+.10*pow(nh,9.));`}
 })
} satisfies MaterialAsset
