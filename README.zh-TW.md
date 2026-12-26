<h1 align="center"><img src="src/assets/site/seal.svg" width="84" alt="方寸, the seal of ForkCard"><br>ForkCard 方寸</h1>

<p align="center">
  <b>遞出名片的那一刻，讓人看見你的工作。</b><br>
  ForkCard 方寸是一款用 Three.js 製作的 3D 電子名片工具。挑一個會動的場景，寫好正反面，切換八種語言。你可以直接分享 PNG，也可以把名片放上 GitHub Pages，讓人掃 QR Code 帶走。免架後端，免 API 金鑰。
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-free%20with%20credit%20%C2%B7%20commercial%3A%20contact%20first-blue" alt="授權：免費使用需註明出處，商用請先聯絡開發者"></a>
  <img src="https://img.shields.io/badge/version-0.2.0-informational" alt="version 0.2.0">
  <a href="https://github.com/jaylooloomi/fork-card/actions/workflows/pages.yml"><img src="https://github.com/jaylooloomi/fork-card/actions/workflows/pages.yml/badge.svg" alt="deployment status"></a>
  <a href="tests"><img src="https://img.shields.io/badge/tests-340%20passing-brightgreen" alt="340 項測試通過"></a>
  <a href="#素材圖鑑"><img src="https://img.shields.io/badge/works-60%20%C3%97%2062%20%C3%97%2060-b3301e" alt="60 種材質 × 62 種主題 × 60 種特效"></a>
  <img src="https://img.shields.io/badge/card%20languages-8-c98a2b" alt="支援八種名片語言">
  <img src="https://img.shields.io/badge/Three.js-0.188-black" alt="Three.js 0.188">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/Vite-7.3-646CFF" alt="Vite 7.3">
  <img src="https://img.shields.io/badge/Node.js-22.12%2B-5FA04E" alt="Node.js 22.12 以上">
  <a href="README.md"><img src="https://img.shields.io/badge/lang-English-green" alt="English"></a>
</p>

<p align="center"><a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=walnut&amp;theme=forest&amp;effect=fireflies&amp;finish=gold-foil&amp;strength=100&amp;l=zh-TW"><b>試玩森林名片</b></a> · <a href="https://jaylooloomi.github.io/fork-card/?view=showcase&amp;l=zh-TW">展示大廳</a> · <a href="https://jaylooloomi.github.io/fork-card/?view=download&amp;l=zh-TW">分享名片</a> · <a href="https://github.com/jaylooloomi/fork-card/fork">Fork 專案</a></p>

