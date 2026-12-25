import * as THREE from 'three'
import type {World} from '../../kit/world.ts'
import {assemble,machine} from '../../machine.ts'

// The sky is ink with a torn cloud edge. Its depth sits behind the far towers,
// so the sun and the moving banks of ash disappear behind actual silhouettes.
function sunset(w:World){
 const clock={value:0}
 const sky=new THREE.ShaderMaterial({
  uniforms:{time:clock},
  vertexShader:`varying vec2 p;
   void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;
   uniform float time;
   float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
   }
   float fog(vec2 p){
    float f=0.,a=.54;for(int i=0;i<5;i++){f+=a*noise(p);p=mat2(1.78,1.,-1.,1.78)*p+3.;a*=.49;}return f;
   }
   void main(){
    vec2 q=p-vec2(-.96,.36);
    float d=length(q)-.835;
    float gas=fog(p*vec2(1.36,3.75)+vec2(time*.052,7.));
    float dust=fog(p*vec2(2.45,12.)+vec2(time*.14,2.));
    float fire=exp(-abs(p.y+.44)*1.47)*exp(-abs(q.x)*.36);
    vec3 sky=mix(vec3(.021,.026,.049),vec3(.29,.025,.024),gas);
    sky+=vec3(2.9,.209,.033)*fire*(gas+.38);
    sky+=vec3(3.6,.21,.024)*exp(-max(d,0.)*4.8)*(.36+gas);
    vec3 night=vec3(.016,.012,.021)+vec3(.145,.01,.006)*pow(min(1.,length(q)/.835),4.);
    sky=mix(night,sky,smoothstep(-.006,.004,d));
    sky+=vec3(7.6,1.5,.24)*exp(-abs(d)*92.)*(.5+gas);
    float veil=smoothstep(.49,.74,gas*.3+dust*.7)*(1.-smoothstep(-.39,1.15,p.y));
    sky=mix(sky,vec3(.086,.026,.033)+vec3(1.,.103,.015)*fire,veil*.93);
    float a=1.-smoothstep(.65,1.53,p.y+.064*abs(q.x)+.7*(gas-.54)+.42*(dust-.48));
    a=max(a,1.-smoothstep(.04,.45,d));
    gl_FragColor=vec4(sky,a);
   }`
 })
 const sheet=w.add(new THREE.PlaneGeometry(14.7,4.65),sky,[0,0,-3.25])
 sheet.castShadow=sheet.receiveShadow=false
 return clock
}
export function eclipseCity(w:World){
 const clock=sunset(w)
 const {block,bar,plate}=machine(w),rnd=w.rand
 const root=w.group()
 const tint=(color:number,power=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(power)})
 const far=tint(0xb24336),middle=tint(0x642327),near=tint(0x261627),rim=tint(0xe76945,1.55)
 const steel=w.mat(0x151723,{roughness:.32,metalness:.57})
 const smoke=tint(0x100e18),frame=tint(0x282536),alloy=tint(0x535263)
 const beacon=tint(0xff2412,4.6),window=tint(0xffac64,2.18),ice=tint(0x80cfff,1.6)
 const runs=[far,middle,near]
 for(let k=0;k<3;k++){
  let x=-6
  while(x<6){
   const width=.055+.045*k+rnd()*.22,z=-2.7+k*.84
   const y=-.54-k*.19+rnd()*(.46+.48*Math.abs(Math.sin(x*.64+.5)))+.045*Math.sin(x*4)
   const building=w.group(root,x,0,z)
   block(building,runs[k],0,y*.5-.79,0,width,y+1.58,.128)
   block(building,runs[k],0,y,0,width*.6,.038+.15*rnd(),.08)
   block(building,k===0?rim:middle,x<-.9?width*.486:-width*.486,y-.155,.07,.014,.312,.011)
   if(rnd()>.42){
    const h=rnd()*.27+.09
    block(building,runs[k],0,y+h/2,0,.013,h,.055)
    if(rnd()>.51)block(building,beacon,0,y+h,0,.024,.022,.026)
   }
   for(let j=0;j<9;j++){
    if(rnd()<.44)continue
    block(building,k===0?rim:rnd()>.69?window:beacon,(rnd()-.5)*width*.75,y-.055-j*.074,.07,.018+rnd()*.045,.013,.014)
   }
   x+=width*.89
  }
 }
 // The foundry stacks cluster towards the edge. Narrow service floors and
 // cantilevered docks give the few high towers a readable scale.
 for(const [x,h,slope] of [[-4.45,.24,-.1],[-3.32,.86,.056],[-2.92,.38,.056],[-2.32,.06,-.17],[.55,.18,-.065],[1.18,.62,-.02],[1.76,1.18,-.09],[2.19,.71,-.09],[3.03,.33,.078],[4.1,.47,-.14]]){
  const g=w.group(root,x,-1.3,.065),H=h+1.3
  g.rotation.z=slope
  plate(g,smoke,.14,.31,[[-.244,0],[-.204,H*.69],[-.123,H*.79],[-.11,H-.115],[.031,H],[.096,H*.75],[.19,H*.62],[.249,0]],.006)
  block(g,frame,.071,H*.444,.156,.055,H*.84,.052)
  block(g,alloy,-.104,H*.61,.177,.021,H*.42,.023)
  block(g,beacon,-.073,H*.719,.18,.021,H*.279,.018)
  block(g,smoke,-.059,H,.116,.014,.42,.029)
  block(g,beacon,-.059,H+.21,.117,.026,.024,.025)
  for(let j=0;j<11;j++){
   const a=H*(.2+j*.05)
   block(g,j%4?frame:steel,0,a,.215,.415-j*.009,.044,.138)
   block(g,j%5?rim:ice,.067,a,.296,.043+rnd()*.065,.013,.014)
   if(j%3===0)block(g,window,-.118,a,.293,.026,.018,.016)
  }
  for(let j=0;j<3;j++){
   const px=.158+j*.059
   block(g,j===1?frame:smoke,px,H*.293,.277,.061,H*(.69-j*.135),.078)
   block(g,j===0?rim:alloy,px,H*.42,.323,.009,H*(.36-j*.126),.015)
  }
 }
 // Broken elevated rail over the open valley, with drooping power lines.
 for(const s of [-1,1]){
  const g=w.group(root,-.7,-.49,.72);g.scale.x=s;g.rotation.z=s>0?-.038:-.111
  const gap=s>0?1.37:.53
  for(let i=0;i<3;i++){
   const y=.11*i
   w.tube([[gap+.08,.006,.01],[1.75,-.15+y,0],[2.54,.21+y,.0],[3.27,-.012+y,0],[4.62,.23,.02]],.008,smoke,g)
  }
  block(g,smoke,2.6+gap/2,0,0,5.2-gap,.091,.125)
  block(g,rim,2.6+gap/2,.052,.013,5.2-gap,.009,.124)
  for(let x=gap;x<5;x+=.22){
   bar(g,smoke,[x,-.021,0],[x+.12,-.154,0],.019)
   bar(g,smoke,[x+.12,-.154,0],[x+.22,-.021,0],.019)
   block(g,smoke,x,-.158,0,.235,.025,.064)
   block(g,rnd()>.67?ice:beacon,x,.073,0,.028,.019,.041)
  }
  for(let x=gap+.3;x<5;x+=.86){
   block(g,smoke,x,-.5,0,.109,1,.089)
   bar(g,smoke,[x,-.53,0],[x+.25,-.109,0],.043)
  }
 }
 for(let i=0;i<80;i++){
  const x=10*rnd()-5
  block(root,smoke,x,-1.36,.93,.28,.32+.5*rnd()+Math.abs(x)*.121,.21,(rnd()-.5)*.4)
 }
 const ships=Array.from({length:3},(_,i)=>{
  const jet=w.group(root,0,0,i===0?1.11:.66)
  jet.scale.setScalar(i===0?1:i===1?.55:.31)
  plate(jet,smoke,.013,.14,[[-.46,0],[-.16,.065],[-.021,.126],[.14,.12],[.208,.22],[.258,.218],[.223,.06],[.33,.022],[.188,-.075],[-.11,-.046]],.007)
  plate(jet,frame,.056,.061,[[-.28,-.019],[.05,.05],[.33,.106],[.153,-.044],[.012,-.081]],.009)
  block(jet,ice,-.17,.053,.028,.105,.016,.031,.2)
  block(jet,beacon,.214,.014,.066,.154,.032,.028)
  block(jet,rim,.372,.014,.063,.19,.008,.014)
  return jet
 })
 w.motes(85,{box:[9,2.14,1],center:[0,-.31,1.41],color:0xff5517,power:3.65,size:.017,flow:[.155,.176,0]})
 assemble(root,...ships)
 return (t:number)=>{
  clock.value=t
  for(const [i,jet] of ships.entries()){
   // Keep the formation intact over the eclipse and wrap only beyond the print.
   jet.position.x=6.6-((t*.465+6.67)%15)+i*.91
   jet.position.y=.204+.091*Math.sin(t*.71+i*.19)+i*.248
   jet.rotation.z=.052*Math.cos(t*.62+i*.27)
   jet.rotation.y=.15+.19*Math.sin(t*.31+i)
  }
 }
}
