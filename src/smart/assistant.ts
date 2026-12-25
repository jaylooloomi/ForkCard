import type {Locale} from '../config.ts'

import {briefCopy} from './brief-copy.ts'
import {fieldOrder,formPath,marker,required,workflowPath} from './workflow.ts'

const rows:Record<Locale,string[]>={
 'zh-TW':['姓名或暱稱','職稱（照原文印）','交給誰、在什麼場合？','你替對方解決什麼問題？','公司／品牌','英文名或第二個名字','希望對方記住的一句話','專長或服務（最多三項）','喜歡的風格、色調、材質','不要的圖案、動效強弱','公開電話','公開信箱','公開地址或城市','QR Code 目的地（HTTPS）'],
 en:['Display name or nickname','Exact job title','Who will receive it, and when?','What problem do you solve? Give one task','Company or brand','Second name','Message to remember','Up to three skills or services','Style, colors and materials','Motifs to avoid and motion level','Public phone','Public email','Public address or city','QR destination (HTTPS)'],
 ja:['氏名・通称','肩書き','渡す相手と場面','解決する課題・仕事の具体例','会社・屋号','別名・英字表記','伝えたい一言','専門分野・サービス（3つまで）','雰囲気・色・素材','避けたい絵柄・動きの強さ','公開用電話','公開用メール','公開用住所・都市','QR リンク（HTTPS）'],
 ko:['이름 또는 별명','직함','전달 대상과 상황','해결하는 문제와 실제 업무 예시','회사 또는 브랜드','다른 이름','기억할 한마디','전문 분야 또는 서비스 3개까지','분위기·색·소재','피할 그림과 효과 강도','공개 전화','공개 이메일','공개 주소·도시','QR 주소 (HTTPS)'],
 de:['Name oder Rufname','Berufsbezeichnung','Empfänger und Anlass','Gelöstes Problem mit Arbeitsbeispiel','Firma oder Marke','Zweiter Name','Kernbotschaft','Bis zu drei Leistungen','Stil, Farben und Material','Unerwünschte Motive und Effektstärke','Öffentliches Telefon','Öffentliche E-Mail','Öffentliche Anschrift oder Stadt','QR-Ziel (HTTPS)'],
 fr:['Nom ou pseudonyme','Intitulé exact','Destinataires et occasion','Problème résolu et exemple concret','Entreprise ou marque','Autre nom','Message à retenir','Trois spécialités au maximum','Style, couleurs et matière','Motifs à éviter et intensité','Téléphone public','E-mail public','Adresse publique ou ville','Lien QR (HTTPS)'],
 es:['Nombre o apodo','Cargo exacto','Destinatario y ocasión','Problema que resuelves y ejemplo real','Empresa o marca','Otro nombre','Mensaje clave','Hasta tres servicios','Estilo, colores y material','Motivos a evitar e intensidad','Teléfono público','Correo público','Dirección pública o ciudad','Enlace QR (HTTPS)'],
 pt:['Nome ou alcunha','Cargo exato','Público e ocasião','Problema resolvido e exemplo de trabalho','Empresa ou marca','Outro nome','Mensagem principal','Até três serviços','Estilo, cores e material','Motivos a evitar e intensidade','Telefone público','Email público','Morada pública ou cidade','Destino QR (HTTPS)']
}

export const essentials=required.length
export const briefFields=(lang:Locale)=>rows[lang]

function submitted(lang:Locale,answers:readonly string[]){
 const values=answers.map(s=>s.trim().replace(/\s+/g,' '))
 if(values.length!==fieldOrder.length||values.slice(0,essentials).some(value=>!value))throw Error('Incomplete brief')
 return briefFields(lang).flatMap((q,i)=>values[i]?[`- ${q} — ${values[i]}`]:[])
}

function questionnaire(lang:Locale,guide:URL,answers?:readonly string[]){
 const t=briefCopy(lang),fields=briefFields(lang)
 if(answers)return [marker,t.filled,...submitted(lang,answers)].join('\n')
 const url=new URL('./'+formPath(lang),guide).href
 return [t.intake,`[${t.link}](${url})`,'',
  ...fields.map((q,i)=>`- ${q} (${i<essentials?t.required:t.optional})`)].join('\n')
}

