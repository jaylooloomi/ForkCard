# Marble · 大理石 (#19)

Original seeded honed ivory calcite surface with broad warped mineral seams, thinner arching strands that rejoin main veins, layered mineral clouds and faint microgranularity. Color, roughness and normal maps derive from the same underlying fields. The nonmetallic opaque dielectric face (IOR 1.56) has soft honed reflectance; the beveled edge shares the same stone texture with more polished microfinish. No downloaded textures or external imagery.

- Mobile: three 128×128 RGBA maps plus 128×64 studio environment map. Desktop: 256×256 maps and 256×128 environment. No transmission pass.
- Ivory fallback with dark ink and muted taupe accent; strong tested opaque palette contrast. Shared scene owns unique reachable materials and textures, which permits single disposal.
- Actual Node/Three.js object tests validate deterministic seeded patterns, the distribution and correlation of mineral seams, roughness/normal maps, shared resource ownership, contrast and mobile/desktop texture budgets. Strict TypeScript against the actual shared contract. GPU rendering, phone performance and physical QR scanning remain unverified.
