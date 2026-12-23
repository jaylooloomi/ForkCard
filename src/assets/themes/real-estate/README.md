# Real Estate (#19)

Original procedural Three.js miniature property presentation: a rounded timber display tray, modern house model with picture glazing, cedar accent, shrubs, fixed roof and a genuinely pivoting entrance door; fictional framed floor plan with physical line geometry and an extruded location marker; a toothed, bevelled brass key with ring and blade detail. The key gently rotates and the pin floats subtly; the miniature reads as a property handover, not an architectural drafting studio.

No external models, actual property location, numbers, addresses, listings or personal information. All artwork fits the supplied reserved safe rectangle; the surrounding card text and QR are outside it. Seed gives a fixed phase, motion-disabled and non-finite inputs produce a deterministic still frame. Core owns reachable geometries and materials; invalid regions return an empty group.

## Validation
- Strict TypeScript against the actual shared contract: pass.
- Actual Three.js Node runtime: 2/2 tests pass (five layouts, 240 animation samples per layout; seed, low-motion, invalid bounds/timer and disposal).
- Estimated 44 visible draw calls and 5,152 mobile / 14,100 desktop triangles.
- Test: `node --experimental-strip-types --test src/assets/themes/real-estate/asset.test.mjs`.
- Actual GPU render quality, physical-device performance and QR scan are not verified.
