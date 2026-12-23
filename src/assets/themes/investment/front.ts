import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Abstract capital-growth pillars and allocation sectors, not market data. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'investment',k=>{
 const {mat,box,shape,group,ring,disc,tube}=k,navy=mat(0x314e5b,.22),teal=mat(0x74b09b),gold=mat(0xd2aa5d,.66),cream=mat(0xeadfc9)
 box(2.0,.18,.55,0,-1.52,.14,navy,undefined,'portfolio-base',.04)
 const bars:ReturnType<typeof group>[]=[]
 for(let i=0;i<4;i++){const g=group(-.75+i*.50,-1.39,.13,undefined,'investment-column'),h=.58+i*.25;box(.36,h,.34,0,h/2,0,i%2?teal:gold,g,'growth-capital',.02);bars.push(g)}
 tube([[-.84,-.72,.46],[-.31,-.35,.46],[.22,-.47,.46],[.82,.11,.46]],.043,cream)
 const arrow=group(.71,.1,.48,undefined,'trend-arrow');shape([[-.22,-.09],[.23,.04],[-.03,.35],[-.03,.16],[-.28,.08]],.078,0,0,0,gold,arrow)
 const discRig=group(-.06,1.07,.18,undefined,'portfolio-allocation-wheel');ring(.61,.10,0,0,0,navy,discRig)
 const colors=[teal,gold,cream];for(let i=0;i<3;i++){let pts=[[0,0]],start=i*Math.PI*2/3+.05;for(let j=0;j<=9;j++){let a=start+j*1.96/9;pts.push([.50*Math.cos(a),.50*Math.sin(a)])}shape(pts,.15,0,0,.05,colors[i],discRig,'allocation-sector')}
 disc(.14,.04,0,0,.24,navy,discRig)
 return t=>{discRig.rotation.z=.23*Math.sin(t);bars.forEach((b,i)=>b.scale.y=1+.09*Math.sin(t+i*.55));arrow.position.y=.10+.10*Math.sin(t);arrow.rotation.z=.13*Math.cos(t)}
})
