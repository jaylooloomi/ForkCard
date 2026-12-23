# Water droplets · 水滴凝結 (#16)

Beaded condensation, not free-falling rain or rising submerged bubbles. Each pair clings to a stable point, the smaller bead slowly slips toward the larger one, then merges and transfers its area into an enlarged lower bead. The curved-water optical normal, Fresnel rim, compressed belly reflection, bright lower caustic and thin studio highlight are original analytic shader optics, not physical scene-color refraction.

- One instanced draw per face: 20 mobile / 36 desktop quads, zero external textures. Soft transparent shading, deterministic seeded cells, staggered slip/merge cycle, host-bounded safe region preserves text/QR. 
- Reduced motion retains a still pose; malformed bounds and invalid time handled. Geometry/material remain reachable by host resource disposal, no additional owned textures.
- Validation: strict TypeScript against the actual asset contract and actual Three.js Node tests for instanced geometry and draw budget, 2,160 frame/layout samples of every quad vertex, real pair coalescence, seed/time/low motion and disposal. Actual WebGL shader compilation, mobile performance and visual/QR scan verification remain outstanding.
