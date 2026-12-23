# Pets — original miniature studio

The existing 50-theme concept board's #02 Pets is implemented as a procedural Three.js vignette: a ginger tabby and a cream-and-walnut floppy-eared dog are seated at a warm wooden desk with a miniature open book. The model uses sculpted bevels, facial features, ears, paws, whiskers, tapered tails, original seeded micro-fiber bump textures and matte fur/specular eyes. The authored motion is seeded and looped: blink, head turns, paw reach and tail movements. Every part is generated at runtime from native meshes/lines; no external assets or network.

The module is positioned/scaled into the engine-provided reserved bounds. `motion:false` returns the same static pose at any time. The engine disposes reachable texture, materials and geometries via traversal.

## Focused tests

`node --experimental-strip-types --test src/assets/themes/pets/test.mjs` checks both faces, mobile/desktop mesh counts, mobile triangle budget (<=25k), bounded geometry across multiple animation cycles, deterministic seeded frames, static reduced-motion and custom texture disposal. These are geometry/unit checks, not a GPU screenshot; realistic lighting and composition must still be visually verified in a WebGL-capable browser in the site integration.

Design source: original work within ForkCard; no third-party art, fonts or models.
