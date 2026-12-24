# Dot matrix (#57)

Concept: a printed halftone that breathes in the corners of the card and is gone long before the first letter.
Technique: one shader on an exact grid; tone is evaluated once per cell, so every dot stays round. Dots have a trace of varnish relief and never fall below a pixel: smaller ones pay with opacity, which keeps thumbnails free of moiré.
Motion: a long bent swell changes only the size of the dots (primary); one thin front of accent dots rides on it (secondary).
Cost: 1 draw, 2 triangles.
Provenance: Original procedural work; no imported media.
