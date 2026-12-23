# Rose Petals (#37)

An original rounded fan-shaped rose blade with a narrow heel and wide scalloped upper lip, physically cupped edge and subtle longitudinal folds. Seeded procedural velvety pigment with cream and crimson cultivar colors; PBR fabric-like sheen and matte double-sided surface. Slow descending, swaying and tumbling movement, scaled fades at loop boundaries, no additive flash. Conservative rotation envelope protects the reserved text and QR areas.

- Mobile 7 petals, 192 triangles/petal = 1,344 triangles, 96² RGBA map. Desktop 12 petals, 432 triangles/petal = 5,184 triangles, 160² RGBA map. One instanced draw per face; no external images.
- Motion-off freezes the last pose. Invalid bounds return an empty group. Host owns instance, geometry, material and texture disposal.
- Strict TypeScript checks the actual asset contract. Node tests verify rounded/scalloped cupped shape, pigments, budgets, all transformed vertices across 1,080 sampled safe frames, seed/face motion, reduced motion, and disposal.
- GPU render/shader compilation, physical phone appearance/performance and QR scanner have not been verified.