const context:Record<Locale,string>={
 'zh-TW':'收到填答後，尊重留白與更正。只從對話或授權的 MEMORY.md（memory.md）使用已確認可印的資料，勿上傳記憶。匿名或示例可略姓名，工作內容可代擬但勿捏造經歷。背面用我的具體工作寫出對客戶有意義的短句，避免套話。將同意印出的 company、alternateName、telephone、email、address、qrUrl 與 name 一起放在 render 第二個參數。選填未答就留白，禁用範例資料。私人資訊不得放入連結。',
 en:'After my reply, respect blanks and corrections. Use only approved details from this chat or authorized MEMORY.md (memory.md). Never upload memory. Anonymous or sample requests can skip the name. I may delegate the task description. Use a concrete task, never invented claims. Put approved identity and contacts in the second render argument only. Omitted optional fields stay blank. No sample contacts or private data in links.',
 ja:'回答後、許可済みの MEMORY.md（memory.md）は送信せず。匿名・見本は氏名不要。仕事内容は創作せず代筆可。承認済みの個人情報は render の第2引数だけに入れ、未回答は空欄にし、例示データは使わないでください。',
 ko:'답변 후 허용된 MEMORY.md(memory.md)를 전송하지 마세요. 익명·예시는 이름 생략 가능하며 업무 내용은 사실에 맞춰 작성 가능해요. 승인된 개인정보는 render 두 번째 인자에만 넣고 나머지는 예시 없이 비워 두세요.',
 de:'MEMORY.md (memory.md) nie übertragen. Name bei anonymen Karten oder Mustern optional, Aufgabe auf Wunsch formulieren. Bestätigte Personendaten nur im zweiten render-Argument verwenden. Lücken frei lassen, keine Beispieldaten.',
 fr:'Ne transmets jamais MEMORY.md (memory.md). Nom facultatif pour exemple ou anonymat, rédaction possible sur demande. Données personnelles approuvées dans le second argument de render uniquement. Laisse les autres cases vides sans exemples.',
 es:'Nunca transmitas MEMORY.md (memory.md). Nombre opcional para anonimato o muestras, puedes redactar la tarea. Datos personales autorizados solo en el segundo argumento de render. Deja los demás en blanco sin ejemplos.',
 pt:'Nunca envies MEMORY.md (memory.md). Nome opcional para anonimato ou exemplo, podes redigir a tarefa. Dados pessoais autorizados apenas no segundo argumento de render. Deixa os restantes em branco sem exemplos.'
}

const prompts:Record<Locale,string>={
 'zh-TW':`以下只在我填表後執行。設計繁體中文名片，勿虛構經歷或索取私人聯絡方式。

請先讀取 ForkCard 設計指南
{guide}

只選一筆最符合職業的模板。看圖後，除非我指定數量，提供同一主題的三種材質（alternatives）。請用繁中依序回覆。

1. 確認填答後才出圖。用 ForkCard.render(spec, {name}) 將已確認的名字印上正面。核對正面姓名與輸入一致，若 sampleFields 非空或 needsName 為 true，修正後重出圖。#proof? 僅供匿名示意，不可代替具名成品。若工具已附上 front、back 兩個 PNG，直接使用對話附件。出圖回覆直接以這兩行開頭，將括號內換成各自的實際附件路徑，不加前言或程式碼框：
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

Read the catalog and view the images. Keep all three designs specific to my profession. Reuse the same looks ID with three materials and finishes from alternatives. Preserve my job title and write both sides. Give three clickable #match links, favorite first, each with a reason. Check each URL includes the design, strength and public copy ({fields}). Exclude private data. Show links after the form is answered. Ask before saving.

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
export function guideFor(href:string){
 const guide=new URL('agent.md',href)
 guide.username='';guide.password=''
 return guide
}

export function promptFor(locale:Locale,href:string,answers?:readonly string[]){
 const t=briefCopy(locale)
 const url=new URL(workflowPath,guideFor(href))
 const prompt=(answers?t.direct:t.start)+'\n'+url.href
 return answers?[prompt,'',marker,...submitted(locale,answers)].join('\n'):
  prompt+'\n'+new URL('./'+formPath(locale),guideFor(href)).href
}

export function fullPromptFor(locale:Locale,href:string,answers?:readonly string[]){
 const guide=guideFor(href)
 return briefCopy(locale).offline+'\n\n'+questionnaire(locale,guide,answers)+'\n\n'+prompts[locale].replace('{guide}',()=>guide.href+'\n\n'+context[locale])
  .replace('{prefix}',()=>new URL(`./#match?lang=${locale}&looks=`,guide).href)
  .replace('{fields}','title, headline, tagline, area1, area2, area3')
}
