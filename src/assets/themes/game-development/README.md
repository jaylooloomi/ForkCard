# Game development · theme 30

An original professional game prototyping workbench: an editor monitor with a true geometric isometric voxel terrain, seeded material swatches and navmesh, articulated miniature test avatar, object inspector, sculpted extruded controller with analog sticks and buttons, keyboard, and a rotating source-asset preview. No existing characters, game screenshots, logos, external assets, or text content are used. Motion is deterministic from the card seed and supplied frame time. Reduced motion resets to a static composition. The host owns the resource disposal and identity text; the module respects the artwork bounds and avoids text and QR areas. GPU shader compilation, device performance and actual mobile QR scans require a later visual acceptance check.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
