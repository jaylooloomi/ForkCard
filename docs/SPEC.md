# Vibe Business Cards — 首版規格

## Goal
Fork this repository, replace one profile/configuration file, enable GitHub Pages, and publish a personal creative business card in minutes; no back end or API keys.

## V0.1 — Paper Studio (selected design 02)
- Actual Three.js physically-based rendering: textured cotton/letterpress, raised layered paper contours, warm champagne foil; realistic edge thickness, light and shadows. Front: Ting-Hsuan Lin / 林婷璇, CTO, fictional Small Wonder Studio / 見微工作室. The mockup phone uses a reserved fictional number, email uses the .example domain, and localized street addresses are invented. All contacts are inert text with demoContact metadata, not real contact methods. Back: AI Agents miniature workers, QR Code, configurable links. Miniature robots walk and perform useful-looking tasks; decorative animation must not obscure card info or pretend to represent live AI operations.
- Swipe left/right flips the physical card front/back. Accessible alternate button and keyboard controls; touch, pointer, reduced motion, responsive portrait layout without horizontal overflow. Use a real 2D accessible fallback if WebGL is unavailable, not a blank page.
- Locale picker, with independent locale files: zh-TW, en, ja, ko, de, fr, es, pt. Preserve owner-entered names/organization; UI strings translated; no fabricated foreign company names.
- QR must encode a valid HTTPS URL, defaulting to https://github.com/<fork-owner> (not the upstream repo nor fork repo). An explicit configured URL overrides the default. Generate QR locally, no URL sent to external QR service. Also provide an accessible link. Detect fork owner robustly from the build/deploy context or an explicit profile override; do not hard-code the upstream owner for forks.
- The personal name, alternate name, title, company, optional links/QR override, selected material/theme, default locale are data fields, not hard-coded in the renderer. Add a friendly online edit/preview workflow or clear edit-in-GitHub JSON steps; publish after configuring Pages with GitHub Actions. Relative asset URLs work under /repository/.

## Architecture / assets (initial milestone)
- TypeScript + Vite + Three.js; material registry and theme registry independently loaded; profile schema and locales separate.
- 50 material concepts × 50 theme concepts = 2500 theoretical combinations. Not 2500 copies. First three material concepts retained: brushed titanium / cotton paper / smoky teal glass. One actual material/theme pairing (Paper Studio + AI robots) for first version. Catalog images are design reference only; do not imply all 100 assets or 2500 combinations function before implementation and testing.
- Use procedural meshes/textures or original/appropriately licensed assets. Keep asset sizes reasonable, dispose scene resources, no remote user data, no credentials. Template example profile should be clearly editable.

## Design references
- Anonymous replacement concept studies (not runtime screenshots): [01 titanium](01-titanium.webp), [02 Paper Studio — selected](02-paper-studio.webp), [03 crystal circuit](03-crystal-circuit.webp). The numbered source design boards remain unchanged.
- [50 materials](50-materials.png)
- [50 themes](50-themes.png)

## Acceptance
Build and unit tests. Real browser tests: swipe, keyboard flip, language switch in all eight locales, actual QR decode for default and custom URLs, mobile layout, reduced-motion, unsupported WebGL fallback, configuration of a different fictitious fork owner, asset paths under /fork-name/. Real WebGL screenshots must distinguish an actual render from fallback. The original cloud browser currently lacked WebGL; do not claim visual Three.js acceptance unless rendered in a supported browser. Verify Pages deployment if available and link it. No secrets or local-only files in the public repository.

## Third independent axis: motion elements
- [50 animated element concepts](50-animated-elements.png), including None, Fire, Snow, Rain, Sakura, Maple leaves, Particles, Underwater bubbles, Smoke and Volcanic eruption. Material × Theme × Effect = 50 × 50 × 50 = 125,000 theoretical pairings, not implemented pairings.
- V0.1: independently configure none (default), fire (decorative embers), rain, particles, sakura. Others are future resource concepts, not yet active. Respect reduced motion, limit particle count and never obscure text or QR.
- Agent quickstart: fork upstream into own account, clone, prefill only supported public facts, choose a random implemented material/theme if no preference, preview all public data, YES/NO/OTHER, publish own fork only. Use repo-local edit-business-card skill to revise later.
- Product/repository name: ForkCard.

## Asset factory extension
Current catalog: 180 selections (60 × 60 × 60), each a native module (effect 01, None, is intentionally empty). The visual standard is set in [ART-DIRECTION.md](ART-DIRECTION.md). See [CATALOG-VERIFICATION.md](CATALOG-VERIFICATION.md) and [ASSET-FACTORY.md](ASSET-FACTORY.md) and `src/assets/catalog.ts` for the exact 180 slots and isolated module contracts. `npm run assets:list` derives installed modules from actual folders; catalog entries without implementations remain planned. Separate typed factories make material/theme/effect independent; no profile edits by asset workers.

## The page around the card
- One page, four places to stand: the card, *customize*, *edit text*, and the languages. The card is never covered; when tools need room it moves aside. `?view=download` and `?view=showcase` share one layout with it.
- The page stands inside the theme's world, out of focus (`src/assets/site/rooms`); lamp, ink and shade colours are measured from it and must keep AA contrast. Only what can be used is sharp.
- Titles: on a wide page a column beside the card in all eight languages, ideographs and Hangul upright, Latin letters turned as on the spine of a book; on an upright page one line below the card. The language never moves or resizes anything (`scripts/qa/steady.mjs`). Every catalog entry has a title and a plain name in all eight languages (`src/locales/works`).
- Writing: *Edit text* moves the card aside and opens a sheet with the fields of the face that is up. A tap on a printed line focuses its field, and the field underlines its line. Every language has its own words; a line that was not written there borrows the words of the language in which the writing began, and the sheet says so; a line nobody wrote keeps the words of the profile. Drafts stay in this browser (`src/card-edits.ts`), never in an address. The sheet hands out a finished `profile.json`.
- Strength: a slider (0–100, steps of 5) under the filmstrip of effects fades the whole effect while it is dragged. `effectStrength` in the profile is the default; `strength` (page) and `s` (QR code) carry it in an address when it differs.
- The showroom and the save page have their own row of languages: the words on the card change in place, and the art is captured only once per look. The showroom also shows all ready-made looks, the technology series first.
- Choosing: four slots (material, theme, effect, print) and one filmstrip. Browsing never changes the card, choosing does, and nothing is stored before both faces have rendered.
- No requests to other servers, no additional WebGL context, no animation of layout properties, and every control works by keyboard, touch and with reduced motion.

## Current export and phone behavior
- The live card remains 90:54; portrait phones rotate the whole card 90° without rotating the controls. The default QR uses the current fork download route and selected catalog/locale values. Export is one lossless 1500 × 1800 PNG, front above back, retaining each original 1500 × 900 landscape face; one download and optional native share use the same file.
