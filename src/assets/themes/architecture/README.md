# Architecture (theme 08)

Original professional architecture atelier realized in Three.js: layered walnut presentation bench, cream concrete massing, exposed timber columns, framed teal glazing, floor decks, stair treads, articulated vertical louvers, removable sectional roof and alignment pins. A drafting board features an original architectural floor-plan blueprint with wall thickness, stairs, dimensions, courtyard and grid lines. A graduated wooden scale ruler and tapered pencil move subtly as the roof rises and settles to show its construction. Small material sample boards render as actual textured objects.

All models and plan linework are procedural, no external assets, project names or trademarks. PBR-like materials distinguish timber, concrete, glass and brass. Uses bounded instancing and 256/512 px seeded texture. Mobile reduced-motion yields a stable rest pose. Geometry and material disposal is owned by the shared core; all GPU resources are reachable from the returned group.

Run `node --experimental-strip-types --test src/assets/themes/architecture/asset.test.mjs` to verify geometry, 4 safe layouts, budgets, determinism, paused state, cleanup. GPU visual acceptance and real mobile device rendering remain unverified.



Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
