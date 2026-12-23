import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Model home with a real opening door hinge and a property key. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'real-estate',k=>{
 const {mat,box,shape,group,ring,ball}=k,cream=mat(0xf2e4cd),wood=mat(0xa76b50),glass=mat(0x568494,.3,.30),gold=mat(0xc9a155,.7,.28),green=mat(0x68876a)
 const home=group(0,.61,.15,undefined,'house-exterior');box(1.80,1.32,.62,0,-.15,0,cream,home,'facade',.035);shape([[-1.02,.51],[0,1.20],[1.02,.51]],.72,0,0,-.36,wood,home,'pitched-roof');box(.25,.50,.27,.66,.96,-.1,wood,home,'chimney')
 for(const x of [-.60,.60]){box(.37,.40,.07,x,.04,.34,glass,home,'window-pane',.025);box(.035,.42,.025,x,.04,.39,cream,home);box(.39,.035,.025,x,.04,.39,cream,home)}
 const door=group(-.25,-.47,.35,home,'opening-door-hinge');box(.50,.70,.07,.25,0,0,wood,door,'entrance',.02);ball(.048,.048,.045,.40,-.02,.065,gold,door);box(2.08,.15,.62,0,-.91,.01,green,home,'property-base',.035)
 const key=group(0,-1.19,.34,undefined,'property-key');ring(.31,.08,-.53,0,0,gold,key);box(1.21,.13,.11,.30,0,0,gold,key,'shaft',.02);box(.13,.30,.11,.59,-.12,0,gold,key);box(.13,.22,.11,.80,-.08,0,gold,key)
 return t=>{door.rotation.y=.48*(1+Math.sin(t));key.rotation.z=-.30+.08*Math.sin(t);key.rotation.y=.12*Math.cos(t)}
})
