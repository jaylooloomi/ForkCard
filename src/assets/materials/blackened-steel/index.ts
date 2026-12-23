import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, hash, mix, mixRGB, noise, rgb, smooth } from '../../kit/noise.ts'

const black=rgb('#1b1e22'),gun=rgb('#343c46'),temper=rgb('#3a4a66'),bronze=rgb('#5a4334'),bare=rgb('#b4b7b9')
const slides=Array.from({length:6},(_,k)=>{const a=(hash(k,3,19)-.5)*.9;return[hash(k,1,19)*9,.2+hash(k,2,19)*5.6,Math.cos(a),Math.sin(a),.35+hash(k,4,19)*.9,.16+.26*hash(k,6,19)]})
/** Hot-blued plate: ground steel under a hand-wiped black oxide, oil-dark clouds, temper colours, edges rubbed bright. */
export default {
 kind:'material',id:'blackened-steel',title:'Blackened steel',
 create:ctx=>surface(ctx,{
  id:'blackened-steel',ink:'#f1f0ec',accent:'#e6ab7e',background:'#181e25',relief:.8,
  material:{clearcoat:.35,clearcoatRoughness:.30},
  edge:{color:0x6d7175,metalness:1,roughness:.4},
  paint(x,y,o){
   // Slow warp makes the chemistry pool and creep instead of repeating.
   const wx=x+.9*fbm(x*.33,y*.4,2,3),wy=y+.7*fbm(x*.33+6,y*.4,2,6)
   const cloud=fbm(wx*.42,wy*.62,3,7),wipe=fbm(x*.30+wy*.10,y*3.2+.5*cloud,2,15),mottle=fbm(wx*2.6,wy*2.6,2,19)
   const grind=noise(x*.8,y*52,21)+.7*noise(x*1.7,y*27,23),grit=noise(x*48,y*48,24)
   // Handling marks: a few shallow slides that taper at both ends.
   let cut=0
   for(let k=0;k<6;k++){const s=slides[k]!,ca=s[2],sa=s[3],len=s[4],deep=s[5],cx=x-s[0]!,cy=y-s[1]!;if(cy>.8||cy<-.8)continue
    const u=(cx*ca!+cy*sa!)/len!;if(u<0||u>1)continue
    cut=Math.max(cut,(1-smooth(.004,.017,Math.abs(cy*ca!-cx*sa!-.06*u*u)))*Math.sin(u*Math.PI)*deep!)}
   const e=Math.min(x,10-x,y,6.25-y),cx=Math.min(x,10-x),cy=Math.min(y,6.25-y),wear=e>.42?0:smooth(.15,.75,1-e/.17+.35*fbm(x*1.6,y*1.6,3,30)+.10*grind+.35*(1-smooth(.1,.7,Math.sqrt(cx*cx+cy*cy))))
   let c=mixRGB(black,gun,clamp(.46+.85*cloud+.22*wipe+.10*mottle))
   c=mixRGB(c,temper,.62*smooth(.10,.55,cloud+.25*wipe));c=mixRGB(c,bronze,.50*smooth(.16,.62,fbm(wx*.5+4,wy*.7,2,44)+.12*mottle+.25*(1-smooth(0,1.1,e))-.08))
   const shine=clamp(Math.max(wear*.9,cut));c=mixRGB(c,bare,shine)
   const l=1+.10*grind+.05*grit;o.r=c[0]*l;o.g=c[1]*l;o.b=c[2]*l
   o.metal=mix(.86,1,shine);o.rough=mix(.40-.10*cloud+.06*mottle+.03*grit,.27,shine)
   o.h=.0013*grind+.0006*grit+.0016*mottle-.003*cut-.010*wear
  },
  glsl:{body:`
   float s=vCard.x*.75-vCard.y*.55-uLook.x*2.4;
   float sweep=exp(-pow((s+3.0)/1.5,2.))+.9*exp(-pow((s-2.7)/.9,2.));
   diffuseColor.rgb*=.80+.95*sweep;diffuseColor.rgb+=vec3(.010,.018,.034)*sweep;`}
 })
} satisfies MaterialAsset
