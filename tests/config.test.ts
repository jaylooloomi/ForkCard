import test from 'node:test'
import assert from 'node:assert/strict'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
import pngjs from 'pngjs'
import { githubProfileDestination, githubUsername, safeHttpsUrl, faceAfterSwipe, locales, isLocale, materialRegistry, themeRegistry, effectRegistry, validateEffect } from '../src/config.ts'
import { copy } from '../src/locales/strings.ts'
import {cardQrTarget} from '../src/export-route.ts'
import {normalizeSelection} from '../src/settings-state.ts'
const qrProfile={material:'paper-studio',theme:'ai-robots',effect:'none',locale:'en' as const}
const qrSelection=normalizeSelection(qrProfile)
const pageUrl='https://fork-owner.github.io/card/'
const context={hostname:'fork-owner.github.io',buildOwner:'fork-owner',localDemoOwner:'jaylooloomi'}
test('Separate GitHub link points to owner profile, never repository or upstream',()=>{assert.equal(githubProfileDestination({},context),'https://github.com/fork-owner');assert.equal(githubProfileDestination({},{hostname:'hello-world.github.io'}),'https://github.com/hello-world');assert.equal(githubProfileDestination({githubOwner:'custom-owner'},context),'https://github.com/custom-owner');assert.equal(githubProfileDestination({},{hostname:'unknown.example'}),null)})
test('verified fork owner wins over the localhost demo and host for separate GitHub link',async()=>{
 const preview={hostname:'localhost',buildOwner:'fork-owner',localDemoOwner:'jaylooloomi'};
 const expected='https://github.com/fork-owner';
 assert.equal(githubProfileDestination({},preview),expected);
 assert.equal(githubProfileDestination({githubOwner:'fork-owner'},{hostname:'localhost',localDemoOwner:'jaylooloomi'}),expected);
 assert.equal(githubProfileDestination({},{...preview,hostname:'upstream.github.io'}),expected);
 assert.equal(githubProfileDestination({},{hostname:'unknown.example',localDemoOwner:'jaylooloomi'}),null);
 assert.equal(githubProfileDestination({},{hostname:'localhost'}),null);
 for(const url of [expected,cardQrTarget(pageUrl,qrSelection,{...qrProfile,qrUrl:'https://example.com/card'},'en')]){
  const png=pngjs.PNG.sync.read(await QRCode.toBuffer(url!,{width:208,margin:4,errorCorrectionLevel:'M'}));
  assert.equal(jsQR(Uint8ClampedArray.from(png.data),png.width,png.height)?.data,url);
 }
})
test('HTTPS override wins and malicious/non-HTTPS values are rejected',()=>{assert.equal(cardQrTarget(pageUrl,qrSelection,{...qrProfile,qrUrl:'https://example.com/card'},'en'),'https://example.com/card');for(const bad of ['javascript:alert(1)','http://example.com','https://example.com@evil.com','https://user:pass@example.com','//example.com','file:///etc/passwd'])assert.equal(safeHttpsUrl(bad),null);assert.equal(cardQrTarget(pageUrl,qrSelection,{...qrProfile,qrUrl:'http://example.com'},'en'),null);assert.equal(githubUsername('../john'),null);assert.equal(githubUsername('john--doe'),null);assert.equal(githubUsername('john-'),null)})
test('actual QR encoding decodes download route and custom URL',async()=>{for(const url of [cardQrTarget(pageUrl,qrSelection,qrProfile,'en'),cardQrTarget(pageUrl,qrSelection,{...qrProfile,qrUrl:'https://example.com/a?x=2'},'en')]){assert.ok(url);const bytes=await QRCode.toBuffer(url!,{width:208,margin:4,errorCorrectionLevel:'M',color:{dark:'#392b1f',light:'#fff9f0'}});const png=pngjs.PNG.sync.read(bytes);assert.equal(jsQR(Uint8ClampedArray.from(png.data),png.width,png.height)?.data,url)}})
test('horizontal gestures preserve face on a short swipe',()=>{assert.equal(faceAfterSwipe(210,100,0),1);assert.equal(faceAfterSwipe(100,220,1),0);assert.equal(faceAfterSwipe(100,120,1),1);assert.equal(faceAfterSwipe(100,125,0),0)})
test('all eight locales include all visible copy with no accidental placeholders',()=>{assert.deepEqual(Object.keys(copy).sort(),[...locales].sort());for(const l of locales){assert.ok(isLocale(l));assert.deepEqual(Object.keys(copy[l]).sort(),Object.keys(copy.en).sort());for(const v of Object.values(copy[l]))assert.ok(v.trim().length)}assert.equal(isLocale('invalid'),false)})
test('registry promises only actually implemented pairing',()=>{assert.deepEqual(Object.keys(materialRegistry),['paper-studio']);assert.deepEqual(Object.keys(themeRegistry),['ai-robots'])})

test("optional effects are separate and use safe fallback",()=>{assert.deepEqual(Object.keys(effectRegistry),["none","fire","rain","particles","sakura"]);assert.equal(validateEffect("sakura"),"sakura");assert.equal(validateEffect("constructor"),"none");assert.equal(validateEffect(undefined),"none")})

// A mobile card still displays the complete QR bitmap, including the 4-module quiet zone.
test('default QR remains decodable at small mobile and desktop display sizes',async()=>{
 const url=cardQrTarget(pageUrl,qrSelection,qrProfile,'en')!; const source=pngjs.PNG.sync.read(await QRCode.toBuffer(url,{width:208,margin:4,errorCorrectionLevel:'M'}));
 for(const size of [64,70,148]){
  const area=new Uint8ClampedArray(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const idx=(Math.floor((y+.5)*source.height/size)*source.width+Math.floor((x+.5)*source.width/size))*4;area.set(source.data.subarray(idx,idx+4),(y*size+x)*4)}
  assert.equal(jsQR(area,size,size)?.data,url,`QR at ${size}px`);
 }
})

import { curlPoint } from '../src/curl-math.ts'
test('paper curl keeps anchored edge stationary and bends lifted edge in depth',()=>{
 const width=1.6,height=1
 assert.deepEqual(curlPoint(-.8,0,width,height,0,1),{x:-.8,y:0,z:0})
 assert.deepEqual(curlPoint(-.8,0,width,height,.25,1),{x:-.8,y:0,z:0})
 assert.ok(curlPoint(.8,0,width,height,.25,1).z>.05)
 const a=curlPoint(.8,.2,width,height,.25,1),b=curlPoint(-.8,.2,width,height,.25,-1)
 assert.equal(a.x,-b.x);assert.equal(a.z,b.z)
 assert.ok(curlPoint(.8,0,width,height,1,1).x<-.8)
})

import { profileForLocale, type Profile } from '../src/config.ts'
test('localized profile resolves explicit translations without changing unrelated fork identity',()=>{
 const sample:Profile={name:'Alice Example',alternateName:'',title:'Engineer',company:'Example',locale:'en',material:'paper-studio',theme:'ai-robots',localized:{ja:{name:'アリス',headline:'技術'},ko:{name:'앨리스',title:'엔지니어'}}}
 assert.equal(profileForLocale(sample,'ja').name,'アリス')
 assert.equal(profileForLocale(sample,'ko').title,'엔지니어')
 assert.equal(profileForLocale(sample,'de').name,'Alice Example')
 assert.equal(profileForLocale(sample,'de').headline,undefined)
})
