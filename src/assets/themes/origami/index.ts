import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original sculptural paper-fold workshop. Every crease is an actual facet edge. */
const theme={
  kind:'theme',id:'origami',title:'Origami',
  create(ctx){
    if(ctx.mode==="front")return frontC("origami",ctx)
    const group=new THREE.Group();group.name='theme:origami'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return{group,update(){}}
    let seed=(ctx.seed>>>0)^0x73ca7421
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const scene=new THREE.Group();scene.name='origami:studio';scene.rotation.x=.43;scene.rotation.y=-.20;group.add(scene)
    const mat=(color:number,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness})
    // Fine original seeded paper fibres, with subtle overlapping antialiased strands.
    const n=ctx.mobile?96:160,pixels=new Uint8Array(n*n*4),lum=new Float32Array(n*n).fill(247)
    for(let i=0;i<lum.length;i++)lum[i]+=(rand()-.5)*7
    for(let i=0;i<(ctx.mobile?180:360);i++){
      let x=rand()*n,y=rand()*n,angle=rand()*Math.PI*2,len=3+rand()*14
      for(let f=0;f<Math.ceil(len*2);f++){
        const t=f/(len*2),xx=x+Math.cos(angle)*len*t, yy=y+Math.sin(angle)*len*t+.35*Math.sin(t*Math.PI)
        const ix=(Math.round(xx)+n)%n,iy=(Math.round(yy)+n)%n
        lum[iy*n+ix]-=1.5+4*Math.sin(t*Math.PI)
      }
    }
    for(let i=0;i<lum.length;i++){const v=Math.round(Math.max(217,Math.min(255,lum[i])));pixels.set([v,v,v,255],i*4)}
    const fibers=new THREE.DataTexture(pixels,n,n);fibers.colorSpace=THREE.SRGBColorSpace;fibers.wrapS=fibers.wrapT=THREE.RepeatWrapping;fibers.generateMipmaps=true;fibers.minFilter=THREE.LinearMipmapLinearFilter;fibers.magFilter=THREE.LinearFilter;fibers.needsUpdate=true
    const paper=(color:number)=>new THREE.MeshPhysicalMaterial({color,map:fibers,roughness:.94,metalness:0,side:THREE.DoubleSide,vertexColors:true,sheen:.12,sheenRoughness:.95,sheenColor:0xffffff})
    const ivory=paper(0xf9eee0),red=paper(0xb75746), coral=paper(0xe99b90),soft=paper(0xf1c3ac),green=paper(0xa5ab84)
    const wood=mat(0x946644,.82),woodEdge=mat(0x62452e,.86),lining=mat(0xcaa87c,.94)
    const box=new THREE.BoxGeometry(1,1,1)
    function mesh(parent:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,name:string,x=0,y=0,z=0){
      const o=new THREE.Mesh(g,m);o.name='origami:'+name;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
    }
    function timber(parent:THREE.Group,name:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,m=wood){const o=mesh(parent,box,m,name,x,y,z);o.scale.set(sx,sy,sz);return o}
    // Solid low tray, inset surface and narrow lip. The paper sculptures sit on it.
    timber(scene,'wood-tray',0,-.10,0,5.9,.23,3.18,woodEdge)
    timber(scene,'tray-lining',0,.035,0,5.66,.08,2.94,lining)
    for(const z of [-1.52,1.52])timber(scene,'tray-rim',0,.115,z,5.9,.19,.13)
    for(const x of [-2.88,2.88])timber(scene,'tray-rim',x,.115,0,.14,.19,3)
    // Triangles are deliberately unshared: their normals and narrow tinted face
    // highlights make the crease facets readable from oblique viewing angles.
    type V=[number,number,number];type F=[number,number,number,number?]
    function folded(vertices:V[],faces:F[]){
      const positions:number[]=[],uv:number[]=[],colors:number[]=[]
      for(const [a,b,c,shade=1] of faces)for(const i of [a,b,c]){
        const v=vertices[i];positions.push(...v);uv.push(v[0]*.27+v[1]*.13+.5,v[2]*.28+v[1]*.16+.5);colors.push(shade,shade,shade)
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g
    }
    const bird=new THREE.Group();bird.name='origami:crane';bird.position.set(-.72,.21,.05);bird.rotation.y=.18;scene.add(bird)
    // Origami diamond body: a bird-base collapsed into paper folds with a raised crease ridge.
    mesh(bird,folded([[0,.36,.82],[-.40,.27,0],[0,.52,-.64],[.40,.27,0],[0,.86,.04],[0,.02,.02]],
      [[0,1,4,.91],[1,2,4,.83],[2,3,4,.98],[3,0,4,1],[1,0,5,.82],[2,1,5,.79],[3,2,5,.91],[0,3,5,.94]]),ivory,'crane-diamond-body')
    // Neck is a reverse-folded angular three-segment ridge rising to a folded pointed head.
    mesh(bird,folded([[0,.32,.72],[-.14,.38,.63],[.14,.38,.63],[0,1.39,.88],[-.082,1.34,.84],[.082,1.34,.84],[0,1.61,1.17],[-.055,1.48,1.00],[.055,1.48,1.00],[0,1.47,1.42]],
      [[0,1,3,.90],[1,4,3,.84],[0,3,2,1],[2,3,5,.96],[3,4,6,.89],[4,7,6,.83],[3,6,5,1],[5,6,8,.94],[6,7,9,.88],[6,9,8,1],[7,8,9,.84]]),ivory,'crane-reverse-fold-neck')
    // Tall triangular tail opposed to the head; closed paper kite facets.
    mesh(bird,folded([[0,.36,-.52],[-.17,.29,-.45],[.17,.29,-.45],[0,1.01,-1.31],[0,.30,-.94]],
      [[0,1,3,.86],[0,3,2,.99],[1,4,3,.82],[4,2,3,.92]]),ivory,'crane-tail')
    const wings:THREE.Group[]=[]
    for(const sign of [-1,1]){
      const hinge=new THREE.Group();hinge.name='origami:wing-hinge-'+(sign<0?'left':'right');hinge.position.set(sign*.33,.66,.02);bird.add(hinge);wings.push(hinge)
      // Root crease, leading and trailing facets and pointed tapered outer tip.
      const pts:V[]=[[0,0,.54],[0,0,-.40],[sign*.75,.20,.32],[sign*1.63,.05,-.12],[sign*.76,-.06,-.55],[sign*.32,.03,-.09],[sign*1.14,.11,-.06]]
      mesh(hinge,folded(pts,[[0,2,5,.96],[2,6,5,1],[2,3,6,.97],[3,4,6,.91],[4,5,6,.87],[1,5,4,.83],[0,5,1,.88]]),ivory,'crane-folded-wing-'+(sign<0?'left':'right'))
    }
    // Compact red geometric lotus: six angular double-layer petals with bent creases.
    const flower=new THREE.Group();flower.name='origami:folded-lotus';flower.position.set(1.56,.17,-.48);scene.add(flower)
    const petal=folded([[0,0,0],[-.27,.12,.32],[.27,.12,.32],[0,.22,.34],[0,.49,.66],[-.11,.32,.57],[.11,.32,.57]],
      [[0,1,3,.89],[0,3,2,1],[1,5,3,.95],[5,4,3,.82],[3,4,6,1],[2,3,6,.94]])
    for(let ring=0;ring<2;ring++){
      const count=6
      for(let k=0;k<count;k++){
        const p=mesh(flower,petal,ring?soft:coral,'lotus-petal-'+ring+'-'+k)
        p.rotation.y=k/count*Math.PI*2+ring*Math.PI/6
        p.scale.setScalar(ring?.68:1);p.position.y=ring*.065
      }
    }
    // One deliberately unfinished single square with raised corner from diagonal and
    // midline folds. The tilted triangular flap pivots on the actual diagonal crease.
    const sheet=new THREE.Group();sheet.name='origami:practice-sheet';sheet.position.set(1.41,.11,.88);sheet.rotation.y=-.12;scene.add(sheet)
    const basePts:V[]=[[-.63,0,-.51],[.63,0,-.51],[-.63,0,.51],[.63,0,.51],[0,.015,0]]
    mesh(sheet,folded(basePts,[[0,1,4,1],[0,4,2,.94],[2,4,3,.91],[1,3,4,.88]]),green,'practice-crease-sheet')
    const flap=new THREE.Group();flap.name='origami:diagonal-fold-hinge';flap.position.set(0,.028,0);flap.rotation.y=-Math.atan2(1.02,1.26);sheet.add(flap)
    const leaf=new THREE.Group();leaf.name='origami:diagonal-fold-leaf';flap.add(leaf)
    mesh(leaf,folded([[-.81,0,0],[.81,0,0],[.03,0,.77],[0,.013,.26]],[[0,2,3,.93],[0,3,1,.98],[1,3,2,.88]]),green,'practice-diagonal-fold')
    // Stacked miniature sheets with individual visible paper-layer bevel-like edges.
    for(let i=0;i<5;i++){
      const colors=[red,ivory,green,ivory,red]
      const q=mesh(scene,folded([[-.44,0,-.37],[.44,0,-.37],[.44,0,.37],[-.44,0,.37],[0,.012,0]],[[0,1,4,1],[1,2,4,.98],[2,3,4,.91],[3,0,4,.96]]),colors[i],'paper-stack-layer-'+i, -2.05+.015*i,.105+i*.026,.99-.012*i)
      q.rotation.y=.1+i*.035
    }
    // Fit actual projected geometry; margin accounts for slow hinged wing/crease motion.
    const b=new THREE.Box3().setFromObject(scene,true),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),scale=.80*Math.min(w/size.x,h/size.y)
    group.scale.set(scale,scale,Math.min(scale,.46));group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2-center.x*scale,(ctx.bounds.minY+ctx.bounds.maxY)/2-center.y*scale,.60)
    const phase=rand()*Math.PI*2
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      const fold=.16+.10*Math.sin(t*.64+phase)
      wings[0].rotation.z=-fold;wings[1].rotation.z=fold
      leaf.rotation.x=-.24-.19*(.5+.5*Math.sin(t*.47+phase+.4))
      flower.rotation.y=.035*Math.sin(t*.50+phase+.9)
    }
    update({time:0,delta:0,motion:false});return{group,update}
  }
} satisfies ThemeAsset
export default theme
