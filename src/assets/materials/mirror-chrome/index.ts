import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, noise } from '../../kit/noise.ts'

/** Show-car chrome: a liquid mirror carrying a white studio cove, black flags and a razor horizon. */
export default {
 kind:'material',id:'mirror-chrome',title:'Mirror chrome',
 create:ctx=>surface(ctx,{
  // The back carries a QR code, so each face is given its own studio.
  id:'mirror-chrome-'+ctx.mode,ink:'#080c12',accent:'#173f6b',background:'#bbc0c6',relief:1,
  edge:{color:0xe8edf2,metalness:1,roughness:.08},
  paint(x,y,o){
   // Only polish haze and plating orange-peel live in the maps; the picture is the reflection.
   const haze=fbm(x*1.4,y*1.4,3,4),swirl=noise(x*38+noise(x*3,y*3,2)*4,y*38,7)
   o.r=.90+.01*haze;o.g=.925+.01*haze;o.b=.95+.01*haze;o.metal=1;o.rough=.42+.05*haze+.02*swirl
   o.h=.004*fbm(x*.9,y*.9,2,12)
  },
  glsl:{head:`
   const float BACK=${ctx.mode==='back'?'1.':'0.'};
   float cb(float a,float b,float s,float x){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
   vec3 cove(vec2 r){
    // Night-blue sky falling to a white cyclorama, one big window softbox with mullions, then horizon and floor.
    vec3 c=mix(vec3(.93,.96,1.),vec3(.40,.50,.64),smoothstep(-1.7,3.6,r.y));
    float sl=r.y-.20*r.x;
    c=mix(c,vec3(1.22,1.21,1.18),cb(.55,2.15,.03,sl)*cb(-7.,2.2-.35*BACK,.04,r.x+.25*r.y));
    c=mix(c,vec3(.32,.40,.52),cb(2.5,2.72,.05,sl)*.8);
    c=mix(c,vec3(.03,.035,.05),cb(2.55,3.30,.04,r.x+.16*r.y)*(1.-BACK));
    c=mix(c,vec3(1.35),cb(3.42,4.45,.04,r.x+.16*r.y)*(1.-BACK));
    // Back: an even silver field in the card's own background tone, so the QR quiet area melts into it.
    c=mix(c,vec3(.73,.74,.76),BACK*smoothstep(-1.6,2.1,r.x+.25*r.y));
    float h=r.y+1.78;
    vec3 f=mix(vec3(.012,.014,.02),vec3(.30,.25,.215),smoothstep(-.10,-.75,h));
    f=mix(f,vec3(1.12,1.02,.92),smoothstep(-.62,-1.5,h));
    return mix(f,c,smoothstep(-.014,.014,h));
   }`,
   body:`
   vec2 p=vCard,q=p-uLook*vec2(.7,-.3);
   // A few long swells: panel-beaten, not rippled.
   vec2 r=q+vec2(.45*sin(q.y*.8+.6)+.18*sin(q.y*1.7+q.x*.3+2.),.26*sin(q.x*.46+.5)+.07*sin(q.x*.95-q.y*.5+1.2));
   vec2 e=vec2(4.98,3.105)-abs(p);float d=min(e.x,e.y),lip=1.-smoothstep(.10,.125,d);
   // Rolled polished lip: four long facets, each mirroring its own light.
   vec3 rim=e.x<e.y?(p.x<0.?vec3(1.25):vec3(.10,.12,.15)):(p.y>0.?vec3(1.3):vec3(.16,.15,.15));
   vec3 room=cove(r);
   // Back: the black flag wraps the rolled top-right rim instead, tapering away before it reaches the text.
   vec2 u=vec2(p.x-4.48,p.y-2.605);float inset=.5-length(max(u,0.))-min(max(u.x,u.y),0.);
   float reach=.17*smoothstep(-2.6,3.6,p.x+uLook.x*.8)*smoothstep(-4.2,-.4,p.y+.6)+.012*sin(p.x*1.3-p.y*1.7);
   room=mix(room,vec3(.03,.035,.05),BACK*cb(.10,.125+reach,.010,inset));
   room=mix(room,vec3(1.25),BACK*smoothstep(.02,.12,reach)*cb(.135+reach,.165+reach,.008,inset));
   vec3 m=mix(room,rim*(.75+.35*sin(p.x*.9+p.y+uLook.x*2.)),lip);
   m*=1.-.55*cb(.10,.15,.012,d);
   totalEmissiveRadiance+=m*vec3(.80,.835,.87)*.87;
   diffuseColor.rgb*=.05;`}
 })
} satisfies MaterialAsset
