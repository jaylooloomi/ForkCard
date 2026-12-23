# Ocean Ripples · 海浪波紋 (#15)

A subtle blue-green water surface, not mist, droplets or waterfall spray. Three crossed travelling swells yield analytic slopes and curvature; crossing crest convergence, specular glints and light Fresnel tint suggest refracted caustics on a softly transparent inset plane. Desktop adds a fourth fine capillary wave. The wave field and tint are fully procedural, original, and texture-free.

- One draw call per face, two triangles and no texture samples or post-processing; mobile skips the fourth wave. Normal alpha blending, bounded opacity ≤ 0.38, soft edge masking, and host-supplied safe bounds preserve the name, text and QR area.
- Face-specific seeded spatial phase, integer-speed periodic waves; pause/reduced motion freezes phase, invalid time is ignored.
- Geometry and shader material remain reachable for ordinary host disposal; no extra textures or custom resource lifecycle.

Verification: strict TypeScript against the actual shared contract and real Three.js Node object/geometry checks covering mobile/desktop setup, 2,160 frame/layout safe-bound samples, phase/seed, motion pause, invalid data and disposal. GPU shader compilation and visual/device performance remain unverified.
