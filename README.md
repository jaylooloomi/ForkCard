# ForkCard

**Fork a card. Make it yours. Share it anywhere.**

ForkCard is an open-source, tactile digital business card for GitHub Pages. Real Three.js materials, miniature animated characters and rigid three-dimensional card flips bring a familiar 90:54 landscape business card to life. Fork it once, let your coding agent personalize it, then share one link or download both sides in one clean PNG image.

[Interactive demo](https://jaylooloomi.github.io/fork-card/) · [Save both sides](https://jaylooloomi.github.io/fork-card/?view=download) · [Showcase studio](https://jaylooloomi.github.io/fork-card/?view=showcase) · [Fork this project](https://github.com/jaylooloomi/fork-card/fork)

<p align="center"><a href="https://cdn.jsdelivr.net/gh/jaylooloomi/fork-card@main/docs/media/fork-card-intro-en.mp4"><img src="docs/media/fork-card-demo-en.gif" width="720" alt="Animated demo: the card leans toward the pointer and flips over, then the Customize film switches it to The Late Pour, a coffee look"></a><br><sub>▶ Click for the full video with music · <a href="https://cdn.jsdelivr.net/gh/jaylooloomi/fork-card@main/docs/media/fork-card-intro-zh-TW.mp4">看中文版影片</a></sub></p>

<p align="center"><a href="https://cdn.jsdelivr.net/gh/jaylooloomi/fork-card@main/docs/media/fork-card-flight.mp4"><img src="docs/media/fork-card-flight.webp" width="720" alt="Short film: an airliner flies low over an endless floor paved with finished business cards, its wake turns some of them over, and it climbs into the sunset beside the ForkCard title"></a><br><sub>▶ Click for the film (13 s, no sound) · The floor is paved with the <a href="#60-ready-made-looks--60-組現成搭配">60 ready-made looks</a> ・ 機翼下鋪滿的，就是下方 60 組現成搭配</sub></p>

![The card page in Traditional Chinese: a titled card standing in the blurred world of its theme](docs/site-card.webp)

*Screenshot of the running site: cotton paper × AI robots. The name, company and contact details are fictional.*

## Highlights

- **A real card, not a portfolio:** landscape 90:54; rotates the complete card 90° to use a portrait phone display, while navigation remains upright and each exported card face stays landscape. Rigid, physical-style 3D card flip by click, drag, swipe, arrow keys or button. The card leans a little toward your pointer.
- **A miniature world printed on every card:** each of the 50 themes is a lit, animated 3D set with its own depth, shadows, bloom and camera drift. It is printed straight on the stock, without a frame: walls and sky dissolve into bare paper, wood or metal, and the grain shows through the ink. The front stages one hero beside your details; the back is a different panorama. Devices without WebGL show an explicitly identified 2D fallback instead.
- **A page that belongs to the card:** the room around it is the theme's own world, far out of focus, and lends the page its light and colours. The look carries a literary title that runs down beside the card, and a red seal, 方寸 (“a square inch”), signs it.
- **Make it yours:** 50 materials × 50 themes × 50 effects — 125,000 theoretical combinations. All fifty options of an axis lie on one filmstrip; run over it to open a frame, search it, or lay the whole film out. Resting on a theme already lights the room with it. Choosing shows it on the card; the previous rendering stays visible while the newest selection loads, and the selection is saved only after a successful render. Reset or retain selections on your device.
- **150 titles in eight languages:** every material, theme and effect has a title and a plain name, for example 夜半手沖 / The Late Pour for Coffee. Both can be searched. Edit them in `src/locales/works/`.
- **Share and keep:** scan the default QR to open a dedicated page showing one 1500 × 1800 PNG (front above back, each a full 1500 × 900 card). Download the combined image, long-press on iPhone, or use native sharing when supported. A confirmed HTTPS custom QR URL is optional.
- **Showcase studio:** use the currently applied front and back in four original photographic mockup scenes (Floating studio, Stacked cards, Handheld detail, Marble plinth). Your exact current card artwork is perspective-projected onto generated blank-card photography, preserving scene lighting and foreground objects; no AI redraws your name or details. Download one 1800 × 1200 PNG; the unstyled two-face QR download remains separate.
- **Words that suit the picture:** the sample card belongs to somebody who would choose its picture. The sea turtle is the card of an ocean engineer, the tossed pan that of an executive chef. There are 50 invented people, each written in all eight languages (`src/assets/themes/*/person.json`). As soon as `profile.json` carries your name, only your own words are shown.
- **Eight languages:** Traditional Chinese, English, Japanese, Korean, German, French, Spanish and Portuguese. Changing the language changes the words and nothing else: every part of the page and of the card keeps its place and its size. Translated public profile details can be authored per locale.
- **Simple hosting:** free static GitHub Pages deployment, no backend, no API key. Fits your own fork, not a central user database.

**繁體中文：** ForkCard 是可直接 Fork 的創意數位名片。名片本身維持橫式 90:54，直式手機自動旋轉整張名片 90°，50 種材質、50 種主題、50 種動態元素獨立搭配，全部排在一條膠卷上挑選；每一件都有自己的標題，網頁的背景就是名片主題的世界。掃描 QR 可開啟正反面上下拼合的一張 1500 × 1800 PNG，儲存到裝置。將下方提示詞交給你的 Agent，即可預填資料、預覽並確認後免費發布到自己的 GitHub Pages。

The 150 selectable catalog slots are individually implemented; not all 125,000 combinations have been tested on physical devices. See [catalog verification](docs/CATALOG-VERIFICATION.md) for the distinction between module verification and rendered acceptance.

![Customize open on the cotton paper × AI robots card, with the filmstrip of themes below it](docs/site-customize.webp)

*Screenshot of the running site: Customize open on cotton paper × AI robots, with the filmstrip of themes below.*

![Photograph page: the front and back of the card photographed on a floating scene](docs/site-photograph.webp)

*Screenshot of the running site: the Photograph page, showing the card in the Floating scene.*

![Save card page: the front above the back as one 1500 × 1800 image](docs/site-save.webp)

*Screenshot of the running site: the Save card page, with both sides in one PNG.*

## 60 ready-made looks ・ 60 組現成搭配

Sixty combinations chosen by hand. Together they use every one of the 50 materials, 50 themes and 50 effects at least once, and all eight print finishes. Each picture is the image a visitor would download: front above back, in one of the eight languages. Click a picture to see it in full, click its title to open that card in the live demo, or scan the code printed on it.

To use one, copy its row from the [settings table](templates/README.md) into `profile.json`, or tell your coding agent “use template 12”.

六十組親手挑選的搭配，合起來把 50 種材質、50 種主題、50 種特效每一項都用上至少一次，也包含全部八種印刷。每張圖就是訪客會下載到的成品：正面在上、背面在下，並輪流使用八種語言。點圖片看大圖，點標題直接在網頁上打開那張名片，或掃描圖上的 QR。想套用時，把[設定表](templates/README.md)裡那一列填進 `profile.json`，或直接跟你的 AI 助手說「用第 12 組」。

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
<td width="33%" valign="top"><a href="templates/07-cyberpunk-mirror-chrome.webp"><img src="templates/07-cyberpunk-mirror-chrome.webp" width="100%" alt="Cyberpunk, Mirror chrome, Spot UV"></a><br><b>7. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=mirror-chrome&amp;theme=cyberpunk&amp;effect=none&amp;finish=spot-uv&amp;l=pt">霓虹雨巷<br>Raincoat Under Neon</a></b><br>賽博龐克・鏡面鍍鉻・局部上光<br><sub>Cyberpunk · Mirror chrome · Spot UV</sub></td>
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
<td width="33%" valign="top"><a href="templates/18-ai-robots-brushed-titanium.webp"><img src="templates/18-ai-robots-brushed-titanium.webp" width="100%" alt="AI robots, Brushed titanium"></a><br><b>18. <a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=brushed-titanium&amp;theme=ai-robots&amp;effect=none&amp;finish=ink&amp;l=zh-TW">一盞新芽<br>A Seedling, Lit</a></b><br>AI 機器人・髮絲紋鈦<br><sub>AI robots · Brushed titanium</sub></td>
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
</table>
<!-- templates:end -->

## 1. Let your coding agent do the setup

Copy the following prompt into your coding agent (Codex, Claude Code, Gemini, etc.). No manual fork is necessary if your agent has GitHub access. Use either language.

**English**

> Please fork Aster Forge's https://github.com/jaylooloomi/fork-card into MY own GitHub account (reuse my existing verified fork if present; don't touch upstream). Verify my account and the fork relationship; ask only if ambiguous. Clone MY fork, install dependencies with npm ci, read README.md and skills/edit-business-card/SKILL.md, and configure a digital business card for me. Prefill my name, alternate name, title, company, locale, headline/tagline, confirmed public expertise (up to three short focus areas), and optional links using only available non-sensitive memory/context and my public profile; do not invent missing details or use private contact data. Leave unknown fields blank. Replace or remove every demo localized field and demo expertise; clear all demo telephone, email, address (including localized addresses) and demoContact, and populate contacts only if confirmed explicitly for public display; translate only confirmed details and use phonetic names only with confirmation. Run npm run assets:list, then choose a random actually supported material/theme by default (if only one, use it), with animated effect set to none unless I request another supported effect; honor my already-stated preferences. QR defaults to my deployed ForkCard download page (same fork path with ?view=download and compact selection/locale parameters), with a valid HTTPS custom override. The download page shows one combined 1500 × 1800 PNG containing both landscape faces and a separate verified GitHub profile link. Before local preview, set VITE_GITHUB_OWNER to my verified fork account handle (ensure no stale GITHUB_REPOSITORY_OWNER overrides it) or set githubOwner in profile.json to that verified handle; remove any stale demo githubOwner/qrUrl values. Never let the localhost demo owner substitute for my profile. A confirmed custom HTTPS qrUrl overrides the default. Run the app, preview both faces, decode the actual rendered QR and verify the clickable QR link against the expected destination, then present all proposed public fields, material/theme/effect, language, links and the verified QR destination. Ask only YES / NO / OTHER: YES approves this exact profile for publication; NO revises only incorrect fields; OTHER lets me customize. After confirmation, run tests/build and deploy only MY fork to GitHub Pages. Enable the GitHub Actions publishing source with authorization if necessary. Verify the resulting public URL opens, decode its actual QR and check its clickable link again against the approved destination; verify the default QR download page opens one 1500 × 1800 combined PNG, and correct any mismatch before reporting success. Reply with the link, what passed, and any limitations. Never commit secrets, make unrelated repos public, write upstream, or claim deployment without verification.

