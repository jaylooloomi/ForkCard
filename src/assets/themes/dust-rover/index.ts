import type {ThemeAsset} from '../../contract'
import {createWorld,type World,type Look} from '../../kit/world.ts'
import {assemble,machine} from '../../machine.ts'

const sky:Look={
 sky:{top:0x72bfee,horizon:0xffdbad,ground:0x865333,power:1.17},ambient:1.04,
 sun:{dir:[-3.3,4,2.9],color:0xffebba,power:4.3,area:5.1},
 camera:{pos:[0,3.66,12.8],target:[0,2.52,0],fov:24.4,drift:.41},
 bloom:.46,bloomThreshold:1.45,exposure:1.03,
 print:{keep:[15,18],air:0,patch:[.565,.48,.54,.66]}
}
function salvage(w:World,back:boolean){
 const {block,disc,bar,plate}=machine(w)
 const hull=w.mat(0xe38913,{roughness:.56,metalness:.27,grain:'metal',grainDepth:.55})
 const stripe=w.mat(0xffe7ba,{roughness:.57,metalness:.25})
 const rust=w.mat(0x813719,{roughness:.7,metalness:.34})
 const shoe=w.mat(0x302924,{grain:'leather',roughness:.67})
 const coal=w.mat(0x202831,{metalness:.68,roughness:.32})
 const alloy=w.mat(0x8d9594,{metalness:.84,roughness:.24})
 const wire=w.mat(0x973721,{roughness:.4})
 const blue=w.mat(0x176971,{metalness:.43,roughness:.36})
 const glass=w.mat(0x072138,{metalness:.64,roughness:.14,clearcoat:1})
 const iris=w.mat(0x35caff,{glow:2.05}),glint=w.mat(0xfff4cd,{glow:2.15})
 const leaf=w.mat(0x7caf28,{roughness:.48}),green=w.mat(0x386332)
 const earth=w.mat(0x956043,{grain:'soil'}),dust=w.mat(0xd6a075,{grain:'soil'})
 const root=w.group(),body=w.group(root,-.102,0,0),eye=w.group(body,0,3.53,0)
 const lens=w.group(eye,0,0,.63),tool=w.group(body,-1.16,1.52,.4)
 const wheels=w.group(body,0,.61,0)
 const aerial=w.group(eye,.69,.49,-.22)
 const sprout=w.group(tool,-.37,.46,.39)
 function plant(g:typeof body){
  w.cyl(.255,.19,.36,blue,[0,.02,0],g)
  for(const y of [-.134,.156,.208])w.cyl(.26,.262,.026,alloy,[0,y,0],g)
  w.cyl(.24,.24,.025,earth,[0,.217,0],g)
  w.tube([[0,.224,0],[.04,.43,0],[-.04,.66,0],[-.01,.89,0]],.021,green,g)
  for(let i=0;i<4;i++){
   const s=i%2?1:-1
   const blade=w.ball(.21,i===1?green:leaf,[s*.137,.49+.145*i,.036],g,14)
   blade.scale.set(.97,.235,.51);blade.rotation.set(.48,.17*s,s*(.44+i*.112))
  }
 }
 if(back){
  body.scale.setScalar(.42);body.position.set(1.15,.015,.22)
  // Solar charging station and an improvised garden at the end of the shift.
  for(let i=0;i<6;i++){
   const pot=w.group(root,-3.86+i*.64,.22,.5+Math.cos(i)*.4)
   pot.scale.setScalar(.81+.24*Math.sin(i*2));plant(pot)
  }
  for(const x of [-2.58,3.13]){
   const mast=w.group(root,x,0,-.69)
   bar(mast,alloy,[0,0,0],[0,1.46,0],.066)
   const solar=w.group(mast,0,1.32,0);solar.rotation.set(-.6,x>0?-.42:.31,.09)
   block(solar,alloy,0,0,0,2.46,.99,.092)
   for(let i=0;i<8;i++)for(let j=0;j<3;j++)
    block(solar,glass,-1.056+i*.302,-.316+j*.316,.055,.286,.291,.034)
   w.tube([[0,1.16,0],[.54,.57,.08],[.23,.1,.18],[1.03,.02,.24]],.024,wire,mast)
  }
  for(let i=0;i<11;i++){
   const x=-4.3+i*.86
   block(root,i%3?rust:blue,x,.18,-1.2,.79,.37,.72)
   for(let j=0;j<6;j++)block(root,alloy,x-.27+j*.106,.18,-.83,.031,.26,.045)
  }
 }
 // Independent suspension with deep, alternating tread blocks.
 for(const s of [-1,1]){
  const tire=w.group(wheels,s*.79,0,0);tire.rotation.y=s*Math.PI/2
  disc(tire,shoe,.545,.49,[0,0,0])
  for(let i=0;i<22;i++){
   const a=i*Math.PI/11
   const tread=block(tire,shoe,.554*Math.sin(a),.554*Math.cos(a),0,.113,.105,.53,-a)
   tread.rotateY(i%2?.09:-.09)
  }
  for(const [r,d,m] of [[.421,.25,alloy],[.357,.28,hull],[.245,.3,coal],[.153,.32,alloy],[.092,.35,blue]] as const)
   disc(tire,m,r,.058,[0,0,d])
  for(let i=0;i<8;i++)disc(tire,coal,.032,.09,[.293*Math.sin(i*.7854),.293*Math.cos(i*.7854),.3],6)
  bar(body,coal,[s*.53,.61,0],[s*.44,1.33,.02],.131)
  bar(body,alloy,[s*.47,.64,.27],[s*.32,1.22,.28],.065)
 }
 w.box(1.14,.53,1.09,coal,[0,.667,0],body,.122)
 w.box(1.72,1.25,1.21,hull,[0,1.654,0],body,.155)
 w.box(1.84,.206,1.32,coal,[0,1.121,0],body)
 w.box(1.74,.13,1.25,alloy,[0,2.24,0],body)
 w.box(1.55,.08,1.07,hull,[0,2.337,0],body)
 for(const y of [1.34,1.394])block(body,stripe,0,y,.61,1.56,.036,.016)
 w.box(.718,.55,.089,coal,[-.28,1.83,.624],body)
 for(let i=0;i<6;i++)block(body,i===0?rust:alloy,-.28,1.642+i*.076,.69,.59,.03,.062)
 block(body,blue,.39,1.81,.638,.417,.506,.066)
 for(let i=0;i<3;i++)block(body,i===0?iris:stripe,.39,1.67+i*.145,.68,.24,.049,.036)
 for(const x of [-.712,.712])for(const y of [1.48,2.072])disc(body,alloy,.039,.051,[x,y,.616],6)
 for(let i=0;i<64;i++){
  const x=w.rand()*1.47-.735
  block(body,i%4?rust:alloy,x,w.rand()*.83+1.31,.62,.011+w.rand()*.066,.008+w.rand()*.02,.008,w.rand()*.48)
 }
 // Exposed telescoping neck with a slack control cable.
 for(const s of [-1,1]){
  bar(body,coal,[s*.37,2.37,-.04],[s*.25,2.71,0],.135)
  bar(body,alloy,[s*.25,2.62,0],[s*.17,3.07,.033],.089)
  w.tube([[s*.41,2.38,0],[s*.72,2.71,-.09],[s*.6,3.03,-.17],[s*.31,3.28,-.18]],.045,s>0?wire:coal,body)
  const hinge=w.group(body,s*.893,1.932,0)
  hinge.rotation.y=s*1.57
  disc(hinge,coal,.261,.192,[0,0,0]);disc(hinge,alloy,.18,.08,[0,0,.128])
  disc(hinge,blue,.11,.09,[0,0,.175],8)
 }
 // A single large objective under a sun visor, with a separate rangefinder.
 w.box(1.86,1.24,1.05,hull,[0,0,0],eye,.275)
 w.box(1.96,.138,1.33,hull,[0,.56,.115],eye,.066)
 w.box(1.84,.059,1.21,stripe,[0,.49,.108],eye,.023)
 for(const x of [-.933,.933]){
  const cap=w.group(eye,x,0,0);cap.rotation.y=Math.sign(x)*1.57
  disc(cap,coal,.358,.098,[0,0,0]);disc(cap,blue,.287,.117,[0,0,0])
  disc(cap,alloy,.179,.144,[0,0,0],8)
 }
 for(const [r,z,m] of [[.61,-.108,coal],[.56,-.021,alloy],[.518,.026,coal],[.467,.078,blue],[.443,.108,glass]] as const)
  disc(lens,m,r,.106,[0,0,z],48)
 for(let i=0;i<28;i++){
  const a=i*Math.PI/14
  block(lens,i%7?alloy:hull,.492*Math.sin(a),.492*Math.cos(a),.096,.022,.056,.046,-a)
 }
 w.torus(.309,.023,iris,[0,0,.169],lens)
 w.ball(.282,glass,[0,0,.175],lens).scale.z=.49
 w.ball(.077,glint,[-.123,.134,.284],lens,14)
 w.ball(.033,iris,[.135,-.132,.289],lens,12)
 disc(eye,coal,.124,.122,[.688,-.194,.513])
 disc(eye,glint,.067,.052,[.688,-.194,.577])
 for(let i=0;i<26;i++)block(eye,rust,w.rand()*1.74-.87,.55+w.rand()*.087,.783,.02+w.rand()*.067,.013,.007,.2)
 w.cyl(.08,.099,.22,coal,[0,.17,0],aerial)
 w.cyl(.015,.031,.68,alloy,[0,.49,0],aerial)
 w.ball(.075,wire,[0,.85,0],aerial,12)
 bar(body,coal,[-.93,1.89,.02],[-1.16,1.52,.4],.123)
 bar(tool,alloy,[0,0,0],[-.37,.169,.39],.096)
 w.ball(.174,coal,[0,0,0],tool,12)
 w.box(.694,.128,.57,coal,[-.37,.229,.39],tool)
 for(let i=0;i<3;i++)w.box(.107,.231,.138,alloy,[-.55+i*.18,.33,.615],tool,.024)
 plant(sprout)
 bar(body,coal,[.9,1.92,0],[1.22,1.362,.18],.113)
 bar(body,alloy,[1.21,1.43,.166],[1.19,.916,.36],.088)
 w.ball(.18,blue,[1.22,1.36,.19],body,14)
 for(let i=0;i<3;i++){
  block(body,coal,.883,1.42+i*.133,.056,.066,.078,.67)
  block(body,stripe,.919,1.42+i*.133,.06,.023,.025,.56)
 }
 for(let i=0;i<5;i++){
  const cable=w.group(body,.32,2.49+i*.098,-.06)
  cable.rotation.z=.29;w.cyl(.128,.128,.045,i%2?rust:alloy,[0,0,0],cable,16)
 }
 for(const x of [-.515,.515])block(body,alloy,x,.623,.555,.07,.35,.044)
 for(let i=0;i<8;i++)block(body,alloy,-.376+.106*i,.591,.558,.055,.178,.04,.24)
 for(let i=0;i<4;i++)block(eye,coal,-.708,.078-i*.067,.521,.157,.032,.039)
 const claw=w.group(body,1.194,.948,.36)
 for(const s of [-1,1]){
  const finger=w.group(claw);finger.scale.x=s
  plate(finger,coal,.09,.177,[[0,0],[.18,.04],[.274,-.238],[.109,-.44],[.145,-.22],[0,-.11]])
  disc(finger,alloy,.045,.049,[.119,-.064,.105],6)
 }
 // A small island of red soil with long shadows and fragments of scrap.
 w.ball(1,dust,[0,-.192,0],root).scale.set(back?5.08:2.04,.215,1.57)
 for(let i=0;i<54;i++){
  const x=(w.rand()-.5)*(back?9.7:3.85),z=(w.rand()-.5)*1.9
  const rock=w.ball(.024+w.rand()*.082,i%3?earth:rust,[x,-.034,z],root,7)
  rock.scale.set(1.4,.63,.92);rock.rotation.y=i
 }
 w.lamp(0xfcb465,9,[2.19,3.3,-1.42],5.4)
 w.motes(48,{color:0xffdf9f,box:[back?9:4,back?2:4,2],center:[0,back?1:2,0],flow:[.22,.16,0],size:.021,power:1.6})
 assemble(root,body,wheels,eye,lens,aerial,claw,tool,sprout)
 return (t:number)=>{
  const sway=Math.sin(t*1.29)
  body.rotation.y=-.456+.041*Math.sin(t*.73)
  body.position.z=(back?.22:0)+.055*sway*body.scale.x
  wheels.rotation.x=.091*sway
  eye.rotation.set(.14+.145*Math.sin(t*.96+.5),.116+.204*Math.sin(t*.87)+w.look.x*.31,.14+.087*Math.sin(t*1.04))
  aerial.rotation.z=-.23+.069*Math.sin(t*3)
  lens.rotation.z=.39*Math.sin(t*1.57)
  tool.rotation.z=-.16+.136*Math.sin(t*1.02);sprout.rotation.z=-tool.rotation.z
  claw.rotation.z=.12+.163*Math.sin(t*1.27)
 }
}
export default {
 kind:'theme',id:'dust-rover',title:'Dust Rover',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,sky,w=>salvage(w,false)):createWorld(ctx,{...sky,camera:{pos:[0,2.25,12],target:[0,1,0],fov:11.3,drift:.24},print:{keep:[15,18],air:0,patch:[.5,.45,.59,.68]}},w=>salvage(w,true))
} satisfies ThemeAsset
