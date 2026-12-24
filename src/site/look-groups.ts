export const groups=['all','tech','business','arts','life','explore'] as const
export type Group=typeof groups[number]

const themes={
 tech:['ai-robots','cyberpunk','software','ic-design','industrial-pc','mechanical-cad','factory-automation','game-development'],
 business:['insurance','education','law','accounting','science-lab','medicine','dentistry','pharmacy','finance','investment','consulting','real-estate'],
 arts:['art-deco','music','fashion','architecture','photography','filmmaking','illustration','graphic-design','interior-design','ceramics','craft','origami'],
 life:['coffee','japanese-zen','pets','bakery','chef','florist','gardening','retro-arcade'],
 explore:['ocean','astronomy','forest','sailing','cycling','travel','aviation','climbing','dinosaurs','space-station']
}

export function inGroup(group:Group,theme:string,tech:boolean){
 if(group==='all')return true
 return tech?group==='tech':themes[group].includes(theme)
}
