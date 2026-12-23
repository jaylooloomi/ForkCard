import * as THREE from 'three'
import { paintFinishedText,paintFinishedRule } from './card-finish'
import { curlPoint } from './curl-math'
import { cardLocalRect } from './card-orientation'
import { drawQrTileFrame } from './card-qr'
import portraitFibresUrl from './assets/legacy/materials/paper-studio/portrait-fibres.png'
const portraitFibresImage=typeof Image==='undefined'?null:new Image()
if(portraitFibresImage)portraitFibresImage.src=portraitFibresUrl

// A separate transient paper mesh is drawn only during a turn. It captures live
// card art and printed fields, including the real QR bitmap, rather than using
// the concept mockup as a texture.
export function snapshotFace(face:HTMLElement,source:HTMLCanvasElement) {
  const screenBox=face.getBoundingClientRect(), rotated=document.documentElement.dataset.cardOrientation==='rotated'
  const localRect=(element:Element)=>cardLocalRect(element.getBoundingClientRect(),screenBox,rotated)
  const box=localRect(face), scale=Math.min(2,1200/Math.max(box.width,box.height))
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(1,Math.round(box.width*scale));canvas.height=Math.max(1,Math.round(box.height*scale))
  const ctx=canvas.getContext('2d')!
  ctx.scale(scale,scale)
  const customMaterial=document.documentElement.dataset.customMaterial==='true'
  const finish=document.documentElement.dataset.textFinish||'ink'
  const rootStyle=finish==='ink'&&!customMaterial?null:getComputedStyle(document.documentElement)
  const finishPalette={ink:rootStyle?.getPropertyValue?.('--asset-ink').trim()||'#372d26',accent:rootStyle?.getPropertyValue?.('--asset-accent').trim()||'#97774e',background:rootStyle?.getPropertyValue?.('--asset-background').trim()||'#f4e5d0'}
  const paper=ctx.createLinearGradient(0,0,box.width,box.height);paper.addColorStop(0,'#fff3e1');paper.addColorStop(1,'#eddbc1')
  ctx.fillStyle=customMaterial?getComputedStyle(face).backgroundColor:paper;ctx.fillRect(0,0,box.width,box.height)
  // Match the default portrait's genuine seeded fibre layer during the turn.
  if(!customMaterial&&portraitFibresImage?.complete&&portraitFibresImage.naturalWidth){
    const layer=getComputedStyle(face,'::before')
    if(layer.display!=='none'&&layer.backgroundImage.includes('portrait-fibres')){
      const opacity=Math.max(0,Math.min(1,Number(layer.opacity)||0))
      ctx.globalAlpha=opacity;ctx.drawImage(portraitFibresImage,0,0,box.width,box.height);ctx.globalAlpha=1
    }
  }
  const scene=face.querySelector<HTMLCanvasElement>('canvas.real-scene')!
  const rect=localRect(scene)
  if(rect.width&&rect.height&&source.width){
    const art=document.createElement('canvas');art.width=source.width;art.height=source.height
    const a=art.getContext('2d')!;a.drawImage(source,0,0)
    if(rect.height <box.height*.95){a.globalCompositeOperation='destination-in';const fade=a.createLinearGradient(0,0,0,art.height*.24);fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');a.fillStyle=fade;a.fillRect(0,0,art.width,art.height)}
    ctx.drawImage(art,rect.left-box.left,rect.top-box.top,rect.width,rect.height)
  }
  for(const el of face.querySelectorAll<HTMLElement>('.foil-divider,h1,h2,p,#qr-caption,#profile-links a')){
    if(el.hidden||!el.getClientRects().length)continue
    const r=localRect(el),s=getComputedStyle(el)
    if(el.classList.contains('foil-divider')){
      if(finish!=='ink')paintFinishedRule(ctx,r.left-box.left,r.top-box.top,r.width,r.height,finish,finishPalette)
      else{ctx.fillStyle=customMaterial?s.backgroundColor:'#b68d57';ctx.fillRect(r.left-box.left,r.top-box.top,r.width,r.height)}
      continue
    }
    if(el.id==='qr-caption')continue
    const text=el.textContent?.trim()||'';if(!text)continue
    ctx.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily;ctx.fillStyle=s.color;ctx.textBaseline='top'
    if('letterSpacing' in ctx)ctx.letterSpacing=s.letterSpacing==='normal'?'0px':s.letterSpacing
    const padding=parseFloat(s.paddingLeft)||0,x=r.left-box.left+padding,available=r.width-padding
    const size=parseFloat(s.fontSize),step=parseFloat(s.lineHeight)||size*1.2
    if(el.parentElement?.classList.contains('expertise')&&padding>0){
      ctx.fillStyle=finishPalette.accent;ctx.fillRect(r.left-box.left,r.top-box.top+size*.58,box.width*.0105,Math.max(.4,box.width*.0013));ctx.fillStyle=s.color
    }
    const paint=(line:string,y:number)=>{
      if(el.id==='name'||el.id==='agents'){
        if(finish!=='ink'){paintFinishedText(ctx,line,x,y,available,size,finish,finishPalette);return}
      }
      ctx.fillText(line,x,y)
    }
    let line='', y=r.top-box.top
    for(const char of text){if(ctx.measureText(line+char).width>available&&line){paint(line,y);line=char;y+=step}else line+=char}
    paint(line,y)
  }
  const qr=face.querySelector<HTMLCanvasElement>('#qr-code'),tile=face.querySelector<HTMLElement>('#qr-link')
  if(qr&&tile&&!tile.hidden){const r=localRect(tile),b=localRect(qr);drawQrTileFrame(ctx,r.left-box.left,r.top-box.top,r.width,r.height,parseFloat(getComputedStyle(tile).borderTopWidth)||1);ctx.drawImage(qr,b.left-box.left,b.top-box.top,b.width,b.height);const caption=tile.querySelector<HTMLElement>('#qr-caption')!;const c=localRect(caption),s=getComputedStyle(caption);ctx.font=s.fontWeight+' '+s.fontSize+' '+s.fontFamily;ctx.fillStyle=s.color;ctx.textAlign='center';ctx.fillText(caption.textContent||'',c.left+c.width/2-box.left,c.top-box.top)}
  return canvas
}

export function createPageCurl(canvas:HTMLCanvasElement){
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setClearColor(0,0)
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2))
  renderer.outputColorSpace=THREE.SRGBColorSpace
  const scene=new THREE.Scene()
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,12);camera.position.set(0,0,5);camera.lookAt(0,0,0)
  scene.add(new THREE.HemisphereLight(0xffffff,0x8c6c43,1.5))
  const lamp=new THREE.DirectionalLight(0xfff0d6,2);lamp.position.set(-2,3,5);scene.add(lamp)
  let geo:THREE.PlaneGeometry|null=null, front:THREE.Mesh|null=null, reverse:THREE.Mesh|null=null, orig:Float32Array|null=null
  let direction:1|-1=1, width=1,height=1
  function clear(){
    for(const m of [front,reverse])if(m){scene.remove(m);const mat=m.material as THREE.MeshStandardMaterial;mat.map?.dispose();mat.dispose()}
    geo?.dispose();geo=front=reverse=null;orig=null;canvas.hidden=true
  }
  function start(a:HTMLCanvasElement,b:HTMLCanvasElement,dir:1|-1){
    clear();direction=dir;width=a.width/a.height;height=1
    canvas.hidden=false
    renderer.setSize(canvas.clientWidth||a.width,canvas.clientHeight||a.height,false)
    camera.left=-width/2;camera.right=width/2;camera.top=.5;camera.bottom=-.5;camera.updateProjectionMatrix()
    geo=new THREE.PlaneGeometry(width,height,54,12)
    orig=new Float32Array((geo.getAttribute('position').array as Float32Array))
    const tex=(im:HTMLCanvasElement,mirror=false)=>{const t=new THREE.CanvasTexture(im);t.colorSpace=THREE.SRGBColorSpace;if(mirror){t.repeat.x=-1;t.offset.x=1}return t}
    front=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex(a),roughness:.87,metalness:0,side:THREE.FrontSide}))
    reverse=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:tex(b,true),roughness:.94,metalness:0,side:THREE.BackSide}))
    scene.add(front,reverse);show(0)
  }
  function show(progress:number){
    if(!geo||!orig)return
    const position=geo.getAttribute('position')
    for(let i=0;i<position.count;i++){const p=curlPoint(orig[i*3],orig[i*3+1],width,height,progress,direction);position.setXYZ(i,p.x,p.y,p.z)}
    position.needsUpdate=true;geo.computeVertexNormals();renderer.render(scene,camera)
  }
  return {start,show,clear,dispose(){clear();renderer.dispose()}}
}
export type PageCurl=ReturnType<typeof createPageCurl>
