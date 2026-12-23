# Falling stars · 流星雨 (#10)

A restrained original procedural meteor shower rather than the single, prolonged comet effect or floating dust. Each streak is a tapered light filament with a bright compact leading head, fading trail and cool/warm perimeter. Individual seeded staggered 4.6–10.6-second cycles give intermittent diagonal lower-left motion; depth influences length, speed and z placement. Shader geometry needs no picture assets, external services, bloom or lights.

Mobile: 10 instanced quads, desktop: 16; one draw per active face. Full rotated quad extents are confined to the host's reserved bounds (protecting copy and QR), fading to invisible before a hidden reposition. Reduced-motion freezes exactly where the animation was seen. All Three.js geometry/material/mesh resources are reachable for the host to dispose.

Tests use actual Three.js 0.188.0 and 1,440 sampled frames across layouts, verify safe corners, seeded independent meteor travel and fades, reduced motion, invalid bounds and disposal. GPU shader compilation, aesthetic appearance and actual mobile frame timing require a WebGL-capable device; Node testing is not GPU visual certification.

