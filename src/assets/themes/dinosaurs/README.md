# Dinosaurs / 恐龍（#44）

Original, procedural Three.js sauropod diorama: low oval naturalistic terrain, pebbles, three true 3D fern fronds with separate leaflets, sculpted trunk and tapered continuous swept neck/tail, expressive natural eye and jaw, four separately articulated limb hierarchies. Seeded Voronoi-style pebbled epidermis uses separate correlated color and height maps. Slow coordinated head browsing, neck/tail movement, subtle weight-shift and fern sway, no violence or referenced IP. Mobile sphere and sweep resolution reduced; 96² skin maps. The actual mesh bounds fit the supplied centered artwork rectangle, preserving text and QR, reduced motion and disposal rely on the existing host contract.

Run the focused tests through the central `npm test` asset runner. Tests use real Three.js data/geometry and host `artworkBounds` and `disposeArt` across five layouts and 240 frames per layout, seed determinism, reduced motion, disposal and texture variation. The cloud environment cannot validate real GPU frame rate or visual fidelity; physical phone and QR camera scan remain unverified.


Verified locally: strict TypeScript compiler PASS, 2/2 actual Three.js Node tests PASS, 47 draws and 13,200 mobile / 42,348 desktop triangles per theme instance; 1,200 sampled frames in five layouts. No standalone GitHub write.
