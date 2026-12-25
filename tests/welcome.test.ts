import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {promptFor} from '../src/smart/assistant.ts'

test('the welcome pages offer the same prompt as Smart match',()=>{
 for(const [lang,path] of [['en','welcome/'],['zh-TW','welcome/zh-tw/']] as const){
  const html=readFileSync(new URL('../'+path+'index.html',import.meta.url),'utf8')
  const [,words,href]=html.match(/<p id="prompt"><span>([^<]+)<\/span> <a href="([^"]+)"/)!
  const root='https://example.test/fork/'
  assert.equal(words+'\n'+new URL(href,root+path).href,promptFor(lang,root).trim())
 }
})
