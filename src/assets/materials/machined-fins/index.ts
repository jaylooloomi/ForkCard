import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, hash, noise } from '../../kit/noise.ts'

/** Where the slots end, in centred card units. Front: one line below the copy, and the last third is slotted through.
 * Back: one line below copy and QR code. */
const ends={
 front:'x<1.6?-1.53:4.',
 back:'-.64'
}
/** A heat sink as a card: satin dark-silver plate, and 46 slots cut with one end mill at one pitch. */
export default {
 kind:'material',id:'machined-fins',title:'Machined fins',
 create:ctx=>{const s=surface(ctx,{
  id:'machined-fins',ink:'#f5f6f8',accent:'#c3d2e6',background:'#434548',relief:.5,
  material:{envMapIntensity:.42,dithering:true},
  edge:{color:0x6c7076,metalness:1,roughness:.34},
  paint(x,y,o){
   // Fine satin brushing along the plate, one stroke long, and the softest cloudiness of a rolled sheet.
   const fine=noise(x*.55,y*61,3),short=noise(x*2.3,y*71,7),cloud=fbm(x*.4,y*.5,2,12),g=(hash(Math.floor(x*115.2),Math.floor(y*115.2),5)-.5)/110
   const v=.5+.024*fine+.017*short+.012*cloud+g
   o.r=v*.985;o.g=v;o.b=v*1.022;o.metal=1;o.rough=.44+.03*fine;o.h=.0005*fine+.0003*short
  },
  glsl:{head:`
   const float PITCH=.200,R=.047,DEPTH=.24;
   float slotEnd(float x){return ${ends[ctx.mode]};}
   // Signed distance to the nearest slot: round end, open towards the lower edge of the card.
   float slot(vec2 p,out vec2 n){
    float x=clamp(floor((p.x+4.5)/PITCH+.5),0.,45.)*PITCH-4.5;vec2 q=vec2(p.x-x,p.y-slotEnd(x)+R);
    if(q.y<0.){n=vec2(sign(q.x),0.);return abs(q.x)-R;}
    float l=length(q);n=q/max(l,1e-4);return l-R;
   }
   // Share of this pixel covered by a<d<b: the comb keeps its true tone when lines get thinner than a pixel.
   float cover(float d,float a,float b,float h){return clamp((min(d+h,b)-max(d-h,a))/(2.*h),0.,1.);}
  `,body:`
   vec2 p=vCard,L=uLook;float px=fwidth(p.x),h=px*.55;
   vec2 n,k;float d=slot(p,n);
   const vec3 STEEL=vec3(.93,.965,1.);
   // Plate: a long soft box above the bench, falling off to the right and down.
   float brush=diffuseColor.g/.214;
   float s=p.x*.62-p.y*.80-L.x*1.3;
   float broad=exp(-pow((s+4.3)/2.3,2.)),far_=exp(-pow((s-3.9)/1.5,2.));
   vec3 plate=STEEL*(.029+.043*broad+.022*far_)*mix(1.,brush,.9);
   // Light rolls over the comb as over the teeth of a zip.
   float roll=exp(-pow((p.x-2.7-L.x*2.6+.16*p.y)/1.35,2.)),rise=smoothstep(-3.6,2.6,p.y);
   vec3 top_=plate*(1.+.35*roll)+STEEL*.030*roll;
   // Looking slightly from the left: the right wall of every slot shows, and it faces the lamp.
   vec2 view=vec2(.150+.085*L.x,.060+.03*L.y),lamp=vec2(-.250,.300);
   float fl=slot(p+view*DEPTH,k),lt=slot(p+lamp*DEPTH*(.8+.25*L.x),k);
   float open=cover(d,-9.,0.,h),ground=min(open,cover(fl,-9.,0.,h)),wall=open-ground;
   float lit=1.-smoothstep(-.020-h,.014+h,lt);
   vec3 deep=STEEL*(.026+.040*lit*(.45+.55*roll))*(.78+.22*rise);
   float down=clamp(-d/(view.x*DEPTH),0.,1.),face=dot(-n,normalize(vec2(-.80,.60)));
   vec3 side=STEEL*(.020+max(face,0.)*(.125+.300*roll)*mix(1.,.34,down)+max(-face,0.)*.014);
   // Every arris is broken by one tenth of a millimetre and polished by the cutter.
   float cut=cover(d,0.,.0135,h);
   vec3 arris=STEEL*(.040+max(face,0.)*(.200+.74*roll*roll)+max(-face,0.)*(.045+.09*far_));
   vec3 col=top_*(1.-open)*(1.-cut)+deep*ground+side*wall+arris*cut;
   // Diamond-cut rim of the card.
   vec2 c=vec2(4.98,3.105)-abs(p);bool v=c.x<c.y;float e=min(c.x,c.y),lip=cover(e,.0,.032,h);
   float shine=v?(p.x<0.?.34+.20*sin(p.y*.8+L.y):.12):(p.y>0.?.46+.22*sin(p.x*.6-L.x*3.+.8):.10);
   col=mix(col,STEEL*shine,lip*(1.-open*.8));
   diffuseColor.rgb=mix(vec3(.0500,.0540,.0600)*mix(1.,brush,.9),vec3(.010),open);
   totalEmissiveRadiance+=col;roughnessFactor=mix(roughnessFactor,.7,open);`}
 });s.surface.customProgramCacheKey=()=>'surface:machined-fins:'+ctx.mode;return s}
} satisfies MaterialAsset
