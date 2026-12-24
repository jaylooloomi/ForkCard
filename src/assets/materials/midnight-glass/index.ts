import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { hash } from '../../kit/noise.ts'

/** Edge of the mirrored light panel, y = a + b·x + c·x² in centred card units. It passes below the copy of each face. */
const curve={front:[-2.0215,.2949,.02986],back:[-1.690,.1410,.01270]} as const
/** Eight millimetres of clear glass, painted midnight blue on the back: a wide polished bevel, the second image of its arris
 * in the paint, and one light panel mirrored twice, by the surface and, fainter, by the paint behind it. */
export default {
 kind:'material',id:'midnight-glass',title:'Midnight glass',
 create:ctx=>{const [a,b,c]=curve[ctx.mode],s=surface(ctx,{
  id:'midnight-glass',ink:'#eef3fb',accent:'#8fb4ea',background:'#14213d',relief:1,
  // The dark room is authored below, so the host's warm light tent must not fog the black.
  material:{specularIntensity:0,envMapIntensity:.3,ior:1.5,dithering:true},
  edge:{color:0x16305c,roughness:.06,clearcoat:1},
  paint(x,y,o){
   // Float glass and sprayed paint are perfectly even; a grain of one grey level only keeps the dark gradient from stepping.
   const g=(hash(Math.floor(x*115.2),Math.floor(y*115.2),4)-.5)/120
   o.r=.10+g;o.g=.12+g;o.b=.20+g;o.rough=.10
  },
  glsl:{head:`
   const float BEVEL=.19;
   const vec3 COOL=vec3(.78,.88,1.);
   float panelEdge(vec2 q){float y=${a}+q.x*(${b}+q.x*${c}),k=${b}+2.*q.x*${c};return (q.y-y)/sqrt(1.+k*k);}
   // The panel itself: brightest at its edge, falling off into the room, stronger to the right.
   float panel(vec2 q,float w){float e=panelEdge(q);return (1.-smoothstep(-w,w,e))*exp(min(e,0.)*1.15)*smoothstep(-7.,4.,q.x);}
  `,body:`
   vec2 p=vCard,L=uLook;float px=fwidth(p.x),w=px*.7;
   vec2 c=vec2(4.98,3.105)-abs(p);bool side=c.x<c.y;float d=min(c.x,c.y);
   vec2 n=side?vec2(sign(p.x),0.):vec2(0.,sign(p.y));
   float bev=1.-smoothstep(BEVEL-w,BEVEL+w,d);
   // The paint lies behind the glass: its slow gradient slides against the surface.
   vec2 q=p-L*vec2(.45,.30);
   float t=smoothstep(-5.2,5.4,q.x*.86-q.y*.95+.35*sin(q.y*.5+uTime*.05));
   vec3 paint=mix(vec3(.0330,.0370,.0520),vec3(.0250,.0360,.0790),t);
   // Light that entered through the bevel spreads over the paint from the far edges.
   float far_=exp(-max(4.98-p.x,0.)*1.5)+exp(-max(p.y+3.105,0.)*1.9)*smoothstep(-6.,3.,p.x);
   paint+=vec3(.001,.010,.036)*far_*.8;
   // Panel in the front surface and, one glass thickness lower, in the paint.
   vec2 r=p+L*vec2(.5,-.10);
   float e1=panelEdge(r),e2=e1+.135+L.y*.03;
   float along=smoothstep(-6.4,3.6,p.x);
   vec3 sheet=COOL*panel(r,w)*.017+vec3(.30,.55,1.)*panel(r+vec2(0.,.135),.016+w)*.022;
   float line=exp(-pow(e1/max(.0085,px*.8),2.))*min(1.,.0085/(px*.8)),ghost=exp(-pow(e2/.020,2.));
   sheet+=COOL*line*(.06+.50*along)+vec3(.42,.64,1.)*ghost*(.012+.085*along);
   sheet+=COOL*exp(-abs(e1)*7.)*.009*along;
   vec3 col=paint+sheet;
   // Second image of the arris, seen in the paint through the glass: it moves against the edge itself.
   vec2 ic=vec2(4.98,3.105)-abs(p-vec2(.030,-.040)+L*vec2(.10,.08))-BEVEL-.105;float id=min(ic.x,ic.y);
   float inner=exp(-pow(id/.011,2.));bool is_=ic.x<ic.y;float bright=is_?(p.x>0.?.30:1.):(p.y>0.?1.:.42);
   col+=vec3(.40,.60,1.)*inner*bright*mix(.018,.085,is_?exp(-pow((p.y-1.5+L.y)/1.7,2.)):exp(-pow((p.x+1.9-L.x*2.)/2.4,2.)));col*=1.-.28*smoothstep(.0,.012,id<0.?-id:0.)*(1.-bev)*.6;
   // Bevel: four polished facets, mitred at the corners, each with its own piece of the room.
   float u=side?p.y:p.x,cross_=clamp(d/BEVEL,0.,1.);
   // The room is dark: a facet stays as deep as the paint and lights up only where it meets a lamp.
   float glow=side?(p.x<0.?.120*exp(-pow((u-1.9+L.y)/1.05,2.)):.060*exp(-pow((u-.7+L.y)/.9,2.)))
                  :(p.y>0.?.200*exp(-pow((u+2.6-L.x*2.2)/1.5,2.)):.075*exp(-pow((u-2.6-L.x*2.2)/1.2,2.)));
   vec3 facet=paint*(side?(p.x<0.?1.06:.94):(p.y>0.?1.12:.88))+COOL*glow*mix(1.1,.45,cross_)+vec3(.0005,.003,.011);
   facet+=COOL*panel(r+n*vec2(.95,.75),w)*.028;
   col=mix(col,facet,bev);
   // Hairlines: the arris, the outer edge and the mitres.
   float lit=side?(p.x<0.?.62:.20):(p.y>0.?1.:.24);
   float arris=exp(-pow((d-BEVEL)/max(.0075,px*.7),2.))*min(1.,.0075/(px*.6)),outer=1.-smoothstep(.012,.012+px*1.4,d);
   float mitre=exp(-pow((c.x-c.y)/max(.008,px*.7),2.))*bev;
   col+=COOL*(arris*(.022+lit*(.050+2.6*glow))+outer*(.016+.11*lit+.9*glow)+mitre*(.020+.05*lit));
   diffuseColor.rgb=col*.10;totalEmissiveRadiance+=col;`}
 });s.surface.customProgramCacheKey=()=>'surface:midnight-glass:'+ctx.mode;return s}
} satisfies MaterialAsset
