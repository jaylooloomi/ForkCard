# Scanlines (#47)

A late-night CRT whose beam draws a live signal and an audio trace.

Line width follows signal brightness, with colour mis-convergence. Line contrast is filtered by pixel footprint to avoid moire. Dark stock is phosphor light; pale stock is translucent ink.

The trace travels (primary), a refresh band rolls (secondary), and the picture drifts (ambient). There are no flashes.

Cost: 1 draw, 2 triangles. Measured on the review rig (CPU rasteriser), not on phone hardware. Original procedural work.
