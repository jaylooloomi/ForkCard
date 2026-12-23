# Smoke · 煙霧 (#14)

Two thin, buoyant smoke plumes that begin at a narrow stem, twist and broaden with height, then diffuse into translucent, zero-density edges. Procedural upward-advection and a periodic noise lattice prevent hard animation-loop cuts; coherent curling and desaturated warm/cool lit layers distinguish smoke from horizontal mist, white cloud drift and volcanic sparks.

- One lightweight Three.js shader mesh (one draw, two triangles). Mobile uses two density octaves rather than three. No textures, external assets, or retained timers.
- Host-reserved safe bounds contain all geometry, and density opacity is capped at 0.42 with soft margins. No glow or emitter debris obscures text/QR. Seeded phase, independent faces, reduced-motion freeze.
- Host owns the geometry and shader material; no unmanaged disposal is necessary.
- Verification: strict TypeScript against the actual shared effect contract and five actual Three.js runtime tests, including 1,800 layout/frame samples, deterministic loop phase, reduced motion and disposal. GPU shader compilation/appearance, real-device frame rate and QR scan have not been verified.
