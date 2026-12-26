<h1 align="center"><img src="src/assets/site/seal.svg" width="84" alt="方寸, the seal of ForkCard"><br>ForkCard 方寸</h1>

<p align="center">
  <b>What if your business card could show what you do?</b><br>
  ForkCard is a 3D digital business card maker built with Three.js. Choose a scene, write both sides in up to eight languages, and share a PNG or publish a QR-linked card on GitHub Pages. No backend or API key required.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-free%20with%20credit%20%C2%B7%20commercial%3A%20contact%20first-blue" alt="license: free with credit, contact the developer before commercial use"></a>
  <img src="https://img.shields.io/badge/version-0.2.0-informational" alt="version 0.2.0">
  <a href="https://github.com/jaylooloomi/fork-card/actions/workflows/pages.yml"><img src="https://github.com/jaylooloomi/fork-card/actions/workflows/pages.yml/badge.svg" alt="deployment status"></a>
  <a href="tests"><img src="https://img.shields.io/badge/tests-340%20passing-brightgreen" alt="340 tests passing"></a>
  <a href="#design-library"><img src="https://img.shields.io/badge/works-60%20%C3%97%2062%20%C3%97%2060-b3301e" alt="60 materials × 62 themes × 60 effects"></a>
  <img src="https://img.shields.io/badge/card%20languages-8-c98a2b" alt="eight card languages">
  <img src="https://img.shields.io/badge/Three.js-0.188-black" alt="Three.js 0.188">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/Vite-7.3-646CFF" alt="Vite 7.3">
  <img src="https://img.shields.io/badge/Node.js-22.12%2B-5FA04E" alt="Node.js 22.12 or newer">
  <a href="README.zh-TW.md"><img src="https://img.shields.io/badge/lang-繁體中文-green" alt="繁體中文"></a>
</p>

<p align="center"><a href="https://jaylooloomi.github.io/fork-card/?preview=1&amp;material=walnut&amp;theme=forest&amp;effect=fireflies&amp;finish=gold-foil&amp;strength=100&amp;l=en"><b>Try the forest card</b></a> · <a href="https://jaylooloomi.github.io/fork-card/?view=showcase&amp;l=en">Showroom</a> · <a href="https://jaylooloomi.github.io/fork-card/?view=download&amp;l=en">Share card</a> · <a href="https://github.com/jaylooloomi/fork-card/fork">Fork on GitHub</a></p>

