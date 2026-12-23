import type {LocalizedFields,Locale} from './config'
type ContactId='telephone'|'email'|'address'
const labels:Record<Locale,[string,string,string,string]>={
 'zh-TW':['電話','電子郵件','地址','示範聯絡資料'],
 en:['Phone','Email','Address','DEMO CONTACT'],
 ja:['電話','メール','住所','サンプル連絡先'],
 ko:['전화','이메일','주소','예시 연락처'],
 de:['Telefon','E-Mail','Adresse','BEISPIELKONTAKT'],
 fr:['Téléphone','E-mail','Adresse','CONTACT FICTIF'],
 es:['Teléfono','Correo electrónico','Dirección','CONTACTO DE EJEMPLO'],
 pt:['Telefone','E-mail','Endereço','CONTATO DE EXEMPLO']
}
export const contactIcons:Record<ContactId,string>={
 telephone:'M3 3h4l2 5-2 2c1.5 3 4 5.5 7 7l2-2 5 2v4c-10 0-18-8-18-18Z',
 email:'M3 5h18v14H3z M3 6l9 7 9-7',
 address:'M12 22s7-7.2 7-13a7 7 0 0 0-14 0c0 5.8 7 13 7 13Z M12 6a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z'
}
const keys=['telephone','email','address'] as const
export function contactRows(info:LocalizedFields,locale:Locale){
 return keys.flatMap((id,index)=>{
  const raw=info[id]
  const value=typeof raw==='string'?raw.replace(/\s+/g,' ').trim():''
  return value?[{id,label:labels[locale][index],value}]:[]
 })
}
export function contactDemoLabel(locale:Locale){return labels[locale][3]}
/** Geometry of the print contact block, shared in normalized 1500px export
 * coordinates with contact-card.css. The old 27px text was only 4.6pt at 90mm;
 * the new 47.25px text is 8.04pt. */
export const CONTACT_LAYOUT={
 fontSize:47.25,lineHeight:1.23,gap:8.1,iconSize:36,iconTop:7.05,
 gutter:54.45,demoSize:27,demoHeight:32.4,demoGap:3.9,
 margin:30.75,maxWidth:778.8
} as const

/** Use full-size lettering; wrap at whitespace or Unicode codepoint
 * boundaries for unbroken email, address and CJK values. Never distort. */
export function wrapContactText(value:string,max:number,measure:(text:string)=>number):string[]{
 const lines:string[]=[]
 let line=''
 for(const word of value.match(/\S+\s*|\s+/gu)||[]){
  if(measure(line+word)<=max){line+=word;continue}
  if(line.trim()){lines.push(line.trim());line=''}
  if(measure(word)<=max){line=word.trimStart();continue}
  for(const char of Array.from(word.trim())){
   if(line&&measure(line+char)>max){lines.push(line);line=''}
   line+=char
  }
 }
 if(line.trim())lines.push(line.trim())
 return lines
}
/** Export draws identical values and line icons; keep all text in the left safe zone. */
export function drawContactBlock(ctx:CanvasRenderingContext2D,info:LocalizedFields,locale:Locale,x:number,y:number,max:number,ink:string,_accent:string,sans:string){
 const rows=contactRows(info,locale)
 if(!rows.length)return
 const l=CONTACT_LAYOUT,width=Math.min(max,l.maxWidth),lineHeight=l.fontSize*l.lineHeight
 ctx.save();ctx.textBaseline='top';ctx.textAlign='left'
 if('letterSpacing' in ctx)ctx.letterSpacing='.108px'
 if(info.demoContact){
  ctx.fillStyle=ink;ctx.globalAlpha=.82;ctx.font='600 '+l.demoSize+'px '+sans
  if('letterSpacing' in ctx)ctx.letterSpacing='1.89px'
  ctx.fillText(contactDemoLabel(locale),x,y)
  y+=l.demoHeight+l.demoGap+l.gap
 }
 if('letterSpacing' in ctx)ctx.letterSpacing='.189px'
 for(const row of rows){
  ctx.save();ctx.globalAlpha=.82;ctx.translate(x,y+l.iconTop);ctx.scale(l.iconSize/24,l.iconSize/24)
  ctx.lineWidth=1.65;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=ink
  ctx.stroke(new Path2D(contactIcons[row.id]));ctx.restore()
  ctx.fillStyle=ink;ctx.globalAlpha=1;ctx.font='400 '+l.fontSize+'px '+sans
  const lines=wrapContactText(row.value,width-l.gutter,text=>ctx.measureText(text).width)
  for(const line of lines){ctx.fillText(line,x+l.gutter,y);y+=lineHeight}
  y+=l.gap
 }
 ctx.restore()
}
