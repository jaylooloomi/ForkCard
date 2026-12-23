# Rainbow Prism · 彩虹稜鏡 (#20)

Original miniature optical dispersion: a soft incoming light ray meets a transparent triangular edge, turns at the exit, then fans into seven feathered spectral lines (five on mobile). A seeded, slow 57-second refraction-angle drift gives coherent movement with no flash or strobe. Unlike auroral curtains or holographic sparks, colors diverge from one common origin and have directional, airy tails.

- One real Three.js ShaderMaterial plane, two triangles, no images or other textures; one draw at each device tier.
- Normal alpha blending with opacity capped at 0.46; edge feathering and the reserved context bounds keep the beam off the name/contact or QR regions.
- Deterministic variation for seed/face; phase freezes under reduced motion. Host disposal reaches geometry and material.
- Strict TypeScript plus five real Three.js Node tests: device budget, 1,800 layout/frame bounds samples, seed/period, reduced-motion/invalid input, disposal.

Actual GPU shader compilation, visual quality, physical mobile frame rate and QR camera scan remain unverified.
