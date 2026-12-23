# Education (`education`, theme 17)
Original procedural Three.js learning vignette: miniature maple desk, framed green classroom slate with progressive geometry lesson, actual rotating painted atlas globe with a tilted metal meridian, open curved workbook, two exercise-book volumes and a hexagonal yellow pencil. The atlas is stylized and the lesson illustrative; no student information or external artwork.

- Safe layout: scale to the supplied reserved rectangle; independent of portrait/landscape and front/back.
- Mobile: reduced mesh subdivisions, instanced repeated geometry and 256 × 128 procedural atlas texture; desktop uses 512 × 256.
- Seed-stable, time-based animation of globe spin and chalk diagram; reduced-motion pose displays full diagram; no per-frame geometry allocation.
- Shared renderer owns group-reachable textures, materials and geometries, with no external assets or additional cleanup.
- Focused Node/Three.js and strict TypeScript tests against the actual shared contract; no GPU visual or physical phone performance verification.

