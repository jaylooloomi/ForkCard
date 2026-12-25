import type {Locale} from '../config.ts'

const context:Record<Locale,string>={
 'zh-TW':'先用我在本次對話指定的資料，再查你有權使用的既有記憶或本工作區的 MEMORY.md（memory.md），只補入可確認、允許用於名片的姓名、公司與專業資訊。勿猜測、上傳記憶或擅用私人聯絡資料。呼叫 render 時第二個參數只傳已知欄位。未知的 company、telephone、email、address 必須省略鍵，讓示例補滿版面，逐項標明 sampleFields。只有我指定留白才傳空字串。出圖後只集中問一次其餘選填欄位，已知的不用重問。例如「電話、信箱、地址目前是示例，想改成哪些公開資料，或保留空白？」',
 en:'Use my current instructions first, then authorized memory or this workspace’s MEMORY.md (memory.md) for confirmed card details. Never upload memory or assume permission for private contacts. Omit unknown keys in render, using empty strings only when I explicitly request a blank. Label example fields and ask once after the images only about missing, stale or conflicting details.',
 ja:'今回の指定を優先し、許可された記憶や作業場所の MEMORY.md（memory.md）から名刺に使える確かな情報だけを補ってください。記憶の送信や私的な連絡先の無断使用は禁止です。render の不明な項目は空文字を入れずキーを省略し、例示項目を明記し、画像の後に不足・古い情報・矛盾だけを一度に確認してください。',
 ko:'이번 대화를 우선하고 허용된 기억이나 작업 폴더의 MEMORY.md(memory.md)에서 확인된 명함 정보만 보충하세요. 기억을 전송하거나 개인 연락처를 무단 사용하지 마세요. render에서 모르는 항목은 빈 문자열 대신 키를 생략하세요. 예시 항목을 표시하고 이미지 뒤에 누락되거나 오래되거나 상충하는 내용만 한 번에 물어보세요.',
 de:'Nutze zuerst meine aktuellen Angaben, dann erlaubte Erinnerungen oder die MEMORY.md (memory.md) im Projekt für bestätigte Kartendaten. Übertrage keine Erinnerungen und verwende private Kontakte nur mit Erlaubnis. Lass unbekannte Schlüssel in render weg. Kennzeichne Beispiele und frage nach den Bildern einmal nach fehlenden, veralteten oder widersprüchlichen Angaben.',
 fr:'Privilégie mes instructions actuelles, puis les informations confirmées et autorisées de ta mémoire ou du fichier MEMORY.md (memory.md) du projet. Ne transmets pas la mémoire et ne reprends aucune coordonnée privée sans accord. Omets les clés inconnues dans render. Signale les exemples et demande en une fois après les images les seuls éléments manquants, anciens ou contradictoires.',
 es:'Prioriza esta conversación y completa datos confirmados y autorizados con tu memoria o el archivo MEMORY.md (memory.md) del proyecto. No envíes la memoria ni uses contactos privados sin permiso. Omite las claves desconocidas en render. Marca los ejemplos y pregunta una sola vez tras las imágenes solo por datos ausentes, antiguos o contradictorios.',
 pt:'Dá prioridade a esta conversa e completa dados confirmados e autorizados com a memória ou o ficheiro MEMORY.md (memory.md) do projeto. Não envies a memória nem uses contactos privados sem autorização. Omite as chaves desconhecidas em render. Assinala os exemplos e pergunta uma vez após as imagens apenas pelos dados em falta, antigos ou contraditórios.'
}

