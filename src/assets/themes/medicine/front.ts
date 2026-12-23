import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Medical case and flexible stethoscope; decorative, never clinical data. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'medicine',k=>{
 const {mat,box,shape,group,tube,disc,ring,ball}=k,cream=mat(0xf0ede2),red=mat(0xb84e45,.18),steel=mat(0xb1c4c5,.7,.29),teal=mat(0x387979),dark=mat(0x36545f)
 const med=group(0,.65,.1,undefined,'medical-kit');box(1.85,1.54,.58,0,0,0,cream,med,'kit-shell',.14);box(1.67,1.35,.10,0,0,.34,cream,med,'lid',.07);box(.76,.20,.15,0,.92,.02,teal,med,'handle',.035)
 shape([[-.18,.49],[.18,.49],[.18,.18],[.49,.18],[.49,-.18],[.18,-.18],[.18,-.49],[-.18,-.49],[-.18,-.18],[-.49,-.18],[-.49,.18],[-.18,.18]],.09,0,0,.42,red,med,'first-aid-mark')
 tube([[-.70,.12,.55],[-.99,-.29,.55],[-.79,-.85,.58],[-.32,-1.03,.59],[.05,-.72,.58],[.18,-.30,.57]],.065,dark,undefined,'stethoscope-loop')
 tube([[-.70,.12,.55],[-.83,.45,.56],[-.62,.62,.56]],.044,steel);tube([[.18,-.30,.57],[.42,-.22,.56],[.57,-.52,.57],[.57,-1.22,.57]],.052,teal)
 const bell=group(.57,-1.28,.58,undefined,'stethoscope-bell');disc(.29,.12,0,0,0,steel,bell);ring(.23,.03,0,0,.08,dark,bell);const pulse=ball(.11,.11,.07,-.55,1.26,.48,red)
 return t=>{bell.rotation.y=.2*Math.sin(t);bell.position.y=-1.28+.05*Math.sin(t);pulse.scale.setScalar(.1+.03*(1+Math.sin(t*2)))}
})
