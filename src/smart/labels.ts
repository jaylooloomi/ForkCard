import {locales,type Locale} from '../config.ts'

export const names:Record<Locale,string>={'zh-TW':'智能搭配',en:'Smart match',ja:'スマート提案',ko:'맞춤 추천',de:'Stilberatung',fr:'Suggestions',es:'Sugerencias',pt:'Sugestões'}
const lines={
 fullLink:'持有連結的人可查看完整名片與聯絡資料。|Anyone with this link can read all card and contact details.|リンクを知る人は名刺の連絡先も閲覧できます。|링크를 가진 누구나 연락처를 볼 수 있습니다.|Alle mit dem Link sehen auch die Kontaktdaten.|Ce lien donne accès aux coordonnées de la carte.|El enlace incluye los datos de contacto.|A ligação inclui os dados de contacto.',
 exampleName:'您的姓名|Your name|お名前|이름|Ihr Name|Votre nom|Tu nombre|O seu nome',
 example:'示例資料|Sample data|記入例|예시 정보|Beispieldaten|Exemple|Ejemplo|Exemplo',
 heading:'讓 AI 為你設計名片|Let AI design your card|AI とつくる名刺|AI와 함께 만드는 명함|Deine Karte mit KI|Votre carte avec l’IA|Tu tarjeta con IA|O teu cartão com IA',
 hint:'貼給能上網的 AI 助手，先填需求表，再看名片。|Paste into a web-enabled assistant. Fill in the brief before it designs your card.|ウェブ対応の AI に貼り付け、まず希望を表に記入します。|웹 지원 AI에 붙여넣고 먼저 요청 표를 작성하세요.|In einen KI-Chat mit Webzugriff einfügen und zuerst die Tabelle ausfüllen.|Collez dans une IA avec accès au Web, puis complétez le tableau.|Pega en una IA con acceso web y completa la tabla.|Cola num assistente com acesso à web e preenche a tabela.',
 manual:'提示詞已選取，請手動複製。|Prompt selected. Copy it manually.|指示を選択しました。手動でコピーしてください。|선택한 내용을 직접 복사해 주세요.|Text markiert. Bitte manuell kopieren.|Texte sélectionné. Copiez-le manuellement.|Texto seleccionado. Cópialo manualmente.|Texto selecionado. Copia-o manualmente.',
 replace:'套用會取代本機名片，未提供的欄位將留白。|Applying replaces this local card. Omitted fields will be blank.|適用すると端末の名刺を置き換え、未指定の欄は空白になります。|적용하면 기기의 명함이 교체되고 누락된 항목은 비워집니다.|Ersetzt die lokale Karte. Fehlende Felder bleiben leer.|Remplace la carte locale. Les champs omis resteront vides.|Sustituye la tarjeta local. Los campos omitidos quedarán vacíos.|Substitui o cartão local. Os campos omitidos ficam em branco.',
 live:'查看動態名片|View live card|動く名刺を見る|움직이는 명함 보기|Live-Ansicht|Voir la carte animée|Ver tarjeta animada|Ver cartão animado',
 privateName:'僅存於本機，不加入連結|Local only, excluded from links|この端末のみ・リンクには含まれません|이 기기에만 저장, 링크에서 제외|Nur lokal, nicht im Link|Sur cet appareil uniquement|Solo en este dispositivo|Apenas neste dispositivo',
 preview:'名片預覽|Card preview|名刺のプレビュー|명함 미리보기|Kartenvorschau|Aperçu de la carte|Vista previa|Pré-visualização',
 approve:'分享連結會公開外觀與勾選的文案。|Links include the design and checked text.|デザインと選択した文章が共有されます。|디자인과 선택한 문구가 공유됩니다.|Der Link enthält Design und markierte Texte.|Le lien inclut le design et les textes cochés.|Se comparte el diseño y el texto marcado.|Partilha o design e o texto selecionado.',
 share:'分享預覽|Share preview|プレビューを共有|미리보기 공유|Vorschau teilen|Partager|Compartir|Partilhar',
 shareStyle:'分享外觀|Share design|デザインを共有|디자인 공유|Design teilen|Partager le style|Compartir estilo|Partilhar estilo',
 prompt:'複製提示詞|Copy prompt|指示をコピー|프롬프트 복사|Anweisung kopieren|Copier la consigne|Copiar instrucciones|Copiar instruções',
 bad:'無法讀取這組搭配，請檢查預覽連結與欄位。|Check the preview link and fields.|リンクと項目を確認してください。|링크와 항목을 확인하세요.|Link und Felder prüfen.|Vérifiez le lien et les champs.|Verifica el enlace y los campos.|Confira o link e os campos.',
 failed:'暫時無法完成，請再試一次。|Could not finish. Please retry.|もう一度お試しください。|다시 시도하세요.|Bitte erneut versuchen.|Veuillez réessayer.|Vuelve a intentarlo.|Tente novamente.',
 cancel:'取消|Cancel|キャンセル|취소|Abbrechen|Annuler|Cancelar|Cancelar',
 apply:'採用此版|Use this design|適用|적용|Übernehmen|Appliquer|Aplicar|Aplicar',
 undo:'復原上次套用|Undo last match|前の状態に戻す|적용 취소|Letzte Auswahl zurücknehmen|Annuler le dernier choix|Deshacer selección|Desfazer seleção',
 privacy:'外觀連結不含個人資料。文字只存於這個瀏覽器。|Links share only the design. Text stays in this browser.|共有はデザインのみ。文章はこのブラウザに保存されます。|디자인만 공유하며 글은 이 브라우저에 저장됩니다.|Der Link teilt nur den Stil. Text bleibt im Browser.|Seul le style est partagé. Le texte reste dans ce navigateur.|El enlace solo comparte el estilo. El texto queda en este navegador.|O link compartilha só o estilo. O texto fica neste navegador.',
 review:'編輯名片文案|Edit card text|変更する項目を選ぶ|수정할 항목 선택|Änderungen wählen|Choisir les modifications|Elegir cambios|Escolher alterações',
 notice:'送出前請核對範例資料。|Check sample details before sharing.|共有前にサンプル情報をご確認ください。|공유 전 예시 정보를 확인하세요.|Vor dem Teilen Beispieldaten prüfen.|Vérifiez les exemples avant le partage.|Revisa los datos de ejemplo antes de compartir.|Confira os dados de exemplo antes de compartilhar.',
 wait:'準備中…|Preparing…|準備中…|준비 중…|Wird vorbereitet…|Préparation…|Preparando…|Preparando…',
 approx:'靜態示意|Illustration|参考イメージ|예시 이미지|Stilbeispiel|Aperçu indicatif|Vista ilustrativa|Prévia ilustrativa'
}
export function labels(locale:Locale){
 return Object.fromEntries(Object.entries(lines).map(([k,line])=>[k,line.split('|')[locales.indexOf(locale)]])) as Record<keyof typeof lines,string>
}
