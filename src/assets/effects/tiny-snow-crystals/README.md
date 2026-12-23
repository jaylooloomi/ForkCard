# 39 — Tiny snow crystals

Sixfold dendritic, volumetric ice crystals with paired branches, a raised core and closed faceted hexagonal ice rods, tinted cold blue/white translucent physical surfaces. Distinct from the soft falling snow effect: fewer individual crystalline specimens catch the lighting as they slowly tilt and descend. No rapid flashes or timed brightness changes. Original procedural geometry; no external assets.

Mobile: 6 crystals, desktop 10, one instanced mesh. Each instance fits reserved safe bounds even while tilting; deterministic seeds and face-specific positions, low-motion freeze, host-owned buffers/material cleanup.

Verification: strict TypeScript against actual asset contract and real Three.js Node tests (sixfold tips/paired branchlets, vertex bounds, deterministic motion, freeze and cleanup). GPU shader/render appearance, physical phone FPS and camera QR readability remain unverified.

