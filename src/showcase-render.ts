/** Original, deterministic product-photography layouts. No remote imagery. */
export const showcasePresets=['floating','stacked','handheld','marble'] as const
export type ShowcasePreset=typeof showcasePresets[number]
export type Point=readonly [number,number]
export type Quad=readonly [Point,Point,Point,Point]
type Card={side:0|1;quad:Quad;depth:number;shadow:number;stack?:number}
export const SHOWCASE_WIDTH=1800,SHOWCASE_HEIGHT=1200
const p=(x:number,y:number):Point=>[x,y]
const q=(a:Point,b:Point,c:Point,d:Point):Quad=>[a,b,c,d]
export const layouts:Record<ShowcasePreset,readonly Card[]>={
 floating:[
  {side:1,quad:q(p(1052,173),p(1570,292),p(1499,584),p(963,462)),depth:13,shadow:36},
  {side:1,quad:q(p(154,575),p(752,511),p(833,886),p(195,948)),depth:14,shadow:42},
  {side:0,quad:q(p(440,265),p(1390,398),p(1264,953),p(293,774)),depth:19,shadow:56}
 ],
 stacked:[
  {side:1,quad:q(p(784,163),p(1522,342),p(1458,770),p(704,549)),depth:9,stack:12,shadow:28},
  {side:0,quad:q(p(247,390),p(1048,289),p(1212,740),p(354,878)),depth:9,stack:15,shadow:34}
 ],
 handheld:[
  {side:1,quad:q(p(169,245),p(600,174),p(673,440),p(219,512)),depth:9,shadow:22},
  {side:0,quad:q(p(490,282),p(1427,349),p(1353,874),p(442,768)),depth:10,shadow:24}
 ],
 marble:[
  {side:1,quad:q(p(813,167),p(1476,369),p(1331,669),p(633,443)),depth:12,shadow:28},
  {side:0,quad:q(p(245,503),p(1018,387),p(1222,793),p(407,936)),depth:13,shadow:32}
 ]
}
/** Exact projective mapping (not linear bilinear warping); the four source
 * corners are sent to the quad. Subdivision is solely for Canvas2D rasterization. */
