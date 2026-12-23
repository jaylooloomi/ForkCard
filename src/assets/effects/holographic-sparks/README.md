# Holographic Sparks / 全息稜彩碎片 (#25)

Original folded triangular film fragments with genuine 3D normals, semi-transparent interiors, brighter seams and gradual orientation-dependent prismatic coloration. Unlike glitter's tiny star-like points or solid silver flakes, these are translucent triangular shards. No texture dependencies or additive bloom. The mobile view uses 12 three-triangle shards (36 triangles), desktop uses 20 (60 triangles), a single instanced draw and normal alpha blending.

Deterministic seeded placement and drift, 10–18s independent periods, reduced-motion freeze, invalid bounds return an empty group. All actual vertices remain within the reserved effect bounds, protecting the card text and QR layout. The host owns disposal of all reachable resources.

Validation: strict TypeScript against current EffectAsset contract, 5 Node/actual Three.js tests covering geometry, 1,440 frame/layout samples, smooth phase, seeded determinism, reduced motion, bounds and disposal. Actual WebGL shader compilation, real GPU appearance/frame rate, physical phone and QR camera acceptance remain unverified.
