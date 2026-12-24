import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, noise, smooth } from '../../kit/noise.ts'

/** Isostatic graphite pressed with fine metal: short flakes lying almost level, satin, neutral and dense. */
export default {
 kind:'material',id:'graphite',title:'Graphite',
 create:ctx=>surface(ctx,{
  id:'graphite',ink:'#f3f5f7',accent:'#9dbbd6',background:'#3f4348',relief:.6,
  material:{specularIntensity:.9},
  edge:{color:0x14171a,metalness:.6,roughness:.5},
  paint(x,y,o){
   // Flakes: short, thin, a little out of level. Coarser and brighter toward the free lower right.
   const free=smooth(4.4,9.6,x+.9*(3.1-y)),lean=.10*noise(x*.7,y*.9,31),v=y+lean*.25
   const f=cells(x*9.5+2.7*noise(x*.9,v*3.1,40),v*41,7),flake=(f.id-.5)*(1-smooth(.35,.75,f.d1))
   const short=noise(x*17,v*47,3),mid=noise(x*8,v*24,12),bed=fbm(x*.55,y*.8,3,19)
   const t=1+.045*short+.030*mid+.035*bed+(.07+.11*free)*flake
   o.r=.332*t;o.g=.356*t;o.b=.380*t
   o.metal=.92;o.rough=clamp(.47+.05*short+.04*mid-(.05+.08*free)*flake);o.h=.0005*short+.0005*mid+(.0004+.0007*free)*flake
  },
  glsl:{body:/* glsl */`
   vec2 p=vCard;float px=fwidth(p.x);
   vec2 e2=vec2(4.98,3.105)-abs(p);float e=min(e2.x,e2.y);bool v=e2.x<e2.y;
   // Satin: a very wide light from the upper left, answered faintly from the lower right.
   vec2 a=(p-vec2(-2.4+uLook.x*1.6,2.3+uLook.y*.9))*vec2(.19,.34),b=(p-vec2(4.4+uLook.x*1.2,-2.5))*vec2(.30,.46);
   float glow=exp(-dot(a,a)),back=exp(-dot(b,b));
   diffuseColor.rgb*=.72+.46*glow+.38*back;
   // Dark rim, and inside it one thin facet that catches the lamp.
   float side=v?-.6*sign(p.x):.8*sign(p.y),u=v?p.y/3.1:p.x/4.98;
   float rim=1.-smoothstep(.046-px*.5,.046+px*.5,e),facet=smoothstep(.046-px*.5,.046+px*.5,e)*(1.-smoothstep(.074-px*.5,.074+px*.5,e));
   float room=(side>0.?.62+.38*side:.34)*(.75+.25*sin(u*2.3+(v?2.:.3)+uLook.x*2.))+.55*exp(-pow((u-(side>0.?-.45:.5)-uLook.x*.5)/.26,2.));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.050,.056),rim);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.65,.71)*room,facet);
   roughnessFactor=mix(roughnessFactor,.34,max(rim,facet));`}
 })
} satisfies MaterialAsset
