# Midnight glass · 午夜玻璃

- **Concept:** A thick pane of clear glass, back-painted from blue-black to deep navy: a polished bevel, one long mirrored light, and nothing else.
- **Technique:** Everything is analytic GLSL over a flat bake. The paint slides behind the surface; one curved light panel is mirrored twice (surface, and one glass thickness lower in the paint); the bevel has four mitred facets that each see their own piece of the room, and the arris returns as an inner line in the paint. Each face keeps the light below its own copy.
- **Motion:** The gradient breathes slowly; surface, second image and paint separate as the card tilts.
- **Cost:** one 1152×720 bake (768×480 mobile) with a single hash per texel, three textures, one draw, no transmission.
- **Provenance:** Original procedural work.
