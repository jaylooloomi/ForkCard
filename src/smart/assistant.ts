import type {Locale} from '../config.ts'

const prompts:Record<Locale,string>={
 'zh-TW':`請依照我的工作、使用場合與個人風格，為我設計一張繁體中文名片。資料不足時先問我，請勿虛構經歷或聯絡資訊。

請先讀取 ForkCard 設計指南
{guide}

查閱素材目錄與候選圖片，搭配主題、材質、特效強度和印刷，撰寫正反面文案。給我一款首選、兩款風格不同的備選，附上理由和可點開的預覽連結。請勿把個資放入網址，套用前讓我確認。`,
 en:`Design an English business card for my work, audience and style. Ask for missing details. Never invent credentials or contact information.

Read the ForkCard design guide first
{guide}

Inspect the catalog and shortlisted images. Choose a theme, material, effect, intensity and print finish. Write both sides. Return a first choice and two distinct alternatives with reasons and clickable preview links. Keep personal data out of URLs and let me review before applying.`,
 ja:`私の仕事、渡す相手、好みに合わせて日本語の名刺をデザインしてください。不足する情報は質問し、経歴や連絡先は創作しないでください。

最初に ForkCard のデザインガイドを読んでください。
{guide}

素材一覧と候補の画像を確認し、テーマ、素材、効果と強さ、印刷を選び、両面の文章を作成してください。第一候補と雰囲気の違う二案を、理由とプレビューリンク付きで提示してください。URL に個人情報を含めず、適用前に私の確認を待ってください。`,
 ko:`직업과 명함을 건넬 상대, 취향에 맞춰 한국어 명함을 디자인해 주세요. 부족한 정보는 질문하고 경력이나 연락처를 지어내지 마세요.

먼저 ForkCard 디자인 가이드를 읽어 주세요.
{guide}

목록과 후보 이미지를 살펴보고 테마, 소재, 효과와 강도, 인쇄 방식을 선택해 양면 문구를 작성하세요. 추천안 하나와 서로 다른 대안 두 가지를 이유와 미리보기 링크와 함께 제시하세요. URL에 개인정보를 넣지 말고 적용하기 전에 확인을 받아 주세요.`,
 de:`Gestalte eine deutsche Visitenkarte für meinen Beruf, meine Zielgruppe und meinen Stil. Frage nach fehlenden Angaben. Erfinde keine Fakten.

Lies zuerst die Anleitung von ForkCard
{guide}

Prüfe den Katalog und die Bilder der engeren Auswahl. Wähle Motiv, Material, Effekt, Stärke und Veredelung. Schreibe beide Seiten. Zeige einen Favoriten und zwei unterschiedliche Alternativen mit Begründung und Vorschaulinks. Keine persönlichen Daten in URLs. Warte vor dem Übernehmen auf meine Bestätigung.`,
 fr:`Crée une carte de visite en français adaptée à mon métier, à mon public et à mon style. Demande les informations manquantes sans rien inventer.

Lis d’abord le guide ForkCard
{guide}

Consulte le catalogue et les images présélectionnées. Choisis le thème, la matière, l’effet, son intensité et la finition. Rédige les deux faces. Propose un choix principal et deux variantes distinctes avec tes raisons et des liens d’aperçu. Évite les données personnelles dans les URL. Attends mon accord avant d’appliquer.`,
 es:`Diseña una tarjeta en español para mi profesión, mi público y mi estilo. Pregunta por los datos que falten sin inventarlos.

Lee primero la guía de ForkCard
{guide}

Revisa el catálogo y las imágenes preseleccionadas. Elige tema, material, efecto, intensidad y acabado. Redacta ambas caras. Presenta una opción principal y dos alternativas diferentes con motivos y enlaces de vista previa. Omite los datos personales de las URL y espera mi aprobación antes de aplicar.`,
 pt:`Cria um cartão em português para a minha profissão, o meu público e o meu estilo. Pergunta pelos dados em falta sem inventar informações.

Lê primeiro o guia ForkCard
{guide}

Consulta o catálogo e as imagens selecionadas. Escolhe tema, material, efeito, intensidade e acabamento. Redige ambas as faces. Apresenta uma opção principal e duas alternativas distintas com motivos e ligações de pré-visualização. Não incluas dados pessoais nos URL e aguarda a minha aprovação antes de aplicar.`
}

// Anchor to the deployed directory, including the path of a fork. No draft or query is copied.
export function promptFor(locale:Locale,href:string){
 const guide=new URL('agent.md',href)
 guide.username='';guide.password=''
 return prompts[locale].replace('{guide}',guide.href)
}
