# Fireflies · 螢火蟲 (#09)

Original procedural bioluminescent insects instead of generic floating dust. One InstancedMesh of 14 mobile / 22 desktop quads; each has a dark elongated body, wing flutter, yellow-green abdomen and progressively diffused halo. Every firefly follows a bounded two-harmonic hover path; staggered single or double pulses fade smoothly with independent seeded timing (4.6–8.4 s cycles). No bloom render pass, point lights, image files, or external assets.

Front/back safe bounds protect text and QR; margins account for rotated quad corners. Pausing/reduced motion freezes position, direction and lantern phase. The host disposes the reachable geometry, instanced mesh and shader once.

Tests check real Three.js objects, deterministic animation, sampled safe bounds, independent non-strobe pulses and cleanup. Visual GPU shader compilation/appearance and actual device frame rate require a WebGL-capable browser; node tests are not a GPU visual certification.
