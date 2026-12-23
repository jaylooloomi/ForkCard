# Aurora · 極光 (#19)

An original procedural aurora feature: multiple folded green, teal and violet curtains, flowing vertical filaments and slowly undulating arcs with slightly brighter oxygen-line hems. Unlike a flat rainbow, laser sweep or particles, these sheets have soft ascending color transitions and coherent folded light density. Seed and face control distinct, repeatable shapes.

- Real Three.js ShaderMaterial on one inset plane; a single draw, two triangles, no textures, extra lights, postprocessing or external IP. Mobile uses two curtains and simpler filaments; desktop uses three.
- Normal alpha blend and smooth opacity cap 0.58, kept within the host-provided text/QR safe region; gentle 92-second analytic periodic drift without strobing.
- Freeze the phase in reduced-motion mode. No per-frame allocations or unreachable resources; host disposes geometry/material.
- Strict TypeScript and real Three.js object/safety tests: 1,800 sampled layout/animation frames, deterministic period, low-motion, invalid context, budget and disposal.

Actual GPU shader compilation, visual quality, real mobile frame rate and camera QR scanning are not yet verified.
