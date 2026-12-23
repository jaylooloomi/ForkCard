# ForkCard

**Fork a card. Make it yours. Share it anywhere.**

ForkCard is an open-source, tactile digital business card for GitHub Pages. Real Three.js materials, miniature animated characters and rigid three-dimensional card flips bring a familiar 90:54 landscape business card to life. Fork it once, let your coding agent personalize it, then share one link or download both sides in one clean PNG image.

[Interactive demo](https://jaylooloomi.github.io/fork-card/) · [Save both sides](https://jaylooloomi.github.io/fork-card/?view=download) · [Showcase studio](https://jaylooloomi.github.io/fork-card/?view=showcase) · [Fork this project](https://github.com/jaylooloomi/fork-card/fork)

![The card page in Traditional Chinese: a titled card standing in the blurred world of its theme](docs/site-card.webp)

*Screenshot of the running site: cotton paper × AI robots. The name, company and contact details are fictional.*

## Highlights

- **A real card, not a portfolio:** landscape 90:54; rotates the complete card 90° to use a portrait phone display, while navigation remains upright and each exported card face stays landscape. Rigid, physical-style 3D card flip by click, drag, swipe, arrow keys or button. The card leans a little toward your pointer.
- **A miniature world behind every card:** each of the 50 themes is a lit, animated 3D set seen through a die-cut window, with its own depth, shadows, bloom and camera drift. The front stages one hero beside your details; the back is a different panorama. Devices without WebGL show an explicitly identified 2D fallback instead.
- **A page that belongs to the card:** the room around it is the theme's own world, far out of focus, and lends the page its light and colours. The look carries a literary title, set vertically in Chinese and Japanese, and a red seal, 方寸 (“a square inch”), signs it.
- **Make it yours:** 50 materials × 50 themes × 50 effects — 125,000 theoretical combinations. All fifty options of an axis lie on one filmstrip; run over it to open a frame, search it, or lay the whole film out. Resting on a theme already lights the room with it. Choosing shows it on the card; the previous rendering stays visible while the newest selection loads, and the selection is saved only after a successful render. Reset or retain selections on your device.
- **150 titles in eight languages:** every material, theme and effect has a title and a plain name, for example 夜半手沖 / The Late Pour for Coffee. Both can be searched. Edit them in `src/locales/works/`.
- **Share and keep:** scan the default QR to open a dedicated page showing one 1500 × 1800 PNG (front above back, each a full 1500 × 900 card). Download the combined image, long-press on iPhone, or use native sharing when supported. A confirmed HTTPS custom QR URL is optional.
- **Showcase studio:** use the currently applied front and back in four original photographic mockup scenes (Floating studio, Stacked cards, Handheld detail, Marble plinth). Your exact current card artwork is perspective-projected onto generated blank-card photography, preserving scene lighting and foreground objects; no AI redraws your name or details. Download one 1800 × 1200 PNG; the unstyled two-face QR download remains separate.
- **Eight languages:** Traditional Chinese, English, Japanese, Korean, German, French, Spanish and Portuguese. Translated public profile details can be authored per locale.
- **Simple hosting:** free static GitHub Pages deployment, no backend, no API key. Fits your own fork, not a central user database.

**繁體中文：** ForkCard 是可直接 Fork 的創意數位名片。名片本身維持橫式 90:54，直式手機自動旋轉整張名片 90°，50 種材質、50 種主題、50 種動態元素獨立搭配，全部排在一條膠卷上挑選；每一件都有自己的標題，網頁的背景就是名片主題的世界。掃描 QR 可開啟正反面上下拼合的一張 1500 × 1800 PNG，儲存到裝置。將下方提示詞交給你的 Agent，即可預填資料、預覽並確認後免費發布到自己的 GitHub Pages。

The 150 selectable catalog slots are individually implemented; not all 125,000 combinations have been tested on physical devices. See [catalog verification](docs/CATALOG-VERIFICATION.md) for the distinction between module verification and rendered acceptance.

## 1. Let your coding agent do the setup

Copy the following prompt into your coding agent (Codex, Claude Code, Gemini, etc.). No manual fork is necessary if your agent has GitHub access. Use either language.

**English**

> Please fork Aster Forge's https://github.com/jaylooloomi/fork-card into MY own GitHub account (reuse my existing verified fork if present; don't touch upstream). Verify my account and the fork relationship; ask only if ambiguous. Clone MY fork, install dependencies with npm ci, read README.md and skills/edit-business-card/SKILL.md, and configure a digital business card for me. Prefill my name, alternate name, title, company, locale, headline/tagline, confirmed public expertise (up to three short focus areas), and optional links using only available non-sensitive memory/context and my public profile; do not invent missing details or use private contact data. Leave unknown fields blank. Replace or remove every demo localized field and demo expertise; clear all demo telephone, email, address (including localized addresses) and demoContact, and populate contacts only if confirmed explicitly for public display; translate only confirmed details and use phonetic names only with confirmation. Run npm run assets:list, then choose a random actually supported material/theme by default (if only one, use it), with animated effect set to none unless I request another supported effect; honor my already-stated preferences. QR defaults to my deployed ForkCard download page (same fork path with ?view=download and compact selection/locale parameters), with a valid HTTPS custom override. The download page shows one combined 1500 × 1800 PNG containing both landscape faces and a separate verified GitHub profile link. Before local preview, set VITE_GITHUB_OWNER to my verified fork account handle (ensure no stale GITHUB_REPOSITORY_OWNER overrides it) or set githubOwner in profile.json to that verified handle; remove any stale demo githubOwner/qrUrl values. Never let the localhost demo owner substitute for my profile. A confirmed custom HTTPS qrUrl overrides the default. Run the app, preview both faces, decode the actual rendered QR and verify the clickable QR link against the expected destination, then present all proposed public fields, material/theme/effect, language, links and the verified QR destination. Ask only YES / NO / OTHER: YES approves this exact profile for publication; NO revises only incorrect fields; OTHER lets me customize. After confirmation, run tests/build and deploy only MY fork to GitHub Pages. Enable the GitHub Actions publishing source with authorization if necessary. Verify the resulting public URL opens, decode its actual QR and check its clickable link again against the approved destination; verify the default QR download page opens one 1500 × 1800 combined PNG, and correct any mismatch before reporting success. Reply with the link, what passed, and any limitations. Never commit secrets, make unrelated repos public, write upstream, or claim deployment without verification.

