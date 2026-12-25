import {eclipseCity} from './city.ts'
import type {ThemeAsset} from '../../contract'
import {createWorld,type World,type Look} from '../../kit/world.ts'
import {assemble,machine} from '../../machine.ts'

const look:Look={
 sky:{top:0xbcdfff,horizon:0x42608a,ground:0x241727,power:1.65},ambient:1.35,
 sun:{dir:[-4,4,2.4],color:0xeaf7ff,power:3.3,area:4.8},
 camera:{pos:[0,0,13],target:[0,0,0],fov:24.7,drift:.36},
 bloom:.76,bloomThreshold:1.18,exposure:1.16,contrast:1.04,
 print:{keep:[15,17],air:0,patch:[.58,.51,.6,.61]}
}
function foundry(w:World){
 const {plate,disc,bar,block}=machine(w)
 const iron=w.mat(0x212530,{metalness:.78,roughness:.3,grain:'metal',grainDepth:.18})
 const steel=w.mat(0x677281,{metalness:.84,roughness:.26,clearcoat:.35})
 const edge=w.mat(0xb3bfcd,{metalness:.88,roughness:.19})
 const voids=w.mat(0x080a10,{metalness:.45,roughness:.42})
 const crimson=w.mat(0xa80e17,{metalness:.58,roughness:.31})
 const ember=w.mat(0xff0802,{glow:3.6})
 const hot=w.mat(0xff4c20,{glow:8})
 const root=w.group(),torso=w.group(root,-.43,-1.94,0)
 const core=w.group(torso,0,0,1.03),wheel=w.group(core)
 const arc=w.group(root,-.16,.68,-1.2)
 const skull=w.group(root,-.32,.73,0)
 const jaw=w.group(skull)
 const radius=1.96
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  w.torus(radius,.038,iron,[0,0,0],arc,.47).rotation.z=a
  w.torus(radius-.07,.021,i%3?ember:edge,[0,0,.02],arc,.43).rotation.z=a
  block(arc,steel,radius*Math.sin(a),radius*Math.cos(a),.03,.053,.17,.04,-a)
 }
 for(let i=0;i<72;i++){
  const a=i*Math.PI/36,r=radius+.06
  block(arc,i%3?steel:ember,r*Math.sin(a),r*Math.cos(a),0,.012,i%3?.05:.12,.024,-a)
 }
 // Counter-rotating ceramic shutters around a recessed plasma aperture.
 disc(core,voids,.645,.25,[0,0,-.05])
 for(const [r,m] of [[.64,steel],[.56,edge],[.495,ember],[.42,iron],[.32,crimson],[.23,hot]] as const)
  w.torus(r,.032,m,[0,0,.099],core)
 disc(core,ember,.216,.05,[0,0,.098])
 disc(core,hot,.12,.05,[0,0,.14])
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8
  block(wheel,steel,.38*Math.sin(a),.38*Math.cos(a),.145,.089,.21,.048,-a+.39)
  disc(core,voids,.028,.05,[.599*Math.sin(a),.599*Math.cos(a),.123],6)
 }
 // Armour on a pair of canted rails. The skull turns independently of the collar.
 w.ball(1.07,iron,[0,.18,-.08],skull).scale.set(.99,1.19,.94)
 w.ball(1.17,voids,[0,.4,-.26],torso).scale.set(1.75,1.16,.61)
 for(let i=0;i<7;i++)w.cyl(.55,.57,.134,i%2?iron:steel,[0,-.58-i*.134,-.07],root)
 for(const s of [-1,1]){
  const mount=w.group(torso);mount.scale.x=s
  for(let i=0;i<4;i++)w.tube([[.4-i*.06,1.53,.23],[.66+i*.105,1.18,.3],[1.15,.93-i*.1,.45],[1.53,.36,.5]],.065,i===1?crimson:steel,mount)
  plate(mount,iron,.53,.8,[[.08,.58],[.67,1.13],[1.73,1.43],[2.24,.9],[2.61,-.46],[1.18,-1.16],[.39,-.74]],.066)
  plate(mount,steel,.81,.25,[[.47,.53],[1.09,.88],[2.14,1.13],[1.74,.42],[.83,.04]],.038)
  plate(mount,iron,.95,.24,[[.62,.1],[1.77,.47],[2.03,.23],[1.3,-.52],[.53,-.56]],.046)
  plate(mount,ember,1.025,.02,[[.76,.12],[1.58,.388],[1.38,.24],[.79,.056]],.006)
  for(let i=0;i<5;i++){
   block(mount,steel,.19,.79+i*.102,.565,.42+i*.115,.048,.066,.28)
   block(mount,voids,.94+i*.13,-.132+i*.035,1.012,.057,.255,.039,-.49)
   disc(mount,edge,.035,.052,[1.135+i*.132,.48+.043*i,.865],6)
  }
  for(let i=0;i<4;i++){
   const p=w.group(mount,1.32+.24*i,.88-.17*i,-.43)
   p.rotation.y=-.19
   plate(p,i%2?iron:steel,.73,.6,[[-.21,.04],[.23,.96],[.34,.85],[.48,-.13],[.25,-.89],[-.08,-.3]],.032)
   block(p,i%2?edge:crimson,.15,.43,.77,.041,.47,.038,-.4)
  }
  const cheek=w.group(skull);cheek.scale.x=s
  const ear=w.group(cheek,1.01,.08,-.04);ear.rotation.y=1.27
  disc(ear,voids,.458,.16,[0,0,0]);disc(ear,steel,.36,.2,[0,0,0])
  w.torus(.28,.025,ember,[0,0,.11],ear)
  disc(ear,iron,.206,.23,[0,0,0],8)
  const face=w.group(cheek,0,0,1.07);face.rotation.y=.435
  plate(face,voids,-.016,.53,[[.005,.47],[.87,.72],[1.14,.26],[.87,-.55],[.21,-1.2],[.002,-1.18]],.038)
  // The eye is a slit cut under a heavy, overhanging brow.
  plate(face,crimson,.035,.076,[[.065,.09],[.91,.325],[.74,.013],[.22,-.09]])
  plate(face,ember,.072,.03,[[.12,.06],[.873,.27],[.65,.085],[.24,-.035]],.008)
  plate(face,hot,.085,.02,[[.185,.045],[.71,.204],[.58,.12],[.23,.007]],.004)
  const crown=w.group(face);crown.rotation.x=-.28
  plate(crown,steel,.212,.39,[[.026,.45],[.14,1.2],[.38,1.315],[.84,1.08],[1.13,.64],[.8,.52],[.31,.23]],.033)
  plate(crown,iron,.28,.25,[[.17,.79],[.34,1.23],[.67,1.08],[.91,.72],[.52,.54],[.32,.41]],.02)
  plate(face,edge,.195,.147,[[.02,.18],[.15,.11],[.93,.351],[1.11,.61],[.55,.45]],.016)
  plate(face,iron,.223,.19,[[.06,.24],[.41,.46],[1.25,.77],[.96,.43],[.21,.18]],.012)
  plate(face,iron,.053,.48,[[.84,.67],[1.38,1.63],[1.33,.49],[1.05,-.07],[.92,.23]],.022)
  plate(face,crimson,.094,.03,[[1,.62],[1.306,1.36],[1.16,.59]],.009)
  plate(face,steel,.14,.29,[[.89,.13],[1.14,.28],[1.07,-.13],[.48,-.69],[.27,-.12],[.57,-.04]],.023)
  plate(face,iron,.193,.11,[[.96,.075],[.87,-.14],[.52,-.488],[.42,-.19]],.013)
  for(let i=0;i<3;i++)block(face,i===0?ember:edge,.63+.072*i,-.20-i*.055,.22,.21,.019,.028,.69)
  const j=w.group(jaw,0,0,1.06);j.scale.x=s
  const half=w.group(j);half.rotation.y=.435
  plate(half,steel,.11,.44,[[.077,-1.174],[.48,-.85],[.91,-.42],[1.06,-.37],[.86,-.83],[.41,-1.21],[.18,-1.29]],.03)
  plate(half,iron,.19,.27,[[.02,-.28],[.26,-.42],[.44,-.79],[.24,-1.19],[.025,-1.26]],.028)
  for(let i=0;i<5;i++)block(half,i===1?ember:voids,.15,-.603-i*.098,.227,.205,.04,.035,.37)
  for(let i=0;i<3;i++)disc(face,voids,.04,.035,[[.89,.67,.27][i],[-.146,.575,.73][i],i===0?.18:.125],6)
 }
 plate(skull,iron,1.343,.54,[[0,1.14],[.19,.68],[.116,.18],[.21,-.22],[0,-.56],[-.21,-.22],[-.116,.18],[-.19,.68]],.026)
 plate(skull,ember,1.382,.02,[[0,.94],[.034,.64],[0,.28],[-.034,.64]],.006)
 w.lamp(0xff0c03,.68,[.05,.03,1.61],1.59,skull)
 w.lamp(0xff1307,22,[2.32,1.23,.92],5)
 w.lamp(0x90c8ff,2.7,[-2.8,.54,1.3],6)
 w.lamp(0xff2507,1.76,[0,.14,.64],2,core)
 w.motes(w.mobile?47:90,{color:0xff4520,power:3,box:[4,5,2.6],center:[0,0,.32],size:.024,flow:[.08,.38,0]})
 assemble(root,skull,jaw,torso,core,wheel,arc)
 return (t:number)=>{
  skull.rotation.set(.084+.052*Math.sin(t*1.17),-.32+.119*Math.sin(t*.83)+w.look.x*.23,-.065+.03*Math.sin(t*.57))
  jaw.position.y=-.024-.034*Math.sin(t*1.21)**4
  arc.rotation.z=.063*t;wheel.rotation.z=-t*.83
  torso.rotation.y=-.145+.042*Math.sin(t*.73)
  torso.position.y=-1.94+.044*Math.sin(t*1.16)
  hot.emissiveIntensity=6+3*Math.sin(t*2.84)**4
 }
}
export default {
 kind:'theme',id:'red-core',title:'Red Core',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,look,foundry):createWorld(ctx,{...look,camera:{...look.camera,fov:10.4,drift:.19},print:{keep:[17,19],air:0,patch:[.5,.43,.58,.66]}},eclipseCity)
} satisfies ThemeAsset
