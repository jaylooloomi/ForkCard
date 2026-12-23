# Forest (theme #43)

Original procedural miniature woodland with three individually fluted, bent trunks, raised tapering roots, curved branches and seeded UV bark relief; non-spherical sculpted foliage clusters, small actually modeled individual leaves, irregular moss/soil-strata relief, mineral stones, leaf litter, miniature mushrooms and understory blades. Time-derived wind gently sways each crown; reduced motion freezes all in a deterministic resting pose. This is a distinct forest vignette, not generic plant pots or a flat backdrop.

- Implements the actual shared `ThemeAsset` contract; all geometry, materials and both locally generated DataTextures are reachable through the returned group and use core ownership.
- Original programmatic geometry and maps, without downloaded imagery, fonts or assets. Bark maps are 96² (mobile), 192² (desktop). Color/normal maps share seeded furrow relief.
- Estimated 45 mesh draws; actual Three.js test counts 10,526 mobile triangles and 20,938 desktop triangles.
- Strict TypeScript with actual source contract; two actual Three.js Node tests passed, including outward trunk normals, 5 reserved face/orientation/layout variants × 240 sampled frames, determinism, reduced motion and resource release once.
- Actual WebGL/GPU rendering, physical phone frame rate and QR camera scan are **not verified** in this environment.

Copy this folder as `src/assets/themes/forest/`; run existing aggregate tests/build. No shared file or external resource changes are required.

