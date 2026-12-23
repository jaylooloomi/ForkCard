# ForkCard

A tactile digital business card with a paper relief, miniature animated AI agents, and a scannable personal profile link — served as a lightweight static site, ready to customize in your own GitHub fork.

![Paper Studio concept: front and back](DOC/02-paper-studio.png)

*The image above is the approved design concept, not a runtime screenshot.* The default design is Paper Studio + AI robots. All 150 catalog slots are selectable (50 materials, 50 themes, 50 effects), verified locally by `npm test`, `npm run build` and `npm run assets:list`. Actual GPU/phone visual acceptance is separate; see [verification](DOC/CATALOG-VERIFICATION.md). [50 materials](DOC/50-materials.png), [50 themes](DOC/50-themes.png), and [50 optional animated elements](DOC/50-animated-elements.png) are independent concept boards (125,000 theoretical combinations, **not** individually verified combinations).

## 1. Let your coding agent do the setup

Copy the following prompt into your coding agent (Codex, Claude Code, Gemini, etc.). No manual fork is necessary if your agent has GitHub access. Use either language.

**English**

> Please fork Arthur Wang's https://github.com/jaylooloomi/fork-card into MY own GitHub account (reuse my existing verified fork if present; don't touch upstream). Verify my account and the fork relationship; ask only if ambiguous. Clone MY fork, install dependencies with npm ci, read README.md and skills/edit-business-card/SKILL.md, and configure a digital business card for me. Prefill my name, alternate name, title, company, locale, headline/tagline, confirmed public expertise (up to three short focus areas), and optional links using only available non-sensitive memory/context and my public profile; do not invent missing details or use private contact data. Leave unknown fields blank. Replace or remove every demo localized field and demo expertise; translate only confirmed details and use phonetic names only with confirmation. Run npm run assets:list, then choose a random actually supported material/theme by default (if only one, use it), with animated effect set to none unless I request another supported effect; honor my already-stated preferences. QR defaults to my GitHub profile, with a valid HTTPS custom URL option. Before local preview, set VITE_GITHUB_OWNER to my verified fork account handle (ensure no stale GITHUB_REPOSITORY_OWNER overrides it) or set githubOwner in profile.json to that verified handle; remove any stale demo githubOwner/qrUrl values. Never let the localhost demo owner substitute for my profile. A confirmed custom HTTPS qrUrl overrides the default. Run the app, preview both faces, decode the actual rendered QR and verify the clickable QR link against the expected destination, then present all proposed public fields, material/theme/effect, language, links and the verified QR destination. Ask only YES / NO / OTHER: YES approves this exact profile for publication; NO revises only incorrect fields; OTHER lets me customize. After confirmation, run tests/build and deploy only MY fork to GitHub Pages. Enable the GitHub Actions publishing source with authorization if necessary. Verify the resulting public URL opens, decode its actual QR and check its clickable link again against the approved destination; correct any mismatch before reporting success. Reply with the link, what passed, and any limitations. Never commit secrets, make unrelated repos public, write upstream, or claim deployment without verification.

**繁體中文**

> 請幫我將 Arthur Wang 的 https://github.com/jaylooloomi/fork-card Fork 到我自己的 GitHub 帳號（如果已經有確認過來源的 Fork，就重用；不要修改上游）。確認我的 GitHub 身分與 Fork 關係，不明確才詢問。Clone 我的 Fork、npm ci 安裝、閱讀 README.md 與 skills/edit-business-card/SKILL.md 並建立我的數位名片。先從你已有的非敏感記憶、對話脈絡與我的公開個人資料預填姓名、別名、公司、職稱、語言、專業標題／短句和可選連結；不知道就留空，不要猜測或填私人聯絡資料。務必替換或刪除所有示範語系欄位；翻譯已確認的資料，姓名音譯由我確認。沒有指定偏好時，先執行 npm run assets:list，再隨機選目前確實支援的材質與主題，動態效果預設無（none）（只有一組就用它），有已知偏好則優先採用。QR 預設連到我的 GitHub 個人首頁，也可改成有效的 HTTPS 網址。本機預覽前，將 VITE_GITHUB_OWNER 設為已確認的我的 Fork 帳號（確認沒有舊的 GITHUB_REPOSITORY_OWNER 環境變數覆蓋它），或將 profile.json 的 githubOwner 設為已確認的帳號；移除舊的示範 githubOwner／qrUrl 值，不得使用 localhost 的示範帳號代替。已確認的自訂 HTTPS qrUrl 優先於預設網址。跑起來預覽正反面，實際解碼畫面上的 QR 並核對可點擊的 QR 連結是否都符合預期，再列出即將公開的所有資料、材質、主題、動態效果、語言、連結及已核對的 QR 目的地，只問我 YES / NO / OTHER；YES 確認公開這份資料，NO 只調整錯的欄位，OTHER 可自行指定。確認才執行測試與建置，只發布我自己的 Fork 到 GitHub Pages，必要時在授權下啟用 GitHub Actions 部署來源。確認實際網址可開啟，並再次解碼正式網站上的 QR、核對可點擊連結是否都符合已核准的目的地；若不符先修正再回覆成功。回覆連結、測試結果和限制。禁止提交密碼、改其他 repo、改上游或假稱已部署。 清除範例專業領域 expertise；如有確定可公開的專長，最多預填三項並一起讓我確認，亦請移除每種語系中的範例專長。