**繁體中文**

> 請幫我將 Aster Forge 的 https://github.com/jaylooloomi/fork-card Fork 到我自己的 GitHub 帳號（如果已經有確認過來源的 Fork，就重用；不要修改上游）。確認我的 GitHub 身分與 Fork 關係，不明確才詢問。Clone 我的 Fork、npm ci 安裝、閱讀 README.md 與 skills/edit-business-card/SKILL.md 並建立我的數位名片。先從你已有的非敏感記憶、對話脈絡與我的公開個人資料預填姓名、別名、公司、職稱、語言、專業標題／短句和可選連結；不知道就留空，不要猜測或填私人聯絡資料。務必替換或刪除所有示範語系欄位、電話、電子郵件、地址（包含各語系地址）和 demoContact；只有經本人明確同意公開的聯絡資訊才可填寫；翻譯已確認的資料，姓名音譯由我確認。沒有指定偏好時，先執行 npm run assets:list，再隨機選目前確實支援的材質與主題，動態效果預設無（none）（只有一組就用它），有已知偏好則優先採用。QR 預設連到我的 ForkCard 下載頁（同一個部署路徑加上 ?view=download 與必要的素材／語系參數），可指定有效的 HTTPS 自訂網址。下載頁提供正反面上下合併的一張 1500 × 1800 PNG 及獨立的 GitHub 個人首頁連結。本機預覽前，將 VITE_GITHUB_OWNER 設為已確認的我的 Fork 帳號（確認沒有舊的 GITHUB_REPOSITORY_OWNER 環境變數覆蓋它），或將 profile.json 的 githubOwner 設為已確認的帳號；移除舊的示範 githubOwner／qrUrl 值，不得使用 localhost 的示範帳號代替。已確認的自訂 HTTPS qrUrl 優先於預設網址。跑起來預覽正反面，實際解碼畫面上的 QR 並核對可點擊的 QR 連結是否都符合預期，再列出即將公開的所有資料、材質、主題、動態效果、語言、連結及已核對的 QR 目的地，只問我 YES / NO / OTHER；YES 確認公開這份資料，NO 只調整錯的欄位，OTHER 可自行指定。確認才執行測試與建置，只發布我自己的 Fork 到 GitHub Pages，必要時在授權下啟用 GitHub Actions 部署來源。確認實際網址可開啟，並再次解碼正式網站上的 QR、核對可點擊連結是否都符合已核准的目的地；若是預設 QR，也要確認下載頁正反面上下合併的一張 1500 × 1800 PNG 能開啟；若不符先修正再回覆成功。回覆連結、測試結果和限制。禁止提交密碼、改其他 repo、改上游或假稱已部署。 清除範例專業領域 expertise；如有確定可公開的專長，最多預填三項並一起讓我確認，亦請移除每種語系中的範例專長。

