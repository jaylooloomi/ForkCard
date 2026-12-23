# Ink Swirls · 墨水暈染 (#48)

Original smoky-blue pigment suspended in water, wound into opposing spiral curls by a logarithmic radial advection field. Dense calligraphic folds fan into fine feathered edges and transparent watery washes, with slow periodic deformation instead of a rising smoke emitter or illuminated trail.

- One lightweight Three.js procedural plane and two triangles; two eddies on mobile, three on desktop. No images, external assets, additive glow, or timers.
- Draw stays wholly inside the host's right-side effect bounds with an inset and feathered border; normal alpha capped at .32. The 76-second continuous deterministic phase uses a profile/face seed and freezes under reduced motion.
- Host owns all reachable material/geometry. Strict TypeScript checked against actual shared contract; five actual Three.js Node tests validate geometry, 1,800 safe layout/frame samples, periodic phase, deterministic seed and face isolation, reduced motion, invalid-input handling and resource disposal.
- GPU shader compilation/appearance, physical phone performance and camera QR scan remain unverified.
