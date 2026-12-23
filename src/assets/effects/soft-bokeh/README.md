# Soft Bokeh (#49)

An original Three.js photographic defocus effect, not a particle glow system. Low-opacity pastel cream, warm straw, pink and cool blue/teal circles of confusion have softly rounded six-to-eight blade iris shapes. Different depths vary radius, softness, edge and faint aperture rim; staggered placement, slow seeded 96-second analytical drifting and very small perspective-scale breathing avoid twinkling, flashes or distracting card content. Aspect-correct discs stay in an inset host-provided reserved rectangle; final normal-alpha composited opacity is capped at .25 even in overlapping regions.

- One transparent shader draw / 2 triangles; 8 mobile and 13 desktop aperture samples. No textures, unmanaged resources or separate animation schedule.
- Independent face/seed variation and reduced-motion freeze; invalid or degenerate bounds draw nothing.
- Strict TypeScript against actual contract; focused Three.js Node tests check real plane geometry, uniform budgets, full aperture bounds across 1,800 frame/layout samples, deterministic periodic motion, reduced motion and exact once-only host disposal.
- GPU shader compilation and appearance, physical phone performance and QR camera scan not verified by these tests.
