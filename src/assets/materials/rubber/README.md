# Rubber (#43)

Original molded graphite rubber with a tactile shallow diamond grip. Crossed diagonal grooves separate crowned rhomboid pads with rounded shoulders. Seeded minor molding and pigment variation, correlated normals and broader roughness give the raised pads a restrained tactile sheen against recessed matte channels. The separate dark compressed rubber cut edge uses a single rounded side profile, rather than a laminated paper core or microscopic coating beads. This macro-grip texture intentionally differs from soft-touch black and smooth silicone.

Native 128² mobile and 256² desktop face DataTextures; independent 64²/128² edge maps. Color, normal and roughness use 245,760 bytes total on mobile before mipmaps; no additional draw calls or geometry. The opaque physical dielectric is nonmetallic and has no transmission or clearcoat. Text palette and every source color-map pixel are checked for contrast. Shared runtime owns all materials and textures.

Strict TypeScript and actual Three.js Node tests cover repeating grooves and pads, height/roughness correlation, seeded map consistency, fallback color contrast, map budget and exactly-once disposal. Actual GPU visual quality, mobile rendering performance and physical QR scans remain unverified.
