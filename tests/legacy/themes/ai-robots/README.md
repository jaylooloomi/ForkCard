# Legacy 01 / AI Robots — independent QA and adaptive mobile mesh detail

The existing Paper Studio robot vignette is the authoritative design. This is a targeted change to the original `makeRobot` factory, not a new theme ID or a redesign. There are two walkers on the front, and a data-box worker, seated computer worker, and folder worker on the reverse. All five use actual Three.js meshes with head, leg and arm groups; the ivory coated shell, graphite joints, copper panels, golden trim, black clear-coated visor, emissive face, and work props are preserved.

## Verified performance correction

Measured original robot meshes (excluding decorative paper relief, line segments, shadow pass, and renderer-specific work):

| Face | Desktop triangles, unchanged | Mobile triangles, improved | Reduction |
|---|---:|---:|---:|
| Front, 110 meshes | 89,960 | 16,844 | 81.4% |
| Back, 179 meshes + one lines object | 144,900 | 28,432 | 80.3% |

The original desktop tessellation, mesh count, dimensions, pose transforms/material parameters and all work props remain untouched. Mobile uses adaptive rounded-box subdivisions (larger readable parts 2, small parts 1), sphere tessellation (larger 14×10 and small 10×6), and passes the actual existing portrait/mobile determination from the host into the robot factory. Major outer bounds on static geometry remain within .012 scene units of desktop. The paper relief itself is unchanged; this is robot-only measured geometry improvement, not a promise of a specific FPS.

Apply `adaptive-mobile-robot.patch` to the existing `src/scene.ts` in the catalog QA checkout after the original mobile revision, and copy `asset.test.mjs` to `tests/legacy/themes/ai-robots/` to run in the aggregate gate. No changed profile, card layout, QR, theme ID, or fallback SVG.

## Verification

- Four independent Node tests (actual TypeScript AST extracts actual factories/animation, real Three.js objects): 4/4 pass. Real geometry, materials, joints and props; exact draw/triangle counts and matching overall bounds; 240 sampled side/device animation frames plus reduced-motion freeze; once-only disposal of actual reachable resources.
- Actual strict project TypeScript compilation with patched source supplied to compiler host: passes, no emit.
- Original source layout has the portrait artwork within bottom 62.5cqw and QR at the upper region; checked actual CSS and robot stage coordinates, not phone screenshots.
- Actual GPU rendering, phone frame rate, QR camera scan and subjective AAA-quality/photo-real visual matching remain **unverified**; subdivision improvement does not constitute visual signoff.

## Current portrait revision

Role-specific head details and a document courier distinguish the robot silhouettes. Actual measured geometry: front 89,960 desktop / 16,844 mobile triangles (116 meshes), back 144,900 desktop / 28,432 mobile triangles (183 meshes). Mobile remains below 30,000 triangles per face and below 25% of desktop; both bounds, reduced-motion behavior, and disposal are still tested.
