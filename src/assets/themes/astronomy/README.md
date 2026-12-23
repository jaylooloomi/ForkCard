# Astronomy (theme #41)
Original procedural miniature observatory: ivory refractor with recessed objective and curved glass highlights, finder, knurled focuser, counterweighted mount and braced tripod, engraved constellation plaque and a working brass orrery with three independently orbiting planets. Gradual telescope tilt and mount turn are deterministic and freeze under reduced motion. The chart uses fictional points and lines, no external image assets.

- Shared ThemeAsset contract. All meshes, geometries, lines and materials are host-owned and cleared through group disposal.
- Mobile uses reduced segments and instanced chart stars, knurling and dial marks.
- Actual strict TypeScript and Three.js Node tests verify geometry, safe layout fit (five layouts × 240 animation samples), deterministic/reduced motion and disposal.
- Actual GPU appearance, mobile frame timing and QR scan not verified here.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
