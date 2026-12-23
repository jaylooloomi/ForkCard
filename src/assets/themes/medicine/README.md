# Medicine (`medicine`, theme 11)

Original procedural Three.js mini physician workstation. A genuine 3D stethoscope uses continuous tube geometry, paired metallic binaurals, silicone-like tips, machined chestpiece and diaphragm. The patient-free illustrative monitor uses a beveled enamel enclosure, geometric screen grid, animated decorative repeating waveform and status light. Clipboard/pen, blank row marks and a pump bottle complete the scene. The waveform is decorative only, not clinical data, diagnostic output, or a real person’s record.

- Contract: `ThemeAsset` with reserved artwork area and deterministic seed; owned geometry/materials are released by shared runtime. No network dependencies, external images, personal data or branding.
- Mobile: reduced geometry segmentation, bounded object count, one dynamic line buffer updated per frame without new allocations; `motion=false` or nonfinite time resets to a stable still. Design stays within reserved text/QR-safe layout.
- Verification: strict TypeScript against actual contract; focused Node tests use actual Three.js objects, 5 layouts × 240 frames, bounds, deterministic phase, pause, finite data, and disposal. GPU visual appearance and actual device timings not tested.