// The intake comes before every image-first instruction, even on follow-up turns.
const intake:Record<Locale,string>={
 'zh-TW':'出圖前先確認三件事：名片要印的姓名或暱稱、職稱、使用場合。先看本次對話和獲准使用的記憶（含工作區的 MEMORY.md 或 memory.md）。若缺任何一項，第一則回覆只問缺少的項目，停下等我回答。已知職稱與場合但缺名字時，只問「名片上想印什麼姓名或暱稱？」若我只補了部分資料，仍要先問缺少的姓名。只有我明確選擇匿名或看示例才可跳過。不要把「您的姓名」或「待填」當作名字。',
 en:'Before rendering, check this chat and authorized memory for my display name or nickname, role and audience. If any are missing, ask for just those together and wait. Recheck after partial answers. Skip the name only for an explicit anonymous or sample request.',
 ja:'作成前に今回の会話と許可済みの記憶から、印刷する名前かニックネーム、肩書き、渡す相手を確認してください。不足分だけまとめて質問し、回答を待ってください。回答後も名前が不明なら作成前に尋ね、匿名や見本を明示した場合のみ省略してください。',
 ko:'만들기 전에 대화와 허용된 기억에서 인쇄할 이름이나 별명, 직함, 용도를 확인하세요. 부족한 항목만 한 번에 묻고 답을 기다리세요. 일부만 답했다면 이름을 확인한 후 만드세요. 명시적으로 익명이나 예시를 요청한 경우에만 생략하세요.',
 de:'Prüfe zuerst im Gespräch und in erlaubten Erinnerungen Druckname oder Spitzname, Beruf und Anlass. Frage nur nach fehlenden Angaben und warte auf die Antwort. Prüfe nach Teilantworten erneut. Nur bei ausdrücklichem Wunsch nach einem Muster oder Anonymität darf der Name fehlen.',
 fr:'Vérifie dans cet échange et ta mémoire autorisée le nom ou surnom à imprimer, le métier et le public. Demande seulement les éléments manquants ensemble et attends la réponse. Vérifie de nouveau après une réponse partielle. Seule une demande explicite de modèle ou d’anonymat dispense du nom.',
 es:'Antes de generar imágenes, comprueba en el chat y la memoria autorizada el nombre o apodo, cargo y destinatario. Pregunta solo por lo que falte y espera. Vuelve a comprobar tras una respuesta parcial. Omite el nombre solo si pido expresamente anonimato o un ejemplo.',
 pt:'Antes de criar as imagens, verifica na conversa e na memória autorizada o nome ou alcunha, o cargo e o público. Pergunta apenas o que faltar e espera. Confirma novamente após respostas parciais. Omite o nome só se pedir expressamente anonimato ou um exemplo.'
}

