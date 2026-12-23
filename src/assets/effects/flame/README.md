# Flame — animated element #02

A pair of continuous amber flame tongues with a luminous cream core, subtly curved tips, a cool root, and a soft halo. It is distinct from the existing drifting `embers` effect and the volcanic scene: a persistent upward plume rather than discrete sparks/eruptions.

- Original procedural Three.js ShaderMaterial; no downloaded assets, textures, or external calls.
- One quad on mobile, two on larger displays, 2–4 triangles total. Host-provided decorative safe bounds constrain the entire halo. No layout or QR edits.
- Motion is seeded, coherent and time-driven; reduced-motion freezes to a calm static seeded shape. No rapid luminance flashes. Finite-time handling and validation of usable bounds.
- Host disposes reachable shared geometry and individual shader materials; no additional resources need to be disposed.
- Regression tests: bounds over sampled animation steps on front/back, per-device draw budget, deterministic seeding, reduced motion, malformed bounds, finite timer handling, and resource ownership. Local strict TypeScript + actual Three.js runtime checks; GPU shader/render fidelity not verified because the cloud has no usable WebGL.

