import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { AssetSelection } from './assets/contract'
import { createSurface, createArt, disposeArt, ART_WIDTH, ART_HEIGHT } from './assets/runtime'
import { studioEnvironment, bowNormals } from './assets/kit/studio'
import { FrameGovernor } from './frame-governor'

type Mode = 'front' | 'back'
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
const attempt=<T>(label:string,make:()=>T)=>{try{return make()}catch(e){console.warn(label+' factory failed',e);return undefined}}

/** Shared by every scene on the page: what one look taught about this machine holds for the next. */
const governor=new FrameGovernor()
/** The card host: a physical slab in a product-photography light tent, an optional miniature
 * world printed on it, and a full-card effect overlay. Assets never touch the renderer or the clock. */
export function createPaperScene(canvas:HTMLCanvasElement, mode:Mode, assets:AssetSelection={legacyEffect:'none'}, /** exact pixel size for exports, whatever the screen */output?:{width:number;height:number}) {
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'default'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap
  renderer.outputColorSpace=THREE.SRGBColorSpace
  // Neutral keeps printed stock and brand colours true while rolling off specular highlights.
  renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1
  renderer.setClearColor(0,0);renderer.info.autoReset=false
  const scene=new THREE.Scene()
  const camera=new THREE.OrthographicCamera(-5,5,3.125,-3.125,.1,40);camera.position.set(0,0,14)
  const substrate=new THREE.Group(),stage=new THREE.Group();scene.add(substrate,stage)
  const mobile=window.matchMedia('(pointer: coarse), (max-width:600px), (max-height:550px) and (orientation:landscape)').matches
  const ctx={mode,width:ART_WIDTH,height:ART_HEIGHT,mobile,seed:mode==='front'?813:919}
  const surface=attempt('Material',()=>createSurface(assets.material,ctx))
  const lit={...ctx,backdrop:surface?.background??'#f4e5d0',stock:(surface?.surface as THREE.MeshPhysicalMaterial|undefined)?.normalMap??undefined}
  const theme=attempt('Theme',()=>createArt(assets.theme,lit,'theme'))
  const strength={value:clamp(assets.effectStrength??1,0,1)}
  const effect=attempt('Effect',()=>createArt(assets.effect,lit,'effect',strength))
  let environment=studioEnvironment(renderer);scene.environment=environment.texture
  const key=new THREE.DirectionalLight(0xfff3e4,1.55);key.position.set(-4.6,6.2,8.5)
  const rim=new THREE.DirectionalLight(0xdfe9ff,.45);rim.position.set(7,-3,5);scene.add(key,rim)
  const stock=surface?.surface??new THREE.MeshPhysicalMaterial({color:0xf4ead9,roughness:.92}),edge=surface?.edge??stock
  const slab=(w:number,h:number,d:number,r:number,z:number,m:THREE.Material)=>{const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,4,r),m);o.position.z=z;substrate.add(o);return o}
  slab(9.99,6.24,.24,.12,0,edge)
  bowNormals(slab(9.96,6.21,.08,.04,.105,stock).geometry)
  if(theme)stage.add(theme.group)
  if(effect){stage.add(effect.group);effect.group.visible=strength.value>0}
  let frame=0,active=false,motion=true,disposed=false,lastFrame=0
  const start=performance.now(),clock=()=>(performance.now()-start)/1000
  const pointer={x:0,y:0},look={x:0,y:0}
  const onPointer=(e:PointerEvent)=>{pointer.x=clamp(e.clientX/Math.max(1,window.innerWidth)*2-1,-1,1);pointer.y=clamp(1-e.clientY/Math.max(1,window.innerHeight)*2,-1,1)}
  window.addEventListener('pointermove',onPointer,{passive:true})
  const live=surface?.surface.userData.live as {uTime:{value:number};uLook:{value:THREE.Vector2}}|undefined
  function update(time:number){
    const delta=clamp(time-lastFrame,0,.1);lastFrame=time
    const ease=1-Math.exp(-delta*4);look.x+=(pointer.x-look.x)*ease;look.y+=(pointer.y-look.y)*ease
    const info={time,delta,motion,look}
    // The light tent breathes slowly around the card, so metal, glass and foil are always alive.
    scene.environmentRotation.set(motion?.07*Math.sin(time*.21)-look.y*.10:0,motion?.20*Math.sin(time*.27)+look.x*.22:0,0)
    if(live){live.uTime.value=motion?time:0;live.uLook.value.set(motion?look.x+.35*Math.sin(time*.27):0,motion?look.y+.2*Math.sin(time*.21):0)}
    theme?.update(info);effect?.update(info)
  }
  function draw(world=true){
    renderer.info.reset()
    if(world&&theme?.prerender)theme.prerender(renderer,canvas.width/(camera.right-camera.left))
    renderer.render(scene,camera)
  }
  // A still picture costs nothing, so it is always drawn at full resolution.
  const share=()=>output||!motion?1:governor.quality.scale
  let fitted=1
  function layout(){
    fitted=share()
    const ratio=output?1:clamp(window.devicePixelRatio||1,1,1.8)*fitted, w=output?.width??Math.max(1,canvas.clientWidth),h=output?.height??Math.max(1,canvas.clientHeight)
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
    // The 90:54 physical card is slightly wider than the authored artwork world.
    const height=Math.max(ART_HEIGHT,ART_WIDTH*h/w),width=height*w/h
    camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix()
    substrate.scale.set(width/ART_WIDTH,height/ART_HEIGHT,1);stage.position.y=-(height-ART_HEIGHT)/2
    if(effect){effect.group.position.y=-stage.position.y;effect.group.scale.set(width/ART_WIDTH,height/ART_HEIGHT,1)}
  }
  // A frame that nobody has asked for yet would link every shader one by one on this thread.
  let drawn=false
  const present=()=>{drawn=true;draw()}
  update(0);layout()
  const observer=new ResizeObserver(()=>{layout();if(drawn)draw()});observer.observe(canvas)
  // The browser may drop the GPU context and hand back an empty one: everything drawn only once is gone.
  const onRestored=()=>{
    environment=studioEnvironment(renderer);scene.environment=environment.texture;theme?.restore?.()
    layout();if(drawn)draw()
  }
  canvas.addEventListener('webglcontextrestored',onRestored)
  governor.renew()
  let count=0
  function tick(now:number){
    if(disposed)return
    frame=requestAnimationFrame(tick)
    if(!active)return
    // Without motion every frame is identical; the one on screen stays valid.
    if(!motion&&drawn){governor.rest();return}
    governor.frame(now);if(fitted!==share())layout()
    update(clock());drawn=true;draw(++count%governor.quality.world===0)
  }
  frame=requestAnimationFrame(tick)
  function activate(v:boolean){if(v!==active)governor.active+=v?1:-1;active=v;governor.rest()}
  return {
    palette:surface?{ink:surface.ink,accent:surface.accent,background:surface.background}:undefined,
    get quality(){return governor.level},
    renderedMaterial:!!surface,renderedTheme:!!theme,renderedEffect:!!effect,
    /** Compile every shader in parallel before the first frame. Optional: drawing works without it, only slower. */
    async prepare(wanted:()=>boolean=()=>true){
      theme?.compile?.(renderer);renderer.compile(scene,camera)
      while(!disposed&&wanted()&&!renderer.getContext().isContextLost()&&renderer.info.programs?.some(p=>!(p as unknown as {isReady():boolean}).isReady()))await new Promise(r=>setTimeout(r,12))
    },
    capture(){present();const snap=document.createElement('canvas');snap.width=canvas.width;snap.height=canvas.height;snap.getContext('2d')!.drawImage(canvas,0,0);return snap},
    /** Deterministic review frame: draws one exact timestamp, independent of the wall clock. */
    renderAt(time:number){activate(false);lastFrame=Math.max(0,time-1/60);update(time);present();return renderer.info.render},
    setActive(v:boolean){activate(v);if(v){update(clock());present()}},
    setMotion(v:boolean){motion=v;if(fitted!==share())layout();if(active){update(clock());present()}},
    /** Fades the effect, 0–1, without building anything again. */
    setEffectStrength(v:number){
      strength.value=clamp(v,0,1);if(!effect)return
      effect.group.visible=strength.value>0
      // With movement on, the next frame shows it anyway.
      if(active&&drawn&&!motion)draw()
    },
    dispose(){
      activate(false);disposed=true;cancelAnimationFrame(frame);canvas.removeEventListener('webglcontextrestored',onRestored);observer.disconnect();window.removeEventListener('pointermove',onPointer)
      theme?.dispose?.();effect?.dispose?.();surface?.dispose?.()
      disposeArt(scene);environment.dispose();renderer.dispose()
    }
  }
}
export type PaperScene=ReturnType<typeof createPaperScene>
