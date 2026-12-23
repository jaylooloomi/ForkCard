# Neon Trails / 霓虹流光 (#27)

Original coloured luminous ribbons draw smooth, softly deformed nested perimeter arcs, each with a gently tapered curve and a continuous spectral hue from tail to head. Narrow luminous cores sit within a feathered glow, using normal alpha blending (opacity ≤ .42) rather than additive bloom, glare or flashes. Independent seeded lanes sweep steadily in 23–31 second periods.

Two 48-segment ribbons on mobile (192 triangles), three 64-segment ribbons on desktop (384 triangles). One indexed dynamic mesh/draw; no external textures. All vertices remain within supplied reserved bounds, including compact layouts. Reduced motion freezes both geometry and hue. Host owns and disposes reachable geometry and ShaderMaterial.

Validation: strict TypeScript against current EffectAsset contract; five actual Three.js/Node tests covering geometry budget and taper, 1,800 sampled layout/frame bounds, smooth movement, seeded determinism and freeze, and disposal. GPU shader compilation, rendered aesthetics, physical mobile performance and QR scan remain unverified.

