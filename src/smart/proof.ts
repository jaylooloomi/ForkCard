import type {Profile} from '../config'
import {cardFor} from '../assets/loader'
import {withEdits} from '../card-edits'
import {loadWritingFonts,prepareCardFonts} from '../card-fonts'
import {cardQrTarget} from '../export-route'
import {captureArt,compose} from '../download'
import {sampleFields} from './examples'
import {designEdits,type LocalCard} from './local-card'
import {matchLink,presentation,type MatchSpec} from './route'
import {roomLight} from '../site/world'
import {labels} from './labels'

type Design=NonNullable<ReturnType<typeof presentation>>

// Public, stateless image export. Never use the download studio's saved edits.
async function draw(profile:Profile,design:Design,href:string,local?:LocalCard){
 const {look,locale,draft}=design
 const base=await cardFor(profile,look.selection.theme)
 const card=withEdits(base,designEdits(base,look.selection.theme,locale,draft,null,local))
 const [art]=await Promise.all([
  captureArt(look,()=>{}),loadWritingFonts().then(()=>prepareCardFonts(card,locale))
 ])
 const qr=cardQrTarget(href,look.selection,card,locale,look.finish,look.strength)
 const [front,back]=(['front','back'] as const).map((side,i)=>{
  const canvas=compose(side,art.sources[i],art.palette,card,locale,look.finish,qr)
  canvas.dataset.face=side
  return canvas
 })
 return {front,back,fallback:art.fallback,sampleFields:sampleFields(base,card,locale)}
}

export async function renderProof(profile:Profile,spec:MatchSpec,local?:LocalCard){
 const review=matchLink(location.href,spec),live=review.replace('#match?','#live?')
 const design=presentation(new URL(live).hash)
 if(!design)throw Error('Use one look and a language')
 const {front,back,fallback,sampleFields}=await draw(profile,design,live,local)
 return {front:front.toDataURL(),back:back.toDataURL(),fallback,live,review,sampleFields,needsName:sampleFields.includes('name')}
}

export async function mountProof(host:HTMLElement,profile:Profile,design:Design){
 const text=labels(design.locale)
 document.documentElement.lang=design.locale
 for(const [name,color] of Object.entries(roomLight(design.look.selection.theme)))document.documentElement.style.setProperty('--'+name,color)
 host.className='agent-proof'
 host.textContent=text.wait
 const {front,back,fallback,sampleFields}=await draw(profile,design,location.href)
 const link=document.createElement('a')
 link.href=location.href.replace('#proof?','#live?')
 link.textContent=text.live+' ↗'
 host.replaceChildren(front,back,link)
 if(sampleFields.length)host.prepend(text.notice)
 if(fallback)host.prepend(text.approx)
 host.dataset.proof=fallback?'fallback':'ready'
}
