import raw from '../../templates/templates.json' with {type:'json'}
import roles from './roles.json' with {type:'json'}
import {showroomLook,inGroup,groups} from '../site/look-groups.ts'
import {normalizeFinish} from '../text-finish.ts'
import type {Look} from '../download.ts'
import {locales,type Locale,type Profile} from '../config.ts'
import {wordsOn,withEdits,type Edits} from '../card-edits.ts'

export const fields=['title','headline','tagline','area1','area2','area3'] as const
export type Field=typeof fields[number]
export type Draft=Partial<Record<Field,string>>
export type Mode='both'|'style'|'copy'
export type Idea={id:number;reason:string}
export type Proposal={ideas:Idea[];draft:Draft}
export const catalogue=raw.map((entry,i)=>{
 const {material,theme,effect,textFinish,effectStrength,series}=showroomLook(entry)
 const look:Look={selection:{material,theme,effect},finish:normalizeFinish(textFinish),strength:effectStrength??100}
 return {id:i+1,theme,look,group:groups.slice(1).find(group=>inGroup(group,theme,series==='tech'))}
})
// A small multilingual nearest-neighbour index. Rare terms (e.g. dentistry)
// count more than common ones (e.g. manager). Index only public job titles.
const aliases:Record<string,string>={
 'ai-robots':'AI robotics 機器人 人工智慧 人工智能 ロボット 로봇',
 'flagship-chip':'芯片 晶片 聯發科 mediatek cpu processor 半導體',
 'semiconductor-fab':'半導体 半導體 晶圓 台積電 semiconductor foundry tsmc 반도체',
 software:'軟體 程式 開發 前端 後端 軟體工程師 developer frontend backend programming',
 'ic-design':'晶片 IC ASIC 電路 電子',
 'cloud-platform':'微軟 microsoft azure cloud SaaS 雲端 クラウド 클라우드',
 'data-center':'伺服器 機房 server infrastructure 資安 cybersecurity',
 'precision-assembly':'鴻海 foxconn 製造 精密 組裝 manufacturing',
 headquarters:'企業 總經理 執行長 營運 executive CEO COO director manager business',
 consulting:'顧問 專案管理 產品經理 策略 行銷 consultant marketing product',
 insurance:'保險 壽險 產險 保单 保單 業務 保険 보험 insurance broker',
 finance:'銀行 理財 金融 banking finance',law:'法律 法務 律師 lawyer attorney legal',
 medicine:'醫師 醫生 醫療 醫院 看診 doctor healthcare',
 education:'老師 家教 講師 teacher tutor 教育',
 'graphic-design':'平面 視覺 品牌 設計師 UI UX branding graphic designer',
 photography:'拍照 攝影 婚攝 photo photographer',coffee:'咖啡 coffee barista café',
 architecture:'建築 architect',florist:'花店 花藝 flowers',chef:'餐飲 主廚 餐廳 chef restaurant',
 cyberpunk:'賽博龐克 霓虹 cyberpunk neon',music:'音樂 鋼琴 music',bakery:'甜點 烘焙 麵包 pastry',
 'real-estate':'房仲 房產 不動產 地產 realtor',travel:'旅遊 旅行 導遊 tourism'
}
function tokens(value:string){
 const parts=value.normalize('NFKC').toLowerCase().match(/[a-zÀ-ž0-9]+|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}ー]+/gu)??[]
 return new Set(parts.flatMap(p=>/^[a-zÀ-ž0-9]/.test(p)?p.length>1?[p]:[]:
  Array.from({length:p.length-1},(_,i)=>p.slice(i,i+2))))
}
const documents=new Map<string,Set<string>>(),frequency=new Map<string,number>()
for(const {theme} of catalogue){
 if(documents.has(theme))continue
 const terms=tokens([theme,aliases[theme],...((roles as Record<string,string[]>)[theme]??[])].join(' '))
 documents.set(theme,terms)
 for(const term of terms)frequency.set(term,(frequency.get(term)??0)+1)
}
// Editorial alternatives, in catalogue order. Avoid substituting an unrelated
// profession just because two role names share a generic word like "engineer".
const families=[
 [61,62,71,29,68,66],[28,64,63,65,1,68],[30,33,66,32,67,29],
 [13,69,72,41,26],[19,26,69,72,37],[37,38,69,72,26],[40,69,72,70,64],
 [34,35,36,27,62],[17,39,59,24,8],[31,46,41,70,4],
 [2,9,50,51,47,24],[52,53,8,47,5],[25,8,53,24],[47,48,59,5,46],
 [42,43,45,44,4,20],[20,4,45,52,70],[15,16,23,4,7,43],[7,12,49,58,1],
 [3,11,14,22,8],[54,22,14,3,57],[55,21,8,22,60],[6,10,57,68,27],[56,17,8,27]
]
export function related(id:number){
 return [...new Set([id,...families.filter(f=>f.includes(id)).flat(),69,72,70,24])]
}
const score=(query:Set<string>,theme:string)=>{
 let total=0
 for(const word of query)if(documents.get(theme)!.has(word))total+=Math.log(1+documents.size/frequency.get(word)!)
 return total
}
export function rank(brief:string,source:Draft,theme:string){
 const query=tokens(brief),context=tokens(Object.values(source).join(' '))
 const plain=/簡約|低調|沉穩|極簡|簡潔|minimal|simple|subtle|シンプル|심플/i.test(brief)
 const dark=/深色|暗色|黑色|dark|noir|schwarz|ダーク|어두/i.test(brief)
 const light=/明亮|白色|淺色|白底|white|light|clair|hell|白い|밝/i.test(brief)
 const first=catalogue.map(c=>{
  const material=c.look.selection.material
  const style=(plain&&c.look.selection.effect==='none'?1:0)+(dark&&/midnight|graphite|black|obsidian/.test(material)?5:0)+(light&&/white|paper|zirconia/.test(material)?5:0)
  const exact=brief.trim().toLowerCase()
  const alias=aliases[c.theme]?.toLowerCase().split(' ').includes(exact)?12:0
  return {...c,score:score(query,c.theme)*5+score(context,c.theme)+style+alias+(theme===c.theme ? .15 : 0)}
 }).sort((a,b)=>b.score-a.score||a.id-b.id)
 const lead=first[0]
 const choices:typeof first=[]
 // Vary the stock and subject without drifting into unrelated professions.
 const pool=related(lead.id)
 const matches=first.filter(x=>pool.includes(x.id)).sort((a,b)=>b.score-a.score||pool.indexOf(a.id)-pool.indexOf(b.id))
 for(const entry of [lead,...matches,...first.filter(x=>x.group===lead.group)]){
  if(choices.some(x=>x.look.selection.material===entry.look.selection.material))continue
  choices.push(entry)
  if(choices.length===3)break
 }
 return choices
}
export function strengthFor(brief:string){
 const percent=brief.match(/(\d{1,3})\s*[%％]/)
 if(percent)return Math.min(100,Number(percent[1]))
 if(/無特效|不要特效|關閉特效|no effects?/i.test(brief))return 0
 if(/低調|穩重|簡約|簡潔|淡|極簡|subtle|minimal|quiet|discret|schlicht|シンプル|控えめ|은은/i.test(brief))return 22
 return 50
}
export function sourceFor(profile:Profile,locale:Locale):Draft{
 const all=wordsOn(profile,locale)
 return Object.fromEntries(fields.filter(k=>all[k]).map(k=>[k,all[k]]))
}
// Keep a selected change local to its language even where normal editing
// would lend a new main-language value to the other seven translations.
export function change(base:Profile,prior:Edits|null,theme:string,locale:Locale,patch:Draft):Edits{
 const original=withEdits(base,prior)
 const next:Edits=prior?structuredClone(prior):{theme,main:locale,shared:{},words:{}}
 const chosen=next.words[locale]??={}
 for(const field of fields){
  if(patch[field]===undefined)continue
  chosen[field]=patch[field]
  if(locale===next.main)for(const other of locales){
   if(other===locale)continue
   const alt=next.words[other]??={}
   alt[field]??=wordsOn(original,other)[field]
  }
 }
 // A style-only change must keep the visitor's identity on sample forks.
 if(!prior&&!Object.keys(chosen).length)chosen.title=wordsOn(base,locale).title
 return next
}
export function draftFor(source:Draft,locale:Locale,brief:string):Draft{
 const title=brief.match(/(?:職稱|職務|title|role|肩書き|직함|puesto|poste|cargo|beruf)\s*[=:：]\s*([^，,。;；\n]{1,55})/i)?.[1]?.trim()||source.title
 const areas=brief.match(/(?:專長|技能|skills|expertise|専門|전문|kompetenzen|especialidades)\s*[=:：]\s*([^\n。;；]+)/i)?.[1]?.split(/[、,，/|]/).map(s=>s.trim()).filter(Boolean)
 const skills=(areas?.length?areas:[source.area1,source.area2,source.area3].filter(Boolean) as string[]).slice(0,3)
 const join=skills.slice(0,2).join(' · ')
 const focus={ 'zh-TW':'專注於',en:'Focused on ',ja:'専門分野　',ko:'전문 분야　',de:'Schwerpunkt ',fr:'Spécialités · ',es:'Especialidades · ',pt:'Especialidades · ' }
 const draft:Draft={title,headline:[title,skills[0]].filter(Boolean).join(' ｜ '),tagline:join?focus[locale]+join:source.headline}
 skills.forEach((skill,i)=>{draft[fields[i+3]]=skill})
 return Object.fromEntries(Object.entries(draft).filter(([,v])=>!!v&&v.length<=120))
}