const prompts:Record<Locale,string>={
 'zh-TW':`請為我的工作與使用場合設計繁體中文名片。資料足夠時先靜默呼叫工具，出圖前不要輸出文字、計畫或檢查清單。勿虛構經歷或索取私人聯絡方式。

請先讀取 ForkCard 設計指南
{guide}

只選一筆最符合職業的模板。看圖後，除非我指定數量，提供同一主題的三種材質（alternatives）。請用繁中依序回覆。

1. 三項齊全才出圖。用 ForkCard.render(spec, {name}) 將已確認的名字印上正面。核對正面姓名與輸入一致，若 sampleFields 包含 name 或 needsName 為 true，修正後重出圖。#proof? 僅供匿名示意，不可代替具名成品。若工具已附上 front、back 兩個 PNG，直接使用對話附件。出圖回覆直接以這兩行開頭，將括號內換成各自的實際附件路徑，不加前言或程式碼框：
![正面](front)
![背面](back)
若是 Codex，請把兩張 PNG 寫成檔案，再用對話平台的圖片附件功能顯示。無法附圖時，先給可開啟的雙面預覽連結（#proof?），不要只回傳文字。
2. 先列姓名，再列六欄文案（{fields}），表格和圖片的職稱逐字沿用 render 的 title。姓名只用於授權的本機出圖，傳給 ForkCard.render(spec, {name})，已授權的公司等資料一起放在第二個參數，不放網址。讓我直接回覆修改，再重出圖。
3. 用 [首選](網址) 等格式給各款預覽及簡短理由。每個網址＝下方開頭＋同一筆 styles 的其中一組（調低 strength 至指定上限）＋&title=職稱&headline=標題&tagline=介紹&area1=專長一&area2=專長二&area3=專長三。填入實際文字，保留中文。
4. 最後一行用 [查看動態名片](首選完整網址)，只把 #match? 換成 #live?。說明公開連結不帶姓名，使用者可在預覽頁填入姓名並採用。請勿代我儲存。

{prefix}`,
 en:`Design an English business card for my work, audience and style. Never invent credentials or contact information.

Read the ForkCard design guide first
{guide}

Read the catalog and view the images. Keep all three designs specific to my profession. Reuse the same looks ID with three materials and finishes from alternatives. Preserve my job title and write both sides. Give three clickable #match links, favorite first, each with a reason. Check each URL includes the design, strength and public copy ({fields}). Exclude private data. Show links now. Ask before saving.

After intake, use ForkCard.render(spec, {name}) for named cards. Use #proof? for examples only. Start the design response with the two actual PNG attachments. Replace front and back with the tool's attachment paths, one image per line. Only use a labeled sample if rendering fails.
![Front](front)
![Back](back)

List the display name and six fields. Use an approved name only in ForkCard.render(spec, {name}), never in URLs. Invite edits and redraw. End with View live card, changing only #match? to #live? in the favorite.

Start every absolute link with
{prefix}`,
 ja:`私の仕事、渡す相手、好みに合わせて日本語の名刺をデザインしてください。不足する情報は質問し、経歴や連絡先は創作しないでください。

最初に ForkCard のデザインガイドを読んでください。
{guide}

目録と候補画像を確認し、三案とも私の職業が伝わる絵柄にしてください。同じ looks 番号を使い、alternatives から三種類の素材と仕上げを選べます。肩書きを変えずに両面の文章を作り、第一候補から順に各案の #match リンクと理由を示してください。各 URL のデザイン、効果の強さ、公開文（{fields}）を確認し、個人情報は入れず、適用前に私の確認を待ってください。

確認後に ForkCard.render(spec, {name}) で両面を作成し、見本の場合だけ #proof? を使います。デザインの返信を次の2行で始めてください。front と back は実際の添付先に置き換え、生成できない場合のみ見本と明記してください。
![表面](front)
![裏面](back)

氏名と6項目を示してください。許可された氏名は ForkCard.render(spec, {name}) にのみ渡し、URL には含めず、修正後に再描画してください。最後に第一候補の #match? を #live? に変えた動く名刺のリンクを添えてください。

各リンクは次の絶対 URL で始めてください
{prefix}`,
 ko:`직업과 명함을 건넬 상대, 취향에 맞춰 한국어 명함을 디자인해 주세요. 부족한 정보는 질문하고 경력이나 연락처를 지어내지 마세요.

먼저 ForkCard 디자인 가이드를 읽어 주세요.
{guide}

목록과 이미지를 확인하고 세 안 모두 제 직업을 알아볼 수 있게 해 주세요. 같은 looks 번호를 써도 되니 alternatives에서 서로 다른 세 소재와 마감을 고르세요. 직함을 유지하고 양면 문구를 작성해 추천 순으로 각 안의 #match 링크와 이유를 주세요. 각 URL에 디자인, 효과 강도, 공개 문구({fields})를 확인하고 개인정보는 빼 주세요. 적용 전 승인을 기다리세요.

확인 후 ForkCard.render(spec, {name})로 양면을 만들고 예시만 #proof?로 보여주세요. 디자인 답변을 아래 두 줄로 시작하세요. front와 back은 도구가 반환한 실제 첨부 경로로 바꾸세요. 생성에 실패한 경우에만 예시로 표시하세요.
![앞면](front)
![뒷면](back)

이름과 여섯 항목을 표시하세요. 허락받은 이름은 ForkCard.render(spec, {name})에만 쓰고 URL에는 넣지 마세요. 수정 후 다시 그리세요. 마지막 줄에는 추천안의 #match? 만 #live? 로 바꾼 링크를 주세요.

모든 링크는 다음 전체 주소로 시작하세요
{prefix}`,
 de:`Gestalte eine deutsche Visitenkarte für meinen Beruf, meine Zielgruppe und meinen Stil. Frage nach fehlenden Angaben. Erfinde keine Fakten.

Lies zuerst die Anleitung von ForkCard
{guide}

Prüfe Katalog und Bilder. Alle drei Entwürfe sollen meinen Beruf zeigen. Nutze dieselbe looks-ID mit drei Materialien und Veredelungen aus alternatives. Behalte meine Berufsbezeichnung und texte beide Seiten. Gib drei #match-Links mit Begründung, den Favoriten zuerst. Prüfe Gestaltung, Effektstärke und öffentlichen Text ({fields}) in jeder URL. Keine persönlichen Daten. Warte auf meine Zustimmung.

Erstelle nach der Klärung beide Seiten mit ForkCard.render(spec, {name}). Nutze #proof? nur für Muster. Beginne mit diesen zwei Zeilen und ersetze front und back durch die tatsächlichen Anhangspfade. Nur bei fehlgeschlagener Erstellung ein gekennzeichnetes Beispiel zeigen.
![Vorderseite](front)
![Rückseite](back)

Nenne Name und sechs Felder. Verwende ihn mit Erlaubnis nur in ForkCard.render(spec, {name}), nie in URLs. Aktualisiere die Bilder nach Korrekturen. Verlinke zuletzt die Live-Ansicht mit #live? statt #match?.

Beginne jeden vollständigen Link mit
{prefix}`,
 fr:`Crée une carte de visite en français adaptée à mon métier, à mon public et à mon style. Demande les informations manquantes sans rien inventer.

Lis d’abord le guide ForkCard
{guide}

Consulte le catalogue et les images. Les trois visuels doivent évoquer mon métier. Réutilise le même numéro looks avec trois matières et finitions issues de alternatives. Garde mon intitulé et rédige les deux faces. Donne trois liens #match motivés, ton préféré en premier. Vérifie le style, l’intensité et le texte public ({fields}) de chaque URL. Exclus les données personnelles et attends mon accord.

Après confirmation, génère les deux faces via ForkCard.render(spec, {name}). Réserve #proof? aux exemples. Commence par ces deux lignes en remplaçant front et back par les chemins des pièces jointes obtenues. Utilise un exemple signalé uniquement en cas d’échec.
![Recto](front)
![Verso](back)

Liste le nom et les six champs. Utilise le nom autorisé dans ForkCard.render(spec, {name}), jamais dans les URL. Refais les images après correction. Termine par le lien animé du favori en remplaçant #match? par #live?.

Commence chaque lien absolu par
{prefix}`,
 es:`Diseña una tarjeta en español para mi profesión, mi público y mi estilo. Pregunta por los datos que falten sin inventarlos.

Lee primero la guía de ForkCard
{guide}

Revisa el catálogo y las imágenes. Las tres propuestas deben mostrar mi profesión. Puedes repetir el número de looks con tres materiales y acabados de alternatives. Conserva mi cargo y redacta ambas caras. Da tres enlaces #match con un motivo por opción, tu favorita primero. Verifica el diseño, la intensidad y el texto público ({fields}) de cada URL. Excluye los datos personales y espera mi aprobación.

Tras la confirmación, genera las dos caras con ForkCard.render(spec, {name}). Usa #proof? solo para ejemplos. Empieza con estas dos líneas sustituyendo front y back por las rutas reales de los archivos adjuntos. Usa un ejemplo identificado solo si falla la generación.
![Anverso](front)
![Reverso](back)

Muestra el nombre y los seis campos. Usa el nombre autorizado en ForkCard.render(spec, {name}), nunca en URL. Actualiza las imágenes tras los cambios. Termina con el enlace animado cambiando #match? por #live?.

Inicia cada enlace completo con
{prefix}`,
 pt:`Cria um cartão em português para a minha profissão, o meu público e o meu estilo. Pergunta pelos dados em falta sem inventar informações.

Lê primeiro o guia ForkCard
{guide}

Consulta o catálogo e as imagens. As três propostas devem mostrar a minha profissão. Podes repetir o número de looks com três materiais e acabamentos de alternatives. Mantém o meu cargo e redige ambas as faces. Dá três ligações #match com um motivo por opção, a tua favorita primeiro. Confirma o design, a intensidade e o texto público ({fields}) de cada URL. Exclui os dados pessoais e aguarda a minha aprovação.

Depois de confirmar, gera os dois lados com ForkCard.render(spec, {name}). Usa #proof? só para exemplos. Começa com estas duas linhas substituindo front e back pelos caminhos reais dos anexos. Usa um exemplo identificado só se a geração falhar.
![Frente](front)
![Verso](back)

Mostra o nome e os seis campos. Usa o nome autorizado em ForkCard.render(spec, {name}), nunca nos URL. Atualiza as imagens após alterações. Termina com o cartão animado, trocando #match? por #live?.

Começa cada ligação completa por
{prefix}`
}

// Anchor to the deployed directory, including the path of a fork. No draft or query is copied.
export function promptFor(locale:Locale,href:string){
 const guide=new URL('agent.md',href)
 guide.username='';guide.password=''
 return intake[locale]+'\n\n'+prompts[locale].replace('{guide}',()=>guide.href+'\n\n'+context[locale])
  .replace('{prefix}',()=>new URL(`./#match?lang=${locale}&looks=`,guide).href)
  .replace('{fields}','title, headline, tagline, area1, area2, area3')
}
