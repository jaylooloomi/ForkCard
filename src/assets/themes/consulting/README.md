# Consulting (theme #18)
Original miniature Three.js strategy workshop, featuring enamel board with a tactile grid, physical coloured notes, anonymous workflow pictograms, magnetic planning blocks and metal pointer; a round oak meeting table holds a miniature generic diagram planner and two physical tokens, coffee cups and chairs. The decision blocks slide and lift between columns as the pointer and planner tokens coordinate motion. There are no client names, personal data, unlicensed images or external assets.

All movement is analytic and seeded; reduced-motion and nonfinite time render the deterministic still pose. The factory fits the application's reserved artwork bounds, keeping card text and the QR region clear. Mobile geometry uses lower subdivision and instancing. Shared runtime owns group geometries/materials; the module allocates no off-group resources.

Verification: strict TypeScript against current ThemeAsset contract and actual Three.js Node test `asset.test.mjs` (five layouts × 240 animated samples, geometry bounds, draw/triangle budget, seed/delta, low motion, disposal). GPU visual quality, actual phone rendering/performance and QR scan not verified.
