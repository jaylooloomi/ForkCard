import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Ceremonial gavel and case folio, an independent legal object tableau. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'law',k=>{
 const {mat,box,cyl,disc,group,ring}=k,wood=mat(0x754b34,.10,.39),brass=mat(0xc8a464,.74,.29),cover=mat(0x405255),paper=mat(0xf2dfbf)
 box(2.06,.21,.57,0,-1.60,.13,wood,undefined,'bench-base',.04);box(1.48,.27,.52,0,-1.28,.15,cover,undefined,'closed-volume',.03);box(1.39,.17,.48,0,-1.28,.16,paper)
 cyl(.54,.59,.20,.37,-.99,.29,wood,undefined,'strike-block').rotation.x=.49
 const pivot=group(-.48,.20,.33,undefined,'gavel-hinge')
 cyl(.076,.113,1.36,0,.08,0,wood,pivot,'gavel-handle').rotation.z=-.55
 const head=group(.32,.76,0,pivot,'gavel-head');head.rotation.z=.98;cyl(.27,.27,.70,0,0,0,wood,head)
 for(const y of [-.36,.36]){cyl(.32,.32,.11,0,y,0,brass,head);cyl(.28,.29,.07,0,y*1.24,0,wood,head)}
 const seal=group(-.59,1.43,.20,undefined,'legal-seal');disc(.32,.10,0,0,0,brass,seal);ring(.24,.022,0,0,.07,cover,seal)
 return t=>{pivot.rotation.z=-.30+.28*Math.sin(t);seal.rotation.y=.16*Math.cos(t)}
})
