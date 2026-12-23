# Butterflies — effect #31

An original miniature flock with paired, physically folding forewing/hindwing meshes, a cambered scalloped outline, seeded varied pigment hues, tiny radial veins and spot patterns generated directly into a bounded texture, segmented bodies and miniature antennae. Each insect follows a gentle independent two-axis harmonic flight path, aligns its body to flight and flaps both wings around its thorax. Matte, non-emissive pigment avoids harsh pulses. Both wing transforms use positive scales. All geometric vertices stay inside the host's safe side-strip; reduced-motion freezes the exact last pose. Host owns and releases all reachable resources.

| Budget | Mobile | Desktop |
|---|---:|---:|
| Instanced draw submissions | 2 | 2 |
| Butterflies / wings | 6 / 12 | 10 / 20 |
| Triangles (before culling) | 1,548 | 2,580 |
| Procedural texture | 96×96 | 160×160 |
| External textures | None | None |

Tests exercise actual Three.js geometry/material/instance matrices, anatomically paired flap, seeded behavior, six layouts × 240 sampled frames (all transformed vertices), reduced motion/invalid time, resource release. No GPU shader/render appearance, physical phone frame rate or camera QR scan acceptance is claimed.

