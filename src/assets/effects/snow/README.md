# Snow (catalog #05)

A soft, atmospheric snowfall effect for the decorative safe area of a ForkCard.
Three depth bands, varied radius/daylight shading, drift, flutter and smooth
top-to-bottom fade. The snow aggregates are soft and irregular; this differs
from #39 Tiny Snow Crystals (crystalline ornament). A single instanced,
procedurally shaded mesh has 42 particles on mobile, 68 on desktop; uses two
triangles per particle, no textures or downloads. Shader alpha silhouette reads
on pale paper as well as darker surfaces. All rotated quad corners remain in
the specified safe region. Reduced-motion mode freezes in a stable still
composition, seed is deterministic, and core cleanup owns the instance buffers,
geometry and material.

Verification: strict TypeScript against actual shared contract; Node Three.js
runtime tests simulate 1,440 frames over four front/back, phone/desktop and
very narrow safe bounds; deterministic seed, visibility, reduced motion, resource
disposal checked. Real shader rendering, visual fidelity, GPU performance and
actual mobile device quality need browser/hardware verification; no GPU
acceptance claimed here.
