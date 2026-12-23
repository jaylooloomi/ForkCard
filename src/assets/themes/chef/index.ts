import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { AssetFrame, ThemeAsset } from '../../contract'

const TAU=Math.PI*2
const fract=(x:number)=>x-Math.floor(x)
const hash=(x:number,seed:number)=>fract(Math.sin(x*137.17+seed*.097+17.39)*43758.5453)
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(a:number)=>a*a*(3-2*a)

// Seeded, anisotropic timber streaks, not a photo or a flat painted stripe.
function boardTexture(seed:number,n:number){
  const pixels=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n
    const ring=12*v+.30*Math.sin(u*12+v*2)+.20*Math.sin(u*28+v*11)
    const band=.5+.32*Math.sin(TAU*ring)+.12*Math.sin(TAU*ring*3)
    const grain=.72*band+.28*hash(y*n+x,seed)
    const stripe=Math.exp(-Math.pow((fract(6*v)-.5)*27,2))
    const i=(y*n+x)*4
    pixels[i]=Math.round(142+70*grain-11*stripe)
    pixels[i+1]=Math.round(85+60*grain-9*stripe)
    pixels[i+2]=Math.round(44+48*grain-8*stripe)
    pixels[i+3]=255
  }
  const texture=new THREE.DataTexture(pixels,n,n,THREE.RGBAFormat)
  texture.name='chef:walnut-grain';texture.colorSpace=THREE.SRGBColorSpace
  texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter
  texture.generateMipmaps=true;texture.needsUpdate=true;return texture
}

