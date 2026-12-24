import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

type P=readonly [number,number]
type Station={x:number;y:number;z:number;s:number;i:number;j:number}
const PITCH=.80,ROW=.66,soft=(a:number,b:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
/** One thin sheet of satin beads hangs above the card and breathes in a slow swell. Rods join two beads only while they are near;
 * now and then a single message is handed on, bead by bead, round the edge of the card. */
export default {
 kind:'effect',id:'node-network',title:'Node network',
 create:ctx=>createFx(ctx,'node-network',fx=>{
  const front=fx.face==='front'
  // The sheet is whole along the edges and opens where the copy and the miniature stand.
  const room=(x:number,y:number)=>front
   ?.84*(1-soft(-4.35,-3.9,x)*soft(1.7,1.2,x)*soft(-1.60,-1.30,y))*(1-soft(2,1,x)*soft(.2,.9,y))-.70*soft(1.1,1.6,x)*soft(4.5,4.,x)*soft(-2.6,-2.1,y)*soft(2.9,2.4,y)
   :Math.max(soft(2.5,3.3,Math.abs(x)),.9*soft(-2.05,-2.3,y))*(x<-4.1?1-soft(.6,1.4,y):1-soft(-.75,-.35,y))
  let nodes:Station[]=[]
  for(let j=0;j<11;j++)for(let i=0;i<14;i++){const x=(i-6.5+(j&1?.25:-.25))*PITCH,y=(j-5)*ROW+.18,a=fx.rand(),b=fx.rand(),c=fx.rand(),keep=fx.rand(),s=fx.rand()
   if(Math.abs(x)<5.6&&Math.abs(y)<3.6&&keep<room(x,y))nodes.push({x:x+(a-.5)*.26,y:y+(b-.5)*.28,z:(front?.5+.44*Math.sin(x*.62+y*.95+3.9):.42+.62*soft(1.6,4.4,Math.abs(x)))+(c-.5)*.12,s,i,j})}
  const pairs=()=>{const at=new Map(nodes.map((n,k)=>[n.i+','+n.j,k])),out:[number,number][]=[];nodes.forEach((n,k)=>{for(const [di,dj] of [[1,0],[n.j&1?1:0,1],[n.j&1?0:-1,1]] as const){const m=at.get((n.i+di)+','+(n.j+dj));if(m!==undefined)out.push([k,m])}});return out}
  // Every bead belongs to a closed mesh: loose ends would read as dirt.
  let links=pairs();for(let n=-1;n!==nodes.length;){n=nodes.length;const degree=nodes.map((_,k)=>links.filter(l=>l.includes(k)).length);nodes=nodes.filter((_,k)=>degree[k]!>1);links=pairs()}
  // The way of a message: shortest path through the beads nearest to a few way points.
  const near=(p:P)=>nodes.reduce((b,n,k)=>Math.hypot(n.x-p[0],n.y-p[1])<Math.hypot(nodes[b]!.x-p[0],nodes[b]!.y-p[1])?k:b,0)
  const path=(from:number,to:number)=>{const cost=nodes.map(()=>1e9),prev=nodes.map(()=>-1),open=new Set(nodes.map((_,k)=>k));cost[from]=0
   while(open.size){let u=-1;for(const k of open)if(u<0||cost[k]!<cost[u]!)u=k;open.delete(u);if(u===to||cost[u]!>=1e9)break
    for(const [a,b] of links)if(a===u||b===u){const v=a===u?b:a,d=cost[u]!+Math.hypot(nodes[a]!.x-nodes[b]!.x,nodes[a]!.y-nodes[b]!.y);if(d<cost[v]!){cost[v]=d;prev[v]=u}}}
   const out=[to];while(prev[out[0]!]!>=0)out.unshift(prev[out[0]!]!);return out[0]===from?out:[]}
  const ways:P[][]=front?[[[-4.8,.3],[-4.5,-1.9],[-1.2,-2.4],[1.6,-2.5]],[[2.2,-2.8],[4.7,-2.2],[4.7,1.4],[2.6,2.8]]]:[[[-4.8,.5],[-4.6,-1.4],[-3.6,-2.8],[-.4,-2.9]],[[4.6,-1.],[4.4,-2.2],[2.6,-2.9],[.4,-2.9]]]
  const hop=nodes.map(()=>[-1,0]),lane=links.map(()=>[-1,0,1]);let longest=1
  ways.forEach((w,r)=>{const stops=w.map(near),line:number[]=[stops[0]!];for(let k=1;k<stops.length;k++)line.push(...path(stops[k-1]!,stops[k]!).slice(1))
   line.forEach((n,k)=>{if(hop[n]![0]!<0)hop[n]=[k,r];if(k){const p=line[k-1]!,l=links.findIndex(([a,b])=>a===p&&b===n||a===n&&b===p);if(l>=0&&lane[l]![0]!<0)lane[l]=[k-1,r,links[l]![0]===p?1:-1]}});longest=Math.max(longest,line.length)})
  const COMMON=/* glsl */`
  uniform float uHops;const float HOP=1.35;
  /* Neighbours move with one long swell, so the lattice opens and closes instead of jittering. */
  vec3 station(vec4 h){vec2 p=h.xy+.20*vec2(sin(uTime*.23+h.x*.85+h.y*.6),cos(uTime*.19+h.x*.6-h.y*.95))+.05*vec2(sin(uTime*.41+h.w*40.),cos(uTime*.37+h.w*70.));p*=.95+.11*h.z;return vec3(p+uLook*(h.z-.45)*vec2(.20,.13),h.z);}
  /* The sheet floats: the nearer the bead, the further and softer its shadow on the stock. */
  vec2 fall(float z){return vec2(.35,-.94)*mix(.025,.125,z);}
  float radius(float z){return mix(.019,.068,z*z);}
  /* Hops since the message of this route left its first bead. */
  float clock(float route){return mod(uTime/HOP+route*(uHops+5.)*.5,uHops+5.);}
  vec3 ink(){return mix(vec3(.20,.27,.34),vec3(.78,.87,.95),uDark);}vec3 acc(){return mix(vec3(.0,.50,.52),vec3(.24,.90,.84),uDark);}
  float stage(vec2 p){return ${front?'1.-.30*smoothstep(1.2,2.,p.x)*smoothstep(4.8,4.2,p.x)':'1.-.55*smoothstep(4.,2.6,abs(p.x))'};}`
  const hops={uHops:{value:longest}},quad=new THREE.PlaneGeometry(2,2),mesh=(attrs:Record<string,[number[],number]>,count:number,vertex:string,fragment:string,name:string)=>{
   const g=new THREE.InstancedBufferGeometry();g.index=quad.index;g.setAttribute('position',quad.getAttribute('position'));for(const [key,[data,size]] of Object.entries(attrs))g.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(data),size));g.instanceCount=count
   const m=new THREE.Mesh(g,fx.material(COMMON+vertex,COMMON+fragment,hops));m.position.z=1.05;m.frustumCulled=false;m.name=name;fx.group.add(m)}
  const home=(k:number)=>{const n=nodes[k]!;return[n.x,n.y,n.z,n.s]}
  mesh({aA:[links.flatMap(l=>home(l[0])),4],aB:[links.flatMap(l=>home(l[1])),4],aLane:[lane.flat(),3]},links.length,/* glsl */`
  attribute vec4 aA,aB;attribute vec3 aLane;varying vec2 vU,vP,vZ,vS;varying vec4 vI;varying vec2 vN;
  void main(){vec3 a=station(aA),b=station(aB);vec2 d=b.xy-a.xy;float L=length(d);d/=L;vec2 n=vec2(-d.y,d.x),s=fall(.5*(a.z+b.z));float along=(position.x*.5+.5)*L;vU=vec2(along,position.y*.21);vS=vec2(dot(s,d),dot(s,n));
   vI=vec4(L,mix(a.z,b.z,position.x*.5+.5),smoothstep(1.03,.90,L),aLane.x);vN=aLane.yz;vZ=vec2(a.z,b.z);vP=a.xy+d*along+n*vU.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,0.,1.);}`,/* glsl */`
  varying vec2 vU,vP,vZ,vS;varying vec4 vI;varying vec2 vN;
  void main(){float px=fwidth(vU.y)*.72,L=vI.x,z=vI.y,near=vI.z,w=mix(.0045,.0108,z),h=max(w,px*.6),y=abs(vU.y),line=smoothstep(h+px*.6,h-px*.6,y)*w/h;
   /* A rod grows out of both beads and stops short of them: a drawn joint, not a tangle. */
   vec2 g=vec2(radius(vZ.x),radius(vZ.y))+mix(.022,.040,z);float half_=(.5*L+.11)*near,end=smoothstep(g.x,g.x+.02,vU.x)*smoothstep(L-g.y,L-g.y-.02,vU.x),grown=end*(1.-smoothstep(half_-.10,half_,min(vU.x,L-vU.x)));
   float sb=mix(.018,.055,z),sh=exp(-pow((vU.y-vS.y)/sb,2.))*(w/sb)*smoothstep(g.x,g.x+.08,vU.x-vS.x)*smoothstep(L-g.y,L-g.y-.08,vU.x-vS.x);
   vec4 c=body(vec3(.10,.12,.20),sh*near*.75*(1.-uDark*.6));
   float a=line*smoothstep(.0,.3,near)*mix(.62,1.,z);c=over(c,mix(body(ink(),a),vec4(ink()*a*${front?'.90':'1.1'},a*.4),uDark)*grown);
   if(vI.w>-.5){float t=clock(vN.x)-vI.w,s=vN.y>0.?vU.x/L:1.-vU.x/L,e=clamp(t,0.,1.);e=e*e*(3.-2.*e);
    float d=(e-s)*L,on=step(0.,t),after=exp(-max(0.,t-1.)*.6),wake=smoothstep(-.012,.012,d)*on*after*mix(.55,1.,exp(-d*3.)),ride=on*step(t,1.),head=exp(-d*d*200.)*ride,halo=exp(-y*34.)*smoothstep(.13,.07,y);
    c=over(c,mix(body(acc(),line*wake),vec4(acc()*line*wake*1.1,line*wake*.5),uDark)*end);
    float bead=smoothstep(.030+px,.030-px,length(vec2(max(abs(d)-.055,0.),vU.y)))*ride*end;
    c=over(c,mix(body(acc(),(head*.40+wake*.10)*halo*end),vec4(acc()*(head*.55+wake*.20)*halo*end,0.),uDark));c=over(c,mix(body(acc(),bead),vec4(mix(acc(),vec3(1.),.55)*bead,bead),uDark));}
   c*=stage(vP);if(c.a+c.r+c.g+c.b<.004)discard;gl_FragColor=c;}`,'rods')
  mesh({aA:[nodes.flatMap((_,k)=>home(k)),4],aHop:[hop.flat(),2]},nodes.length,/* glsl */`
  attribute vec4 aA;attribute vec2 aHop;varying vec2 vQ,vHop,vP;varying float vZ,vR,vS;
  void main(){vec3 a=station(aA);vZ=a.z;vS=aA.w;vR=.36;vHop=aHop;vQ=position.xy*vR;vP=a.xy+vQ;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,0.,1.);}`,/* glsl */`
  varying vec2 vQ,vHop,vP;varying float vZ,vR,vS;
  void main(){float d=length(vQ),px=fwidth(vQ.x)*.72,z=vZ,r=radius(z),in_=smoothstep(r+px*.7,r-px*.7,d);
   float sb=r+mix(.012,.075,z),sh=exp(-pow(length(vQ-fall(z))/sb,2.)*1.5)*(r*r)/(sb*sb)*2.2;vec4 c=body(vec3(.10,.12,.20),min(.55,sh)*(1.-uDark*.5));
   /* Every third bead is a hub and wears a fine ring. */
   float hub=step(.68,vS)*step(.18,z),R=r*1.25+.048,w=max(.0065,px*.6),ring=smoothstep(w+px*.6,w-px*.6,abs(d-R))*.0065/w*hub;
   float t=clock(vHop.y)-vHop.x,on=step(-.5,vHop.x)*step(0.,t),lit=on*exp(-max(t,0.)*.5)*smoothstep(0.,.12,t);
   /* Satin bead under one soft light from the upper left. */
   vec3 n=vec3(vQ/r,0.);n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));float key=max(0.,dot(n,normalize(vec3(-.45,.68,.58)))),spec=pow(key,18.),rim=pow(1.-n.z,2.5);
   vec3 base=mix(mix(vec3(.26,.33,.41),vec3(.70,.78,.86),uDark),mix(vec3(.0,.52,.54),vec3(.22,.86,.80),uDark),lit);
   vec3 col=base*mix(.42,1.18,key)+vec3(.55,.62,.68)*spec*.75+base*rim*.35+acc()*lit*uDark*.25;
   c=over(c,mix(body(ink(),ring*.85),vec4(ink()*ring*.8,ring*.4),uDark));c=over(c,body(min(col,1.),in_*mix(.80,1.,z)));
   float o=.05+.19*(1.-exp(-max(t,0.)*1.4)),wave=smoothstep(w+px*.6,w-px*.6,abs(d-r-o))*on*exp(-max(t,0.)*1.7)*smoothstep(0.,.1,t),glow_=lit*exp(-max(0.,d-r)*17.)*(1.-in_)*smoothstep(vR,vR*.75,d);
   c=over(c,mix(body(acc(),wave*.85+glow_*.22),vec4(acc()*(wave*.85+glow_*.42),wave*.2),uDark));
   c*=stage(vP);if(c.a+c.r+c.g+c.b<.004)discard;gl_FragColor=c;}`,'beads')
 },7.4)
} satisfies EffectAsset
