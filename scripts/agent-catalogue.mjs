// Editorial guidance is keyed by IDs. Numerical order and live designs come from the site.
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {catalog} from '../src/assets/catalog.ts'
import {locales} from '../src/config.ts'
import {WORDS,SHARED,LONGEST} from '../src/card-edits.ts'
import {TEXT_FINISHES} from '../src/text-finish.ts'
import {catalogue,fields} from '../src/smart/match.ts'
import {designExample,exampleFragment} from '../src/smart/route.ts'
import {artDirection,alternativesFor} from '../src/smart/directions.ts'
import samples from '../templates/templates.json' with {type:'json'}
import roles from '../src/smart/roles.json' with {type:'json'}
import zh from '../src/locales/works/zh-TW.json' with {type:'json'}

const list=s=>s.split(' ')
function byId(rows,make){
 const map=new Map()
 for(const [ids,...values] of rows)for(const id of list(ids)){
  if(map.has(id))throw Error('Duplicate guidance for '+id)
  map.set(id,make(...values))
 }
 return id=>{if(!map.has(id))throw Error('Missing guidance for '+id);return map.get(id)}
}
const surface=byId([
 ['brushed-titanium anodized-aluminum bead-blasted-aluminum machined-fins','cool silver','satin metal','precise engineering'],
 ['mirror-chrome','bright silver','reflective metal','industrial accent, use a quiet effect'],
 ['hammered-copper brass brushed-gold rose-gold','warm metallic','worked metal','craft and ceremonial work'],
 ['blackened-steel graphite carbon-fiber kevlar-weave','charcoal','technical grain','industrial or executive work'],
 ['paper-studio washi-paper embossed-paper smooth-white cool-grey-board','white or cool neutral','fine paper','long copy and formal introductions'],
 ['kraft-paper recycled-paper','warm earth','visible fibres','independent studios and food'],
 ['smoky-teal-glass jade-resin circuit-board','deep green or teal','layered detail','technical or botanical work'],
 ['frosted-glass clear-acrylic ice-crystal light-guide','cool translucent','diffuse glass','science and contemporary brands'],
 ['opal-glass iridescent-glass mother-of-pearl holographic-foil silicon-wafer','iridescent','shifting reflection','creative and optical work'],
 ['amber-resin natural-leather suede terracotta','warm earth','rich organic surface','independent crafts'],
 ['obsidian midnight-glass','near black','polished glass','high contrast, restrained type'],
 ['marble porcelain white-zirconia','pale mineral','polished stone or ceramic','gallery and clinical work'],
 ['granite concrete sandstone','neutral stone','mineral grain','architecture and established professions'],
 ['walnut bamboo oak cork rattan','natural brown','wood or plant fibres','hospitality and interiors'],
 ['canvas denim linen','muted natural','woven fabric','fashion and tactile design'],
 ['soft-touch-black rubber velvet','dark','soft matte','quiet contrast'],
 ['silk glazed-ceramic glitter-lacquer','luminous','decorative shine','art and fashion'],
 ['silicone matte-plastic','muted neutral','matte polymer','product design']
],(color,texture,use)=>({color,texture,use}))
const motion=byId([
 ['none','still','formal, medical or text-heavy cards',0,0],
 ['flame lightning-glow volcanic-eruption confetti glitter rainbow-prism holographic-sparks neon-trails laser-sweep','dramatic accent','events, stage or games only',5,20],
 ['rain snow maple-leaves cloud-drift mist smoke water-droplets waterfall-mist tiny-snow-crystals autumn-leaves','atmospheric','seasonal and outdoor scenes',10,25],
 ['sakura butterflies floating-feathers dandelion-seeds pollen lotus-petals rose-petals','botanical drift','floristry, craft and hospitality',8,24],
 ['embers floating-particles fireflies golden-dust silver-shimmer magic-motes floating-lanterns soft-bokeh','glowing particles','warm interiors, performance or craft',8,25],
 ['falling-stars aurora orbital-rings comet-trails galaxy-dust','celestial motion','space and exploration',10,28],
 ['underwater-bubbles ocean-ripples','water motion','marine and travel themes',10,30],
 ['digital-rain pixel-particles floating-cubes circuit-pulses data-streams scanlines','digital rhythm','engineering, software or gaming',8,24],
 ['ink-swirls light-rays soft-sheen breathing-glow edge-light gradient-flow','slow light or ink','subtle surface emphasis',10,25],
 ['fine-grid signal-waves node-network dot-matrix spectrum-lines wave-lines','geometric pattern','technology and industrial systems',12,30]
],(motion,use,min,max)=>({motion,use,recommendedStrength:[min,max]}))
const finishUse={
 ink:'Neutral high-legibility default for dense copy.',
 'gold-foil':'Warm emphasis for formal or ceremonial work.',
 'silver-foil':'Cool metallic emphasis for hardware and infrastructure.',
 'copper-foil':'Warm accent for tactile and craft surfaces.',
 'rose-gold':'Soft warm accent for fashion and studio brands.',
 emboss:'Raised relief on understated paper.',
 deboss:'Recessed relief on paper or leather.',
 'spot-uv':'Selective gloss on quiet matte stock.'
}

