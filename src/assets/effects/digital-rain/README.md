# Digital Rain / 數位符號雨 (#29)

Original instrument-style geometric glyph streams: open arcs, short strokes, diagonal segments and dots rather than copied letterforms. Sparse cool teal columns drift downward independently with a soft lime-tinted leading mark and tapered fading trail. Unlike natural rain, this effect keeps stable discrete glyph identities while their row positions scroll. Alpha is feathered and capped at .30; no rapid flashing or bloom pass.

One real Three.js ShaderMaterial quad (two triangles, one draw) on both mobile and desktop. At most 12 columns × 22 rows on mobile, 18 × 34 on desktop, no image textures. Geometry is inset inside host-provided safe bounds and edge opacity fades away. Seeded speed/phase and face-specific tone produce repeatable, varied configurations. Reduced motion freezes the animation; the shared host owns/disposes the reachable geometry and material.

Validation: strict TypeScript actual EffectAsset contract and five actual Three.js/Node tests for geometry, 1,800 sampled layout/frame bounds, speed envelope and mobile budgets, seed/motion freeze, disposal. Actual GPU shader compilation, rendered appearance, physical phone performance and QR camera scan remain unverified.

