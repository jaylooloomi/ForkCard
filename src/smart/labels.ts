import {locales,type Locale} from '../config.ts'

export const names:Record<Locale,string>={'zh-TW':'智能搭配',en:'Smart match',ja:'スマート提案',ko:'맞춤 추천',de:'Stilberatung',fr:'Suggestions',es:'Sugerencias',pt:'Sugestões'}
const lines={
 inspect:'查看提示詞|View prompt|指示を確認|프롬프트 보기|Anweisung ansehen|Voir la consigne|Ver instrucciones|Ver instruções',
 edit:'調整需求|Edit brief|希望を編集|요청 수정|Vorgaben|Modifier|Editar|Editar',
 approve:'預覽中，請勾選要保留的文案。|Preview only. Tick the edits to keep.|保存する文章を選んでください。|저장할 문구를 선택하세요.|Gewünschte Änderungen auswählen.|Cochez les modifications à garder.|Selecciona los cambios a guardar.|Selecione as alterações desejadas.',
 both:'外觀與文案|Design & text|デザインと文章|디자인과 문구|Stil & Text|Style et texte|Estilo y texto|Estilo e texto',
 style:'只配外觀|Design only|デザインのみ|디자인만|Nur Stil|Style seul|Solo estilo|Só estilo',
 copy:'只改文案|Text only|文章のみ|문구만|Nur Text|Texte seul|Solo texto|Só texto',
 brief:'告訴我你的工作與風格|Your work and style|お仕事とご希望の雰囲気|직업과 원하는 분위기|Beruf und Wunschstil|Métier et style souhaité|Profesión y estilo|Profissão e estilo',
 hint:'例如：半導體產品經理，常拜訪客戶，希望沉穩、低調。|Try “Product manager in semiconductors. Quiet, minimal design.”|半導体の製品担当。落ち着いた印象に。|반도체 제품 관리자, 차분하고 간결하게|Produktleitung für Halbleiter, dezent und klar|Chef de produit en microélectronique, style sobre|Gerente de semiconductores, estilo sobrio|Gestor de semicondutores, estilo discreto',
 source:'帶入職稱、標題、簡介與專長|Use my role, headline, bio and skills|役職・見出し・紹介・専門を使う|직함, 제목, 소개, 전문 분야 사용|Beruf, Titel, Profil und Fachgebiete nutzen|Utiliser poste, titre, résumé et spécialités|Usar cargo, titular, presentación y especialidades|Usar cargo, título, resumo e especialidades',
 max:'特效上限|Effect limit|効果の上限|효과 한도|Effektstärke bis|Intensité max.|Efecto máximo|Efeito máximo',
 local:'本機推薦|Local match|端末で提案|기기 내 추천|Lokal auswählen|Sélection locale|Selección local|Seleção local',
 prompt:'複製提示詞|Copy prompt|指示をコピー|프롬프트 복사|Anweisung kopieren|Copier la consigne|Copiar instrucciones|Copiar instruções',
 help:'複製提示詞交給 Claude，點它回傳的連結即可預覽。連結內的文字可被持有者讀取，請勿填入個資。|Give Claude the prompt and open its preview link. Anyone with the link can read its text. Omit personal details.|指示を Claude に渡してリンクを開きます。リンクに個人情報を入れないでください。|Claude에 요청을 전달하고 미리보기 링크를 여세요. 링크에 개인 정보를 넣지 마세요.|Gib Claude die Anweisung und öffne den Vorschaulink. Keine persönlichen Daten im Link teilen.|Transmettez la consigne à Claude et ouvrez le lien reçu. Évitez les données personnelles dans le lien.|Envía el texto a Claude y abre su enlace. Evita datos personales en el enlace.|Envie o pedido ao Claude e abra o link. Não inclua dados pessoais no link.',
 paste:'貼上 Claude 回傳的預覽連結|Paste the preview link from Claude|Claude のリンクを貼り付け|Claude 링크 붙여넣기|Link von Claude einfügen|Coller le lien de Claude|Pegar enlace de Claude|Colar link do Claude',
 read:'預覽建議|Preview suggestions|提案を見る|제안 미리보기|Vorschau anzeigen|Voir les suggestions|Ver sugerencias|Ver sugestões',
 bad:'無法讀取這組搭配，請檢查預覽連結與欄位。|Check the preview link and fields.|リンクと項目を確認してください。|링크와 항목을 확인하세요.|Link und Felder prüfen.|Vérifiez le lien et les champs.|Verifica el enlace y los campos.|Confira o link e os campos.',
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
