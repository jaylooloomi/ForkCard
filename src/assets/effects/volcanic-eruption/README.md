# Volcanic eruption · 火山噴發

Original procedural Three.js miniature with a faceted basalt caldera, branching emissive lava channels and cooler crust, translucent rising ash and arcing glowing embers. No external asset requests or licenses.

- Deterministically seeded geometry and animation.
- 36 airborne particles on mobile; 62 desktop; two instanced airborne draw calls.
- Constrained to renderer-supplied text/QR-safe bounds. Reduced motion keeps the caldera still and hides airborne particles.
- Core owns group material, geometry and texture disposal; asset disposal releases instance buffers idempotently.

Validation: strict TypeScript in-memory compile against communicated EffectAsset contract; runtime geometry bounds sampled over 720 frames in four mobile/desktop and narrow/wide cases, deterministic particle generation, motion-off and repeated disposal. GPU visual output and actual site entry point awaiting integrated WebGL-capable browser testing.

Run focused tests after integration: `node --experimental-strip-types --test src/assets/effects/volcanic-eruption/verify.mjs`.
