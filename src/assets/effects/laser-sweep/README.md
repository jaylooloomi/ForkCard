# Laser Sweep / 光學掃描 (#28)
An original decorative optical scan, not a weapon representation. A fine cyan line slowly traverses the longest dimension of the supplied free region. Feathered endpoints, a small wandering scanner point and a faint trailing glow keep the aesthetic understated and distinguish it from curved neon trails. Continuous smooth bidirectional travel in a seeded 18–24-second period, no sudden return, no flashing, normal-alpha opacity capped at .34.

One genuine Three.js ShaderMaterial quad (two triangles, one draw) on both mobile and desktop; no image textures. Inset within host-provided safe bounds. Reduced motion freezes the display. Shared host owns and disposes reachable mesh resources.

Validation: strict TypeScript actual EffectAsset contract and five Three.js/Node tests for geometry, 1,800 sampled layout/frame bounds, continuous bidirectional motion, deterministic seed/reduced-motion and disposal. Actual GPU shader compilation, rendered appearance, physical phone performance and QR scan remain unverified.

