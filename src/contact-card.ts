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
 pt:['Telefone','E-mail','Morada','CONTACTO DE EXEMPLO']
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
export function contactLabels(locale:Locale):Record<ContactId,string>{const [telephone,email,address]=labels[locale];return {telephone,email,address}}
export function contactDemoLabel(locale:Locale){return labels[locale][3]}
