# Spectrum lines (#59)

Concept: a low voice as a good instrument would draw it: fine round-ended lines standing on the lower edge in an exact rhythm.
Technique: instanced lines; the vertex shader measures the voice (three wandering formants under slow syllables), the fragment shader draws a capsule filtered by pixel footprint. The accent appears only at the tips of loud lines. A thinner, taller echo stands between them; the upper edge answers faintly.
Motion: the lines rise and settle like slow speech (primary); a small bead keeps the last loudest value and sinks (secondary); echo and answer follow a breath later (ambient).
Cost: 1 draw, about 500 triangles.
Provenance: Original procedural work; no imported media.
