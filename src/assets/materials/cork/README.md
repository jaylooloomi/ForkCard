# Cork / 天然軟木（Material #24）

Original procedural pressed cork: warped cellular chip boundaries, warm varied honey-tan granules, bark slit pores, fine matte granular relief. Dark fissures share the same height, roughness and color field; a separate compressed cut-edge map shows exposed cells. Physical dielectric (IOR 1.45, zero metalness/transmission, no clearcoat, restrained specular).

- No external textures or assets.
- Mobile face 128², edge 64²; desktop face 256², edge 128². Three RGBA maps per surface, mipmapped; no custom environment or transmission pass.
- Seed deterministic; materials and all textures are reachable from surface/edge for core-owned disposal.
- Color palette dark brown ink on honey-tan fallback; WCAG contrast evaluated in Node. Real texture contrast, QR scan, GPU visual fidelity and actual device performance remain unverified.
- Tests: strict TypeScript using shared asset contract; node --experimental-strip-types --test asset.test.mjs with actual Three.js.
