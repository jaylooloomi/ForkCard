import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Patient-free ceramic molar and a moving educational brush. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'dentistry',k=>{
 const {mat,ball,box,cyl,group,tube,disc,ring}=k,white=mat(0xfff1d8,.08,.35),enamel=mat(0xf4deae),teal=mat(0x539797),steel=mat(0xb3c4c4,.75,.26),blue=mat(0x364f62)
 const tooth=group(-.13,.35,.12,undefined,'ceramic-molar');for(const x of [-.32,.32])for(const z of [-.13,.14])ball(.47,.57,.34,x,.40,z,white,tooth,'molar-cusp')
 ball(.70,.52,.40,0,-.04,0,white,tooth,'molar-body');for(const x of [-.31,.31])ball(.23,.65,.22,x,-.63,.03,enamel,tooth,'root').rotation.z=x*.42
 box(1.85,.17,.53,0,-1.35,.13,blue,undefined,'teaching-stand',.04)
 const brush=group(.79,.55,.46,undefined,'moving-brush');cyl(.065,.09,1.45,0,-.57,0,teal,brush,'handle').rotation.z=-.14;box(.36,.19,.13,.04,.24,0,teal,brush,'head',.04)
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(.035,.14,.04,-.09+i*.08,.31,-.035+j*.065,white,brush)
 const mirror=group(-.65,1.18,.24,undefined,'inspection-mirror');disc(.31,.075,0,0,0,steel,mirror);ring(.27,.023,0,0,.06,blue,mirror);tube([[-.10,-.28,0],[-.28,-.82,0],[-.36,-1.12,0]],.04,steel,mirror)
 return t=>{brush.rotation.z=-.1+.16*Math.sin(t*2);brush.position.x=.79+.04*Math.cos(t*2);mirror.rotation.y=.18*Math.sin(t)}
})
