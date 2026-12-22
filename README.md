# ForkCard

A tactile digital business card with a paper relief, miniature animated AI agents, and a scannable personal profile link — served as a lightweight static site, ready to customize in your own GitHub fork.

![Paper Studio concept: front and back](DOC/02-paper-studio.png)

*The image above is the approved design concept, not a runtime screenshot.* V0.1 implements Paper Studio + AI robots. [50 materials](DOC/50-materials.png), [50 themes](DOC/50-themes.png), and [50 optional animated elements](DOC/50-animated-elements.png) are independent concept boards (125,000 theoretical combinations, **not** implemented combinations).

## 1. Let your coding agent do the setup

Copy the following prompt into your coding agent (Codex, Claude Code, Gemini, etc.). No manual fork is necessary if your agent has GitHub access. Use either language.

**English**

> Please fork Arthur Wang's https://github.com/jaylooloomi/ForkCard into MY own GitHub account (reuse my existing verified fork if present; don't touch upstream). Verify my account and the fork relationship; ask only if ambiguous. Clone MY fork, install dependencies with npm ci, read README.md and skills/edit-business-card/SKILL.md, and configure a digital business card for me. Prefill my name, alternate name, title, company, locale, headline/tagline, and optional links using only available non-sensitive memory/context and my public profile; do not invent missing details or use private contact data. Leave unknown fields blank. Replace or remove every demo localized field; translate only confirmed details and use phonetic names only with confirmation. Choose a random actually supported material/theme by default (if only one, use it), with animated effect set to none unless I request another supported effect; honor my already-stated preferences. QR defaults to my GitHub profile, with a valid HTTPS custom URL option. Run the app, preview both faces, and present all proposed public fields, material/theme/effect, language, links and QR destination. Ask only YES / NO / OTHER: YES approves this exact profile for publication; NO revises only incorrect fields; OTHER lets me customize. After confirmation, run tests/build and deploy only MY fork to GitHub Pages. Enable the GitHub Actions publishing source with authorization if necessary. Verify the resulting public URL opens, reply with the link, what passed, and any limitations. Never commit secrets, make unrelated repos public, write upstream, or claim deployment without verification.

**繁體中文**

> 請幫我將 Arthur Wang 的 https://github.com/jaylooloomi/ForkCard Fork 到我自己的 GitHub 帳號（如果已經有確認過來源的 Fork，就重用；不要修改上游）。確認我的 GitHub 身分與 Fork 關係，不明確才詢問。Clone 我的 Fork、npm ci 安裝、閱讀 README.md 與 skills/edit-business-card/SKILL.md 並建立我的數位名片。先從你已有的非敏感記憶、對話脈絡與我的公開個人資料預填姓名、別名、公司、職稱、語言、專業標題／短句和可選連結；不知道就留空，不要猜測或填私人聯絡資料。務必替換或刪除所有示範語系欄位；翻譯已確認的資料，姓名音譯由我確認。沒有指定偏好時，隨機選目前確實支援的材質與主題，動態效果預設無（none）（只有一組就用它），有已知偏好則優先採用。QR 預設連到我的 GitHub 個人首頁，也可改成有效的 HTTPS 網址。跑起來預覽正反面，列出即將公開的所有資料、材質、主題、動態效果、語言、連結及 QR 目的地，只問我 YES / NO / OTHER；YES 確認公開這份資料，NO 只調整錯的欄位，OTHER 可自行指定。確認才執行測試與建置，只發布我自己的 Fork 到 GitHub Pages，必要時在授權下啟用 GitHub Actions 部署來源。確認實際網址可開啟後，回覆連結、測試結果和限制。禁止提交密碼、改其他 repo、改上游或假稱已部署。

## 2. Manual setup

1. Fork this repo, then clone **your fork**.
2. Edit [profile.json](profile.json) with your public details; remove all demo personal data, including every entry in the localized map. Supported fields: `name`, `alternateName`, `title`, `company`, `locale`, `headline`, `tagline`, `localized` (optional per-locale overrides of name, alternateName, title, company, headline and tagline), `links` (optional array of label + HTTPS URL), `material`, `theme`, `effect`, `githubOwner` (optional explicit profile username), `qrUrl` (optional HTTPS override). Empty QR fields let Pages infer your GitHub identity from build context or host; for local test override set `VITE_GITHUB_OWNER` or use `githubOwner`. Locale IDs: zh-TW, en, ja, ko, de, fr, es, pt.
3. Node.js 22+ required. In your own checkout:

```sh
npm ci
npm test
npm run dev
# or npm run build
# npm run preview
```

4. Confirm front/back and QR destination, commit only approved public information to your fork. In the fork's **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**. Run **Actions → Deploy business card → Run workflow** ( or push your approved changes to main ). If Actions is disabled, enable only the fork's workflow. After deployment succeeds, open the exact URL reported by Pages. If this fails, inspect workflow rather than assuming live deployment.
5. Later ask your coding agent to use [edit-business-card](skills/edit-business-card/SKILL.md) in your fork. The skill is a portable repository file; tell your agent to read it, rather than assuming global auto-installation.

## What's implemented
- A responsive landscape desktop layout and tall portrait mobile layout. On WebGL2, swiping bends a real subdivided paper surface from the edge; buttons and arrow keys use the same turn. No-WebGL devices get a curved CSS reveal; reduced motion avoids the animation.
- True Three.js scene: shaded paper fiber texture, metallic foil, bevelled paper cutouts and modeled miniature robot joints with animated poses; no baked concept image used in rendering. Browsers without WebGL2 display a labeled independent 2D SVG preview.
- Pause animation and respect reduced motion. Eight locale controls, with explicitly authored localized profile fields; other forks can provide verified translations or use their own fallback profile.
- Local QR creation: default points to the fork owner's GitHub **profile**, not the repository; HTTPS override wins. No external QR API.
- Five independently configurable effect IDs: `none` (default), `fire` (stylized embers), `rain`, `particles` (gold dust), `sakura`. Decorative Three.js effects stay at the card edge away from printed text/QR and respect reduced motion. The 2D fallback retains robot motion but not these Three.js effects.
- One material `paper-studio` and one theme `ai-robots`; [registries](src/config.ts) separate configuration. More combinations will require new tested assets and renderer registrations.

## Development
- [Specification](DOC/SPEC.md)
- [Material board](DOC/50-materials.png)
- [Theme board](DOC/50-themes.png)
- [Animated elements board](DOC/50-animated-elements.png)
- Vite, TypeScript, Three.js, qrcode. No backend/API key. UI uses local assets and relative deployment paths. The original design concept is retained under DOC, separate from the runtime.
- See [verification record](DOC/VERIFICATION.md) for actual evidence and limitations.
