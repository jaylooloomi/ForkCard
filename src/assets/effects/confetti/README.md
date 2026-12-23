# Paper Confetti — effect #23

Original Three.js festive matte-paper fragments, distinct from glitter and petals. Two independently instanced geometries: diagonal folded rectangles and twisted, curled ribbon strips. Seeded pigment choices, staggered falls, light tumbling, normal-based paper shading and small scale easing at both safe-area edges. Normal alpha blending (0.89), no emissive flashes. Reduced-motion mode preserves the last pose; invalid inputs produce an empty group. Host owns reachable meshes, geometry, material and instanced buffers.

| Budget | Mobile | Desktop |
|---|---:|---:|
| Instanced draw submissions | 2 | 2 |
| Rectangles / ribbons | 14 / 5 | 22 / 9 |
| Triangles (before culling) | 688 | 1136 |
| External textures | None | None |

Focused tests verify geometry, individual fall/tumble, safe vertex bounds for 1,440 sampled frame/layout pairs, repeatable seed and face, fade-out wrap, reduced-motion/non-finite time, empty context and resource disposal against actual Three.js. Real GPU/device visual or frame-rate acceptance and physical QR camera scanning were not performed.
