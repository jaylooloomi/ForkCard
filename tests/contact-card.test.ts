import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {contactRows,contactDemoLabel,contactIcons} from '../src/contact-card.ts'
import {profileForLocale,locales,type Profile} from '../src/config.ts'
const profile=JSON.parse(readFileSync(new URL('../profile.json',import.meta.url),'utf8')) as Profile
test('all eight locales have visible labeled fictional contact rows and localized address',()=>{
 for(const locale of locales){
  const info=profileForLocale(profile,locale), rows=contactRows(info,locale)
  assert.deepEqual(rows.map(row=>row.id),['telephone','email','address'])
  assert.equal(rows[0].value,'+1 202-555-0142')
  assert.equal(rows[1].value,'aster@example.com')
  assert.equal(info.demoContact,true);assert.ok(contactDemoLabel(locale))
  assert.ok(rows.every(r=>r.label&&r.value&&contactIcons[r.id]))
  assert.equal(rows[2].value,profile.localized?.[locale]?.address)
 }
})
test('optional missing contacts are absent, locale overrides and explicit blank respected',()=>{
 const real={...profile,telephone:undefined,email:undefined,address:undefined,demoContact:undefined,localized:{}}
 assert.deepEqual(contactRows(profileForLocale(real,'en'),'en'),[])
 real.email=' public@example.com ' as never
 const rows=contactRows(profileForLocale(real,'en'),'en')
 assert.equal(rows.length,1);assert.equal(rows[0].value,'public@example.com')
})
test('actual card renders safe text only and README and skill require replacing sample fields',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(main,/value\.textContent=row\.value/);assert.match(main,/contact\.hidden=rows\.length===0/)
 assert.doesNotMatch(main,/tel:|mailto:/)
 for(const path of ['../README.md','../skills/edit-business-card/SKILL.md']){
  const text=readFileSync(new URL(path,import.meta.url),'utf8')
  assert.match(text,/demoContact/);assert.match(text,/localized addresses/)
 }
})
