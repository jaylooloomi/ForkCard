# Silver Shimmer · 銀色微光 (#22)

Original small, elongated metallic foil fragments with closed bevelled geometry. Cold silver catches two broad virtual studio softboxes based on the actual rotated facet normals. Gentle independent tilts and restrained reflection changes produce a premium silvery shimmer rather than glowing point sprites, gold dust, or high-frequency glitter.

- One instanced draw: 16 flakes on mobile, 26 on desktop; 36 physical triangles per flake. No external image or environment texture, no bloom, no additive blending or strobe.
- Seeded motion, reserved text/QR-safe bounds, phase freeze for reduced motion, host-managed resource disposal.
- Strict TypeScript and actual Three.js tests cover physical facets, instance budget, 1,440 frame/layout bounds samples, smooth normal changes, independent orientation, deterministic seeds and disposal.

GPU shader compilation, real appearance and physical mobile frame rate/QR camera scan remain unverified.
