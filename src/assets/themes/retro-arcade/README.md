# Retro Arcade (theme #47)

Original procedural miniature of an arcade machine with a sculpted extruded case and side cladding, reflective convex CRT glass, original low-resolution Orbit Loom circuit-path puzzle, mechanical joystick and depressible buttons, speaker grille, coin door, geometric marquee, original patterned carpet, matching stool and token stand. Genuine Three.js meshes/physical materials; all graphics are generated, no external or classic arcade IP. Animated shuttle advances in gentle fixed color steps, joystick and buttons animate smoothly. Reduced motion freezes. Uses seeded motion and carpet variation. No rapid flashes.

Uses actual ThemeAsset contract, owns only this directory. All reachable geometry, material and texture resources are host-owned. Tests verify five host layouts, 1,200 sampled frames, physical curved CRT, animation determinism, reduced motion, mobile geometry budget and disposal. Real GPU visuals, physical mobile frame timing and QR camera scan unverified.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
