# Scanlines (#47)

A restrained CRT/optical-display texture: stationary fine horizontal filaments, an extremely slow 26–34 second bidirectional vertical contrast scan, and a muted ice-blue/lavender tint. Distinct from the single laser sweep and the descending digital rain. Derivative antialiasing fades filaments at subpixel distances to avoid aliasing. A normal-alpha cap of 0.14, broad soft pulse and immutable individual rows avoid rapid flashing.

- One procedural transparent plane, exactly two triangles, no texture or external image. Mobile row limit 32; desktop 56.
- Plane is inset from every supplied layout boundary; text and QR safety follows the host-reserved region.
- Deterministic face/seed, absolute time, low-motion freezes; only group-owned geometry/material resources.
- Validation: strict TypeScript on actual shared contract plus Node tests using actual Three.js (including 1,800 sampled safe-region frames, seed/slow sweep/static rows, freeze and disposal). Actual GPU shader compilation/appearance, mobile device performance, visual/physical QR scanning are not yet verified.
