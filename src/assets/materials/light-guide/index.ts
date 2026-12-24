import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, hash } from '../../kit/noise.ts'

/** Distance from the light bar as 0 (at the bar) … 1 (dots touch and close to an even white, before any copy begins).
 * Front: light enters from the right and from below. Back: from below only. */
const reach={
 front:'1.-length(max(1.-vec2((4.70-p.x)/2.98,(p.y+2.82)/1.12),0.))',
 back:'1.-max(1.-(p.y+2.82)/1.98,0.)'
}
/** An edge-lit light-guide panel: laser dots grow away from the light bar until they close to one even white sheet. */
export default {
 kind:'material',id:'light-guide',title:'Light guide',
 create:ctx=>{const s=surface(ctx,{
  id:'light-guide',ink:'#1b2530',accent:'#2f6fb0',background:'#eaecee',relief:1,
  material:{envMapIntensity:.35,ior:1.49,dithering:true},
  edge:{color:0xc6dcea,roughness:.05,clearcoat:1,emissive:0x5f7f98,emissiveIntensity:.35},
  paint(x,y,o){
   // Cast sheet: optically even, only the faintest cloud and one grey level of grain.
   const v=.900+.005*fbm(x*.5,y*.6,2,4)+(hash(Math.floor(x*115.2),Math.floor(y*115.2),8)-.5)/130
   o.r=v*.992;o.g=v;o.b=v*1.006;o.rough=.16
  },
  glsl:{head:`
   const float PITCH=.160;const float RIM=.135;
   float grown(vec2 p){return clamp(${reach[ctx.mode]},0.,1.);}
   // Nearest point of the staggered matrix. Every dot has one size, taken at its own centre.
   float dots(vec2 p,out float r){
    vec2 g=vec2(PITCH,PITCH*1.7320508),a=(floor(p/g)+.5)*g,b=(floor(p/g+.5))*g;vec2 da=p-a,db=p-b;bool f=dot(da,da)<dot(db,db);
    vec2 c=f?a:b;float t=grown(c);r=PITCH*mix(.085,.640,t*(.55+.45*t));return length(f?da:db)-r;
   }
  `,body:`
   vec2 p=vCard,L=uLook;float px=fwidth(p.x),h=px*.75;
   vec2 c=vec2(4.98,3.105)-abs(p);float e=min(c.x,c.y);
   float t=grown(p);
   // Light bar behind the lit edges: single emitters close by, one even front of light a few millimetres further in.
   float below=p.y+3.105,beside=${ctx.mode==='front'?'4.98-p.x':'9.'};
   float lamps=.5+.5*cos(p.x*12.566),lamps2=.5+.5*cos(p.y*12.566);
   float drift=1.+.05*sin(p.x*.7-uTime*.23)+.04*sin(p.y*.9+uTime*.17);
   float inlet=(exp(-below*2.6)+exp(-beside*2.6))*1.15*drift+.60*(exp(-below*4.6)*lamps+exp(-beside*4.6)*lamps2);
   // The clear guide over its white reflector: cool, a little darker the less light has been let out.
   vec3 guide=mix(vec3(.455,.590,.690),vec3(.690,.775,.835),smoothstep(0.,.85,t))+vec3(.62,.60,.56)*inlet;
   // The sheet glows most where the light arrives and falls off softly towards the far corner.
   float away=${ctx.mode==='front'?'length(max(vec2(1.7-p.x,p.y+1.5),0.)*vec2(.80,1.))':'max(p.y+.8,0.)*1.25'}+L.x*.12;
   vec3 even=mix(vec3(1.000,1.010,1.015),vec3(.775,.815,.855),smoothstep(-.4,6.6,away));
   float r,r2,d=dots(p,r),d2=dots(p+vec2(.030,-.036)-L*vec2(.030,.022),r2);
   float dot_=1.-smoothstep(-h,h,d),image=1.-smoothstep(-h-.012,h+.016,d2);
   // The dot is a matt lens cut into the back face: a bright body, and its image below in the reflector.
   vec3 col=mix(guide,guide*.86+vec3(.020,.030,.040),image*(1.-smoothstep(.70,1.,t)));
   vec3 body=mix(vec3(1.06,1.08,1.09),even,smoothstep(.45,1.,t))+vec3(.35)*inlet*.5;
   body*=1.-.10*smoothstep(.030,.0,-d)*(1.-smoothstep(.75,1.,t));
   col=mix(col,body,dot_);
   col=mix(col,even,smoothstep(.93,1.,t));
   // Polished rim: clear acrylic without dots. The lit edges glow, the far ones pipe a last cool line.
   float rim=1.-smoothstep(RIM-h,RIM+h,e);
   bool side=c.x<c.y;float hot=${ctx.mode==='front'?'side?(p.x>0.?1.:.10):(p.y<0.?1.:.14)':'side?.12:(p.y<0.?1.:.14)'};
   vec3 clear=mix(vec3(.600,.715,.800),vec3(1.70,1.72,1.72)*drift,hot*.9);
   clear*=mix(1.,.90,smoothstep(.02,RIM,e));
   float inner=exp(-pow((e-RIM)/max(.0085,px*.7),2.)),outer=1.-smoothstep(.014,.014+px*1.5,e);
   col=mix(col,clear,rim);col=mix(col,vec3(.42,.55,.65),inner*mix(.60,.16,hot));
   col+=vec3(.30)*exp(-pow((e-RIM*.55)/.012,2.))*mix(.7,.25,hot)+vec3(.22)*outer;
   // One soft box, barely there, tells that the face is polished.
   float s_=p.x*.90+p.y*.44-L.x*1.1;col+=vec3(.030)*smoothstep(1.9,1.94,s_)*(1.-smoothstep(2.,4.6,s_));
   diffuseColor.rgb=col*.16;totalEmissiveRadiance+=col*.80;`}
 });s.surface.customProgramCacheKey=()=>'surface:light-guide:'+ctx.mode;return s}
} satisfies MaterialAsset
