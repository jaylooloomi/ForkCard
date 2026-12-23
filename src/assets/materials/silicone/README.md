# 44 — Silicone

Original milky pastel lavender silicone. Smooth, soft-looking elastomer with integrated pigment, subtle seeded low-frequency variation, restrained moulding micrograin, softly diffuse low-specular face and a smoother tinted edge. Physical dielectric IOR 1.41, mild transmission and volume absorption approximate its optical softness; this is not a true subsurface-scattering or deformable physical simulation. The host geometry owns the card shape/bevel.

Three bounded RGBA maps (128² mobile, 256² desktop), 192 KiB mobile before mipmaps. Mobile transmission is capped, no second refractive edge pass. No external imagery or fonts, no custom shader. The host owns all reachable resources. Dark text, muted purple accent and explicit pale fallback are chosen for contrast; physical QR scan and rendered GPU appearance/timing remain unverified.

Verification: strict TypeScript against the actual contract and two tests constructing actual Three.js materials, checking deterministic data, fine unit normals, pigment/roughness variation, map budgets, source-map text contrast, dielectric optical properties, mobile bounds and resources.
