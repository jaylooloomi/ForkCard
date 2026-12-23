import type { Locale } from './config'
import type { ShowcasePreset } from './showcase-render'
type Words={fallback:string;presets:Record<ShowcasePreset,string>}
/** The four settings, and the remark when the card had to be made without WebGL. */
export const showcaseCopy:Record<Locale,Words>={
 'zh-TW':{fallback:'此裝置無法呈現選定的 3D 外觀；展示圖使用紙雕備援。',presets:{floating:'懸浮・暖光',stacked:'紙卡・疊放',handheld:'手持・特寫',marble:'大理石・沉靜'}},
 en:{fallback:'This device cannot render the selected 3D appearance; the showcase uses the paper preview.',presets:{floating:'Floating studio',stacked:'Stacked cards',handheld:'Handheld detail',marble:'Marble plinth'}},
 ja:{fallback:'選択した3D外観は表示できないため、紙のプレビューを使用します。',presets:{floating:'浮遊スタジオ',stacked:'重ねた名刺',handheld:'手持ち',marble:'大理石'}},
 ko:{fallback:'선택한 3D 외관을 표시할 수 없어 종이 미리보기를 사용합니다.',presets:{floating:'공중 스튜디오',stacked:'명함 더미',handheld:'손에 든 명함',marble:'대리석 받침대'}},
 de:{fallback:'Die gewählte 3D-Ansicht ist nicht verfügbar; die Papiervorschau wird verwendet.',presets:{floating:'Schwebend',stacked:'Gestapelt',handheld:'In der Hand',marble:'Auf Marmor'}},
 fr:{fallback:'Le rendu 3D choisi est indisponible ; la présentation utilise l’aperçu papier.',presets:{floating:'Studio flottant',stacked:'Piles de cartes',handheld:'Carte en main',marble:'Socle en marbre'}},
 es:{fallback:'El diseño 3D elegido no está disponible; se usa la vista de papel.',presets:{floating:'Estudio flotante',stacked:'Tarjetas apiladas',handheld:'Tarjeta en mano',marble:'Base de mármol'}},
 pt:{fallback:'O desenho 3D selecionado está indisponível; é usada a prévia em papel.',presets:{floating:'Estúdio flutuante',stacked:'Cartões empilhados',handheld:'Cartão na mão',marble:'Base de mármore'}}
}
