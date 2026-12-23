# Light Rays · 光束 (#50)

Original cinematic light fan with three softly feathered shafts from a shared off-card light source, subtle warm-white to ice-blue temperature variation, distance attenuation and coherent suspended dust. Desktop adds a fine fourth shaft. Unlike scanlines, a laser sweep or rainbow, these are fixed-origin convergent volumetric-looking rays whose direction changes only gently.

- Real Three.js ShaderMaterial, one inset plane, one draw/two triangles, normal alpha blend with opacity capped at 0.35 and all borders feathered; no postprocessing, textures, glare overlay or external IP.
- Deterministic face and seed, continuous 112-second phase, no abrupt flashing; mobile three shafts/desktop four. Reduced motion freezes the phase.
- Entire rendered primitive remains inside the supplied safe region; host handles geometry/material cleanup.
- Strict TypeScript with exact shared contract and 4 focused Three.js runtime tests. The tests inspect actual geometry/materials and 1,800 sampled frame-layout bounds; deterministic playback, freeze and cleanup.

Actual GPU shader compilation, physical-device performance, visible polish and QR camera scan require real hardware verification.