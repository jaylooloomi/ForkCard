import type { Locale } from './config.ts'
export type PreviewPhase='loading'|'three'|'fallback'|'failed'
type Messages=readonly [string,string,string,string]
const messages:Record<Locale,Messages>={
 'zh-TW':['正在載入外觀…','新外觀載入中，名片先維持原樣。','這台裝置無法顯示 3D，改以平面版本呈現。','新外觀沒有載入成功，名片維持原樣。再點一次即可重試。'],
 en:['Loading the look…','The new look is loading. Until then your card stays as it is.','This device cannot show 3D, so here is the flat version.','The new look could not be loaded. Your card stays as it was. Choose the look again to retry.'],
 ja:['外観を読み込み中…','新しい外観を読み込んでいます。それまで名刺は今のままです。','この端末では3Dを表示できないため、平面版をお見せしています。','新しい外観を読み込めませんでした。名刺は元のままです。もう一度選ぶと、やり直せます。'],
 ko:['외관을 불러오는 중…','새 외관을 불러오는 중입니다. 그동안 명함은 그대로입니다.','이 기기에서는 3D를 표시할 수 없어 평면 버전으로 보여 드립니다.','새 외관을 불러오지 못했습니다. 명함은 그대로입니다. 다시 선택하면 한 번 더 시도합니다.'],
 de:['Design wird geladen…','Das neue Design wird geladen. Bis dahin bleibt die Karte, wie sie ist.','Dieses Gerät kann kein 3D anzeigen. Hier ist die flache Fassung.','Das neue Design konnte nicht geladen werden. Die Karte bleibt, wie sie war. Zum Wiederholen das Design noch einmal wählen.'],
 fr:['Chargement de l’apparence…','La nouvelle apparence se charge. En attendant, la carte reste telle quelle.','Cet appareil ne peut pas afficher la 3D. Voici la version à plat.','La nouvelle apparence n’a pas pu être chargée. La carte reste telle quelle. Choisissez de nouveau l’apparence pour réessayer.'],
 es:['Cargando la apariencia…','La nueva apariencia se está cargando. Mientras tanto, la tarjeta sigue igual.','Este dispositivo no puede mostrar 3D. Esta es la versión plana.','No se pudo cargar la nueva apariencia. La tarjeta sigue igual. Vuelve a elegir la apariencia para reintentarlo.'],
 pt:['A carregar a aparência…','A nova aparência está a carregar. Até lá, o cartão fica como está.','Este dispositivo não consegue mostrar 3D. Esta é a versão plana.','Não foi possível carregar a nova aparência. O cartão fica como estava. Escolha de novo a aparência para repetir.']
}
export function previewMessage(locale:Locale,phase:PreviewPhase,hasPrevious=false){
 const t=messages[locale]
 return phase==='loading'?t[hasPrevious?1:0]:phase==='fallback'?t[2]:phase==='failed'?(hasPrevious?t[3]:bootFailureMessage(locale)):''
}
const bootErrors:Record<Locale,readonly [string,string]>={
 'zh-TW':['無法載入所選名片，請重試。','重新載入'],
 en:['Could not load your selected card. Please try again.','Try again'],
 ja:['選択した名刺を読み込めませんでした。再試行してください。','再試行'],
 ko:['선택한 명함을 불러올 수 없습니다. 다시 시도해 주세요.','다시 시도'],
 de:['Die ausgewählte Karte konnte nicht geladen werden. Bitte erneut versuchen.','Erneut versuchen'],
 fr:['Impossible de charger la carte sélectionnée. Réessayez.','Réessayer'],
 es:['No se pudo cargar la tarjeta seleccionada. Inténtalo de nuevo.','Reintentar'],
 pt:['Não foi possível carregar o cartão selecionado. Tente novamente.','Tentar novamente']
}
export const bootFailureMessage=(locale:Locale)=>bootErrors[locale][0]
export const bootRetryLabel=(locale:Locale)=>bootErrors[locale][1]
