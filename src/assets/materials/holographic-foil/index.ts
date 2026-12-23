import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, noise } from '../../kit/noise.ts'

/** Hot-stamped rainbow foil. Baked: press grain and gentle bends.
 * Shader: every cracked-ice facet is a diffraction grating with its own groove angle, so colour travels with tilt. */
export default {
 kind:'material',id:'holographic-foil',title:'Holographic foil',
 create:ctx=>surface(ctx,{
  id:'holographic-foil',ink:'#171226',accent:'#4a1f7a',background:'#b4b9c2',relief:.6,
  material:{metalness:0,clearcoat:.8,clearcoatRoughness:.08,specularIntensity:1},edge:{color:0xc9ccd4,roughness:.3,metalness:1},
  paint(x,y,o){
   const press=noise(x*3,y*52,17),grain=noise(x*33,y*33,8),cloud=fbm(x*.5,y*.6,3,20)
   const v=.80+.03*cloud+.010*press+.008*grain
   o.r=v*.975;o.g=v*.985;o.b=v*1.02;o.h=.0010*press+.012*cloud;o.rough=.26+.05*press
  },
  glsl:{head:/* glsl */`
   // Spectral ramp with film-like roll-off instead of a raw HSV wheel.
   vec3 spectrum(float h){vec3 c=.5+.5*cos(6.28318*(h+vec3(.02,.36,.68)));return c*c*(3.-2.*c);}
   vec2 hH(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
   // Cracked-ice facet: xy = random pair, z = distance to the facet border (card units), w = facet centre x.
   vec4 facet(vec2 p){vec2 i=floor(p),f=p-i,mg=vec2(0.),mr=vec2(0.);float md=9.;
    for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+.12+.76*hH(i+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
    float e=9.;for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 g=vec2(x,y)+mg,r=g+.12+.76*hH(i+g)-f,q=r-mr;if(dot(q,q)>.0001)e=min(e,dot(.5*(mr+r),normalize(q)));}
    return vec4(hH(i+mg+71.),e,p.x+mr.x);}`,
  body:/* glsl */`
   const float S=1.45;vec4 fc=facet(vCard*S);vec2 id=fc.xy;
   // Facets are solid beside the window and thin out, one by one, toward the calm copy side.
   float on=step(id.y*3.6-2.3,fc.w/S-.55),px=fwidth(vCard.x)*S;
   vec2 look=uLook+vec2(.10*sin(uTime*.31),.08*sin(uTime*.23+1.));
   vec3 n=normalize(normal*vec3(2.2,2.2,1.));
   float ang=mix(.62,floor(id.x*12.)*.5236,on);vec2 groove=vec2(cos(ang),sin(ang));
   // Path difference of a grating: position under the light + tilt + local bend of the foil.
   float path=dot(vCard*mix(.115,.17,on)+look*.55+n.xy*.8,groove)+on*id.x*2.3+.05*sin(vCard.x*.9+vCard.y*1.3);
   vec3 c1=spectrum(path*1.25),c2=spectrum(path*2.5+.33),rainbow=mix(c1,c2,.25);
   float l=dot(rainbow,vec3(.3,.59,.11));rainbow=rainbow/max(.40,l)*.60;
   float order=.5+.5*cos(6.28318*(path*.9+.15)),glint=pow(.5+.5*cos(6.28318*(dot(look,groove)*.8+dot(vCard,groove)*.05+id.y*3.1)),7.);
   // Fine ruling streaks fan across the sheet, as on real embossed security foil.
   float ray=.5+.5*sin(dot(vCard,vec2(.80,-.60))*7.+2.2*sin(vCard.y*.7+vCard.x*.3)+look.x*5.),streak=ray*ray*ray*(1.-on);
   // Silver shows between orders: the foil is metal first, rainbow second.
   diffuseColor.rgb=mix(diffuseColor.rgb*.86,rainbow*mix(.98,.80,on)+mix(.03,-.02,on),mix(mix(.26,.74,order),mix(.50,.92,order),on));
   diffuseColor.rgb*=(1.-.30*on*(1.-glint))*(1.-.10*(1.-streak)*(1.-on));
   totalEmissiveRadiance+=mix(vec3(1.),c1,.45)*mix(pow(order,6.)*.10,glint*.46,on)+streak*.045;
   float seam=smoothstep(.018+px,.006,fc.z)*on;totalEmissiveRadiance+=vec3(.9,.95,1.)*seam*.16;`}
 })
} satisfies MaterialAsset
