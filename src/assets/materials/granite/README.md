# Granite (#20)

Original procedural polished granite material (no downloaded textures). Weighted warped crystalline cells yield differently sized interlocking quartz, feldspar, mica and plagioclase grains. Mineral-specific roughness and correlated microfacet normal give sparse mica reflections without a metallic mask; narrow contact boundaries distinguish granite from marble or cement. Pale pinkish-grey body and polished stone edge use dark high-contrast ink and warm charcoal accent.

Mobile: three 128×128 RGBA procedural maps and a 128×64 equirectangular studio map, reused by edge; desktop 256×256 and 256×128. Deterministic, opaque dielectric, no transmission or external assets; unique textures are owned by core disposal.

Focused tests cover seeded determinism, grain count and variability, mineral-correlated roughness/color, real Three.js types and maps, mobile limits, fallback contrast and resource disposal. GPU visual/device performance and real-phone QR scans remain unverified.
