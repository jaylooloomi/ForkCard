# Dentistry (`dentistry`, theme 12)

Original patient-free Three.js miniature clinical studio: teal upholstered reclining dental chair with hydraulic pedestal, split cushions and metallic arm rests; articulated examination lamp and optical panel; ceramic anatomical-free crown teaching arch on a slowly rotating display table and separate crown specimen; rounded professional mirror and dental handpiece. Geometry, dental crown lobe mesh and surfaces are procedurally constructed; no external content or real patient data. 

- `ThemeAsset` contract: deterministic seeded motion; no network, no scene-global mutation; shared runtime owns reachable geometry/materials. Reduced-motion and invalid time reset to a stable still.
- Mobile: fewer mesh segments; bounded draw calls/triangles; no per-frame geometry creation. Reserved safe region confines every model and light movement to protect typography and QR.
- Verification: strict TypeScript against actual shared contract; Node/Three.js geometry and runtime tests across 5 layouts × 240 frames, safe bounds, deterministic phase, pause and disposal. Actual GPU appearance/device timing not tested.
