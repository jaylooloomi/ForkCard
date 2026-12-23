# Cloud Drift · 雲朵飄移 (#13)

Soft, individually sculpted cloud clusters in the high portion of the host-reserved strip. Procedural ellipsoidal lobes create separate puff relief, blue-gray undersides, bright silver tops, and warm rim illumination. This is cloud drift rather than ground haze, smoke or particles: the clouds stay individually recognizable while they move sideways, bob and gently change shape.

* Three.js instanced quads: 3 mobile / 4 desktop, one draw call, 6 / 8 triangles, no textures or external imagery. Mobile uses four lobes instead of five.
* All geometry remains inside the host safe area, with separate vertical lanes to avoid overlapping the text, QR or neighboring clouds. Normal alpha blending, bounded opacity, seeded phase/parallax, four-face/device layout tests.
* Reduced motion freezes a still arrangement. The host owns reachable geometry, material, and instance buffers; no hidden resources or custom disposal are required.
* Verification: strict TypeScript and actual Three.js runtime object tests, including 1,440 frame/layout samples, seed determinism, drift/shape evolution, reduced motion and resource disposal. GPU shader compilation, real-device appearance and frame rate have not been visually verified.
