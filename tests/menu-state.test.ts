import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {toggleLocaleMenu} from '../src/menu-state.ts'
import {locales} from '../src/config.ts'
import {icons,languageNames} from '../src/site/shell.ts'
test('one click closes Appearance and opens the language popup immediately',()=>{
 const menu={hidden:true},attrs:Record<string,string>={}
 const toggle={setAttribute(k:string,v:string){attrs[k]=v}}
 let appearanceOpen=true,closeCalls=0
 const close=()=>{appearanceOpen=false;closeCalls++}
 toggleLocaleMenu(menu,toggle,close)
 assert.equal(appearanceOpen,false)
 assert.equal(menu.hidden,false)
 assert.equal(attrs['aria-expanded'],'true')
 assert.equal(closeCalls,1)
 toggleLocaleMenu(menu,toggle,close)
 assert.equal(menu.hidden,true)
 assert.equal(attrs['aria-expanded'],'false')
 assert.equal(closeCalls,1)
})
const read=(path:string)=>readFileSync(new URL(path,import.meta.url),'utf8')
test('one menu of eight languages, each in its own name, for every screen; choosing or leaving closes it',()=>{
 assert.deepEqual(locales.map(l=>languageNames[l]),['繁體中文','English','日本語','한국어','Deutsch','Français','Español','Português'])
 const main=read('../src/main.ts')
 assert.match(main,/toggleLocaleMenu\(menu,id\('locale-toggle'\),\(\)=>\{settings\.close\(false\);editor\.close\(false\)\}\)/)
 assert.match(main,/for\(const l of locales\)/)
 assert.match(main,/b\.lang=l;b\.setAttribute\('role','option'\)/,'a screen reader speaks each name in its language')
 // Wherever the focus is, Escape closes the languages first and steps back in the tools next.
 assert.match(main,/if\(e\.key==='Escape'\)\{if\(!menu\.hidden\)closeMenu\(\);else if\(!editor\.back\(\)\)settings\.back\(\);return\}/)
 assert.match(main,/if\(!\(e\.target as Element\)\.closest\('#locale-menu,#locale-toggle'\)\)closeMenu\(\)/)
 // Leaving the menu brings the card back to its first place.
 assert.match(main,/function closeMenu\(\)\{if\(menu\.hidden\)return;.*if\(view==='language'\)setView\('viewer'\)\}/)
 const settings=read('../src/settings.ts')
 assert.match(settings,/function close\(restoreFocus=true\)/)
 assert.match(settings,/if\(restoreFocus\)button\.focus\(\)/)
})
test('the language list is a keyboard listbox with one tab stop and an announced choice',()=>{
 const main=read('../src/main.ts')
 assert.match(main,/id="locale-menu" role="listbox" hidden/);assert.match(main,/aria-haspopup="listbox" aria-controls="locale-menu"/)
 assert.match(main,/el\.setAttribute\('aria-selected',String\(checked\)\);el\.tabIndex=checked\?0:-1/)
 for(const key of ['ArrowDown','ArrowUp','Home','End'])assert.ok(main.includes(`event.key==='${key}'`),key)
 assert.match(main,/event\.key==='Escape'.*closeMenu\(\);id\('locale-toggle'\)\.focus\(\)/)
 assert.match(main,/words\.language\+': '\+languageNames\[locale\]/,'the button says what it does and what is chosen')
})
test('controls are drawn, not typed; they are at least 44px high, show focus and respect reduced motion',()=>{
 for(const [name,svg] of Object.entries(icons)){
  assert.match(svg,new RegExp(`^<svg class="icon icon-${name}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">`))
  assert.doesNotMatch(svg,/https?:|<image/)
 }
 const css=read('../src/site.css')
 assert.match(css,/\.btn\{[^}]*min-height:(4[4-9]|5\d)px;min-width:(4[4-9]|5\d)px/)
 assert.match(css,/\.locale-menu button\{[^}]*min-height:44px/)
 assert.match(css,/\.locale-menu\{[^}]*overflow-y:auto/)
 assert.match(css,/:focus-visible\{outline:2\.5px solid var\(--lamp\)/)
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{animation:none!important;transition-duration:\.01s!important/)
 // Nothing on the page asks another server for anything.
 for(const file of ['../src/site.css','../src/card-face.css','../src/site-fonts.css'])assert.doesNotMatch(read(file),/https?:/)
})
