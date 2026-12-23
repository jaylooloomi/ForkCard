# Orbital Rings (#41)

Original Three.js effect factory: two mobile or three desktop complete closed luminous trajectories, different 3D inclinations, gently precessing, with individually paced and directionally varied orbiting markers. Neutral blue, lavender and jade hues with a soft alpha-edged narrow core; no flash, additive glare or external image. It is separate from moving neon trails and planet models, and is fitted to the host's reserved effect bounds. Two draws (one indexed ribbon geometry and one instanced marker mesh), bounded tessellation, seeded motion and reduced-motion freeze. Host owns geometry/material resources per contract.

Test with strict TypeScript using the shared asset contract and `node --experimental-strip-types --test asset.test.mjs` in the module's project copy. No GPU/browser/physical QR rendering or timing claims: host visuals remain to be verified.
