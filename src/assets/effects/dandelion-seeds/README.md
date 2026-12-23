# Dandelion Seeds (#33)
Original actual 3D achene and pappus: a dark tapered seed, slender stalk, and numerous cream-tipped upward curved radiating filaments with delicate outer barbules. Real non-indexed tapered triangular tubes, no external textures/sprites/shaders, one instanced draw. Slowly drifting, individually seeded buoyant paths and apparent depth, smooth scale-in/scale-out at cycle boundaries. Conservative 3D geometry bounding envelope protects host safe text and QR region. Reduced-motion and invalid time freeze exact last pose; no flashing.
- Mobile: 8 seeds, 264 triangles/seed, 2,112 triangles total. Desktop: 13 seeds, 402 triangles/seed, 5,226 total.
- One standard material with vertex colors and one instanced mesh; no external files, textures or network access.
- Host-owned disposal of all three reachable resources.
- Strict TypeScript against actual host contract and actual Three.js Node tests cover geometry, all transformed vertices (1,080 sampled frame/layouts), deterministic moving/frozen poses, invalid bounds and disposal.
- Actual WebGL shader/render appearance, GPU/phone performance, and QR camera scan not verified.

