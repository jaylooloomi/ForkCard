# Underwater bubbles / 海底氣泡

Catalog element #11. Original procedural Three.js effect; no external models, images, textures or shaders. Fresnel rim, tinted edge, dual specular arcs and subtle clear body approximate a water-air optical interface; no actual environmental refraction is claimed.

- 24 mobile / 44 desktop instances in one instanced draw, two shared dynamic attributes and one material.
- Seeded rise, drift, wobble, subtly depth-varied size and smooth phase fades.
- Host-supplied decorative bounds respected including wobbling radius; malformed bounds draw nothing.
- Reduced motion hides bubbles; core owns all attached GPU resources.
- Depth writes disabled for translucent overlay.

Validation: strict TypeScript against initial EffectAsset contract and runtime assertions against Three 0.188.0 (determinism, bounded pose and opacity over ~2,077 sampled frames, motion, disposal, empty region, counts and nonfinite timer). Run `node --experimental-strip-types --test src/assets/effects/underwater-bubbles/asset.test.mjs` after integration. True shader compilation/GPU visual acceptance not yet verified in this environment.
