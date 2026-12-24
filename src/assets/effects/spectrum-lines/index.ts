import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A low voice as a good instrument would draw it: fine round-ended lines stand on the lower edge in an exact rhythm and rise
 * with three slowly wandering formants. A taller echo follows a breath later, the upper edge answers faintly. */
export default {
 kind:'effect',id:'spectrum-lines',title:'Spectrum lines',
 create:ctx=>createFx(ctx,'spectrum-lines',fx=>{
  const front=fx.face==='front',PITCH=.118,n=84,bars:number[]=[]
  // Echo first, voice over it, the answer of the upper edge last: one draw, already in order.
  for(const row of [0,1,2])for(let i=0;i<n-(row?0:1);i++)bars.push((i-(n-1)/2+(row?0:.5))*PITCH,row,fx.rand())
  const quad=new THREE.PlaneGeometry(2,1),g=new THREE.InstancedBufferGeometry();g.index=quad.index;g.setAttribute('position',quad.getAttribute('position'))
  g.setAttribute('aBar',new THREE.InstancedBufferAttribute(new Float32Array(bars),3));g.instanceCount=bars.length/3
  const m=new THREE.Mesh(g,fx.material(/* glsl */`
  attribute vec3 aBar;varying vec2 vQ;varying vec4 vH;varying float vStage;
  float bell(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}float ease(float v){v=.5+.5*v;return v*v*(3.-2.*v);}
  /* Loudness of the band at x: formants wander, syllables swell and settle, neighbours differ by a fine and steady grain. */
  float voice(float x,float t){
   float s1=ease(sin(t*.62)),s2=ease(sin(t*.47+1.9)),s3=ease(sin(t*.36+4.1));
   float v=${front
    ?'1.00*bell(x,-2.75+.55*sin(t*.17),1.45)*(.46+.54*s1)+.60*bell(x,-.15+.6*sin(t*.13+2.),1.05)*(.30+.70*s2)+.40*bell(x,2.9+.7*sin(t*.11+1.),1.3)*(.35+.65*s3)'
    :'1.00*bell(x,-4.1+.4*sin(t*.17),1.15)*(.46+.54*s1)+.34*bell(x,.1+.8*sin(t*.13+2.),1.2)*(.30+.70*s2)+1.06*bell(x,4.1+.4*sin(t*.11+1.),1.10)*(.40+.60*s3)'};
   return .012+v*(.80+.20*sin(x*4.1+t*.45)*sin(x*1.7-t*.29+1.));}
  void main(){float x=aBar.x,row=aBar.y,h=row<.5?voice(x,uTime-.9)*1.30:row<1.5?voice(x,uTime):voice(-x,uTime-1.8)*.36,top=h;
   /* The loudest value of the last moments stays, then sinks. */
   if(row>.5&&row<1.5)for(int i=1;i<9;i++){float f=float(i)*.45;top=max(top,voice(x,uTime-f)-f*f*.045);}
   float a=-.10,b=top+.24;vQ=vec2(position.x*.0585,mix(a,b,position.y+.5));vH=vec4(h,top,row,smoothstep(.14,.75,h));
   /* The miniature stays the main thing: in front of it the instrument is played softly. */
   vStage=${front?'1.-(row>1.5?.65:.38)*smoothstep(1.,2.1,x)':'1.-.45*smoothstep(4.1,2.9,abs(x))'};
   vec2 p=vec2(x+vQ.x,row>1.5?2.92-vQ.y:-2.86+vQ.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,/* glsl */`
  varying vec2 vQ;varying vec4 vH;varying float vStage;
  /* Round-ended line from the foot to height h; thinner than a pixel it pays with opacity. */
  float stem(vec2 q,float h,float w,float px){float W=max(w,px*.6);return smoothstep(W+px*.6,W-px*.6,length(vec2(q.x,q.y-clamp(q.y,0.,h))))*w/W;}
  void main(){float px=fwidth(vQ.x)*.72,h=vH.x,row=vH.z,loud=vH.w,k=clamp(vQ.y/max(h,.10),0.,1.);
   vec3 ink=mix(vec3(.20,.23,.33),vec3(.70,.77,.92),uDark),acc=mix(vec3(.36,.20,.90),vec3(.66,.55,1.),uDark);vec4 o;
   if(row<.5){float a=stem(vQ,h,.0055,px)*mix(.62,.18,k);o=mix(body(ink,a),vec4(ink*a*.85,a*.2),uDark);}
   else if(row>1.5){float a=stem(vQ,h,.0085,px)*.42;o=mix(body(ink,a),vec4(ink*a,a*.2),uDark);}
   else{float a=stem(vQ,h,.0165,px),t=smoothstep(.20,1.,k)*loud;vec3 c=mix(ink,acc,t);
    o=body(vec3(.10,.10,.18),stem(vQ-vec2(.013,-.020),h,.021,px*2.4)*.22*(1.-uDark*.5));
    o=over(o,mix(body(c*(1.+.14*vQ.x/-.0165),a*mix(.74,1.,t)),vec4(c*a*mix(.62,1.08,t),a*.45),uDark));
    float bead=smoothstep(.0145+px*.6,.0145-px*.6,length(vQ-vec2(0.,vH.y+.085)))*smoothstep(.10,.45,vH.y);
    o=over(o,mix(body(acc,bead*.85),vec4(acc*bead,bead*.35),uDark));
    o+=vec4(acc,0.)*uDark*loud*exp(-abs(vQ.x)*46.)*exp(-pow((vQ.y-h)/.15,2.))*.20*smoothstep(.0585,.03,abs(vQ.x));}
   o*=vStage;if(o.a+o.r+o.g+o.b<.004)discard;gl_FragColor=o;}`));m.position.z=1.05;m.frustumCulled=false;m.name='spectrum';fx.group.add(m)
 },5.6)
} satisfies EffectAsset
