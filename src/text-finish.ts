import type { Locale } from './config.ts'
export const TEXT_FINISHES=['ink','gold-foil','silver-foil','copper-foil','rose-gold','emboss','deboss','spot-uv'] as const
export type TextFinish=typeof TEXT_FINISHES[number]
export function isTextFinish(value:unknown):value is TextFinish{return typeof value==='string'&&(TEXT_FINISHES as readonly string[]).includes(value)}
export function normalizeFinish(value:unknown):TextFinish{return isTextFinish(value)?value:'ink'}
type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>
export function initialFinish(profile:unknown,query:URLSearchParams,storage?:StorageLike,key='forkcard:finish:v1'):TextFinish{
 const baseline=normalizeFinish(profile)
 if(query.get('preview')==='1')return isTextFinish(query.get('finish'))?normalizeFinish(query.get('finish')):baseline
 try{const saved=storage?.getItem(key);if(isTextFinish(saved))return saved}catch{}
 return baseline
}
export function persistFinish(value:TextFinish,reset:boolean,storage?:StorageLike,key='forkcard:finish:v1'){
 try{if(reset)storage?.removeItem(key);else storage?.setItem(key,value)}catch{}
}
const strings:Record<Locale,readonly [string,...string[]]>={
 'en':['Print finish','Ink','Gold foil','Silver foil','Copper foil','Rose gold','Emboss','Deboss','Spot UV'],
 'zh-TW':['文字印刷質感','油墨','燙金','燙銀','銅箔','玫瑰金','凸印','凹印','局部上光'],
 ja:['文字の印刷仕上げ','インク','金箔','銀箔','銅箔','ローズゴールド','浮き出し','空押し','部分UV'],
 ko:['문자 인쇄 마감','잉크','금박','은박','동박','로즈 골드','양각','음각','부분 UV'],
 de:['Schriftveredelung','Druckfarbe','Goldfolie','Silberfolie','Kupferfolie','Roségold','Hochprägung','Tiefprägung','UV-Spotlack'],
 fr:['Finition du texte','Encre','Dorure','Argenture','Cuivre','Or rose','Gaufrage','Débossage','Vernis UV sélectif'],
 es:['Acabado del texto','Tinta','Lámina dorada','Lámina plateada','Lámina de cobre','Oro rosa','Relieve','Bajorrelieve','Barniz UV'],
 pt:['Acabamento do texto','Tinta','Folha dourada','Folha prateada','Folha de cobre','Ouro rosé','Alto-relevo','Baixo-relevo','Verniz UV localizado']
}
export function finishLabels(locale:Locale){const [title,...options]=strings[locale];return {title,options}}
