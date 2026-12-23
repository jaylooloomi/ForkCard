import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// Sparse, original instrument-style digital marks, not letterforms or film glyphs.
// Each code column descends independently; one quad draw, no textures or lights.
const vertexShader=/* glsl */`
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=/* glsl */`
varying vec2 vUv;
uniform float uTime;
uniform float uSeed;
uniform float uColumns;
uniform float uRows;
uniform vec3 uTeal;
uniform vec3 uLime;
float rand(float n){return fract(sin(n*91.673+uSeed*5.391)*43758.5453);}
float stroke(vec2 p, vec2 a,vec2 b,float radius){
  vec2 ab=b-a;
  float t=clamp(dot(p-a,ab)/max(dot(ab,ab),.0001),0.,1.);
  return 1.-smoothstep(radius,radius+.036,length(p-a-ab*t));
}
float dotMark(vec2 p,vec2 c,float radius){return 1.-smoothstep(radius,radius+.039,length(p-c));}
float arcMark(vec2 p){
  // Open ring contour with an offset node. This is a graphic instrument
  // indicator rather than a character borrowed from an existing alphabet.
  vec2 q=p-vec2(0.,.03);
  float ring=1.-smoothstep(.035,.073,abs(length(q)-.21));
  return ring*smoothstep(-.12,-.055,q.x)+dotMark(p,vec2(-.23,-.16),.045);
}
void main(){
  float colCoord=vUv.x*uColumns;
  float col=floor(colCoord);
  float speed=.70+1.03*rand(col+7.);
  float phase=rand(col+31.)*19.;
  // Adding offsets to the row coordinate makes every stable glyph descend.
  float rowCoord=vUv.y*uRows+uTime*speed+phase;
  float row=floor(rowCoord);
  vec2 p=vec2(fract(colCoord)-.5,fract(rowCoord)-.5);
  float code=rand(row*17.+col*173.+11.);
  float mark=0.;
  if(code<.20){
    mark=stroke(p,vec2(-.23,-.13),vec2(.23,-.13),.028)
        +dotMark(p,vec2(-.13,.17),.045)+dotMark(p,vec2(.13,.17),.045);
  }else if(code<.40){
    mark=stroke(p,vec2(-.17,-.21),vec2(-.17,.20),.028)
        +stroke(p,vec2(-.17,.02),vec2(.15,.02),.028)
        +dotMark(p,vec2(.19,-.15),.045);
  }else if(code<.60){
    mark=arcMark(p);
  }else if(code<.80){
    mark=stroke(p,vec2(-.21,-.15),vec2(.21,.15),.029)
        +stroke(p,vec2(-.21,.08),vec2(.02,.25),.024)
        +dotMark(p,vec2(.20,-.20),.043);
  }else{
    mark=dotMark(p,vec2(-.16,-.18),.043)+dotMark(p,vec2(.16,.18),.043)
        +stroke(p,vec2(-.18,.05),vec2(.18,.05),.025);
  }
  mark=clamp(mark,0.,1.);
  float cycle=8.+floor(rand(col+56.)*5.);
  float progress=mod(rowCoord+rand(col+80.)*cycle,cycle);
  // Short streams taper away behind a quiet cool-lime leading mark.
  float tail=smoothstep(0.,.40,progress)*(1.-smoothstep(4.0,7.8,progress));
  float head=exp(-pow((progress-.78)/.65,2.));
  float sparse=step(.065,rand(row+col*311.+93.));
  float inset=smoothstep(.01,.10,vUv.x)*(1.-smoothstep(.90,.99,vUv.x))
             *smoothstep(.02,.13,vUv.y)*(1.-smoothstep(.87,.98,vUv.y));
  float alpha=clamp(inset*sparse*mark*(.22*tail+.32*head),0.,.50);
  vec3 tint=mix(uTeal,uLime,clamp(head*.76,0.,1.));
  gl_FragColor=vec4(tint,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

function seeded(seed:number){
  let s=(seed^0x675de9a3)>>>0
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}

export default {
  kind:'effect',id:'digital-rain',title:'Digital Rain',
  create(ctx){
    const group=new THREE.Group();group.name='digital-rain'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height,ctx.seed].every(Number.isFinite)||
      w<.06||h<.06||ctx.width<=0||ctx.height<=0)return{group,update(){}}
    const rng=seeded(ctx.seed^(ctx.mode==='back'?0x2e6dd9ce:0))
    const seed=1+Math.floor(rng()*511)
    const columns=Math.max(1,Math.min(ctx.mobile?16:24,Math.floor(w/.25)))
    const rows=Math.max(3,Math.min(ctx.mobile?24:36,Math.round(h/.20)))
    const teal=new THREE.Color().setRGB(.11+.06*rng(),.44+.12*rng(),.42+.10*rng())
    const lime=new THREE.Color().setRGB(.62+.08*rng(),.82+.10*rng(),.23+.07*rng())
    const geometry=new THREE.PlaneGeometry(w*.96,h*.96)
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,uniforms:{uTime:{value:0},uSeed:{value:seed},
        uColumns:{value:columns},uRows:{value:rows},uTeal:{value:teal},uLime:{value:lime}},
      transparent:true,depthTest:true,depthWrite:false,toneMapped:true,
      blending:THREE.NormalBlending,side:THREE.DoubleSide
    })
    material.forceSinglePass=true
    const mesh=new THREE.Mesh(geometry,material)
    mesh.name='digital-glyph-strip';mesh.position.set((minX+maxX)/2,(minY+maxY)/2,.77)
    mesh.renderOrder=7;group.add(mesh)
    let retained=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))retained=frame.time
      material.uniforms.uTime.value=retained
    }
    return{group,update}
  }
} satisfies EffectAsset

