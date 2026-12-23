# Kraft Paper · 牛皮紙

Warm, unbleached cellulose stock with an individually rasterized short-fibre web, gently curved and tapered fibre capsules, sparse woody flecks, uneven pulp density and mild press/roller bands. Its warm tan and dry matte roughness distinguish kraft from luxurious cotton paper-studio and recycled paper. Separate compressed cut-edge maps depict stacked fibres. Original procedural code; no external assets.

- Physical dielectric (metalness 0; transmission 0; low specularity; roughness/normal maps; subtle fibre sheen).
- 3 RGBA face maps at 128² mobile / 256² desktop; 3 edge maps at 64² mobile / 128² desktop; bounded deterministic CPU generation.
- Dark-brown ink and accent with high-contrast CSS fallback; QR remains separate.
- Standard core-owned material and texture disposal; no duplicate dispose hook.

Validation: strict TypeScript against actual contract and Node/Three.js tests for determinism, correlated fibre relief/roughness, sparse flecks, pigment contrast, map bounds, independent edge maps and disposal. Actual GPU render, phone timing and camera QR scan not verified.

