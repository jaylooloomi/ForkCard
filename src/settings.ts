import { assetChoices } from './assets/loader'
import type { Locale } from './config'
import { initialSelection, normalizeSelection, type InputSelection, type Selections } from './settings-state'
export { initialSelection }
export type { Selections }
const axes = ['materials','themes','effects'] as const
const fields = {materials:'material',themes:'theme',effects:'effect'} as const
type Labels = [string,string,string,string,string,string,string,string,string,string,string,string]
const labels:Record<Locale,Labels>={
 'zh-TW':['外觀設定','自訂卡片','材質','主題風格','動態元素','搜尋選項','恢復原始設定','完成','選取即預覽，僅儲存在此裝置。','此瀏覽器無法顯示 Three.js 素材，目前仍為紙雕預覽。','載入預覽中…','125,000 種組合'],
 en:['Appearance','Customize card','Material','Theme','Effect','Search options','Reset to original','Done','Selections preview instantly and stay on this device.','This browser cannot render the Three.js assets. The paper preview remains visible.','Loading preview…','125,000 combinations'],
 ja:['外観設定','カードを編集','素材','テーマ','効果','検索','元に戻す','完了','選択をプレビューし、この端末に保存します。','Three.js の素材を表示できません。紙のプレビューを表示中。','読み込み中…','125,000通り'],
 ko:['외관 설정','카드 꾸미기','재질','테마','효과','검색','기본값 복원','완료','선택 사항은 이 기기에 저장됩니다.','Three.js 소재를 표시할 수 없어 종이 미리보기가 표시됩니다.','불러오는 중…','125,000가지 조합'],
 de:['Design','Karte gestalten','Material','Thema','Effekt','Optionen suchen','Zurücksetzen','Fertig','Die Auswahl wird lokal gespeichert.','Three.js nicht verfügbar. Papiervorschau bleibt sichtbar.','Vorschau lädt…','125.000 Kombinationen'],
 fr:['Apparence','Personnaliser','Matériau','Thème','Effet','Rechercher','Réinitialiser','Terminé','Les choix sont enregistrés sur cet appareil.','Three.js indisponible. Aperçu papier affiché.','Chargement…','125 000 combinaisons'],
 es:['Apariencia','Personalizar','Material','Tema','Efecto','Buscar','Restablecer','Listo','Los cambios se guardan en este dispositivo.','Three.js no disponible. Vista de papel activa.','Cargando…','125.000 combinaciones'],
 pt:['Aparência','Personalizar','Material','Tema','Efeito','Pesquisar','Restaurar','Concluído','As escolhas são guardadas neste dispositivo.','Three.js indisponível. Prévia de papel ativa.','Carregando…','125.000 combinações']
}
export function installSettings(parent:HTMLElement,host:HTMLElement,initial:Selections,profile:InputSelection,key:string,onChange:(s:Selections)=>void){
 let selection={...initial},locale:Locale='en',state:'loading'|'three'|'fallback'='loading'
 const button=document.createElement('button')
 button.type='button';button.id='appearance-toggle';button.className='appearance-toggle';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','appearance-panel')
 parent.appendChild(button)
 const panel=document.createElement('aside');panel.className='appearance-panel';panel.id='appearance-panel';panel.hidden=true
 panel.innerHTML='<header><div><h2 id="appearance-title"></h2><small id="appearance-count"></small></div><button type="button" class="appearance-close" id="appearance-close"></button></header><p id="appearance-detail"></p><div id="appearance-fields"></div><p id="appearance-status" role="status" hidden></p><button type="button" id="appearance-reset"></button>'
 panel.setAttribute('aria-labelledby','appearance-title');host.appendChild(panel)
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>panel.querySelector<T>('#'+id)!
 const lookup=axes.map((axis,i)=>{
  const box=document.createElement('section');box.className='appearance-field'
  box.innerHTML='<label for="choice-'+axis+'"></label><input type="search" autocomplete="off" id="search-'+axis+'"><select id="choice-'+axis+'"></select>'
  el('appearance-fields').appendChild(box)
  const label=box.querySelector('label')!,search=box.querySelector('input')!,select=box.querySelector('select')!,choices=assetChoices(axis).filter(e=>e.available)
  function filter(){
   const q=search.value.trim().toLocaleLowerCase();select.replaceChildren()
   for(const entry of choices){
    if(q&&!((entry.title+' '+entry.id+' '+entry.number).toLocaleLowerCase().includes(q))&&entry.id!==selection[fields[axis]])continue
    const option=document.createElement('option');option.value=entry.id;option.textContent=String(entry.number).padStart(2,'0')+' · '+entry.title;select.appendChild(option)
   }
   select.value=selection[fields[axis]]
  }
  search.addEventListener('input',filter)
  select.addEventListener('change',()=>{selection={...selection,[fields[axis]]:select.value};save();onChange(selection)})
  filter()
  return {label,search,select,choices,filter,i}
 })
 function cleanPreviewUrl(){
   const u=new URL(location.href)
   if(u.searchParams.get('preview')==='1'){
     for(const k of ['preview','material','theme','effect'])u.searchParams.delete(k)
     history.replaceState(history.state,'',u)
   }
 }
 function save(){try{localStorage.setItem(key,JSON.stringify(selection))}catch{};cleanPreviewUrl()}
 function close(){panel.hidden=true;button.setAttribute('aria-expanded','false');button.focus()}
 function open(){panel.hidden=false;button.setAttribute('aria-expanded','true');el('appearance-close').focus()}
 button.addEventListener('click',()=>panel.hidden?open():close())
 el('appearance-close').addEventListener('click',close)
 panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}})
 el('appearance-reset').addEventListener('click',()=>{selection=normalizeSelection(profile);try{localStorage.removeItem(key)}catch{};cleanPreviewUrl();for(const x of lookup){x.search.value='';x.filter()}onChange(selection)})
 function renderText(){
   const t=labels[locale]
   button.textContent='⚙ '+t[0];el('appearance-title').textContent=t[1];el('appearance-count').textContent='50 × 50 × 50 · '+t[11];el('appearance-close').textContent=t[7];el('appearance-detail').textContent=t[8];el('appearance-reset').textContent=t[6]
   for(const x of lookup){x.label.textContent=t[x.i+2]+' · '+x.choices.length;x.search.placeholder=t[5];x.search.setAttribute('aria-label',t[x.i+2]+' · '+t[5])}
   el('appearance-status').hidden=state==='three';el('appearance-status').textContent=state==='loading'?t[10]:state==='fallback'?t[9]:''
 }
 renderText()
 return {setLocale(v:Locale){locale=v;renderText()},setRenderer(v:typeof state){state=v;renderText()},isOpen(){return !panel.hidden}}
}
