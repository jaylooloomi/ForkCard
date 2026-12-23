> **Historical compatibility proof:** the current loader prefers the new native full-card effect module at `src/assets/effects/sakura/index.ts`. The below records the former built-in correction and the retained direct compatibility fallback.

# Sakura (#06) — independent legacy effect QA

The catalog's existing `sakura` ID remains a single selectable legacy route. Unlike the independently loaded lotus and rose modules, this effect uses the original flattened sphere petal geometry, two pink/cream transparent materials, and the original descending lifetime, seeded phase, and independent three-axis tumble. Preserve those characteristics: no duplicate factory or profile change.

## Defect found and minimal repair

The production legacy center position could place actual transformed Sakura vertices outside the host's reserved right strip. The isolated baseline test failed at 0s desktop/front: x=4.724605394601059 while maxX=4.72; the old vertical targets also reached -1.78/front and -2.88/back before adding petal extent. This is a geometry failure, not an inferred GPU appearance problem.

Apply `legacy-sakura-bounds.patch` semantically to the existing Sakura rotation branch only (when merging other legacy fixes, preserve their separate branches). The patch changes the Sakura center trajectory endpoints just enough to fit its maximum radius .043×1.4=.0602 in the existing artwork bounds:
- x = 4.25 + .34×seed + sin(t×.9+seed×9)×.065
- front y = -1.585 + (1-phase)×1.20
- back y = -2.685 + (1-phase)×.50

The original phase/speed/lifetime, palette, petal shape/scale, rotation and counts (12 mobile, 24 desktop) are retained. This is a narrow position correction only. No new texture or mesh, and no standalone GitHub write.

## Test

Map this folder to `tests/legacy/effects/sakura/` after integration:

```sh
node --experimental-strip-types --test tests/legacy/effects/sakura/asset.test.mjs
```

From the staging folder, set `FORKCARD_TEST_ROOT` to the integrated checkout and optionally `FORKCARD_TEST_SCENE` to a copied, locally patched scene for isolated regression. The tests extract the actual current TypeScript scene and effect builder, exercising real Three.js Three-dimensional scene objects and Vite's SSR loader; WebGL renderer, canvas, RAF, and ResizeObserver are instrumented substitutes.

- Single canonical Sakura catalog route, distinct dynamically-loaded lotus and rose modules.
- Original 12/24 shared petal mesh budget, palette, flattened sphere proportions, deterministic drift, descending/recycled lifetimes and three-axis rotation.
- All true transformed vertices within actual shared bounds in 361 samples each for front/back × mobile/desktop (1,444 frame/layout samples).
- Reduced-motion hides the effect and freezes transforms; shared geometry and materials dispose exactly once.
- Actual host flip/activation and motion changes preserve mesh identities, only active side executes scheduled renders, and disposal cancels RAF/disconnects observers/releases reachable resources.

**Baseline:** 1/1 transformed-vertex test failed as above.
**Patched isolated actual-source regression:** 5/5 tests passed.
Actual GPU shader/visual presentation, phone FPS/performance and physical QR scan remain unverified.
