# Legacy #04 — Rain (獨立驗證)

Rain remains the canonical existing `rain` option; no second factory or incompatible alias has been added. The original Three.js scene uses 12 (mobile) or 24 (desktop) narrow 3D box drops, one shared geometry, two soft blue materials, and a deterministic descending/wrapping trajectory at −0.19 rad tilt. It remains distinct from `water-droplets` and `digital-rain`.

## Actual defect and correction

The original layout positioned drop *centres* without enough margin for tilted drop vertices. The independent bounds test against unmodified source failed on desktop/front at time 0: vertex x=4.745252842978394 exceeds x=4.72. Its baseline y minima of −1.78/−2.88 could also cross the new shared lower artwork boundaries −1.65/−2.75 before adding the rotated half-height. This risks effects drifting outside their reserved decorative strip.

Apply the narrow `legacy-rain-bounds.patch` to the existing `buildEffect` implementation in `src/scene.ts`. If other independent legacy effect corrections changed the shared positioning line, semantically insert the six added lines immediately after the existing position calculation, **before** the Sakura rotation line. Rain only: constrain centre x to [3.49, 4.68] and shift its original y travel band up by 0.24 world units. This retains the original count, palette, opacity, geometry, rotation, individual speed and downward travel/recycling behaviour; it changes neither other effects nor the layout/profile.

## Verification

Copy `asset.test.mjs` under `tests/legacy/effects/rain/` for the project's aggregate test discovery. The tests locate the actual project root and use installed Three.js and Vite (instrumented renderer/clock/RAF/observer to inspect actual scene object transforms/lifecycle without GPU). From the integrated project:

```sh
node --experimental-strip-types --test tests/legacy/effects/rain/asset.test.mjs
```

Independently run against actual source with only the rain patch applied: **5/5 passed**.

- Actual Vite selection: 50 catalog effects; canonical rain is one legacy option; water droplets and digital rain resolve to distinct modules.
- Real Three.js drops are slender, rotated three-dimensional meshes, with shared geometry/two original colors, descending and wrapping deterministically.
- Four host combinations (desktop/mobile × front/back), 361 timestamps each = **1,444 sampled combinations**; each actual transformed geometry vertex remains in the shared reserved bounds.
- Reduced-motion hides and freezes the decoration, reenables safely, and all three effect-owned resources dispose exactly once.
- Actual scene host repeated face and motion switches: only active face renders, no duplicate mesh/RAF/observer registrations, and all tracked resources release exactly once on teardown.

No GPU shader rendering, real phone visual/performance acceptance, or physical QR camera scan is claimed. No remote write was performed.
