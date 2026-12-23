# Software — theme #05

Original procedural Three.js miniature studio: walnut desk, dual monitors with actual bezels and weighted stands, layered keyboard and individual instanced keys, abstract syntax-coded bars, dependency graph and miniature deployment rack. Animated segmented build progress and pipeline pulse evoke the craft without inventing work history or rendering actual source code.

- Layout scales a compact 6.85 × 2.76 design strictly to the supplied safe rectangle, front/back/portrait/small desktop. It never draws card copy or QR.
- Seeded pseudo-code marks, seven build-progress cells; no images/fonts/models/network requests.
- Reduced motion produces stable progress and indicator settings independent of caller time. No clock/timers.
- The host owns all reachable geometry/material/instance disposal. No external resources.
- Test: strict TypeScript contract, actual Three.js CPU construction, layout bounds over 120 frames per four representative contexts, per-device mesh/triangle budget, deterministic code geometry, state changes, and disposal. True GPU visual fidelity, reflections, shadows and real mobile render timings require a WebGL-capable manual review.

All assets are original procedural geometry.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
