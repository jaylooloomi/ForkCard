import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, mixRGB, noise, rgb, smooth } from '../../kit/noise.ts'

// Oxide films multiply the light the copper mirrors; clean metal is close to white here.
const clean=rgb('#fff6ec'),brown=rgb('#cbb0a2'),plum=rgb('#c9a3ad'),verdigris=rgb('#5f9f8d')
/** Planished copper: every hammer mark is a shallow concave mirror holding its own small picture of the studio. */
export default {
 kind:'material',id:'hammered-copper',title:'Hammered copper',
 create:ctx=>surface(ctx,{
  id:'hammered-copper',ink:'#fff5e9',accent:'#ffd0a8',background:'#6c3212',relief:1,
  edge:{color:0xa85c3a,metalness:1,roughness:.25},
  paint(x,y,o){
   // The bake holds only chemistry and polish. The dishes are solved per pixel in the shader.
   const cloud=fbm(x*.42,y*.48,3,22),bloom=fbm(x*1.3+3,y*1.3,4,37),satin=noise((x+y*.6)*3,(y-x*.6)*46,51),e=Math.min(x,10-x,y,6.25-y)
   const tarnish=clamp(.40+.95*cloud+.55*bloom+.45*(1-smooth(0,.6,e))),violet=smooth(.0,.55,bloom+.45*cloud)
   const cx=Math.min(x,10-x),cy=Math.min(y,6.25-y),green=(1-smooth(.02,.11,e+.16*bloom+.05*noise(x*6,y*6,45)))*(1-smooth(.35,1.5,Math.sqrt(cx*cx+cy*cy)+.5*bloom))
   let c=mixRGB(clean,brown,tarnish);c=mixRGB(c,plum,.6*violet*tarnish);c=mixRGB(c,verdigris,.8*green)
   const l=1+.012*satin;o.r=c[0]*l;o.g=c[1]*l;o.b=c[2]*l
   o.metal=1-.8*green;o.rough=.14+.24*tarnish+.4*green;o.h=0
  },
  glsl:{head:`
   vec3 hh(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
   // Lower envelope of paraboloid hammer blows: xy slope of the owning dish, z distance to the ridge, w its id.
   // Ridges are never thinner than about two pixels, so they stay unbroken from thumbnail to full screen.
   vec4 dish(vec2 p,float px){
    float K=clamp(.34/px,7.,30.);
    vec2 q=mat2(.86,.51,-.51,.86)*p*1.52;q+=.10*vec2(sin(q.y*1.1+.7),sin(q.x*.9+2.));
    float a=9.,b=9.,id=0.,W=0.;vec2 g=vec2(0.);
    for(int j=-1;j<2;j++){float row=floor(q.y)+float(j),ox=.5*mod(row,2.);for(int i=-1;i<2;i++){
     vec2 c=vec2(floor(q.x-ox)+float(i),row);vec3 r=hh(c+37.);vec2 d=q-c-vec2(ox+.5,.5)-.46*(r.xy-.5);float k=mix(.66,1.42,r.z*r.z),v=dot(d,d)*k+.05*r.x,w=exp(-K*v);
     W+=w;g+=w*d*k;if(v<a){b=a;a=v;id=r.y;}else if(v<b)b=v;}}
    return vec4(mat2(.86,-.51,.51,.86)*(g*2./W),b-a,id);}`,
   body:`
   float px=1.52*max(length(dFdx(vCard)),length(dFdy(vCard)));vec4 D=dish(vCard,px);vec2 n=-D.xy;
   float turn=(D.w-.5)*.9;vec2 l=normalize(vec2(-.62,.78)+uLook*.45);l=vec2(l.x*cos(turn)-l.y*sin(turn),l.x*sin(turn)+l.y*cos(turn));
   float k=dot(n,l),t=dot(n,vec2(-l.y,l.x)),soft=roughnessFactor;
   float calm=smoothstep(2.9,1.75,vCard.x)*smoothstep(-2.0,-1.4,vCard.y)*smoothstep(-4.95,-4.2,vCard.x)*smoothstep(3.1,2.55,vCard.y);
   // The QR caption on the back; the front window covers the same spot.
   calm=max(calm,smoothstep(1.35,.75,abs(vCard.x-3.2))*smoothstep(.52,.24,abs(vCard.y+.18)));
   // A concave mirror shows the room upside down: dark floor on the near wall, climbing through a grey flag
   // into a softbox that hugs the far wall as a crescent and melts at both horns.
   float climb=smoothstep(-.95,.75,k),lens=1.-.62*smoothstep(.25,1.05,abs(t)-.25*max(k,0.));
   float room=.032+.235*climb*climb*(1.-.30*smoothstep(.18,.42,k)*(1.-smoothstep(.42,.70,k)));
   float box=pow(smoothstep(.22-.25*soft,1.02,k),1.9-1.4*soft)*lens;
   float bounce=.07*smoothstep(-.60,-1.05,k);
   // Rolled ridges are convex: they squeeze the whole studio into one hairline of light.
   float ridge=exp(-pow(D.z/max(.026,1.6*px),2.))*smoothstep(-.45,.85,k);
   float s=vCard.x*.80-vCard.y*.60-uLook.x*2.2;
   float sweep=.80+.62*exp(-pow((s+3.0)/1.7,2.))+.60*exp(-pow((s-2.4)/1.1,2.));
   float E=(room+bounce+mix(1.25,.33,calm)*box+mix(.45,.20,calm)*ridge)*mix(sweep,.95+.22*(sweep-.80),calm);
   // Shallower blows where the text sits: the same gradient, compressed evenly in shadow and light.
   E=mix(E,.142*pow(max(E,.001)/.125,.42),calm);
   // Light bouncing between copper walls is filtered again and again: deep tones go red, glare turns golden.
   vec3 metal=mix(vec3(.98,.292,.165),vec3(1.,.60,.33),smoothstep(.10,1.10,E))*diffuseColor.rgb;
   vec3 patina=diffuseColor.rgb*(.10+.16*climb);
   totalEmissiveRadiance+=mix(patina,metal*E,metalnessFactor);
   normal=normalize(vec3(normal.xy+n*.12,normal.z));
   diffuseColor.rgb*=mix(vec3(.55),vec3(.80,.36,.22)*mix(.16,.07,calm),metalnessFactor);`}
 })
} satisfies MaterialAsset
