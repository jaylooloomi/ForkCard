# Pixel Particles / 像素粒子 (#30)

Original discrete square pixel-art clusters, softened beveled pixel edges and cool layered teal, slate blue and pearl colors. Six squares form each small varied pattern; they slowly assemble, spread apart and float with smooth stepped holds, distinct from continuous glyph rain or 3D floating cubes. One instanced draw (48 mobile / 78 desktop pixels, 96/156 triangles); no downloaded textures, bloom, rapid flashes or additive blending. Safe-region margins contain every rotated vertex, including scatter, on front/back and constrained layouts.

Deterministic seed/face variation and reduced-motion freeze. Host owns all reachable geometry, material and instance buffer disposal.

Validation: strict TypeScript and actual Three.js Node tests against the current EffectAsset contract, covering draw budget, 1,800 frame/layout vertex samples, smooth reassembly, seed, reduced motion and cleanup. Actual WebGL shader compilation, GPU/phone visual quality, frame rate and physical QR scanning remain unverified.
