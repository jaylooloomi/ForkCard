import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { hash } from '../../kit/noise.ts'

/** Per face: disc centre and radius in centred card units (a 4-inch wafer beside a 90 mm card), the direction of its notch,
 * and the point below the lamp. Each face keeps its own copy on bare silicon. */
const faces={front:[6.62,-4.42,5.9,-.905,.425,-.62,.95],back:[3.1,-6.36,5.9,-.70,.714,-1.75,.75]} as const
const f=(v:number)=>v.toFixed(4)
/** A patterned wafer resting on a plate of bare polished silicon: an exact grid of dies, a bevelled rim with its notch,
 * and the thin spectra of two line gratings. */
export default {
 kind:'material',id:'silicon-wafer',title:'Silicon wafer',
 create:ctx=>{const [cx,cy,r,nx,ny,lx,ly]=faces[ctx.mode],s=surface(ctx,{
  id:'silicon-wafer',ink:'#f1eff7',accent:'#b7a9e6',background:'#302d3b',relief:1,
  material:{envMapIntensity:.5,dithering:true},
  edge:{color:0x6a6578,metalness:1,roughness:.2},
  paint(x,y,o){
   // Chemo-mechanical polish leaves no structure at all: one grey level of grain keeps the 8-bit tone from stepping.
   const g=(hash(Math.floor(x*115.2),Math.floor(y*115.2),3)-.5)/150
   o.r=.280+g;o.g=.282+g;o.b=.344+g;o.metal=1;o.rough=.27+g
  },
  glsl:{head:`
   const vec2 DISC=vec2(${f(cx)},${f(cy)});const float RAD=${f(r)};const vec2 NOTCH=vec2(${f(nx)},${f(ny)}),LAMP=vec2(${f(lx)},${f(ly)});
   const vec2 PITCH=vec2(.66,.52);
   // Visible light only: outside 0.40-0.70 um an order is black, so it stays a thin arc and never becomes a rainbow wash.
   vec3 spectrum(float l){vec3 c=exp(-pow((vec3(l)-vec3(.612,.543,.452))/vec3(.050,.045,.036),vec3(2.)));c.r+=.22*exp(-pow((l-.425)/.020,2.));return c;}
   vec3 orders(float s){return spectrum(s)+.50*spectrum(s*.5)+.22*spectrum(s*.3333);}
   float inbox(vec2 q,vec4 b,vec2 a){vec2 d=smoothstep(b.xy-a,b.xy+a,q)*(1.-smoothstep(b.zw-a,b.zw+a,q));return d.x*d.y;}
   // One floor plan, repeated exactly. x: tone, y: line pitch of the block, z: share of vertical lines.
   vec3 plan(vec2 q,vec2 a){
    vec3 v=vec3(.74,1.,.5);
    float core=max(max(inbox(q,vec4(.060,.525,.262,.895),a),inbox(q,vec4(.290,.525,.492,.895),a)),max(inbox(q,vec4(.060,.110,.262,.480),a),inbox(q,vec4(.290,.110,.492,.480),a)));
    v=mix(v,vec3(1.16,.965,1.),core);
    v=mix(v,vec3(1.46,1.045,0.),inbox(q,vec4(.530,.360,.940,.895),a));
    v=mix(v,vec3(1.00,.985,.7),inbox(q,vec4(.530,.110,.720,.315),a));v=mix(v,vec3(.62,1.015,.3),inbox(q,vec4(.750,.110,.940,.315),a));
    return v;
   }
  `,body:`
   vec2 p=vCard,L=uLook;float px=fwidth(p.x);
   vec2 e=p-DISC;float rad=length(e),ring=rad-RAD,sd=ring;vec2 rimN=e/rad;
   // The notch every machine aligns the wafer by.
   vec2 nd=e-NOTCH*(RAD+.035);float nl=.100-length(nd);
   if(nl>sd){sd=nl;rimN=-nd/max(length(nd),1e-4);}
   float on=1.-smoothstep(-px*.7,px*.7,sd),gap=max(ring,0.);
   // Bare plate: one tall window mirrored at the right, a wide veil of light over the copy, the wafer's contact shadow.
   float s=p.x*.94+p.y*.34-L.x*.9;
   float window_=smoothstep(2.60,2.64,s)*(1.-smoothstep(3.0,6.6,s))*smoothstep(-3.4,3.0,p.y);
   float veil=exp(-pow((s+4.4)/3.0,2.));
   float contact=exp(-gap*5.)*(1.-on)*(ring<0.?.62:1.);
   // Patterned disc: streets of bare silicon, dies, blocks, memory lines and a row of pads.
   vec2 g=e/PITCH+.5,q=fract(g),aa=px*.8/PITCH;
   float zone=1.-smoothstep(-px,px,ring+.17);
   vec2 st=min(q,1.-q)*PITCH;float die=smoothstep(.011-px*.4,.013+px*.9,min(st.x,st.y))*zone;
   vec3 b=plan(q,aa);
   float close=smoothstep(.016,.006,px),memory=step(1.3,b.x);
   float word=mix(.5,smoothstep(.2,.8,abs(fract(q.x*34.)-.5)*2.),close);
   float pads=smoothstep(.22,.30,abs(fract(q.x*26.)-.5))*inbox(q,vec4(.045,.930,.955,.962),aa)*close;
   float tone=b.x*mix(1.,.78+.44*word,memory);
   // Every wiring direction is a line grating. A point source above the bench draws one hyperbola per order and direction.
   vec2 t=p-LAMP+L*vec2(1.3,.7);
   float dv=t.x*.95-t.y*.31,du=t.y*.95+t.x*.31,dist=sqrt(dot(t,t)*.050+1.);
   vec3 rv=orders(max(0.,dv*.215/dist)*b.y),ru=orders(max(0.,-du*.165/dist)*b.y);
   vec3 rain=rv*mix(.30,1.,b.z)+ru*mix(.55,.10,b.z);
   rain=mix(vec3(dot(rain,vec3(.3,.59,.11))),rain,.80);
   float mirrored=smoothstep(2.36,2.41,s)*(1.-smoothstep(2.4,5.6,s))*smoothstep(-4.,2.,p.y);
   vec3 cool=vec3(.90,.89,1.04);
   vec3 film=mix(vec3(.058,.050,.074),vec3(.044,.043,.072),smoothstep(-2.,2.,p.x*.5+p.y));
   vec3 pat=film*tone+rain*.17*(.45+.45*tone)+cool*mirrored*.036*tone+cool*pads*.10;
   // The bare rim zone and the streets are mirror again: brightest where the disc faces the soft box
   float turn=.5+.5*dot(e/rad,normalize(vec2(-.35,.94)));
   vec3 bare=mix(vec3(.050,.048,.064),vec3(.118,.114,.140),turn*turn)+cool*mirrored*.06+rain*.02;
   vec3 face=mix(bare,pat,die);
   // Ground bevel: one long highlight towards the soft box, a thin answer from the other side.
   float bev=smoothstep(-.052,-.010,sd),lit=dot(rimN,normalize(vec2(-.62,.78)));
   face=mix(face,cool*(.045+.60*pow(max(lit,0.),2.4)+.12*pow(max(-lit,0.),3.)),bev);
   normal=normalize(normal+vec3(rimN*bev*.5*on,0.));
   // The plate repeats the lit rim as a second, fainter line one wafer thickness away.
   float ghost=exp(-pow((gap-.10)/.016,2.))*(1.-on)*max(lit,0.);
   vec3 plate=cool*(window_*.050+veil*.026)*(1.-.85*contact)+cool*ghost*.075;
   // Diamond-cut lip of the card itself.
   vec2 c=vec2(4.98,3.105)-abs(p);float lip=1.-smoothstep(.030,.030+px*1.5,min(c.x,c.y)),up=c.x<c.y?step(p.x,0.):step(0.,p.y);
   diffuseColor.rgb*=mix(1.-.70*contact,mix(.9,.30,die),on);
   totalEmissiveRadiance+=mix(plate,face,on)+cool*lip*mix(.02,.16,up);
   roughnessFactor=mix(roughnessFactor,.34,on*die);`}
 });s.surface.customProgramCacheKey=()=>'surface:silicon-wafer:'+ctx.mode;return s}
} satisfies MaterialAsset
