# Space Station (theme #45)

Original procedural miniature of a civilian orbital science laboratory above an Earth-like museum display globe. Closed cylindrical modules, dock nodes with rings, raised observation windows, faceted cupola, rectangular diagonal truss, conductive radiator louvres, radio dish, and actual articulated photovoltaic panels with raised cells/busbars. The globe uses continuous spherical 3D pigment fields, not an external texture. Subtle station and hinge movement, slow globe rotation and steady gentle cabin lights are deterministic; reduced motion freezes the pose. No agency insignia, weaponry, external media or copied design.

- Implements the real shared `ThemeAsset` contract. All geometry, materials and textures reachable through the returned group are host-owned; no extra resources/dispose callback.
- 51 estimated mesh draw calls (instancing included), 8,740 mobile triangles / 19,684 desktop triangles.
- Strict TypeScript compile against the actual contract and 2/2 actual Three.js runtime tests passed, including 5 host layouts ×240 sample frames (front/back/mobile/desktop), joint motion/deterministic seed/time/reduced motion and one-time resource disposal.
- Real hardware GPU appearance, physical phone frame timing, and camera QR scan **not verified** here.

Copy this directory as `src/assets/themes/space-station/`. It owns only its three files.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
