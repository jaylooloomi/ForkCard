// Original procedural cotton fibre microtexture, no licensed/external image.
// One seeded full-sheet raster; no repeating tile, no runtime generation required.
export const WIDTH=384, HEIGHT=672, SEED=813, MAX_ALPHA=64, OPACITY=.76
export function generatePortraitFibres(seed=SEED){
 let state=seed>>>0
 function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const data=new Uint8Array(WIDTH*HEIGHT*4)
 const dark=[151,118,82],light=[255,249,236]
 function mark(x,y,pigment,alpha){
   if(x<0||y<0||x>=WIDTH||y>=HEIGHT)return
   const p=(y*WIDTH+x)*4
   const a=Math.max(0,Math.min(MAX_ALPHA,Math.round(alpha/4)*4))
   if(a<=data[p+3])return
   data[p]=pigment[0];data[p+1]=pigment[1];data[p+2]=pigment[2];data[p+3]=a
 }
 // Soft, irregular short-scale pulp mottling, optical speckle and pressed texture.
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
   const f=Math.sin(x*.047+y*.031)*Math.cos(y*.038-x*.023)+.5*Math.sin(x*.019-y*.053)
   const v=rand()+f*.18
   if(v>.58)mark(x,y,light,4+rand()*12); else if(v<.42)mark(x,y,dark,4+rand()*12)
 }
 function stroke(ax,ay,bx,by,r,pigment,alpha){
   const dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy
   for(let y=Math.floor(Math.min(ay,by)-r-1);y<=Math.ceil(Math.max(ay,by)+r+1);y++)
    for(let x=Math.floor(Math.min(ax,bx)-r-1);x<=Math.ceil(Math.max(ax,bx)+r+1);x++){
      const t=Math.max(0,Math.min(1,den?((x+.5-ax)*dx+(y+.5-ay)*dy)/den:0))
      const d=Math.hypot(x+.5-ax-t*dx,y+.5-ay-t*dy)
      const coverage=Math.max(0,Math.min(1,r+.5-d))
      if(coverage>0)mark(x,y,pigment,alpha*coverage)
    }
 }
 // Short bent randomly oriented fibres; lengths vary without parallel stripe repetition.
 for(let i=0;i<7300;i++){
   const x=rand()*WIDTH, y=rand()*HEIGHT, angle=rand()*Math.PI*2
   const length=1.4+Math.pow(rand(),1.9)*10.2+(rand()<.045?8*rand():0)
   const dx=Math.cos(angle)*length,dy=Math.sin(angle)*length
   const bend=(rand()-.5)*length*.34
   const controlX=x+dx*.52-Math.sin(angle)*bend,controlY=y+dy*.52+Math.cos(angle)*bend
   const pigment=rand()<.49?dark:light
   const alpha=20+rand()*44,r=.14+rand()*.47
   let lastX=x,lastY=y
   for(let j=1;j<=3;j++){
     const t=j/3,k=1-t
     const xx=k*k*x+2*k*t*controlX+t*t*(x+dx),yy=k*k*y+2*k*t*controlY+t*t*(y+dy)
     stroke(lastX,lastY,xx,yy,r,pigment,alpha*(.65+.35*Math.sin(Math.PI*(j-.5)/3)))
     lastX=xx;lastY=yy
   }
 }
 return data
}
