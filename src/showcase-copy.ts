import type { Locale } from './config'
import type { ShowcasePreset } from './showcase-render'
import { previewMessage } from './preview-copy.ts'
type Words={fallback:string;presets:Record<ShowcasePreset,string>}
const presets:Record<Locale,Words['presets']>={
 'zh-TW':{floating:'懸浮',stacked:'疊放',handheld:'手持',marble:'大理石'},
 en:{floating:'Floating',stacked:'Stacked',handheld:'In hand',marble:'On marble'},
 ja:{floating:'宙に浮かぶ',stacked:'重ねて',handheld:'手に取って',marble:'大理石'},
 ko:{floating:'공중에',stacked:'쌓아서',handheld:'손에 들고',marble:'대리석'},
 de:{floating:'Schwebend',stacked:'Gestapelt',handheld:'In der Hand',marble:'Auf Marmor'},
 fr:{floating:'En suspension',stacked:'Empilées',handheld:'En main',marble:'Sur marbre'},
 es:{floating:'En el aire',stacked:'Apiladas',handheld:'En la mano',marble:'Sobre mármol'},
 pt:{floating:'No ar',stacked:'Empilhados',handheld:'Na mão',marble:'No mármore'}
}
/** The four settings, and the remark when the card had to be made without WebGL,
 * which is said in the same words on every page. */
export const showcaseCopy=Object.fromEntries(Object.entries(presets).map(([locale,names])=>[locale,{fallback:previewMessage(locale as Locale,'fallback'),presets:names}])) as Record<Locale,Words>
