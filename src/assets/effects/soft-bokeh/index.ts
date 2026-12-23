import * as THREE from 'three'
import type { AssetFrame, EffectAsset } from '../../contract'

// A photograph's defocused highlights are *discs of confusion*, not glowing
// particles. This plane composites a few broad, gently polygonal aperture
// images in linear light, with a shallow rim and progressively defocused core.
const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform vec2 uScale;
uniform vec4 uDiscs[DISC_COUNT]; // center, radius, softness/depth
uniform vec3 uTints[DISC_COUNT];
uniform vec2 uLens[DISC_COUNT]; // blade count, aperture angle
varying vec2 vUv;
const float PI=3.141592653589793;
void main() {
  // Coordinates preserve optical aspect ratio even in tall margin rectangles.
  vec2 q=vUv*uScale;
  vec3 premul=vec3(0.);
  float coverage=0.;
  for(int i=0;i<DISC_COUNT;i++){
    vec4 d=uDiscs[i];
    vec2 p=(q-d.xy)/d.z;
    float r=length(p);
    // Blend circular blur towards a rotated rounded iris (6–8 blades).
    float blades=uLens[i].x;
    float stepAngle=2.*PI/blades;
    float angle=atan(p.y,p.x)-uLens[i].y;
    float radial=cos(mod(angle+stepAngle*.5,stepAngle)-stepAngle*.5);
    float aperture=mix(r,r*radial/cos(PI/blades),.23+.13*(1.-d.w));
    // Nearer out-of-focus regions are softer and broad; distant highlights
    // retain a faint aperture rim. Never form a hard circle or additive glow.
    float blur=mix(.16,.36,d.w);
    float edge=1.-smoothstep(1.-blur,1.,aperture);
    float core=1.-smoothstep(.04,.97,aperture);
    float rim=exp(-pow((aperture-.79)/(.10+blur*.24),2.));
    float vignette=.88+.12*sin(dot(p,vec2(2.4,-1.7))+.5);
    float alpha=edge*(.105+.073*core+.053*rim)*vignette;
    alpha*=mix(.95,.76,d.w);
    vec3 tint=uTints[i];
    // A proper normal-alpha over composite. Accumulated alpha is capped
    // below so overlapping discs never overwhelm the printed card.
    premul=tint*alpha+premul*(1.-alpha);
    coverage=alpha+coverage*(1.-alpha);
  }
  float edgeFade=smoothstep(0.,.04,min(vUv.x,1.-vUv.x))*
                 smoothstep(0.,.04,min(vUv.y,1.-vUv.y));
  float alpha=min(coverage,.38)*edgeFade;
  if(alpha<.002) discard;
  gl_FragColor=vec4(premul/max(coverage,.0001),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const TAU=Math.PI*2
const PERIOD=96
const PALETTE=['#efcda2','#f2e4c9','#c6dce6','#e8d0d5','#b9d8d3','#dfd9f0']
function rng(seed:number,back:boolean){
  let s=((seed>>>0)^(back?0x7c450dcf:0xd58722d1))>>>0
  return ()=>{
    s=(s+0x6d2b79f5)>>>0
    let t=s
    t=Math.imul(t^(t>>>15),t|1)
    t^=t+Math.imul(t^(t>>>7),t|61)
    return ((t^(t>>>14))>>>0)/4294967296
  }
}

export default {
  kind:'effect',id:'soft-bokeh',title:'Soft bokeh',
  create(ctx){
    const group=new THREE.Group()
    group.name='soft-bokeh'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
       w<.05||h<.05||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const pad=Math.min(w,h)*.025
    const width=w-2*pad,height=h-2*pad
    const short=Math.min(width,height)
    const scale=new THREE.Vector2(width/short,height/short)
    const count=ctx.mobile?10:16
    const random=rng(ctx.seed,ctx.mode==='back')
    const discs:THREE.Vector4[]=[],tints:THREE.Color[]=[],lens:THREE.Vector2[]=[]
    const parameters:{depth:number;radius:number;fx:number;fy:number;phase:number;spin:number;frequency:number;angle:number}[]=[]
    const tall=scale.y>=scale.x
    // Stagger across the long axis and split cross-axis lanes, so the
    // defocused aperture images are spaced rather than piling into a blob.
    for(let i=0;i<count;i++){
      const depth=.12+random()*.83
      const radius=.105+.17*depth+random()*.025
      const longFrac=(i+.25+random()*.5)/count
      const across=.24+(i%2)*.44+(random()-.5)*.13
      const fx=tall?across:longFrac,fy=tall?longFrac:across
      parameters.push({depth,radius,fx,fy,phase:random()*TAU,spin:random()*TAU,
        frequency:random()<.7?1:2,angle:random()*TAU})
      discs.push(new THREE.Vector4())
      tints.push(new THREE.Color(PALETTE[Math.floor(random()*PALETTE.length)]))
      lens.push(new THREE.Vector2(6+Math.floor(random()*3),0))
    }
    // Analytic time, periodic and deterministic; reduced motion freezes
    // existing proportions. No animation scheduler or orphaned resources.
    let phase=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))
        phase=(((frame.time%PERIOD)+PERIOD)%PERIOD)/PERIOD*TAU
      for(let i=0;i<count;i++){
        const d=parameters[i]
        const t=phase*d.frequency+d.phase
        const radius=d.radius*(1+.04*Math.sin(t+d.spin))
        const margin=d.radius*1.04+.045
        const fx=d.fx+.047*Math.sin(t)
        const fy=d.fy+.034*Math.cos(t+d.spin)
        const cx=margin+(scale.x-2*margin)*THREE.MathUtils.clamp(fx,0,1)
        const cy=margin+(scale.y-2*margin)*THREE.MathUtils.clamp(fy,0,1)
        discs[i].set(cx,cy,radius,d.depth)
        lens[i].y=d.angle+.11*Math.sin(t+d.spin)
      }
    }
    const geometry=new THREE.PlaneGeometry(width,height)
    const material=new THREE.ShaderMaterial({
      defines:{DISC_COUNT:count},
      uniforms:{uScale:{value:scale},uDiscs:{value:discs},uTints:{value:tints},uLens:{value:lens}},
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,side:THREE.FrontSide
    })
    const plane=new THREE.Mesh(geometry,material)
    plane.name='defocused-aperture-discs'
    plane.position.set((minX+maxX)/2,(minY+maxY)/2,.78)
    plane.renderOrder=5
    group.add(plane)
    update({time:0,delta:0,motion:false})
    // Mesh traversal owns the plane and material; the optical field needs no
    // textures, timers, extra buffer allocations or subscriptions.
    return {group,update}
  }
} satisfies EffectAsset