export function agentFiles(){
 const asset=(axis,{id,title,number})=>({id,name:title,zh:zh[axis][id][1],preview:'images/'+axis+'/'+number+'.webp'})
 const themes=catalog.themes.map(t=>({
  ...asset('themes',t),exampleRole:roles[t.id]?.[1]??'AI and robotics engineer',...artDirection(t.id),
  looks:catalogue.filter(c=>c.theme===t.id).map(c=>c.id)
 }))
 const materials=catalog.materials.map(t=>({...asset('materials',t),...surface(t.id)}))
 const effects=catalog.effects.map(t=>({...asset('effects',t),...motion(t.id)}))
 const finishes=TEXT_FINISHES.map(id=>({id,use:finishUse[id],examples:catalogue.filter(c=>c.look.finish===id).map(c=>c.id)}))
 const templates=catalogue.map(({id,group,look})=>{
  const base={...look.selection,finish:look.finish,strength:look.strength}
  const alternatives=alternativesFor(look.selection)
  const styles=[base,...alternatives].map(({material,effect,finish,strength})=>
   id+'&material='+material+'&finish='+finish+'&effect='+effect+'&strength='+(effect==='none'?0:Math.min(strength,10)))
  return {id,group,...base,alternatives,styles,preview:'images/templates/'+id+'.webp',sample:'../../templates/'+samples[id-1].file}
 })
 const text={type:'string',minLength:1,maxLength:LONGEST,pattern:'^(?!.*(?:[<>@]|://|[Ww][Ww][Ww]\\.))[^\\u0000-\\u001f\\u007f]+$'}
 const properties={
  looks:{type:'array',minItems:1,maxItems:3,uniqueItems:true,items:{type:'integer',minimum:1,maximum:templates.length}},
  lang:{enum:locales},theme:{enum:themes.map(t=>t.id)},material:{enum:materials.map(t=>t.id)},effect:{enum:effects.map(t=>t.id)},
  strength:{type:'integer',minimum:0,maximum:100},finish:{enum:TEXT_FINISHES},
  ...Object.fromEntries([...fields,'why1','why2','why3'].map(k=>[k,text]))
 }
 const schema={
  $schema:'https://json-schema.org/draft/2020-12/schema',title:'ForkCard public preview v1',type:'object',additionalProperties:false,properties,
  anyOf:['looks','theme','material','effect','strength','finish',...fields].map(k=>({required:[k]})),
  allOf:[1,2,3].map(i=>({if:{required:['why'+i]},then:{required:['looks'],properties:{looks:{minItems:i}}}})),
  $defs:{localCard:{description:'Optional second argument of ForkCard.preview or ForkCard.render. Preview replaces all fields. Named renders leave omitted identity and contact fields blank. Only unnamed demo renders may include fictional sampleFields. Never include in a URL.',
   type:'object',required:['name'],additionalProperties:false,properties:Object.fromEntries([...WORDS,...SHARED].map(key=>[key,{
    type:'string',maxLength:LONGEST,...(key==='name'?{minLength:1}:{}),...(['qrUrl','linkUrl'].includes(key)?{pattern:'^(https://.+)?$'}:{})
   }]))}},
  examples:[designExample]
 }
 const catalogIndex={
  version:1,guide:'../../agent.md',home:'../../',resolve:'Resolve each relative path against the JSON document containing it.',
  route:'#match?',proof:'#proof?',live:'#live?',example:exampleFragment(),
  selection:'Match the profession first. Keep the same subject in both alternatives. Reuse the look ID in separate links with the two alternatives from templates.json as URL overrides. Never pick an unrelated occupation to get a different material.',
  artwork:'Before final selection, fetch the preview images for the shortlisted looks using your web tool. Resolve preview paths against templates.json.',
  delivery:'First reply with the full 14-row Markdown form from agent.md in the user’s language. Prefill only confirmed public details from this chat or authorized memory. Wait for numbered answers. Check name or nickname, exact role, audience and a concrete task or request to draft it. Only an explicit sample or anonymous request can skip the name. Leave optional omissions blank. Use ForkCard.render(spec, {name}) and verify needsName is false. #proof? is a public sample. If attaching both files is unavailable, give the #proof? link first. Label sampleFields. Named cards must have empty sampleFields. List the six public fields and invite edits. Return a distinct #match? link per design and finish with the primary #live? link. Verify each URL includes looks, lang, strength and every supported public copy field for both faces. Keep identity and contact details out of URLs.',
  languages:locales,fields,assets:Object.fromEntries(Object.entries({themes,materials,effects,finishes,templates}).map(([k,v])=>[k,{url:k+'.json',count:v.length}])),
  schema:'schema.json',browser:['ForkCard.render(spec, localCard?)','ForkCard.catalog()','ForkCard.link(spec)','ForkCard.preview(spec, localCard?)']
 }
 return {catalog:catalogIndex,themes,materials,effects,finishes,templates,schema}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const dir=new URL('../public/api/v1/',import.meta.url)
 mkdirSync(dir,{recursive:true})
 for(const [key,value] of Object.entries(agentFiles()))writeFileSync(new URL(key+'.json',dir),JSON.stringify(value,null,2)+'\n')
}
