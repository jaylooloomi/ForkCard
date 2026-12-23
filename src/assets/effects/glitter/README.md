# Glitter · 微光亮粉 (#24)

Original pearl-like diamond micro-facets in a sparse, restrained prismatic dust effect. The tiny geometric facets have a four-ray optical diffraction glint and individually reflect from two broad virtual softboxes as their normals gently rock. This produces continuous, gradual light changes rather than rapid flashes, and is intentionally different in scale and appearance from solid silver foil fragments, gold dust or falling folded confetti.

- Single instanced draw: 36 mobile / 58 desktop quads; two triangles per quad, no external textures and no postprocessing.
- Normal transparency, opacity capped at 0.46 with smooth reflection changes across 8–16 second cycles. Seeded safe-region drift, reduced-motion freeze, and host-managed resource disposal.
- Strict TypeScript and actual Three.js runtime tests cover 1,440 frame/layout samples, geometry bounds, determinism, smooth independent reflections, reduced motion, resource disposal and mobile budget.

GPU shader compilation, visual quality, real phone frame rate and physical QR scanning remain unverified.

