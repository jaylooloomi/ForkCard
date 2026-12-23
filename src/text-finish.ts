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
/** Finish is independent of the async 3D asset transaction. No scene reload
 * or stale-transaction rollback on font finish changes. */
export function installFinishPicker(panel:HTMLElement,initial:TextFinish,onChoose:(finish:TextFinish)=>void){
 const section=document.createElement('section');section.className='appearance-field text-finish-field'
 const title=document.createElement('h3');title.id='text-finish-label'
 const rail=document.createElement('div');rail.className='finish-swatches';rail.setAttribute('role','radiogroup');rail.setAttribute('aria-labelledby',title.id)
 section.append(title,rail);panel.append(section)
 let value=initial
 const buttons=TEXT_FINISHES.map(finish=>{
  const button=document.createElement('button');button.type='button';button.className='finish-swatch';button.dataset.finish=finish;button.setAttribute('role','radio')
  const sample=document.createElement('span');sample.className='finish-example';sample.textContent='Aa';sample.setAttribute('aria-hidden','true')
  const caption=document.createElement('span');caption.className='finish-caption'
  button.append(sample,caption);rail.append(button)
  button.addEventListener('click',()=>{value=finish;sync();onChoose(finish)})
  return {button,caption}
 })
 function sync(){buttons.forEach(({button},i)=>{const active=TEXT_FINISHES[i]===value;button.setAttribute('aria-checked',String(active));button.tabIndex=active?0:-1})}
 rail.addEventListener('keydown',e=>{const index=buttons.findIndex(({button})=>button===e.target);if(index<0)return;let next=index
  if(e.key==='ArrowRight'||e.key==='ArrowDown')next=(index+1)%buttons.length
  else if(e.key==='ArrowLeft'||e.key==='ArrowUp')next=(index+buttons.length-1)%buttons.length
  else if(e.key==='Home')next=0
  else if(e.key==='End')next=buttons.length-1
  else return
  e.preventDefault();buttons[next].button.focus();buttons[next].button.click()
 })
 sync()
 return {setFinish(finish:TextFinish){value=finish;sync()},setLocale(locale:Locale){const labels=finishLabels(locale);title.textContent=labels.title;buttons.forEach(({button,caption},i)=>{caption.textContent=labels.options[i];button.setAttribute('aria-label',labels.options[i])})}}
}
