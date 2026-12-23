# Floating Cubes (#44)

Original Three.js effect with real closed chamfered cube geometry (6 faces, 12 bevels, 8 chamfer-corner triangles; 44 triangles per cube). Independently seeded slow rotation and gentle bob, muted cool/warm glass-like tints and broad virtual studio reflections computed from actual facet normals. Normal alpha only, no transmission render pass, additive flash, or external texture. Mobile 8 / desktop 14 cubes, one instanced draw, 352 / 616 triangles. Conservative circumscribed sphere margin keeps even rotated vertices inside the reserved effect area. Reduced motion freezes the last pose; the shared host owns reachable instance, geometry and material resources.

Verify strict TypeScript against the shared contract and `node --experimental-strip-types --test asset.test.mjs` from the module's project copy. Real GPU rendering, phone performance and QR camera scan are not claimed.
