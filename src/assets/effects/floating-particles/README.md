# Floating particles (#08)

Neutral pearl / cool blue atmospheric dust motes, designed as an understated photographic accent rather than sparkles. The procedural shader combines soft diffuse halos with minute bright cores and layered focus depths; particles drift slowly in different directions, softly fading before recycling. This is distinct from golden dust (#21), fireworks, underwater bubbles and falling snow.

- 40 mobile / 64 desktop particles in **one instanced draw**, four vertices and two triangles per mote; no external textures, postprocessing, or media downloads.
- Deterministic seed plus face-specific field; the whole billboard remains inside the host-provided safe bounds on both faces, away from text and QR.
- Pausing and reduced motion preserve a still frame, with no further movement.
- Host-owned shader, geometry and instancing buffer require no independent resources or disposal callbacks.

Verification: strict TypeScript and focused Three.js Node tests cover desktop/mobile budget, complete quads across 1,440 sampled poses, finite bounded opacity, deterministic drift, static mode, invalid inputs and disposal. No real GPU screenshot/visual acceptance performed.
