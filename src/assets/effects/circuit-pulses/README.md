# Circuit pulses (#45)

A processor sends data out along length-matched copper buses.

Mitred traces, vias, capacitors and the chip share one mesh and one draw. Each face has its own routing.

Pulses leave on a shared beat and travel as chevrons; vias ring when a pulse arrives and the die lights with the clock.

Cost: 1 draw, 274 triangles. Measured on the review rig (CPU rasteriser), not on phone hardware. Original procedural work.