**繁體中文**

> 請幫我將 Aster Forge 的 https://github.com/jaylooloomi/fork-card Fork 到我自己的 GitHub 帳號（如果已經有確認過來源的 Fork，就重用；不要修改上游）。確認我的 GitHub 身分與 Fork 關係，不明確才詢問。Clone 我的 Fork、npm ci 安裝、閱讀 README.md 與 skills/edit-business-card/SKILL.md 並建立我的數位名片。先從你已有的非敏感記憶、對話脈絡與我的公開個人資料預填姓名、別名、公司、職稱、語言、專業標題／短句和可選連結；不知道就留空，不要猜測或填私人聯絡資料。務必替換或刪除所有示範語系欄位、電話、電子郵件、地址（包含各語系地址）和 demoContact；只有經本人明確同意公開的聯絡資訊才可填寫；翻譯已確認的資料，姓名音譯由我確認。沒有指定偏好時，先執行 npm run assets:list，再隨機選目前確實支援的材質與主題，動態效果預設無（none）（只有一組就用它），有已知偏好則優先採用。QR 預設連到我的 ForkCard 下載頁（同一個部署路徑加上 ?view=download 與必要的素材／語系參數），可指定有效的 HTTPS 自訂網址。下載頁提供正反面上下合併的一張 1500 × 1800 PNG 及獨立的 GitHub 個人首頁連結。本機預覽前，將 VITE_GITHUB_OWNER 設為已確認的我的 Fork 帳號（確認沒有舊的 GITHUB_REPOSITORY_OWNER 環境變數覆蓋它），或將 profile.json 的 githubOwner 設為已確認的帳號；移除舊的示範 githubOwner／qrUrl 值，不得使用 localhost 的示範帳號代替。已確認的自訂 HTTPS qrUrl 優先於預設網址。跑起來預覽正反面，實際解碼畫面上的 QR 並核對可點擊的 QR 連結是否都符合預期，再列出即將公開的所有資料、材質、主題、動態效果、語言、連結及已核對的 QR 目的地，只問我 YES / NO / OTHER；YES 確認公開這份資料，NO 只調整錯的欄位，OTHER 可自行指定。確認才執行測試與建置，只發布我自己的 Fork 到 GitHub Pages，必要時在授權下啟用 GitHub Actions 部署來源。確認實際網址可開啟，並再次解碼正式網站上的 QR、核對可點擊連結是否都符合已核准的目的地；若是預設 QR，也要確認下載頁正反面上下合併的一張 1500 × 1800 PNG 能開啟；若不符先修正再回覆成功。回覆連結、測試結果和限制。禁止提交密碼、改其他 repo、改上游或假稱已部署。 清除範例專業領域 expertise；如有確定可公開的專長，最多預填三項並一起讓我確認，亦請移除每種語系中的範例專長。

