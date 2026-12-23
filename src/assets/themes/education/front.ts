import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Pop-up open book and graduation hat, with a physical page hinge. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'education',k=>{
 const {mat,box,group,tube,disc}=k,teal=mat(0x426a74),paper=mat(0xf8e9d0),gold=mat(0xd2a45e,.45),ink=mat(0x5d777d)
 const book=group(0,-.82,.18,undefined,'open-book')
 for(const side of [-1,1]){const g=group(0,0,0,book,'book-leaf');g.rotation.y=side*.16;box(1.02,1.20,.16,side*.51,0,0,teal,g,'bound-cover',.03);box(.94,1.12,.16,side*.48,.01,.10,paper,g,'pages',.03);for(let i=0;i<5;i++)box(.64,.021,.012,side*.5,.37-i*.17,.20,ink,g)}
 const leaf=group(0,.03,.22,book,'turning-book-page');box(.88,1.09,.035,.44,0,0,paper,leaf,'page',.012);for(let i=0;i<4;i++)box(.60,.018,.008,.46,.34-i*.19,.024,ink,leaf)
 const cap=group(0,.91,.26,undefined,'graduation-cap');box(1.59,.13,1.0,0,.22,0,teal,cap,'mortarboard',.02).rotation.x=.34;box(.84,.44,.55,0,-.02,0,teal,cap,'cap',.12)
 tube([[.70,.22,.11],[.84,.08,.16],[.83,-.31,.20]],.024,gold,cap)
 const tassel=group(.83,-.31,.20,cap,'tassel');box(.09,.27,.09,0,-.11,0,gold,tassel);disc(.07,.035,0,.24,.35,gold,cap)
 return t=>{leaf.rotation.y=-.3-.94*(1+Math.sin(t))/2;tassel.rotation.z=.23*Math.sin(t*2);cap.rotation.z=.035*Math.sin(t)}
})
