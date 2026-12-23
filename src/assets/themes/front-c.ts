import * as T from 'three'
import type { ArtworkContext, ArtworkInstance, AssetFrame } from '../contract'

type Move=(time:number)=>void
type Model=(s:Stage)=>void
class Stage {
  readonly group=new T.Group()
  readonly moves:Move[]=[]
  readonly mats=new Map<string,T.MeshStandardMaterial>()
  readonly n:number
  constructor(ctx:ArtworkContext){this.n=ctx.mobile?12:20}
  material(c:number,m=0,r=.55){let key=c+':'+m+':'+r;let mat=this.mats.get(key);if(!mat){mat=new T.MeshStandardMaterial({color:c,metalness:m,roughness:r});this.mats.set(key,mat)}return mat}
  part(name:string,x=0,y=0,z=0,parent=this.group){let g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g}
  mesh(name:string,g:T.BufferGeometry,c:number,x=0,y=0,z=0,p=this.group,m=0,r=.55){let a=new T.Mesh(g,this.material(c,m,r));a.name=name;a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;p.add(a);return a}
  box(name:string,c:number,x:number,y:number,z:number,w:number,h:number,d:number,p=this.group,m=0){return this.mesh(name,new T.BoxGeometry(w,h,d),c,x,y,z,p,m)}
  ball(name:string,c:number,x:number,y:number,z:number,w:number,h:number,d:number,p=this.group,m=0){let a=this.mesh(name,new T.SphereGeometry(1,this.n,Math.max(8,this.n/2)),c,x,y,z,p,m);a.scale.set(w,h,d);return a}
  tube(name:string,c:number,x:number,y:number,z:number,top:number,bottom:number,h:number,p=this.group,m=0){return this.mesh(name,new T.CylinderGeometry(top,bottom,h,this.n),c,x,y,z,p,m)}
  ring(name:string,c:number,x:number,y:number,z:number,r:number,t:number,p=this.group,m=0){return this.mesh(name,new T.TorusGeometry(r,t,8,this.n*2),c,x,y,z,p,m)}
  line(name:string,c:number,a:T.Vector3,b:T.Vector3,r:number,p=this.group,m=0){let dir=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);let o=this.tube(name,c,mid.x,mid.y,mid.z,r,r,dir.length(),p,m);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o}
  shape(name:string,c:number,points:number[][],z:number,depth:number,p=this.group,m=0){let s=new T.Shape();s.moveTo(points[0]![0]!,points[0]![1]!);for(let q of points.slice(1))s.lineTo(q[0]!,q[1]!);s.closePath();return this.mesh(name,new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:8}),c,0,0,z,p,m)}
  base(c:number,y=-1.85){this.box('display-plinth',c,0,y,-.08,2.55,.19,.75)}
  animate(f:Move){this.moves.push(f)}
}
const V=(x:number,y:number,z=0)=>new T.Vector3(x,y,z)
const gold=0xcda257, ivory=0xf4dec1, dark=0x273639, wood=0x9e6843, green=0x4f8966, red=0xc55a48
const models:Record<string,Model>={
'art-deco':s=>{
  s.base(dark);let f=s.part('brass-gramophone',0,-.55,.15)
  s.box('lacquer-cabinet',dark,0,-.55,0,1.95,1.10,.68,f)
  for(let i=0;i<4;i++)s.box('fluted-brass-'+i,gold,(i-1.5)*.40,-.55,.38,.075,.82,.08,f,.7)
  let platter=s.part('turntable',0,.04,.05,f);s.tube('vinyl-disc',0x202729,0,0,0,.68,.68,.055,platter);s.tube('label',red,0,.035,0,.18,.18,.02,platter)
  for(let i=0;i<3;i++){let r=s.ring('groove-'+i,0x5c615e,0,.035,0,.30+i*.13,.008,platter);r.rotation.x=Math.PI/2}
  let horn=s.part('flared-horn',.50,.89,.12);s.line('curved-neck',gold,V(.49,-.65,.05),V(.08,.19,.02),.09,horn,.8);let tr=s.mesh('sculpted-horn',new T.LatheGeometry([new T.Vector2(.08,-.15),new T.Vector2(.17,.22),new T.Vector2(.37,.42),new T.Vector2(.66,.64),new T.Vector2(.76,.72)],s.n),gold,0,.20,0,horn,.8);tr.rotation.z=-.50;s.ring('horn-rim',ivory,.37,.89,0,.70,.045,horn,.65).rotation.x=Math.PI/2
  s.animate(t=>{platter.rotation.y=t*.62;horn.rotation.z=.025*Math.sin(t*.8)})
},
'bakery':s=>{
  s.base(wood);let basket=s.part('bread-basket',0,-.65,.10)
  s.tube('wicker-bowl',0xb58b5b,0,-.55,0,1.13,.76,.60,basket)
  for(let i=0;i<6;i++){let r=s.ring('wicker-weave-'+i,0x805731,0,-.8+i*.09,0,.80+i*.055,.035,basket);r.rotation.x=Math.PI/2}
  const loaves=[[-.48,.04,-.08],[.48,.16,.04],[0,.66,-.25]]
  loaves.forEach(([x,y,z],i)=>{let l=s.part('rustic-loaf-'+i,x!,y!,z!,basket);l.rotation.z=(i-1)*.30;s.ball('bread',0xd18b44,0,0,0,.38,.92,.29,l);for(let j=0;j<3;j++){let a=s.box('score-'+j,ivory,0,-.33+j*.33,.24,.43,.055,.055,l);a.rotation.z=.38}})
  let steam=s.part('oven-aroma',0,.93,.2,basket);for(let j=0;j<3;j++)s.ball('aroma-'+j,ivory,(j-1)*.16,.15+j*.14,0,.10,.19,.06,steam)
  s.animate(t=>{steam.position.y=.93+.09*Math.sin(t*1.3);steam.rotation.z=.14*Math.sin(t*.7)})
},
'ceramics':s=>{
  s.base(wood);let wheel=s.part('potters-wheel',0,-1.42,.04)
  s.tube('turntable',dark,0,0,0,1.04,1.04,.16,wheel,.35)
  let vase=s.mesh('hand-thrown-vessel',new T.LatheGeometry([new T.Vector2(.6,0),new T.Vector2(.87,.25),new T.Vector2(.92,.75),new T.Vector2(.74,1.34),new T.Vector2(.38,1.72),new T.Vector2(.47,1.83),new T.Vector2(.36,1.83),new T.Vector2(.29,1.72),new T.Vector2(.67,1.34),new T.Vector2(.81,.75),new T.Vector2(.75,.25),new T.Vector2(.5,.10)],s.n),0x6eabc0,0,.13,0,wheel)
  for(let j=0;j<7;j++){let r=s.ring('glaze-band-'+j,j%2?0xe0b371:ivory,0,.43+j*.15,0,.78+.09*Math.sin(j*.55),.016,wheel);r.rotation.x=Math.PI/2}
  const tool=s.part('shaping-loop',.88,-.40,.45);s.line('wood-handle',wood,V(0,-.75),V(.33,.20),.065,tool);s.ring('wire-loop',gold,.37,.38,0,.15,.022,tool,.8)
  s.animate(t=>{wheel.rotation.y=t*.85;tool.rotation.z=.1*Math.sin(t*.72)})
},
'chef':s=>{
  s.base(dark);let pan=s.part('saute-pan',0,-.75,.18)
  s.tube('copper-pan',0xab5d3a,0,0,0,1.02,.84,.28,pan,.57)
  s.line('handle',dark,V(.90,.04,.06),V(1.37,.13,.4),.12,pan)
  s.tube('pan-interior',0x343735,0,.15,0,.94,.94,.05,pan)
  let toss=s.part('vegetables',0,.35,0,pan)
  for(let i=0;i<7;i++){let a=i*Math.PI*2/7;s.ball('vegetable-'+i,[red,green,0xe0a542][i%3]!,Math.cos(a)*.64,.06+(i%3)*.12,Math.sin(a)*.42,.18,.13,.15,toss)}
  let spat=s.part('steel-spatula',-.88,.55,.40);s.line('spatula-shaft',0xaeb5b5,V(0,-.75),V(.15,.50),.045,spat,.8);s.box('slotted-spatula',0xbec6c5,.15,.61,0,.33,.53,.07,spat,.6)
  s.animate(t=>{pan.rotation.z=.06*Math.sin(t*1.45);toss.position.y=.35+.20*Math.abs(Math.sin(t*1.45));toss.rotation.y=t*.70;spat.rotation.z=.10*Math.cos(t*1.45)})
},
'coffee':s=>{
  s.base(wood);let machine=s.part('pour-over-station',0,-.25)
  s.line('brass-stand',gold,V(-.82,-1.25),V(-.82,1.5),.08,machine,.7);s.line('stand-arm',gold,V(-.82,1.48),V(.60,1.48),.075,machine,.7)
  let filter=s.mesh('ribbed-ceramic-dripper',new T.LatheGeometry([new T.Vector2(.18,.0),new T.Vector2(.61,.85),new T.Vector2(.72,1.0),new T.Vector2(.63,1.0),new T.Vector2(.14,.05)],s.n),ivory,.14,.54,.10,machine)
  for(let i=0;i<10;i++){let a=i*Math.PI/5;s.line('dripper-rib-'+i,0xcdbba0,V(.14+.19*Math.cos(a),.56,.1+.19*Math.sin(a)),V(.14+.66*Math.cos(a),1.50,.1+.66*Math.sin(a)),.025,machine)}
  s.tube('coffee-cup',0x8ab1a9,.14,-.60,.12,.59,.46,.7,machine);s.ring('cup-handle',0x8ab1a9,.70,-.59,.12,.29,.07,machine);s.tube('coffee-surface',0x4c2a1b,.14,-.24,.12,.51,.51,.035,machine)
  let drop=s.ball('coffee-drop',0x68402c,.14,.36,.12,.075,.12,.075,machine);s.animate(t=>{drop.position.y=.43-.67*((t*.72)%1+1)%1;filter.rotation.y=.04*Math.sin(t*.7)})
},
'craft':s=>{
  s.base(wood);let frame=s.part('embroidery-hoop',0,.35,.15)
  s.ring('outer-wood-hoop',wood,0,0,0,1.11,.095,frame);s.ring('inner-brass-hoop',gold,0,0,.055,1.02,.045,frame,.4)
  s.mesh('woven-cloth',new T.CircleGeometry(1.01,s.n*2),ivory,0,0,-.02,frame)
  for(let j=0;j<8;j++){let a=j*Math.PI/4;s.ball('stitched-petal-'+j,red,.49*Math.cos(a),.49*Math.sin(a),.09,.31,.13,.055,frame).rotation.z=a}
  s.ball('flower-knot',gold,0,0,.12,.18,.18,.09,frame)
  let needle=s.part('threaded-needle',.74,-.77,.24);s.line('steel-needle',0xbcc3c2,V(-.32,-.56),V(.40,.56),.025,needle,.85);s.ring('thread-loop',red,.35,.5,.05,.17,.018,needle)
  s.animate(t=>{needle.position.y=-.77+.13*Math.sin(t*1.4);needle.rotation.z=.10*Math.sin(t*1.4);frame.rotation.y=.04*Math.sin(t*.72)})
},
'dinosaurs':s=>{
  s.base(0x776548);let fossil=s.part('fossil-skeleton',0,.05,.18)
  const vertebrae=[[-.9,-.35],[-.62,-.12],[-.33,.09],[0,.19],[.31,.32],[.55,.57],[.76,.84]]
  vertebrae.forEach(([x,y],i)=>{s.ball('vertebra-'+i,ivory,x!,y!,0,.17,.15,.14,fossil);if(i>0&&i<5){for(const k of [-1,1]){let r=s.ring('rib-'+i+'-'+k,ivory,x!,y!-.08,k*.14,.38,.035,fossil);r.rotation.y=Math.PI/2+k*.32}}})
  s.ball('skull',ivory,.83,1.04,.02,.39,.30,.23,fossil);s.ball('eye-socket',dark,.91,1.10,.22,.10,.10,.045,fossil)
  let jaw=s.part('hinged-jaw',.65,.94,.02,fossil);s.box('lower-mandible',ivory,.30,-.14,.04,.53,.10,.22,jaw);for(let i=0;i<5;i++)s.tube('tooth-'+i,ivory,.10+i*.09,-.04,.12,0,.025,.10,jaw)
  for(let k of [-1,1]){s.line('leg-'+k,ivory,V(-.27,.08,k*.20),V(-.42,-.62,k*.30),.09,fossil);s.line('shin-'+k,ivory,V(-.42,-.62,k*.30),V(-.20,-1.1,k*.30),.075,fossil);s.box('toe-'+k,ivory,-.02,-1.10,k*.30,.36,.08,.17,fossil)}
  s.line('museum-support',dark,V(0,-1.42,-.2),V(0,.12,-.2),.035)
  s.animate(t=>{jaw.rotation.z=-.12-.08*Math.sin(t*.9);fossil.rotation.y=.055*Math.sin(t*.6)})
},
'fashion':s=>{
  s.base(wood);let form=s.part('couture-mannequin',0,.12,.10)
  s.tube('stand',gold,0,-1.20,0,.05,.05,.68,form,.65)
  s.ball('bodice',0xbd586c,0,.53,0,.38,.65,.23,form)
  let skirt=s.mesh('pleated-skirt',new T.ConeGeometry(.94,1.62,s.n*2,1,true),0x6d7f9d,0,-.49,0,form);skirt.rotation.z=Math.PI
  for(let i=0;i<12;i++){let a=i*Math.PI/6;let r=s.line('pleat-'+i,0x96a5b8,V(.27*Math.cos(a),.26,.27*Math.sin(a)),V(.94*Math.cos(a),-1.28,.94*Math.sin(a)),.025,form);r.castShadow=true}
  s.ring('waist-belt',gold,0,.28,0,.37,.055,form,.55).rotation.x=Math.PI/2
  s.ball('neck',ivory,0,1.04,0,.17,.24,.15,form);s.tube('dress-cap',wood,0,1.32,0,.23,.23,.18,form)
  let ribbon=s.part('silk-ribbon',.37,.22,.18,form);s.ball('ribbon-left',red,-.14,0,0,.23,.10,.07,ribbon);s.ball('ribbon-right',red,.14,0,0,.23,.10,.07,ribbon);s.box('ribbon-tail',red,.12,-.28,0,.14,.49,.055,ribbon)
  s.animate(t=>{form.rotation.y=.18*Math.sin(t*.62);ribbon.rotation.z=.10*Math.sin(t*1.4)})
},
'florist':s=>{
  s.base(wood);let vase=s.part('bouquet-vase',0,-1.36,.12)
  s.mesh('glass-vase',new T.LatheGeometry([new T.Vector2(.43,0),new T.Vector2(.58,.30),new T.Vector2(.46,.80),new T.Vector2(.33,1.05),new T.Vector2(.40,1.10),new T.Vector2(.32,1.10),new T.Vector2(.27,1.04),new T.Vector2(.39,.80)],s.n),0x9cbeb9,0,0,0,vase)
  for(let i=0;i<5;i++){let x=(i-2)*.43,y=.9+(i%2)*.35;let stem=s.part('flower-stem-'+i,0,0,.15);s.line('stem',green,V(0,-.48),V(x,y),.045,stem);s.ball('leaf',green,x*.5,y*.3,.06,.26,.11,.045,stem).rotation.z=i%2?.55:-.55
    const f=s.part('blossom-'+i,x,y,.02,stem);for(let k=0;k<6;k++){let a=k*Math.PI/3;s.ball('petal-'+k,[red,0xe8ae61,0xb185bb][i%3]!,.27*Math.cos(a),.27*Math.sin(a),0,.20,.13,.06,f).rotation.z=a} s.ball('pollen',gold,0,0,.055,.14,.14,.07,f)
    s.animate(t=>{stem.rotation.z=.04*Math.sin(t*.85+i*.6)})
  }
},
'forest':s=>{
  s.base(0x536044);let tree=s.part('ancient-tree',0,-1.62,-.04)
  s.tube('trunk',wood,0,.92,0,.24,.38,1.8,tree)
  for(let i=0;i<5;i++){let a=i*Math.PI*2/5;s.line('branch-'+i,wood,V(0,1.0),V(.74*Math.cos(a),1.73,.45*Math.sin(a)),.09,tree);s.ball('canopy-'+i,0x416f48,.68*Math.cos(a),1.9,.48*Math.sin(a),.64,.58,.36,tree)}
  s.ball('crown',green,0,2.40,0,.76,.66,.46,tree)
  for(let j=0;j<3;j++){let x=(j-1)*.88;s.tube('mushroom-stem-'+j,ivory,x,-1.39,.45,.055,.075,.26);s.ball('mushroom-cap-'+j,red,x,-1.25,.45,.20,.11,.17)}
  let bird=s.part('forest-songbird',.60,.25,.58);s.ball('body',0x5288a5,0,0,0,.22,.15,.11,bird);s.ball('head',0x598ea9,.18,.10,0,.13,.12,.11,bird);s.shape('beak',gold,[[.28,.14],[.45,.09],[.28,.04]],.01,.04,bird);let wing=s.ball('wing',ivory,-.04,.03,.09,.17,.095,.05,bird)
  s.animate(t=>{bird.position.y=.25+.07*Math.sin(t*1.6);wing.rotation.z=.27*Math.sin(t*3);tree.rotation.z=.018*Math.sin(t*.55)})
},
'gardening':s=>{
  s.base(wood);let pot=s.part('terracotta-planter',0,-1.32,.06)
  s.tube('pot-body',0xbb7958,0,.22,0,.68,.46,.78,pot);s.ring('pot-rim',0xd0946c,0,.63,0,.68,.09,pot).rotation.x=Math.PI/2;s.tube('soil',0x514337,0,.62,0,.58,.58,.06,pot)
  let plant=s.part('growing-herbs',0,.63,0,pot)
  for(let i=0;i<6;i++){let a=i*Math.PI/3;let x=Math.cos(a)*.67,z=Math.sin(a)*.40,y=1.0+(i%3)*.33;s.line('stem-'+i,green,V(0,0),V(x,y,z),.032,plant);for(let k of [-1,1]){let leaf=s.ball('leaf-'+i+'-'+k,0x78a66b,x*.82+k*.18,y*.75,z,.31,.12,.08,plant);leaf.rotation.z=k*.57}}
  let can=s.part('watering-can',.78,-.57,.32);s.ball('water-can-body',0x87b1b7,0,0,0,.43,.43,.28,can);s.ring('carrying-handle',0x87b1b7,.35,.07,0,.30,.055,can);s.line('pouring-spout',0x87b1b7,V(-.35,.02),V(-.75,.55),.07,can);let drop=s.ball('watering-drop',0x69afd1,-.05,.30,.45,.06,.09,.05)
  s.animate(t=>{can.rotation.z=.1+.09*Math.sin(t*1.1);drop.position.y=.30-.48*(((t*.65)%1+1)%1);plant.rotation.z=.025*Math.sin(t*.85)})
},
'japanese-zen':s=>{
  s.base(0xb8a38c);let tray=s.part('kare-sansui',0,-.95,.13);s.box('sand-tray',0xe4d9bb,0,-.19,0,2.56,.21,1.17,tray)
  for(let j=0;j<5;j++){let r=s.ring('raked-sand-circle-'+j,0xc2ad91,0,-.06,0,.27+j*.17,.012,tray);r.rotation.x=Math.PI/2}
  for(let i=0;i<3;i++){s.ball('smooth-river-stone-'+i,0x878787,(i-1)*.68,.12+(i%2)*.12,-.10,.35,.29,.24,tray)}
  let bamboo=s.part('bamboo-water-feature',.52,-.78,-.1);s.tube('bamboo-upright',0x9baf73,0,.83,0,.075,.075,1.64,bamboo);let dipper=s.part('pivot-bamboo',0,1.30,.04,bamboo);let arm=s.tube('shishi-odoshi',0x83985c,0,0,0,.11,.11,1.40,dipper);arm.rotation.z=.95;s.tube('bamboo-node',0xbac38b,0,.02,0,.13,.13,.10,dipper)
  s.ball('water-basin',dark,-.56,-.65,.17,.57,.22,.41);let ripple=s.ring('water-ripple',0x79bbcb,-.56,-.43,.17,.32,.025);ripple.rotation.x=Math.PI/2
  s.animate(t=>{dipper.rotation.z=.27*Math.sin(t*.75);let q=.82+.12*Math.sin(t*1.6);ripple.scale.set(q,q,1)})
},
'music':s=>{
  s.base(dark);let piano=s.part('concert-piano',0,-.28,.12)
  s.shape('grand-piano-body',dark,[[-1.10,-.65],[1.10,-.65],[1.07,.15],[.85,.78],[.28,1.25],[-.38,1.08],[-1.10,.30]],-.12,.55,piano,.12)
  s.box('keyboard-bed',wood,0,-.68,.47,2.18,.24,.56,piano)
  const keys:T.Mesh[]=[];for(let i=0;i<12;i++){let x=-.99+i*.18;let k=s.box('ivory-key-'+i,ivory,x,-.59,.72,.16,.12,.48,piano);keys.push(k);if(i%3!==2&&i<11)s.box('ebony-key-'+i,0x202629,x+.095,-.51,.62,.09,.10,.27,piano)}
  let music=s.part('music-bench',0,-1.41,.50);s.box('bench-top',red,0,.16,0,.8,.16,.36,music);for(let k of [-1,1])s.box('bench-leg-'+k,wood,k*.29,-.06,0,.10,.45,.11,music)
  let lid=s.part('raised-lid',-.9,.6,.28,piano);s.box('piano-lid',0x426064,.86,.12,0,1.7,.75,.13,lid);lid.rotation.z=.30
  s.animate(t=>{keys.forEach((k,i)=>{k.position.y=-.59-.075*Math.max(0,Math.sin(t*2.6-i*.68))});lid.rotation.z=.30+.025*Math.sin(t*.6)})
},
'ocean':s=>{
  s.base(0x2c6877);let sub=s.part('research-submersible',0,.35,.22)
  s.ball('submarine-hull',0xeaa44a,0,0,0,1.01,.49,.44,sub);s.tube('conning-tower',0xeaa44a,-.12,.49,0,.24,.28,.42,sub)
  for(let j=0;j<3;j++){let x=(j-1)*.45;s.ball('porthole-'+j,0x3288a4,x,.05,.39,.19,.19,.07,sub);s.ring('porthole-rim-'+j,ivory,x,.05,.43,.18,.035,sub)}
  s.line('periscope',gold,V(-.16,.69),V(-.16,.98),.065,sub);s.line('periscope-cap',gold,V(-.16,.98),V(.11,.98),.065,sub)
  let prop=s.part('propeller',-.99,0,.03,sub);for(let i=0;i<3;i++){let a=i*Math.PI*2/3;s.ball('propeller-blade-'+i,gold,.23*Math.cos(a),.23*Math.sin(a),0,.23,.085,.05,prop,.6).rotation.z=a}
  for(let i=0;i<3;i++){let g=s.part('kelp-'+i,(i-1)*.88,-1.7,-.04);for(let j=0;j<4;j++)s.ball('kelp-frond-'+j,green,(j%2?-.12:.12),.19+j*.22,0,.22,.11,.06,g).rotation.z=(j%2?-.75:.75);s.animate(t=>{g.rotation.z=.10*Math.sin(t*.85+i)})}
  s.animate(t=>{sub.position.y=.35+.12*Math.sin(t*.78);sub.rotation.z=.04*Math.sin(t*.78);prop.rotation.z=t*3.1})
},
'origami':s=>{
  s.base(0xc5ae8a);let crane=s.part('paper-crane',0,.18,.17)
  const white=0xe7d4af,pink=0xcd7c83,shadow=0xc1ac87
  s.shape('folded-body',white,[[-.62,-.32],[.75,-.32],[.05,.54]],0,.06,crane)
  s.shape('neck-fold',shadow,[[.02,.22],[.40,1.16],[.61,1.22],[.38,.12]],.06,.06,crane);s.shape('beak-fold',white,[[.45,1.16],[.89,.94],[.55,.94]],.08,.035,crane)
  s.shape('tail-fold',shadow,[[-.52,-.24],[-1.02,.45],[-.16,.10]],.04,.04,crane)
  let l=s.part('left-paper-wing',-.15,.04,.15,crane),r=s.part('right-paper-wing',.15,.04,-.10,crane)
  s.shape('folded-wing-left',pink,[[0,0],[-1.22,.62],[-.90,-.42],[-.25,-.2]],0,.05,l)
  s.shape('folded-wing-right',white,[[0,0],[1.22,.63],[.91,-.42],[.25,-.20]],0,.05,r)
  s.line('fold-edge-left',ivory,V(0,0,.06),V(-1.22,.62,.06),.018,l);s.line('fold-edge-right',shadow,V(0,0,.06),V(1.22,.63,.06),.018,r)
  s.animate(t=>{l.rotation.y=.36+.18*Math.sin(t*1.1);r.rotation.y=-.36-.18*Math.sin(t*1.1);crane.position.y=.18+.07*Math.sin(t*1.1)})
},
'pets':s=>{
  s.base(wood);let cat=s.part('sleepy-tabby',0,-.60,.18)
  s.ball('curled-cat-body',0xcb915a,-.18,.03,0,.78,.51,.42,cat)
  s.ball('head',0xd8a36d,.47,.24,.13,.39,.37,.30,cat)
  for(let k of [-1,1]){let ear=s.mesh('ear-'+k,new T.ConeGeometry(.16,.40,s.n),0xcb915a,.47+k*.24,.63,.12,cat);ear.rotation.z=-k*.22;s.ball('closed-eye-'+k,dark,.47+k*.14,.30,.37,.085,.027,.025,cat)}
  s.ball('nose',red,.47,.18,.41,.07,.045,.04,cat);s.ball('front-paw',ivory,.42,-.22,.28,.33,.14,.18,cat)
  let tail=s.part('curling-tail',-.60,.11,-.08,cat);let ring=s.mesh('tail-curve',new T.TorusGeometry(.46,.12,8,s.n*2,Math.PI*1.62),0xb47a4a,0,.15,0,tail);ring.rotation.z=1.2
  for(let i=0;i<3;i++){s.ball('tabby-stripe-'+i,0xb47a4a,-.45+i*.20,.40,.16,.05,.11,.10,cat).rotation.z=.3}
  let yarn=s.part('rolling-yarn',.81,-1.34,.40);s.ball('yarn-ball',0x8ca5c9,0,0,0,.26,.26,.26,yarn);for(let i=0;i<3;i++){let r=s.ring('yarn-wrap-'+i,ivory,0,0,0,.26,.014,yarn);r.rotation.set(i*.72,i*.68,0)}
  s.animate(t=>{cat.scale.y=1+.022*Math.sin(t*1.15);tail.rotation.z=.08*Math.sin(t*.75);yarn.rotation.z=.13*Math.sin(t*.7)})
}
}

export function frontC(id:string,ctx:ArtworkContext):ArtworkInstance {
  const outer=new T.Group();outer.name='front-hero:'+id
  const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
  if (!(w>0&&h>0))return{group:outer,update(){}}
  const stage=new Stage(ctx);models[id]!(stage)
  const phase=(ctx.seed%127)/127*2
  const run=(t:number)=>{for(const f of stage.moves)f(t+phase)}
  const bb=new T.Box3()
  for(let i=0;i<24;i++){run(i*.53);stage.group.updateMatrixWorld(true);bb.union(new T.Box3().setFromObject(stage.group,true))}
  run(0)
  const size=bb.getSize(new T.Vector3()),mid=bb.getCenter(new T.Vector3())
  const k=Math.min(w*.90/Math.max(.1,size.x),h*.90/Math.max(.1,size.y))
  stage.group.scale.set(k,k,Math.min(k,.75));stage.group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2-mid.x*k,(ctx.bounds.minY+ctx.bounds.maxY)/2-mid.y*k,.20-mid.z*Math.min(k,.75))
  outer.add(stage.group)
  return {group:outer,update(frame:AssetFrame){if(frame.motion&&Number.isFinite(frame.time))run(frame.time)}}
}
