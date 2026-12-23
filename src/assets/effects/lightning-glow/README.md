# Lightning Glow (#18)

Original atmospheric Three.js storm effect: a seeded descending leader with crooked branching forks and finer desktop twigs, shaded tapered ribbon cores and soft feathered cool-blue edges, with a localized radial atmospheric glow behind. No external textures. It is wholly inset in the host's reserved artwork bounds, so it stays away from the name and QR. Only two transparent normal-blend draws; no depth writes, no additive flash. One eased glow swell per 8.4 seconds (0.95-second ramp, 2.2-second fade, capped stroke opacity .43, ambient opacity .16). Reduced motion always resets immediately to a dim static scene. Geometry/material disposal follows the host-owned resource contract.

Verification: strict TypeScript against the exact shared contract; actual Three.js Node tests for branched geometry, draw budget, 1,920 safe frame/layout samples, deterministic non-strobing periodic pulse and low motion, resource cleanup. Run `node --experimental-strip-types --test src/assets/effects/lightning-glow/asset.test.mjs` in the integrated project. Actual WebGL shader compilation, GPU visuals, phone frame rate and QR camera scan are not established by Node tests.

