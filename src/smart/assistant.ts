import type {Locale} from '../config.ts'

const prompts:Record<Locale,string>={
 'zh-TW':`請為我的工作與使用場合設計繁體中文名片。資料足夠時先靜默呼叫工具，出圖前不要輸出文字、計畫或檢查清單。勿虛構經歷或要求個資。

請先讀取 ForkCard 設計指南
{guide}

只選一筆最符合職業的模板。看圖後，除非我指定數量，提供同一主題的三種材質（alternatives）。請用繁中依序回覆。

1. 回覆前先呼叫 ForkCard.render 產生首選名片，或從 #proof? 擷取兩面。若工具已附上 front、back 兩個 PNG，直接使用對話附件。第一則回覆直接以這兩行開頭，將括號內換成各自的實際附件路徑，不加前言或程式碼框：
![正面](front)
![背面](back)
若是 Codex，請把兩張 PNG 寫成檔案，再用對話平台的圖片附件功能顯示。無法附圖時，先給可開啟的雙面預覽連結（#proof?），不要只回傳文字。
2. 先列姓名，再列六欄文案（{fields}），職稱照抄。姓名未提供時標「待填」，貼圖後問我要顯示的姓名或暱稱。姓名只用於授權的本機出圖，傳給 ForkCard.render(spec, {name})，不放網址。讓我直接回覆修改，再重出圖。
3. 用 [首選](網址) 等格式給各款預覽及簡短理由。每個網址＝下方開頭＋同一筆 styles 的其中一組（調低 strength 至指定上限）＋&title=職稱&headline=標題&tagline=介紹&area1=專長一&area2=專長二&area3=專長三。填入實際文字，保留中文。
4. 最後一行用 [查看動態名片](首選完整網址)，只把 #match? 換成 #live?。這是唯讀預覽，直接給連結，不用等我確認。請勿代我儲存。

{prefix}`,
 en:`Design an English business card for my work, audience and style. Ask for missing details. Never invent credentials or contact information.

Read the ForkCard design guide first
{guide}

Read the catalog and view the images. Keep all three designs specific to my profession. Reuse the same looks ID with three materials and finishes from alternatives. Preserve my job title and write both sides. Give three clickable #match links, favorite first, each with a reason. Check each URL includes the design, strength and public copy ({fields}). Exclude private data. Show links now. Ask before saving.

Before replying, use ForkCard.render or capture both faces from #proof?. Start your first answer with the two actual PNG attachments. Replace front and back with the tool's attachment paths, one image per line. Only use a labeled sample if rendering fails.
![Front](front)
![Back](back)

List the display name and six fields. If the name is missing, ask after showing the images. Use an approved name only in ForkCard.render(spec, {name}), never in URLs. Invite edits and redraw. End with View live card, changing only #match? to #live? in the favorite.

Start every absolute link with
{prefix}`,
 ja:`私の仕事、渡す相手、好みに合わせて日本語の名刺をデザインしてください。不足する情報は質問し、経歴や連絡先は創作しないでください。

最初に ForkCard のデザインガイドを読んでください。
{guide}

目録と候補画像を確認し、三案とも私の職業が伝わる絵柄にしてください。同じ looks 番号を使い、alternatives から三種類の素材と仕上げを選べます。肩書きを変えずに両面の文章を作り、第一候補から順に各案の #match リンクと理由を示してください。各 URL のデザイン、効果の強さ、公開文（{fields}）を確認し、個人情報は入れず、適用前に私の確認を待ってください。

返信前に ForkCard.render または #proof? で両面を作成し、最初の返信を次の2行で始めてください。front と back は実際の添付先に置き換え、生成できない場合のみ見本と明記してください。
![表面](front)
![裏面](back)

氏名と6項目を示してください。氏名が不明なら画像の後で尋ね、許可された氏名は ForkCard.render(spec, {name}) にのみ渡し、URL には含めず、修正後に再描画してください。最後に第一候補の #match? を #live? に変えた動く名刺のリンクを添えてください。

各リンクは次の絶対 URL で始めてください
{prefix}`,
 ko:`직업과 명함을 건넬 상대, 취향에 맞춰 한국어 명함을 디자인해 주세요. 부족한 정보는 질문하고 경력이나 연락처를 지어내지 마세요.

먼저 ForkCard 디자인 가이드를 읽어 주세요.
{guide}

목록과 이미지를 확인하고 세 안 모두 제 직업을 알아볼 수 있게 해 주세요. 같은 looks 번호를 써도 되니 alternatives에서 서로 다른 세 소재와 마감을 고르세요. 직함을 유지하고 양면 문구를 작성해 추천 순으로 각 안의 #match 링크와 이유를 주세요. 각 URL에 디자인, 효과 강도, 공개 문구({fields})를 확인하고 개인정보는 빼 주세요. 적용 전 승인을 기다리세요.

답변 전에 ForkCard.render 또는 #proof?로 양면을 만들고 첫 답변을 아래 두 줄로 시작하세요. front와 back은 도구가 반환한 실제 첨부 경로로 바꾸세요. 생성에 실패한 경우에만 예시로 표시하세요.
![앞면](front)
![뒷면](back)

이름과 여섯 항목을 표시하세요. 이름이 없으면 이미지를 보여 준 후 물어보세요. 허락받은 이름은 ForkCard.render(spec, {name})에만 쓰고 URL에는 넣지 마세요. 수정 후 다시 그리세요. 마지막 줄에는 추천안의 #match? 만 #live? 로 바꾼 링크를 주세요.

모든 링크는 다음 전체 주소로 시작하세요
{prefix}`,
 de:`Gestalte eine deutsche Visitenkarte für meinen Beruf, meine Zielgruppe und meinen Stil. Frage nach fehlenden Angaben. Erfinde keine Fakten.

Lies zuerst die Anleitung von ForkCard
{guide}

Prüfe Katalog und Bilder. Alle drei Entwürfe sollen meinen Beruf zeigen. Nutze dieselbe looks-ID mit drei Materialien und Veredelungen aus alternatives. Behalte meine Berufsbezeichnung und texte beide Seiten. Gib drei #match-Links mit Begründung, den Favoriten zuerst. Prüfe Gestaltung, Effektstärke und öffentlichen Text ({fields}) in jeder URL. Keine persönlichen Daten. Warte auf meine Zustimmung.

Erstelle vor der Antwort beide Seiten mit ForkCard.render oder #proof?. Beginne mit diesen zwei Zeilen und ersetze front und back durch die tatsächlichen Anhangspfade. Nur bei fehlgeschlagener Erstellung ein gekennzeichnetes Beispiel zeigen.
![Vorderseite](front)
![Rückseite](back)

Nenne Name und sechs Felder. Frage nach den Bildern nach dem fehlenden Namen. Verwende ihn mit Erlaubnis nur in ForkCard.render(spec, {name}), nie in URLs. Aktualisiere die Bilder nach Korrekturen. Verlinke zuletzt die Live-Ansicht mit #live? statt #match?.

Beginne jeden vollständigen Link mit
{prefix}`,
 fr:`Crée une carte de visite en français adaptée à mon métier, à mon public et à mon style. Demande les informations manquantes sans rien inventer.

Lis d’abord le guide ForkCard
{guide}

Consulte le catalogue et les images. Les trois visuels doivent évoquer mon métier. Réutilise le même numéro looks avec trois matières et finitions issues de alternatives. Garde mon intitulé et rédige les deux faces. Donne trois liens #match motivés, ton préféré en premier. Vérifie le style, l’intensité et le texte public ({fields}) de chaque URL. Exclus les données personnelles et attends mon accord.

Avant de répondre, génère les deux faces via ForkCard.render ou #proof?. Commence par ces deux lignes en remplaçant front et back par les chemins des pièces jointes obtenues. Utilise un exemple signalé uniquement en cas d’échec.
![Recto](front)
![Verso](back)

Liste le nom et les six champs. Si le nom manque, demande-le après les images. Utilise le nom autorisé dans ForkCard.render(spec, {name}), jamais dans les URL. Refais les images après correction. Termine par le lien animé du favori en remplaçant #match? par #live?.

Commence chaque lien absolu par
{prefix}`,
 es:`Diseña una tarjeta en español para mi profesión, mi público y mi estilo. Pregunta por los datos que falten sin inventarlos.

Lee primero la guía de ForkCard
{guide}

Revisa el catálogo y las imágenes. Las tres propuestas deben mostrar mi profesión. Puedes repetir el número de looks con tres materiales y acabados de alternatives. Conserva mi cargo y redacta ambas caras. Da tres enlaces #match con un motivo por opción, tu favorita primero. Verifica el diseño, la intensidad y el texto público ({fields}) de cada URL. Excluye los datos personales y espera mi aprobación.

Antes de responder, genera las dos caras con ForkCard.render o #proof?. Empieza con estas dos líneas sustituyendo front y back por las rutas reales de los archivos adjuntos. Usa un ejemplo identificado solo si falla la generación.
![Anverso](front)
![Reverso](back)

Muestra el nombre y los seis campos. Si falta el nombre, pídelo tras las imágenes. Usa el nombre autorizado en ForkCard.render(spec, {name}), nunca en URL. Actualiza las imágenes tras los cambios. Termina con el enlace animado cambiando #match? por #live?.

Inicia cada enlace completo con
{prefix}`,
 pt:`Cria um cartão em português para a minha profissão, o meu público e o meu estilo. Pergunta pelos dados em falta sem inventar informações.

Lê primeiro o guia ForkCard
{guide}

Consulta o catálogo e as imagens. As três propostas devem mostrar a minha profissão. Podes repetir o número de looks com três materiais e acabamentos de alternatives. Mantém o meu cargo e redige ambas as faces. Dá três ligações #match com um motivo por opção, a tua favorita primeiro. Confirma o design, a intensidade e o texto público ({fields}) de cada URL. Exclui os dados pessoais e aguarda a minha aprovação.

Antes de responder, gera os dois lados com ForkCard.render ou #proof?. Começa com estas duas linhas substituindo front e back pelos caminhos reais dos anexos. Usa um exemplo identificado só se a geração falhar.
![Frente](front)
![Verso](back)

Mostra o nome e os seis campos. Se faltar o nome, pede-o após as imagens. Usa o nome autorizado em ForkCard.render(spec, {name}), nunca nos URL. Atualiza as imagens após alterações. Termina com o cartão animado, trocando #match? por #live?.

Começa cada ligação completa por
{prefix}`
}

// Anchor to the deployed directory, including the path of a fork. No draft or query is copied.
export function promptFor(locale:Locale,href:string){
 const guide=new URL('agent.md',href)
 guide.username='';guide.password=''
 return prompts[locale].replace('{guide}',()=>guide.href)
  .replace('{prefix}',()=>new URL(`./#match?lang=${locale}&looks=`,guide).href)
  .replace('{fields}','title, headline, tagline, area1, area2, area3')
}
