import type { Locale } from '../config'
/** Waiting is announced by the status line on the page; that it is over can be seen. This is for whoever cannot see it. */
const lines:Record<Locale,{shows:string;ready:string}>={
 'zh-TW':{shows:'名片現在的外觀',ready:'圖片已完成，可以下載。'},
 en:{shows:'The card now shows',ready:'The image is ready to download.'},
 ja:{shows:'名刺の現在の外観',ready:'画像ができました。保存できます。'},
 ko:{shows:'지금 명함의 모습',ready:'이미지가 준비되었습니다. 저장할 수 있습니다.'},
 de:{shows:'Die Karte zeigt jetzt',ready:'Das Bild ist fertig und kann geladen werden.'},
 fr:{shows:'La carte montre maintenant',ready:'L’image est prête à être téléchargée.'},
 es:{shows:'La tarjeta muestra ahora',ready:'La imagen está lista para descargar.'},
 pt:{shows:'O cartão mostra agora',ready:'A imagem está pronta para descarregar.'}
}
let region:HTMLElement|undefined,waiting=0
export function announce(locale:Locale,what:keyof typeof lines.en,names:string[]=[]){
 if(!region){region=document.createElement('p');region.className='sr-only';region.setAttribute('role','status');document.body.append(region)}
 const text=lines[locale][what]+(names.length?': '+names.join(', '):''),at=region
 // A region has to stand on the page before its words change, or nothing is read out.
 window.clearTimeout(waiting);waiting=window.setTimeout(()=>{at.textContent=text},80)
}
/** A sentence in the former language does not stay behind. */
export function hush(){window.clearTimeout(waiting);if(region)region.textContent=''}
