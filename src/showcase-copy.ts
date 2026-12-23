import type { Locale } from './config'
import type { ShowcasePreset } from './showcase-render'
import { previewMessage } from './preview-copy.ts'
type Words={fallback:string;presets:Record<ShowcasePreset,string>}
const presets:Record<Locale,Words['presets']>={
 'zh-TW':{floating:'懸浮',stacked:'疊放',handheld:'手持',marble:'大理石'},
 en:{floating:'Floating',stacked:'Stacked cards',handheld:'Handheld detail',marble:'Marble plinth'},
 ja:{floating:'宙に浮かぶ',stacked:'重ねた名刺',handheld:'手に取って',marble:'大理石'},
 ko:{floating:'공중에 뜬 명함',stacked:'쌓아 둔 명함',handheld:'손에 든 명함',marble:'대리석 받침대'},
 de:{floating:'Schwebend',stacked:'Gestapelt',handheld:'In der Hand',marble:'Auf Marmor'},
 fr:{floating:'En suspension',stacked:'Piles de cartes',handheld:'Carte en main',marble:'Socle en marbre'},
 es:{floating:'En el aire',stacked:'Tarjetas apiladas',handheld:'Tarjeta en mano',marble:'Base de mármol'},
 pt:{floating:'No ar',stacked:'Cartões empilhados',handheld:'Cartão na mão',marble:'Base de mármore'}
}
/** The four settings, and the remark when the card had to be made without WebGL,
 * which is said in the same words on every page. */
export const showcaseCopy=Object.fromEntries(Object.entries(presets).map(([locale,names])=>[locale,{fallback:previewMessage(locale as Locale,'fallback'),presets:names}])) as Record<Locale,Words>
