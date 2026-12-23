# Climbing — Theme 39

Original procedural Three.js miniature climbing wall with warm faceted limestone mineral relief, four routes of convex irregular holds, inset fasteners, a rounded miniature nonhuman climber with articulated reaches, and subtly animated flexible decorative rope. It is a decorative card vignette, not instruction for actual climbing or safety equipment.

All meshes/textures are generated locally; no external assets or brand. Mobile uses reduced wall tessellation, 64² seeded grit, instanced hold/fastener/rope geometry, and low-poly limb joints. The reserved bounds protect text and QR; invalid bounds return an empty group. Motion is seeded and deterministic, with a static reduced-motion pose. All reachable materials/geometries/textures belong to the host; no independent allocations or timers remain.

Verification: strict TypeScript against the actual architecture contract and actual Three.js Node mesh/animation tests, including 1,200 sampled layouts/frames, resource release, and mobile draw/triangle caps. Actual GPU rendering, phone performance, and camera QR scan not verified.



Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
