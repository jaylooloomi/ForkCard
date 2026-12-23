# Mechanical CAD / 機械 CAD

Original Three.js mechanical engineering vignette. A miniature technical blueprint grid,
orthographic dimension arrows, machined aluminum L-bracket with three true beveled
through-holes and stiffening gusset, independently modeled bolts and washers, a physically
moving vernier caliper complete with graduation marks. Seeded milling texture and small
analytical exploded-view / caliper measurement cycle, rather than a flat image or a renamed
generic workstation. No logos, downloaded media, or external assets.

The theme uses only the supplied artwork bounds and generic asset contract. Mobile limits
texture resolution and curve segments. Reduced motion holds a stable inspection pose.
The core owns all reachable geometry, materials and textures and disposes each once.
No independent renderer or event loop is created.

Verification: see asset.test.mjs for Three.js geometry, safe bound, seed, reduced-motion
and disposal checks. Node geometry tests do not verify visual GPU output.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