## 2. Manual setup

1. Fork this repo, then clone **your fork**.
2. Edit [profile.json](profile.json) with your public details; remove all demo personal data, including every entry in the localized map. The bundled company **Small Wonder Studio / 見微工作室** is a fictional identity, and so are the 49 sample people of the other themes; they appear only while `name` is still `Linden Wren` and `demoContact` is `true`. The printed phone `+1 415-555-0142` uses the reserved fictional number range, `hello@small-wonder.example` uses the reserved example domain, and all localized Weiguang Road addresses are invented; none represent functioning contact methods. The card art omits a visible sample label for a polished mockup; `demoContact: true` preserves this disclosure as accessibility metadata and in configuration. Remove all demo contact fields when forking. Optional `telephone`, `email`, `address` fields are plain printed text; `demoContact: true` marks a fictional sample. Supported fields: `name`, `alternateName`, `title`, `company`, `locale`, `headline`, `tagline`, `expertise` (optional list of up to three confirmed, public focus areas), `localized` (optional per-locale overrides of name, alternateName, title, company, headline, tagline, expertise and address), `links` (optional array of label + HTTPS URL), `material`, `theme`, `effect`, `githubOwner` (optional explicit profile username), `qrUrl` (optional HTTPS override). Blank qrUrl links to this fork’s own download page. The separate GitHub profile link derives its username from the verified owner, build context or host. Before local preview, set `VITE_GITHUB_OWNER` to your verified fork account handle (clear any stale `GITHUB_REPOSITORY_OWNER` override) or set `githubOwner` explicitly to that verified handle. Remove stale demo QR fields; a confirmed HTTPS `qrUrl` overrides the default. Locale IDs: zh-TW, en, ja, ko, de, fr, es, pt.
3. Node.js 22+ required. In your own checkout:

