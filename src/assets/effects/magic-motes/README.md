# Magic Motes / 魔法微光 (#26)

Original tiny floating teal/violet/gold talismans: procedural broken orbital ring, diamond, and three linked strokes, with a soft continuous curved wisp trail circling each rune. Each mote follows a seeded elliptical drift and gently turns. The shape and stroke layout are original; no external glyphs, fonts or imagery, no additive bloom, flashes or abrupt pulses.

Mobile 10, desktop 16 tiny textured-free quads (20/32 triangles). One instanced draw with normal alpha blending and capped opacity, reduced-motion freeze. All quad corners are contained within the provided reserved effect bounds. The host owns all reachable geometry, materials and instance buffers.

Validation: strict TypeScript against the current EffectAsset contract and 5 actual Three.js/Node tests including 1,440 sampled safe frame/layout combinations, orbit continuity, deterministic seed, motion freeze and host disposal. WebGL shader compilation, GPU/device visual and performance, physical mobile QR scan remain unverified.