## 2. Manual setup

1. Fork this repo, then clone **your fork**.
2. Edit [profile.json](profile.json) with your public details; remove all demo personal data, including every entry in the localized map. The bundled company **Small Wonder Studio / 見微工作室** is a fictional identity. The printed phone `+1 415-555-0142` uses the reserved fictional number range, `hello@small-wonder.example` uses the reserved example domain, and all localized Weiguang Road addresses are invented; none represent functioning contact methods. The card art omits a visible sample label for a polished mockup; `demoContact: true` preserves this disclosure as accessibility metadata and in configuration. Remove all demo contact fields when forking. Optional `telephone`, `email`, `address` fields are plain printed text; `demoContact: true` marks a fictional sample. Supported fields: `name`, `alternateName`, `title`, `company`, `locale`, `headline`, `tagline`, `expertise` (optional list of up to three confirmed, public focus areas), `localized` (optional per-locale overrides of name, alternateName, title, company, headline, tagline, expertise and address), `links` (optional array of label + HTTPS URL), `material`, `theme`, `effect`, `githubOwner` (optional explicit profile username), `qrUrl` (optional HTTPS override). Blank qrUrl links to this fork’s own download page. The separate GitHub profile link derives its username from the verified owner, build context or host. Before local preview, set `VITE_GITHUB_OWNER` to your verified fork account handle (clear any stale `GITHUB_REPOSITORY_OWNER` override) or set `githubOwner` explicitly to that verified handle. Remove stale demo QR fields; a confirmed HTTPS `qrUrl` overrides the default. Locale IDs: zh-TW, en, ja, ko, de, fr, es, pt.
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

**50 themes** — details from the front windows; every theme has a second scene on the back.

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

The visual selector uses the three rendered atlases above; numbered labels and IDs match the supported catalog. Re-render them after changing a scene with `node scripts/qa/serve.mjs` in one terminal and `node --experimental-strip-types scripts/qa/swatches.mjs` in another. [Atlas manifest](src/assets/swatches/manifest.json).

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
- `scripts/prepare-site-assets.py` builds the blurred rooms, the window pictures and the title fonts in `src/assets/site/`. The fonts are cut down to the characters in use: run its `fonts` step after changing a title, or that character falls back to a system font (a test reports it). `scripts/prepare-card-fonts.py --cjk-only` does the same for the printed name on the card.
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
