import {paintFinishedRule,paintFinishedText,type FinishPalette} from './card-finish.ts'
import {cardTypography,lineFamily} from './card-fonts.ts'
import {AREAS,CONTACTS,cardLayout,cardLinks,LINK_GAP,QR,qrCaption,type Field,type Line,type Rule,type Side} from './card-layout.ts'
import {profileForLocale,type Locale,type Profile} from './config.ts'
import {contactDemoLabel,contactIcons,contactRows} from './contact-card.ts'

/** Both ways to print the words of the card, on the page and in the saved
 * picture. They take every place from card-layout, so the two agree. */
const id=(value:string)=>document.getElementById(value)!
function place(el:HTMLElement,at:Rule|Line){
 for(const key of ['left','top','width','height','pitch','drop','size','tracking','weight'] as const){const value=(at as Partial<Line>)[key];if(value!==undefined)el.style.setProperty('--'+key,String(+value.toFixed(3)))}
}
/** Only a line that is not in the faces of the stylesheet names its own. */
function letter(el:HTMLElement,line:Line,locale:Locale){
 const family=lineFamily(line.face,line.weight,line.text,locale);el.style.fontFamily=family===cardTypography(locale)[line.face]?'':family
}
const svg=(name:string,attributes:Record<string,string>)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [key,value] of Object.entries(attributes))el.setAttribute(key,value);return el}
/** Fills the two faces of the live card. A field that is empty in this language only leaves its place empty. */
export function fillCard(profile:Profile,locale:Locale){
 const {rules,lines}=cardLayout(profile),own=lines[locale],known=(field:Field)=>own[field]??Object.values(lines).map(all=>all[field]).find(line=>line)
 const set=(el:HTMLElement,field:Field)=>{const at=known(field);el.hidden=!at;el.textContent=own[field]?.text??'';if(at){place(el,at);letter(el,own[field]??at,locale)}}
 for(const [name,field] of [['name','name'],['alternate','alternate'],['title','title'],['company','company'],['agents','headline'],['tagline','tagline']] as const)set(id(name),field)
 for(const name of ['name','agents'])id(name).dataset.text=id(name).textContent!
 for(const side of ['front','back'] as const)place(id(side).querySelector<HTMLElement>('.foil-divider')!,rules[side])
 const info=profileForLocale(profile,locale),contact=id('contact-card'),rows=contactRows(info,locale)
 contact.hidden=rows.length===0
 if(rows.length&&info.demoContact)contact.setAttribute('aria-description',contactDemoLabel(locale));else contact.removeAttribute('aria-description')
 contact.replaceChildren(...rows.map(row=>{
  const item=document.createElement('div'),icon=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true',focusable:'false'}),value=document.createElement('span')
  item.className='contact-row';item.setAttribute('aria-label',row.label+': '+row.value);place(item,own[row.id]!);letter(item,own[row.id]!,locale);item.dataset.field=row.id
  icon.append(svg('path',{d:contactIcons[row.id],fill:'none',stroke:'currentColor','stroke-width':'1.65','stroke-linecap':'round','stroke-linejoin':'round'}))
  value.className='contact-value';value.textContent=own[row.id]!.text
  item.append(icon,value);return item
 }))
 const expertise=id('expertise');expertise.hidden=!AREAS.some(known)
 expertise.replaceChildren(...AREAS.filter(known).map(field=>{const area=document.createElement('p');area.dataset.field=field;set(area,field);return area}))
 if(own.links)place(id('profile-links'),own.links)
 const caption=qrCaption(locale);id('qr-caption').textContent=caption.text;id('qr-caption').style.setProperty('--size',caption.size.toFixed(2))
}
/** Prints the words of one face over its picture. */
export function drawCard(ctx:CanvasRenderingContext2D,side:Side,profile:Profile,locale:Locale,palette:FinishPalette,finish:string){
 const {rules,lines}=cardLayout(profile),rule=rules[side],own=lines[locale]
 const each=(fields:readonly Field[],draw:(text:string,left:number,baseline:number,line:Line)=>void,also?:(line:Line,field:Field)=>void)=>{
  for(const field of fields){
   const line=own[field];if(!line)continue
   ctx.font=`${line.weight} ${line.size}px ${lineFamily(line.face,line.weight,line.text,locale)}`
   if('letterSpacing' in ctx)ctx.letterSpacing=line.tracking*line.size+'px'
   ctx.fillStyle=palette.ink;line.text.split('\n').forEach((text,i)=>draw(text,line.left,line.baseline+i*line.pitch,line));also?.(line,field)
  }
 }
 const plain=(text:string,left:number,baseline:number)=>ctx.fillText(text,left,baseline)
 ctx.save();ctx.textBaseline='alphabetic';ctx.textAlign='left'
 paintFinishedRule(ctx,rule.left,rule.top,rule.width,rule.height,finish,palette)
 each([side==='front'?'name':'headline'],(text,left,baseline,line)=>paintFinishedText(ctx,text,left,baseline,line.width,line.size,finish,palette))
 if(side==='front'){
  each(['alternate','title','company'],plain)
  each(CONTACTS,plain,(line,field)=>{
   // The same share of the line as in contact-card.css.
   const size=line.pitch*.62
   ctx.save();ctx.globalAlpha=.82;ctx.translate(line.left-54,line.top+line.pitch*.12);ctx.scale(size/24,size/24)
   ctx.lineWidth=1.65;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=palette.ink
   ctx.stroke(new Path2D(contactIcons[field as typeof CONTACTS[number]]));ctx.restore()
  })
 }else{
  each(['tagline'],plain)
  each(AREAS,plain,line=>{ctx.fillStyle=palette.accent;ctx.fillRect(line.left-27,line.top+line.pitch*.44,15.75,3)})
  each(['links'],(_,left,baseline,line)=>{for(const link of cardLinks(profile)){ctx.fillText(link.label,left,baseline);left+=ctx.measureText(link.label).width+LINK_GAP*line.size}})
 }
 ctx.restore()
}
/** The words under the QR code, in the middle of its square. */
export function drawQrCaption(ctx:CanvasRenderingContext2D,locale:Locale,ink:string){
 const {text,size}=qrCaption(locale),{top,pitch,tracking}=QR.caption
 ctx.save();ctx.fillStyle=ink;ctx.font=`400 ${size}px ${cardTypography(locale).sans}`;ctx.textAlign='center';ctx.textBaseline='alphabetic'
 if('letterSpacing' in ctx)ctx.letterSpacing=tracking*size+'px'
 ctx.fillText(text,QR.left+QR.size/2,top+pitch/2+.341*QR.caption.size);ctx.restore()
}
