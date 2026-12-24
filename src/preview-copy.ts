import type { Locale } from './config.ts'
export type PreviewPhase='loading'|'three'|'fallback'|'failed'
type Messages=readonly [string,string,string,string]
const messages:Record<Locale,Messages>={
 'zh-TW':['正在載入外觀…','新外觀載入中，名片先維持原樣。','這台裝置無法顯示 3D，改用平面版本。','外觀沒有載入成功，再點一次即可重試。'],
 en:['Loading the look…','The new look is loading. Until then your card stays as it is.','No 3D on this device: this is a flat view.','The look did not load. Choose it again.'],
 ja:['外観を読み込み中…','新しい外観を読み込んでいます。それまで名刺は今のままです。','3D非対応の端末のため平面版を表示。','外観を読み込めません。もう一度どうぞ。'],
 ko:['외관을 불러오는 중…','새 외관을 불러오는 중입니다. 그동안 명함은 그대로입니다.','3D 미지원 기기라 평면으로 보여 줍니다.','외관을 불러오지 못했습니다. 다시 고르세요.'],
 de:['Design wird geladen…','Das neue Design wird geladen. Bis dahin bleibt die Karte, wie sie ist.','Kein 3D auf diesem Gerät: flache Karte.','Design nicht geladen. Bitte neu wählen.'],
 fr:['Chargement de l’apparence…','La nouvelle apparence se charge. En attendant, la carte reste telle quelle.','Pas de 3D sur cet appareil\u00a0: vue à plat.','Échec du chargement. Refaites votre choix.'],
 es:['Cargando la apariencia…','La nueva apariencia se está cargando. Mientras tanto, la tarjeta sigue igual.','Sin 3D en este dispositivo: vista plana.','La apariencia no se cargó. Vuelve a elegirla.'],
 pt:['A carregar a aparência…','A nova aparência está a carregar. Até lá, o cartão fica como está.','Sem 3D neste dispositivo: vista plana.','A aparência não abriu. Escolha-a de novo.']
}
export function previewMessage(locale:Locale,phase:PreviewPhase,hasPrevious=false){
 const t=messages[locale]
 return phase==='loading'?t[hasPrevious?1:0]:phase==='fallback'?t[2]:phase==='failed'?(hasPrevious?t[3]:bootFailureMessage(locale)):''
}
const bootErrors:Record<Locale,readonly [string,string]>={
 'zh-TW':['名片載入失敗。','重新載入'],
 en:['The card could not be loaded.','Try again'],
 ja:['名刺を開けませんでした。','再試行'],
 ko:['명함을 불러오지 못했습니다.','다시 시도'],
 de:['Die Karte wurde nicht geladen.','Neu laden'],
 fr:['La carte n’a pas pu être chargée.','Réessayer'],
 es:['No se pudo cargar la tarjeta.','Reintentar'],
 pt:['O cartão não foi carregado.','Recarregar']
}
export const bootFailureMessage=(locale:Locale)=>bootErrors[locale][0]
export const bootRetryLabel=(locale:Locale)=>bootErrors[locale][1]
