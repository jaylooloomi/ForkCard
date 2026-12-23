> **Historical compatibility proof:** the current loader prefers the new native full-card effect module at `src/assets/effects/embers/index.ts`. The below records the former built-in correction and the retained direct compatibility fallback.

# Legacy 03 / Embers (old profile alias: fire)

Preserve the existing gold/copper decorative rising ember spheres and their count, shared sphere geometry, two-color transparent materials, upward phase and size easing. No duplicate factory or catalog ID: the original legacy `fire` input resolves to canonical `embers`; new `flame` and `volcanic-eruption` are independent 3D modules.

## Targeted correction

Source inspection and baseline real-geometry test found the original emitter's sphere vertices extended beyond the shared effect artwork contract, even at t=0 (e.g. front desktop Y=-1.76434 whereas the reserved minimum is -1.65). A resume sample at t=60 was also outside. The old trajectory's theoretical center reached x≈4.78, past x=4.72 even before sphere radius. Apply `legacy-embers-bounds.patch` to the actual `src/scene.ts` in the isolated QA working copy; this only adjusts the old fire/embers position path: x in [4.11,4.68], front y in [-1.61,-.51), back y in [-2.71,-2.13), and .03321 maximum actual sphere radius. Relative to `artworkBounds(mode,'effect',mobile)`, even the complete sphere vertices stay within the safe strip. No count/palette, profile, layout, material or other effect behavior is changed. When combining other independent legacy-effect patches, semantically retain this fire-only position branch.

## Independent verification

Copy `asset.test.mjs` into `tests/legacy/effects/embers/` and run:

```sh
node --experimental-strip-types --test tests/legacy/effects/embers/asset.test.mjs
```

From staging, set `FORKCARD_TEST_ROOT` to the QA checkout. For isolated pre-integration patch proof, set `FORKCARD_TEST_SCENE` to the patched actual scene source. Both use real Three.js geometries, mats, host scene logic and disposal; only WebGL renderer, browser canvas/scheduling/observer are instrumented substitutes.

- Vite actual catalog/loader verifies unique selectable #03, old alias fire and distinct flame/volcanic eruption modules.
- Actual shared material/geometry count, 12 mobile /24 desktop sphere count, original palette and ascent, wrap and size envelope, deterministic seed.
- 1,444 time/face/viewport samples across all actual transformed vertices within the host's actual artwork bounds.
- Reduced motion hides decoration without moving it, motion resume remains safe, shared resources disposed exactly once.
- Actual host two-face switching disables render of inactive face, preserves effect node identities and one RAF/observer per scene, cleans subscriptions/materials/geometry/renderer.

Baseline unpatched source: 3/5 pass, 2 fail actual bounds/resume. Isolated patched actual source: **5/5 pass**. Full strict project compiler reported no embers/scene diagnostics; unrelated new soft-bokeh module generated TS7034 and TS7005, reported to integration QA for separate fix (not changed here). Actual GPU visual matching, physical QR scan, phone FPS and live deployment remain unverified. No standalone repository write.
