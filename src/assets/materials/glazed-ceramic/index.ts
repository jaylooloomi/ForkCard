import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, hash, mix, mixRGB, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

// Thin glaze breaks to iron rust, medium floats milky rutile blue, deep pools go ink blue.
const glaze=['#5d2c14','#7a4a2a','#33536f','#1d3d60','#10294b','#081834'].map(rgb),clay=rgb('#b58a62'),toast=rgb('#8a5c38'),milk=rgb('#8fa9b4'),iron=rgb('#1a120f')
/** Stoneware tile dipped in floating-blue rutile glaze that ran, streaked and froze as fat drips over bare clay. */
export default {
 kind:'material',id:'glazed-ceramic',title:'Glazed ceramic',
 create:ctx=>surface(ctx,{
  id:'glazed-ceramic',ink:'#fdf3e2',accent:'#e3a56a',background:'#30435e',relief:.75,
  material:{metalness:0,ior:1.54,clearcoat:.8,clearcoatRoughness:.08},
  edge:{color:0x7a4a2a,roughness:.5,clearcoat:.6},
  paint(x,y,o){
   const lump=fbm(x*.55,y*.5,3,2),wx=x+.10*noise(x*1.1,y*.8,6)
   // Drip line: a few long tears between short ones, each ending in a heavy bead.
   let run=.50+.05*noise(wx*1.1,.5,31)
   if(y<.8)for(let i=Math.floor(wx/.62)-1,e=i+3;i<e;i++){const q=(wx-(i+.5+.8*(hash(i,3)-.5))*.62)/(.10+.13*hash(i,5)),k=1+q*q*q*q;run-=(.05+.31*Math.pow(hash(i,9),2.2))/(k*Math.sqrt(k))}
   const below=y-run
   const wet=smooth(-.012,.012,below),bead=below<.5?Math.exp(-Math.pow((below-.075)/.085,2))*wet:0
   // Hare's fur: the melt drags rutile threads downhill, tighter near the lip.
   const fur=fbm(wx*13,y*.75,3,9),fine=noise(wx*34,y*1.7,14),m=Math.min(x,10-x,6.25-y)
   const thin=1-smooth(.02,.62+.25*lump,m+.10*fur)
   const depth=clamp(.70+.34*lump+.24*fur*(1-.35*wet*smooth(4,1,y))+.05*fine-.78*thin+.25*bead)
   let c=ramp(glaze,depth);const bloom=smooth(.18,.62,fur)*(1-thin)*smooth(.95,.4,depth)*.34
   if(bloom)c=mixRGB(c,milk,bloom)
   const speck=smooth(.62,.80,noise(x*9.5,y*9.5,17))*.55;if(speck)c=mixRGB(c,iron,speck*(.35+.65*thin))
   const grit=wet<1?noise(x*30,y*30,21):0,body=wet<1?mixRGB(clay,toast,clamp(.35+.4*grit+.4*fbm(x*2,y*2,2,4))):clay
   const halo=1-.45*Math.exp(Math.min(0,below)*22)
   o.r=mix(body[0]*halo,c[0],wet);o.g=mix(body[1]*halo,c[1],wet);o.b=mix(body[2]*halo,c[2],wet)
   o.h=mix(.003*grit,.045+.055*bead+.016*lump+.0022*fur,wet);o.rough=mix(.92,.16+.10*bloom,wet);o.metal=wet
  },
  glsl:{body:/* glsl */`
   float wet=texture2D(metalnessMap,vMetalnessMapUv).b;
   clearcoatNormal=normalize(mix(clearcoatNormal,normal,.85)+vec3(.015*sin(vCard.x*1.7+vCard.y),.02*sin(vCard.y*2.1),0.));
   vec2 q=vCard-vec2(-2.7+uLook.x*.9,2.15+uLook.y*.5);q+=clearcoatNormal.xy*1.5;q.y+=.05*q.x*q.x;
   vec2 b=smoothstep(vec2(1.75,.44),vec2(1.60,.30),abs(q));
   totalEmissiveRadiance+=wet*vec3(.80,.90,1.)*b.x*b.y*(.026+.040*smoothstep(-.4,.4,q.y))*smoothstep(.02,.045,abs(fract(q.x*.58)-.5));
   float lip=clamp(dot(clearcoatNormal,normalize(vec3(-.45+uLook.x*.2,.78,.42)))-.55,0.,1.);
   totalEmissiveRadiance+=wet*vec3(1.,.97,.92)*smoothstep(.0,.22,lip)*.55;`}
 })
} satisfies MaterialAsset
