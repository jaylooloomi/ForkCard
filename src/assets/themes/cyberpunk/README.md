# Cyberpunk / 賽博龐克（#46）

Original procedural, miniature rainy city alley. Five stepped buildings use instanced layered wall bays, glass, independent windows, AC vents, utility conduit, roof equipment, three abstract non-branded luminous sign systems and small street lamps. A sloped 3D pavement slab uses seeded color, roughness and relief maps for masonry and wet clearcoat variation. The original articulated courier has four independently moving limb joints, visor lights, a cargo pack and a slow walking path. Muted cyan, amber and rose lighting is steady; rain streaks are thin, rear-layer and unobtrusive. The reserved artwork bounds protect the card text and QR. Reduced-motion mode is deterministic and still. No external copyrighted imagery or logos.

Focused tests use real Three.js meshes, instancing, seeded textures, actual host bounds and disposal across five layouts of 240 frames each. Verified locally: strict TypeScript compilation PASS; 2/2 actual Three.js Node tests PASS, 33 basic draw calls and 5,556 mobile / 9,924 desktop triangles per instance. The cloud environment cannot certify GPU frame rate, shading, physical phone or QR camera performance. No standalone GitHub write.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
