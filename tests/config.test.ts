import test from 'node:test'
import assert from 'node:assert/strict'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
import pngjs from 'pngjs'
import { qrDestination, githubUsername, safeHttpsUrl, faceAfterSwipe, locales, isLocale, materialRegistry, themeRegistry, effectRegistry, validateEffect } from '../src/config.ts'
import { copy } from '../src/locales/strings.ts'
const context={hostname:'fork-owner.github.io',buildOwner:'fork-owner',localDemoOwner:'jaylooloomi'}
test('QR points to owner profile, never repository or upstream',()=>{assert.equal(qrDestination({},context),'https://github.com/fork-owner');assert.equal(qrDestination({},{hostname:'hello-world.github.io'}),'https://github.com/hello-world');assert.equal(qrDestination({githubOwner:'custom-owner'},context),'https://github.com/custom-owner');assert.equal(qrDestination({},{hostname:'unknown.example'}),null)})
test('HTTPS override wins and malicious/non-HTTPS values are rejected',()=>{assert.equal(qrDestination({qrUrl:'https://example.com/card'},context),'https://example.com/card');for(const bad of ['javascript:alert(1)','http://example.com','https://example.com@evil.com','https://user:pass@example.com','//example.com','file:///etc/passwd'])assert.equal(safeHttpsUrl(bad),null);assert.equal(qrDestination({qrUrl:'http://example.com'},context),null);assert.equal(githubUsername('../john'),null);assert.equal(githubUsername('john--doe'),null);assert.equal(githubUsername('john-'),null)})
test('actual QR encoding decodes default fork owner and custom URL',async()=>{for(const url of [qrDestination({},context),qrDestination({qrUrl:'https://example.com/a?x=2'},context)]){assert.ok(url);const bytes=await QRCode.toBuffer(url!,{width:208,margin:4,errorCorrectionLevel:'M',color:{dark:'#392b1f',light:'#fff9f0'}});const png=pngjs.PNG.sync.read(bytes);assert.equal(jsQR(Uint8ClampedArray.from(png.data),png.width,png.height)?.data,url)}})
test('horizontal gestures preserve face on a short swipe',()=>{assert.equal(faceAfterSwipe(210,100,0),1);assert.equal(faceAfterSwipe(100,220,1),0);assert.equal(faceAfterSwipe(100,120,1),1);assert.equal(faceAfterSwipe(100,125,0),0)})
test('all eight locales include all visible copy with no accidental placeholders',()=>{assert.deepEqual(Object.keys(copy).sort(),[...locales].sort());for(const l of locales){assert.ok(isLocale(l));assert.deepEqual(Object.keys(copy[l]).sort(),Object.keys(copy.en).sort());for(const v of Object.values(copy[l]))assert.ok(v.trim().length)}assert.equal(isLocale('invalid'),false)})
test('registry promises only actually implemented pairing',()=>{assert.deepEqual(Object.keys(materialRegistry),['paper-studio']);assert.deepEqual(Object.keys(themeRegistry),['ai-robots'])})

test("optional effects are separate and use safe fallback",()=>{assert.deepEqual(Object.keys(effectRegistry),["none","fire","rain","particles","sakura"]);assert.equal(validateEffect("sakura"),"sakura");assert.equal(validateEffect("constructor"),"none");assert.equal(validateEffect(undefined),"none")})

// A mobile card still displays the complete QR bitmap, including the 4-module quiet zone.
test('default QR remains decodable at small mobile and desktop display sizes',async()=>{
 const url=qrDestination({},context)!; const source=pngjs.PNG.sync.read(await QRCode.toBuffer(url,{width:208,margin:4,errorCorrectionLevel:'M'}));
 for(const size of [60,70,148]){
  const area=new Uint8ClampedArray(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const idx=(Math.floor((y+.5)*source.height/size)*source.width+Math.floor((x+.5)*source.width/size))*4;area.set(source.data.subarray(idx,idx+4),(y*size+x)*4)}
  assert.equal(jsQR(area,size,size)?.data,url,`QR at ${size}px`);
 }
})