## 2. Manual setup

1. Fork this repo, then clone **your fork**.
2. Edit [profile.json](profile.json) with your public details; remove all demo personal data, including every entry in the localized map. Supported fields: `name`, `alternateName`, `title`, `company`, `locale`, `headline`, `tagline`, `expertise` (optional list of up to three confirmed, public focus areas), `localized` (optional per-locale overrides of name, alternateName, title, company, headline, tagline and expertise), `links` (optional array of label + HTTPS URL), `material`, `theme`, `effect`, `githubOwner` (optional explicit profile username), `qrUrl` (optional HTTPS override). Empty QR fields let Pages infer your GitHub identity from build context or host. Before local preview, set `VITE_GITHUB_OWNER` to your verified fork account handle (clear any stale `GITHUB_REPOSITORY_OWNER` override) or set `githubOwner` explicitly to that verified handle. Remove stale demo QR fields; a confirmed HTTPS `qrUrl` overrides the default. Locale IDs: zh-TW, en, ja, ko, de, fr, es, pt.
3. Node.js 22+ required. In your own checkout:

```sh
npm ci
npm test
npm run dev
# or npm run build
# npm run preview
```

4. Confirm front/back, decode the actual rendered QR and check its clickable URL against your verified profile or approved HTTPS override; fix any mismatch before approval. Commit only approved public information to your fork. In the fork's **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**. Run **Actions → Deploy business card → Run workflow** ( or push your approved changes to main ). If Actions is disabled, enable only the fork's workflow. After deployment succeeds, open the exact URL reported by Pages and repeat both QR checks. If this fails, inspect workflow rather than assuming live deployment.
5. Later ask your coding agent to use [edit-business-card](skills/edit-business-card/SKILL.md) in your fork. The skill is a portable repository file; tell your agent to read it, rather than assuming global auto-installation.

## What's implemented
- A responsive landscape desktop layout and tall portrait mobile layout. On WebGL2, swiping bends a real subdivided paper surface from the edge; buttons and arrow keys use the same turn. No-WebGL devices get a curved CSS reveal; reduced motion avoids the animation.
- True Three.js scene: shaded paper fiber texture, metallic foil, bevelled paper cutouts and modeled miniature robot joints with animated poses; no baked concept image used in rendering. Browsers without WebGL2 display a labeled independent 2D SVG preview.
- Pause animation and respect reduced motion. Eight locale controls, with explicitly authored localized profile fields; other forks can provide verified translations or use their own fallback profile.
- Local QR creation: default points to the fork owner's GitHub **profile**, not the repository; HTTPS override wins. No external QR API.
- The original five effects remain accepted: `none` (default), `fire` (alias for `embers`), `rain`, `particles` (alias for `golden-dust`), `sakura`. All additional implemented effects are discovered by the asset loader and listed by `npm run assets:list`. Decorative Three.js effects stay at the card edge away from printed text/QR and respect reduced motion. The 2D fallback retains robot motion but not these Three.js effects.
- The defaults `paper-studio` and `ai-robots` plus separately discovered asset modules can be chosen in `profile.json`. The Appearance button previews all 50 materials, 50 themes and 50 effects on the card; on browsers with WebGL 2; otherwise the original 2D paper preview and an explicit availability notice are shown. Personal selections are saved only within the current browser and can be reset to profile defaults. They do not edit the repository or change a visitor's experience. Run `npm run assets:list` to see available vs planned IDs. New assets need only their own folder under `src/assets/{materials,themes,effects}/<id>`; see the [asset factory](DOC/ASSET-FACTORY.md).

## Development
- [Specification](DOC/SPEC.md)
- [Material board](DOC/50-materials.png)
- [Theme board](DOC/50-themes.png)
- [Animated elements board](DOC/50-animated-elements.png)
- Vite, TypeScript, Three.js, qrcode. No backend/API key. UI uses local assets and relative deployment paths. The original design concept is retained under DOC, separate from the runtime.
- See [verification record](DOC/VERIFICATION.md) for actual evidence and limitations.

Preview an installed combination without editing the profile: `?preview=1&material=brushed-titanium&theme=pets&effect=underwater-bubbles`. Uninstalled IDs fall back; a labeled 2D display is not a verified GPU preview.
