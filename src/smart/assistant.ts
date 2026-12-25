import type {Locale} from '../config.ts'

const prompts:Record<Locale,string>={
 'zh-TW':`請依照我的工作、使用場合與個人風格，為我設計一張繁體中文名片。資料不足時先問我，請勿虛構經歷或聯絡資訊。

請先讀取 ForkCard 設計指南
{guide}

請查目錄，再逐款讀取預覽圖後選主題、材質、特效強度和印刷，撰寫正反面文案。先給首選與兩款風格不同的備選，各附一個可點開的 #match 連結和一句理由。逐一核對每個網址都帶有完整公開文案（{fields}）及正確搭配。勿放個資，等我確認再套用。`,
 en:`Design an English business card for my work, audience and style. Ask for missing details. Never invent credentials or contact information.

Read the ForkCard design guide first
{guide}

Read the catalog, then fetch each preview image. Choose the theme, material, effect, strength and finish. Write both sides. Lead with three distinct designs, favorite first. Give each a clickable #match link and one reason. Verify each URL includes its design and all public copy ({fields}). Keep personal data out of URLs. Wait for approval.`,
 ja:`私の仕事、渡す相手、好みに合わせて日本語の名刺をデザインしてください。不足する情報は質問し、経歴や連絡先は創作しないでください。

最初に ForkCard のデザインガイドを読んでください。
{guide}

素材一覧と画像を確認し、テーマ、素材、効果と強さ、印刷を選び、両面の文章を書いてください。第一候補と雰囲気の異なる二案を先に示し、各案にクリックできる #match リンクと理由を一言添えてください。各 URL にデザインと公開用の全文（{fields}）が入っているか確認してください。個人情報は含めず、適用前に私の確認を待ってください。`,
 ko:`직업과 명함을 건넬 상대, 취향에 맞춰 한국어 명함을 디자인해 주세요. 부족한 정보는 질문하고 경력이나 연락처를 지어내지 마세요.

먼저 ForkCard 디자인 가이드를 읽어 주세요.
{guide}

목록을 확인한 뒤 각 후보 이미지를 열어 보고 테마, 소재, 효과와 강도, 인쇄 방식을 정한 뒤 양면 문구를 작성하세요. 추천안 하나와 서로 다른 대안 두 가지를 먼저 제시하고 각각 클릭 가능한 #match 링크와 짧은 이유를 붙이세요. 각 URL에 디자인과 공개 문구 전체({fields})가 들어 있는지 확인하세요. 개인정보는 제외하고 적용 전 승인을 기다리세요.`,
 de:`Gestalte eine deutsche Visitenkarte für meinen Beruf, meine Zielgruppe und meinen Stil. Frage nach fehlenden Angaben. Erfinde keine Fakten.

Lies zuerst die Anleitung von ForkCard
{guide}

Prüfe den Katalog und öffne jedes Vorschaubild. Wähle Motiv, Material, Effekt, Stärke und Veredelung. Schreibe beide Seiten. Zeige zuerst den Favoriten und zwei unterschiedliche Alternativen, jeweils mit anklickbarem #match-Link und einem Grund. Prüfe jede URL auf Gestaltung und vollständigen öffentlichen Text ({fields}). Keine persönlichen Daten in URLs. Warte auf meine Zustimmung.`,
 fr:`Crée une carte de visite en français adaptée à mon métier, à mon public et à mon style. Demande les informations manquantes sans rien inventer.

Lis d’abord le guide ForkCard
{guide}

Consulte le catalogue puis ouvre chaque image présélectionnée. Choisis le thème, la matière, l’effet, son intensité et la finition. Rédige les deux faces. Présente d’abord ton choix et deux variantes distinctes, avec un lien #match cliquable et une raison par proposition. Vérifie que chaque URL contient le design et tout le texte public ({fields}). Exclus les données personnelles et attends mon accord.`,
 es:`Diseña una tarjeta en español para mi profesión, mi público y mi estilo. Pregunta por los datos que falten sin inventarlos.

Lee primero la guía de ForkCard
{guide}

Revisa el catálogo y abre cada imagen candidata. Elige tema, material, efecto, intensidad y acabado. Redacta ambas caras. Presenta primero tu favorita y dos alternativas distintas, cada una con un enlace #match clicable y un motivo. Verifica que cada URL incluya el diseño y todo el texto público ({fields}). Excluye los datos personales y espera mi aprobación.`,
 pt:`Cria um cartão em português para a minha profissão, o meu público e o meu estilo. Pergunta pelos dados em falta sem inventar informações.

Lê primeiro o guia ForkCard
{guide}

Consulta o catálogo e abre cada imagem candidata. Escolhe tema, material, efeito, intensidade e acabamento. Redige ambas as faces. Apresenta primeiro a tua escolha e duas alternativas distintas, cada uma com uma ligação #match clicável e um motivo. Confirma que cada URL inclui o design e todo o texto público ({fields}). Exclui dados pessoais e aguarda a minha aprovação.`
}

// Anchor to the deployed directory, including the path of a fork. No draft or query is copied.
export function promptFor(locale:Locale,href:string){
 const guide=new URL('agent.md',href)
 guide.username='';guide.password=''
 return prompts[locale].replace('{guide}',guide.href).replace('{fields}','title, headline, tagline, area1, area2, area3')
}
