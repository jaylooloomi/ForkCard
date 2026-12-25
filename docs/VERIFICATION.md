# Verification record

## Robot themes · 2026-12-25

- The original garden robot remains at #1 and the welcome card remains #8. Red Core (#73) and Dust Rover (#74) bring the catalog to 62 themes and 74 presets.
- Both faces were rendered with software WebGL. The exported preview QR codes decoded to the two new theme IDs with their intended finish, language and effect intensity. The animation tests cover mobile and desktop detail levels, deterministic motion, reduced motion, resource disposal and geometry budgets.
- The art review covered the two preset combinations. The catalog now supports 223,200 combinations in total.

## Technology series and editable cards · 2026-12-24

- The catalogue contains 60 materials, 60 themes and 60 effects. The 12 technology presets bring the showroom to 72 combinations. The gallery QR codes were decoded from all 72 WebP files and checked against their expected download URLs, including language, finish and strength.
- Chrome with software WebGL passed the editor, strength and showroom scenarios in `scripts/qa/use.mjs`. These cover editing, language-specific drafts, reset and undo, keyboard adjustment from 62% to 70%, reload, and reprinting the picture after changing language or look.
- The layout check compared 7,667 boxes across eight languages. The five README views are browser captures. The language checks cover layout and field coverage, with no independent native-speaker review of every translation.
- The automated checks do not establish performance on physical mobile GPUs or accessibility with a screen reader. Safari, Firefox and the full set of 216,000 combinations remain unverified.

## V0.1 verification record (historical)

- `npm test`: seven tests passed, including default fork-owner and custom QR decoding, safe HTTPS links, language coverage, swipe direction/threshold, supported material/theme and effect defaults.
- `npm run build`: TypeScript and Vite production bundle completed successfully. Assets are relative for GitHub Pages project paths.
- 3D robots, lighting, paper relief and effects are actual Three.js scene geometry and animation, not the design image as a page background. The non-WebGL fallback uses independently authored SVG and clearly labels itself as a 2D preview.
- Visual 1:1 comparison and live 3D animation are **not yet accepted**: the cloud browser cannot be assumed to have a working WebGL context. Local preview connection could not be established during this verification. Responsive/gesture source checks and unit tests are not a replacement for real GPU/device testing.
- Public Pages deployment still requires repository Pages source configuration and a successful workflow. Verify the actual URL before calling it live.
- Only Paper Studio + AI robot theme are implemented in V0.1. Optional effects: none, fire, rain, particles, sakura; effects are intentionally omitted from the 2D fallback. The conceptual material/theme catalog is not a set of implemented renderers.

## Portrait and paper-curl revision

- Mobile card: portrait 76svh and 94vw, typography above dedicated artwork, QR panel in reserved blank space. Full-resolution QR bitmap defaults decode at simulated 60, 70 and 148px output widths.
- WebGL turn: transient 54×12 subdivided Three.js plane, moving diagonal cylindrical fold, recalculated normals, captured live card faces. Horizontal drag controls deformation; incomplete gestures return to the anchored face. Reduced-motion switches immediately. WebGL-disabled preview uses a CSS curved-edge reveal rather than rigid rotation.
- Added original joint plates, chest inset, ear rings, layered edge, multiscale cotton fibers. Eight explicitly localized personal profiles (names, company, position, headline and tagline).
- Automated tests and production build pass. Browser/GPU visual fidelity and live physical-device QA still required; this is not 1:1 visual acceptance.

## Redesign of the works, the page and the gallery (2026-12-24)

- **What changed:** all 50 materials, 50 themes and 50 effects were made anew, the page around the card was redesigned, every work has a title in eight languages, and [templates/](../templates/README.md) holds 60 ready-made looks.
- **Automatic checks:** strict type check, the whole test suite and the production build pass. The suite also passes in a copy outside this repository with a different, minimal profile, so a fork is not tied to the demo identity.
- **Looked at:** every work on contact sheets of the running renderer, both faces; all 60 template pictures one by one; the page in Chrome from 320 to 2560 px wide and in all eight languages.
- **QR codes:** all 60 template pictures were decoded and each leads to its own look.
- **Page text:** 3,600 samples over all 50 rooms reach at least 5.7:1 contrast for small text. The text on the card is checked separately for every finish on every stock.
- **Not verified:** physical phones and tablets (everything ran in Chrome's device emulation), Safari and Firefox, a real screen reader, printing. The 125,000 combinations were not each looked at.
- **Known limits:** choosing a new look can hold the page for a moment while its two faces are built, most of all on a weak graphics chip. The picture quality steps down by itself when frames become slow. On dark stock the QR code is light on dark, which a few old scanner apps cannot read. Some effects pass in front of the scene on the back.

## One layout for all languages, and fitting people (2026-12-24)

- **What changed:** the pictures are printed straight on the stock without a frame; changing the language moves nothing; each theme shows a sample person who suits its picture; 16 theme pictures were repaired; the drifting clouds part in front of the picture.
- **Stillness:** `scripts/qa/steady.mjs` switches every view through all eight languages and compares the place and size of every box: about 3,000 boxes in ten window sizes from 320 × 568 to 2560 × 1440, with the default look and with three looks that have the longest names. Nothing moved.
- **People:** `tests/sample-person.test.ts` checks that every text fits its line in every language, that telephone numbers and addresses are of the invented kind, and that a card with its own name never shows a sample person.
- **Pictures:** the 60 template pictures were rendered again with the final code and looked at one by one; every QR code on them was decoded.
- **Not verified:** the same limits as above. The invented texts were proofread, but not by native speakers of all eight languages; about half of the invented company names were not looked up.
