import * as THREE from 'three'
import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Dimensional painter palette with real thumb hole and sweeping brush. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'illustration',k=>{
 const {mat,mesh,ball,cyl,group}=k,wood=mat(0xd0a175,.08,.48),gold=mat(0xc8a063,.60),ink=mat(0x3e505e),paint=mat(0xa45f42)
 const palette=group(0,-.53,.13,undefined,'painter-palette')
 const s=new THREE.Shape();s.moveTo(-.8,-.7);s.bezierCurveTo(-1.16,-.15,-1.0,.58,-.43,.87);s.bezierCurveTo(.18,1.05,.97,.61,.98,.05);s.bezierCurveTo(.99,-.54,.55,-.91,0,-.92);s.bezierCurveTo(-.32,-.92,-.62,-.84,-.8,-.7)
 const hole=new THREE.Path();hole.absellipse(.55,-.4,.16,.22,0,Math.PI*2,true);s.holes.push(hole)
 mesh(new THREE.ExtrudeGeometry(s,{depth:.14,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1,curveSegments:ctx.mobile?8:16}),wood,0,0,0,palette,'wood-palette')
 for(const [i,c] of [0xc85848,0x3b8399,0xeac05d,0x749a69,0x815f9e,0xf1ddd1].entries()){const a=1.4+i*.62;ball(.13,.16,.055,.68*Math.cos(a),.63*Math.sin(a),.20,mat(c),palette,'paint-dab')}
 const brush=group(.40,.86,.33,undefined,'painting-brush');cyl(.055,.08,1.43,0,.10,0,ink,brush,'handle');cyl(.10,.07,.22,0,-.71,0,gold,brush,'ferrule');ball(.105,.26,.08,0,-.93,0,paint,brush,'bristles')
 const stroke=group(-.52,1.35,.20,undefined,'pigment');ball(.16,.12,.07,0,0,0,mat(0x3b8399),stroke)
 return t=>{brush.rotation.z=-.35+.24*Math.sin(t);brush.position.x=.40+.15*Math.cos(t);stroke.rotation.y=.20*Math.sin(t);palette.rotation.z=.04*Math.sin(t)}
})
