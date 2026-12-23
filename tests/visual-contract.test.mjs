// One strict contract for every shipped visual. Run a subset with ASSETS=materials/walnut,themes/coffee
import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import * as THREE from 'three'
import {createArt,createSurface,artworkBounds,disposeArt} from '../src/assets/runtime.ts'
import {bakeSurface} from '../src/assets/kit/surface.ts'
import {catalog} from '../src/assets/catalog.ts'
const root=new URL('../src/assets/',import.meta.url),only=process.env.ASSETS?.split(',')
const list=axis=>readdirSync(new URL(axis+'/',root),{withFileTypes:true}).filter(d=>d.isDirectory()&&(!only||only.includes(axis+'/'+d.name))).map(d=>d.name)
const load=async(axis,id)=>(await import(new URL(axis+'/'+id+'/index.ts',root))).default
const ctx=(mode,mobile,backdrop='#f4e5d0')=>({mode,mobile,width:10,height:6.25,seed:mode==='front'?813:919,backdrop})
const lum=hex=>{const n=parseInt(hex.slice(1),16),f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255)}
const ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)}
function resources(roots,extra=[]){const all=new Set(),mats=new Set(extra);for(const r of roots)r.traverse(o=>{if(!(o.isMesh||o.isPoints||o.isLine))return;if(o.isInstancedMesh)all.add(o);all.add(o.geometry);for(const m of [o.material].flat())mats.add(m)});for(const m of mats){all.add(m);for(const v of Object.values(m))if(v?.isTexture&&!v.isRenderTargetTexture)all.add(v);for(const u of Object.values(m.uniforms??{}))if(u.value?.isTexture&&!u.value.isRenderTargetTexture)all.add(u.value)}return all}
const watch=set=>{const seen=new Map();for(const r of set){seen.set(r,0);r.addEventListener('dispose',()=>seen.set(r,seen.get(r)+1))}return seen}
const freed=(seen,id)=>{for(const [r,n] of seen)assert.ok(n>=1,id+' leaked '+(r.type??r.constructor.name)+' '+(r.name??''))}
function cost(scene){let draws=0,tris=0;scene.traverse(o=>{if(!o.visible||!(o.isMesh||o.isPoints))return;draws++;if(o.isMesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:o.geometry.isInstancedBufferGeometry?o.geometry.instanceCount:1)});return{draws,tris}}
/** Everything the viewer could see change: transforms, instances, uniforms, light power, material tuning. */
function pose(scene){const out=[];scene.traverse(o=>{if(o.isLight)out.push(o.intensity);out.push(+o.visible,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray());if(o.isInstancedMesh)out.push(...o.instanceMatrix.array);for(const m of o.material?[o.material].flat():[]){out.push(m.opacity??0,m.emissiveIntensity??0);for(const v of Object.values(m))if(v?.isTexture)out.push(v.offset.x,v.offset.y);for(const u of Object.values(m.uniforms??{})){const v=u.value;if(typeof v==='number')out.push(v);else if(v?.toArray&&!v.isTexture)out.push(...v.toArray())}}if(o.morphTargetInfluences)out.push(...o.morphTargetInfluences);const p=o.geometry?.attributes?.position;if(p?.usage===THREE.DynamicDrawUsage)out.push(...p.array)});assert.ok(out.every(Number.isFinite),'non-finite state');return out}
/** Every numeric uniform with the source of its shader. */
function clocks(scene){const out=[];scene.traverse(o=>{for(const m of o.material?[o.material].flat():[])if(m.isShaderMaterial)for(const [name,u] of Object.entries(m.uniforms))if(typeof u.value==='number')out.push([name,u.value,m.vertexShader+m.fragmentShader])});return out}
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-9)
const at=(time,motion=true)=>({time,delta:1/60,motion,look:{x:0,y:0}})
for(const id of list('materials'))test('material '+id,async()=>{
 const mod=await load('materials',id);assert.deepEqual([mod.kind,mod.id,mod.title],['material',id,catalog.materials.find(e=>e.id===id).title])
 for(const mobile of [true,false]){
  const start=performance.now(),s=createSurface(mod,ctx('front',mobile)),took=performance.now()-start;assert.ok(took<4500,'bake '+Math.round(took)+'ms');assert.ok(s.surface.isMeshPhysicalMaterial)
  for(const c of [s.ink,s.accent,s.background])assert.match(c,/^#[0-9a-f]{6}$/i);assert.ok(ratio(s.ink,s.background)>=5.5,'ink contrast '+ratio(s.ink,s.background).toFixed(2))
  assert.equal(s.surface.transmission,0,'the slab sits on an empty canvas: author depth in the shader')
  const m=s.surface.map.image,distinct=new Set();assert.ok(m.width<=(mobile?1024:1600));for(let i=0;i<m.data.length;i+=4*97)distinct.add(m.data[i]<<16|m.data[i+1]<<8|m.data[i+2]);assert.ok(distinct.size>=6,'flat fill, '+distinct.size+' colours')
  // The kit keeps the last bake; push it out so that the second one is really painted again.
  bakeSurface({id:'evict',paint(){}},true)
  const again=createSurface(mod,ctx('front',mobile));assert.notEqual(again.surface.map.image.data,m.data);assert.ok(Buffer.compare(again.surface.map.image.data,m.data)===0,'bake must be deterministic')
  const seen=watch(resources([],[s.surface,...(s.edge?[s.edge]:[])]));disposeArt(new THREE.Group(),[s.surface,...(s.edge?[s.edge]:[])]);s.dispose?.();freed(seen,id)
 }
})
const fronts=new Map()
for(const id of list('themes'))test('theme '+id,async()=>{
 const mod=await load('themes',id);assert.deepEqual([mod.kind,mod.id,mod.title],['theme',id,catalog.themes.find(e=>e.id===id).title])
 const shape={}
 for(const mode of ['front','back'])for(const mobile of [true,false]){
  const a=createArt(mod,ctx(mode,mobile),'theme'),twin=createArt(mod,ctx(mode,mobile),'theme'),label=`${id} ${mode} ${mobile?'mobile':'desktop'}`
  assert.ok(a.inner?.isScene&&a.prerender,label+' must be a printed world')
  const box=new THREE.Box3().setFromObject(a.group),zone=artworkBounds(mode,'theme',mobile);assert.ok(box.min.x>=zone.minX-1e-6&&box.max.x<=zone.maxX+1e-6&&box.min.y>=zone.minY-1e-6&&box.max.y<=zone.maxY+1e-6,label+' leaves its part of the card')
  const c=cost(a.inner);assert.ok(c.draws>=14,label+' sparse set '+c.draws);assert.ok(c.draws<=(mobile?115:130),label+' draws '+c.draws);assert.ok(c.tris<=(mobile?130000:260000),label+' tris '+Math.round(c.tris))
  let lamps=0,shadows=0;a.inner.traverse(o=>{if(o.isPointLight||o.isSpotLight)lamps++;if(o.isLight&&o.castShadow)shadows++});assert.ok(lamps<=4&&shadows<=1,label+' lights')
  a.update(at(1));const p1=pose(a.inner);a.update(at(5.3));const p2=pose(a.inner);let moved=0;for(let i=0;i<p1.length;i++)if(Math.abs(p1[i]-p2[i])>1e-3)moved++;assert.ok(moved>=8,label+' barely animated '+moved)
  for(const t of [0,.4,7.7,31,240])a.update(at(t)),pose(a.inner)
  a.update(at(5.3));twin.update(at(5.3));assert.ok(same(pose(a.inner),pose(twin.inner)),label+' must be a pure function of time')
  a.update(at(9,false));const still=pose(a.inner);a.update(at(77,false));assert.ok(same(still,pose(a.inner)),label+' reduced motion');a.update(at(NaN));pose(a.inner)
  if(!mobile){const sig=[];a.inner.traverse(o=>{if(o.isMesh)sig.push(o.geometry.type+o.geometry.attributes.position.count)});shape[mode]=sig.join()}
  assert.equal(a.buffers.length,2);let maps=0;a.inner.traverse(o=>{if(o.isLight&&o.castShadow)o.shadow.map={dispose(){maps++}}})
  const seen=watch(new Set([...resources([a.inner,a.group]),...a.buffers]));a.dispose();disposeArt(a.group);freed(seen,label);assert.equal(maps,1,label+' shadow map');twin.dispose();disposeArt(twin.group)
 }
 assert.notEqual(shape.front,shape.back,id+' faces need different staging');assert.ok(!fronts.has(shape.front),id+' duplicates '+fronts.get(shape.front));fronts.set(shape.front,id)
})
for(const id of list('effects'))test('effect '+id,async()=>{
 const mod=await load('effects',id);assert.deepEqual([mod.kind,mod.id,mod.title],['effect',id,catalog.effects.find(e=>e.id===id).title])
 for(const mode of ['front','back'])for(const mobile of [true,false])for(const backdrop of ['#f4e5d0','#15181c']){
  const a=createArt(mod,ctx(mode,mobile,backdrop),'effect'),twin=createArt(mod,ctx(mode,mobile,backdrop),'effect'),label=`${id} ${mode} ${mobile?'mobile':'desktop'}`,c=cost(a.group),zone=artworkBounds(mode,'effect',mobile)
  assert.ok(c.draws>=1&&c.draws<=8,label+' draws '+c.draws);assert.ok(c.tris<=(mobile?30000:60000),label+' tris '+c.tris)
  a.group.traverse(o=>{for(const m of o.material?[o.material].flat():[]){assert.ok(m.transparent&&!m.depthWrite,label+' compositing');if(m.isShaderMaterial)assert.ok(m.userData.premultiplied&&m.fragmentShader.includes('gl_FragColor*=forkEffectMask()'),label+' copy/QR mask')}})
  a.update(at(1));const p1=pose(a.group),c1=clocks(a.group);a.update(at(4.1));assert.ok(!same(p1,pose(a.group)),label+' static')
  for(const [i,[name,value,source]] of clocks(a.group).entries())if(value!==c1[i][1])assert.ok(source.split(new RegExp('\\b'+name+'\\b')).length>2,label+' '+name+' runs but the shader never reads it')
  for(const t of [0,.6,3,11,47,200]){a.update(at(t));pose(a.group);const box=new THREE.Box3();a.group.traverse(o=>{if(o.isInstancedMesh){o.computeBoundingBox();o.updateMatrixWorld(true);box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld))}});if(!box.isEmpty())assert.ok(box.min.x>=zone.minX-.01&&box.max.x<=zone.maxX+.01&&box.min.y>=zone.minY-.01&&box.max.y<=zone.maxY+.01,label+' escaped the card at '+t)}
  a.update(at(4.1));twin.update(at(4.1));assert.ok(same(pose(a.group),pose(twin.group)),label+' must be a pure function of time')
  a.update(at(9,false));const still=pose(a.group);a.update(at(80,false));assert.ok(same(still,pose(a.group)),label+' reduced motion');a.update(at(NaN));pose(a.group)
  const seen=watch(resources([a.group]));a.dispose?.();disposeArt(a.group);freed(seen,label);twin.dispose?.();disposeArt(twin.group)
 }
})
test('modules stay self-contained: no timers, network, DOM or wall clock',()=>{for(const axis of ['materials','themes','effects'])for(const id of list(axis)){const s=readFileSync(new URL(axis+'/'+id+'/index.ts',root),'utf8');assert.doesNotMatch(s,/\b(requestAnimationFrame|setTimeout|setInterval|fetch|document|window|localStorage|Date\.now|performance\.now|Math\.random)\b\s*[.(]/,axis+'/'+id);assert.doesNotMatch(s,/https?:\/\//,axis+'/'+id)}})
