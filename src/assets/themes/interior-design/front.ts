import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Tall cutaway room, lounge chair and a gently swinging pendant lamp. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'interior-design',k=>{
 const {mat,box,group,cyl,ball}=k,wall=mat(0xd9cbb5),teal=mat(0x648987),wood=mat(0xa87b55),brass=mat(0xc8a75f,.56),leaf=mat(0x58905d),white=mat(0xffefd2)
 box(2.09,3.29,.11,0,.08,-.20,wall,undefined,'room-wall',.035);box(2.09,.16,.68,0,-1.59,.13,wood,undefined,'oak-floor',.03);box(.90,1.20,.06,-.53,.76,-.10,white,undefined,'window-recess',.02);box(.07,1.20,.06,-.53,.76,-.03,wood);box(.90,.055,.06,-.53,.76,-.03,wood)
 const chair=group(-.34,-.90,.20,undefined,'lounge-chair');box(1.11,.25,.53,0,-.35,0,teal,chair,'seat',.11);box(.97,.86,.23,0,.10,-.19,teal,chair,'back',.11)
 for(const x of [-.51,.51]){box(.18,.56,.53,x,-.10,0,teal,chair,'arm',.08);cyl(.05,.055,.21,x,-.55,0,wood,chair)}
 const cushion=box(.41,.29,.15,.20,.10,.02,white,chair,'cushion',.065)
 const plant=group(.72,-1.16,.24,undefined,'planter');cyl(.25,.17,.38,0,0,0,wood,plant)
 for(let i=0;i<5;i++){const stem=group(0,.15,0,plant);stem.rotation.z=(i-2)*.32;box(.04,.57,.04,0,.29,0,leaf,stem);ball(.16,.27,.1,0,.48,.05,leaf,stem,'plant-leaf')}
 const lamp=group(.44,1.42,.16,undefined,'swinging-pendant');box(.035,.56,.035,0,-.28,0,brass,lamp);cyl(.20,.36,.28,0,-.68,0,brass,lamp,'shade');ball(.14,.15,.14,0,-.79,0,white,lamp)
 return t=>{lamp.rotation.z=.12*Math.sin(t);cushion.rotation.z=.045*Math.sin(t);plant.rotation.z=.025*Math.cos(t)}
})