**[ForkCard live demo](https://jaylooloomi.github.io/fork-card/)** · [Meet ForkCard](https://jaylooloomi.github.io/fork-card/welcome/) · [Illustrated guide](https://jaylooloomi.github.io/fork-card/guide/) · [Browse 74 templates](#74-ready-made-looks) · [Agent guide](https://jaylooloomi.github.io/fork-card/agent.md)

| What would you like to do? | Try it with a real card |
| --- | --- |
| [Make a 3D business card with Three.js](https://jaylooloomi.github.io/fork-card/guide/3d-business-card/) | Flip a kinetic sculpture and compare motion settings. |
| [Design a card with Claude or Codex](https://jaylooloomi.github.io/fork-card/guide/ai-business-card/) | Turn a software engineer’s brief into editable copy on both sides. |
| [Share a business card by QR code](https://jaylooloomi.github.io/fork-card/guide/qr-code-business-card/) | Link a coffee roaster’s card to the current tasting menu. |
| [Host a card on GitHub Pages](https://jaylooloomi.github.io/fork-card/guide/github-pages-business-card/) | Replace a sample profile and verify your published site. |

<p align="center"><a href="docs/media/fork-card-tour-en.mp4"><img src="docs/media/fork-card-tour-en.webp" width="900" alt="From the front of the card through editing, effect strength, the showroom and the two-sided download"></a><br><sub>▶ Watch the silent tour</sub></p>

<p align="center"><a href="docs/media/fork-card-flight.mp4"><img src="docs/media/fork-card-flight.webp" width="900" alt="Short film: an airliner flies low over an endless floor paved with finished business cards, its wake turns some of them over, and it climbs into the sunset beside the ForkCard title"></a><br><sub>▶ Click for the film (13 s, no sound) · An airliner over a floor paved with <a href="#74-ready-made-looks">ready-made looks</a></sub></p>

<p align="center"><img src="docs/site-card-en.webp" width="900" alt="A deer surrounded by fireflies on forest ecologist Annika Buchwald’s walnut card"><br><sub>Watch the fireflies around the deer. This is #8 Forest, the first-visit demo. Saved designs and direct links take priority. All sample identities are fictional.</sub></p>

**Do I need to fork it first?** You can edit a card, download a PNG and try Smart match on the demo. Fork the project when you want your own address and a QR code that opens your published card.

## Highlights

- **Turn it over.** Click or swipe the landscape card to move from an introduction to three things you can help with. On a portrait phone, the card rotates and the controls stay upright.
- **Pick a scene that tells your story.** A coffee roaster can start with [a pour-over on walnut](https://jaylooloomi.github.io/fork-card/#live?looks=2&lang=en). A software engineer might choose [a desk glowing after dark](https://jaylooloomi.github.io/fork-card/#live?looks=28&lang=en). Every theme has a different scene on the back.
- **Mix 60 materials, 62 themes and 60 effect options.** That makes 223,200 combinations before the eight print finishes. Choose **None** for a still effect layer or use a hint of motion.
- **Keep it understated.** Explore [12 technology templates](#for-technology-companies) with precise objects, quiet surfaces and subtle lighting.
- **An effect as strong as you like.** Choose an effect in Customize, then drag Strength or use the arrow keys in 1% steps. Set it to 0% to hide the effect.
- **Write on the card itself.** Choose *Edit text*, tap a line, type. Each of the eight languages has its own words, and the card changes as you write.
- **Eight languages, one layout.** Traditional Chinese, English, Japanese, Korean, German, French, Spanish and Portuguese. The card stays in place while the toolbar buttons fit the translated labels.
- **Start with a sample profile.** Each of the 62 themes comes with a fictional professional profile in all eight languages. Edit the one that feels closest to your work.
- **Take it with you.** Download a two-sided PNG or a [ZIP with four staged views](#showroom). The default QR code opens the Share card page on the published site.

## Smart match

**What would you tell a café owner at a coffee fair?** Give Claude or Codex that context and a concrete example of your work. Here’s a brief you can try.

> I’m Alex Lin, a coffee roaster at Morning Roast. I help independent cafés test new beans and fine-tune roast profiles through cupping. I like warm wood grain and prefer no motion.

<p align="center"><img src="docs/site-agent-result-en.webp" width="900" alt="Front and back of Alex Lin’s walnut business card with ink lettering, a pour-over kettle and a coffee bar"></p>

Compare the same fictional card on three materials, or open the live card and flip it over.

[Walnut](https://jaylooloomi.github.io/fork-card/#match?looks=2&lang=en&strength=0&finish=ink&effect=none&title=Coffee+Roaster&headline=A+roast+for+your+caf%C3%A9&tagline=I+fine-tune+each+roast+through+cupping.&area1=Sample+roasting&area2=Cupping&area3=Roast+profiling&card.name=Alex+Lin&card.company=Morning+Roast&card.email=alex%40example.org&card.telephone=%2B1+202-555-0145) · [Kraft paper](https://jaylooloomi.github.io/fork-card/#match?looks=2&lang=en&strength=0&finish=ink&effect=none&title=Coffee+Roaster&headline=A+roast+for+your+caf%C3%A9&tagline=I+fine-tune+each+roast+through+cupping.&area1=Sample+roasting&area2=Cupping&area3=Roast+profiling&material=kraft-paper&card.name=Alex+Lin&card.company=Morning+Roast&card.email=alex%40example.org&card.telephone=%2B1+202-555-0145) · [Linen](https://jaylooloomi.github.io/fork-card/#match?looks=2&lang=en&strength=0&finish=ink&effect=none&title=Coffee+Roaster&headline=A+roast+for+your+caf%C3%A9&tagline=I+fine-tune+each+roast+through+cupping.&area1=Sample+roasting&area2=Cupping&area3=Roast+profiling&material=linen&card.name=Alex+Lin&card.company=Morning+Roast&card.email=alex%40example.org&card.telephone=%2B1+202-555-0145) · [Flip the live card](https://jaylooloomi.github.io/fork-card/#live?looks=2&lang=en&strength=0&finish=ink&effect=none&title=Coffee+Roaster&headline=A+roast+for+your+caf%C3%A9&tagline=I+fine-tune+each+roast+through+cupping.&area1=Sample+roasting&area2=Cupping&area3=Roast+profiling&card.name=Alex+Lin&card.company=Morning+Roast&card.email=alex%40example.org&card.telephone=%2B1+202-555-0145)

### Make your own

1. [Open Smart match](https://jaylooloomi.github.io/fork-card/?preview=1&l=en#agent). Under **Ask AI first**, choose **Copy prompt** and paste it into your assistant.
2. **Answer in chat.** Fill in the interactive fields or reply to the table. Give your name, title, audience and one task. The other ten fields are optional. Prefer typing on the site? Use the [Advanced form](https://jaylooloomi.github.io/fork-card/?preview=1&l=en#brief) and copy the completed brief.
3. **Refine the card.** Ask for a change like “Keep the walnut, but make the headline about testing new beans.” Assistants with browser rendering and attachment support can show both faces in chat. Smart match favors ink lettering unless you request another finish.
4. **Open a preview** to edit either face. Choose **Use this design** to save it in this browser. Opening a link alone leaves your saved card untouched.

<p align="center"><img src="docs/site-agent-en.webp" width="900" alt="Smart match in English with Ask AI first selected and the Copy prompt button"></p>

**Share with care.** Anyone with a complete link can read the included name, contact details and QR destination. Leave out anything you want to keep private. ForkCard only copies the prompt and any answers you entered. You decide when to paste them into chat.

### For agents and developers

[Try the Claude and Codex example](https://jaylooloomi.github.io/fork-card/guide/#ai) for a software engineer visiting manufacturers. Follow it from a short brief to a two-sided proof.

The [static catalog](https://jaylooloomi.github.io/fork-card/api/v1/catalog.json) links to the [schema](https://jaylooloomi.github.io/fork-card/api/v1/schema.json) and 256 previews across 182 assets and 74 templates. Each template has two alternatives. No API key or JSON import is needed. Run the following in the card page after it loads.

```js
const spec = {
  looks: [2], lang: "en", strength: 0, finish: "ink", effect: "none",
  title: "Coffee Roaster", headline: "A roast for your café",
  tagline: "I fine-tune each roast through cupping.",
  area1: "Sample roasting", area2: "Cupping", area3: "Roast profiling"
}
const card = {
  name: "Alex Lin", company: "Morning Roast",
  email: "alex@example.org", telephone: "+1 202-555-0145"
}
const { front, back, review, alternatives, live } = await window.ForkCard.render(spec, card)
```

Use `await ForkCard.render(spec, card)` with approved fields. The result includes `review`, two `alternatives` with review links and `live`. Text defaults to ink. Use `ForkCard.link(spec, card)` for a complete preview URL or omit the second argument for a design link. Check `needsName` and `sampleFields` before attaching the `front` and `back` PNG data URLs as files. Named renders leave omitted company and contact details blank. An unnamed demo may show sample data. A [two-sided sample](https://jaylooloomi.github.io/fork-card/#proof?looks=2&lang=en&title=Coffee+Roaster) contains no private draft.

`ForkCard.preview(spec, localCard)` instead opens a complete local draft. Omitted private fields are blank. See the [agent index](https://jaylooloomi.github.io/fork-card/llms.txt) for the guide, API and example routes. The older `#claude` entry and `claude.json` still work.

## Write your own card

<p align="center"><img src="docs/site-edit-en.webp" width="900" alt="The English editor beside the front of the card, with the job title field active"><br><sub>Edit text: tap a line on the card or a field beside it. Every language has its own words.</sub></p>

1. Open the [demo](https://jaylooloomi.github.io/fork-card/?preview=1&material=walnut&theme=forest&effect=fireflies&finish=gold-foil&l=en) and choose **Edit text**. Start with your name, alternate name, role and company. Flip the card and add a headline, a short introduction and up to three skills.
2. Choose a language to edit its wording. Translations you have yet to write can borrow your first version. Phone, email, QR destination and the editor’s link are shared across languages.
3. Choose **Get profile.json** to export your design and wording. Check every language for sample names, contact details and skills before replacing the file in [your own fork](#2-manual-setup). Editing in the browser alone keeps the draft on that device.

<p align="center"><img src="docs/site-customize-en.webp" width="900" alt="Customize open with the strength slider on the left and effects along the bottom"><br><sub>Customize: the filmstrip of effects, with the slider that fades the chosen effect.</sub></p>

## For technology companies

Meeting a client at a chip fab? Start with a wafer, cool grey stock and a faint grid. Materials, themes and effects 51–60 were designed for technology companies and can be mixed with the rest of the library.

| | |
| --- | --- |
| **Materials** | Smooth white card, cool grey card, bead-blasted aluminum, graphite, white zirconia, silicon wafer, black circuit board, midnight glass, heat-sink fins, light guide panel |
| **Themes** | Flagship chip, semiconductor fab, data center, cloud platform, wireless network, precision assembly, electric car, quantum computer, headquarters, kinetic sculpture |
| **Effects** | Soft sheen, breathing glow, fine grid, signal waves, node network, edge light, dot matrix, gradient flow, spectrum lines, flowing lines |

The scenes are generic and show no brand. Add your own company name in the editor.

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

## Showroom

<p align="center"><img src="docs/site-photograph-en.webp" width="900" alt="The showroom with four scenes, language controls and a gallery of ready-made looks"><br><sub>The showroom opens on All looks. Filter by Tech firms, Business, Art &amp; design, Lifestyle or Explore.</sub></p>

Choose a look and language, then select **Download ZIP**. Your browser packages **Floating**, **Stacked**, **In hand** and **On marble** as four 1800 × 1200 PNGs. Selecting a scene changes only the preview. Each theme has a sample person, and your own edits stay with the card when you switch themes.

<p align="center"><img src="docs/site-save-en.webp" width="900" alt="The Share card page with the front above the back in one 1500 × 1800 image"><br><sub>Choose the language and share both sides in one PNG.</sub></p>

### Which sharing option should I use?

| What you want to send | What to choose |
| --- | --- |
| The exact card with your latest edits | **Download** saves both sides in one 1500 × 1800 PNG. **Share** sends the file on supported devices. |
| A card the recipient can flip | **Copy link** keeps the design and language. Local edits stay in your browser. A Smart match live link can also carry its public text. |
| A QR code that leads to your details | Publish your profile on your own fork. The default QR opens its Share card page. Set `qrUrl` to direct scans to another HTTPS page. |

## 74 ready-made looks

Browse all 74 templates below. Click a picture for a larger two-sided WebP preview, or a title to try the interactive card. The gallery covers every material, theme, effect and print finish. The showroom uses a quieter version of #13 Insurance with midnight glass and no effect.

Copy a row from the [settings table](templates/README.md) into `profile.json`, or ask your coding agent to use a template by number. Try #1 for the garden robot, #61–72 for the [technology series](#for-technology-companies), #73 for Red Core or #74 for Dust Rover.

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

## 1. Let your coding agent do the setup

Want an assistant to publish your own site? Give a coding agent with GitHub access the instructions below. To explore designs without publishing, use [Smart match](#smart-match). [繁體中文提示詞](README.zh-TW.md#1-交給你的-ai-助手)

> Fork https://github.com/jaylooloomi/fork-card into my verified GitHub account or reuse my existing fork. Work only in my fork. Read README.md and skills/edit-business-card/SKILL.md, run `npm ci` and `npm run assets:list`, and suggest a design that fits my work and preferences.
>
> Use my instructions and authorized context. Offer an editable form with my name, role, audience, one real task, preferences and optional public contact fields. Wait for my reply. Show me both faces, all proposed public fields, the appearance, languages and links. Use only confirmed public details. Remove all sample data, including localized addresses, expertise, contact details and `demoContact`. Leave optional unknowns blank. Check the GitHub owner and QR destination against my fork or my approved HTTPS override.
>
> Wait for my approval before publishing. Run tests and build, deploy only my fork to GitHub Pages and verify the live URL. Decode the rendered QR and check its clickable link before and after deployment. For the default destination, verify a combined 1500 × 1800 PNG. Keep the license and attribution, never commit secrets, and report the URL, results and limitations.

## 2. Manual setup

1. Fork this repository, then clone **your fork**. Node.js 22.12 or newer is required.
2. Write your card in the [editor](#write-your-own-card) and put the `profile.json` you get there into the fork, or edit [profile.json](profile.json) by hand with the fields below.
3. From the project directory, run the following commands and open the local URL printed by Vite.

```sh
npm ci
npm test
npm run build
npm run dev
```

4. Look at both faces, scan the QR code and check that it opens the address you expect. Commit only what you want to be public.
5. In the fork choose **Settings → Pages → Build and deployment → Source: GitHub Actions**, then run **Actions → Deploy business card → Run workflow** or push to `main`. Open the address Pages reports and scan the code once more.
6. For later changes ask your coding agent to read [skills/edit-business-card/SKILL.md](skills/edit-business-card/SKILL.md).

### Fields of profile.json

| Field | Meaning |
| --- | --- |
| `name`, `alternateName`, `title`, `company` | The front of the card |
| `telephone`, `email`, `address` | Optional, printed as plain text |
| `headline`, `tagline`, `expertise` | The back of the card, with up to three skills |
| `links` | Optional array of objects with `label` and HTTPS `url` |
| `locale` | Language shown first: `zh-TW`, `en`, `ja`, `ko`, `de`, `fr`, `es`, `pt` |
| `localized` | Language-specific overrides for names, job, company, contact details and back text |
| `material`, `theme`, `effect` | IDs from the [settings table](templates/README.md) or `npm run assets:list` |
| `effectStrength` | 0 to 100, how strong the effect is (default 100) |
| `textFinish` | `ink` (default), `gold-foil`, `silver-foil`, `copper-foil`, `rose-gold`, `emboss`, `deboss`, `spot-uv` |
| `qrUrl` | Optional HTTPS destination. Leave empty for the Share card page of your own fork. |
| `githubOwner` | Optional GitHub handle for the profile link. Defaults to the build owner or GitHub Pages host. |
| `demoContact` | Marks invented contact details; remove it from your card |

**Before publishing**, clear all demo fields, including localized addresses and `demoContact`. The sample profile in `profile.json` uses the original garden robot. A fresh visit to the unchanged demo opens #8 Forest instead. Set `VITE_GITHUB_OWNER` or `githubOwner` to preview your own GitHub profile locally.

## Design library

Read each sheet left to right and top to bottom. Items **51–60** on each sheet form the technology series. The theme sheet continues with **61 Red Core** and **62 Dust Rover**. These are asset numbers. The [template numbers](#74-ready-made-looks) identify complete designs.

**60 materials.** Each is a physical stock with its own relief, reflections and edge.

![60 materials](src/assets/swatches/materials.webp)

**62 themes.** Details from the front scenes, before they dissolve into the stock. Every theme has a second scene on the back.

![62 themes](src/assets/swatches/themes.webp)

**60 effect options.** Choose one of 59 animated effects, or select **None** to keep the effect layer still.

![60 effects](src/assets/swatches/effects.webp)

Every work has a title and a plain name in eight languages, for example 夜半手沖 / The Late Pour for Coffee; they are in `src/locales/works/`. The rules for look, light and readability are in the [art direction](docs/ART-DIRECTION.md).

## Development

```sh
npm ci
npm run dev
npm run assets:list
npm test
npm run build
```

- **Built with TypeScript, Vite and Three.js.** The site bundles its fonts and generates QR codes in the browser.
- **The page** is in `src/site/`, `src/site.css` and `src/card-face.css`, its words in `src/site-copy.ts` and `src/editor-copy.ts`.
- **New works** go into `src/assets/{materials,themes,effects}/<id>`; the [asset factory](docs/ASSET-FACTORY.md) has the contract and the commands for menu pictures, rooms and fonts.
- **Fonts and copy.** After changing sample people, run `python scripts/prepare-card-fonts.py --people-only`. For interface titles, use `python scripts/prepare-site-assets.py fonts <fontsource-dir>`. See the [font sources](src/assets/fonts/README.md).
- **The gallery above** is listed in `templates/templates.json`. With `node scripts/qa/serve.mjs` running, `node --experimental-strip-types scripts/qa/templates.mjs render tables` draws the pictures and writes the tables.
- **Showroom and screenshots.** With the same server running, run `node --experimental-strip-types scripts/qa/templates.mjs thumbs --jobs 1 --cpu` to rebuild the strip. Set `VITE_GITHUB_REPOSITORY` to `owner/repo` before starting the preview server to include the GitHub link. For each language (`en` and `zh-TW`), run `node scripts/qa/shots.mjs --lang en --cpu` to capture all six screens, then `node scripts/qa/tour.mjs --lang en` to encode the MP4 and animated WebP with FFmpeg. Replace `en` in both commands for Traditional Chinese.
- **Agent resources.** Run `npm run agent:catalog` after catalog changes. After changing artwork, refresh the sheets and templates, then run `npm run agent:images` with FFmpeg installed. [Preview a combination](https://jaylooloomi.github.io/fork-card/?preview=1&material=graphite&theme=flagship-chip&effect=soft-sheen&strength=60&l=en) without editing the profile.
- **Fonts:** Fraunces, DM Sans, Marcellus, Cactus Classical Serif, Shippori Mincho, Gowun Batang, WDXL Lubrifont and Noto CJK, all under the SIL Open Font License.

## Limits

- The scenes need WebGL2. Without it the page shows a two-dimensional preview and says so.
- If a graphics card cannot keep up, the scene slows down and then loses resolution. Text and the QR code stay sharp.
- Not all 223,200 combinations were looked at. What was checked, and what was not (physical phones, Safari, Firefox, screen readers), is in the [verification record](docs/VERIFICATION.md).

## License and credit

[ForkCard License](LICENSE) adds attribution and commercial-use terms to the MIT text.

- **Free to use, quote, modify and share with credit.** Keep the copyright and permission notices. Credit [ForkCard by jaylooloomi](https://github.com/jaylooloomi/fork-card) visibly. A public GitHub fork that shows the source satisfies the attribution condition.
- **Your own business card is always free,** also with your employer's name on it.
- **Contact the developer before commercial use** through [GitHub Issues](https://github.com/jaylooloomi/fork-card/issues). This includes sales, paid products or services, and rollouts for an organisation’s staff or customers.

Because of these two terms it is not the unmodified MIT License. Bundled fonts and packages keep their own licences.

Created by [Aster Forge](https://github.com/jaylooloomi) (jaylooloomi on GitHub).
