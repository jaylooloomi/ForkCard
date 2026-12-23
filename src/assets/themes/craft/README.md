# Craft Workshop (#29)

A tactile handmade craft vignette built entirely from original Three.js geometry:
a rounded oak working bench and etched cutting mat, stacked leather samples, a layered hand-stitched cardholder with a shaped pocket,
a small physical screw clamp, wooden burnisher, brass measuring rule, and real wound-thread spool with a moving guide.
The expanded spool rotation and guide travel are gentle and coherent; no sharp action or flashing.

- `ThemeAsset` contract: `id=craft`, default export, no shared registry changes.
- Texture maps: seeded wood and pressed leather, 128² mobile / 256² desktop.
- Performance: 41 mesh draw estimates, 9,492 mobile triangles / 16,880 desktop triangles.
- Deterministic time/seed, no-motion mode locks a neutral pose; invalid safe bounds return empty.
- Geometry, textures and materials belong to the group; shared lifecycle traverses/disposes them.
- No external data, downloaded materials, font or brand.

Verification: strict TypeScript actual shared contract + 2/2 actual Three.js Node tests passed (five safe layouts ×240 sampled frames, actual deterministic moving reel/guide, reduced motion, seeded textures and disposal). Actual GPU rendering/device performance and camera QR readability remain unverified. Independently staged for coordinated integration; not pushed directly.

