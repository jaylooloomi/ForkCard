# Smooth white

Calendered bright-white board of three sheets around a cobalt core, the quiet default for a large company: face, light and cut edge do the work.

- Technique: faint sheet formation in the bake; everything sharp is computed per pixel in GLSL: the rolled shoulder and the cobalt line of the cut, a hairline and a blind mark of small squares with walls, floor and cast shadow, filtered by pixel footprint. The front carries the mark below the text, the back a single column of it beside the code.
- Motion: one broad silk sheen slides over the sheet with tilt and the slow drift of the light tent.
- Cost: desktop bake about 0.44 s CPU, mobile 0.17 s (walnut exemplar 1.04 s and 0.49 s in the same run); one draw, three textures, no transmission pass.
- Provenance: original procedural work.
