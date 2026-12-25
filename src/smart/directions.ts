import type {TextFinish} from '../text-finish.ts'

// Keep the role-specific palette identical in the agent catalog and in-page API.
const groups=[
 ['red-core','mech concept art, sci-fi games, combat robotics','intense, imposing','obsidian graphite blackened-steel','embers edge-light',10,32],
 ['dust-rover','field robotics, environmental engineering, restoration','resourceful, hopeful','paper-studio recycled-paper sandstone','golden-dust light-rays',8,25],
 ['flagship-chip semiconductor-fab ic-design','semiconductors, electronics','precise, restrained','graphite silicon-wafer smooth-white','soft-sheen fine-grid',15,35],
 ['software cloud-platform data-center wireless-network','software, IT infrastructure','clear, connected','midnight-glass smooth-white graphite','fine-grid signal-waves node-network',12,30],
 ['industrial-pc precision-assembly factory-automation mechanical-cad electric-mobility','industrial design, manufacturing','structured, durable','brushed-titanium bead-blasted-aluminum graphite','edge-light fine-grid',10,28],
 ['ai-robots quantum-computer space-station','AI, robotics, advanced research','inventive, approachable','paper-studio graphite white-zirconia','node-network soft-sheen',15,35],
 ['headquarters consulting education','leadership, advisory, education','direct, thoughtful','smooth-white linen graphite','none soft-sheen',0,18],
 ['insurance','insurance, family services','warm, reassuring','midnight-glass paper-studio oak','none soft-sheen',0,15],
 ['real-estate','property, housing','warm, reassuring','midnight-glass paper-studio linen','none soft-bokeh',0,15],
 ['law accounting finance investment','legal, audit, financial services','composed, authoritative','graphite granite paper-studio','none soft-sheen',0,12],
 ['science-lab medicine pharmacy','healthcare, life sciences','clean, calm','white-zirconia smooth-white frosted-glass','none light-rays',0,15],
 ['dentistry','dentistry, oral health','clean, reassuring','white-zirconia frosted-glass smooth-white','none soft-sheen',0,10],
 ['photography filmmaking music illustration graphic-design fashion art-deco','visual arts, performance, editorial','expressive, distinctive','soft-touch-black velvet paper-studio','soft-bokeh golden-dust',10,38],
 ['architecture interior-design kinetic-sculpture','architecture, spatial design','minimal, sculptural','concrete marble brushed-titanium','light-rays soft-sheen',10,25],
 ['ceramics craft origami japanese-zen','studio craft, traditional arts','tactile, quiet','washi-paper porcelain bamboo','none ink-swirls',0,18],
 ['game-development cyberpunk retro-arcade','games, interactive entertainment','playful, high energy','obsidian holographic-foil carbon-fiber','data-streams pixel-particles neon-trails',12,36],
 ['coffee','coffee, roasting, cafes','warm, crafted','walnut kraft-paper linen','none soft-bokeh',0,18],
 ['bakery chef','hospitality, food','warm, crafted','walnut kraft-paper linen','none soft-bokeh',0,18],
 ['pets florist gardening forest','animal care, floristry, nature','gentle, organic','oak paper-studio recycled-paper','none butterflies pollen',0,22],
 ['travel aviation sailing climbing cycling','travel, transport, outdoor sports','open, active','canvas ice-crystal brushed-titanium','cloud-drift light-rays',8,28],
 ['astronomy ocean dinosaurs','natural history, exploration','immersive, curious','midnight-glass granite opal-glass','floating-particles soft-sheen',12,32]
] as const
export function artDirection(theme:string){
 const row=groups.find(([subjects])=>subjects.split(' ').includes(theme))
 if(!row)throw Error('Missing guidance for '+theme)
 const [,industries,style,materials,effects,min,max]=row
 return {
  industries:industries.split(', '),personality:style.split(', '),recommendedMaterials:materials.split(' '),
  recommendedEffects:effects.split(' '),recommendedStrength:[min,max]
 }
}

const finishes:Record<string,TextFinish>={
 'paper-studio':'emboss',linen:'deboss','kraft-paper':'deboss',walnut:'copper-foil',oak:'gold-foil',
 marble:'deboss',concrete:'deboss','brushed-titanium':'silver-foil','bead-blasted-aluminum':'spot-uv',
 'midnight-glass':'silver-foil',graphite:'silver-foil','soft-touch-black':'gold-foil',velvet:'gold-foil',
 'frosted-glass':'spot-uv','white-zirconia':'ink',porcelain:'emboss','washi-paper':'emboss'
}
// A variation is a set of URL overrides for the same numbered look. No invented template IDs.
export function alternativesFor({theme,material}:{theme:string;material:string}){
 const {recommendedMaterials,recommendedEffects,recommendedStrength}=artDirection(theme)
 return recommendedMaterials.filter(id=>id!==material).slice(0,2).map((stock,i)=>{
  const effect=i===0?'none':recommendedEffects[1]
  return {material:stock,finish:finishes[stock]??'ink',effect,strength:effect==='none'?0:Math.min(12,recommendedStrength[1])}
 })
}
