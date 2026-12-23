# Bakery (#32)
Original Three.js miniature bakery counter. No external images or branded models.

- A genuine oven cavity with metal rails, glass side plate, pressure-style controls, warm steady light, and slowly sliding baking tray.
- Scored bread and laminated croissant use separately parameterised, actual curved BufferGeometry. Real recessed diagonal score lines, varying baked crust colour, raised crescent roll ridges and tapered horns; seeded crust micro-variation. No pasted photo.
- Rotating enamel pastry display, wooden counter with seed-generated grain, linen-covered raw dough and rolling pin, instanced flour grains. Reduced motion returns to stationary composed display.
- Mobile 34 mesh draw calls and 9,258 triangles; desktop 34 mesh draw calls and 22,984 triangles, measured via actual scene graph (excludes renderer/shadow passes). Core owns reachable geometry/material/texture disposal.
- Strict TypeScript bundler mode against the actual shared ThemeAsset contract passed. Actual Three.js Node tests 2/2 passed, including 1,200 sampled animated frames across five portrait/landscape front/back reserved layouts, mobile budgets, seeded crust/animation, reduced motion and resource release.
- GPU/device appearance, actual frame rate and phone-camera QR scanning not verified. No independent GitHub write.
