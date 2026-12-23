# Autumn Leaves (#35)

Two original botanical forms distinguish this autumn effect from the red five-lobed maple effect: golden, split-fan ginkgo leaves with radiating/forking venation, and elongated ocher oak-like leaves with scalloped edges and branching midrib veins. Both have indexed, actively curved Three.js physical surfaces with petiole geometry, seeded natural tissue colours, independent tumbling and slow sinking trajectories. Geometry is clipped conservatively to the host-provided artwork bounds; fading size at wraparound conceals discontinuities.

- Two instanced draws; 12 mobile / 18 desktop leaves.
- Mobile 5,760 triangles; desktop 17,496 triangles.
- Two 96² RGBA maps (mobile) / two 144² (desktop), generated locally; no external art or network.
- Reduced-motion or invalid time freezes the last valid pose.
- Shared host owns all reachable mesh, geometry, material and texture disposal.
- Strict TypeScript against actual shared contract and 4 actual Node/Three.js tests pass, including 1,200 layout/frame samples checking every transformed vertex, original species geometry and vein map distinction, seeded animation and cleanup.
- Actual GPU rendering, physical phone frame rate and camera QR scan remain unverified.
