# Gardening — Theme 35

Original miniature Three.js plant nursery and potting bench. Three rolled-lip hollow terracotta planters contain seeded potting mix and sculptural young seedlings (curved leaf meshes, raised central ribs, stems and fresh growth), plus a propagation tray. The open sage-green greenhouse frame, hardwood slats, hollow enamel watering can with genuine spout/rose, sculpted steel trowel and gently moving plants create a working gardener's scene distinct from floristry. Slow deterministic canopy sway and watering cycle; still composition when reduced motion or time is invalid.

The complete scene is procedural and uses no downloaded meshes/images. Mobile uses 14-segment bodies and 64² seeded soil texture; shared leaf geometry and instanced droplets/slats. The host owns reachable resources; no separate disposal hook or external asynchronous work. Reserved-world bounds and invalid bounds are handled by the factory.

Verification: strict TypeScript against actual shared contract and actual Three.js Node geometry/animation tests. GPU shader render, physical phone performance, and camera QR scan remain unverified.

