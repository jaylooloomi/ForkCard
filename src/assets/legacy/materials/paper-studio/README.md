# #02 Cotton letterpress / 紙雕工坊 (legacy verification)

**Preserved** the existing designer-selected `paper-studio` built-in material. No duplicate factory or altered profile/default, shared scene, palette, or front/back composition is introduced. The catalog deliberately identifies this option as legacy. This independent task adds executable verification outside the dynamic material glob.

## Actual checks
- Extracts and runs the original `paperTexture` function and paper material factory from `src/scene.ts` using TypeScript's compiler and actual installed Three.js objects. A recorded Canvas 2D API captures the deterministic 512×512 grayscale base and 14,500 tiny light/dark fibre stroke commands; it verifies seed stability, nonuniform mottling, stroke coordinates and widths, but does not rasterize strokes.
- Verifies real separate CanvasTexture/color/bump objects, sRGB versus non-color bump interpretation, 1.5× repeat, anisotropy, matte dielectric roughness ≥0.9, bounded nonzero bump scale, texture linkage, and resource cleanup in the test.
- Checks original laminated rounded cardstock geometry, bevel parameters, shadow source declarations and default catalog selection.
- Executes the actual fallback-art function, verifies warm gradient, side-scoped SVG turbulence and drop shadows, and preserves portrait CSS sizing/masking.

Result: **4/4 focused tests passed** on the existing Three.js 0.188.0 runtime. Run from the staging location:

```sh
FORKCARD_TEST_ROOT=/path/to/ForkCard node --test /path/to/staging/legacy/materials/paper-studio/asset.test.mjs
```

Once copied to `src/assets/legacy/materials/paper-studio/`, the normal `npm test` auto-discovers it and finds the repository root automatically.

## Concrete quality limitation
At portrait mobile widths the 3D/fallback artwork canvas remains a lower-card 62.5cqw-high vignette, masked into the surrounding card. Most of the upper card uses an ivory CSS radial gradient plus regular repeating linear stripe overlays. Therefore the existing 3D seeded cellulose fibre/bump detail is **not applied to the entire portrait face**. The approved narrow fix is included in this verification package: replace only the portrait default `.face:before` background line using `portrait-fibres.css.patch` after copying this directory into `src/assets/legacy/materials/paper-studio/`. The static PNG is a unique full-sheet 384×672 seed-813 procedural cotton raster, with 7,300 tiny bent randomly oriented fibre strokes and subtle mottled pulp. Indexed PNG is 135,980 bytes (decoded RGBA under 1 MiB), max source alpha 64/255 multiplied by 0.76 CSS opacity. The original palette, identity, artwork mask, QR and all layout remain intact; other materials already hide the pseudo-element. `portrait-fibres.mjs` is the deterministic source generator, `portrait-fibres.test.mjs` verifies byte-for-byte decoded equivalence, distinct seeds/non-repetition, readable minimum contrast >7:1, payload and CSS integration. All 3/3 new tests passed. For final integration the test requires the actual patched CSS (a staging-only fallback simulates the exact one-line replacement).

No GPU rendering, browser material photo-realism, physical phone FPS or actual camera QR scans are claimed by these tests.
