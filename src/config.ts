export const locales = ['zh-TW', 'en', 'ja', 'ko', 'de', 'fr', 'es', 'pt'] as const
export type Locale = typeof locales[number]
export type LocalizedFields = {name:string;alternateName:string;title:string;company:string;headline?:string;tagline?:string;expertise?:string[];telephone?:string;email?:string;address?:string;demoContact?:boolean}
export type Profile = {
  name: string
  alternateName: string
  title: string
  company: string
  githubOwner?: string
  qrUrl?: string
  links?: {label:string, url:string}[]
  material: string
  theme: string
  effect?: string
  /** 0–100 percent, 100 when it is left out */
  effectStrength?: number
  textFinish?: import('./text-finish').TextFinish
  locale: Locale
  headline?:string
  tagline?:string
  expertise?:string[]
  telephone?:string
  email?:string
  address?:string
  demoContact?:boolean
  localized?:Partial<Record<Locale,Partial<LocalizedFields>>>
}
export type OwnerContext = { hostname?: string; buildOwner?: string; localDemoOwner?: string }
export function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const parsed = new URL(value.trim())
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : null
  } catch { return null }
}
export function githubUsername(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const canonical = value.trim().toLowerCase()
  return /^[a-z\d](?:[a-z\d]|-(?!-)){0,38}$/i.test(canonical) && !canonical.endsWith('-') ? canonical : null
}
export function githubProfileDestination(profile: Pick<Profile,'githubOwner'>, context: OwnerContext): string | null {
  const hostMatch = context.hostname?.toLowerCase().match(/^([a-z\d-]+)\.github\.io$/)
  const name = githubUsername(profile.githubOwner) || githubUsername(context.buildOwner) || githubUsername(hostMatch?.[1]) || (!context.hostname || ['localhost','127.0.0.1','::1'].includes(context.hostname) ? githubUsername(context.localDemoOwner) : null)
  return name ? `https://github.com/${name}` : null
}
export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value)
}
export function faceAfterSwipe(start: number, end: number, face: 0|1, minimum = 52): 0|1 {
  if (Math.abs(end - start) < minimum) return face
  return end < start ? 1 : 0
}
export const materialRegistry = { 'paper-studio': { id: 'paper-studio', title:'Cotton letterpress / Paper Studio' } } as const
export const themeRegistry = { 'ai-robots': { id: 'ai-robots', title:'AI Agents / animated miniature robots' } } as const

export const effectRegistry = { none:{id:"none",title:"None"}, fire:{id:"fire",title:"Embers"}, rain:{id:"rain",title:"Rain"}, particles:{id:"particles",title:"Gold dust"}, sakura:{id:"sakura",title:"Sakura petals"} } as const
export type EffectId = keyof typeof effectRegistry
export function validateEffect(value: unknown): EffectId { return typeof value === "string" && Object.prototype.hasOwnProperty.call(effectRegistry,value) ? value as EffectId : "none" }

export function profileForLocale(profile:Profile,locale:Locale):LocalizedFields {
 const base:LocalizedFields={name:locale==='zh-TW'?profile.alternateName||profile.name:profile.name,alternateName:locale==='zh-TW'?profile.name:profile.alternateName,title:profile.title,company:profile.company,headline:profile.headline,tagline:profile.tagline,expertise:profile.expertise,telephone:profile.telephone,email:profile.email,address:profile.address,demoContact:profile.demoContact}
 return {...base,...profile.localized?.[locale]}
}
