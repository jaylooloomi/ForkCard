# Pixel particles

**Concept.** An arcade sprite sheet comes apart and blows away.
**Technique.** A dithered, bevelled block bank in a field shader and a sprite layer of loose pixels plus one-bit hearts, coins and stars with hard shadows.
**Motion.** Primary: pixels tear off and accelerate; secondary: the frayed edge crawls; ambient: winking blocks. Pure function of time.
**Cost.** 2 draws, 462 triangles on desktop; 2 / 278 on mobile.
**Provenance.** Original procedural work.
