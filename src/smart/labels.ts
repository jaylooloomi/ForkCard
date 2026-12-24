import {locales,type Locale} from '../config.ts'

export const names:Record<Locale,string>={'zh-TW':'智能搭配',en:'Smart match',ja:'スマート提案',ko:'맞춤 추천',de:'Stilberatung',fr:'Suggestions',es:'Sugerencias',pt:'Sugestões'}
const lines={
 connect:'連接本機 Ollama|Connect local Ollama|ローカル Ollama に接続|로컬 Ollama 연결|Lokales Ollama verbinden|Connecter Ollama en local|Conectar Ollama local|Conectar Ollama local',
 offline:'無法連接本機文字模型。也可以複製提示詞。|No local text model found. You can copy the prompt instead.|端末のモデルを利用できません。指示をコピーできます。|로컬 모델을 찾지 못했습니다. 프롬프트를 복사할 수 있습니다.|Kein lokales Modell gefunden. Kopiere die Anweisung.|Modèle local indisponible. Copiez la consigne.|Modelo local no disponible. Copia las instrucciones.|Modelo local indisponível. Copie as instruções.',
 ask:'產生建議|Generate|提案を生成|추천 생성|Vorschläge erstellen|Générer|Generar|Gerar',
 edit:'調整需求|Edit brief|希望を編集|요청 수정|Vorgaben|Modifier|Editar|Editar',
 other:'使用其他 AI 助手|Use another assistant|別の AI を使う|다른 AI 사용|Andere KI nutzen|Autre assistant IA|Usar otro asistente|Usar outro assistente',
 approve:'預覽中，請勾選要保留的文案。|Preview only. Tick the edits to keep.|保存する文章を選んでください。|저장할 문구를 선택하세요.|Gewünschte Änderungen auswählen.|Cochez les modifications à garder.|Selecciona los cambios a guardar.|Selecione as alterações desejadas.',
 both:'外觀與文案|Design & text|デザインと文章|디자인과 문구|Stil & Text|Style et texte|Estilo y texto|Estilo e texto',
 style:'只配外觀|Design only|デザインのみ|디자인만|Nur Stil|Style seul|Solo estilo|Só estilo',
 copy:'只改文案|Text only|文章のみ|문구만|Nur Text|Texte seul|Solo texto|Só texto',
 brief:'告訴我你的工作與風格|Your work and style|お仕事とご希望の雰囲気|직업과 원하는 분위기|Beruf und Wunschstil|Métier et style souhaité|Profesión y estilo|Profissão e estilo',
 hint:'例如：半導體產品經理，常拜訪客戶，希望沉穩、低調。|Try “Product manager in semiconductors. Quiet, minimal design.”|半導体の製品担当。落ち着いた印象に。|반도체 제품 관리자, 차분하고 간결하게|Produktleitung für Halbleiter, dezent und klar|Chef de produit en microélectronique, style sobre|Gerente de semiconductores, estilo sobrio|Gestor de semicondutores, estilo discreto',
 source:'帶入職稱、標題、簡介與專長|Use my role, headline, bio and skills|役職・見出し・紹介・専門を使う|직함, 제목, 소개, 전문 분야 사용|Beruf, Titel, Profil und Fachgebiete nutzen|Utiliser poste, titre, résumé et spécialités|Usar cargo, titular, presentación y especialidades|Usar cargo, título, resumo e especialidades',
 max:'特效上限|Effect limit|効果の上限|효과 한도|Effektstärke bis|Intensité max.|Efecto máximo|Efeito máximo',
 local:'本機推薦|Local match|端末で提案|기기 내 추천|Lokal auswählen|Sélection locale|Selección local|Seleção local',
 ai:'AI 助手|AI assistant|AI アシスタント|AI 도우미|KI-Assistent|Assistant IA|Asistente IA|Assistente de IA',
 run:'使用裝置上的 AI|Run on-device AI|端末の AI を使う|기기 AI 사용|Geräte-KI nutzen|Utiliser l’IA locale|Usar IA del dispositivo|Usar IA do dispositivo',
 prompt:'複製提示詞|Copy prompt|指示をコピー|프롬프트 복사|Anweisung kopieren|Copier la consigne|Copiar instrucciones|Copiar instruções',
 help:'將提示詞交給常用的 AI 助手，再貼回完整回覆。只分享你願意提供的內容。|Send the prompt to your AI assistant and paste its entire reply. Share only what you intend to.|指示を AI に渡し、回答を貼り付けます。共有内容をご確認ください。|공유할 내용을 확인하고 AI에 전달한 후 답변을 붙여 넣으세요.|Prüfe die Daten, sende die Anweisung an deine KI und füge die Antwort ein.|Vérifiez les données, envoyez la consigne à votre IA puis collez sa réponse.|Verifica los datos, envía el texto a tu IA y pega la respuesta.|Confira os dados, envie as instruções à IA e cole a resposta.',
 paste:'貼上 AI 回覆|Paste AI reply|AI の回答を貼り付け|AI 답변 붙여넣기|KI-Antwort einfügen|Coller la réponse IA|Pegar respuesta de IA|Colar resposta da IA',
 read:'預覽建議|Preview suggestions|提案を見る|제안 미리보기|Vorschau anzeigen|Voir les suggestions|Ver sugerencias|Ver sugestões',
 bad:'無法讀取建議，請按提示詞的格式重試。|Check the reply format and try again.|回答形式を確認してください。|답변 형식을 확인하세요.|Prüfe das Antwortformat.|Vérifiez le format de réponse.|Revisa el formato de la respuesta.|Confira o formato da resposta.',
 failed:'暫時無法完成，請再試一次。|Could not finish. Please retry.|もう一度お試しください。|다시 시도하세요.|Bitte erneut versuchen.|Veuillez réessayer.|Vuelve a intentarlo.|Tente novamente.',
 cancel:'取消|Cancel|キャンセル|취소|Abbrechen|Annuler|Cancelar|Cancelar',
 apply:'套用搭配|Apply|適用|적용|Übernehmen|Appliquer|Aplicar|Aplicar',
 undo:'復原上次套用|Undo last match|前の状態に戻す|적용 취소|Letzte Auswahl zurücknehmen|Annuler le dernier choix|Deshacer selección|Desfazer seleção',
 link:'複製外觀連結|Copy design link|デザインのリンクをコピー|디자인 링크 복사|Stillink kopieren|Copier le lien du style|Copiar enlace de estilo|Copiar link do estilo',
 privacy:'外觀連結不含個人資料。文字只存於這個瀏覽器。|Links share only the design. Text stays in this browser.|共有はデザインのみ。文章はこのブラウザに保存されます。|디자인만 공유하며 글은 이 브라우저에 저장됩니다.|Der Link teilt nur den Stil. Text bleibt im Browser.|Seul le style est partagé. Le texte reste dans ce navigateur.|El enlace solo comparte el estilo. El texto queda en este navegador.|O link compartilha só o estilo. O texto fica neste navegador.',
 review:'勾選要修改的欄位|Choose edits to keep|変更する項目を選ぶ|수정할 항목 선택|Änderungen wählen|Choisir les modifications|Elegir cambios|Escolher alterações',
 reason1:'呼應工作領域，讓人一眼認出專業。|A clear signal of your field.|仕事が伝わるモチーフ。|전문 분야가 드러나는 디자인.|Betont dein Fachgebiet.|Évoque votre domaine.|Destaca tu especialidad.|Destaca sua área.',
 reason2:'換一種材質，讓第一印象有所不同。|A different surface for a fresh first impression.|質感を変えて新しい印象に。|다른 소재로 새로운 첫인상을 줍니다.|Ein anderer Werkstoff für einen neuen Eindruck.|Une autre matière pour changer le ton.|Otro material para renovar la primera impresión.|Outro material para mudar a primeira impressão.',
 reason3:'用不同的場景延伸個人風格。|A new setting for a more personal touch.|別の情景で個性を添えます。|다른 장면으로 개성을 살립니다.|Ein neues Motiv für mehr Persönlichkeit.|Un autre univers plus personnel.|Otra escena para dar un toque personal.|Outro cenário para um toque pessoal.',
 notice:'送出前請核對範例資料。|Check sample details before sharing.|共有前にサンプル情報をご確認ください。|공유 전 예시 정보를 확인하세요.|Vor dem Teilen Beispieldaten prüfen.|Vérifiez les exemples avant le partage.|Revisa los datos de ejemplo antes de compartir.|Confira os dados de exemplo antes de compartilhar.',
 wait:'準備中…|Preparing…|準備中…|준비 중…|Wird vorbereitet…|Préparation…|Preparando…|Preparando…',
 target:'文案語言|Text language|文章の言語|문구 언어|Textsprache|Langue du texte|Idioma del texto|Idioma do texto',
 approx:'靜態示意|Illustration|参考イメージ|예시 이미지|Stilbeispiel|Aperçu indicatif|Vista ilustrativa|Prévia ilustrativa'
}
export function labels(locale:Locale){
 return Object.fromEntries(Object.entries(lines).map(([k,line])=>[k,line.split('|')[locales.indexOf(locale)]])) as Record<keyof typeof lines,string>
}
