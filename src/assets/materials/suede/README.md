# Suede / 麂皮（Material #27）

Original mushroom-taupe suede with irregular orientation of short dense microfibers, brushed nap tonal shifts, softly compressed strokes, and separate fuzzy cut-edge maps. Surface relief, roughness and pigment share the brushed-fiber field. A high roughness dielectric, restrained specular and diffuse grazing sheen approximate the soft nap; no metallic foil, glossy topcoat, full-grain stamped pebbles or long velvet pile.

- No external assets, logos, or personal data. Seeded, procedural RGBA maps with deterministic output.
- Mobile face 128² + cut edge 64²; desktop 256² + 128². Three mipmapped RGBA maps per surface. No extra transmission or scene pass.
- All textures and materials reachable through surface/edge, core-owned disposal.
- Dark ink and accent on warm pale fallback. Actual GPU appearance, device performance, 3D text readability and QR scan still need visual/device acceptance.
- Tests: strict TypeScript against shared contract and Node native TS stripping with actual Three.js (`node --experimental-strip-types --test asset.test.mjs`).
