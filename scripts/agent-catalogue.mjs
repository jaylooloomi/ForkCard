// Editorial guidance is keyed by IDs. Numerical order and live designs come from the site.
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {catalog} from '../src/assets/catalog.ts'
import {locales} from '../src/config.ts'
import {WORDS,SHARED,LONGEST} from '../src/card-edits.ts'
import {TEXT_FINISHES} from '../src/text-finish.ts'
import {catalogue,fields} from '../src/smart/match.ts'
import {designExample,exampleFragment} from '../src/smart/route.ts'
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
const artDirection=byId([
 ['flagship-chip semiconductor-fab ic-design','semiconductors, electronics','precise, restrained','graphite silicon-wafer smooth-white','soft-sheen fine-grid',15,35],
 ['software cloud-platform data-center wireless-network','software, IT infrastructure','clear, connected','midnight-glass smooth-white graphite','fine-grid signal-waves node-network',12,30],
 ['industrial-pc precision-assembly factory-automation mechanical-cad electric-mobility','industrial design, manufacturing','structured, durable','brushed-titanium bead-blasted-aluminum graphite','edge-light fine-grid',10,28],
 ['ai-robots quantum-computer space-station','AI, robotics, advanced research','inventive, approachable','paper-studio graphite white-zirconia','node-network soft-sheen',15,35],
 ['headquarters consulting education','leadership, advisory, education','direct, thoughtful','smooth-white linen graphite','none soft-sheen',0,18],
 ['insurance real-estate','insurance, property, family services','warm, reassuring','midnight-glass paper-studio linen','none soft-bokeh',0,15],
 ['law accounting finance investment','legal, audit, financial services','composed, authoritative','graphite granite paper-studio','none soft-sheen',0,12],
 ['science-lab medicine dentistry pharmacy','healthcare, life sciences','clean, calm','white-zirconia smooth-white frosted-glass','none light-rays',0,15],
 ['photography filmmaking music illustration graphic-design fashion art-deco','visual arts, performance, editorial','expressive, distinctive','soft-touch-black velvet paper-studio','soft-bokeh golden-dust',10,38],
 ['architecture interior-design kinetic-sculpture','architecture, spatial design','minimal, sculptural','concrete marble brushed-titanium','light-rays soft-sheen',10,25],
 ['ceramics craft origami japanese-zen','studio craft, traditional arts','tactile, quiet','washi-paper porcelain bamboo','none ink-swirls',0,18],
 ['game-development cyberpunk retro-arcade','games, interactive entertainment','playful, high energy','obsidian holographic-foil carbon-fiber','data-streams pixel-particles neon-trails',12,36],
 ['coffee bakery chef','hospitality, food','warm, crafted','walnut kraft-paper linen','none soft-bokeh',0,18],
 ['pets florist gardening forest','animal care, floristry, nature','gentle, organic','oak paper-studio recycled-paper','none butterflies pollen',0,22],
 ['travel aviation sailing climbing cycling','travel, transport, outdoor sports','open, active','canvas ice-crystal brushed-titanium','cloud-drift light-rays',8,28],
 ['astronomy ocean dinosaurs','natural history, exploration','immersive, curious','midnight-glass granite opal-glass','floating-particles soft-sheen',12,32]
],(industries,style,materials,effects,min,max)=>({
 industries:industries.split(', '),personality:style.split(', '),recommendedMaterials:list(materials),
 recommendedEffects:list(effects),recommendedStrength:[min,max]
}))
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
 const templates=catalogue.map(({id,group,look})=>({id,group,...look.selection,finish:look.finish,strength:look.strength,preview:'images/templates/'+id+'.webp'}))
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
  $defs:{localCard:{description:'Optional second argument of ForkCard.preview only. A complete local replacement. Omitted fields are blank. Never include in a URL.',
   type:'object',required:['name'],additionalProperties:false,properties:Object.fromEntries([...WORDS,...SHARED].map(key=>[key,{
    type:'string',maxLength:LONGEST,...(key==='name'?{minLength:1}:{}),...(['qrUrl','linkUrl'].includes(key)?{pattern:'^(https://.+)?$'}:{})
   }]))}},
  examples:[designExample]
 }
 const catalogIndex={
  version:1,guide:'../../agent.md',home:'../../',resolve:'Resolve each relative path against the JSON document containing it.',
  route:'#match?',example:exampleFragment(),
  artwork:'Before final selection, fetch the preview images for the shortlisted looks using your web tool. Resolve preview paths against templates.json.',
  delivery:'Return a distinct link per design. Verify each URL includes looks, lang, strength and every supported public copy field for both faces. Keep identity and contact details out of URLs.',
  languages:locales,fields,assets:Object.fromEntries(Object.entries({themes,materials,effects,finishes,templates}).map(([k,v])=>[k,{url:k+'.json',count:v.length}])),
  schema:'schema.json',browser:['ForkCard.catalog()','ForkCard.link(spec)','ForkCard.preview(spec, localCard?)']
 }
 return {catalog:catalogIndex,themes,materials,effects,finishes,templates,schema}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const dir=new URL('../public/api/v1/',import.meta.url)
 mkdirSync(dir,{recursive:true})
 for(const [key,value] of Object.entries(agentFiles()))writeFileSync(new URL(key+'.json',dir),JSON.stringify(value,null,2)+'\n')
}