export function projectQuad(quad:Quad,u:number,v:number):Point{
 const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=quad
 const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3
 const dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3
 const den=dx1*dy2-dx2*dy1
 const g=Math.abs(den)<1e-10?0:(dx3*dy2-dx2*dy3)/den
 const h=Math.abs(den)<1e-10?0:(dx1*dy3-dx3*dy1)/den
 const a=x1-x0+g*x1,b=x3-x0+h*x3,c=x0
 const d=y1-y0+g*y1,e=y3-y0+h*y3,f=y0
 const divisor=1+g*u+h*v
 return [(a*u+b*v+c)/divisor,(d*u+e*v+f)/divisor]
}
/** Map source triangle onto destination by solving six affine coefficients. */
export function triangleAffine(s:readonly [Point,Point,Point],d:readonly [Point,Point,Point]){
 const [[x0,y0],[x1,y1],[x2,y2]]=s,[[a0,b0],[a1,b1],[a2,b2]]=d
 const det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
 if(Math.abs(det)<1e-9)throw Error('Degenerate showcase triangle')
 const a=((a1-a0)*(y2-y0)-(a2-a0)*(y1-y0))/det
 const c=((x1-x0)*(a2-a0)-(x2-x0)*(a1-a0))/det
 const b=((b1-b0)*(y2-y0)-(b2-b0)*(y1-y0))/det
 const d1=((x1-x0)*(b2-b0)-(x2-x0)*(b1-b0))/det
 return [a,b,c,d1,a0-a*x0-c*y0,b0-b*x0-d1*y0] as const
}
function path(ctx:CanvasRenderingContext2D,points:readonly Point[]){
 ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath()
}
function fill(ctx:CanvasRenderingContext2D,points:readonly Point[],color:string|CanvasGradient){
 path(ctx,points);ctx.fillStyle=color;ctx.fill()
}
function offset(quad:Quad,x:number,y:number){return quad.map(([a,b])=>[a+x,b+y]) as unknown as Quad}
function drawTriangle(ctx:CanvasRenderingContext2D,img:HTMLCanvasElement,s:readonly [Point,Point,Point],d:readonly [Point,Point,Point]){
 // 0.55px overlap covers antialiased seams; enclosing quad clips edge bleed.
 const cx=(d[0][0]+d[1][0]+d[2][0])/3,cy=(d[0][1]+d[1][1]+d[2][1])/3
 const clip=d.map(([x,y])=>{const r=Math.hypot(x-cx,y-cy)||1;return [x+(x-cx)*.55/r,y+(y-cy)*.55/r] as Point})
 ctx.save();path(ctx,clip);ctx.clip();ctx.transform(...triangleAffine(s,d));ctx.drawImage(img,0,0);ctx.restore()
}
function texture(ctx:CanvasRenderingContext2D,img:HTMLCanvasElement,quad:Quad){
 const nx=16,ny=12
 ctx.save();path(ctx,quad);ctx.clip()
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const a=x/nx,b=y/ny,c=(x+1)/nx,d=(y+1)/ny
  const uv=q(p(a,b),p(c,b),p(c,d),p(a,d))
  const src=uv.map(([u,v])=>p(u*img.width,v*img.height)),dst=uv.map(([u,v])=>projectQuad(quad,u,v))
  drawTriangle(ctx,img,[src[0],src[1],src[2]],[dst[0],dst[1],dst[2]])
  drawTriangle(ctx,img,[src[0],src[2],src[3]],[dst[0],dst[2],dst[3]])
 }
 ctx.restore()
}
function random(seed:number){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function noise(ctx:CanvasRenderingContext2D,seed:number,opacity=.035){
 const r=random(seed);ctx.save();for(let i=0;i<42000;i++){
  ctx.fillStyle=r()>.5?'rgba(255,255,255,'+opacity+')':'rgba(0,0,0,'+opacity+')'
  const x=r()*SHOWCASE_WIDTH,y=r()*SHOWCASE_HEIGHT;ctx.fillRect(x,y,1+r()*2,1+r()*2)
 }ctx.restore()
}
function background(ctx:CanvasRenderingContext2D,preset:ShowcasePreset){
 const w=SHOWCASE_WIDTH,h=SHOWCASE_HEIGHT
 const color=preset==='floating'?['#e0d1bd','#a68f76','#645247']:preset==='stacked'?['#e0e2e3','#aeb2b4','#72777c']:preset==='marble'?['#456352','#224c41','#102d29']:['#55504b','#242627','#0e1115']
 const g=ctx.createRadialGradient(w*.28,h*.15,25,w*.55,h*.62,w*.85);g.addColorStop(0,color[0]);g.addColorStop(.55,color[1]);g.addColorStop(1,color[2]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 if(preset==='floating'){
  ctx.save();ctx.filter='blur(72px)';ctx.fillStyle='#f9e2bf66';ctx.fillRect(-200,0,480,h);ctx.fillStyle='#4b383966';ctx.fillRect(1450,-100,600,h);ctx.restore()
 }else if(preset==='marble'){
  const top=q(p(68,388),p(1284,65),p(1760,671),p(404,1131))
  const bottom=offset(top,0,70);fill(ctx,[top[3],top[2],bottom[2],bottom[3]],'#727e74')
  fill(ctx,[top[0],top[3],bottom[3],bottom[0]],'#8c948a')
  const stone=ctx.createLinearGradient(0,100,w,h);stone.addColorStop(0,'#f0ede4');stone.addColorStop(.45,'#d2d3cb');stone.addColorStop(1,'#9da79e')
  fill(ctx,top,stone);ctx.save();path(ctx,top);ctx.clip();const rand=random(137)
  for(let n=0;n<55;n++){
   const y=-200+rand()*1500,x=-500+rand()*400;ctx.beginPath();ctx.moveTo(x,y)
   ctx.bezierCurveTo(380,y+rand()*400-200,820,y+rand()*400-220,2000,y-300-rand()*200)
   ctx.lineWidth=0.8+rand()*8;ctx.strokeStyle='rgba(64,79,70,'+(0.025+rand()*.12)+')';ctx.stroke()
  }
  ctx.restore()
 }
 noise(ctx,124)
}
function card(ctx:CanvasRenderingContext2D,source:HTMLCanvasElement,entry:Card){
 const {quad,depth,shadow}=entry,count=entry.stack??1,total=depth*count
 // The dark contact shadow extends from the physical lower edge, not image pixels.
 ctx.save();ctx.shadowColor='rgba(12,8,5,.48)';ctx.shadowBlur=shadow;ctx.shadowOffsetX=shadow*.27;ctx.shadowOffsetY=shadow*.62
 fill(ctx,offset(quad,7,total+10),'rgba(20,17,13,.22)');ctx.restore()
 const corner=offset(quad,0,total)
 const edge=ctx.createLinearGradient(quad[1][0],quad[1][1],corner[2][0],corner[2][1]);edge.addColorStop(0,'#cfc5b2');edge.addColorStop(.6,'#9f9687');edge.addColorStop(1,'#776e62')
 fill(ctx,[quad[1],quad[2],corner[2],corner[1]],edge);fill(ctx,[quad[2],quad[3],corner[3],corner[2]],edge)
 if(count>1){
  for(let i=1;i<count;i++){const [,,c,d]=offset(quad,0,i*depth)
   ctx.beginPath();ctx.moveTo(...d);ctx.lineTo(...c);ctx.strokeStyle=i%2?'#bdb29e':'#7e766a';ctx.lineWidth=.9;ctx.stroke()
  }
 }
 texture(ctx,source,quad)
 path(ctx,quad);ctx.strokeStyle='rgba(255,245,221,.38)';ctx.lineWidth=1.6;ctx.stroke()
}
/** Photograph generated for ForkCard: native blank card at these actual
 * image coordinates. Restore only the source thumb occlusions after projecting
 * the user's actual exported face. No identity or pre-existing lettering. */
export const handQuad:Quad=q(p(227,199),p(1307,198),p(1307,826),p(228,827))
function photographHand(ctx:CanvasRenderingContext2D,face:HTMLCanvasElement,photo:CanvasImageSource,x:number,y:number,w:number){
 const scale=w/1536
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
 ctx.drawImage(photo,0,0,1536,1024);texture(ctx,face,handQuad)
 // Preserve naturally overlapping thumbs with source photo on their curved outlines.
 ctx.save();ctx.beginPath();ctx.moveTo(227,736);ctx.bezierCurveTo(249,743,268,770,277,800);ctx.bezierCurveTo(281,814,277,832,270,846);ctx.lineTo(227,846);ctx.closePath();ctx.clip();ctx.drawImage(photo,0,0,1536,1024);ctx.restore()
 ctx.save();ctx.beginPath();ctx.moveTo(1307,737);ctx.bezierCurveTo(1283,740,1258,759,1250,785);ctx.bezierCurveTo(1244,800,1241,821,1247,843);ctx.lineTo(1307,843);ctx.closePath();ctx.clip();ctx.drawImage(photo,0,0,1536,1024);ctx.restore()
 ctx.restore()
}
export function renderShowcase(front:HTMLCanvasElement,back:HTMLCanvasElement,preset:ShowcasePreset,createCanvas=()=>document.createElement('canvas'),handPhoto?:CanvasImageSource){
 if(front.width!==1500||front.height!==900||back.width!==1500||back.height!==900)throw Error('Showcase requires exact card faces')
 const canvas=createCanvas();canvas.width=SHOWCASE_WIDTH;canvas.height=SHOWCASE_HEIGHT
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable')
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';background(ctx,preset)
 if(preset==='handheld'){
  if(!handPhoto)throw Error('Handheld studio asset unavailable')
  photographHand(ctx,front,handPhoto,40,100,900)
  photographHand(ctx,back,handPhoto,860,495,900)
 }else for(const entry of layouts[preset])card(ctx,entry.side===0?front:back,entry)
 return canvas
}