```sh
npm ci
npm test
npm run dev
# or npm run build
# npm run preview
```

4. Confirm front/back, decode the actual rendered QR and check its clickable URL against the fork’s same-path download page or approved HTTPS override; fix any mismatch before approval. Commit only approved public information to your fork. In the fork's **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**. Run **Actions → Deploy business card → Run workflow** ( or push your approved changes to main ). If Actions is disabled, enable only the fork's workflow. After deployment succeeds, open the exact URL reported by Pages and repeat both QR checks. If this fails, inspect workflow rather than assuming live deployment.
5. Later ask your coding agent to use [edit-business-card](skills/edit-business-card/SKILL.md) in your fork. The skill is a portable repository file; tell your agent to read it, rather than assuming global auto-installation.

## Design library

These are the shipping scenes, rendered by the same code as the card. Read left to right, top to bottom, in catalog order.

**50 materials** — each one is a physical stock with its own relief, reflections and edge.

![50 materials](src/assets/swatches/materials.webp)

**50 themes** — details from the front scenes, before they dissolve into the stock; every theme has a second scene on the back.

![50 themes](src/assets/swatches/themes.webp)

**50 effects** — animated over the whole card and held back behind text and the QR code.

![50 effects](src/assets/swatches/effects.webp)

The look, lighting and readability rules are in the [art direction](docs/ART-DIRECTION.md).

### Original concepts

The design studies are retained in [docs](docs/). The three card concepts have been reworked with the public Aster Forge / 顧行舟 sample identity; these are concept images, not runtime screenshots.

| [Brushed titanium](docs/01-titanium.webp) | [Paper Studio](docs/02-paper-studio.webp) | [Crystal circuit](docs/03-crystal-circuit.webp) |
| --- | --- | --- |
| ![Titanium concept](docs/01-titanium.webp) | ![Paper concept](docs/02-paper-studio.webp) | ![Crystal concept](docs/03-crystal-circuit.webp) |

