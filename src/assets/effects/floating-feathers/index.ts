import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n))
const fract=(x:number)=>x-Math.floor(x)
function rng(seed:number){let s=(seed^0x28a173eb)>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
/** A feather's rachis and left/right vane are an actual tapered curved mesh.
 * Unequal vane widths, a bowed central spine and edge scallops make this
 * look like a falling feather rather than a leaf or flat billboard. */
function featherGeometry(mobile:boolean){
  const rows=mobile?26:42, cols=10, positions:number[]=[],uvs:number[]=[],indices:number[]=[]
  // Includes a long narrow unbarbed quill, an asymmetric vane and a sharp tip.
  for(let i=0;i<=rows;i++){
    const t=i/rows,y=-1+2*t
    const v=clamp((t-.13)/.87,0,1)
    const shape=Math.pow(Math.max(0,Math.sin(Math.PI*v)),.70)*(1-.28*v)
    const spine=.10*Math.sin(Math.PI*t)-.055*t*t
    const edgeNotch=1-.055*(i%3===1?1:0)
    const left=Math.max(.010,.28*shape*edgeNotch),right=Math.max(.008,.39*shape*edgeNotch)
    for(let j=0;j<=cols;j++){
      const f=j/cols*2-1
      const w=f<0?left:right
      const x=spine+f*w
      const edge=Math.pow(Math.abs(f),1.5)
      // True cross-vane camber and longitudinal curvature.
      const z=.13*Math.sin(Math.PI*t)+.10*t*t+.09*edge*shape+.05*f*t*shape
      positions.push(x,y,z);uvs.push(j/cols,t)
    }
  }
  const stride=cols+1
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=i*stride+j,b=a+1,c=a+stride,d=c+1
    indices.push(a,b,c,b,d,c)
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2))
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
  return g
}
/** Self-authored texels: a creamy central rachis and individually ribbed,
 * slightly splayed barbs, with branching fine interference barbules. */
function featherTexture(seed:number,mobile:boolean){
  const width=mobile?64:96,height=mobile?128:192,data=new Uint8Array(width*height*4)
  const rand=rng(seed)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const t=(y+.5)/height,u=(x+.5)/width,f=2*u-1,side=f<0?-1:1,dist=Math.abs(f)
    const shaftWidth=.06*(1-.58*t)+.012
    const shaft=t<.13?1:1-THREE.MathUtils.smoothstep(dist,shaftWidth,shaftWidth+.035)
    // Barbs fan upward, increasingly swept as they approach the tip.
    const bend=t-(.18+.11*t)*dist+.018*side*Math.sin(dist*Math.PI)
    const line=Math.abs(Math.sin(Math.PI*(bend*73+.22*Math.sin(dist*3.4))))
    const rib=Math.pow(1-line,5)
    const branch=Math.pow(.5+.5*Math.sin((bend*148+dist*9)*Math.PI),9)
    const pigment=.92-.20*rib-.04*branch-.10*Math.pow(dist,3)+.03*Math.sin(t*11+side*.7)+(rand()-.5)*.028
    const base=clamp(pigment+.035*shaft,0,1)
    const off=(y*width+x)*4
    data[off]=Math.round(255*base)
    data[off+1]=Math.round(255*clamp(base-.024-.032*shaft,0,1))
    data[off+2]=Math.round(255*clamp(base-.061-.044*shaft,0,1))
    data[off+3]=255
  }
  const tex=new THREE.DataTexture(data,width,height,THREE.RGBAFormat)
  tex.colorSpace=THREE.SRGBColorSpace
  tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}
type Feather={phase:number;speed:number;lane:number;radius:number;drift:number;spin:number;offset:number;depth:number}
const palette=['#f5e7cf','#e4d4ba','#e7e7d8','#ddd2c8','#e0d9c3','#d1d6d7']
const floatingFeathers={
  kind:'effect',id:'floating-feathers',title:'Floating Feathers',
  create(ctx){
    const group=new THREE.Group();group.name='floating-feathers'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.08||h<.08||ctx.width<=0||ctx.height<=0)return{group,update(){}}
    const rand=rng(ctx.seed^(ctx.mode==='back'?0x33165e:0))
    const count=ctx.mobile?7:12,g=featherGeometry(ctx.mobile)
    const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.86,metalness:0,side:THREE.DoubleSide,map:featherTexture(ctx.seed,ctx.mobile)})
    const mesh=new THREE.InstancedMesh(g,material,count)
    mesh.name='curved-feather-vane-instances';mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(mesh)
    const shell=g.boundingSphere!.radius+g.boundingSphere!.center.length()
    // Use a conservative full 3D sphere envelope, including all rotated vertices.
    const broad=w>6,limit=Math.min(w*.20,h*.105,ctx.width*(broad?.05:.034))
    const feathers:Feather[]=[]
    for(let i=0;i<count;i++){
      const depth=.22+.78*rand()
      const radius=limit*(.65+.35*depth)*(.79+.21*rand())
      feathers.push({phase:fract((i+.26*rand())/count),speed:(.036+.030*depth+.013*rand())*(broad?1.23:1),lane:broad?(i+.1+.8*rand())/count:rand(),radius,drift:Math.min(w*.16,radius*(broad?2.5:1.8))*(.62+.38*rand()),spin:(rand()-.5)*1.1,offset:rand()*Math.PI*2,depth})
      mesh.setColorAt(i,new THREE.Color(palette[i%palette.length]))
    }
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    const pose=new THREE.Object3D()
    function paint(t:number){
      for(let i=0;i<count;i++){
        const f=feathers[i],phase=fract(f.phase+t*f.speed)
        const margin=f.radius*shell*1.05
        const fade=THREE.MathUtils.smoothstep(phase,0,.11)*(1-THREE.MathUtils.smoothstep(phase,.86,1))
        const size=f.radius*Math.max(.001,fade)
        const baseline=minX+margin+f.lane*(w-2*margin)
        const breeze=f.drift*(.7*Math.sin(t*.64+f.offset)+.3*Math.cos(t*.98+f.offset*1.4))
        pose.position.set(clamp(baseline+breeze,minX+margin,maxX-margin),maxY-margin-phase*(h-2*margin),.82+.17*f.depth)
        pose.rotation.set(.65*Math.sin(t*.72+f.offset),.95*Math.sin(t*.46+f.offset),f.offset+t*f.spin+.38*Math.sin(t*.66+f.offset))
        pose.scale.setScalar(size)
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    paint(0)
    return{group,update(frame){if(frame.motion&&Number.isFinite(frame.time))paint(frame.time)}}
  }
} satisfies EffectAsset
export default floatingFeathers

