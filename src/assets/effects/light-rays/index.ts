import type { Mesh, ShaderMaterial } from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Morning sun through a swaying canopy. On dark stock the shafts are added light; on pale stock paper
 * cannot get brighter, so the canopy's cool shade is painted and the shafts are what is left warm. */
export default {
 kind:'effect',id:'light-rays',title:'Light rays',
 create:ctx=>createFx(ctx,'light-rays',fx=>{
  const front=fx.face==='front'
  const SUN=/* glsl */`
  const vec2 SRC=${front?'vec2(3.9,5.3)':'vec2(-4.4,5.0)'};
  float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h11(i+3.),h11(i+4.),f);}
  /* x light 0..1, y distance from the source */
  vec2 shaft(vec2 p,float blur){vec2 d=p-SRC;float r=length(d),a=atan(d.x,-d.y),sway=.018*sin(uTime*.37)+.009*sin(uTime*.91+1.);a+=sway;
   float big=n1(a*7.5+2.+uTime*.030),mid=n1(a*21.-uTime*.055),fine=n1(a*58.+uTime*.09);float gap=smoothstep(.40,.64,big*.62+mid*.38+.05*sin(uTime*.23));
   return vec2(gap*mix(1.,.55+.65*fine,exp(-r*.10)*(1.-blur)),r);}`
  fx.field(SUN+/* glsl */`
  /* Leaf-shaped gaps projected on the ground: overlapping pinhole suns, never raw noise. */
  float dapple(vec2 p){float v=0.;vec2 g=vec2(p.x*.95+p.y*.35,p.y*1.9),i=floor(g);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y),h=h22(c+7.),o=c+.5+(h-.5)*.8+.10*vec2(sin(uTime*.6+h.x*20.),cos(uTime*.5+h.y*20.));vec2 d=(g-o)*vec2(1.,1.12);v+=smoothstep(.62*(.45+.6*h.x),.10,length(d))*step(.22,h.y);}return min(v,1.25);}
  vec4 fx(vec2 p){
   vec2 s=shaft(p,0.);float r=s.y,air=.72+.56*fbm(p*vec2(.55,.75)+vec2(-uTime*.05,uTime*.03)),reach=exp(-max(0.,r-2.4)*.150),beam=s.x*reach*air;
   float h=(p.y+3.1)/6.2,ground=smoothstep(.42,.05,h),pool=dapple(p)*ground*(.35+.65*s.x),near=exp(-max(0.,r-1.9)*.85);
   vec3 gold=mix(vec3(1.,.66,.26),vec3(1.,.88,.62),clamp(near+beam*.35,0.,1.));
   // Dark: shafts, source bloom, sunlit pools.
   vec4 dk=vec4(gold*(beam*${front?'.60':'.46'}+near*${front?'.60':'.40'})+vec3(1.,.80,.48)*pool*.42,beam*.10);
   // Pale: shade first, then honeyed light with a brighter heart.
   float shade=clamp((1.-s.x)*(.24+.24*reach)*(.75+.4*air)+ground*(1.-pool)*.10,0.,.42);vec4 lt=body(mix(vec3(.26,.30,.50),vec3(.40,.30,.42),h),shade);
   lt=over(lt,body(mix(vec3(.97,.62,.16),vec3(1.,.86,.52),clamp(beam*.8+pool*.5,0.,1.)),clamp(beam*.46+near*.35+pool*.22,0.,.8)));lt=over(lt,body(vec3(1.,.985,.93),clamp(pow(s.x,3.)*reach*.34+pool*.30,0.,.6)));
   // Keep the miniature behind the window crisp: paper shade belongs to the paper.
   lt*=mix(1.,.58,${front?'smoothstep(1.5,2.1,p.x)*smoothstep(4.95,4.6,p.x)':'smoothstep(-.35,-.62,p.y)'});return mix(lt,dk,uDark);}`)
  const free=(m:Mesh)=>{const s=m.material as ShaderMaterial;s.vertexShader=s.vertexShader.replace('p.xy=clamp(p.xy,-lim,lim);','')}
  // Dust exists everywhere but is only seen while it crosses a shaft.
  free(fx.sprites(230,SUN+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float t=fract(s.y+uTime*mix(.008,.022,s.x));vec2 p=vec2(mix(-5.1,5.1,s.z)+.35*sin(uTime*.21+s.w*40.),mix(-3.2,3.2,t)+.16*sin(uTime*.43+s.x*50.));pos=vec3(p,0.);float b=pow(s.w,5.),l=shaft(p,1.).x;size=vec2(mix(.016,.085,b));angle=0.;fade=(.06+.94*l)*smoothstep(0.,.08,t)*smoothstep(1.,.92,t)*mix(1.,.45,b)*(.6+.4*sin(uTime*mix(.8,2.2,s.x)+s.z*60.));}`,
   /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),b=pow(s.w,5.),disc=mix(pow(max(0.,1.-d),1.5),smoothstep(1.,.75,d)*.5,b);vec4 lt=over(body(vec3(.72,.38,.06),disc*.80*fade),body(vec3(1.,.97,.86),smoothstep(.62,.25,d)*(1.-b*.6)*fade));return mix(lt,glow(vec3(1.,.82,.50),disc*fade,smoothstep(.5,.1,d)*fade*(1.-b)*.85),uDark);}`))
 })
} satisfies EffectAsset
