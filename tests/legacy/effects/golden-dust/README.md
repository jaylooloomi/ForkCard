> **Historical compatibility proof:** the current loader prefers the new native full-card effect module at `src/assets/effects/golden-dust/index.ts`. The below records the former built-in correction and the retained direct compatibility fallback.

# Legacy effect #21: Golden Dust / 金粉（獨立 QA）
 
The canonical catalog entry is `golden-dust` (21) and the legacy profile value `particles` resolves to that same legacy implementation, not an independently selectable duplicate. The effect is 12 (mobile) or 24 (desktop) spheres sharing one original `SphereGeometry` and two transparent MeshBasicMaterials in ochre-gold / pale-gold (#CBA666 / #FFE1AC). The actual animation gently descends through a seeded periodic cycle, varies horizontal location and pulsates each sphere's scale. It remains distinct from the new neutral floating-particles, silver-shimmer and glitter assets.

## Verified defect and narrow correction

Actual legacy transformed sphere vertices escaped the host's reserved decorative safe area; the unpatched source fails the bounds regression on front/desktop at t=0 ... x=4.728247 > 4.72. The original center also traveled down to −1.78/−2.88 while host bounds start at −1.65/−2.75. The supplied patch adds only an effect-specific post-position correction: `if(effect==='particles'){p.obj.position.x=Math.min(4.68,p.obj.position.x);p.obj.position.y+=.17}`. The same downward path and phase, palette, count, sphere radius, scale and opacity remain unchanged. Merge this semantic branch after computing the particle position and before rotating/scaling; it is independent of the embers/rain/sakura fixes. The largest radius is .027 × 1.23 ≈ .03321, so the final center cap leaves >.04 clearance.

## Regression evidence

Using actual Three.js geometry/materials, actual Vite loader, extracted host scene functions, instrumented renderer not a GPU:

- ID 21/alias canonical selection, no duplicate and separate installed neutral particles, silver and glitter;
- materials, mesh count, shared geometry and deterministic descending particle pulse/wrap;
- full transformed vertices remain safe during 361 sampled times × front/back × mobile/desktop (1,444 layout/time checks);
- reduced motion hides and freezes decoration, restores it, exact-once disposal of shared geometry and materials;
- actual scene host active-side animation/flip/motion changes, stable geometry IDs, RAF/observer and resource disposal.

```text
FORKCARD_TEST_ROOT=<integrated-repo> node --experimental-strip-types --test <integrated-repo>/tests/legacy/effects/golden-dust/asset.test.mjs
```

Isolated patched actual scene copy: 5/5 PASS. Unpatched actual scene: full transformed bounds test fails as expected. Actual device GPU shading, visual fidelity, phone performance and camera QR scan remain unverified. No standalone GitHub push; coordinator must merge this staged effect-specific change and test in final snapshot.
