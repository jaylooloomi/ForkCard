# Pollen / 花粉（#34）

A quiet natural swarm of olive-gold airborne pollen grains. Each procedural shader projects a rounded grain with a regularly spined exine, radial furrows, organic pores, directional shading and translucent edges. Differently sized grains drift continuously in very slow seeded wind currents, with subtle rotations and differing depth/softness. No external images, no emissive glow/strobe or additive blending.

- One instanced draw; 24 grains and 48 triangles on mobile, 40 grains and 80 triangles on desktop.
- Bounds protect the card's text and QR; a 1.42× radius safety envelope includes all corners of each rotated quad.
- Deterministic for the seed and face; reduced-motion freezes the existing pose.
- Host owns and disposes all geometry, materials, and the instance buffer.

Verification: strict TypeScript against the actual shared contract, and focused Node/Three.js tests cover counts, 1,200 sampled layouts/frames and every rotated corner, seed/time consistency, reduced motion and disposal. Actual GPU shader compilation, visual fidelity, phone performance and physical QR scanning still require device verification.
