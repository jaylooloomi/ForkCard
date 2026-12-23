# Florist / 花藝師 — catalog theme #34

Original real Three.js florist's counter: hollow lathed ivory ceramic vase, five individual curved green stems, pairs of sculpted elongated leaves, ten concentric layers of concave procedural petals with raised central vein and rippled lip, visible pollen centers, tied ribbon and real beveled open shears with ring handles. All geometry is generated locally. Restrained natural branch sway is deterministic from the supplied seed and time; reduced-motion and nonfinite time settle at the same fixed initial pose.

- Asset contract: `ThemeAsset`, ID `florist`, default export.
- Tested with actual Three.js 0.188.0, strict TypeScript 5.9.3, actual shared contract.
- Mobile: 46 draws, 16,738 triangles. Desktop: 46 draws, 42,090 triangles. Petal and leaf meshes are instanced; no external textures or models.
- 2/2 automated tests pass: each of five mobile/desktop front/back layouts over 240 sampled frames (1,200 total), geometry inventory, empty bounds, seeded deterministic motion, freeze, core-owned resource disposal.
- GPU rendering/visual fidelity, physical phone frame time and real camera QR scanning have not been verified.