The original numbered design boards, which the scenes above were built from, remain unchanged:

| Material concepts | Theme concepts | Motion concepts |
| --- | --- | --- |
| [50 materials](docs/50-materials.png) | [50 themes](docs/50-themes.png) | [50 dynamic elements](docs/50-animated-elements.png) |

The visual selector uses the three rendered atlases above; numbered labels and IDs match the supported catalog. Re-render them after changing a scene with `node scripts/qa/serve.mjs` in one terminal and `node --experimental-strip-types scripts/qa/swatches.mjs` in another. [Atlas manifest](src/assets/swatches/manifest.json). The sixty looks are listed in `templates/templates.json`; `node --experimental-strip-types scripts/qa/templates.mjs render tables` draws their pictures again and rewrites both tables.

## Development

```sh
npm ci
npm run dev
npm run assets:list
npm test
npm run build
```

- Runtime: TypeScript, Vite, Three.js, locally generated QR codes; relative asset paths work on forked GitHub Pages.
- The page around the card is in `src/site/`, `src/site.css` (page) and `src/card-face.css` (card). Its words are in `src/site-copy.ts`.
- `scripts/prepare-site-assets.py` builds the blurred rooms, the pictures shown while a scene loads and the title fonts in `src/assets/site/`. The fonts are cut down to the characters in use: run its `fonts` step after changing a title, or that character falls back to a system font (a test reports it). `scripts/prepare-card-fonts.py --cjk-only` does the same for the printed name on the card.
- Fonts are bundled and need no font service: Marcellus, Cactus Classical Serif, Shippori Mincho, Gowun Batang and WDXL Lubrifont (outlines of the seal), all under the SIL Open Font License; the licences are in `src/assets/site/fonts/`.
- Add assets only in `src/assets/{materials,themes,effects}/<id>` using the shared [asset factory](docs/ASSET-FACTORY.md). The original aliases (`fire`, `particles`, `rain`, `sakura`, `none`) remain supported.
- Preview a combination without editing the profile: `?preview=1&material=brushed-titanium&theme=pets&effect=underwater-bubbles`. Browser preferences remain local to that device; opening the QR download URL uses the encoded public selection and language, not the visitor's stored preferences.
- Export route: `?view=download` uses the current fork path. It has only validated catalog-number and locale URL parameters, and renders original art and profile text into PNG; no toolbar/settings appear in the images.
- Accessibility: keyboard controls, visible selection, native touch scroll, reduced motion, pause, and 2D preview on unsupported devices.

## Verification and limits

The original default is Paper Studio × AI robots × none. Dynamic effects use a full-card overlay independent of theme artwork; a soft opacity mask keeps printed text and QR readable. Flame spreads across the lower edge, rain and snow across the face, and volcanic eruption retains a distinct emission shape with airborne effects. If a graphics card cannot keep up, the site lowers the refresh rate of the miniature world first and the drawing resolution second; text and the QR code always stay sharp. The independent 2D fallback does not render 3D effects. Three.js artwork and dynamic effects need WebGL2. If selected 3D art cannot render, the site explicitly labels an independent paper-and-robot SVG preview; the download page also labels fallback images rather than misrepresenting them as the chosen 3D design. Device-specific GPU performance, physical QR scans, and the iPhone Photos save workflow still require actual device testing. Native save/share availability depends on the browser.

Run the commands above after any changes. See the [specification](docs/SPEC.md), [catalog verification](docs/CATALOG-VERIFICATION.md) and [verification record](docs/VERIFICATION.md) for recorded evidence, component tests and limitations. A successful build is not evidence that every combination renders correctly on every device.

Created by [Aster Forge](https://github.com/jaylooloomi). ForkCard is designed to be customized in your own repository, and contributions should preserve the isolated asset contracts.

### Text print finish
Set optional `textFinish` in `profile.json` to `ink` (default), `gold-foil`, `silver-foil`, `copper-foil`, `rose-gold`, `emboss`, `deboss`, or `spot-uv`. The fourth slot under Customize previews these eight finishes independently of the 50 × 50 × 50 scene choices; changing the finish does not reload the 3D scene. Default download QR links include the chosen finish when it differs from the profile default. Local finish preferences reset with Customize → Reset.
