# Templates ・ 現成搭配

74 finished cards. The pictures are in the [main README](../README.md#74-ready-made-looks); this table has the values to copy. Numbers 61 to 72 are the series [for technology companies](../README.md#for-technology-companies).

74 組完成的名片。圖片在[中文 README](../README.zh-TW.md#74-組現成搭配)，這裡是可以直接照抄的設定值。第 61 到 72 組是[科技企業系列](../README.zh-TW.md#科技企業系列)。

Put the values into `profile.json`, for example template 61. `effectStrength` (0 to 100) may be left out, the effect then runs at full strength:

把這些值填進 `profile.json`，例如第 61 組。`effectStrength`（0 到 100）可以省略，省略就是全強度：

```json
"theme": "flagship-chip",
"material": "graphite",
"effect": "soft-sheen",
"effectStrength": 80,
"textFinish": "silver-foil"
```

The name, company and contact details on the pictures are fictional. The pictures are drawn by the same code as the card, never edited by hand: [templates.json](templates.json) is the list, and `scripts/qa/templates.mjs` renders it.

圖上的姓名、公司與聯絡資料都是虛構的。圖片由名片本身的程式輸出，沒有另外修圖；清單在 [templates.json](templates.json)，由 `scripts/qa/templates.mjs` 產生。

<!-- settings:start -->
| # | 主題 Theme | `theme` | `material` | `effect` | `effectStrength` | `textFinish` |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | [一盞新芽 / A Seedling, Lit](https://jaylooloomi.github.io/fork-card/?preview=1&material=paper-studio&theme=ai-robots&effect=none&finish=ink&l=zh-TW) | `ai-robots` | `paper-studio` | `none` |  | `ink` |
| 2 | [夜半手沖 / The Late Pour](https://jaylooloomi.github.io/fork-card/?preview=1&material=walnut&theme=coffee&effect=none&finish=copper-foil&l=zh-TW) | `coffee` | `walnut` | `none` |  | `copper-foil` |
| 3 | [海龜不趕路 / An Unhurried Turtle](https://jaylooloomi.github.io/fork-card/?preview=1&material=mother-of-pearl&theme=ocean&effect=underwater-bubbles&finish=ink&l=zh-TW) | `ocean` | `mother-of-pearl` | `underwater-bubbles` |  | `ink` |
| 4 | [飛船繞過尖頂 / Airship Past the Spire](https://jaylooloomi.github.io/fork-card/?preview=1&material=velvet&theme=art-deco&effect=none&finish=gold-foil&l=zh-TW) | `art-deco` | `velvet` | `none` |  | `gold-foil` |
| 5 | [掃過又落的楓 / Leaves After Raking](https://jaylooloomi.github.io/fork-card/?preview=1&material=hammered-copper&theme=japanese-zen&effect=sakura&finish=deboss&l=ja) | `japanese-zen` | `hammered-copper` | `sakura` |  | `deboss` |
| 6 | [穹頂向星開 / Dome Open to Stars](https://jaylooloomi.github.io/fork-card/?preview=1&material=velvet&theme=astronomy&effect=fireflies&finish=gold-foil&l=en) | `astronomy` | `velvet` | `fireflies` |  | `gold-foil` |
| 7 | [霓虹雨巷 / Raincoat Under Neon](https://jaylooloomi.github.io/fork-card/?preview=1&material=obsidian&theme=cyberpunk&effect=none&finish=ink&l=zh-TW) | `cyberpunk` | `obsidian` | `none` |  | `ink` |
| 8 | [有鹿在聽 / The Stag Listens](https://jaylooloomi.github.io/fork-card/?preview=1&material=walnut&theme=forest&effect=fireflies&finish=gold-foil&l=en) | `forest` | `walnut` | `fireflies` |  | `gold-foil` |
| 9 | [夜半手沖 / The Late Pour](https://jaylooloomi.github.io/fork-card/?preview=1&material=kraft-paper&theme=coffee&effect=butterflies&finish=ink&l=es) | `coffee` | `kraft-paper` | `butterflies` |  | `ink` |
| 10 | [穹頂向星開 / Dome Open to Stars](https://jaylooloomi.github.io/fork-card/?preview=1&material=carbon-fiber&theme=astronomy&effect=orbital-rings&finish=ink&l=zh-TW) | `astronomy` | `carbon-fiber` | `orbital-rings` |  | `ink` |
| 11 | [海龜不趕路 / An Unhurried Turtle](https://jaylooloomi.github.io/fork-card/?preview=1&material=kevlar-weave&theme=ocean&effect=comet-trails&finish=ink&l=en) | `ocean` | `kevlar-weave` | `comet-trails` |  | `ink` |
| 12 | [霓虹雨巷 / Raincoat Under Neon](https://jaylooloomi.github.io/fork-card/?preview=1&material=holographic-foil&theme=cyberpunk&effect=data-streams&finish=ink&l=fr) | `cyberpunk` | `holographic-foil` | `data-streams` |  | `ink` |
| 13 | [傘下人家 / The House Stays Dry](https://jaylooloomi.github.io/fork-card/?preview=1&material=granite&theme=insurance&effect=rainbow-prism&finish=ink&l=ko) | `insurance` | `granite` | `rainbow-prism` |  | `ink` |
| 14 | [側身迎風 / Leaning on the Wind](https://jaylooloomi.github.io/fork-card/?preview=1&material=porcelain&theme=sailing&effect=floating-lanterns&finish=ink&l=fr) | `sailing` | `porcelain` | `floating-lanterns` |  | `ink` |
| 15 | [彈一把晚霞 / Sunset on Six Strings](https://jaylooloomi.github.io/fork-card/?preview=1&material=anodized-aluminum&theme=music&effect=neon-trails&finish=ink&l=zh-TW) | `music` | `anodized-aluminum` | `neon-trails` |  | `ink` |
| 16 | [彈一把晚霞 / Sunset on Six Strings](https://jaylooloomi.github.io/fork-card/?preview=1&material=paper-studio&theme=music&effect=none&finish=ink&l=en) | `music` | `paper-studio` | `none` |  | `ink` |
| 17 | [貓頭鷹的板書 / Owl at the Blackboard](https://jaylooloomi.github.io/fork-card/?preview=1&material=blackened-steel&theme=education&effect=none&finish=ink&l=zh-TW) | `education` | `blackened-steel` | `none` |  | `ink` |
| 18 | [一盞新芽 / A Seedling, Lit](https://jaylooloomi.github.io/fork-card/?preview=1&material=mirror-chrome&theme=ai-robots&effect=none&finish=ink&l=zh-TW) | `ai-robots` | `mirror-chrome` | `none` |  | `ink` |
| 19 | [持衡 / An Even Hand](https://jaylooloomi.github.io/fork-card/?preview=1&material=marble&theme=law&effect=none&finish=silver-foil&l=de) | `law` | `marble` | `none` |  | `silver-foil` |
| 20 | [試衣鏡前的綠 / The Emerald Fitting](https://jaylooloomi.github.io/fork-card/?preview=1&material=silk&theme=fashion&effect=none&finish=rose-gold&l=zh-TW) | `fashion` | `silk` | `none` |  | `rose-gold` |
| 21 | [再一個彎 / One More Bend](https://jaylooloomi.github.io/fork-card/?preview=1&material=oak&theme=cycling&effect=autumn-leaves&finish=deboss&l=es) | `cycling` | `oak` | `autumn-leaves` |  | `deboss` |
| 22 | [熱氣球早班 / Early Balloons](https://jaylooloomi.github.io/fork-card/?preview=1&material=brushed-titanium&theme=travel&effect=rain&finish=emboss&l=fr) | `travel` | `brushed-titanium` | `rain` |  | `emboss` |
| 23 | [彈一把晚霞 / Sunset on Six Strings](https://jaylooloomi.github.io/fork-card/?preview=1&material=blackened-steel&theme=music&effect=confetti&finish=silver-foil&l=de) | `music` | `blackened-steel` | `confetti` |  | `silver-foil` |
| 24 | [掃過又落的楓 / Leaves After Raking](https://jaylooloomi.github.io/fork-card/?preview=1&material=marble&theme=japanese-zen&effect=mist&finish=ink&l=ja) | `japanese-zen` | `marble` | `mist` |  | `ink` |
| 25 | [貓狗同窗 / Two at the Window](https://jaylooloomi.github.io/fork-card/?preview=1&material=linen&theme=pets&effect=floating-feathers&finish=ink&l=en) | `pets` | `linen` | `floating-feathers` |  | `ink` |
| 26 | [每一分都到齊 / To the Last Cent](https://jaylooloomi.github.io/fork-card/?preview=1&material=natural-leather&theme=accounting&effect=golden-dust&finish=gold-foil&l=de) | `accounting` | `natural-leather` | `golden-dust` |  | `gold-foil` |
| 27 | [蒸氣下旋梯 / A Staircase for Steam](https://jaylooloomi.github.io/fork-card/?preview=1&material=clear-acrylic&theme=science-lab&effect=water-droplets&finish=ink&l=ja) | `science-lab` | `clear-acrylic` | `water-droplets` |  | `ink` |
| 28 | [游標未眠 / Cursor, Still Awake](https://jaylooloomi.github.io/fork-card/?preview=1&material=soft-touch-black&theme=software&effect=digital-rain&finish=silver-foil&l=en) | `software` | `soft-touch-black` | `digital-rain` |  | `silver-foil` |
| 29 | [長在矽上的城 / City Grown on Silicon](https://jaylooloomi.github.io/fork-card/?preview=1&material=smoky-teal-glass&theme=ic-design&effect=circuit-pulses&finish=gold-foil&l=zh-TW) | `ic-design` | `smoky-teal-glass` | `circuit-pulses` |  | `gold-foil` |
| 30 | [波形如常 / All Lines Steady](https://jaylooloomi.github.io/fork-card/?preview=1&material=matte-plastic&theme=industrial-pc&effect=scanlines&finish=ink&l=ko) | `industrial-pc` | `matte-plastic` | `scanlines` |  | `ink` |
| 31 | [藍圖站起來 / The Blueprint Stands Up](https://jaylooloomi.github.io/fork-card/?preview=1&material=concrete&theme=architecture&effect=light-rays&finish=deboss&l=fr) | `architecture` | `concrete` | `light-rays` |  | `deboss` |
| 32 | [行星入座 / Planets in Gear](https://jaylooloomi.github.io/fork-card/?preview=1&material=anodized-aluminum&theme=mechanical-cad&effect=laser-sweep&finish=silver-foil&l=de) | `mechanical-cad` | `anodized-aluminum` | `laser-sweep` |  | `silver-foil` |
| 33 | [鐵臂繡花 / A Stitch of Sparks](https://jaylooloomi.github.io/fork-card/?preview=1&material=brass&theme=factory-automation&effect=embers&finish=deboss&l=es) | `factory-automation` | `brass` | `embers` |  | `deboss` |
| 34 | [心音安穩 / A Heart Keeping Time](https://jaylooloomi.github.io/fork-card/?preview=1&material=frosted-glass&theme=medicine&effect=floating-particles&finish=ink&l=pt) | `medicine` | `frosted-glass` | `floating-particles` |  | `ink` |
| 35 | [薄荷與白瓷 / Mint and Porcelain](https://jaylooloomi.github.io/fork-card/?preview=1&material=silicone&theme=dentistry&effect=tiny-snow-crystals&finish=ink&l=ko) | `dentistry` | `silicone` | `tiny-snow-crystals` |  | `ink` |
| 36 | [百草入缽 / Green in the Mortar](https://jaylooloomi.github.io/fork-card/?preview=1&material=recycled-paper&theme=pharmacy&effect=magic-motes&finish=copper-foil&l=fr) | `pharmacy` | `recycled-paper` | `magic-motes` |  | `copper-foil` |
| 37 | [金庫裡的晨曦 / Dawn in the Vault](https://jaylooloomi.github.io/fork-card/?preview=1&material=brushed-gold&theme=finance&effect=glitter&finish=ink&l=en) | `finance` | `brushed-gold` | `glitter` |  | `ink` |
| 38 | [十年樹木 / The Patient Tree](https://jaylooloomi.github.io/fork-card/?preview=1&material=jade-resin&theme=investment&effect=silver-shimmer&finish=gold-foil&l=zh-TW) | `investment` | `jade-resin` | `silver-shimmer` |  | `gold-foil` |
| 39 | [貓頭鷹的板書 / Owl at the Blackboard](https://jaylooloomi.github.io/fork-card/?preview=1&material=cork&theme=education&effect=dandelion-seeds&finish=ink&l=es) | `education` | `cork` | `dandelion-seeds` |  | `ink` |
| 40 | [白馬想三步 / The Knight Considers](https://jaylooloomi.github.io/fork-card/?preview=1&material=obsidian&theme=consulting&effect=lightning-glow&finish=gold-foil&l=ja) | `consulting` | `obsidian` | `lightning-glow` |  | `gold-foil` |
| 41 | [開門見花 / Blossom by the Door](https://jaylooloomi.github.io/fork-card/?preview=1&material=sandstone&theme=real-estate&effect=snow&finish=emboss&l=pt) | `real-estate` | `sandstone` | `snow` |  | `emboss` |
| 42 | [按下清晨 / Iris at First Light](https://jaylooloomi.github.io/fork-card/?preview=1&material=rubber&theme=photography&effect=aurora&finish=rose-gold&l=fr) | `photography` | `rubber` | `aurora` |  | `rose-gold` |
| 43 | [夜戲第一鏡 / Night Shoot, Take One](https://jaylooloomi.github.io/fork-card/?preview=1&material=suede&theme=filmmaking&effect=smoke&finish=gold-foil&l=en) | `filmmaking` | `suede` | `smoke` |  | `gold-foil` |
| 44 | [鯨躍紙上 / Whale Leaving the Page](https://jaylooloomi.github.io/fork-card/?preview=1&material=canvas&theme=illustration&effect=ink-swirls&finish=ink&l=ja) | `illustration` | `canvas` | `ink-swirls` |  | `ink` |
| 45 | [錨點之間 / And, in One Stroke](https://jaylooloomi.github.io/fork-card/?preview=1&material=iridescent-glass&theme=graphic-design&effect=holographic-sparks&finish=silver-foil&l=de) | `graphic-design` | `iridescent-glass` | `holographic-sparks` |  | `silver-foil` |
| 46 | [留座給午後 / Afternoon Takes a Seat](https://jaylooloomi.github.io/fork-card/?preview=1&material=rattan&theme=interior-design&effect=magic-motes&finish=deboss&l=es) | `interior-design` | `rattan` | `magic-motes` |  | `deboss` |
| 47 | [面海的陶輪 / Clay Facing the Sea](https://jaylooloomi.github.io/fork-card/?preview=1&material=glazed-ceramic&theme=ceramics&effect=ocean-ripples&finish=silver-foil&l=ko) | `ceramics` | `glazed-ceramic` | `ocean-ripples` |  | `silver-foil` |
| 48 | [織圍巾的兔子 / A Hare Knits On](https://jaylooloomi.github.io/fork-card/?preview=1&material=denim&theme=craft&effect=maple-leaves&finish=copper-foil&l=pt) | `craft` | `denim` | `maple-leaves` |  | `copper-foil` |
| 49 | [下一格是天空 / Next Block, the Sky](https://jaylooloomi.github.io/fork-card/?preview=1&material=holographic-foil&theme=game-development&effect=pixel-particles&finish=ink&l=zh-TW) | `game-development` | `holographic-foil` | `pixel-particles` |  | `ink` |
| 50 | [破曉出爐 / First Loaves Out](https://jaylooloomi.github.io/fork-card/?preview=1&material=amber-resin&theme=bakery&effect=soft-bokeh&finish=ink&l=ko) | `bakery` | `amber-resin` | `soft-bokeh` |  | `ink` |
| 51 | [火候 / High Toss, Open Flame](https://jaylooloomi.github.io/fork-card/?preview=1&material=bamboo&theme=chef&effect=flame&finish=ink&l=ja) | `chef` | `bamboo` | `flame` |  | `ink` |
| 52 | [滿壺芍藥 / A Jug of Peonies](https://jaylooloomi.github.io/fork-card/?preview=1&material=rose-gold&theme=florist&effect=rose-petals&finish=ink&l=fr) | `florist` | `rose-gold` | `rose-petals` |  | `ink` |
| 53 | [知更鳥看園 / Robin on Watch](https://jaylooloomi.github.io/fork-card/?preview=1&material=embossed-paper&theme=gardening&effect=pollen&finish=emboss&l=pt) | `gardening` | `embossed-paper` | `pollen` |  | `emboss` |
| 54 | [翼下雲海 / Banking Into Evening](https://jaylooloomi.github.io/fork-card/?preview=1&material=opal-glass&theme=aviation&effect=cloud-drift&finish=ink&l=en) | `aviation` | `opal-glass` | `cloud-drift` |  | `ink` |
| 55 | [指尖那座山 / Chalk on Cold Rock](https://jaylooloomi.github.io/fork-card/?preview=1&material=ice-crystal&theme=climbing&effect=waterfall-mist&finish=silver-foil&l=de) | `climbing` | `ice-crystal` | `waterfall-mist` |  | `silver-foil` |
| 56 | [白堊紀黃昏 / Cretaceous Dusk](https://jaylooloomi.github.io/fork-card/?preview=1&material=terracotta&theme=dinosaurs&effect=volcanic-eruption&finish=ink&l=es) | `dinosaurs` | `terracotta` | `volcanic-eruption` |  | `ink` |
| 57 | [泊在軌道上 / Moored in Orbit](https://jaylooloomi.github.io/fork-card/?preview=1&material=carbon-fiber&theme=space-station&effect=galaxy-dust&finish=silver-foil&l=ja) | `space-station` | `carbon-fiber` | `galaxy-dust` |  | `silver-foil` |
| 58 | [最後一枚代幣 / The Last Token](https://jaylooloomi.github.io/fork-card/?preview=1&material=glitter-lacquer&theme=retro-arcade&effect=floating-cubes&finish=silver-foil&l=zh-TW) | `retro-arcade` | `glitter-lacquer` | `floating-cubes` |  | `silver-foil` |
| 59 | [摺痕裡的飛行 / Flight in the Folds](https://jaylooloomi.github.io/fork-card/?preview=1&material=washi-paper&theme=origami&effect=lotus-petals&finish=rose-gold&l=zh-TW) | `origami` | `washi-paper` | `lotus-petals` |  | `rose-gold` |
| 60 | [有鹿在聽 / The Stag Listens](https://jaylooloomi.github.io/fork-card/?preview=1&material=blackened-steel&theme=forest&effect=falling-stars&finish=silver-foil&l=ko) | `forest` | `blackened-steel` | `falling-stars` |  | `silver-foil` |
| 61 | [方寸千里 / Miles in an Inch](https://jaylooloomi.github.io/fork-card/?preview=1&material=graphite&theme=flagship-chip&effect=soft-sheen&finish=silver-foil&strength=80&l=zh-TW) | `flagship-chip` | `graphite` | `soft-sheen` | `80` | `silver-foil` |
| 62 | [一片鏡面的月 / A Mirror Like the Moon](https://jaylooloomi.github.io/fork-card/?preview=1&material=smooth-white&theme=semiconductor-fab&effect=fine-grid&finish=ink&strength=60&l=zh-TW) | `semiconductor-fab` | `smooth-white` | `fine-grid` | `60` | `ink` |
| 63 | [燈火長廊 / The Lit Corridor](https://jaylooloomi.github.io/fork-card/?preview=1&material=midnight-glass&theme=data-center&effect=spectrum-lines&finish=silver-foil&strength=70&l=en) | `data-center` | `midnight-glass` | `spectrum-lines` | `70` | `silver-foil` |
| 64 | [雲上有階梯 / Stairs Above the Clouds](https://jaylooloomi.github.io/fork-card/?preview=1&material=white-zirconia&theme=cloud-platform&effect=gradient-flow&finish=ink&strength=60&l=en) | `cloud-platform` | `white-zirconia` | `gradient-flow` | `60` | `ink` |
| 65 | [把話說到山後 / Heard Beyond the Hill](https://jaylooloomi.github.io/fork-card/?preview=1&material=cool-grey-board&theme=wireless-network&effect=signal-waves&finish=spot-uv&strength=70&l=ja) | `wireless-network` | `cool-grey-board` | `signal-waves` | `70` | `spot-uv` |
| 66 | [零件各就各位 / Every Part in Place](https://jaylooloomi.github.io/fork-card/?preview=1&material=bead-blasted-aluminum&theme=precision-assembly&effect=edge-light&finish=deboss&l=zh-TW) | `precision-assembly` | `bead-blasted-aluminum` | `edge-light` |  | `deboss` |
| 67 | [安靜地出發 / A Quiet Departure](https://jaylooloomi.github.io/fork-card/?preview=1&material=machined-fins&theme=electric-mobility&effect=wave-lines&finish=silver-foil&strength=70&l=de) | `electric-mobility` | `machined-fins` | `wave-lines` | `70` | `silver-foil` |
| 68 | [只差零點零一度 / Nearly Absolute Zero](https://jaylooloomi.github.io/fork-card/?preview=1&material=silicon-wafer&theme=quantum-computer&effect=dot-matrix&finish=copper-foil&strength=50&l=en) | `quantum-computer` | `silicon-wafer` | `dot-matrix` | `50` | `copper-foil` |
| 69 | [圓環裡的樹 / Trees Inside the Ring](https://jaylooloomi.github.io/fork-card/?preview=1&material=smooth-white&theme=headquarters&effect=none&finish=ink&l=en) | `headquarters` | `smooth-white` | `none` |  | `ink` |
| 70 | [懸著的一道浪 / A Wave, Suspended](https://jaylooloomi.github.io/fork-card/?preview=1&material=light-guide&theme=kinetic-sculpture&effect=breathing-glow&finish=emboss&strength=70&l=fr) | `kinetic-sculpture` | `light-guide` | `breathing-glow` | `70` | `emboss` |
| 71 | [長在矽上的城 / City Grown on Silicon](https://jaylooloomi.github.io/fork-card/?preview=1&material=circuit-board&theme=ic-design&effect=node-network&finish=gold-foil&strength=70&l=ko) | `ic-design` | `circuit-board` | `node-network` | `70` | `gold-foil` |
| 72 | [圓環裡的樹 / Trees Inside the Ring](https://jaylooloomi.github.io/fork-card/?preview=1&material=midnight-glass&theme=headquarters&effect=soft-sheen&finish=rose-gold&strength=60&l=es) | `headquarters` | `midnight-glass` | `soft-sheen` | `60` | `rose-gold` |
| 73 | [赤核覺醒 / Core Breach](https://jaylooloomi.github.io/fork-card/?preview=1&material=obsidian&theme=red-core&effect=embers&finish=silver-foil&strength=30&l=zh-TW) | `red-core` | `obsidian` | `embers` | `30` | `silver-foil` |
| 74 | [荒原新芽 / First Sprout](https://jaylooloomi.github.io/fork-card/?preview=1&material=paper-studio&theme=dust-rover&effect=golden-dust&finish=copper-foil&strength=25&l=zh-TW) | `dust-rover` | `paper-studio` | `golden-dust` | `25` | `copper-foil` |
<!-- settings:end -->
