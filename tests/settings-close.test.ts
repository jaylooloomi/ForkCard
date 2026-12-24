import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {siteCopy} from '../src/site-copy.ts'
import {locales} from '../src/config.ts'
const read=(path:string)=>readFileSync(new URL(path,import.meta.url),'utf8')
const settings=read('../src/settings.ts'),main=read('../src/main.ts'),css=read('../src/site.css')
test('changing the look can be left by its own button, by Escape and by the languages, and gives the focus back',()=>{
 assert.match(settings,/done\.addEventListener\('click',\(\)=>\{film\.take\(\);close\(\)\}\)/)
 assert.match(settings,/if\(restoreFocus\)button\.focus\(\)/)
 // Escape goes back one step at a time: the search, the wall of all frames, the tools.
 // Focus may be on the card or in the toolbar, so the page asks for the same step.
 assert.match(settings,/if\(search\.value\)\{search\.value='';sift\(\)\}else if\(seek\)setSeek\(false\);else if\(spread\)setSpread\(false\);else close\(\)/)
 assert.match(settings,/e\.key==='Escape'\)\{e\.preventDefault\(\);back\(\)\}/);assert.match(settings,/return \{commit,close,back,/);assert.match(main,/settings\.back\(\)/)
 for(const locale of locales){const words=siteCopy[locale];assert.ok(words.done&&words.reset&&words.customise);assert.notEqual(words.done,words.reset)}
 assert.match(settings,/\[done,'done'\]/);assert.match(settings,/reset\.setAttribute\('aria-label',t\.reset\)/)
 // The two buttons are there only while the tools are.
 assert.match(css,/#appearance-reset,#appearance-close\{display:none\}[^}]*\}\s*\[data-view=customise\] :is\(#appearance-reset,#appearance-close\)[^{]*\{display:inline-flex\}/)
})
test('the card is never covered: each view keeps its own place for it, and the four slots are tabs of one film',()=>{
 assert.match(main,/opened:\(\)=>\{closeMenu\(\);setView\('customise'\)\}/)
 assert.match(settings,/role="tablist" aria-labelledby="appearance-title"/);assert.match(settings,/role="tab" class="slot"[^`]*aria-controls="film"/)
 assert.match(settings,/tab\.setAttribute\('aria-selected',String\(mine\)\);tab\.tabIndex=mine\?0:-1/)
 assert.match(css,/\.spot\[data-for=customise\]\{[^}]*bottom:calc\(var\(--film\)/)
})
test('one status line says how the preview is; it stands outside the turning card and waits before it speaks',()=>{
 assert.equal((main.match(/id="fallback-label"/g)||[]).length,1)
 assert.match(main,/<\/div>\s*<p id="fallback-label" class="preview-stage-status" role="status" aria-live="polite"[^>]*hidden>/)
 assert.match(main,/label\.hidden=previewPhase==='three'\|\|\(previewPhase==='loading'&&!previewShown\)/)
 assert.match(main,/card\.setAttribute\('aria-busy',String\(previewPhase==='loading'\)\)/)
 assert.match(main,/if\(previewPhase==='loading'\)\{previewShown=true;syncPreviewText\(\)\}\s*\},120\)/s)
 assert.match(main,/if\(loadingTimer!==undefined\)window\.clearTimeout\(loadingTimer\)\s*loadingTimer=undefined;previewShown=false/s)
 // Inside the tools the same news stands beside the slots, once.
 assert.match(settings,/id="appearance-status" role="status" hidden/)
 assert.match(css,/\[data-view=customise\] \.preview-stage-status:not\(\[data-state=loading\]\)\{visibility:hidden\}/)
})
test('one height is used everywhere, and every upright page or phone on its side gets the same rules in style and script',()=>{
 // 100vh also counts what lies under the address bar of a phone: only the variable may name it.
 const heights=css.replace(/\/\*[\s\S]*?\*\//g,'').match(/\b\d+d?vh\b/g)!.filter(value=>/^(100d?|38)vh$/.test(value));assert.deepEqual(heights,['100vh','100dvh','100dvh'])
 assert.match(css,/@supports\(height:100dvh\)\{:root\{--vh:100dvh\}\}/)
 for(const name of ['compactPage','lyingPage']){const query=settings.match(new RegExp(`${name}='([^']+)'`))![1]!;assert.ok(css.includes('@media'+query)||query.split(' and ').every(part=>css.includes(part)),name)}
 // The film stands in a row of its own and takes what is left, so it cannot reach the name above it.
 assert.match(css,/\.customise\{position:absolute;inset:var\(--under\) 0 0;[^}]*display:grid;[^}]*grid-template-rows:auto minmax\([^)]*\) auto minmax\(/)
 assert.match(css,/\.slot-now\{grid-row:3;/);assert.match(css,/\.film\{grid-row:4;height:auto;/)
 // Print samples do not depend on :has(), which older browsers drop with the whole rule.
 assert.ok(css.includes('.film[data-kind=finish] .tile{display:grid;place-items:center;'));assert.doesNotMatch(css,/\.tile[^{]*:has\(/)
})
