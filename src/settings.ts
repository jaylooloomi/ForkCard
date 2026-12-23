import {installFinishPicker,type TextFinish} from './text-finish'
import { assetChoices } from './assets/loader'
import type { Locale } from './config'
import {previewMessage,type PreviewPhase} from './preview-copy'
import materialsAtlas from './assets/swatches/materials.webp'
import themesAtlas from './assets/swatches/themes.webp'
import effectsAtlas from './assets/swatches/effects.webp'
const atlases = {materials:materialsAtlas,themes:themesAtlas,effects:effectsAtlas} as const
import { thumbnailPosition } from './assets/swatches/position'
import { initialSelection, createAppearanceDraft, type InputSelection, type Selections } from './settings-state'
export { initialSelection }
export type { Selections }
const axes = ['materials','themes','effects'] as const
const fields = {materials:'material',themes:'theme',effects:'effect'} as const
type Labels = [string,string,string,string,string,string,string,string,string,string,string,string]
const labels:Record<Locale,Labels>={
 'zh-TW':['外觀設定','自訂卡片','材質','主題風格','動態元素','搜尋選項','恢復原始設定','關閉外觀設定','外觀成功呈現後才儲存在此裝置。','此瀏覽器無法顯示 Three.js 素材，目前仍為紙雕預覽。','載入預覽中…','125,000 種組合'],
 en:['Appearance','Customize card','Material','Theme','Effect','Search options','Reset to original','Close appearance settings','Successfully previewed appearances are saved on this device.','This browser cannot render the Three.js assets. The paper preview remains visible.','Loading preview…','125,000 combinations'],
 ja:['外観設定','カードを編集','素材','テーマ','効果','検索','元に戻す','外観設定を閉じる','表示に成功した外観をこの端末に保存します。','Three.js の素材を表示できません。紙のプレビューを表示中。','読み込み中…','125,000通り'],
 ko:['외관 설정','카드 꾸미기','재질','테마','효과','검색','기본값 복원','외관 설정 닫기','미리보기에 성공한 외관을 이 기기에 저장합니다.','Three.js 소재를 표시할 수 없어 종이 미리보기가 표시됩니다.','불러오는 중…','125,000가지 조합'],
 de:['Design','Karte gestalten','Material','Thema','Effekt','Optionen suchen','Zurücksetzen','Design-Einstellungen schließen','Erfolgreich gerenderte Designs werden lokal gespeichert.','Three.js nicht verfügbar. Papiervorschau bleibt sichtbar.','Vorschau lädt…','125.000 Kombinationen'],
 fr:['Apparence','Personnaliser','Matériau','Thème','Effet','Rechercher','Réinitialiser','Fermer les réglages d’apparence','Les apparences affichées avec succès sont enregistrées sur cet appareil.','Three.js indisponible. Aperçu papier affiché.','Chargement…','125 000 combinaisons'],
 es:['Apariencia','Personalizar','Material','Tema','Efecto','Buscar','Restablecer','Cerrar ajustes de apariencia','Los cambios mostrados correctamente se guardan en este dispositivo.','Three.js no disponible. Vista de papel activa.','Cargando…','125.000 combinaciones'],
 pt:['Aparência','Personalizar','Material','Tema','Efeito','Pesquisar','Restaurar','Fechar definições de aparência','As aparências apresentadas com sucesso são guardadas neste dispositivo.','Three.js indisponível. Prévia de papel ativa.','Carregando…','125.000 combinações']
}
export function installSettings(parent:HTMLElement,host:HTMLElement,initial:Selections,profile:InputSelection,key:string,onChange:(s:Selections)=>void,initialTextFinish:TextFinish,onFinish:(finish:TextFinish,reset:boolean)=>void,resetTextFinish:TextFinish){
 const draft=createAppearanceDraft(initial,profile)
 let selection=draft.requested(),locale:Locale='en',state:PreviewPhase='loading',hasPrevious=false
 const button=document.createElement('button')
 button.type='button';button.id='appearance-toggle';button.className='appearance-toggle';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','appearance-panel')
 parent.appendChild(button)
 const panel=document.createElement('aside');panel.className='appearance-panel';panel.id='appearance-panel';panel.hidden=true
 panel.innerHTML='<header class="appearance-header"><div class="appearance-header-copy"><h2 id="appearance-title"></h2><small id="appearance-count"></small></div><button type="button" class="appearance-close" id="appearance-close"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none"><path d="M6.5 6.5l11 11m0-11-11 11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></header><div class="appearance-scroll"><p id="appearance-detail"></p><div id="appearance-fields"></div><p id="appearance-status" role="status" hidden></p><button type="button" id="appearance-reset"></button></div>'
 panel.setAttribute('aria-labelledby','appearance-title');host.appendChild(panel)
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>panel.querySelector<T>('#'+id)!
 const lookup=axes.map((axis,i)=>{
  const box=document.createElement('section');box.className='appearance-field'
  box.innerHTML='<div class="swatch-heading"><h3 id="choice-label-'+axis+'"></h3><span class="selected-title" aria-live="polite"></span></div><input type="search" autocomplete="off" id="search-'+axis+'"><div class="swatch-rail" role="radiogroup" id="choice-'+axis+'" aria-labelledby="choice-label-'+axis+'"></div>'
  el('appearance-fields').appendChild(box)
  const label=box.querySelector('h3')!,search=box.querySelector('input')!,rail=box.querySelector<HTMLElement>('.swatch-rail')!,selectedTitle=box.querySelector<HTMLElement>('.selected-title')!,choices=assetChoices(axis).filter(e=>e.available)
  const current=()=>selection[fields[axis]]
  // Native scroll controls the visual focal point; the chosen asset changes
  // only on tap/click/keyboard. Offset geometry excludes CSS transforms, so
  // the fan cannot oscillate as the thumbnails rotate around the viewport.
  let fanFrame=0
  function paintFan(){
   fanFrame=0
   if(!rail.clientWidth)return
   const buttons=[...rail.querySelectorAll<HTMLButtonElement>('.swatch')]
   if(!buttons.length)return
   const midpoint=rail.scrollLeft+rail.clientWidth/2
   const pitch=buttons.length>1?Math.abs(buttons[1].offsetLeft-buttons[0].offsetLeft):buttons[0].offsetWidth
   let focal=buttons[0],closest=Infinity
   for(const b of buttons){
    const delta=(b.offsetLeft+b.offsetWidth/2-midpoint)/Math.max(1,pitch)
    const distance=Math.abs(delta)
    if(distance<closest){closest=distance;focal=b}
    const clamped=Math.max(-3,Math.min(3,delta))
    const magnitude=Math.abs(clamped)
    b.style.setProperty('--fan-angle',(clamped*6).toFixed(2)+'deg')
    b.style.setProperty('--fan-drop',(Math.min(14,magnitude*6)-4).toFixed(2)+'px')
    b.style.setProperty('--fan-size',(1.04-Math.min(.12,magnitude*.035)).toFixed(3))
    b.style.setProperty('--fan-layer',String(20-Math.round(magnitude*5)))
   }
   for(const b of buttons)b.dataset.focal=String(b===focal)
  }
  function scheduleFan(){if(!fanFrame)fanFrame=requestAnimationFrame(paintFan)}
  rail.addEventListener('scroll',scheduleFan,{passive:true})
  const railResize=new ResizeObserver(scheduleFan);railResize.observe(rail)
  function center(button:HTMLButtonElement,animate=false){
   if(!rail.clientWidth)return
   rail.scrollTo({left:button.offsetLeft+button.offsetWidth/2-rail.clientWidth/2,behavior:animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'})
   scheduleFan()
  }
  function syncSelected(){
    const chosen=choices.find(entry=>entry.id===current())
    selectedTitle.textContent=chosen?String(chosen.number).padStart(2,'0')+' · '+chosen.title:''
    for(const button of rail.querySelectorAll<HTMLButtonElement>('button')){
      const checked=button.dataset.id===current()
      button.setAttribute('aria-checked',String(checked));button.tabIndex=checked?0:-1
    }
  }
  function choose(button:HTMLButtonElement,animate:boolean){
    const entry=choices.find(candidate=>candidate.id===button.dataset.id)
    if(!entry)return
    if(entry.id===current()){center(button,animate);if(state==='failed'||state==='fallback')onChange({...selection});return}
    const next=draft.choose(fields[axis],entry.id);if(!next)return
    selection=next;syncSelected();center(button,animate);onChange({...selection})
  }
  function filter(){
   const q=search.value.trim().toLocaleLowerCase();rail.replaceChildren()
   for(const entry of choices){
    if(q&&!((entry.title+' '+entry.id+' '+entry.number).toLocaleLowerCase().includes(q))&&entry.id!==current())continue
    const swatch=document.createElement('button')
    swatch.type='button';swatch.className='swatch';swatch.dataset.id=entry.id;swatch.setAttribute('role','radio')
    swatch.setAttribute('aria-label',String(entry.number).padStart(2,'0')+' · '+entry.title)
    const thumb=document.createElement('span');thumb.className='swatch-image';thumb.setAttribute('aria-hidden','true')
    const location=thumbnailPosition(entry.number)
    thumb.style.backgroundImage=`url("${atlases[axis]}")`
    thumb.style.backgroundPosition=`${location.x}% ${location.y}%`
    const mark=document.createElement('span');mark.className='swatch-check';mark.textContent='✓';mark.setAttribute('aria-hidden','true')
    thumb.append(mark)
    const title=document.createElement('span');title.className='swatch-caption';title.textContent=String(entry.number).padStart(2,'0')+' · '+entry.title
    swatch.append(thumb,title)
    swatch.addEventListener('click',()=>choose(swatch,true));rail.append(swatch)
   }
   syncSelected();scheduleFan()
  }
  function scrollToSelected(){const selected=rail.querySelector<HTMLButtonElement>('[aria-checked="true"]');if(selected)center(selected)}
  rail.addEventListener('keydown',event=>{
   const options=[...rail.querySelectorAll<HTMLButtonElement>('button')]
   const at=options.indexOf(event.target as HTMLButtonElement)
   if(at<0)return
   let next=at
   if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(at+1)%options.length
   else if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(at+options.length-1)%options.length
   else if(event.key==='Home')next=0
   else if(event.key==='End')next=options.length-1
   else return
   event.preventDefault();options[next].focus({preventScroll:true});choose(options[next],true)
  })
  search.addEventListener('input',()=>{filter();scrollToSelected()})
  filter()
  return {label,search,rail,choices,filter,scrollToSelected,i}
 })
 let activeFinish=initialTextFinish
 const finishPicker=installFinishPicker(el('appearance-fields'),initialTextFinish,v=>{activeFinish=v;onFinish(v,false)})
 function cleanPreviewUrl(){
   const u=new URL(location.href)
   if(u.searchParams.get('preview')==='1'){
     for(const k of ['preview','material','theme','effect','finish'])u.searchParams.delete(k)
     history.replaceState(history.state,'',u)
   }
 }
 function commit(applied:Selections){
   const write=draft.commit(applied)
   if(!write||write==='none')return
   try{if(write==='reset')localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(applied))}catch{}
   if(write==='save'&&new URL(location.href).searchParams.get('preview')==='1')onFinish(activeFinish,false)
   cleanPreviewUrl()
 }
 function close(restoreFocus=true){panel.hidden=true;button.setAttribute('aria-expanded','false');if(restoreFocus)button.focus()}
 function open(){panel.hidden=false;button.setAttribute('aria-expanded','true');el('appearance-close').focus();requestAnimationFrame(()=>lookup.forEach(x=>x.scrollToSelected()))}
 button.addEventListener('click',()=>panel.hidden?open():close())
 el('appearance-close').addEventListener('click',()=>close())
 panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}})
 el('appearance-reset').addEventListener('click',()=>{activeFinish=resetTextFinish;finishPicker.setFinish(resetTextFinish);onFinish(resetTextFinish,true);selection=draft.reset();for(const x of lookup){x.search.value='';x.filter();x.scrollToSelected()}onChange(selection)})
 function renderText(){
   const t=labels[locale];finishPicker.setLocale(locale)
   button.textContent='⚙ '+t[0];button.setAttribute('aria-label',t[0]);el('appearance-title').textContent=t[1];el('appearance-count').textContent='50 × 50 × 50 · '+t[11];el('appearance-close').setAttribute('aria-label',t[7]);el('appearance-close').title=t[7];el('appearance-detail').textContent=t[8];el('appearance-reset').textContent=t[6]
   for(const x of lookup){x.label.textContent=t[x.i+2]+' · '+x.choices.length;x.search.placeholder=t[5];x.search.setAttribute('aria-label',t[x.i+2]+' · '+t[5])}
   el('appearance-status').hidden=state==='three';el('appearance-status').textContent=previewMessage(locale,state,hasPrevious)
 }
 renderText()
 return {commit,close,setLocale(v:Locale){locale=v;renderText()},setRenderer(v:PreviewPhase,previous=false){state=v;hasPrevious=previous;renderText()},isOpen(){return !panel.hidden}}
}
