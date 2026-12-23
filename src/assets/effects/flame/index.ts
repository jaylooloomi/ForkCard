import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
const vertexShader=`
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`
/** Continuous animated flame field with a low glowing base, overlapping tongues,
 * convection curls and independent rising sparks. No external imagery. */
const fragmentShader=`
 varying vec2 vUv;
 uniform float uTime,uPhase,uDensity;
 // Cheap gradient-continuous value noise, no texture fetch. Three octaves
 // on mobile, a fourth fine filament octave on desktop.
 float hash2(vec2 p){
   vec3 q=fract(vec3(p.xyx)*.1031+uPhase*.011);
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float noise2(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),
              mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);
 }
 float fbm(vec2 q){
   float n=.53*noise2(q);
   q=mat2(.82,.57,-.57,.82)*q*2.07+7.1;
   n+=.27*noise2(q);
   q=mat2(.82,.57,-.57,.82)*q*2.03+3.7;
   n+=.14*noise2(q);
   if(uDensity>.5)n+=.06*noise2(q*2.05+5.6);
   return n;
 }
 void main(){
   vec2 p=vUv;float t=uTime;
   // Advect two independent bands upward; one broad stream deforms the
   // smaller wisps into irregular, bifurcating flame tongues.
   vec2 q=p*vec2(15.,8.);
   float eddy=fbm(vec2(q.x*.65,q.y*.55-t*1.34));
   float drift=(eddy-.5)*1.55;
   vec2 flow=vec2(q.x+drift*(.45+p.y*2.),q.y-t*2.25);
   float plume=fbm(flow);
   float filament=noise2(flow*vec2(3.4,2.25)+vec2(eddy*5.,-t*1.2));
   float torn=noise2(vec2(q.x*3.7+eddy*2.,q.y*2.8-t*4.8));
   // Each column has independent fuel; the heat field continuously breaks
   // into sheets, transparent cavities and sharp ascending wisps.
   float fuel=noise2(vec2(q.x*.73,5.7+t*.36));
   float height=.16+.17*fuel+.10*pow(abs(p.x-.5)*2.,2.);
   float heat=1.52-p.y/(height+.055)+(plume-.49)*2.15+(filament-.5)*.56+(torn-.5)*.29;
   float edge=smoothstep(.37,.70,heat);
   float body=edge*(.76+.24*filament);
   float inner=smoothstep(.82,1.28,heat);
   float core=smoothstep(1.28,1.78,heat);
   // Continuous pale white-hot base fading into amber, layered burnt orange
   // membranes and red translucent tips. Fine channels reveal the substrate.
   float skirt=(1.-smoothstep(.012,.060,p.y))*(.78+.22*plume);
   float haze=exp(-p.y*9.)*(.085+.055*eddy);
   float cavity=smoothstep(.42,.74,filament)*(1.-core)*smoothstep(.075,.14,p.y);
   body*=1.-.40*cavity;
   float opacity=clamp(max(body*(.87-.34*smoothstep(.13,.46,p.y)),skirt*.91)+inner*.12+core*.10,0.,.98);
   vec3 hot=mix(vec3(.38,.012,.002),vec3(.98,.12,.005),smoothstep(.42,.96,heat));
   hot=mix(hot,vec3(1.,.49,.028),inner);
   hot=mix(hot,vec3(1.,.89,.37),smoothstep(1.14,1.57,heat));
   hot=mix(hot,vec3(1.,.98,.84),max(core,skirt*.73));
   // Fine smoke only in the cool gaps above each flame, soft and nearly
   // transparent instead of a flat gray rectangle.
   float smokeNoise=fbm(vec2(q.x*.68+eddy*1.3,q.y*.72-t*.58));
   float smoke=smoothstep(.52,.76,smokeNoise)*smoothstep(.16,.30,p.y)*(1.-smoothstep(.43,.76,p.y))*(1.-edge)*.115;
   // Sparse points and tiny hot tails: round in physical card pixels, not
   // long vertical rain streaks. Vary speed and launch position by lane.
   float lanes=18.+uDensity*5.;
   float lane=floor(p.x*lanes);
   float speed=.48+.23*hash2(vec2(lane,5.));
   vec2 cell=vec2(lane,floor(p.y*3.1-t*speed+hash2(vec2(lane,7.))*4.));
   float progress=fract(p.y*3.1-t*speed+hash2(vec2(lane,7.))*4.);
   float gate=step(.66,hash2(cell+vec2(11.,19.)));
   float sx=.17+.65*hash2(cell+17.)+.085*sin(t*1.6+lane);
   vec2 point=vec2((fract(p.x*lanes)-sx)/lanes*1.667,(progress-.51)/3.1);
   float radius=.0017+.0014*hash2(cell+5.);
   float spark=exp(-dot(point,point)/(radius*radius))*gate;
   float tail=exp(-pow(point.x/(radius*.62),2.))*smoothstep(-.013,-.003,point.y)*(1.-smoothstep(-.003,0.,point.y))*gate*.35;
   spark=(spark+tail)*smoothstep(.10,.20,p.y)*(1.-smoothstep(.67,.94,p.y))*(.56+.44*hash2(cell+31.));
   vec3 smokeColor=vec3(.075,.053,.039);
   vec3 col=mix(hot,smokeColor,smoke/(opacity+smoke+.001));
   col=mix(col,vec3(1.,.82,.37),smoothstep(.06,.8,spark));
   float alpha=clamp(opacity+smoke+haze*.42+spark*.90,0.,.98);
   if(alpha<.003)discard;
   gl_FragColor=vec4(col,alpha);
   #include <colorspace_fragment>
 }
`
const flame:EffectAsset={
 kind:'effect',id:'flame',title:'Flame',
 create(ctx){
  const group=new THREE.Group();group.name='flame'
  const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
  if(![minX,maxX,minY,maxY].every(Number.isFinite)||w<.1||h<.12)return {group,update(){}}
  const geometry=new THREE.PlaneGeometry(w,h)
  const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,uniforms:{uTime:{value:0},uPhase:{value:((ctx.seed*17+(ctx.mode==='back'?29:0))%103)*.061},uDensity:{value:ctx.mobile?0:1}}})
  const sheet=new THREE.Mesh(geometry,material);sheet.name='flame-continuous-edge-heat-and-sparks';sheet.position.set((minX+maxX)/2,(minY+maxY)/2,2);group.add(sheet)
  return {group,update(frame){material.uniforms.uTime.value=frame.motion&&Number.isFinite(frame.time)?frame.time:0}}
 }
}
export default flame
