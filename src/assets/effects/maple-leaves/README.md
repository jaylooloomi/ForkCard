# 07 · Maple Leaves / 楓葉飄落
A procedural five-lobed palmate maple silhouette, fine serrations and short stalk. An
ear-clipped and subdivided curved mesh creates shaded form as each leaf turns; a
generated grayscale vein/tissue texture follows the five main lobes. Seeded
red, amber and copper colors, depth-dependent fall speed, side drift and tumble
create a recognizable Japanese autumn accent rather than confetti, sakura or
generic mixed autumn leaves.

- 11 leaves on phones / 18 desktop, one instanced draw; generated 96×96 / 128×128
  vein texture, no external assets or downloads.
- All projected leaf geometry is bounded inside the engine's prescribed artwork
  area; reduced motion is a still composition (not an ongoing loop).
- Artwork resources belong to the shared renderer disposal pass.
- Asset uses exact EffectAsset factory contract; test checks Three.js geometry,
  bounded positions, animation, seeded behavior, texture and cleanup. This does
  not establish GPU shader compilation or subjective photorealism; actual
  browser/mobile visual quality remains unverified unless checked separately.
