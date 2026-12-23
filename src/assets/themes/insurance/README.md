# Insurance / risk-protection display

Original Three.js miniature of a gabled home, a glazed automobile with actual wheels, and a policy folio bearing generic check marks. A translucent eight-panel scalloped umbrella gently opens above the display; curved ribs, a brass hinge, and a shield medallion reinforce the risk-protection metaphor. The warm ivory / deep teal / brass palette is designed for professional presentation and does not imitate an actual insurer. All geometry and marks are procedural. No external assets, names, policy terms or claim guarantees.

The asset implements the shared `ThemeAsset` contract and fits the reserved artwork bounds; the card text and QR remain outside the module. Its seed-dependent opening animation is deterministic and reduced-motion freezes it. Mobile uses instanced wheels/windows, low-segment geometry, no external textures and a single translucent canopy. All resources are reachable through the group for shared disposal.

Validation: strict TypeScript against the actual contract and Node/Three.js geometry/runtime tests exercise five layout/device contexts and 240 frames each, deterministic motion, transparency, budgets and resource disposal. GPU visual rendering, physical-device frame time and real QR scanning have not been verified.
