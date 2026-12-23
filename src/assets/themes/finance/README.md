# Finance (#15)

Original procedural Three.js miniature financial-planning workstation. A slate-grain desk and champagne-alloy trim frame a physical dashboard terminal with an unlabeled allocation ring, abstract planning trend and legend tiles; a separate glass-backed sculpture carries five independently adjustable ceramic/metal scenario blocks. Anonymous savings coin stacks use instancing, and a handheld calculator has real keys, a recessed geometric display and an animated reconcile key. All scene parts are original meshes, lines, or seeded texture data; no outside assets, brand identifiers, stocks, returns, personal details or investment guidance.

A deterministic loop traces the allocation review marker, adjusts comparison blocks and depresses the reconcile key. Reduced motion and non-finite timers yield a deterministic static state. The scene scales into the supplied artwork-safe rectangle, including narrow back-face layouts; invalid regions hide an empty group. Core owns disposal of reachable geometries, materials and the single low-resolution seeded texture.

## Validation

- Strict TypeScript against the real shared contract, and actual installed Three.js runtime: 2/2 tests passed.
- Five portrait and landscape front/back reserved layouts, 240 animated samples each (1,200 total), all within bounds.
- Estimated 37 visible draw calls and 7,092 triangles on mobile; 13,284 triangles desktop (actual GPU draw count/frame rate not measured).
- Tested deterministic texture/pose, motion and reduced motion, invalid region/timer and disposal.
- Test: `node --experimental-strip-types --test src/assets/themes/finance/asset.test.mjs`.
- Actual WebGL appearance, mobile device frame rate and real QR scanning remain unverified.

