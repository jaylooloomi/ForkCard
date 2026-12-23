import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Braided optical trunk: every fibre orbits a common spine, so depth, thickness and light all agree. */
const TRUNK=(front:boolean)=>/* glsl */`
vec3 fibre(float x,vec4 s){float u=x/5.2;
 float spine=${front?'-1.72-.62*sin(x*.52+.75)+.16*sin(x*1.1-uTime*.22)+.16*smoothstep(1.,5.,x)':'-.92-.26*sin(x*.55+.4)+.10*sin(x*1.05-uTime*.22)'};
 float waist=${front?'.46+.72*pow(abs(u+.28),1.4)+.10*sin(x*.9+uTime*.3)':'.40+.55*pow(abs(u-.10),1.6)+.08*sin(x*.9+uTime*.3)'};
 float r=mix(.35,1.,sqrt(s.y)),a=s.x*6.2832+x*(.92+.18*(s.z-.5))+uTime*.16;return vec3(x,spine+waist*r*cos(a)+.05*sin(x*2.3+s.w*30.+uTime*.5)*r,sin(a)*r);}`
export default {
 kind:'effect',id:'data-streams',title:'Data streams',
 create:ctx=>createFx(ctx,'data-streams',fx=>{
  const front=fx.face==='front',n=fx.mobile?36:60,segs=fx.mobile?60:96,seeds:number[][]=[]
  for(let i=0;i<n;i++)seeds.push([(i+.6*fx.rand())/n,fx.rand(),fx.rand(),fx.rand()])
  // One continuous twist means the far half of the braid is the half with a negative sine.
  const strip=new THREE.PlaneGeometry(2,2,segs,1)
  for(const near of [0,1]){
   const g=new THREE.InstancedBufferGeometry();g.index=strip.index;g.setAttribute('position',strip.getAttribute('position'));g.setAttribute('aSeed',new THREE.InstancedBufferAttribute(new Float32Array(seeds.flat()),4));g.instanceCount=n
   const m=new THREE.Mesh(g,fx.material(TRUNK(front)+/* glsl */`attribute vec4 aSeed;varying vec4 vS;varying vec3 vL;void main(){float x=position.x*5.7;vec3 a=fibre(x,aSeed),b=fibre(x+.05,aSeed);vec2 d=normalize(b.xy-a.xy);float w=mix(.022,.060,a.z*.5+.5)*mix(.8,1.25,aSeed.w);vS=aSeed;vL=vec3(x,position.y,a.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(a.xy+vec2(-d.y,d.x)*w*position.y,0.,1.);}`,
   /* glsl */`uniform float uNear;varying vec4 vS;varying vec3 vL;void main(){if((vL.z>0.)!=(uNear>.5))discard;
    float x=vL.x,y=abs(vL.y),z=vL.z*.5+.5,aa=fwidth(vL.y)*1.1,speed=mix(.55,1.9,vS.z)*(vS.w<.86?1.:-1.),trail=x-uTime*speed+vS.x*40.;
    vec3 c=mix(vec3(.10,.38,.95),vec3(.44,.22,.92),smoothstep(-3.5,3.5,x+2.*sin(vS.w*20.)));c=mix(c,vec3(.02,.72,.80),step(.62,vS.y)*.8);if(vS.w>.86)c=vec3(1.,.45,.20);c=mix(c,min(c*1.25+.08,1.),uDark);
    float core=smoothstep(.30+aa,.30-aa,y),soft=pow(max(0.,1.-y),2.);
    float hush=mix(1.,.62,uDark);vec4 o=glow(c,(soft*.22+core*.30)*mix(.35,1.,z)*hush,0.);
    // Long light packets with a soft wake.
    float per=mix(2.6,5.2,vS.y),f=fract(trail/per)*per,dir=per-f;if(speed<0.)dir=f;float wake=exp(-dir*2.6)*smoothstep(0.,.05,dir);
    o=over(o,glow(c,(soft*.5+core)*wake*mix(.4,1.,z)*hush,core*exp(-dir*9.)*smoothstep(0.,.04,dir)*mix(.3,.9,z)));
    // Digital payload: runs of literal bits on every third fibre.
    if(fract(vS.x*float(${n})/3.)<.40){float cell=trail/.085,id=floor(cell),run=step(.50,vnoise(vec2(id*.06,vS.w*50.))),bit=step(.42,h21(vec2(id,vS.z*90.)))*run,e=abs(fract(cell)-.5),bx=smoothstep(.40,.32,e)*smoothstep(.72+aa,.72-aa,y);o=over(o,glow(c,bx*bit*mix(.4,1.,z)*mix(1.,.8,uDark),bx*bit*smoothstep(.45,1.,z)*.42));}
    float ends=smoothstep(5.7,5.2,abs(x));o*=ends*mix(.62,1.,z)*mix(.74,1.,uDark);if(o.a+o.r+o.g+o.b<.004)discard;gl_FragColor=o;}`,{uNear:{value:near}}));m.position.z=1.05;m.frustumCulled=false;m.name=near?'near-fibres':'far-fibres';fx.group.add(m)
   // The far half sinks into a coloured haze, which gives the braid its volume.
   if(!near)fx.field(TRUNK(front)+/* glsl */`vec4 fx(vec2 p){vec3 c=fibre(p.x,vec4(0.,0.,.5,0.));float s=${front?'-1.72-.62*sin(p.x*.52+.75)+.16*sin(p.x*1.1-uTime*.22)+.16*smoothstep(1.,5.,p.x)':'-.92-.26*sin(p.x*.55+.4)+.10*sin(p.x*1.05-uTime*.22)'},w=${front?'.62+.85*pow(abs(p.x/5.2+.28),1.5)':'.52+.6*pow(abs(p.x/5.2-.10),1.6)'};float d=(p.y-s)/w,h=exp(-d*d*1.6);h*=.75+.4*vnoise(vec2(p.x*1.1-uTime*.7,p.y*2.));return glow(mix(vec3(.12,.36,.92),vec3(.42,.22,.90),smoothstep(-3.5,3.5,p.x)),h*mix(.10,.17,uDark),0.)+c.x*0.;}`)
  }
  strip.dispose()
  // Loose bits shaken off the trunk: squares, because they are data.
  fx.sprites(90,TRUNK(front)+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float t=fract(s.y+uTime*mix(.03,.075,s.x));float x=mix(-4.95,4.95,t);vec3 f=fibre(x,vec4(s.z,1.,s.x,s.w));float out_=1.+.85*s.w*s.w,c=fibre(x,vec4(s.z+.5,1.,s.x,s.w)).y*.5+f.y*.5;pos=vec3(x,c+(f.y-c)*out_*1.15,0.);size=vec2(mix(.014,.042,s.w*s.w)*(.7+.5*f.z));angle=0.;fade=smoothstep(0.,.08,t)*smoothstep(1.,.92,t)*(.45+.55*step(.25,fract(uTime*.35*(1.+s.x)+s.z*7.)))*(.6+.4*f.z);}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=max(abs(q.x),abs(q.y)),b=smoothstep(.62,.50,d);vec3 c=s.x>.82?vec3(1.,.45,.20):mix(vec3(.10,.42,.98),vec3(.02,.74,.82),s.z);return glow(c,(b*.9+pow(max(0.,1.-d),2.)*.4)*fade,b*fade*.45*uDark);}`)
 })
} satisfies EffectAsset
