# Light guide · 導光板

- **Concept:** The panel behind every display: light enters at the lower and right edge, laser dots grow with the distance until they touch and close to one even white sheet, on which the copy stands.
- **Technique:** A staggered dot matrix in GLSL, each dot sized at its own centre from the distance to the light bar, with its image below in the reflector; single emitters blend into one front of light; a clear polished rim without dots. The front is lit from the right and from below, the back from below only.
- **Motion:** The light in the bar drifts by a few percent; dots and their images separate as the card tilts.
- **Cost:** one 1152×720 bake (768×480 mobile), three textures, one draw, no transmission.
- **Provenance:** Original procedural work.
