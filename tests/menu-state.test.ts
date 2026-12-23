import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {toggleLocaleMenu} from '../src/menu-state.ts'
import {locales} from '../src/config.ts'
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
test('desktop and portrait use the same eight-language menu and overlay closure without focus theft',()=>{
 assert.equal(locales.length,8)
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(main,/toggleLocaleMenu\(menu,id\('locale-toggle'\),\(\)=>settings\.close\(false\)\)/)
 assert.match(main,/for\(const l of locales\)/)
 assert.match(main,/if\(e\.key==='Escape'\)\{closeMenu\(\);return\}/)
 assert.match(main,/if\(!\(e\.target as Element\)\.closest\('\.locale-picker'\)\)closeMenu\(\)/)
 const settings=readFileSync(new URL('../src/settings.ts',import.meta.url),'utf8')
 assert.match(settings,/function close\(restoreFocus=true\)/)
 assert.match(settings,/if\(restoreFocus\)button\.focus\(\)/)
 const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8')
 assert.match(css,/\.locale-picker\{position:relative;z-index:12;/)
})

test('language button uses an accessible, aligned stroke chevron with reduced-motion handling',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(main,/<svg class="chevron" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">/)
 assert.match(main,/stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/)
 assert.doesNotMatch(main,/⌄/)
 const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8')
 assert.match(css,/#locale-toggle\{[^}]*min-height:44px;/)
 assert.match(css,/#locale-toggle\[aria-expanded=true\] \.chevron\{transform:rotate\(180deg\)\}/)
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\.chevron\{transition:none\}\}/)
})
test('native 8-language single-column listbox uses local vector flags, full names, selected checks and keyboard navigation',async()=>{
 const {languageOptions,flagMark,localeCheck}=await import('../src/locale-picker-art.ts')
 assert.equal(Object.keys(languageOptions).length,8)
 assert.deepEqual(locales.map(l=>languageOptions[l].name),['繁體中文','English','日本語','한국어','Deutsch','Français','Español','Português'])
 for(const locale of locales){
  const flag=flagMark(locale);assert.match(flag,/<svg class="locale-flag" width="24" height="16" viewBox="0 0 30 20" aria-hidden="true"/)
  assert.doesNotMatch(flag,/https?:|<image|emoji/)
 }
 assert.match(localeCheck,/stroke-linecap="round"/)
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(main,/role="listbox"/);assert.match(main,/aria-haspopup="listbox"/)
 assert.match(main,/setAttribute\('role','option'\)/);assert.match(main,/setAttribute\('aria-selected',String\(checked\)\)/)
 assert.match(main,/event\.key==='ArrowDown'/);assert.match(main,/event\.key==='ArrowUp'/);assert.match(main,/event\.key==='Home'/);assert.match(main,/event\.key==='End'/)
 assert.match(main,/event\.key==='Escape'.*closeMenu\(\);id\('locale-toggle'\)\.focus\(\)/)
 const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8')
 assert.match(css,/\.locale-menu\{[^}]*overflow-y:auto;[^}]*flex-direction:column;/)
 assert.match(css,/\.locale-menu button\{[^}]*min-height:44px;/)
 assert.match(css,/\.locale-menu button\[aria-selected=true\] \.locale-check\{opacity:1\}/)
})
test('both header controls keep fixed 44px localized dimensions in desktop and responsive tracks',()=>{
 const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8')
 assert.match(css,/--appearance-control-width:136px;--locale-control-width:136px/)
 assert.match(css,/grid-template-columns:minmax\(0,1fr\) var\(--appearance-control-width\) var\(--locale-control-width\)/)
 assert.match(css,/\.toolbar #appearance-toggle,\.toolbar #locale-toggle\{[^}]*inline-size:100%;block-size:44px;min-block-size:44px;/s)
 assert.match(css,/--appearance-control-width:114px;--locale-control-width:114px/)
 assert.match(css,/--appearance-control-width:104px;--locale-control-width:108px/)
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(main,/t\.settings\+': '\+languageOptions\[locale\]\.name/)
 const settings=readFileSync(new URL('../src/settings.ts',import.meta.url),'utf8')
 assert.match(settings,/button\.setAttribute\('aria-label',t\[0\]\)/)
})
