# Floating cubes (#44)

A 27-cell core opens and closes around a warm lamp while loose cubes drift past.

Real instanced boxes in a painter order that stays valid for every angle the core reaches, so no depth buffer is needed. The lamp lights only the faces that look at it.

The core breathes in a wave from its centre; free cubes turn in eased quarter steps.

Cost: 3 draws, 1.5k triangles. Measured on the review rig (CPU rasteriser), not on phone hardware. Original procedural work.
