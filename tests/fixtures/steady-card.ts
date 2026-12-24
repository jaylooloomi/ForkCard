import assert from 'node:assert/strict'
import {locales,profileForLocale,type Profile} from '../../src/config.ts'
import {cardLayout,COLUMN,measure,QR,qrCaption,type Field,type Line} from '../../src/card-layout.ts'
import {contactRows} from '../../src/contact-card.ts'
const bare=(text:string)=>text.replace(/\s/g,'')
/** What has to be true of the printed words of any profile, whoever wrote it: another language changes the
 * words and nothing else, every word is printed, and no line leaves its column, its place or the card. */
export function steadyCard(profile:Profile){
 const {rules,lines}=cardLayout(profile),fields=[...new Set(locales.flatMap(locale=>Object.keys(lines[locale]) as Field[]))]
 for(const field of fields){
  const said=locales.flatMap(locale=>lines[locale][field]?[lines[locale][field]!]:[])
  const place=({left,top,width,height,pitch,baseline}:Line)=>({left,top,width,height,pitch,baseline})
  for(const line of said)assert.deepEqual(place(line),place(said[0]!),field+' has one place')
 }
 for(const locale of locales){
  const own=lines[locale],info=profileForLocale(profile,locale),at=(field:string)=>`${locale} ${field}`
  for(const [field,line] of Object.entries(own)){
   const rows=line.text.split('\n'),{top,bottom}=field in {headline:1,tagline:1,area1:1,area2:1,area3:1,links:1}?{top:60,bottom:510}:{top:60,bottom:828}
   assert.ok(line.left>=COLUMN.left&&line.left+line.width<=COLUMN.left+COLUMN.width+.01,at(field)+' column')
   assert.ok(line.top>=top&&line.top+line.height<=bottom+.01,at(field)+' leaves the card or lies on the picture')
   assert.ok(rows.length*line.pitch<=line.height+.01,at(field)+' has more lines than its place')
   assert.ok(line.size<=line.pitch&&line.drop>=-1e-9,at(field)+' is larger than its line')
   for(const row of rows)assert.ok(row.trim()===row&&row&&measure(row,line)*line.size<=line.width+.01,`${at(field)}: “${row}” is too wide`)
  }
  for(const [field,text] of Object.entries({name:info.name,alternate:info.alternateName===info.name?'':info.alternateName,title:info.title,company:info.company,tagline:info.tagline,...(info.headline&&{headline:info.headline}),...Object.fromEntries(contactRows(info,locale).map(row=>[row.id,row.value]))}))assert.equal(bare(own[field as Field]?.text??''),bare(text??''),at(field)+' is printed whole')
  assert.deepEqual([own.area1,own.area2,own.area3].flatMap(line=>line?[bare(line.text)]:[]),(info.expertise??[]).filter(area=>area.trim()).slice(0,3).map(bare))
  // A number is the same in every language, and so is its size.
  for(const field of ['telephone','email','address'] as const)if(own[field])assert.equal(own[field]!.size,lines[locales.find(other=>lines[other][field])!][field]!.size)
  const caption=qrCaption(locale);assert.ok(measure(caption.text,{face:'sans',weight:400,tracking:QR.caption.tracking})*caption.size<=QR.size+.01,at('caption'))
 }
 // Nothing lies on anything else.
 for(const side of ['front','back'] as const){
  const here=[rules[side],...fields.filter(field=>(['name','alternate','title','company','telephone','email','address'].includes(field)?'front':'back')===side).map(field=>lines[locales.find(locale=>lines[locale][field])!][field]!)].sort((a,b)=>a.top-b.top)
  for(let i=1;i<here.length;i++)assert.ok(here[i]!.top>=here[i-1]!.top+here[i-1]!.height-.01,side+' lines overlap')
 }
 return lines
}