**[ForkCard 方寸線上示範](https://jaylooloomi.github.io/fork-card/)** · [認識方寸](https://jaylooloomi.github.io/fork-card/welcome/zh-tw/) · [圖解製作指南](https://jaylooloomi.github.io/fork-card/guide/zh-tw/) · [瀏覽 74 組搭配](#74-組現成搭配) · [AI 助手指南](https://jaylooloomi.github.io/fork-card/agent.md)

| 想做什麼？ | 跟著範例試一次 |
| --- | --- |
| [用 Three.js 做 3D 雙面名片](https://jaylooloomi.github.io/fork-card/guide/zh-tw/3d-business-card/) | 翻開動態雕塑名片，比較特效濃淡。 |
| [讓 Claude 或 Codex 設計名片](https://jaylooloomi.github.io/fork-card/guide/zh-tw/ai-business-card/) | 從軟體工程師的需求，寫出可以直接修改的雙面文案。 |
| [用 QR Code 分享電子名片](https://jaylooloomi.github.io/fork-card/guide/zh-tw/qr-code-business-card/) | 讓客人掃描咖啡烘焙師的名片，打開本月豆單。 |
| [用 GitHub Pages 架設名片網站](https://jaylooloomi.github.io/fork-card/guide/zh-tw/github-pages-business-card/) | 換掉範例資料，確認自己的網站已經上線。 |

<p align="center"><a href="docs/media/fork-card-tour.mp4"><img src="docs/media/fork-card-tour.webp" width="900" alt="從名片正面到內容編輯、特效濃淡、展示大廳與雙面下載"></a><br><sub>▶ 觀看無聲導覽</sub></p>

<p align="center"><a href="docs/media/fork-card-flight.mp4"><img src="docs/media/fork-card-flight.webp" width="900" alt="短片：客機低飛過一片鋪滿名片的地板，機尾氣流掀翻幾張名片，最後在 ForkCard 標題旁飛進夕陽"></a><br><sub>▶ 點圖看影片（13 秒，無聲）・飛機飛過一片鋪滿<a href="#74-組現成搭配">現成搭配</a>的地板</sub></p>

<p align="center"><img src="docs/site-card.webp" width="900" alt="森林生態學家柏安凝的胡桃木名片，鹿與螢火蟲映在林間"><br><sub>看看鹿角旁的螢火蟲。第一次打開示範站，會看見這張 #8 森林。已有偏好或從指定連結進入時，以該設定為準。範例人物與聯絡資料均為虛構。</sub></p>

**一定要先 fork 嗎？** 想試做名片、下載圖片或體驗智能搭配，直接打開示範站就可以。想要自己的網址，讓別人掃 QR Code 看見你發布的名片，再 fork 專案。

## 特色

- **翻過來，聊聊你做的事。** 點一下或滑動橫式名片，從正面的自我介紹翻到背面的三項專長。直拿手機時，名片會轉 90°，按鈕仍然朝上。
- **讓場景替你開場。** 咖啡烘焙師可以從[胡桃木上的手沖壺](https://jaylooloomi.github.io/fork-card/#live?looks=2&lang=zh-TW)說起。軟體工程師則可以選[深夜還亮著的工作桌](https://jaylooloomi.github.io/fork-card/#live?looks=28&lang=zh-TW)。每個主題翻到背面都有另一幅風景。
- **60 種材質 × 62 種主題 × 60 個特效選項。** 共有 223,200 種基本搭配，還能選油墨、燙金、燙銀、燙銅、燙玫瑰金、打凸、打凹或局部上光。
- **科技企業系列。** 十種材質、十種主題、十種特效，專為簡約的企業名片設計，附[十二組完成的搭配](#科技企業系列)。
- **特效濃淡自己決定。** 在「自訂外觀」選擇特效，拖動「濃淡」滑桿，或用方向鍵每次調整 1%。設成 0% 就能暫時隱藏特效。
- **直接在名片上寫字。** 按「編輯內容」，點名片上的任何一行就能改。八種語言各有自己的內容，邊寫邊看。
- **八種語言，同一個版面。** 繁中、英、日、韓、德、法、西、葡。切換語言時，名片位置固定，工具列按鈕依文字長度調整寬度。
- **從最接近你的角色開始。** 每個主題都搭配一位虛構的專業人士，62 份範例各有八種語言，可以直接改寫成你的名片。
- **帶走一張，或一次收齊四個場景。** 下載正反面合併的 PNG，或從[展示大廳](#展示大廳)下載四張情境照。預設 QR Code 會開啟已發布網站的「分享名片」頁。

## 智能搭配

**在咖啡展遇到一位咖啡店主，你會怎麼介紹自己？** 把這個場合和你實際做的事告訴 Claude 或 Codex，就能開始設計。以下是一個例子。

> 我是晨光烘焙所的咖啡烘焙師林小雨。這張名片要在咖啡展交給獨立店主。我會替店家試烘新豆，依杯測結果微調烘焙曲線。喜歡溫暖的木紋，不要動效。

<p align="center"><img src="docs/site-agent-result.webp" width="900" alt="林小雨的胡桃木名片正反面，油墨文字搭配手沖壺與咖啡吧台"></p>

這是一張虛構的示範名片。點選材質比較同一幅手沖插畫的三種質感，或打開動態名片翻到背面，看看店主能讀到什麼。

[胡桃木](https://jaylooloomi.github.io/fork-card/#match?looks=2&lang=zh-TW&strength=0&finish=ink&effect=none&title=%E5%92%96%E5%95%A1%E7%83%98%E7%84%99%E5%B8%AB&headline=%E7%82%BA%E4%BD%A0%E7%9A%84%E5%BA%97%E8%A9%A6%E7%83%98%E6%96%B0%E8%B1%86&tagline=%E4%BE%9D%E6%9D%AF%E6%B8%AC%E7%B5%90%E6%9E%9C%E5%BE%AE%E8%AA%BF%E7%83%98%E7%84%99%E6%9B%B2%E7%B7%9A&area1=%E8%A9%A6%E7%83%98&area2=%E6%9D%AF%E6%B8%AC&area3=%E7%83%98%E7%84%99%E6%9B%B2%E7%B7%9A&card.name=%E6%9E%97%E5%B0%8F%E9%9B%A8&card.company=%E6%99%A8%E5%85%89%E7%83%98%E7%84%99%E6%89%80&card.email=alex%40example.org&card.telephone=%2B1+202-555-0145) · [牛皮紙](https://jaylooloomi.github.io/fork-card/#match?looks=2&lang=zh-TW&strength=0&finish=ink&effect=none&title=%E5%92%96%E5%95%A1%E7%83%98%E7%84%99%E5%B8%AB&headline=%E7%82%BA%E4%BD%A0%E7%9A%84%E5%BA%97%E8%A9%A6%E7%83%98%E6%96%B0%E8%B1%86&tagline=%E4%BE%9D%E6%9D%AF%E6%B8%AC%E7%B5%90%E6%9E%9C%E5%BE%AE%E8%AA%BF%E7%83%98%E7%84%99%E6%9B%B2%E7%B7%9A&area1=%E8%A9%A6%E7%83%98&area2=%E6%9D%AF%E6%B8%AC&area3=%E7%83%98%E7%84%99%E6%9B%B2%E7%B7%9A&material=kraft-paper&card.name=%E6%9E%97%E5%B0%8F%E9%9B%A8&card.company=%E6%99%A8%E5%85%89%E7%83%98%E7%84%99%E6%89%80&card.email=alex%40example.org&card.telephone=%2B1+202-555-0145) · [亞麻布](https://jaylooloomi.github.io/fork-card/#match?looks=2&lang=zh-TW&strength=0&finish=ink&effect=none&title=%E5%92%96%E5%95%A1%E7%83%98%E7%84%99%E5%B8%AB&headline=%E7%82%BA%E4%BD%A0%E7%9A%84%E5%BA%97%E8%A9%A6%E7%83%98%E6%96%B0%E8%B1%86&tagline=%E4%BE%9D%E6%9D%AF%E6%B8%AC%E7%B5%90%E6%9E%9C%E5%BE%AE%E8%AA%BF%E7%83%98%E7%84%99%E6%9B%B2%E7%B7%9A&area1=%E8%A9%A6%E7%83%98&area2=%E6%9D%AF%E6%B8%AC&area3=%E7%83%98%E7%84%99%E6%9B%B2%E7%B7%9A&material=linen&card.name=%E6%9E%97%E5%B0%8F%E9%9B%A8&card.company=%E6%99%A8%E5%85%89%E7%83%98%E7%84%99%E6%89%80&card.email=alex%40example.org&card.telephone=%2B1+202-555-0145) · [開啟動態名片](https://jaylooloomi.github.io/fork-card/#live?looks=2&lang=zh-TW&strength=0&finish=ink&effect=none&title=%E5%92%96%E5%95%A1%E7%83%98%E7%84%99%E5%B8%AB&headline=%E7%82%BA%E4%BD%A0%E7%9A%84%E5%BA%97%E8%A9%A6%E7%83%98%E6%96%B0%E8%B1%86&tagline=%E4%BE%9D%E6%9D%AF%E6%B8%AC%E7%B5%90%E6%9E%9C%E5%BE%AE%E8%AA%BF%E7%83%98%E7%84%99%E6%9B%B2%E7%B7%9A&area1=%E8%A9%A6%E7%83%98&area2=%E6%9D%AF%E6%B8%AC&area3=%E7%83%98%E7%84%99%E6%9B%B2%E7%B7%9A&card.name=%E6%9E%97%E5%B0%8F%E9%9B%A8&card.company=%E6%99%A8%E5%85%89%E7%83%98%E7%84%99%E6%89%80&card.email=alex%40example.org&card.telephone=%2B1+202-555-0145)

### 換你做一張

1. [開啟智能搭配](https://jaylooloomi.github.io/fork-card/?preview=1&l=zh-TW#agent)，在「**由 AI 引導**」按「**複製提示詞**」，貼進 AI 對話。
2. **直接在對話裡填寫。** 助手會顯示互動欄位或表格。填入姓名、職稱、使用對象和一件實際工作，其餘十欄選填。想先在網站填好，也可以用[進階填寫](https://jaylooloomi.github.io/fork-card/?preview=1&l=zh-TW#brief)，再複製整份需求。
3. **看圖再改。** 支援瀏覽器渲染與圖片附件的助手能在對話中展示正反面。你可以直接說「保留胡桃木，把背面標題改成『為你的店試烘新豆』」。文字優先採用油墨，也能指定其他工藝。
4. **開啟預覽**後，修改欄位就能即時看到對應的那一面。按下「**採用此版**」才會儲存到目前的瀏覽器，單純開啟連結會保留原本的名片。

<p align="center"><img src="docs/site-agent.webp" width="900" alt="智能搭配的「由 AI 引導」分頁與複製提示詞按鈕"></p>

**分享前請確認內容。** 持有完整連結的人能讀取名片上的姓名、聯絡資料和 QR 目的地。只填願意分享的資訊。ForkCard 只會複製提示詞和你填的答案，由你決定何時貼給助手。

### 給 AI 助手與開發者

[試用 Claude 與 Codex 搭配範例](https://jaylooloomi.github.io/fork-card/guide/zh-tw/#ai)，看看經常拜訪製造商的軟體工程師，怎麼從一句需求開始設計雙面名片。

[靜態目錄](https://jaylooloomi.github.io/fork-card/api/v1/catalog.json)提供[欄位規格](https://jaylooloomi.github.io/fork-card/api/v1/schema.json)與 256 張預覽圖，涵蓋 182 件素材和 74 組搭配。每組搭配另有兩款備選。無須設定 API 金鑰或匯入 JSON。名片頁載入後即可執行下列程式。

```js
const spec = {
  looks: [2], lang: "zh-TW", strength: 0, finish: "ink", effect: "none",
  title: "咖啡烘焙師", headline: "為你的店試烘新豆",
  tagline: "依杯測結果微調烘焙曲線",
  area1: "試烘", area2: "杯測", area3: "烘焙曲線"
}
const card = {
  name: "林小雨", company: "晨光烘焙所",
  email: "alex@example.org", telephone: "+1 202-555-0145"
}
const { front, back, review, alternatives, live } = await window.ForkCard.render(spec, card)
```

用 `await ForkCard.render(spec, card)` 傳入同意分享的資料，可取得主款 `review`、兩個 `alternatives` 預覽與動態名片 `live`。文字預設採用油墨。只需完整預覽網址時可用 `ForkCard.link(spec, card)`，省略第二個參數就不帶入個人資料。先檢查 `needsName` 和 `sampleFields`，再把 `front`、`back` 兩個資料網址轉成 PNG 附件。具名出圖時，未提供的公司與聯絡欄位會留白。未具名的示範圖可能包含範例資料。[雙面示意圖](https://jaylooloomi.github.io/fork-card/#proof?looks=2&lang=zh-TW&title=咖啡烘焙師)不含本機草稿。

`ForkCard.preview(spec, localCard)` 可預覽完整的本機草稿，省略的私人欄位會留白。[AI 助手索引](https://jaylooloomi.github.io/fork-card/llms.txt)整理了指南、API 與範例連結。舊版 `#claude` 入口及 `claude.json` 仍可使用。

## 編輯自己的名片

<p align="center"><img src="docs/site-edit.webp" width="900" alt="編輯畫面：名片旁邊是正面的各個欄位"><br><sub>編輯內容：點名片上的一行，或旁邊的欄位。每種語言各寫各的。</sub></p>

1. 在[示範站](https://jaylooloomi.github.io/fork-card/?preview=1&material=walnut&theme=forest&effect=fireflies&finish=gold-foil&l=zh-TW)按「**編輯內容**」。先改姓名、別名、職稱與公司，再翻到背面，寫下標題、一句介紹和最多三項專長。
2. 在上方選擇語言，編輯各自的文案。還沒翻譯的欄位可以沿用最先寫的版本。電話、電子郵件、QR Code 目的地和編輯器裡的連結由所有語言共用。
3. 按「**下載 profile.json**」匯出外觀和文字。逐一確認各語言都已清除範例姓名、聯絡資料與專長，再替換[自己的 fork](#2-自己動手) 裡的檔案。只在瀏覽器編輯，草稿會留在這台裝置。

<p align="center"><img src="docs/site-customize.webp" width="900" alt="自訂外觀的畫面：左側是濃淡滑桿，底部是特效膠卷"><br><sub>自訂外觀：特效的膠卷，以及調整特效濃淡的滑桿。</sub></p>

## 科技企業系列

拜訪客戶時，想把重點放在姓名與職稱上，可以從低調的底色、單一主角和細微動態開始。三類素材的第 51 到 60 號都屬於科技企業系列，也能和其他素材自由混搭。

| | |
| --- | --- |
| **材質** | 雪白平滑卡、冷灰卡紙、噴砂鋁、石墨灰、白色氧化鋯陶瓷、矽晶圓、黑色電路板、午夜藍玻璃、散熱鰭片、導光板 |
| **主題** | 旗艦晶片、晶圓廠、資料中心、雲端平台、無線通訊、精密組裝、電動車、量子電腦、企業總部、動態雕塑 |
| **特效** | 柔光掠影、呼吸光暈、細格線、訊號波、節點網路、邊框流光、點陣網紋、漸層流動、頻譜線、流動線條 |

場景都是通用的，沒有任何品牌標誌。公司名稱在編輯畫面自己填。

<!-- tech:start -->
<table>
<tr>
<td width="33%" valign="top"><a href="templates/61-flagship-chip-graphite.webp"><img src="templates/61-flagship-chip-graphite.webp" width="100%" alt="Flagship chip, Graphite, Soft sheen, Silver foil"></a><br><b>61. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=graphite&amp;theme=flagship-chip&amp;effect=soft-sheen&amp;finish=silver-foil&amp;strength=80&amp;l=zh-TW">方寸千里<br>Miles in an Inch</a></b><br>旗艦晶片・石墨灰・柔光掠影・燙銀<br><sub>Flagship chip · Graphite · Soft sheen · Silver foil</sub></td>
<td width="33%" valign="top"><a href="templates/62-semiconductor-fab-smooth-white.webp"><img src="templates/62-semiconductor-fab-smooth-white.webp" width="100%" alt="Semiconductor fab, Smooth white card, Fine grid"></a><br><b>62. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=smooth-white&amp;theme=semiconductor-fab&amp;effect=fine-grid&amp;finish=ink&amp;strength=60&amp;l=zh-TW">一片鏡面的月<br>A Mirror Like the Moon</a></b><br>晶圓廠・雪白平滑卡・細格線<br><sub>Semiconductor fab · Smooth white card · Fine grid</sub></td>
<td width="33%" valign="top"><a href="templates/63-data-center-midnight-glass.webp"><img src="templates/63-data-center-midnight-glass.webp" width="100%" alt="Data center, Midnight glass, Spectrum lines, Silver foil"></a><br><b>63. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=midnight-glass&amp;theme=data-center&amp;effect=spectrum-lines&amp;finish=silver-foil&amp;strength=70&amp;l=en">燈火長廊<br>The Lit Corridor</a></b><br>資料中心・午夜藍玻璃・頻譜線・燙銀<br><sub>Data center · Midnight glass · Spectrum lines · Silver foil</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/64-cloud-platform-white-zirconia.webp"><img src="templates/64-cloud-platform-white-zirconia.webp" width="100%" alt="Cloud platform, White zirconia, Gradient flow"></a><br><b>64. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=white-zirconia&amp;theme=cloud-platform&amp;effect=gradient-flow&amp;finish=ink&amp;strength=60&amp;l=en">雲上有階梯<br>Stairs Above the Clouds</a></b><br>雲端平台・白色氧化鋯陶瓷・漸層流動<br><sub>Cloud platform · White zirconia · Gradient flow</sub></td>
<td width="33%" valign="top"><a href="templates/65-wireless-network-cool-grey-board.webp"><img src="templates/65-wireless-network-cool-grey-board.webp" width="100%" alt="Wireless network, Cool grey card, Signal waves, Spot UV"></a><br><b>65. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=cool-grey-board&amp;theme=wireless-network&amp;effect=signal-waves&amp;finish=spot-uv&amp;strength=70&amp;l=ja">把話說到山後<br>Heard Beyond the Hill</a></b><br>無線通訊・冷灰卡紙・訊號波・局部上光<br><sub>Wireless network · Cool grey card · Signal waves · Spot UV</sub></td>
<td width="33%" valign="top"><a href="templates/66-precision-assembly-bead-blasted-aluminum.webp"><img src="templates/66-precision-assembly-bead-blasted-aluminum.webp" width="100%" alt="Precision assembly, Bead-blasted aluminum, Edge light, Deboss"></a><br><b>66. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=bead-blasted-aluminum&amp;theme=precision-assembly&amp;effect=edge-light&amp;finish=deboss&amp;l=zh-TW">零件各就各位<br>Every Part in Place</a></b><br>精密組裝・噴砂鋁・邊框流光・打凹<br><sub>Precision assembly · Bead-blasted aluminum · Edge light · Deboss</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/67-electric-mobility-machined-fins.webp"><img src="templates/67-electric-mobility-machined-fins.webp" width="100%" alt="Electric car, Heat-sink fins, Flowing lines, Silver foil"></a><br><b>67. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=machined-fins&amp;theme=electric-mobility&amp;effect=wave-lines&amp;finish=silver-foil&amp;strength=70&amp;l=de">安靜地出發<br>A Quiet Departure</a></b><br>電動車・散熱鰭片・流動線條・燙銀<br><sub>Electric car · Heat-sink fins · Flowing lines · Silver foil</sub></td>
<td width="33%" valign="top"><a href="templates/68-quantum-computer-silicon-wafer.webp"><img src="templates/68-quantum-computer-silicon-wafer.webp" width="100%" alt="Quantum computer, Silicon wafer, Dot matrix, Copper foil"></a><br><b>68. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=silicon-wafer&amp;theme=quantum-computer&amp;effect=dot-matrix&amp;finish=copper-foil&amp;strength=50&amp;l=en">只差零點零一度<br>Nearly Absolute Zero</a></b><br>量子電腦・矽晶圓・點陣網紋・燙銅<br><sub>Quantum computer · Silicon wafer · Dot matrix · Copper foil</sub></td>
<td width="33%" valign="top"><a href="templates/69-headquarters-smooth-white.webp"><img src="templates/69-headquarters-smooth-white.webp" width="100%" alt="Headquarters, Smooth white card"></a><br><b>69. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=smooth-white&amp;theme=headquarters&amp;effect=none&amp;finish=ink&amp;l=en">圓環裡的樹<br>Trees Inside the Ring</a></b><br>企業總部・雪白平滑卡<br><sub>Headquarters · Smooth white card</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/70-kinetic-sculpture-light-guide.webp"><img src="templates/70-kinetic-sculpture-light-guide.webp" width="100%" alt="Kinetic sculpture, Light guide panel, Breathing glow, Emboss"></a><br><b>70. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=light-guide&amp;theme=kinetic-sculpture&amp;effect=breathing-glow&amp;finish=emboss&amp;strength=70&amp;l=fr">懸著的一道浪<br>A Wave, Suspended</a></b><br>動態雕塑・導光板・呼吸光暈・打凸<br><sub>Kinetic sculpture · Light guide panel · Breathing glow · Emboss</sub></td>
<td width="33%" valign="top"><a href="templates/71-ic-design-circuit-board.webp"><img src="templates/71-ic-design-circuit-board.webp" width="100%" alt="IC design, Black circuit board, Node network, Gold foil"></a><br><b>71. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=circuit-board&amp;theme=ic-design&amp;effect=node-network&amp;finish=gold-foil&amp;strength=70&amp;l=ko">長在矽上的城<br>City Grown on Silicon</a></b><br>IC 設計・黑色電路板・節點網路・燙金<br><sub>IC design · Black circuit board · Node network · Gold foil</sub></td>
<td width="33%" valign="top"><a href="templates/72-headquarters-midnight-glass.webp"><img src="templates/72-headquarters-midnight-glass.webp" width="100%" alt="Headquarters, Midnight glass, Soft sheen, Rose gold"></a><br><b>72. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=midnight-glass&amp;theme=headquarters&amp;effect=soft-sheen&amp;finish=rose-gold&amp;strength=60&amp;l=es">圓環裡的樹<br>Trees Inside the Ring</a></b><br>企業總部・午夜藍玻璃・柔光掠影・燙玫瑰金<br><sub>Headquarters · Midnight glass · Soft sheen · Rose gold</sub></td>
</tr>
</table>
<!-- tech:end -->

## 展示大廳

<p align="center"><img src="docs/site-photograph.webp" width="900" alt="展示大廳的四個拍攝場景、語言選單與搭配分類"><br><sub>展示大廳預設顯示全部搭配，也可以選擇科技企業、商務專業、藝術設計、日常生活或探索世界。</sub></p>

選好搭配與語言後，按「**下載圖集**」即可一次取得懸浮、疊放、手持、大理石四張 PNG（每張 1800 × 1200）。ZIP 在瀏覽器內產生。點選場景只會切換預覽，下載時仍包含四張。每個主題都有對應的示範人物，編輯後再切換主題會保留你寫的內容。

<p align="center"><img src="docs/site-save.webp" width="900" alt="分享名片頁將正面與背面排成一張圖"><br><sub>選擇語言，即可用一張 PNG 分享名片正反面。</sub></p>

### 怎麼分享最適合？

| 想讓對方看到什麼 | 建議做法 |
| --- | --- |
| 剛編輯好的完整名片 | 按「**下載圖片**」取得正反面合併的 1500 × 1800 PNG。支援的裝置也能按「**分享**」傳送圖片。 |
| 可以翻面的動態名片 | 按「**複製連結**」保留設計與語言。本機草稿不會一起傳送。從智能搭配開啟的動態連結也可能保留公開文案。 |
| 掃 QR Code 就能看到我的資料 | 把自己的名片發布到 fork。預設 QR Code 會開啟該網站的「分享名片」頁，也可以用 `qrUrl` 指定其他 HTTPS 網址。 |

## 74 組現成搭配

點圖片看正反面 WebP 大圖，點標題就能翻動名片。下方 74 組搭配涵蓋所有材質、主題、特效與印刷。第 13 組保險主題在這裡保留花崗岩與彩虹稜鏡，在展示大廳則以午夜藍玻璃搭配無特效呈現。

想套用時，把[設定表](templates/README.md)裡那一列填進 `profile.json`，或直接跟你的 AI 助手說「用第 12 組」。第 73、74 組是新加入的赤核戰甲與拾荒機器人，原本的 AI 機器人保留在第 1 組。第 61 到 72 組就是上面的[科技企業系列](#科技企業系列)。

<!-- templates:start -->
<table>
<tr>
<td width="33%" valign="top"><a href="templates/01-ai-robots-paper-studio.webp"><img src="templates/01-ai-robots-paper-studio.webp" width="100%" alt="AI robots, Cotton letterpress paper"></a><br><b>1. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=paper-studio&amp;theme=ai-robots&amp;effect=none&amp;finish=ink&amp;l=zh-TW">一盞新芽<br>A Seedling, Lit</a></b><br>AI 機器人・活版純棉紙<br><sub>AI robots · Cotton letterpress paper</sub></td>
<td width="33%" valign="top"><a href="templates/02-coffee-walnut.webp"><img src="templates/02-coffee-walnut.webp" width="100%" alt="Coffee, Walnut, Copper foil"></a><br><b>2. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=walnut&amp;theme=coffee&amp;effect=none&amp;finish=copper-foil&amp;l=zh-TW">夜半手沖<br>The Late Pour</a></b><br>咖啡・胡桃木・燙銅<br><sub>Coffee · Walnut · Copper foil</sub></td>
<td width="33%" valign="top"><a href="templates/03-ocean-mother-of-pearl.webp"><img src="templates/03-ocean-mother-of-pearl.webp" width="100%" alt="Ocean, Mother of pearl, Underwater bubbles"></a><br><b>3. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=mother-of-pearl&amp;theme=ocean&amp;effect=underwater-bubbles&amp;finish=ink&amp;l=zh-TW">海龜不趕路<br>An Unhurried Turtle</a></b><br>海洋・珍珠母貝・水中氣泡<br><sub>Ocean · Mother of pearl · Underwater bubbles</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/04-art-deco-velvet.webp"><img src="templates/04-art-deco-velvet.webp" width="100%" alt="Art Deco, Velvet, Gold foil"></a><br><b>4. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=velvet&amp;theme=art-deco&amp;effect=none&amp;finish=gold-foil&amp;l=zh-TW">飛船繞過尖頂<br>Airship Past the Spire</a></b><br>裝飾藝術・絲絨・燙金<br><sub>Art Deco · Velvet · Gold foil</sub></td>
<td width="33%" valign="top"><a href="templates/05-japanese-zen-hammered-copper.webp"><img src="templates/05-japanese-zen-hammered-copper.webp" width="100%" alt="Japanese zen garden, Hammered copper, Cherry blossoms, Deboss"></a><br><b>5. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=hammered-copper&amp;theme=japanese-zen&amp;effect=sakura&amp;finish=deboss&amp;l=ja">掃過又落的楓<br>Leaves After Raking</a></b><br>日式禪庭・錘紋銅・櫻花・打凹<br><sub>Japanese zen garden · Hammered copper · Cherry blossoms · Deboss</sub></td>
<td width="33%" valign="top"><a href="templates/06-astronomy-velvet.webp"><img src="templates/06-astronomy-velvet.webp" width="100%" alt="Astronomy, Velvet, Fireflies, Gold foil"></a><br><b>6. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=velvet&amp;theme=astronomy&amp;effect=fireflies&amp;finish=gold-foil&amp;l=en">穹頂向星開<br>Dome Open to Stars</a></b><br>天文・絲絨・螢火蟲・燙金<br><sub>Astronomy · Velvet · Fireflies · Gold foil</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/07-cyberpunk-obsidian.webp"><img src="templates/07-cyberpunk-obsidian.webp" width="100%" alt="Cyberpunk, Obsidian"></a><br><b>7. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=obsidian&amp;theme=cyberpunk&amp;effect=none&amp;finish=ink&amp;l=zh-TW">霓虹雨巷<br>Raincoat Under Neon</a></b><br>賽博龐克・黑曜石<br><sub>Cyberpunk · Obsidian</sub></td>
<td width="33%" valign="top"><a href="templates/08-forest-walnut.webp"><img src="templates/08-forest-walnut.webp" width="100%" alt="Forest, Walnut, Fireflies, Gold foil"></a><br><b>8. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=walnut&amp;theme=forest&amp;effect=fireflies&amp;finish=gold-foil&amp;l=en">有鹿在聽<br>The Stag Listens</a></b><br>森林・胡桃木・螢火蟲・燙金<br><sub>Forest · Walnut · Fireflies · Gold foil</sub></td>
<td width="33%" valign="top"><a href="templates/09-coffee-kraft-paper.webp"><img src="templates/09-coffee-kraft-paper.webp" width="100%" alt="Coffee, Kraft paper, Butterflies"></a><br><b>9. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=kraft-paper&amp;theme=coffee&amp;effect=butterflies&amp;finish=ink&amp;l=es">夜半手沖<br>The Late Pour</a></b><br>咖啡・牛皮紙・蝴蝶<br><sub>Coffee · Kraft paper · Butterflies</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/10-astronomy-carbon-fiber.webp"><img src="templates/10-astronomy-carbon-fiber.webp" width="100%" alt="Astronomy, Carbon fiber, Planetary rings"></a><br><b>10. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=carbon-fiber&amp;theme=astronomy&amp;effect=orbital-rings&amp;finish=ink&amp;l=zh-TW">穹頂向星開<br>Dome Open to Stars</a></b><br>天文・碳纖維・行星環<br><sub>Astronomy · Carbon fiber · Planetary rings</sub></td>
<td width="33%" valign="top"><a href="templates/11-ocean-kevlar-weave.webp"><img src="templates/11-ocean-kevlar-weave.webp" width="100%" alt="Ocean, Kevlar weave, Comets"></a><br><b>11. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=kevlar-weave&amp;theme=ocean&amp;effect=comet-trails&amp;finish=ink&amp;l=en">海龜不趕路<br>An Unhurried Turtle</a></b><br>海洋・克維拉編織・彗星<br><sub>Ocean · Kevlar weave · Comets</sub></td>
<td width="33%" valign="top"><a href="templates/12-cyberpunk-holographic-foil.webp"><img src="templates/12-cyberpunk-holographic-foil.webp" width="100%" alt="Cyberpunk, Holographic foil, Data streams"></a><br><b>12. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=holographic-foil&amp;theme=cyberpunk&amp;effect=data-streams&amp;finish=ink&amp;l=fr">霓虹雨巷<br>Raincoat Under Neon</a></b><br>賽博龐克・雷射箔・資料流<br><sub>Cyberpunk · Holographic foil · Data streams</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/13-insurance-granite.webp"><img src="templates/13-insurance-granite.webp" width="100%" alt="Insurance, Granite, Rainbow prism"></a><br><b>13. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=granite&amp;theme=insurance&amp;effect=rainbow-prism&amp;finish=ink&amp;l=ko">傘下人家<br>The House Stays Dry</a></b><br>保險・花崗岩・彩虹稜鏡<br><sub>Insurance · Granite · Rainbow prism</sub></td>
<td width="33%" valign="top"><a href="templates/14-sailing-porcelain.webp"><img src="templates/14-sailing-porcelain.webp" width="100%" alt="Sailing, Blue-and-white porcelain, Sky lanterns"></a><br><b>14. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=porcelain&amp;theme=sailing&amp;effect=floating-lanterns&amp;finish=ink&amp;l=fr">側身迎風<br>Leaning on the Wind</a></b><br>帆船・青花瓷・天燈<br><sub>Sailing · Blue-and-white porcelain · Sky lanterns</sub></td>
<td width="33%" valign="top"><a href="templates/15-music-anodized-aluminum.webp"><img src="templates/15-music-anodized-aluminum.webp" width="100%" alt="Music, Anodized aluminum, Neon trails"></a><br><b>15. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=anodized-aluminum&amp;theme=music&amp;effect=neon-trails&amp;finish=ink&amp;l=zh-TW">彈一把晚霞<br>Sunset on Six Strings</a></b><br>音樂・陽極處理鋁・霓虹光軌<br><sub>Music · Anodized aluminum · Neon trails</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/16-music-paper-studio.webp"><img src="templates/16-music-paper-studio.webp" width="100%" alt="Music, Cotton letterpress paper"></a><br><b>16. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=paper-studio&amp;theme=music&amp;effect=none&amp;finish=ink&amp;l=en">彈一把晚霞<br>Sunset on Six Strings</a></b><br>音樂・活版純棉紙<br><sub>Music · Cotton letterpress paper</sub></td>
<td width="33%" valign="top"><a href="templates/17-education-blackened-steel.webp"><img src="templates/17-education-blackened-steel.webp" width="100%" alt="Education, Blackened steel"></a><br><b>17. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=blackened-steel&amp;theme=education&amp;effect=none&amp;finish=ink&amp;l=zh-TW">貓頭鷹的板書<br>Owl at the Blackboard</a></b><br>教育・染黑鋼<br><sub>Education · Blackened steel</sub></td>
<td width="33%" valign="top"><a href="templates/18-ai-robots-mirror-chrome.webp"><img src="templates/18-ai-robots-mirror-chrome.webp" width="100%" alt="AI robots, Mirror chrome"></a><br><b>18. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=mirror-chrome&amp;theme=ai-robots&amp;effect=none&amp;finish=ink&amp;l=zh-TW">一盞新芽<br>A Seedling, Lit</a></b><br>AI 機器人・鏡面鍍鉻<br><sub>AI robots · Mirror chrome</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/19-law-marble.webp"><img src="templates/19-law-marble.webp" width="100%" alt="Law, Marble, Silver foil"></a><br><b>19. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=marble&amp;theme=law&amp;effect=none&amp;finish=silver-foil&amp;l=de">持衡<br>An Even Hand</a></b><br>法律・大理石・燙銀<br><sub>Law · Marble · Silver foil</sub></td>
<td width="33%" valign="top"><a href="templates/20-fashion-silk.webp"><img src="templates/20-fashion-silk.webp" width="100%" alt="Fashion, Silk, Rose gold"></a><br><b>20. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=silk&amp;theme=fashion&amp;effect=none&amp;finish=rose-gold&amp;l=zh-TW">試衣鏡前的綠<br>The Emerald Fitting</a></b><br>時尚・絲綢・燙玫瑰金<br><sub>Fashion · Silk · Rose gold</sub></td>
<td width="33%" valign="top"><a href="templates/21-cycling-oak.webp"><img src="templates/21-cycling-oak.webp" width="100%" alt="Cycling, Oak, Autumn leaves, Deboss"></a><br><b>21. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=oak&amp;theme=cycling&amp;effect=autumn-leaves&amp;finish=deboss&amp;l=es">再一個彎<br>One More Bend</a></b><br>自行車・橡木・秋葉・打凹<br><sub>Cycling · Oak · Autumn leaves · Deboss</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/22-travel-brushed-titanium.webp"><img src="templates/22-travel-brushed-titanium.webp" width="100%" alt="Travel, Brushed titanium, Rain, Emboss"></a><br><b>22. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=brushed-titanium&amp;theme=travel&amp;effect=rain&amp;finish=emboss&amp;l=fr">熱氣球早班<br>Early Balloons</a></b><br>旅行・髮絲紋鈦・雨・打凸<br><sub>Travel · Brushed titanium · Rain · Emboss</sub></td>
<td width="33%" valign="top"><a href="templates/23-music-blackened-steel.webp"><img src="templates/23-music-blackened-steel.webp" width="100%" alt="Music, Blackened steel, Confetti, Silver foil"></a><br><b>23. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=blackened-steel&amp;theme=music&amp;effect=confetti&amp;finish=silver-foil&amp;l=de">彈一把晚霞<br>Sunset on Six Strings</a></b><br>音樂・染黑鋼・彩帶紙花・燙銀<br><sub>Music · Blackened steel · Confetti · Silver foil</sub></td>
<td width="33%" valign="top"><a href="templates/24-japanese-zen-marble.webp"><img src="templates/24-japanese-zen-marble.webp" width="100%" alt="Japanese zen garden, Marble, Mist"></a><br><b>24. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=marble&amp;theme=japanese-zen&amp;effect=mist&amp;finish=ink&amp;l=ja">掃過又落的楓<br>Leaves After Raking</a></b><br>日式禪庭・大理石・霧<br><sub>Japanese zen garden · Marble · Mist</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/25-pets-linen.webp"><img src="templates/25-pets-linen.webp" width="100%" alt="Pets, Linen, Floating feathers"></a><br><b>25. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=linen&amp;theme=pets&amp;effect=floating-feathers&amp;finish=ink&amp;l=en">貓狗同窗<br>Two at the Window</a></b><br>寵物・亞麻・飄落的羽毛<br><sub>Pets · Linen · Floating feathers</sub></td>
<td width="33%" valign="top"><a href="templates/26-accounting-natural-leather.webp"><img src="templates/26-accounting-natural-leather.webp" width="100%" alt="Accounting, Natural leather, Golden dust, Gold foil"></a><br><b>26. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=natural-leather&amp;theme=accounting&amp;effect=golden-dust&amp;finish=gold-foil&amp;l=de">每一分都到齊<br>To the Last Cent</a></b><br>會計・天然皮革・金粉・燙金<br><sub>Accounting · Natural leather · Golden dust · Gold foil</sub></td>
<td width="33%" valign="top"><a href="templates/27-science-lab-clear-acrylic.webp"><img src="templates/27-science-lab-clear-acrylic.webp" width="100%" alt="Science lab, Clear acrylic, Water droplets"></a><br><b>27. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=clear-acrylic&amp;theme=science-lab&amp;effect=water-droplets&amp;finish=ink&amp;l=ja">蒸氣下旋梯<br>A Staircase for Steam</a></b><br>科學實驗室・透明壓克力・水珠<br><sub>Science lab · Clear acrylic · Water droplets</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/28-software-soft-touch-black.webp"><img src="templates/28-software-soft-touch-black.webp" width="100%" alt="Software, Soft-touch black, Digital rain, Silver foil"></a><br><b>28. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=soft-touch-black&amp;theme=software&amp;effect=digital-rain&amp;finish=silver-foil&amp;l=en">游標未眠<br>Cursor, Still Awake</a></b><br>軟體・絲絨觸感黑・數位雨・燙銀<br><sub>Software · Soft-touch black · Digital rain · Silver foil</sub></td>
<td width="33%" valign="top"><a href="templates/29-ic-design-smoky-teal-glass.webp"><img src="templates/29-ic-design-smoky-teal-glass.webp" width="100%" alt="IC design, Smoky teal glass, Circuit pulses, Gold foil"></a><br><b>29. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=smoky-teal-glass&amp;theme=ic-design&amp;effect=circuit-pulses&amp;finish=gold-foil&amp;l=zh-TW">長在矽上的城<br>City Grown on Silicon</a></b><br>IC 設計・藍綠煙燻玻璃・電路脈衝・燙金<br><sub>IC design · Smoky teal glass · Circuit pulses · Gold foil</sub></td>
<td width="33%" valign="top"><a href="templates/30-industrial-pc-matte-plastic.webp"><img src="templates/30-industrial-pc-matte-plastic.webp" width="100%" alt="Industrial PC, Matte plastic, Scanlines"></a><br><b>30. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=matte-plastic&amp;theme=industrial-pc&amp;effect=scanlines&amp;finish=ink&amp;l=ko">波形如常<br>All Lines Steady</a></b><br>工業電腦・霧面塑膠・掃描線<br><sub>Industrial PC · Matte plastic · Scanlines</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/31-architecture-concrete.webp"><img src="templates/31-architecture-concrete.webp" width="100%" alt="Architecture, Exposed concrete, Light rays, Deboss"></a><br><b>31. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=concrete&amp;theme=architecture&amp;effect=light-rays&amp;finish=deboss&amp;l=fr">藍圖站起來<br>The Blueprint Stands Up</a></b><br>建築・清水模・光束・打凹<br><sub>Architecture · Exposed concrete · Light rays · Deboss</sub></td>
<td width="33%" valign="top"><a href="templates/32-mechanical-cad-anodized-aluminum.webp"><img src="templates/32-mechanical-cad-anodized-aluminum.webp" width="100%" alt="Mechanical CAD, Anodized aluminum, Laser beams, Silver foil"></a><br><b>32. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=anodized-aluminum&amp;theme=mechanical-cad&amp;effect=laser-sweep&amp;finish=silver-foil&amp;l=de">行星入座<br>Planets in Gear</a></b><br>CAD 機械設計・陽極處理鋁・雷射光束・燙銀<br><sub>Mechanical CAD · Anodized aluminum · Laser beams · Silver foil</sub></td>
<td width="33%" valign="top"><a href="templates/33-factory-automation-brass.webp"><img src="templates/33-factory-automation-brass.webp" width="100%" alt="Factory automation, Brass, Embers, Deboss"></a><br><b>33. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=brass&amp;theme=factory-automation&amp;effect=embers&amp;finish=deboss&amp;l=es">鐵臂繡花<br>A Stitch of Sparks</a></b><br>工廠自動化・黃銅・餘燼・打凹<br><sub>Factory automation · Brass · Embers · Deboss</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/34-medicine-frosted-glass.webp"><img src="templates/34-medicine-frosted-glass.webp" width="100%" alt="Medicine, Frosted glass, Floating particles"></a><br><b>34. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=frosted-glass&amp;theme=medicine&amp;effect=floating-particles&amp;finish=ink&amp;l=pt">心音安穩<br>A Heart Keeping Time</a></b><br>醫療・霧面玻璃・漂浮粒子<br><sub>Medicine · Frosted glass · Floating particles</sub></td>
<td width="33%" valign="top"><a href="templates/35-dentistry-silicone.webp"><img src="templates/35-dentistry-silicone.webp" width="100%" alt="Dentistry, Silicone, Snow crystals"></a><br><b>35. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=silicone&amp;theme=dentistry&amp;effect=tiny-snow-crystals&amp;finish=ink&amp;l=ko">薄荷與白瓷<br>Mint and Porcelain</a></b><br>牙科・矽膠・雪花結晶<br><sub>Dentistry · Silicone · Snow crystals</sub></td>
<td width="33%" valign="top"><a href="templates/36-pharmacy-recycled-paper.webp"><img src="templates/36-pharmacy-recycled-paper.webp" width="100%" alt="Pharmacy, Recycled paper, Magic motes, Copper foil"></a><br><b>36. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=recycled-paper&amp;theme=pharmacy&amp;effect=magic-motes&amp;finish=copper-foil&amp;l=fr">百草入缽<br>Green in the Mortar</a></b><br>藥局・再生紙・魔法光點・燙銅<br><sub>Pharmacy · Recycled paper · Magic motes · Copper foil</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/37-finance-brushed-gold.webp"><img src="templates/37-finance-brushed-gold.webp" width="100%" alt="Finance, Brushed gold, Glitter"></a><br><b>37. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=brushed-gold&amp;theme=finance&amp;effect=glitter&amp;finish=ink&amp;l=en">金庫裡的晨曦<br>Dawn in the Vault</a></b><br>金融・髮絲紋金・亮粉<br><sub>Finance · Brushed gold · Glitter</sub></td>
<td width="33%" valign="top"><a href="templates/38-investment-jade-resin.webp"><img src="templates/38-investment-jade-resin.webp" width="100%" alt="Investment, Jade resin, Silver shimmer, Gold foil"></a><br><b>38. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=jade-resin&amp;theme=investment&amp;effect=silver-shimmer&amp;finish=gold-foil&amp;l=zh-TW">十年樹木<br>The Patient Tree</a></b><br>投資・翡翠樹脂・銀色流光・燙金<br><sub>Investment · Jade resin · Silver shimmer · Gold foil</sub></td>
<td width="33%" valign="top"><a href="templates/39-education-cork.webp"><img src="templates/39-education-cork.webp" width="100%" alt="Education, Cork, Dandelion seeds"></a><br><b>39. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=cork&amp;theme=education&amp;effect=dandelion-seeds&amp;finish=ink&amp;l=es">貓頭鷹的板書<br>Owl at the Blackboard</a></b><br>教育・軟木・蒲公英種子<br><sub>Education · Cork · Dandelion seeds</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/40-consulting-obsidian.webp"><img src="templates/40-consulting-obsidian.webp" width="100%" alt="Consulting, Obsidian, Lightning, Gold foil"></a><br><b>40. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=obsidian&amp;theme=consulting&amp;effect=lightning-glow&amp;finish=gold-foil&amp;l=ja">白馬想三步<br>The Knight Considers</a></b><br>管理顧問・黑曜石・閃電・燙金<br><sub>Consulting · Obsidian · Lightning · Gold foil</sub></td>
<td width="33%" valign="top"><a href="templates/41-real-estate-sandstone.webp"><img src="templates/41-real-estate-sandstone.webp" width="100%" alt="Real estate, Sandstone, Snow, Emboss"></a><br><b>41. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=sandstone&amp;theme=real-estate&amp;effect=snow&amp;finish=emboss&amp;l=pt">開門見花<br>Blossom by the Door</a></b><br>房地產・砂岩・雪・打凸<br><sub>Real estate · Sandstone · Snow · Emboss</sub></td>
<td width="33%" valign="top"><a href="templates/42-photography-rubber.webp"><img src="templates/42-photography-rubber.webp" width="100%" alt="Photography, Rubber, Aurora, Rose gold"></a><br><b>42. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=rubber&amp;theme=photography&amp;effect=aurora&amp;finish=rose-gold&amp;l=fr">按下清晨<br>Iris at First Light</a></b><br>攝影・橡膠・極光・燙玫瑰金<br><sub>Photography · Rubber · Aurora · Rose gold</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/43-filmmaking-suede.webp"><img src="templates/43-filmmaking-suede.webp" width="100%" alt="Filmmaking, Suede, Smoke, Gold foil"></a><br><b>43. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=suede&amp;theme=filmmaking&amp;effect=smoke&amp;finish=gold-foil&amp;l=en">夜戲第一鏡<br>Night Shoot, Take One</a></b><br>電影製作・麂皮・煙・燙金<br><sub>Filmmaking · Suede · Smoke · Gold foil</sub></td>
<td width="33%" valign="top"><a href="templates/44-illustration-canvas.webp"><img src="templates/44-illustration-canvas.webp" width="100%" alt="Illustration, Canvas, Ink swirls"></a><br><b>44. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=canvas&amp;theme=illustration&amp;effect=ink-swirls&amp;finish=ink&amp;l=ja">鯨躍紙上<br>Whale Leaving the Page</a></b><br>插畫・帆布・墨水漩渦<br><sub>Illustration · Canvas · Ink swirls</sub></td>
<td width="33%" valign="top"><a href="templates/45-graphic-design-iridescent-glass.webp"><img src="templates/45-graphic-design-iridescent-glass.webp" width="100%" alt="Graphic design, Iridescent glass, Holographic sparks, Silver foil"></a><br><b>45. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=iridescent-glass&amp;theme=graphic-design&amp;effect=holographic-sparks&amp;finish=silver-foil&amp;l=de">錨點之間<br>And, in One Stroke</a></b><br>平面設計・虹彩玻璃・全像火花・燙銀<br><sub>Graphic design · Iridescent glass · Holographic sparks · Silver foil</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/46-interior-design-rattan.webp"><img src="templates/46-interior-design-rattan.webp" width="100%" alt="Interior design, Rattan, Magic motes, Deboss"></a><br><b>46. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=rattan&amp;theme=interior-design&amp;effect=magic-motes&amp;finish=deboss&amp;l=es">留座給午後<br>Afternoon Takes a Seat</a></b><br>室內設計・藤編・魔法光點・打凹<br><sub>Interior design · Rattan · Magic motes · Deboss</sub></td>
<td width="33%" valign="top"><a href="templates/47-ceramics-glazed-ceramic.webp"><img src="templates/47-ceramics-glazed-ceramic.webp" width="100%" alt="Ceramics, Glazed ceramic, Ocean ripples, Silver foil"></a><br><b>47. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=glazed-ceramic&amp;theme=ceramics&amp;effect=ocean-ripples&amp;finish=silver-foil&amp;l=ko">面海的陶輪<br>Clay Facing the Sea</a></b><br>陶藝・釉陶・海浪・燙銀<br><sub>Ceramics · Glazed ceramic · Ocean ripples · Silver foil</sub></td>
<td width="33%" valign="top"><a href="templates/48-craft-denim.webp"><img src="templates/48-craft-denim.webp" width="100%" alt="Craft, Denim, Maple leaves, Copper foil"></a><br><b>48. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=denim&amp;theme=craft&amp;effect=maple-leaves&amp;finish=copper-foil&amp;l=pt">織圍巾的兔子<br>A Hare Knits On</a></b><br>手工藝・丹寧・楓葉・燙銅<br><sub>Craft · Denim · Maple leaves · Copper foil</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/49-game-development-holographic-foil.webp"><img src="templates/49-game-development-holographic-foil.webp" width="100%" alt="Game development, Holographic foil, Pixel particles"></a><br><b>49. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=holographic-foil&amp;theme=game-development&amp;effect=pixel-particles&amp;finish=ink&amp;l=zh-TW">下一格是天空<br>Next Block, the Sky</a></b><br>遊戲開發・雷射箔・像素粒子<br><sub>Game development · Holographic foil · Pixel particles</sub></td>
<td width="33%" valign="top"><a href="templates/50-bakery-amber-resin.webp"><img src="templates/50-bakery-amber-resin.webp" width="100%" alt="Bakery, Amber resin, Soft bokeh"></a><br><b>50. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=amber-resin&amp;theme=bakery&amp;effect=soft-bokeh&amp;finish=ink&amp;l=ko">破曉出爐<br>First Loaves Out</a></b><br>烘焙・琥珀樹脂・柔焦散景<br><sub>Bakery · Amber resin · Soft bokeh</sub></td>
<td width="33%" valign="top"><a href="templates/51-chef-bamboo.webp"><img src="templates/51-chef-bamboo.webp" width="100%" alt="Chef, Bamboo, Flame"></a><br><b>51. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=bamboo&amp;theme=chef&amp;effect=flame&amp;finish=ink&amp;l=ja">火候<br>High Toss, Open Flame</a></b><br>主廚・竹材・火焰<br><sub>Chef · Bamboo · Flame</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/52-florist-rose-gold.webp"><img src="templates/52-florist-rose-gold.webp" width="100%" alt="Florist, Rose gold, Rose petals"></a><br><b>52. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=rose-gold&amp;theme=florist&amp;effect=rose-petals&amp;finish=ink&amp;l=fr">滿壺芍藥<br>A Jug of Peonies</a></b><br>花藝・玫瑰金・玫瑰花瓣<br><sub>Florist · Rose gold · Rose petals</sub></td>
<td width="33%" valign="top"><a href="templates/53-gardening-embossed-paper.webp"><img src="templates/53-gardening-embossed-paper.webp" width="100%" alt="Gardening, Embossed paper, Pollen, Emboss"></a><br><b>53. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=embossed-paper&amp;theme=gardening&amp;effect=pollen&amp;finish=emboss&amp;l=pt">知更鳥看園<br>Robin on Watch</a></b><br>園藝・壓紋紙・花粉・打凸<br><sub>Gardening · Embossed paper · Pollen · Emboss</sub></td>
<td width="33%" valign="top"><a href="templates/54-aviation-opal-glass.webp"><img src="templates/54-aviation-opal-glass.webp" width="100%" alt="Aviation, Opal glass, Drifting clouds"></a><br><b>54. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=opal-glass&amp;theme=aviation&amp;effect=cloud-drift&amp;finish=ink&amp;l=en">翼下雲海<br>Banking Into Evening</a></b><br>航空・乳白玻璃・流雲<br><sub>Aviation · Opal glass · Drifting clouds</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/55-climbing-ice-crystal.webp"><img src="templates/55-climbing-ice-crystal.webp" width="100%" alt="Climbing, Ice crystal, Waterfall mist, Silver foil"></a><br><b>55. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=ice-crystal&amp;theme=climbing&amp;effect=waterfall-mist&amp;finish=silver-foil&amp;l=de">指尖那座山<br>Chalk on Cold Rock</a></b><br>攀岩・冰晶・瀑布水霧・燙銀<br><sub>Climbing · Ice crystal · Waterfall mist · Silver foil</sub></td>
<td width="33%" valign="top"><a href="templates/56-dinosaurs-terracotta.webp"><img src="templates/56-dinosaurs-terracotta.webp" width="100%" alt="Dinosaurs, Terracotta, Volcanic eruption"></a><br><b>56. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=terracotta&amp;theme=dinosaurs&amp;effect=volcanic-eruption&amp;finish=ink&amp;l=es">白堊紀黃昏<br>Cretaceous Dusk</a></b><br>恐龍・赤陶・火山爆發<br><sub>Dinosaurs · Terracotta · Volcanic eruption</sub></td>
<td width="33%" valign="top"><a href="templates/57-space-station-carbon-fiber.webp"><img src="templates/57-space-station-carbon-fiber.webp" width="100%" alt="Space station, Carbon fiber, Galaxy dust, Silver foil"></a><br><b>57. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=carbon-fiber&amp;theme=space-station&amp;effect=galaxy-dust&amp;finish=silver-foil&amp;l=ja">泊在軌道上<br>Moored in Orbit</a></b><br>太空站・碳纖維・銀河星塵・燙銀<br><sub>Space station · Carbon fiber · Galaxy dust · Silver foil</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/58-retro-arcade-glitter-lacquer.webp"><img src="templates/58-retro-arcade-glitter-lacquer.webp" width="100%" alt="Retro arcade, Glitter lacquer, Floating cubes, Silver foil"></a><br><b>58. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=glitter-lacquer&amp;theme=retro-arcade&amp;effect=floating-cubes&amp;finish=silver-foil&amp;l=zh-TW">最後一枚代幣<br>The Last Token</a></b><br>復古街機・亮粉漆・漂浮方塊・燙銀<br><sub>Retro arcade · Glitter lacquer · Floating cubes · Silver foil</sub></td>
<td width="33%" valign="top"><a href="templates/59-origami-washi-paper.webp"><img src="templates/59-origami-washi-paper.webp" width="100%" alt="Origami, Washi paper, Lotus petals, Rose gold"></a><br><b>59. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=washi-paper&amp;theme=origami&amp;effect=lotus-petals&amp;finish=rose-gold&amp;l=zh-TW">摺痕裡的飛行<br>Flight in the Folds</a></b><br>摺紙・和紙・蓮花花瓣・燙玫瑰金<br><sub>Origami · Washi paper · Lotus petals · Rose gold</sub></td>
<td width="33%" valign="top"><a href="templates/60-forest-blackened-steel.webp"><img src="templates/60-forest-blackened-steel.webp" width="100%" alt="Forest, Blackened steel, Falling stars, Silver foil"></a><br><b>60. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=blackened-steel&amp;theme=forest&amp;effect=falling-stars&amp;finish=silver-foil&amp;l=ko">有鹿在聽<br>The Stag Listens</a></b><br>森林・染黑鋼・流星・燙銀<br><sub>Forest · Blackened steel · Falling stars · Silver foil</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="templates/73-red-core-obsidian.webp"><img src="templates/73-red-core-obsidian.webp" width="100%" alt="Red Core, Obsidian, Embers, Silver foil"></a><br><b>73. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=obsidian&amp;theme=red-core&amp;effect=embers&amp;finish=silver-foil&amp;strength=30&amp;l=zh-TW">赤核覺醒<br>Core Breach</a></b><br>赤核戰甲・黑曜石・餘燼・燙銀<br><sub>Red Core · Obsidian · Embers · Silver foil</sub></td>
<td width="33%" valign="top"><a href="templates/74-dust-rover-paper-studio.webp"><img src="templates/74-dust-rover-paper-studio.webp" width="100%" alt="Dust Rover, Cotton letterpress paper, Golden dust, Copper foil"></a><br><b>74. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=paper-studio&amp;theme=dust-rover&amp;effect=golden-dust&amp;finish=copper-foil&amp;strength=25&amp;l=zh-TW">荒原新芽<br>First Sprout</a></b><br>拾荒機器人・活版純棉紙・金粉・燙銅<br><sub>Dust Rover · Cotton letterpress paper · Golden dust · Copper foil</sub></td>
</tr>
</table>
<!-- templates:end -->

## 1. 交給你的 AI 助手

想請 AI 助手幫你架設自己的網站，可以把這段貼給已連接 GitHub 的程式助理，例如 Claude Code、Codex 或 Gemini。只想先試設計，請用[智能搭配](#智能搭配)。

> 請將 https://github.com/jaylooloomi/fork-card fork 到我確認過的 GitHub 帳號，若已有 fork 就沿用。只在我的 fork 工作。閱讀 README.md 與 skills/edit-business-card/SKILL.md，執行 `npm ci`、`npm run assets:list`，再根據我的職業與偏好推薦一款設計。
>
> 優先使用我提供的資料與授權的記憶。請提供可點選的表單讓我填寫姓名、職稱、場合、一件實際工作、風格偏好和選填的公開聯絡資料，等我確認。請展示正反面、所有預計公開的欄位、外觀、語言與連結。只使用經我確認可公開的資料，清除各語系範例、聯絡資料、專長及 `demoContact`。未知的選填欄位留白。確認 GitHub 帳號與 QR Code 指向我的 fork 或我指定的 HTTPS 網址。
>
> 等我核准再發布。執行測試與建置，只把我的 fork 部署到 GitHub Pages。上線前後都要解碼 QR Code 並核對可點擊連結。若使用預設目的地，確認能取得正反面合併的 1500 × 1800 PNG。請保留授權和出處，不要提交密鑰。最後回報正式網址、驗證結果與限制。

## 2. 自己動手

1. Fork 這個專案，再 clone **你自己的 fork**。需要 Node.js 22.12 以上。
2. 在[編輯畫面](#編輯自己的名片)寫好名片，把拿到的 `profile.json` 放進 fork；也可以照下表直接修改 [profile.json](profile.json)。
3. 在專案目錄依序執行下列指令，然後打開 Vite 顯示的本機網址。

```sh
npm ci
npm test
npm run build
npm run dev
```

4. 檢查正反兩面，掃描 QR，確認打開的是你要的網址。只 commit 願意公開的資料。
5. 在 fork 的 **Settings → Pages → Build and deployment → Source** 選 **GitHub Actions**，再執行 **Actions → Deploy business card → Run workflow**，或 push 到 `main`。發布後打開 Pages 給的網址，再掃一次 QR。
6. 之後要修改，請 AI 助手讀 [skills/edit-business-card/SKILL.md](skills/edit-business-card/SKILL.md)。

### profile.json 的欄位

| 欄位 | 說明 |
| --- | --- |
| `name`、`alternateName`、`title`、`company` | 名片正面 |
| `telephone`、`email`、`address` | 選填，印成純文字 |
| `headline`、`tagline`、`expertise` | 名片背面，專長最多三項 |
| `links` | 選填，每個項目包含 `label` 和 HTTPS 網址 `url` |
| `locale` | 預設語言：`zh-TW`、`en`、`ja`、`ko`、`de`、`fr`、`es`、`pt` |
| `localized` | 按語言覆寫姓名、職稱、公司、聯絡資料與背面文案 |
| `material`、`theme`、`effect` | 代號見[設定表](templates/README.md)或 `npm run assets:list` |
| `effectStrength` | 特效濃淡，0 到 100（預設 100） |
| `textFinish` | `ink`（預設）、`gold-foil`、`silver-foil`、`copper-foil`、`rose-gold`、`emboss`、`deboss`、`spot-uv` |
| `qrUrl` | 選填，指定 QR Code 的 HTTPS 網址。留空會開啟自己 fork 的分享名片頁。 |
| `githubOwner` | GitHub 個人頁連結使用的帳號。預設從建置環境或 GitHub Pages 網域取得。 |
| `demoContact` | 標示聯絡資料是虛構的，自己的名片請移除 |

**發布前請清除所有範例資料**，包括各語言的地址與 `demoContact`。專案隨附的 `profile.json` 仍使用原本的 AI 機器人。保留整份預設範例時，首次進站會顯示 #8 森林。在本機預覽時，可設定 `VITE_GITHUB_OWNER` 或填入 `githubOwner`，核對 GitHub 個人頁連結。

## 素材圖鑑

每張圖由左至右、由上至下閱讀。三張圖的**第 51 到 60 格**是科技企業系列。主題圖另外收錄第 61 號赤核戰甲、第 62 號拾荒機器人。這裡使用素材編號，整張名片則使用[搭配編號](#74-組現成搭配)。

**60 種材質：** 各有自己的紋理、反光和邊緣。

![60 種材質](src/assets/swatches/materials.webp)

**62 種主題：** 正面場景的局部，每個主題的背面另有一幅全景。

![62 種主題](src/assets/swatches/themes.webp)

**60 個特效選項。** 包括 59 種動態特效和「無特效」。

![60 種特效](src/assets/swatches/effects.webp)

每一件都有八種語言的標題，例如咖啡叫「夜半手沖 / The Late Pour」，內容在 `src/locales/works/`。美術規範見 [art direction](docs/ART-DIRECTION.md)。

## 開發

執行 `npm ci` 安裝依賴，使用 `npm run dev` 預覽。修改目錄後執行 `npm run agent:catalog`。更新美術素材後，先重建圖集與範本，再執行 `npm run agent:images`。完整指令與截圖流程見英文版 [Development](README.md#development) 和[素材工廠](docs/ASSET-FACTORY.md)。

## 限制

- 場景需要 WebGL2。裝置不支援時會改用平面預覽，並清楚標示。
- 顯示卡跟不上時，場景會先降低更新率，再降低解析度；文字和 QR 一直保持清晰。
- 223,200 種搭配沒有逐一看過。檢查過什麼、哪些還沒檢查（實體手機、Safari、Firefox、螢幕報讀），都寫在[驗證紀錄](docs/VERIFICATION.md)。

## 授權與出處

[ForkCard 授權條款](LICENSE)在 MIT 條文上加入出處標示及商用聯絡條款。

- **免費使用、引用、修改與分享。** 請保留著作權與授權聲明，在可見處註明來源 [ForkCard by jaylooloomi](https://github.com/jaylooloomi/fork-card)。GitHub 公開 fork 若已顯示上游來源，即符合出處標示要求。
- **替自己做名片永遠免費，** 印上公司名稱也一樣。
- **商用前請先聯絡開發者。** 可以開啟 [GitHub Issue](https://github.com/jaylooloomi/fork-card/issues)。商用包括販售、整合進付費產品或服務，或替組織的員工或客戶導入。

因為多了這兩項條款，它不是原版的 MIT 授權。內附的字型和套件依各自的授權。

作者：[Aster Forge](https://github.com/jaylooloomi)（GitHub 帳號 jaylooloomi）。
