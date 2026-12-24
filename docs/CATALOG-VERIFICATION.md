# Catalog verification — 2026-12-23

> The record of the first catalogue with 150 works, kept as it was written. All works have been made anew since and there are 180 of them; the present state is in the [verification record](VERIFICATION.md).

**Local source acceptance only; deployment and real-device render acceptance are separate.**

| Axis | Dynamic modules | Independently verified legacy | Total selectable | Planned |
|---|---:|---:|---:|---:|
| Materials | 49 | 1 | 50 | 0 |
| Themes | 49 | 1 | 50 | 0 |
| Effects | 48 | 2 | 50 | 0 |
| Total | 146 | 4 | 150 | 0 |

Original catalog release commands observed locally: `npm test` **463 passed, 0 failed, 0 skipped** (34.10 s); `npm run build` passed strict TypeScript and Vite production build (Vite 4.24 s); `npm run assets:list` now includes promoted native Embers, Golden Dust and Sakura. None and Rain remain independently verified built-in routes; Rain uses a new full-face procedural shader. Each dynamic module includes actual Three.js geometry/material/effect code, its individual tests and a provenance README. Legacy proof files are in `src/assets/legacy/materials/paper-studio` and `tests/legacy`. Catalog and actual Vite-transformed loader tests cover every ID, aliases and fallback, separate instances and cleanup; actual CPU-side Three.js object tests cover geometry, animation, reduced motion, layout bounds, materials and resource disposal.

Narrow defects found and corrected during aggregate QA: underwater bubble rotated-quad clearance; selected material palette during paper curl; strict TypeScript soft-bokeh parameter type; original paper full portrait seeded fibre texture and snapshot continuity; adaptive mobile robot tessellation (front 85,144 to 15,816 triangles, back 141,168 to 27,816, desktop unchanged); reserved-bound clearances for legacy embers, rain, sakura and golden dust. The no-effect route was independently verified with no added effect meshes. The earlier catalog release preserved its profile and concept files. The current revised effect release retains all 150 IDs and independently tests the full-card host overlay; its actual device GPU visuals remain a separate acceptance item.

**Not verified:** GPU shader compilation/rendering across devices, visual 1:1 design correspondence, AAA-quality subjective appearance, physical phone performance and camera QR scanning; the 125,000 possible combinations have not been individually rendered or sampled. Existing concept boards remain design references, not screenshots. Re-run automated checks for each change and verify real GPU phone/desktop screenshots before visual acceptance.