// A real hollow profile, including interior floor, curved inner wall and rolled rim.
function panGeometry(seg:number){
  const profile=[[0,.051],[.23,.051],[.34,.068],[.39,.105],[.43,.158],[.442,.183],[.453,.191],[.466,.182],[.471,.166],[.433,.090],[.394,.018],[.350,0],[0,0]]
  const g=new THREE.LatheGeometry(profile.slice().reverse().map(([r,y])=>new THREE.Vector2(r,y)),seg)
  g.computeVertexNormals();return g
}
function plateGeometry(seg:number){
  const profile=[[0,.035],[.28,.035],[.36,.047],[.43,.087],[.48,.102],[.49,.091],[.46,.045],[.36,.009],[.24,0],[0,0]]
  return new THREE.LatheGeometry(profile.slice().reverse().map(([r,y])=>new THREE.Vector2(r,y)),seg)
}
function tomatoGeometry(n:number){
  const g=new THREE.SphereGeometry(1,n,Math.max(8,n/2))
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x)
    const s=1+.055*Math.cos(5*a)*(1-y*y)
    p.setXYZ(i,x*s, .90*y,z*s)
  }
  p.needsUpdate=true;g.computeVertexNormals();return g
}
function leafGeometry(mobile:boolean){
  const p:number[]=[],ix:number[]=[],colors:number[]=[],c0=new THREE.Color(0x326343),c1=new THREE.Color(0x8dc25b)
  const rows=mobile?9:17,cols=mobile?4:7
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const u=i/rows,v=2*j/cols-1,wide=.075*Math.pow(Math.sin(Math.PI*u),.7)
    const ripple=.008*Math.sin(u*23+v*4)*(1-Math.abs(v))
    p.push(u*.28,(.038*Math.sin(Math.PI*u)+.021*Math.abs(v)*Math.sin(Math.PI*u)+ripple),wide*v)
    const col=c0.clone().lerp(c1,.16+.48*(1-Math.abs(v))+.12*Math.sin(u*17))
    colors.push(col.r,col.g,col.b)
    if(i<rows&&j<cols){const a=i*(cols+1)+j,b=a+cols+1;ix.push(a,a+1,b,a+1,b+1,b)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();return g
}

const chef={
  kind:'theme',id:'chef',title:'Chef',
  create(ctx){
    if(ctx.mode==="front")return frontC("chef",ctx)
    const group=new THREE.Group();group.name='theme:chef'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(!(w>0&&h>0&&[minX,maxX,minY,maxY].every(Number.isFinite)))return{group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const mobile=ctx.mobile, seg=mobile?16:32
    const standard=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const steel=standard(0xc0c6c3,.26,.86),darkSteel=standard(0x3b4142,.46,.7)
    const iron=standard(0x444a46,.6,.45),black=standard(0x24292b,.7),brass=standard(0xa88955,.43,.64)
    const tomato=new THREE.MeshPhysicalMaterial({color:0xbc2927,roughness:.44,clearcoat:.42,clearcoatRoughness:.32})
    const cherry=new THREE.MeshPhysicalMaterial({color:0xe7a444,roughness:.42,clearcoat:.26})
    const green=standard(0x486839,.69),carrot=standard(0xe78a3a,.67),carrotCore=standard(0xf4ac5c,.72)
    const board=new THREE.MeshStandardMaterial({color:0xffffff,map:boardTexture(ctx.seed,mobile?64:128),roughness:.64})
    const enamel=new THREE.MeshPhysicalMaterial({color:0xf5eddd,roughness:.32,clearcoat:.48,clearcoatRoughness:.27})
    const counter=standard(0x465951,.62),leafMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.8})
    const mesh=(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Object3D,x:number,y:number,z:number,W:number,H:number,D:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(W,H,D,mobile?1:2,r),m,x,y,z)
    const cylinder=(p:THREE.Object3D,r1:number,r2:number,H:number,m:THREE.Material,x:number,y:number,z:number)=>
      mesh(p,new THREE.CylinderGeometry(r1,r2,H,seg),m,x,y,z)
    const tomatoGeo=tomatoGeometry(seg),leafGeo=leafGeometry(mobile)
    const veg=(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,s:number)=>{
      const v=mesh(p,tomatoGeo,m,x,y,z);v.scale.setScalar(s);return v
    }
    const leaf=(p:THREE.Object3D,x:number,y:number,z:number,a:number,s=1)=>{
      const l=mesh(p,leafGeo,leafMat,x,y,z);l.rotation.y=a;l.scale.setScalar(s);return l
    }
    box(rig,0,.075,0,4.72,.15,1.62,.065,counter)
    box(rig,0,.177,0,4.68,.07,1.58,.035,steel)
    // A professional miniature stainless pan on an induction top.
    box(rig,-1.62,.292,-.08,1.26,.17,1.28,.05,darkSteel)
    box(rig,-1.62,.39,-.08,1.16,.045,1.18,.03,black)
    const ring=mesh(rig,new THREE.TorusGeometry(.43,.009,6,seg*2),steel,-1.62,.416,-.08);ring.rotation.x=Math.PI/2
    const stoveHandle=box(rig,-1.18,.347,.61,.24,.047,.06,.015,brass)
    stoveHandle.name='chef:control-accent'
    const pan=new THREE.Group();pan.position.set(-1.62,.422,-.08);rig.add(pan)
    const skillet=mesh(pan,panGeometry(seg*2),steel);skillet.name='chef:hollow-skillet'
    const handle=box(pan,-.55,.13,.32,.54,.072,.115,.034,darkSteel);handle.rotation.y=.37
    const panRivet=cylinder(pan,.037,.036,.018,steel,-.40,.145,.215);panRivet.rotation.x=Math.PI/2
    // Carefully arranged vegetables on the warm steel interior.
    veg(pan,tomato,-.15,.14,.08,.085)
    veg(pan,cherry,.11,.135,-.15,.068)
    leaf(pan,.08,.12,.118,2.1,.72)
    leaf(pan,-.16,.12,-.16,-.7,.82)
    const panCarrot=cylinder(pan,.060,.060,.065,carrot,-.04,.129,.19);panCarrot.rotation.y=.73
    // Thick cutting board with defined bevel and stepped cut edge.
    box(rig,-.18,.268,.05,1.43,.17,1.17,.065,board)
    box(rig,-.18,.366,.05,1.39,.035,1.13,.022,board)
    const vegRoot=new THREE.Group();vegRoot.position.set(-.10,.39,.04);rig.add(vegRoot)
    veg(vegRoot,tomato,-.39,.091,-.18,.113)
    leaf(vegRoot,-.39,.195,-.18,.38,.35)
    veg(vegRoot,cherry,-.15,.070,-.23,.082)
    leaf(vegRoot,-.04,.027,.04,.7,1.12)
    leaf(vegRoot,.04,.025,.15,-.85,.94)
    const carrotBody=cylinder(vegRoot,.064,.103,.45,carrot,.26,.081,-.18)
    carrotBody.rotation.z=Math.PI/2.48;carrotBody.rotation.x=.19
    for(let i=0;i<3;i++){
      const x=-.41+i*.14,z=.26
      cylinder(vegRoot,.060,.065,.045,carrot,x,.03,z)
      cylinder(vegRoot,.024,.024,.004,carrotCore,x,.055,z)
    }
    // The plating scene with genuine sunken ceramic plate and enamel rim.
    const plate=new THREE.Group();plate.position.set(1.48,.224,.11);rig.add(plate)
    const dish=mesh(plate,plateGeometry(seg*2),enamel);dish.name='chef:ceramic-plate'
    const plateRim=mesh(plate,new THREE.TorusGeometry(.452,.008,5,seg*2),brass,0,.091,0);plateRim.rotation.x=Math.PI/2
    leaf(plate,-.22,.065,-.09,-.24,1.2)
    leaf(plate,-.07,.066,.20,1.7,1)
    leaf(plate,.07,.068,.04,2.75,.86)
    veg(plate,cherry,.15,.108,-.15,.08)
    veg(plate,tomato,-.10,.114,-.18,.087)
    // A slender plating spoon carrying a single cherry tomato, moving in a gentle
    // deterministic arc. In reduced motion it sits neatly over the finished dish.
    const garnishRig=new THREE.Group();garnishRig.name='chef:plating-spoon';rig.add(garnishRig)
    const spoonBowl=mesh(garnishRig,new THREE.SphereGeometry(1,seg,8),steel,0,0,0)
    spoonBowl.scale.set(.135,.028,.205)
    const spoonHandle=box(garnishRig,0,0,.44,.072,.037,.58,.018,steel)
    spoonHandle.name='chef:spoon-handle'
    const garnish=veg(garnishRig,tomato,0,.105,0,.080);garnish.name='chef:carried-garnish'
    const stem=leaf(garnishRig,-.027,.172,.01,.6,.28);stem.name='chef:garnish-stem'
    // Three broad smooth strip-like wisps. Delicate alpha, no flicker, no particles
    // in the title/QR zone; real curled mesh and a height-faded vertex alpha shader.
    const wisps:THREE.Mesh[]=[]
    for(let k=0;k<(mobile?2:3);k++){
      const p:number[]=[],alpha:number[]=[],ix:number[]=[],n=mobile?15:26
      for(let i=0;i<=n;i++){
        const t=i/n,center=.065*Math.sin(t*6.4+k*.9)+.041*Math.sin(t*11+k)
        const half=.025+.040*t
        for(const sign of [-1,1]){p.push(center+sign*half,t*.56,0);alpha.push(Math.sin(Math.PI*t)*(.34+.20*(1-t)))}
        if(i<n){const j=i*2;ix.push(j,j+1,j+2,j+1,j+3,j+2)}
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('softAlpha',new THREE.Float32BufferAttribute(alpha,1));g.setIndex(ix)
      const m=new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,side:THREE.DoubleSide,
        uniforms:{opacity:{value:.47}},
        vertexShader:'attribute float softAlpha; varying float vOpacity; void main(){vOpacity=softAlpha; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader:'varying float vOpacity; uniform float opacity; void main(){gl_FragColor=vec4(0.84,0.90,0.86,vOpacity*opacity);}'
      })
      const o=mesh(pan,g,m,-.16+k*.17,.16,-.04+k*.038);o.castShadow=false;o.receiveShadow=false;o.name='chef:steam-'+k
      wisps.push(o)
    }
    const phase=TAU*hash(1,ctx.seed)
    const update=(frame:AssetFrame)=>{
      const moving=frame.motion&&Number.isFinite(frame.time)
      const time=moving?frame.time:0
      const wave=moving?.5+.5*Math.sin(time*.58+phase):1
      const lift=smooth(wave)
      garnishRig.position.set(mix(.18,1.48,lift),.51+.24*Math.sin(Math.PI*lift),mix(.10,-.06,lift))
      garnishRig.rotation.y=mix(-.41,-.78,lift)
      garnishRig.rotation.z=.06*Math.sin(Math.PI*lift)
      for(let i=0;i<wisps.length;i++){
        const o=wisps[i],q=moving?time*.58+phase+i*1.7:0
        o.rotation.y=.13+.29*i+.18*Math.sin(q)
        o.position.x=-.16+i*.17+(moving?.026*Math.sin(q):0)
        o.scale.y=1+(moving?.11*Math.cos(q):0)
      }
    }
    const scale=.88*Math.min(w/5.08,h/1.55)
    group.scale.set(scale,scale,Math.min(.46,scale))
    group.position.set((minX+maxX)/2,(minY+maxY)/2-.75*scale,.54)
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
}satisfies ThemeAsset

export default chef
