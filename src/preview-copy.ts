import type { Locale } from './config.ts'
export type PreviewPhase='loading'|'three'|'fallback'|'failed'
type Messages=readonly [string,string,string,string]
const messages:Record<Locale,Messages>={
 'zh-TW':['正在載入外觀…','正在載入新外觀，暫時顯示原本名片。','此裝置無法呈現選取的 3D 外觀，目前為紙雕備援預覽。','新外觀載入失敗，保留上一個成功預覽與 QR；新選擇尚未套用或儲存。'],
 en:['Loading appearance…','Loading new appearance; keeping the previous preview.','Selected 3D appearance unavailable; showing the paper fallback.','Could not load the selected appearance; the previous preview remains. Your new selection has not been applied or saved.'],
 ja:['外観を読み込み中…','新しい外観を読み込み中（現在のプレビューを表示）。','選択した3D外観は表示できないため、紙のプレビューを表示します。','新しい外観の読み込みに失敗しました。前のプレビューを保持します。新しい選択は未適用・未保存です。'],
 ko:['외관 불러오는 중…','새 외관을 불러오는 동안 이전 미리보기를 유지합니다.','선택한 3D 외관을 표시할 수 없어 종이 미리보기를 표시합니다.','선택한 외관을 불러오지 못해 이전 미리보기를 유지합니다. 새 선택 사항은 아직 적용 또는 저장되지 않았습니다.'],
 de:['Design wird geladen…','Neues Design lädt; die vorige Vorschau bleibt sichtbar.','Gewähltes 3D-Design nicht verfügbar; Papiervorschau wird angezeigt.','Design konnte nicht geladen werden; vorige Vorschau bleibt sichtbar. Neue Auswahl noch nicht angewendet oder gespeichert.'],
 fr:['Chargement de l’apparence…','Nouvelle apparence en cours de chargement ; aperçu précédent conservé.','Apparence 3D indisponible ; aperçu papier affiché.','Échec du chargement ; aperçu précédent conservé. Nouvelle sélection non appliquée ni enregistrée.'],
 es:['Cargando apariencia…','Cargando nueva apariencia; se conserva la vista anterior.','Apariencia 3D no disponible; se muestra la vista de papel.','No se pudo cargar la apariencia; se conserva la vista anterior. La nueva selección aún no se ha aplicado ni guardado.'],
 pt:['A carregar aparência…','A carregar nova aparência; a prévia anterior é mantida.','Aparência 3D indisponível; é apresentada a prévia em papel.','Não foi possível carregar a aparência; a prévia anterior mantém-se. A nova seleção ainda não foi aplicada nem guardada.']
}
export function previewMessage(locale:Locale,phase:PreviewPhase,hasPrevious=false){
 const t=messages[locale]
 return phase==='loading'?t[hasPrevious?1:0]:phase==='fallback'?t[2]:phase==='failed'?t[3]:''
}
